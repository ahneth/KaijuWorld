/* ============================================================
   kaiju-presence-api v1.1.0 — presence lease + one-instance lock
   ------------------------------------------------------------
   NEW small Worker beside kaiju-world-api v1.2.0 (untouched),
   kaiju-names-api and kaiju-roamers-api. All share ONE D1
   database (binding DB). This Worker owns ONLY:
     - login handshake + session lease (heartbeat 10s,
       inactive after 30s silent, offline after 90s)
     - one live instance per kaiju AND per device, with an
       explicit takeover that kicks the old session
     - the authoritative roster (online / inactive)
     - city host claims tied to the session, ghost expiry 20s
     - kaiju.last_active_at (v1.1.0): stamped on login/logout,
       throttled on heartbeat; backfilled once from the max of
       updated_at / hp_updated_at / session + legacy presence
       last_seen, so roamer tiers can tell who played lately
   It mirrors the lease into the legacy `presence` table and the
   `cities` host columns so the untouched main/roamers Workers
   keep seeing the same truth. Legacy presence/host rows with
   no live lease behind them are cleared (stale-session reports
   from an old/kicked instance cannot resurrect themselves).
   Self-migrating: tables/indexes are created or repaired on
   first request. No SQL to run. It also raises the config
   document minimumGameVersion to 1.16.0 (only if lower) so
   pre-lease game builds are told to update instead of writing
   presence/progress around the lock; the main Worker enforces
   that on its write endpoints. No secrets live in this file.
   ============================================================ */

const VERSION = '1.1.0';
const GAME_ORIGIN = 'https://ahneth.github.io';
const MIN_GAME_VERSION = '1.16.0';
const HEARTBEAT_SEC = 10;
const INACTIVE_SEC = 30;
const OFFLINE_SEC = 90;
const HOST_LEASE_SEC = 20;
const EJECT_COOLDOWN_SEC = 30;
/* last_active_at heartbeat stamp throttle: the roamer tier
   window is days, so 5-minute precision is plenty and the
   10s heartbeat does not write the kaiju row every time. */
const LAST_ACTIVE_THROTTLE_MS = 5 * 60 * 1000;
const MAX_BODY_BYTES = 16384;
const MAX_ATTRS_BYTES = 4096;

/* ---------- CORS: only the game page may call this API ---------- */
function originAllowed(origin) {
  if (!origin) return true; /* non-browser tool, no CORS involved */
  if (origin === GAME_ORIGIN || origin === 'null') return true;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}
function corsHeaders(request) {
  const origin = request.headers.get('Origin');
  const h = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers':
      'Content-Type, X-Device-Id, X-Device-Secret, X-Game-Version',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
  if (origin && originAllowed(origin)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}
function json(request, status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json',
      'Cache-Control': 'no-store' }, corsHeaders(request))
  });
}
const ok = (request, obj) => json(request, 200, Object.assign(
  { ok: true, version: VERSION, service: 'kaiju-presence-api',
    serverTime: Date.now() }, obj || {}));
const fail = (request, status, error, extra) => json(request, status,
  Object.assign({ ok: false, version: VERSION,
    service: 'kaiju-presence-api', error }, extra || {}));

/* ---------- small helpers ---------- */
const isPlainObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const isId = s => typeof s === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(s);
const isSecret = s => typeof s === 'string' && s.length >= 32 && s.length <= 128;
const isSlug = s => typeof s === 'string' && /^[a-z0-9][a-z0-9_-]{0,31}$/.test(s);
const cleanPeer = s => typeof s === 'string' && s.trim()
  ? s.trim().slice(0, 80) : null;
const cleanVersion = s => typeof s === 'string' &&
  /^\d+\.\d+\.\d+$/.test(s.trim()) ? s.trim() : null;
const clampPct = v => Math.max(0, Math.min(100, Number(v) || 0));
function versionParts(v) {
  const m = String(v || '').match(/^(\d+)\.(\d+)\.(\d+)$/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function versionAtLeast(v, minimum) {
  const a = versionParts(v), b = versionParts(minimum);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return true;
}
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256',
    new TextEncoder().encode(text));
  return [...new Uint8Array(buf)]
    .map(b => b.toString(16).padStart(2, '0')).join('');
}
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' ||
      a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
function parseAttrs(raw) {
  try {
    const v = JSON.parse(raw || '{}');
    return isPlainObject(v) ? v : {};
  } catch (e) { return {}; }
}
function cleanAttrs(raw, existing) {
  const base = isPlainObject(existing)
    ? JSON.parse(JSON.stringify(existing)) : {};
  if (!isPlainObject(raw)) return base;
  const merged = Object.assign({}, base,
    JSON.parse(JSON.stringify(raw)));
  if (JSON.stringify(merged).length > MAX_ATTRS_BYTES) return base;
  return merged;
}
async function readBody(request) {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return { error: 'body too large' };
  if (!text) return { body: {} };
  try {
    const body = JSON.parse(text);
    return { body: isPlainObject(body) ? body : {} };
  } catch (e) { return { error: 'invalid JSON' }; }
}

/* ---------- schema: self-migrate, no SQL to run ---------- */
let schemaDb = null, schemaPromise = null;
async function ensureColumns(env, table, columns) {
  const info = await env.DB.prepare(
    'PRAGMA table_info(' + table + ')').all();
  const cols = (info.results || []).map(r => r.name);
  if (!cols.length) return;
  for (const [name, decl] of columns) {
    if (!cols.includes(name)) {
      await env.DB.prepare('ALTER TABLE ' + table +
        ' ADD COLUMN ' + name + ' ' + decl).run();
    }
  }
}
async function ensureSchema(env) {
  if (schemaDb === env.DB && schemaPromise) return schemaPromise;
  schemaDb = env.DB;
  schemaPromise = (async () => {
    /* Legacy tables (same shape the main Worker creates), so this
       Worker is safe even if it is deployed first. */
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS devices (
      id TEXT PRIMARY KEY, secret_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL)`).run();
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS kaiju (
      id TEXT PRIMARY KEY, device_id TEXT NOT NULL, name TEXT NOT NULL,
      species TEXT NOT NULL, colour TEXT NOT NULL,
      dp INTEGER NOT NULL DEFAULT 0, hp_pct REAL NOT NULL DEFAULT 100,
      hp_updated_at INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
      deleted_at INTEGER, attrs TEXT NOT NULL DEFAULT '{}')`).run();
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS cities (
      slug TEXT PRIMARY KEY, standing_pct REAL NOT NULL DEFAULT 100,
      empty_since INTEGER, updated_at INTEGER NOT NULL,
      host_peer_id TEXT, host_kaiju_id TEXT,
      host_heartbeat INTEGER NOT NULL DEFAULT 0,
      attrs TEXT NOT NULL DEFAULT '{}')`).run();
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS presence (
      kaiju_id TEXT PRIMARY KEY, device_id TEXT NOT NULL,
      city_slug TEXT, peer_id TEXT, last_seen INTEGER NOT NULL)`).run();
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS config (
      key TEXT PRIMARY KEY, document TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at INTEGER NOT NULL)`).run();
    /* Lease tables. One row per kaiju, one live row per device:
       the UNIQUE(device_id) is the one-instance lock in D1. */
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS presence_sessions (
      kaiju_id TEXT PRIMARY KEY,
      device_id TEXT NOT NULL UNIQUE,
      session_id TEXT NOT NULL,
      instance_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'online',
      location TEXT NOT NULL DEFAULT 'world',
      peer_id TEXT, game_version TEXT,
      created_at INTEGER NOT NULL, last_seen INTEGER NOT NULL,
      lease_expires_at INTEGER NOT NULL,
      offline_at INTEGER NOT NULL,
      takeover_count INTEGER NOT NULL DEFAULT 0,
      attrs TEXT NOT NULL DEFAULT '{}')`).run();
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS presence_city_hosts (
      city_slug TEXT PRIMARY KEY,
      kaiju_id TEXT NOT NULL, device_id TEXT NOT NULL,
      session_id TEXT NOT NULL, peer_id TEXT,
      epoch INTEGER NOT NULL DEFAULT 1,
      claimed_at INTEGER NOT NULL, last_seen INTEGER NOT NULL,
      lease_expires_at INTEGER NOT NULL)`).run();
    await ensureColumns(env, 'presence_sessions', [
      ['peer_id', 'TEXT'], ['game_version', 'TEXT'],
      ['takeover_count', 'INTEGER NOT NULL DEFAULT 0'],
      ['attrs', "TEXT NOT NULL DEFAULT '{}'"]]);
    await ensureColumns(env, 'presence_city_hosts', [
      ['peer_id', 'TEXT'], ['epoch', 'INTEGER NOT NULL DEFAULT 1']]);
    await ensureColumns(env, 'kaiju', [
      ['attrs', "TEXT NOT NULL DEFAULT '{}'"],
      ['hp_updated_at', 'INTEGER NOT NULL DEFAULT 0'],
      ['updated_at', 'INTEGER NOT NULL DEFAULT 0'],
      ['deleted_at', 'INTEGER'],
      ['last_active_at', 'INTEGER']]);
    await ensureColumns(env, 'cities',
      [['attrs', "TEXT NOT NULL DEFAULT '{}'"]]);
    await env.DB.prepare(`CREATE INDEX IF NOT EXISTS
      idx_presence_sessions_seen ON presence_sessions(last_seen)`).run();
    await env.DB.prepare(`CREATE INDEX IF NOT EXISTS
      idx_presence_sessions_loc ON presence_sessions(location, status)`).run();
    await env.DB.prepare(`CREATE INDEX IF NOT EXISTS
      idx_presence_hosts_kaiju ON presence_city_hosts(kaiju_id)`).run();
    await env.DB.prepare(`CREATE INDEX IF NOT EXISTS
      idx_kaiju_last_active ON kaiju(last_active_at)`).run();
    /* One-time backfill (NULL rows only, so re-runs and cold
       isolates are no-ops): a kaiju was last active at the
       newest timestamp it already has — progress/HP writes or
       a presence session/legacy presence sighting. Quitters
       keep their old stamp, so they age out of the roamer
       tier window exactly as they should. */
    await env.DB.prepare(
      `UPDATE kaiju SET last_active_at = MAX(
         COALESCE(updated_at, 0), COALESCE(hp_updated_at, 0),
         COALESCE((SELECT MAX(last_seen) FROM presence_sessions
           WHERE presence_sessions.kaiju_id = kaiju.id), 0),
         COALESCE((SELECT MAX(last_seen) FROM presence
           WHERE presence.kaiju_id = kaiju.id), 0))
       WHERE last_active_at IS NULL`).run();
  })();
  try {
    await schemaPromise;
  } catch (e) {
    schemaPromise = null;
    throw e;
  }
}
/* Pre-lease builds write presence/progress through the main
   Worker with no session at all. Raising the config document's
   minimumGameVersion (only ever upward) makes the untouched
   main Worker reject those writes with "please update". */
async function raiseMinimumGameVersion(env) {
  try {
    const row = await env.DB.prepare(
      "SELECT document FROM config WHERE key = 'world'").first();
    if (!row) return; /* main Worker seeds the document itself */
    const doc = JSON.parse(row.document);
    if (!isPlainObject(doc)) return;
    if (!isPlainObject(doc.liveops)) doc.liveops = {};
    const cur = doc.liveops.minimumGameVersion;
    if (cur && versionAtLeast(cur, MIN_GAME_VERSION)) return;
    doc.liveops.minimumGameVersion = MIN_GAME_VERSION;
    await env.DB.prepare(
      "UPDATE config SET document = ?, version = version + 1, " +
      "updated_at = ? WHERE key = 'world'")
      .bind(JSON.stringify(doc), Date.now()).run();
  } catch (e) { /* config repair must never block presence */ }
}

/* ---------- auth: same device id + secret hash as main ---------- */
async function authDevice(request, env) {
  const id = request.headers.get('X-Device-Id');
  const secret = request.headers.get('X-Device-Secret');
  if (!isId(id) || !isSecret(secret)) return null;
  const row = await env.DB.prepare(
    'SELECT id, secret_hash FROM devices WHERE id = ?').bind(id).first();
  if (!row) return null;
  if (!safeEqual(row.secret_hash, await sha256Hex(secret))) return null;
  return row;
}
async function myKaiju(env, deviceId, kaijuId) {
  if (!isId(kaijuId)) return null;
  return env.DB.prepare(
    'SELECT * FROM kaiju WHERE id = ? AND device_id = ? ' +
    'AND deleted_at IS NULL').bind(kaijuId, deviceId).first();
}

/* Stamp kaiju.last_active_at. Login/logout force it; the 10s
   heartbeat (and host heartbeat/claim) only writes when the
   stamp is older than LAST_ACTIVE_THROTTLE_MS. The kaiju row
   the caller already fetched decides, so a throttled heartbeat
   costs no extra query or write. Never blocks presence. */
async function markKaijuActive(env, kaiju, now, force) {
  if (!kaiju || !kaiju.id) return;
  const last = Number(kaiju.last_active_at) || 0;
  if (last >= now) return;
  if (!force && now - last < LAST_ACTIVE_THROTTLE_MS) return;
  try {
    await env.DB.prepare(
      'UPDATE kaiju SET last_active_at = ? WHERE id = ? ' +
      'AND (last_active_at IS NULL OR last_active_at < ?)')
      .bind(now, kaiju.id, now).run();
    kaiju.last_active_at = now;
  } catch (e) { /* activity stamp must never block presence */ }
}

/* ---------- lease state machine ----------
   online:   heartbeat age <= 30s (lease_expires_at = last_seen+30s)
   inactive: 30s < age <= 90s (still on the roster, greyed;
             not a city occupant, not a host, legacy row cleared)
   offline:  age > 90s, or explicit logout (off the roster)   */
function statusForAge(ageMs) {
  if (ageMs <= INACTIVE_SEC * 1000) return 'online';
  if (ageMs <= OFFLINE_SEC * 1000) return 'inactive';
  return 'offline';
}
/* Lease lost while in a city (background inactive/offline, or
   takeover): the kaiju is ejected server-side — location forced
   to world and the 30s city cooldown written into kaiju attrs,
   so every instance (including the new one) adopts it. */
async function applyEjectCooldown(env, kaijuId, now) {
  const row = await env.DB.prepare(
    'SELECT attrs FROM kaiju WHERE id = ?').bind(kaijuId).first();
  if (!row) return;
  const attrs = parseAttrs(row.attrs);
  const until = now + EJECT_COOLDOWN_SEC * 1000;
  if (!(attrs.cityCooldownUntil > until)) {
    attrs.cityCooldownUntil = until;
    attrs.cityCooldownReason = 'ejected';
    attrs.cityCooldownStartedAt = now;
    await env.DB.prepare('UPDATE kaiju SET attrs = ? WHERE id = ?')
      .bind(JSON.stringify(attrs), kaijuId).run();
  }
}
async function cleanup(env, now) {
  /* Inactive/offline while in a city = ejected: cooldown attrs +
     location forced to world before the status flips, so the
     roster never shows a ghost occupant and a stale heartbeat
     cannot walk straight back into the city. */
  const ejected = (await env.DB.prepare(
    `SELECT kaiju_id FROM presence_sessions
     WHERE status <> 'offline' AND location <> 'world'
       AND last_seen <= ?`)
    .bind(now - INACTIVE_SEC * 1000).all()).results || [];
  for (const e of ejected) {
    await applyEjectCooldown(env, e.kaiju_id, now);
    await env.DB.prepare(
      `UPDATE presence_sessions SET location = 'world'
       WHERE kaiju_id = ?`).bind(e.kaiju_id).run();
  }
  await env.DB.prepare(
    `UPDATE presence_sessions SET status = 'offline'
     WHERE status <> 'offline' AND last_seen <= ?`)
    .bind(now - OFFLINE_SEC * 1000).run();
  await env.DB.prepare(
    `UPDATE presence_sessions SET status = 'inactive'
     WHERE status = 'online' AND last_seen <= ?`)
    .bind(now - INACTIVE_SEC * 1000).run();
  /* Ghost hosts: lease expired, or the host session is no
     longer online. Clear the legacy city mirror with them so
     the main Worker stops accepting their progress reports. */
  const deadHosts = (await env.DB.prepare(
    `SELECT h.city_slug, h.kaiju_id FROM presence_city_hosts h
     LEFT JOIN presence_sessions s ON s.session_id = h.session_id
     WHERE h.lease_expires_at <= ? OR s.session_id IS NULL
        OR s.status <> 'online'`).bind(now).all()).results || [];
  for (const h of deadHosts) {
    await env.DB.prepare(
      'DELETE FROM presence_city_hosts WHERE city_slug = ?')
      .bind(h.city_slug).run();
    await env.DB.prepare(
      `UPDATE cities SET host_kaiju_id = NULL, host_peer_id = NULL,
       host_heartbeat = 0 WHERE slug = ? AND host_kaiju_id = ?`)
      .bind(h.city_slug, h.kaiju_id).run();
  }
  /* Stale legacy rows: presence/host mirrors with no live lease
     behind them (old build, kicked instance) are removed, so
     they cannot resurrect in the main/roamers Workers. */
  await env.DB.prepare(
    `DELETE FROM presence WHERE kaiju_id NOT IN
     (SELECT kaiju_id FROM presence_sessions WHERE status = 'online')`)
    .run();
  await env.DB.prepare(
    `UPDATE cities SET host_kaiju_id = NULL, host_peer_id = NULL,
     host_heartbeat = 0
     WHERE host_kaiju_id IS NOT NULL AND slug NOT IN
     (SELECT city_slug FROM presence_city_hosts
      WHERE lease_expires_at > ?)`).bind(now).run();
}
async function mirrorLegacyPresence(env, session, now) {
  if (session.status !== 'online') {
    await env.DB.prepare('DELETE FROM presence WHERE kaiju_id = ?')
      .bind(session.kaiju_id).run();
    return;
  }
  await env.DB.prepare(
    `INSERT INTO presence (kaiju_id, device_id, city_slug, peer_id, last_seen)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(kaiju_id) DO UPDATE SET
       device_id = excluded.device_id, city_slug = excluded.city_slug,
       peer_id = excluded.peer_id, last_seen = excluded.last_seen`)
    .bind(session.kaiju_id, session.device_id,
      session.location === 'world' ? null : session.location,
      session.peer_id || null, now).run();
}
async function ensureCityRow(env, slug, now) {
  await env.DB.prepare(
    `INSERT OR IGNORE INTO cities
     (slug, standing_pct, empty_since, updated_at, host_peer_id,
      host_kaiju_id, host_heartbeat, attrs)
     VALUES (?, 100, NULL, ?, NULL, NULL, 0, '{}')`)
    .bind(slug, now).run();
  return env.DB.prepare('SELECT * FROM cities WHERE slug = ?')
    .bind(slug).first();
}
async function mirrorCityHost(env, host, now) {
  await ensureCityRow(env, host.city_slug, now);
  await env.DB.prepare(
    `UPDATE cities SET host_kaiju_id = ?, host_peer_id = ?,
     host_heartbeat = ?, empty_since = NULL, updated_at = ?
     WHERE slug = ?`)
    .bind(host.kaiju_id, host.peer_id || null, now, now,
      host.city_slug).run();
}
async function clearCityHostMirror(env, slug, kaijuId) {
  await env.DB.prepare(
    `UPDATE cities SET host_kaiju_id = NULL, host_peer_id = NULL,
     host_heartbeat = 0 WHERE slug = ? AND host_kaiju_id = ?`)
    .bind(slug, kaijuId).run();
}
async function releaseHostRow(env, host) {
  if (!host) return;
  await env.DB.prepare(
    'DELETE FROM presence_city_hosts WHERE city_slug = ? AND session_id = ?')
    .bind(host.city_slug, host.session_id).run();
  await clearCityHostMirror(env, host.city_slug, host.kaiju_id);
}

/* ---------- roster: D1 is the one truth ---------- */
async function rosterSnapshot(env, now) {
  const rows = (await env.DB.prepare(
    `SELECT s.kaiju_id, s.device_id, s.status, s.location, s.peer_id,
            s.game_version, s.last_seen, s.lease_expires_at, s.offline_at,
            k.name, k.species, k.colour, k.dp, k.hp_pct, k.attrs
     FROM presence_sessions s JOIN kaiju k ON k.id = s.kaiju_id
     WHERE s.status IN ('online', 'inactive')
       AND k.deleted_at IS NULL
     ORDER BY s.status ASC, s.last_seen DESC`).all()).results || [];
  const hostRows = (await env.DB.prepare(
    `SELECT h.*, k.name AS host_name FROM presence_city_hosts h
     JOIN kaiju k ON k.id = h.kaiju_id
     WHERE h.lease_expires_at > ?`).bind(now).all()).results || [];
  const roster = rows.map(r => ({
    id: r.kaiju_id, name: r.name, species: r.species, colour: r.colour,
    dp: r.dp, hpPct: clampPct(r.hp_pct),
    location: r.location || 'world', status: r.status,
    peerId: r.peer_id || null, gameVersion: r.game_version || null,
    lastSeen: r.last_seen, ageSec: Math.max(0,
      Math.round((now - r.last_seen) / 1000)),
    leaseExpiresAt: r.lease_expires_at, offlineAt: r.offline_at,
    attrs: parseAttrs(r.attrs)
  }));
  const hosts = {};
  for (const h of hostRows) {
    hosts[h.city_slug] = {
      citySlug: h.city_slug, kaijuId: h.kaiju_id,
      name: h.host_name, peerId: h.peer_id || null,
      epoch: h.epoch, lastSeen: h.last_seen,
      leaseExpiresAt: h.lease_expires_at
    };
  }
  const cities = {};
  for (const r of roster) {
    if (r.location === 'world' || r.status !== 'online') continue;
    if (!cities[r.location]) {
      cities[r.location] = { slug: r.location, occupantCount: 0,
        occupants: [] };
    }
    cities[r.location].occupantCount++;
    cities[r.location].occupants.push({ id: r.id, name: r.name,
      species: r.species, colour: r.colour, dp: r.dp });
  }
  for (const slug of Object.keys(hosts)) {
    if (!cities[slug]) {
      cities[slug] = { slug, occupantCount: 0, occupants: [] };
    }
    cities[slug].hostKaijuId = hosts[slug].kaijuId;
    cities[slug].hostName = hosts[slug].name;
    cities[slug].hostPeerId = hosts[slug].peerId;
    cities[slug].hostEpoch = hosts[slug].epoch;
    cities[slug].hostLeaseExpiresAt = hosts[slug].leaseExpiresAt;
  }
  return { roster, hosts, cities,
    onlineCount: roster.filter(r => r.status === 'online').length,
    timings: { heartbeatSec: HEARTBEAT_SEC, inactiveSec: INACTIVE_SEC,
      offlineSec: OFFLINE_SEC, hostLeaseSec: HOST_LEASE_SEC } };
}
function publicSession(row, now) {
  return {
    kaijuId: row.kaiju_id, sessionId: row.session_id,
    status: row.status, location: row.location,
    peerId: row.peer_id || null,
    gameVersion: row.game_version || null,
    lastSeen: row.last_seen,
    leaseExpiresAt: row.lease_expires_at,
    offlineAt: row.offline_at,
    takeoverCount: row.takeover_count || 0,
    serverTime: now
  };
}
async function sessionRow(env, kaijuId) {
  return env.DB.prepare(
    'SELECT * FROM presence_sessions WHERE kaiju_id = ?')
    .bind(kaijuId).first();
}
/* Validate the caller's session. Returns {session} or
   {error, status, code}: a replaced session is KICKED, an
   expired/missing one must log in again. Stale reports from
   either are rejected here, never applied. */
async function requireSession(env, device, body, now) {
  const kaiju = await myKaiju(env, device.id, body.kaijuId);
  if (!kaiju) return { status: 404, code: 'kaiju_not_found',
    error: 'kaiju not found on this device' };
  const row = await sessionRow(env, kaiju.id);
  if (!row || row.device_id !== device.id) {
    return { status: 410, code: 'session_expired', kaiju,
      error: 'no live presence session — log in again' };
  }
  if (!isId(body.sessionId) || body.sessionId !== row.session_id) {
    return { status: 409, code: 'session_kicked', kaiju,
      error: 'this kaiju was taken over by another instance' };
  }
  const status = statusForAge(now - row.last_seen);
  if (status === 'offline' || row.status === 'offline') {
    return { status: 410, code: 'session_expired', kaiju,
      error: 'presence session expired — log in again' };
  }
  return { session: row, kaiju };
}
async function touchSession(env, row, patch, now) {
  const location = patch.location != null ? patch.location : row.location;
  const peerId = patch.peerId !== undefined ? patch.peerId : row.peer_id;
  const gameVersion = patch.gameVersion || row.game_version;
  await env.DB.prepare(
    `UPDATE presence_sessions SET status = 'online', location = ?,
     peer_id = ?, game_version = ?, last_seen = ?,
     lease_expires_at = ?, offline_at = ?
     WHERE kaiju_id = ? AND session_id = ?`)
    .bind(location, peerId || null, gameVersion || null, now,
      now + INACTIVE_SEC * 1000, now + OFFLINE_SEC * 1000,
      row.kaiju_id, row.session_id).run();
  const next = Object.assign({}, row, { status: 'online', location,
    peer_id: peerId || null, game_version: gameVersion || null,
    last_seen: now, lease_expires_at: now + INACTIVE_SEC * 1000,
    offline_at: now + OFFLINE_SEC * 1000 });
  await mirrorLegacyPresence(env, next, now);
  return next;
}
function cleanLocation(body) {
  const loc = body.location != null ? body.location
    : (body.citySlug != null ? body.citySlug : 'world');
  if (loc === 'world' || loc === null || loc === '') return 'world';
  return isSlug(loc) ? loc : null;
}

/* ---------- router ---------- */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method.toUpperCase();
    const now = Date.now();

    if (method === 'OPTIONS') {
      if (!originAllowed(request.headers.get('Origin'))) {
        return fail(request, 403, 'origin not allowed',
          { code: 'origin_not_allowed' });
      }
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }
    if (!originAllowed(request.headers.get('Origin'))) {
      return fail(request, 403, 'origin not allowed',
        { code: 'origin_not_allowed' });
    }
    if (!env.DB) {
      return fail(request, 500,
        'database binding DB is missing — see README-DEPLOY.txt',
        { code: 'db_missing' });
    }

    try {
      await ensureSchema(env);
      await raiseMinimumGameVersion(env);
      await cleanup(env, now);

      if (path === '/' || path === '/api/health') {
        if (method !== 'GET') return fail(request, 405, 'method not allowed');
        return ok(request, {
          features: ['presence-lease', 'one-instance-lock', 'takeover',
            'authoritative-roster', 'session-city-host',
            'kaiju-last-active'],
          timings: { heartbeatSec: HEARTBEAT_SEC,
            inactiveSec: INACTIVE_SEC, offlineSec: OFFLINE_SEC,
            hostLeaseSec: HOST_LEASE_SEC },
          minimumGameVersion: MIN_GAME_VERSION
        });
      }

      const device = await authDevice(request, env);
      if (!device) {
        return fail(request, 401, 'unknown device or wrong secret',
          { code: 'auth_failed' });
      }

      if (path === '/api/presence/roster') {
        if (method !== 'GET') return fail(request, 405, 'method not allowed');
        return ok(request, await rosterSnapshot(env, now));
      }

      if (method !== 'POST') return fail(request, 405, 'method not allowed');
      const { body, error } = await readBody(request);
      if (error) return fail(request, 400, error, { code: 'bad_body' });

      /* ----- login handshake + one-instance lock ----- */
      if (path === '/api/presence/login') {
        const kaiju = await myKaiju(env, device.id, body.kaijuId);
        if (!kaiju) {
          return fail(request, 404, 'kaiju not found on this device',
            { code: 'kaiju_not_found' });
        }
        if (!isId(body.instanceId)) {
          return fail(request, 400, 'instanceId is required',
            { code: 'bad_instance' });
        }
        const location = cleanLocation(body);
        if (!location) {
          return fail(request, 400, 'unknown location',
            { code: 'bad_location' });
        }
        const instanceHash = await sha256Hex(body.instanceId);
        const conflicts = (await env.DB.prepare(
          `SELECT s.*, k.name AS kaiju_name FROM presence_sessions s
           JOIN kaiju k ON k.id = s.kaiju_id
           WHERE s.kaiju_id = ? OR s.device_id = ?`)
          .bind(kaiju.id, device.id).all()).results || [];
        const mine = conflicts.find(r => r.kaiju_id === kaiju.id &&
          r.device_id === device.id &&
          r.instance_hash === instanceHash &&
          statusForAge(now - r.last_seen) !== 'offline');
        if (mine && !body.takeover) {
          /* Same tab reloading / reconnecting: resume the lease.
             If it went inactive in a city, cleanup already ejected
             it (location world + cooldown): resume on the globe,
             never back into the stale city. */
          const wasInactive =
            statusForAge(now - mine.last_seen) === 'inactive';
          const resumeLoc = (wasInactive && mine.location === 'world' &&
            location !== 'world') ? 'world' : location;
          const next = await touchSession(env, mine, {
            location: resumeLoc, peerId: cleanPeer(body.peerId),
            gameVersion: cleanVersion(body.gameVersion) }, now);
          await markKaijuActive(env, kaiju, now, true);
          return ok(request, { session: publicSession(next, now),
            resumed: true, ejected: resumeLoc !== location,
            ...(await rosterSnapshot(env, now)) });
        }
        const live = conflicts.filter(r =>
          statusForAge(now - r.last_seen) === 'online' &&
          r.instance_hash !== instanceHash);
        if (live.length && !body.takeover) {
          const c = live[0];
          return fail(request, 409,
            'this kaiju is already online in another instance',
            { code: 'session_conflict',
              existing: {
                kaijuId: c.kaiju_id, name: c.kaiju_name,
                sameKaiju: c.kaiju_id === kaiju.id,
                sameDevice: c.device_id === device.id,
                location: c.location, status: 'online',
                gameVersion: c.game_version || null,
                lastSeen: c.last_seen,
                ageSec: Math.max(0, Math.round((now - c.last_seen) / 1000))
              } });
        }
        /* Takeover (explicit, or the old lease is inactive/offline):
           the old session is kicked — its next heartbeat/report
           gets session_kicked — and any host claim it held dies. */
        let takeoverCount = 0;
        for (const c of conflicts) {
          takeoverCount = Math.max(takeoverCount, c.takeover_count || 0);
          if (c.location && c.location !== 'world')
            await applyEjectCooldown(env, c.kaiju_id, now);
          const host = await env.DB.prepare(
            'SELECT * FROM presence_city_hosts WHERE session_id = ?')
            .bind(c.session_id).first();
          if (host) await releaseHostRow(env, host);
          await env.DB.prepare(
            'DELETE FROM presence WHERE kaiju_id = ?')
            .bind(c.kaiju_id).run();
          await env.DB.prepare(
            'DELETE FROM presence_sessions WHERE kaiju_id = ?')
            .bind(c.kaiju_id).run();
        }
        const sessionId = 's' + crypto.randomUUID().replace(/-/g, '');
        await env.DB.prepare(
          `INSERT INTO presence_sessions
           (kaiju_id, device_id, session_id, instance_hash, status,
            location, peer_id, game_version, created_at, last_seen,
            lease_expires_at, offline_at, takeover_count, attrs)
           VALUES (?, ?, ?, ?, 'online', ?, ?, ?, ?, ?, ?, ?, ?, '{}')`)
          .bind(kaiju.id, device.id, sessionId, instanceHash, location,
            cleanPeer(body.peerId), cleanVersion(body.gameVersion),
            now, now, now + INACTIVE_SEC * 1000,
            now + OFFLINE_SEC * 1000,
            takeoverCount + (live.length ? 1 : 0)).run();
        const row = await sessionRow(env, kaiju.id);
        await mirrorLegacyPresence(env, row, now);
        await markKaijuActive(env, kaiju, now, true);
        return ok(request, { session: publicSession(row, now),
          resumed: false, tookOver: live.length > 0,
          ...(await rosterSnapshot(env, now)) });
      }

      /* ----- heartbeat: renews the lease, returns the roster ----- */
      if (path === '/api/presence/heartbeat') {
        const auth = await requireSession(env, device, body, now);
        if (!auth.session) {
          return fail(request, auth.status, auth.error,
            { code: auth.code });
        }
        const location = cleanLocation(body);
        if (!location) {
          return fail(request, 400, 'unknown location',
            { code: 'bad_location' });
        }
        /* Inactive in a city = ejected server-side. A stale
           heartbeat still claiming the city is rejected; the
           client must re-handshake on the globe (cooldown). */
        if (statusForAge(now - auth.session.last_seen) === 'inactive' &&
            auth.session.location === 'world' && location !== 'world') {
          const attrs = parseAttrs(auth.kaiju.attrs);
          if (attrs.cityCooldownUntil > now) {
            return fail(request, 409,
              'lease went inactive in a city — ejected to the globe',
              { code: 'session_ejected',
                cityCooldownUntil: attrs.cityCooldownUntil });
          }
        }
        if (body.hpPct != null) {
          const hp = Number(body.hpPct);
          if (!isFinite(hp) || hp < 0 || hp > 100) {
            return fail(request, 400, 'hpPct must be 0-100',
              { code: 'bad_hp' });
          }
          await env.DB.prepare(
            'UPDATE kaiju SET hp_pct = ?, hp_updated_at = ? WHERE id = ?')
            .bind(hp, now, auth.kaiju.id).run();
        }
        if (isPlainObject(body.attrs)) {
          const merged = cleanAttrs(body.attrs,
            parseAttrs(auth.kaiju.attrs));
          await env.DB.prepare('UPDATE kaiju SET attrs = ? WHERE id = ?')
            .bind(JSON.stringify(merged), auth.kaiju.id).run();
        }
        const next = await touchSession(env, auth.session, {
          location,
          peerId: body.peerId !== undefined
            ? cleanPeer(body.peerId) : undefined,
          gameVersion: cleanVersion(body.gameVersion) }, now);
        await markKaijuActive(env, auth.kaiju, now, false);
        /* Piggybacked host renewal: only the session that owns
           the claim can renew it; a stale host is told plainly. */
        let host = null;
        if (isPlainObject(body.host) && isSlug(body.host.citySlug)) {
          const row = await env.DB.prepare(
            'SELECT * FROM presence_city_hosts WHERE city_slug = ?')
            .bind(body.host.citySlug).first();
          if (row && row.session_id === next.session_id &&
              row.epoch === (Number(body.host.epoch) || row.epoch)) {
            await env.DB.prepare(
              `UPDATE presence_city_hosts SET peer_id = ?, last_seen = ?,
               lease_expires_at = ? WHERE city_slug = ?`)
              .bind(cleanPeer(body.host.peerId) || row.peer_id, now,
                now + HOST_LEASE_SEC * 1000, body.host.citySlug).run();
            host = { citySlug: body.host.citySlug, kaijuId: row.kaiju_id,
              peerId: cleanPeer(body.host.peerId) || row.peer_id,
              epoch: row.epoch,
              leaseExpiresAt: now + HOST_LEASE_SEC * 1000 };
            await mirrorCityHost(env,
              { city_slug: host.citySlug, kaiju_id: host.kaijuId,
                peer_id: host.peerId }, now);
          } else if (row) {
            host = { citySlug: body.host.citySlug, replaced: true,
              kaijuId: row.kaiju_id, epoch: row.epoch };
          }
        }
        return ok(request, { session: publicSession(next, now), host,
          ...(await rosterSnapshot(env, now)) });
      }

      /* ----- logout: offline at once, host claim released ----- */
      if (path === '/api/presence/logout') {
        const auth = await requireSession(env, device, body, now);
        if (!auth.session) {
          /* Already kicked/expired: the goal state is reached. */
          return ok(request, { loggedOut: true, alreadyGone: true,
            code: auth.code });
        }
        const host = await env.DB.prepare(
          'SELECT * FROM presence_city_hosts WHERE session_id = ?')
          .bind(auth.session.session_id).first();
        if (host) await releaseHostRow(env, host);
        await env.DB.prepare(
          `UPDATE presence_sessions SET status = 'offline',
           location = 'world', peer_id = NULL, last_seen = ?,
           lease_expires_at = ?, offline_at = ?
           WHERE kaiju_id = ? AND session_id = ?`)
          .bind(now, now, now, auth.session.kaiju_id,
            auth.session.session_id).run();
        await env.DB.prepare('DELETE FROM presence WHERE kaiju_id = ?')
          .bind(auth.session.kaiju_id).run();
        await markKaijuActive(env, auth.kaiju, now, true);
        return ok(request, { loggedOut: true });
      }

      /* ----- city host claim, tied to the session ----- */
      if (path === '/api/presence/host/claim' ||
          path === '/api/presence/host/heartbeat' ||
          path === '/api/presence/host/release') {
        const auth = await requireSession(env, device, body, now);
        if (!auth.session) {
          return fail(request, auth.status, auth.error,
            { code: auth.code });
        }
        if (!isSlug(body.citySlug)) {
          return fail(request, 400, 'unknown city',
            { code: 'bad_city' });
        }
        const slug = body.citySlug;
        const existing = await env.DB.prepare(
          'SELECT * FROM presence_city_hosts WHERE city_slug = ?')
          .bind(slug).first();
        const epochIn = Math.max(1, Math.floor(Number(body.epoch) || 1));

        if (path === '/api/presence/host/release') {
          if (existing &&
              existing.session_id === auth.session.session_id) {
            await releaseHostRow(env, existing);
            if (body.standingPct != null || body.empty != null) {
              await ensureCityRow(env, slug, now);
              await env.DB.prepare(
                `UPDATE cities SET
                 standing_pct = COALESCE(?, standing_pct),
                 empty_since = CASE WHEN ? THEN ? ELSE empty_since END,
                 updated_at = ? WHERE slug = ?`)
                .bind(body.standingPct == null ? null
                    : clampPct(body.standingPct),
                  body.empty ? 1 : 0, now, now, slug).run();
            }
            return ok(request, { released: true, citySlug: slug });
          }
          return ok(request, { released: false, citySlug: slug,
            code: 'not_host' });
        }

        if (path === '/api/presence/host/heartbeat') {
          if (!existing ||
              existing.session_id !== auth.session.session_id ||
              existing.epoch !== epochIn) {
            return fail(request, 409,
              'you are not the city host (claim replaced or expired)',
              { code: 'host_replaced',
                host: existing ? { kaijuId: existing.kaiju_id,
                  epoch: existing.epoch } : null });
          }
          await env.DB.prepare(
            `UPDATE presence_city_hosts SET peer_id = ?, last_seen = ?,
             lease_expires_at = ? WHERE city_slug = ?`)
            .bind(cleanPeer(body.peerId) || existing.peer_id, now,
              now + HOST_LEASE_SEC * 1000, slug).run();
          await touchSession(env, auth.session,
            { location: slug,
              peerId: cleanPeer(body.peerId) || undefined }, now);
          await markKaijuActive(env, auth.kaiju, now, false);
          await mirrorCityHost(env,
            { city_slug: slug, kaiju_id: existing.kaiju_id,
              peer_id: cleanPeer(body.peerId) || existing.peer_id }, now);
          return ok(request, { host: true, citySlug: slug,
            epoch: existing.epoch,
            leaseExpiresAt: now + HOST_LEASE_SEC * 1000 });
        }

        /* claim */
        const existingLive = existing &&
          existing.lease_expires_at > now;
        const mine = existing &&
          existing.session_id === auth.session.session_id;
        const shadowTakeover = existingLive && !mine &&
          body.reason === 'shadow-promotion' &&
          epochIn > existing.epoch;
        if (existingLive && !mine && !shadowTakeover) {
          const hostKaiju = await env.DB.prepare(
            'SELECT name FROM kaiju WHERE id = ?')
            .bind(existing.kaiju_id).first();
          return ok(request, { host: false, citySlug: slug,
            code: 'host_taken',
            hostKaijuId: existing.kaiju_id,
            hostName: hostKaiju ? hostKaiju.name : null,
            hostPeerId: existing.peer_id || null,
            hostEpoch: existing.epoch,
            hostLeaseExpiresAt: existing.lease_expires_at });
        }
        const epoch = mine ? existing.epoch
          : Math.max(epochIn, (existing ? existing.epoch + 1 : 1));
        await env.DB.prepare(
          `INSERT INTO presence_city_hosts
           (city_slug, kaiju_id, device_id, session_id, peer_id, epoch,
            claimed_at, last_seen, lease_expires_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(city_slug) DO UPDATE SET
             kaiju_id = excluded.kaiju_id,
             device_id = excluded.device_id,
             session_id = excluded.session_id,
             peer_id = excluded.peer_id, epoch = excluded.epoch,
             claimed_at = excluded.claimed_at,
             last_seen = excluded.last_seen,
             lease_expires_at = excluded.lease_expires_at`)
          .bind(slug, auth.kaiju.id, device.id,
            auth.session.session_id, cleanPeer(body.peerId), epoch,
            mine ? existing.claimed_at : now, now,
            now + HOST_LEASE_SEC * 1000).run();
        await touchSession(env, auth.session,
          { location: slug,
            peerId: cleanPeer(body.peerId) || undefined }, now);
        await markKaijuActive(env, auth.kaiju, now, false);
        await mirrorCityHost(env,
          { city_slug: slug, kaiju_id: auth.kaiju.id,
            peer_id: cleanPeer(body.peerId) }, now);
        return ok(request, { host: true, citySlug: slug,
          hostKaijuId: auth.kaiju.id, epoch,
          leaseExpiresAt: now + HOST_LEASE_SEC * 1000,
          ...(await rosterSnapshot(env, now)) });
      }

      return fail(request, 404, 'unknown endpoint',
        { code: 'unknown_endpoint' });
    } catch (err) {
      return fail(request, 500,
        'server error: ' + (err && err.message ? err.message : 'unknown'),
        { code: 'server_error' });
    }
  }
};
