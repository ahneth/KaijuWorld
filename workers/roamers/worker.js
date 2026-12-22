/* kaiju-roamers-api v1.5.0 (game v1.16.3)
Deployed by GitHub Actions (wrangler) - do NOT paste into
Cloudflare dashboard. Edit this file in GitHub, commit, and
the deploy-roamers workflow ships it. D1 binding DB is
declared in wrangler.toml. All roamer tuning lives in the
D1 config document - tune by SQL, no redeploy needed.
Do NOT touch kaiju-world-api or kaiju-names-api. */

/* ===== roamers-api/http.js ===== */
/* Tiny shared HTTP helpers (duplicated per worker on purpose:
each worker must paste/deploy on its own). */
const VERSION = '1.5.0';
const GAME_ORIGIN = 'https://ahneth.github.io';
function corsHeaders(request) {
const origin = request.headers.get('Origin');
const h = {
'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
'Access-Control-Allow-Headers':
'Content-Type, X-Device-Id, X-Device-Secret, X-Game-Version',
'Access-Control-Max-Age': '86400', 'Vary': 'Origin'
};
if (origin && (origin === GAME_ORIGIN || origin === 'null' ||
/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)))
h['Access-Control-Allow-Origin'] = origin;
return h;
}
function json(request, status, obj) {
return new Response(JSON.stringify(obj), { status,
headers: Object.assign({ 'Content-Type': 'application/json' },
corsHeaders(request)) });
}
const ok = (request, obj) => json(request, 200,
Object.assign({ ok: true, version: VERSION, serverTime: Date.now() }, obj || {}));
const fail = (request, status, error, extra) => json(request, status,
Object.assign({ ok: false, version: VERSION, error }, extra || {}));
const isPlainObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = v => JSON.parse(JSON.stringify(v));
const clampNum = (v, fallback, min, max) => {
const n = Number(v);
return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};
const clampInt = (v, fallback, min, max) =>
Math.round(clampNum(v, fallback, min, max));
const cleanBool = (v, fallback) =>
typeof v === 'boolean' ? v : fallback;
const clampPct = v => Math.max(0, Math.min(100, Number(v) || 0));
const isId = s => typeof s === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(s);
const isSecret = s =>
typeof s === 'string' && s.length >= 32 && s.length <= 128;
const nameKeyOf = name =>
String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
function parseAttrs(raw) {
try { const v = JSON.parse(raw || '{}'); return isPlainObject(v) ? v : {}; }
catch (e) { return {}; }
}
async function sha256Hex(text) {
const buf = await crypto.subtle.digest('SHA-256',
new TextEncoder().encode(text));
return [...new Uint8Array(buf)]
.map(b => b.toString(16).padStart(2, '0')).join('');
}
function safeEqual(a, b) {
if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length)
return false;
let d = 0;
for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
return d === 0;
}

/* ===== roamers-api/config.js ===== */
/* Roamer config: reads the SAME nested JSON document the main
worker serves (config table, key 'world'), deep-merged over
small built-in defaults. Only the fields roamers need are
defaulted/sanitised here; species/cities/colours added in the
document are picked up automatically. v1.5.0: birth/rebirth
level-spread tiers — Min from kaiju active in the last
roamers.birthTierActiveDays (default 3), Max from ALL player
kaiju, slots 1 weak / 3 medium / 2 medium-high / 1 high,
DP +/- roamers.birthDpSpreadPct (see tick.js).
v1.2.1: EVERY roamer
tunable is in the document — "roamers" (count, caps, timers,
travel shape, floor range/step, damage, DP spread, regen,
claim/report limits, name pool shape, enabled), "rules"
(city cap, entry gate) and "world" (recovery, presence,
regen, config cache). Edit D1 data to tune; no code change.
Unknown sections (e.g. roamers.ai, read by the game host)
pass through untouched. */
const DEFAULTS = {
"species": [
{
"id": "godzilla",
"enabled": true
},
{
"id": "ghidorah",
"enabled": true
},
{
"id": "mecha",
"enabled": true
},
{
"id": "gamera",
"enabled": true
},
{
"id": "mothra",
"enabled": true
},
{
"id": "kong",
"enabled": true
}
],
"colours": [
{
"id": "white",
"enabled": true
},
{
"id": "grey",
"enabled": true
},
{
"id": "black",
"enabled": true
},
{
"id": "red",
"enabled": true
},
{
"id": "pink",
"enabled": true
},
{
"id": "orange",
"enabled": true
},
{
"id": "yellow",
"enabled": true
},
{
"id": "green",
"enabled": true
},
{
"id": "mint",
"enabled": true
},
{
"id": "teal",
"enabled": true
},
{
"id": "blue",
"enabled": true
},
{
"id": "navy",
"enabled": true
},
{
"id": "purple",
"enabled": true
},
{
"id": "brown",
"enabled": true
},
{
"id": "gold",
"enabled": true
},
{
"id": "silver",
"enabled": true
}
],
"cities": [
{
"slug": "sf",
"lat": 37.77,
"lon": -122.42,
"enabled": true
},
{
"slug": "nyc",
"lat": 40.71,
"lon": -74.01,
"enabled": true
},
{
"slug": "london",
"lat": 51.51,
"lon": -0.13,
"enabled": true
},
{
"slug": "paris",
"lat": 48.85,
"lon": 2.35,
"enabled": true
},
{
"slug": "hk",
"lat": 22.32,
"lon": 114.17,
"enabled": true
},
{
"slug": "tokyo",
"lat": 35.68,
"lon": 139.69,
"enabled": true
},
{
"slug": "rio",
"lat": -22.91,
"lon": -43.17,
"enabled": true
},
{
"slug": "rome",
"lat": 41.9,
"lon": 12.5,
"enabled": true
},
{
"slug": "cairo",
"lat": 30.04,
"lon": 31.24,
"enabled": true
},
{
"slug": "moscow",
"lat": 55.76,
"lon": 37.62,
"enabled": true
},
{
"slug": "delhi",
"lat": 28.61,
"lon": 77.21,
"enabled": true
},
{
"slug": "beijing",
"lat": 39.9,
"lon": 116.4,
"enabled": true
},
{
"slug": "seoul",
"lat": 37.57,
"lon": 126.98,
"enabled": true
},
{
"slug": "sydney",
"lat": -33.87,
"lon": 151.21,
"enabled": true
},
{
"slug": "honolulu",
"lat": 21.31,
"lon": -157.86,
"enabled": true
},
{
"slug": "dubai",
"lat": 25.2,
"lon": 55.27,
"enabled": true
},
{
"slug": "buenosaires",
"lat": -34.6,
"lon": -58.38,
"enabled": true
},
{
"slug": "capetown",
"lat": -33.92,
"lon": 18.42,
"enabled": true
},
{
"slug": "mexicocity",
"lat": 19.43,
"lon": -99.13,
"enabled": true
},
{
"slug": "singapore",
"lat": 1.35,
"lon": 103.82,
"enabled": true
}
],
"progression": {
"levelCap": 200,
"levelCurve": {
"coefficient": 50,
"exponent": 2,
"type": "quadratic"
}
},
"rules": {
"maxPlayersPerCity": 4,
"minEnterRecoveryPct": 25
},
"world": {
"cityRecoveryMinutes": 30,
"configCacheSec": 5,
"presenceExpirySec": 45,
"hpRegenPctPerMin": 10,
"leaderboardSize": 50
},
"roamers": {
"aggroRange": 1600,
"birthDpSpreadPct": 30,
"birthTierActiveDays": 3,
"birthTierMinPercentile": 20,
"birthTierSpreadFractions": [0, 0.2, 0.2, 0.2, 0.4, 0.4, 0.6],
"birthHpPct": 100,
"claimFreshSec": 60,
"count": 7,
"emptyCityDamagePctPerMin": 1.5,
"emptyCityFloorPct": 60,
"emptyCityFloorMinPct": 50,
"emptyCityFloorMaxPct": 70,
"emptyCityFloorStepPct": 0.1,
"enabled": true,
"fallbackDp": 1000,
"hpRegenPctPerMin": 10,
"maxDpGainPerReport": 50000,
"maxNames": 200,
"maxPerCity": 2,
"maxReportsPerRequest": 8,
"names": [
"VOIDZILLA",
"King Bananas",
"Moth Queen",
"SIR STOMPS",
"Doom Turtle",
"CAPTAIN CRUSH",
"Gloomzilla",
"Princess Rampage",
"OLD MAN THUNDER",
"Sushi Destroyer",
"BARON VON BITE",
"Mega Noodle",
"QUEEN QUAKE",
"Turbo Tortoise",
"LORD LAVA",
"Biscuit Bandit",
"GENERAL GRRR",
"Madame Tsunami",
"KAIJU KEVIN",
"Duchess Doom",
"ROBO REX",
"Pickle Monster",
"SULTAN SMASH",
"Grannyzilla",
"CAPTAIN CHAOS",
"Moon Moth",
"BIG BAD BANANA",
"Doctor Stomp",
"EMPEROR EGG",
"Waffle Warrior",
"NIGHTMARE NANA",
"Sir Chompalot",
"QUEEN KONG JR",
"Panic Button",
"LORD OF SNACKS",
"Godzilla Auntie",
"MAJOR MAYHEM",
"Bubble Trouble",
"KING CRABCAKE",
"Volcano Vicky",
"SIR ROARSALOT",
"Donut Destroyer",
"MAMA QUAKE",
"Professor Pounce",
"CHIEF CHOMP",
"Lady Lava",
"BARON BUBBLES",
"Uncle Earthquake"
],
"nameMaxLength": 24,
"nameVariantMaxSuffix": 99,
"nearestCityChoices": 3,
"noDestinationRetryMinutes": 1,
"respawnMinutes": 10,
"stayMaxMinutes": 10,
"stayMinMinutes": 5,
"travelDistanceBaseDeg": 60,
"travelFactorMax": 2,
"travelFactorMin": 0.5,
"travelMinutes": 1.5
}
};

function identityOf(item) {
if (!isPlainObject(item)) return null;
if (typeof item.id === 'string') return 'id:' + item.id;
if (typeof item.slug === 'string') return 'slug:' + item.slug;
return null;
}
function deepMerge(base, override) {
if (Array.isArray(base) && Array.isArray(override)) {
const baseIds = base.map(identityOf), overIds = override.map(identityOf);
if (baseIds.some(Boolean) || overIds.some(Boolean)) {
const out = base.map(clone), pos = new Map();
out.forEach((item, i) => { const id = identityOf(item);
if (id) pos.set(id, i); });
for (const item of override) {
const id = identityOf(item);
if (id && pos.has(id)) out[pos.get(id)] = deepMerge(out[pos.get(id)], item);
else { if (id) pos.set(id, out.length); out.push(clone(item)); }
}
return out;
}
return clone(override);
}
if (isPlainObject(base) && isPlainObject(override)) {
const out = clone(base);
for (const key of Object.keys(override))
out[key] = key in out ? deepMerge(out[key], override[key])
: clone(override[key]);
return out;
}
return clone(override);
}

function sanitize(cfg) {
const list = (v, key) => (Array.isArray(v) ? v : [])
.filter(x => isPlainObject(x) && typeof x[key] === 'string')
.map(x => Object.assign({}, x, { enabled: x.enabled !== false }));
cfg.species = list(cfg.species, 'id');
cfg.colours = list(cfg.colours, 'id');
cfg.cities = list(cfg.cities, 'slug').map(c => Object.assign(c, {
lat: clampNum(c.lat, 0, -90, 90), lon: clampNum(c.lon, 0, -180, 180) }));
if (!cfg.species.length) cfg.species = clone(DEFAULTS.species);
if (!cfg.colours.length) cfg.colours = clone(DEFAULTS.colours);
if (!cfg.cities.length) cfg.cities = clone(DEFAULTS.cities);
cfg.progression = isPlainObject(cfg.progression)
? cfg.progression : {};
cfg.progression.levelCap =
clampInt(cfg.progression.levelCap, 200, 1, 1000);
cfg.progression.levelCurve =
isPlainObject(cfg.progression.levelCurve)
? cfg.progression.levelCurve : {};
cfg.progression.levelCurve.coefficient = clampNum(
cfg.progression.levelCurve.coefficient, 50, 0.0001, 1000000);
cfg.progression.levelCurve.exponent = clampNum(
cfg.progression.levelCurve.exponent, 2, 0.1, 10);
cfg.progression.levelCurve.type = 'quadratic';
cfg.rules = isPlainObject(cfg.rules) ? cfg.rules : {};
cfg.rules.maxPlayersPerCity =
clampInt(cfg.rules.maxPlayersPerCity, 4, 1, 16);
cfg.rules.minEnterRecoveryPct =
clampNum(cfg.rules.minEnterRecoveryPct, 25, 0, 100);
cfg.world = isPlainObject(cfg.world) ? cfg.world : {};
cfg.world.cityRecoveryMinutes =
clampNum(cfg.world.cityRecoveryMinutes, 30, 1, 10080);
cfg.world.presenceExpirySec =
clampNum(cfg.world.presenceExpirySec, 45, 5, 3600);
cfg.world.hpRegenPctPerMin =
clampNum(cfg.world.hpRegenPctPerMin, 10, 0, 100);
cfg.world.leaderboardSize = clampInt(cfg.world.leaderboardSize, 50, 1, 500);
cfg.world.configCacheSec =
clampNum(cfg.world.configCacheSec, 5, 0, 3600);
cfg.roamers = isPlainObject(cfg.roamers) ? cfg.roamers : {};
const rm = cfg.roamers, d = DEFAULTS.roamers;
rm.enabled = cleanBool(rm.enabled, true);
rm.count = clampInt(rm.count, d.count, 0, 32);
rm.maxPerCity = clampInt(rm.maxPerCity, d.maxPerCity, 0, 16);
rm.birthDpSpreadPct = clampNum(rm.birthDpSpreadPct, d.birthDpSpreadPct, 0, 95);
/* v1.5.0 level-spread birth tiers (see tick.js): Min counts
only kaiju active in the last birthTierActiveDays (default 3) */
rm.birthTierActiveDays = clampNum(rm.birthTierActiveDays,
d.birthTierActiveDays, 0, 3650);
rm.birthTierMinPercentile = clampNum(rm.birthTierMinPercentile,
d.birthTierMinPercentile, 0, 100);
rm.birthTierSpreadFractions =
(Array.isArray(rm.birthTierSpreadFractions)
? rm.birthTierSpreadFractions : d.birthTierSpreadFractions)
.map(v => clampNum(v, 0, 0, 1)).slice(0, 32);
if (!rm.birthTierSpreadFractions.length)
rm.birthTierSpreadFractions = d.birthTierSpreadFractions.slice();
/* v1.5.0 slot mix is 1 weak / 3 medium / 2 medium-high / 1 high.
A D1 document still carrying the exact v1.4.0 default
[0,0,.2,.2,.4,.4,.6] (2 weak) is that old default, not a
tuning choice: migrate it so the new mix actually lands.
Any other fractions in the document are honoured as tuned. */
const legacyFractions = [0, 0, 0.2, 0.2, 0.4, 0.4, 0.6];
if (rm.birthTierSpreadFractions.length === legacyFractions.length &&
rm.birthTierSpreadFractions.every((v, i) =>
Math.abs(v - legacyFractions[i]) < 1e-9))
rm.birthTierSpreadFractions = d.birthTierSpreadFractions.slice();
rm.fallbackDp = clampNum(rm.fallbackDp, d.fallbackDp, 0, 1000000000);
rm.stayMinMinutes = clampNum(rm.stayMinMinutes, d.stayMinMinutes, 0.05, 1440);
rm.stayMaxMinutes = clampNum(rm.stayMaxMinutes, d.stayMaxMinutes,
rm.stayMinMinutes, 1440);
rm.respawnMinutes = clampNum(rm.respawnMinutes, d.respawnMinutes, 0, 10080);
rm.travelMinutes = clampNum(rm.travelMinutes, d.travelMinutes, 0.05, 1440);
rm.emptyCityFloorPct = clampNum(rm.emptyCityFloorPct, d.emptyCityFloorPct, 0, 100);
/* v1.2.0 per-visit randomized floor range; legacy single
emptyCityFloorPct kept for old configs, roll uses min/max */
rm.emptyCityFloorMinPct = clampNum(rm.emptyCityFloorMinPct,
d.emptyCityFloorMinPct, 0, 100);
rm.emptyCityFloorMaxPct = clampNum(rm.emptyCityFloorMaxPct,
d.emptyCityFloorMaxPct, rm.emptyCityFloorMinPct, 100);
rm.emptyCityDamagePctPerMin = clampNum(rm.emptyCityDamagePctPerMin,
d.emptyCityDamagePctPerMin, 0, 100);
rm.hpRegenPctPerMin = clampNum(rm.hpRegenPctPerMin, d.hpRegenPctPerMin, 0, 100);
rm.aggroRange = clampNum(rm.aggroRange, d.aggroRange, 0, 100000);
rm.birthHpPct = clampNum(rm.birthHpPct, d.birthHpPct, 1, 100);
rm.claimFreshSec = clampNum(rm.claimFreshSec, d.claimFreshSec, 1, 3600);
rm.emptyCityFloorStepPct = clampNum(rm.emptyCityFloorStepPct,
d.emptyCityFloorStepPct, 0.01, 100);
/* hard safety ceiling stays in code: config may lower the
per-report DP gain cap, never raise it past 50000 */
rm.maxDpGainPerReport = clampInt(rm.maxDpGainPerReport,
d.maxDpGainPerReport, 0, 50000);
rm.maxNames = clampInt(rm.maxNames, d.maxNames, 1, 1000);
rm.maxReportsPerRequest = clampInt(rm.maxReportsPerRequest,
d.maxReportsPerRequest, 1, 32);
rm.nameMaxLength = clampInt(rm.nameMaxLength, d.nameMaxLength, 4, 64);
rm.nameVariantMaxSuffix = clampInt(rm.nameVariantMaxSuffix,
d.nameVariantMaxSuffix, 2, 9999);
rm.nearestCityChoices = clampInt(rm.nearestCityChoices,
d.nearestCityChoices, 1, 128);
rm.noDestinationRetryMinutes = clampNum(rm.noDestinationRetryMinutes,
d.noDestinationRetryMinutes, 0.01, 1440);
rm.travelDistanceBaseDeg = clampNum(rm.travelDistanceBaseDeg,
d.travelDistanceBaseDeg, 1, 360);
rm.travelFactorMin = clampNum(rm.travelFactorMin, d.travelFactorMin, 0, 100);
rm.travelFactorMax = clampNum(rm.travelFactorMax, d.travelFactorMax,
rm.travelFactorMin, 100);
rm.names = (Array.isArray(rm.names) ? rm.names : [])
.filter(n => typeof n === 'string' && n.trim())
.map(n => n.trim().replace(/\s+/g, ' ').slice(0, rm.nameMaxLength))
.slice(0, rm.maxNames);
if (!rm.names.length) rm.names = d.names.slice(0, rm.maxNames);
return cfg;
}

let cache = null, cacheAt = 0, cacheMs = 5000;
async function loadConfig(env) {
if (cache && Date.now() - cacheAt < cacheMs) return cache;
let doc = null, version = 1;
try {
const row = await env.DB.prepare(
"SELECT document, version FROM config WHERE key = 'world'").first();
if (row) { doc = JSON.parse(row.document); version = row.version || 1; }
} catch (e) { /* config table/doc missing: defaults rule */ }
const merged = isPlainObject(doc)
? deepMerge(clone(DEFAULTS), doc) : clone(DEFAULTS);
cache = { config: sanitize(merged), version };
cacheAt = Date.now();
cacheMs = cache.config.world.configCacheSec * 1000;
return cache;
}
const cityBySlug = (cfg, slug) =>
cfg.cities.find(c => c.slug === slug) || null;

/* ===== roamers-api/db.js ===== */
/* D1 access for roamers: schema, device auth, city rows.
Shares the main worker's database (binding DB): reads kaiju /
presence / cities / config, writes only the roamers table and
city standing % while a roamer damages an empty city. */
let ensured = null;
/* v1.0.1 self-migration (game v1.9.1): the live v1.2.0 database
has NO kaiju.name_key column (only kaiju-names-api added it, and
only once it was hit), so SELECT name_key crashed every roamer
tick and no roamers ever spawned. On first request this worker
now repairs everything it needs, idempotently, no SQL for the
owner: roamers table, any missing roamers columns (a partial
earlier table included), kaiju.name_key + index. Every step is
try/catch so re-runs and races are harmless. */
const ROAMER_COLUMNS = {
slot: 'INTEGER NOT NULL DEFAULT 0', name: "TEXT NOT NULL DEFAULT ''",
name_key: 'TEXT', species: "TEXT NOT NULL DEFAULT 'godzilla'",
colour: "TEXT NOT NULL DEFAULT 'grey'",
dp: 'INTEGER NOT NULL DEFAULT 0', hp_pct: 'REAL NOT NULL DEFAULT 100',
hp_updated_at: 'INTEGER NOT NULL DEFAULT 0',
state: "TEXT NOT NULL DEFAULT 'city'", city_slug: 'TEXT',
from_slug: 'TEXT', to_slug: 'TEXT', depart_at: 'INTEGER',
arrive_at: 'INTEGER', stay_until: 'INTEGER', respawn_at: 'INTEGER',
born_at: 'INTEGER NOT NULL DEFAULT 0', claimed_by: 'TEXT',
claim_at: 'INTEGER NOT NULL DEFAULT 0',
last_tick_at: 'INTEGER NOT NULL DEFAULT 0',
attrs: "TEXT NOT NULL DEFAULT '{}'"
};
async function tableColumns(env, table) {
try {
const r = await env.DB.prepare(
'PRAGMA table_info(' + table + ')').all();
return (r.results || []).map(c => c.name);
} catch (e) { return []; }
}
async function addColumnIfMissing(env, table, cols, name, decl) {
if (cols.includes(name)) return;
try {
await env.DB.prepare(
'ALTER TABLE ' + table + ' ADD COLUMN ' + name + ' ' + decl).run();
} catch (e) { /* duplicate column / race: already repaired */ }
}
function ensureSchema(env) {
if (ensured) return ensured;
ensured = (async () => {
await env.DB.prepare(`CREATE TABLE IF NOT EXISTS roamers (
id TEXT PRIMARY KEY, slot INTEGER NOT NULL, name TEXT NOT NULL,
name_key TEXT, species TEXT NOT NULL, colour TEXT NOT NULL,
dp INTEGER NOT NULL DEFAULT 0, hp_pct REAL NOT NULL DEFAULT 100,
hp_updated_at INTEGER NOT NULL DEFAULT 0,
state TEXT NOT NULL DEFAULT 'city', city_slug TEXT,
from_slug TEXT, to_slug TEXT, depart_at INTEGER, arrive_at INTEGER,
stay_until INTEGER, respawn_at INTEGER, born_at INTEGER NOT NULL,
claimed_by TEXT, claim_at INTEGER NOT NULL DEFAULT 0,
last_tick_at INTEGER NOT NULL DEFAULT 0,
attrs TEXT NOT NULL DEFAULT '{}')`).run();
const rcols = await tableColumns(env, 'roamers');
for (const name of Object.keys(ROAMER_COLUMNS))
await addColumnIfMissing(env, 'roamers', rcols, name,
ROAMER_COLUMNS[name]);
try {
await env.DB.prepare(
'CREATE INDEX IF NOT EXISTS idx_roamers_city ON roamers(state, city_slug)'
).run();
} catch (e) {}
/* the actual v1.9.0 crash: kaiju.name_key may not exist yet */
const kcols = await tableColumns(env, 'kaiju');
if (kcols.length) {
await addColumnIfMissing(env, 'kaiju', kcols, 'name_key', 'TEXT');
/* v1.5.0: kaiju.last_active_at drives the tier Min. The
presence worker owns stamping it, but repair + backfill here
too so deploy order can never crash the tick or read a
missing column (same lesson as name_key above). */
await addColumnIfMissing(env, 'kaiju', kcols, 'last_active_at', 'INTEGER');
await addColumnIfMissing(env, 'kaiju', kcols, 'updated_at',
'INTEGER NOT NULL DEFAULT 0');
await addColumnIfMissing(env, 'kaiju', kcols, 'hp_updated_at',
'INTEGER NOT NULL DEFAULT 0');
await addColumnIfMissing(env, 'kaiju', kcols, 'deleted_at', 'INTEGER');
try {
await env.DB.prepare(
'CREATE INDEX IF NOT EXISTS idx_kaiju_name_key ON kaiju(name_key)'
).run();
} catch (e) {}
try {
await env.DB.prepare(
'CREATE INDEX IF NOT EXISTS idx_kaiju_last_active ' +
'ON kaiju(last_active_at)').run();
} catch (e) {}
/* presence tables only if the presence worker has never run:
same shape it creates, so its CREATE IF NOT EXISTS and the
backfill below are safe either way round. */
try {
await env.DB.prepare(`CREATE TABLE IF NOT EXISTS presence (
kaiju_id TEXT PRIMARY KEY, device_id TEXT NOT NULL,
city_slug TEXT, peer_id TEXT, last_seen INTEGER NOT NULL)`).run();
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
/* one-time backfill, NULL rows only: newest timestamp the
kaiju already has (progress/HP write or presence sighting) */
await env.DB.prepare(
`UPDATE kaiju SET last_active_at = MAX(
COALESCE(updated_at, 0), COALESCE(hp_updated_at, 0),
COALESCE((SELECT MAX(last_seen) FROM presence_sessions
WHERE presence_sessions.kaiju_id = kaiju.id), 0),
COALESCE((SELECT MAX(last_seen) FROM presence
WHERE presence.kaiju_id = kaiju.id), 0))
WHERE last_active_at IS NULL`).run();
} catch (e) { /* tier query still has its MAX(...) fallbacks */ }
}
})().catch(e => { ensured = null; throw e; });
return ensured;
}

async function readBody(request) {
const text = await request.text();
if (text.length > 16384) return { error: 'body too large' };
if (!text) return { body: {} };
try {
const body = JSON.parse(text);
return { body: isPlainObject(body) ? body : {} };
} catch (e) { return { error: 'invalid JSON' }; }
}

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
'SELECT * FROM kaiju WHERE id = ? AND device_id = ? AND deleted_at IS NULL')
.bind(kaijuId, deviceId).first();
}

async function ensureCityRow(env, slug, now) {
await env.DB.prepare(
`INSERT OR IGNORE INTO cities
(slug, standing_pct, empty_since, updated_at, host_peer_id,
host_kaiju_id, host_heartbeat, attrs)
VALUES (?, 100, NULL, ?, NULL, NULL, 0, '{}')`).bind(slug, now).run();
return env.DB.prepare('SELECT * FROM cities WHERE slug = ?')
.bind(slug).first();
}

function recoveryNow(city, occupantCount, now, cfg) {
const base = clampPct(city.standing_pct);
if (occupantCount > 0 || city.empty_since == null) return base;
const fullMs = cfg.world.cityRecoveryMinutes * 60000;
return clampPct(base + (now - city.empty_since) / fullMs * 100);
}

/* ===== roamers-api/tick.js ===== */
/* CPU roamer world tick (lazy: runs when the game asks).
Births/rebirths, travel between nearby cities, stay timers
locked while players are in the city, empty-city damage down
to a per-visit randomized floor (v1.2.0: rolled 50-70% on
entry/claim, persisted in roamers.attrs for that visit,
roamer leaves at its rolled floor), HP regen — timestamp
maths, no cron, almost
no processing cost. Birth/rebirth follows level-spread tiers
(v1.5.0): Min is the 20th-percentile level of kaiju ACTIVE in
the last birthTierActiveDays (default 3) — quitters who never
come back stop dragging the weak tier down, and returning or
new players pull it back automatically — Max is the highest
level of ALL player kaiju, slots ladder Min / +20% / +40% /
+60% of the level spread (1 weak, 3 medium, 2 medium-high,
1 high), DP then rolls +/- spread. */
/* claim lease freshness: config roamers.claimFreshSec (60) */
const claimFreshMs = cfg =>
((cfg.roamers && cfg.roamers.claimFreshSec) || 60) * 1000;
/* v1.2.0 randomized empty-city floor, per roamer per city
visit. Rolled on entry (birth into a city / travel arrival)
or on claim / first tick for rows already in a city, then
persisted in attrs {emptyCityFloorPct, floorCitySlug} so it
survives ticks, claims and worker restarts for the whole
visit. Cleared on depart/death: next city re-rolls. Range:
config roamers.emptyCityFloorMinPct/MaxPct (50/70). */
function rollEmptyCityFloor(cfg) {
const rm = cfg.roamers || {};
const lo = rm.emptyCityFloorMinPct == null ? 50 : rm.emptyCityFloorMinPct;
const hi = Math.max(lo,
rm.emptyCityFloorMaxPct == null ? 70 : rm.emptyCityFloorMaxPct);
const step = rm.emptyCityFloorStepPct > 0 ? rm.emptyCityFloorStepPct : 0.1;
return clampPct(Math.round(Math.round((lo + Math.random() * (hi - lo)) / step) * step * 10000) / 10000);
}
function roamerFloorPct(row) {
if (!row || row.state !== 'city' || !row.city_slug) return null;
const attrs = parseAttrs(row.attrs);
if (attrs.floorCitySlug !== row.city_slug) return null;
const n = Number(attrs.emptyCityFloorPct);
return Number.isFinite(n) ? clampPct(n) : null;
}
/* returns {floor, changed}; caller persists row.attrs if changed */
function ensureRoamerFloor(row, cfg) {
const existing = roamerFloorPct(row);
if (existing != null) return { floor: existing, changed: false };
if (!row || row.state !== 'city' || !row.city_slug)
return { floor: null, changed: false };
const attrs = parseAttrs(row.attrs);
attrs.emptyCityFloorPct = rollEmptyCityFloor(cfg);
attrs.floorCitySlug = row.city_slug;
row.attrs = JSON.stringify(attrs);
return { floor: attrs.emptyCityFloorPct, changed: true };
}
function clearRoamerFloor(row) {
const attrs = parseAttrs(row.attrs);
if (!('emptyCityFloorPct' in attrs) && !('floorCitySlug' in attrs))
return false;
delete attrs.emptyCityFloorPct;
delete attrs.floorCitySlug;
row.attrs = JSON.stringify(attrs);
return true;
}
const randOf = list => list[Math.floor(Math.random() * list.length)];
function roamerHpPctNow(row, now, cfg) {
const base = row.hp_pct == null ? 100 : clampPct(row.hp_pct);
if (base >= 100 || !row.hp_updated_at) return base;
/* regen while travelling / off-screen; a live host claim means
the host simulation owns HP and reports it, so no free regen */
const claimed = row.state === 'city' && row.claimed_by &&
now - (row.claim_at || 0) <= claimFreshMs(cfg);
if (claimed || row.state === 'dead') return base;
return clampPct(base + Math.max(0, now - row.hp_updated_at) / 60000 *
cfg.roamers.hpRegenPctPerMin);
}
function publicRoamer(row, now, cfg) {
return { id: row.id, slot: row.slot, name: row.name, species: row.species,
colour: row.colour, dp: row.dp, cpu: true,
hpPct: Math.round(roamerHpPctNow(row, now, cfg) * 10) / 10,
state: row.state, citySlug: row.city_slug || null,
fromSlug: row.from_slug || null, toSlug: row.to_slug || null,
departAt: row.depart_at || null, arriveAt: row.arrive_at || null,
stayUntil: row.stay_until || null, respawnAt: row.respawn_at || null,
emptyCityFloorPct: roamerFloorPct(row),
floorCitySlug: roamerFloorPct(row) == null ? null : row.city_slug,
bornAt: row.born_at, claimedBy: row.claimed_by || null };
}
async function loadRoamerRows(env) {
return (await env.DB.prepare('SELECT * FROM roamers ORDER BY slot ASC')
.all()).results || [];
}
/* LEVEL-SPREAD BIRTH TIERS (v1.5.0), or null when the world
has no player kaiju at all. Players only: this reads the
kaiju table, never the roamers table, so roamers cannot drag
their own birth tiers around, and deleted kaiju (deleted_at
set) never count.
Min level = the roamers.birthTierMinPercentile (default 20th)
percentile level of kaiju ACTIVE in the last
roamers.birthTierActiveDays (default 3 days). "Active" is the
newest activity stamp the kaiju has: last_active_at (presence
login/heartbeat, backfilled), updated_at / hp_updated_at
(progress + HP writes) or a presence session / legacy
presence last_seen — so the window is right even before the
presence worker's next stamp lands. Inactive quitters age
out after 3 days; a returning or brand-new player is active
at once and the tiers re-aim on the next birth/rebirth.
Max level = the highest level of ALL player kaiju, active or
not: the top of the ladder stays anchored to the world
champion even while they are away.
If NOBODY was active in the window (world dormant longer
than that), Min falls back to the same percentile over all
kaiju rather than freezing births; the first player back
re-aims it immediately.
Each slot sits at Min + fraction x (Max-Min) LEVELS
(fractions: roamers.birthTierSpreadFractions, default
[0,.2,.2,.2,.4,.4,.6] = 1 weak, 3 medium, 2 medium-high,
1 high; slots past the list cycle it). Levels, not raw DP:
DP is quadratic, so a DP spread would leave no roamers where
most players actually are. The target level converts back
to DP on the progression curve, then rolls
+/-roamers.birthDpSpreadPct (default 30). Percentile =
linear interpolation between the nearest ranks; only the
percentile rank row(s) and the top row are fetched, however
big the world grows (DP order = level order). */
function dpThresholdForLevel(level, cfg) {
const curve = cfg.progression.levelCurve;
return Math.round(curve.coefficient *
Math.pow(Math.max(0, level - 1), curve.exponent));
}
function levelFromDpValue(dp, cfg) {
const cap = cfg.progression.levelCap;
const curve = cfg.progression.levelCurve;
const value = Math.max(0, Number(dp) || 0);
if (value <= 0) return 1;
let level = 1 + Math.floor(Math.pow(value / curve.coefficient,
1 / curve.exponent));
level = Math.max(1, Math.min(cap, level));
while (level < cap && dpThresholdForLevel(level + 1, cfg) <= value)
level++;
while (level > 1 && dpThresholdForLevel(level, cfg) > value)
level--;
return level;
}
const KAIJU_ACTIVE_EXPR = `MAX(COALESCE(last_active_at, 0),
COALESCE(updated_at, 0), COALESCE(hp_updated_at, 0),
COALESCE((SELECT MAX(last_seen) FROM presence_sessions
WHERE presence_sessions.kaiju_id = kaiju.id), 0),
COALESCE((SELECT MAX(last_seen) FROM presence
WHERE presence.kaiju_id = kaiju.id), 0))`;
async function activePlayerBirthTierLevels(env, cfg, now) {
const allCnt = await env.DB.prepare(
'SELECT COUNT(*) AS n FROM kaiju WHERE deleted_at IS NULL')
.first();
const nAll = allCnt ? Number(allCnt.n) || 0 : 0;
if (!nAll) return null;
const days = cfg.roamers.birthTierActiveDays == null
? 3 : cfg.roamers.birthTierActiveDays;
const cutoff = now - days * 86400000;
const activeWhere = 'deleted_at IS NULL AND ' +
KAIJU_ACTIVE_EXPR + ' >= ?';
const actCnt = await env.DB.prepare(
'SELECT COUNT(*) AS n FROM kaiju WHERE ' + activeWhere)
.bind(cutoff).first();
const nActive = actCnt ? Number(actCnt.n) || 0 : 0;
const useActive = nActive > 0;
const n = useActive ? nActive : nAll;
const pct = cfg.roamers.birthTierMinPercentile == null
? 20 : cfg.roamers.birthTierMinPercentile;
const rank = (n - 1) * Math.max(0, Math.min(100, pct)) / 100;
const lo = Math.floor(rank), hi = Math.ceil(rank);
const levelAtOffset = async offset => {
const q = useActive
? env.DB.prepare(
`SELECT COALESCE(dp, 0) AS dp FROM kaiju
WHERE ${activeWhere}
ORDER BY COALESCE(dp, 0) ASC LIMIT 1 OFFSET ?`)
.bind(cutoff, offset)
: env.DB.prepare(
`SELECT COALESCE(dp, 0) AS dp FROM kaiju
WHERE deleted_at IS NULL
ORDER BY COALESCE(dp, 0) ASC LIMIT 1 OFFSET ?`)
.bind(offset);
const row = await q.first();
return levelFromDpValue(row ? row.dp : 0, cfg);
};
const [loLevel, hiLevel, topRow] = await Promise.all([
levelAtOffset(lo), levelAtOffset(hi),
env.DB.prepare(
`SELECT COALESCE(dp, 0) AS dp FROM kaiju
WHERE deleted_at IS NULL
ORDER BY COALESCE(dp, 0) DESC LIMIT 1`).first()]);
const minLevel = loLevel + (hiLevel - loLevel) * (rank - lo);
return { minLevel,
maxLevel: levelFromDpValue(topRow ? topRow.dp : 0, cfg),
count: nAll, activeCount: nActive };
}
/* Birth/rebirth DP for one slot's tier. Null tier levels (no
player kaiju exist yet) = no birth this tick; the slot waits
for the first player kaiju. */
function birthDpForSlot(slot, tierLevels, cfg) {
if (!tierLevels) return null;
const fractions = (cfg.roamers.birthTierSpreadFractions &&
cfg.roamers.birthTierSpreadFractions.length)
? cfg.roamers.birthTierSpreadFractions
: [0, 0.2, 0.2, 0.2, 0.4, 0.4, 0.6];
const fraction = Math.max(0, Math.min(1,
fractions[Math.abs(Math.trunc(slot || 0)) % fractions.length]));
const targetLevel = Math.max(1, Math.min(cfg.progression.levelCap,
tierLevels.minLevel +
fraction * (tierLevels.maxLevel - tierLevels.minLevel)));
const curve = cfg.progression.levelCurve;
const baseDp = curve.coefficient *
Math.pow(Math.max(0, targetLevel - 1), curve.exponent);
const spread = cfg.roamers.birthDpSpreadPct / 100;
const factor = 1 + (Math.random() * 2 - 1) * spread;
return Math.max(0, Math.round(baseDp * factor));
}
async function roamerName(env, cfg, takenKeys) {
const pool = cfg.roamers.names.slice();
for (let i = pool.length - 1; i > 0; i--) {
const j = Math.floor(Math.random() * (i + 1));
[pool[i], pool[j]] = [pool[j], pool[i]];
}
for (const name of pool) {
if (!takenKeys.has(nameKeyOf(name))) return name;
}
/* pool exhausted: numbered variants, still collision-checked */
for (let n = 2; n <= (cfg.roamers.nameVariantMaxSuffix || 99); n++) {
for (const name of pool) {
const cand = (name + ' ' + n).slice(0, cfg.roamers.nameMaxLength || 24);
if (!takenKeys.has(nameKeyOf(cand))) return cand;
}
}
return 'ROAMER ' + Math.floor(Math.random() * 90000 + 10000);
}
function cityDistanceDeg(a, b) {
const dLat = a.lat - b.lat;
let dLon = Math.abs(a.lon - b.lon);
if (dLon > 180) dLon = 360 - dLon;
return Math.hypot(dLat, dLon * Math.cos((a.lat + b.lat) / 2 * Math.PI / 180));
}
/* Pick a destination city: enabled, under the per-city CPU cap
(counting roamers already travelling there), under the total
4-kaiju cap, and not below the rebuilding entry gate. Nearby
cities are preferred (random among the nearestCityChoices
nearest eligible, default 3). */
function pickRoamerCity(cfg, ctx, fromSlug) {
const eligible = cfg.cities.filter(c => {
if (!c.enabled || c.slug === fromSlug) return false;
const cpu = (ctx.cpuInCity[c.slug] || 0) + (ctx.cpuToCity[c.slug] || 0);
if (cpu >= cfg.roamers.maxPerCity) return false;
if ((ctx.playersInCity[c.slug] || 0) + cpu >= cfg.rules.maxPlayersPerCity)
return false;
if (ctx.recovery[c.slug] != null &&
cfg.rules.minEnterRecoveryPct > 0 &&
ctx.recovery[c.slug] < cfg.rules.minEnterRecoveryPct) return false;
return true;
});
if (!eligible.length) return null;
const from = fromSlug ? cityBySlug(cfg, fromSlug) : null;
if (!from) return randOf(eligible);
eligible.sort((a, b) => cityDistanceDeg(from, a) - cityDistanceDeg(from, b));
return randOf(eligible.slice(0, Math.min(cfg.roamers.nearestCityChoices || 3, eligible.length)));
}
function roamerTravelMs(cfg, fromSlug, toCity) {
const from = fromSlug ? cityBySlug(cfg, fromSlug) : null;
const rm = cfg.roamers;
const dist = from && toCity ? cityDistanceDeg(from, toCity)
: (rm.travelDistanceBaseDeg || 60);
const factor = Math.max(rm.travelFactorMin == null ? 0.5 : rm.travelFactorMin,
Math.min(rm.travelFactorMax == null ? 2 : rm.travelFactorMax,
dist / (rm.travelDistanceBaseDeg || 60)));
return Math.round(cfg.roamers.travelMinutes * 60000 * factor);
}
const roamerStayMs = cfg => Math.round((cfg.roamers.stayMinMinutes +
Math.random() * (cfg.roamers.stayMaxMinutes - cfg.roamers.stayMinMinutes)) * 60000);

async function tickRoamers(env, cfg, now, opts) {
opts = opts || {};
if (!cfg.roamers.enabled || cfg.roamers.count <= 0) return [];
await ensureSchema(env);
let rows = await loadRoamerRows(env);
const presRows = (await env.DB.prepare(
`SELECT kaiju_id, city_slug FROM presence WHERE last_seen > ?`)
.bind(now - cfg.world.presenceExpirySec * 1000).all()).results || [];
const cityRows = (await env.DB.prepare('SELECT * FROM cities').all()).results || [];
const cityRowBySlug = {};
for (const r of cityRows) cityRowBySlug[r.slug] = r;

const buildCtx = () => {
const ctx = { playersInCity: {}, cpuInCity: {}, cpuToCity: {}, recovery: {} };
for (const p of presRows)
if (p.city_slug) ctx.playersInCity[p.city_slug] =
(ctx.playersInCity[p.city_slug] || 0) + 1;
/* a player in the act of entering this city locks its
roamers before their presence row lands */
if (opts.lockCity) ctx.playersInCity[opts.lockCity] =
(ctx.playersInCity[opts.lockCity] || 0) + 1;
for (const r of rows) {
if (r.state === 'city' && r.city_slug)
ctx.cpuInCity[r.city_slug] = (ctx.cpuInCity[r.city_slug] || 0) + 1;
if (r.state === 'travel' && r.to_slug)
ctx.cpuToCity[r.to_slug] = (ctx.cpuToCity[r.to_slug] || 0) + 1;
}
for (const c of cfg.cities) {
const row = cityRowBySlug[c.slug];
const occupants = (ctx.playersInCity[c.slug] || 0) +
(ctx.cpuInCity[c.slug] || 0);
ctx.recovery[c.slug] = row ? recoveryNow(row, occupants, now, cfg) : 100;
}
return ctx;
};
const save = async row => {
await env.DB.prepare(
`UPDATE roamers SET name = ?, name_key = ?, species = ?, colour = ?,
dp = ?, hp_pct = ?, hp_updated_at = ?, state = ?, city_slug = ?,
from_slug = ?, to_slug = ?, depart_at = ?, arrive_at = ?,
stay_until = ?, respawn_at = ?, born_at = ?, claimed_by = ?,
claim_at = ?, last_tick_at = ?, attrs = ? WHERE id = ?`)
.bind(row.name, row.name_key, row.species, row.colour, row.dp,
row.hp_pct, row.hp_updated_at, row.state, row.city_slug,
row.from_slug, row.to_slug, row.depart_at, row.arrive_at,
row.stay_until, row.respawn_at, row.born_at, row.claimed_by,
row.claim_at, row.last_tick_at, row.attrs || '{}', row.id).run();
};
/* materialise a city's standing % (recovery accrued while empty)
before a roamer starts damaging it / a host takes over */
const materialiseCity = async slug => {
const row = cityRowBySlug[slug];
if (!row) return 100;
const ctx = buildCtx();
const standing = recoveryNow(row, ctx.playersInCity[slug] || 0, now, cfg);
if (row.empty_since != null || Math.abs(standing - row.standing_pct) > 0.01) {
await env.DB.prepare(
`UPDATE cities SET standing_pct = ?, empty_since = NULL,
updated_at = ? WHERE slug = ?`).bind(standing, now, slug).run();
row.standing_pct = standing; row.empty_since = null;
}
return standing;
};
const depart = async (row, ctx) => {
clearRoamerFloor(row); /* visit over: next city re-rolls */
const dest = pickRoamerCity(cfg, ctx, row.city_slug || row.to_slug);
row.hp_pct = roamerHpPctNow(row, now, cfg);
row.hp_updated_at = now;
row.claimed_by = null; row.claim_at = 0;
row.from_slug = row.city_slug || row.to_slug || (dest && dest.slug);
row.city_slug = null;
row.stay_until = null;
if (dest) {
row.state = 'travel'; row.to_slug = dest.slug;
row.depart_at = now;
row.arrive_at = now + roamerTravelMs(cfg, row.from_slug, dest);
ctx.cpuToCity[dest.slug] = (ctx.cpuToCity[dest.slug] || 0) + 1;
} else {
/* nowhere eligible right now: wait travelling, retry soon */
row.state = 'travel'; row.to_slug = row.from_slug;
row.depart_at = now;
row.arrive_at = now + (cfg.roamers.noDestinationRetryMinutes || 1) * 60000;
}
row.last_tick_at = now;
await save(row);
};

/* ---- births / rebirths (slots 0..count-1) ----
Only a birth/rebirth rolls DP, in its own slot's level tier
(+/-spread% around the tier DP). Existing living roamers
keep their DP exactly as it is - never rescaled, however
the tiers move. No player kaiju at all = wait. */
const birthTierLevels =
await activePlayerBirthTierLevels(env, cfg, now);
const bySlot = new Map(rows.map(r => [r.slot, r]));
/* name_key is self-migrated in db.js; fall back to name-only so
this can never crash the tick again (v1.0.1) */
let playerNames = [];
try {
playerNames = (await env.DB.prepare(
'SELECT name, name_key FROM kaiju WHERE deleted_at IS NULL').all())
.results || [];
} catch (e) {
try {
playerNames = (await env.DB.prepare(
'SELECT name FROM kaiju WHERE deleted_at IS NULL').all())
.results || [];
} catch (e2) { playerNames = []; }
}
const takenKeys = new Set();
for (const k of playerNames) {
takenKeys.add(nameKeyOf(k.name));
if (k.name_key) takenKeys.add(k.name_key);
}
for (const r of rows) if (r.state !== 'dead') takenKeys.add(nameKeyOf(r.name));
const speciesPool = cfg.species.filter(s => s.enabled);
const colourPool = cfg.colours.filter(c => c.enabled);
for (let slot = 0; slot < cfg.roamers.count; slot++) {
let row = bySlot.get(slot);
const due = !row || (row.state === 'dead' &&
(row.respawn_at == null || row.respawn_at <= now));
if (!due || birthTierLevels == null) continue;
const ctx = buildCtx();
const dest = pickRoamerCity(cfg, ctx, null);
const name = await roamerName(env, cfg, takenKeys);
takenKeys.add(nameKeyOf(name));
const born = {
id: row ? row.id : 'cpu' + crypto.randomUUID().replace(/-/g, '').slice(0, 20),
slot, name, name_key: nameKeyOf(name),
species: randOf(speciesPool).id, colour: randOf(colourPool).id,
dp: birthDpForSlot(slot, birthTierLevels, cfg),
hp_pct: cfg.roamers.birthHpPct == null ? 100 : cfg.roamers.birthHpPct,
hp_updated_at: now,
state: dest ? 'city' : 'travel',
city_slug: dest ? dest.slug : null,
from_slug: dest ? dest.slug : null,
to_slug: dest ? null : (cfg.cities.find(c => c.enabled) || {}).slug || null,
depart_at: dest ? null : now,
arrive_at: dest ? null : now + (cfg.roamers.noDestinationRetryMinutes || 1) * 60000,
stay_until: dest ? now + roamerStayMs(cfg) : null,
respawn_at: null, born_at: now,
claimed_by: null, claim_at: 0, last_tick_at: now,
attrs: dest ? JSON.stringify({
emptyCityFloorPct: rollEmptyCityFloor(cfg),
floorCitySlug: dest.slug }) : '{}'
};
if (row) { Object.assign(row, born); await save(row); }
else {
await env.DB.prepare(
`INSERT INTO roamers (id, slot, name, name_key, species, colour, dp,
hp_pct, hp_updated_at, state, city_slug, from_slug, to_slug,
depart_at, arrive_at, stay_until, respawn_at, born_at,
claimed_by, claim_at, last_tick_at, attrs)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
.bind(born.id, born.slot, born.name, born.name_key, born.species,
born.colour, born.dp, born.hp_pct, born.hp_updated_at, born.state,
born.city_slug, born.from_slug, born.to_slug, born.depart_at,
born.arrive_at, born.stay_until, born.respawn_at, born.born_at,
born.claimed_by, born.claim_at, born.last_tick_at, born.attrs).run();
rows.push(born); bySlot.set(slot, born);
}
if (born.city_slug) await materialiseCity(born.city_slug);
}

/* ---- advance every living roamer ---- */
for (const row of rows) {
if (row.state === 'dead') continue;
/* retired slot (count lowered in config): roam until death,
then the birth loop above simply never rebirths it */
const ctx = buildCtx();
if (row.state === 'travel') {
if (row.arrive_at != null && row.arrive_at <= now) {
const dest = row.to_slug ? cityBySlug(cfg, row.to_slug) : null;
const cpuThere = (ctx.cpuInCity[row.to_slug] || 0);
const totalThere = cpuThere + (ctx.playersInCity[row.to_slug] || 0);
const gateOk = !dest || cfg.rules.minEnterRecoveryPct <= 0 ||
(ctx.recovery[row.to_slug] == null ||
ctx.recovery[row.to_slug] >= cfg.rules.minEnterRecoveryPct);
if (dest && dest.enabled && cpuThere < cfg.roamers.maxPerCity &&
totalThere < cfg.rules.maxPlayersPerCity && gateOk) {
row.state = 'city'; row.city_slug = dest.slug;
ensureRoamerFloor(row, cfg); /* roll this visit's floor */
row.from_slug = null; row.to_slug = null;
row.depart_at = null; row.arrive_at = null;
row.stay_until = (ctx.playersInCity[dest.slug] || 0) > 0
? null : now + roamerStayMs(cfg);
row.hp_pct = roamerHpPctNow(row, now, cfg);
row.hp_updated_at = now; row.last_tick_at = now;
await save(row);
await materialiseCity(dest.slug);
} else {
/* destination filled up / closed: glide somewhere else */
row.city_slug = null;
await depart(row, ctx);
}
}
continue;
}
/* state === 'city' */
const slug = row.city_slug;
if (!slug || !cityBySlug(cfg, slug)) { await depart(row, ctx); continue; }
const playersHere = ctx.playersInCity[slug] || 0;
const claimFresh = row.claimed_by &&
now - (row.claim_at || 0) <= claimFreshMs(cfg);
const claimerHere = claimFresh && presRows.some(p =>
p.kaiju_id === row.claimed_by && p.city_slug === slug);
if (row.claimed_by && !claimerHere && !claimFresh) {
row.claimed_by = null; row.claim_at = 0;
}
const floorInfo = ensureRoamerFloor(row, cfg);
if (playersHere > 0) {
/* a player is here: stay timer locks, fight to the death.
The host simulation owns damage/HP; the server only
keeps the claim honest (and this visit's floor rolled). */
if (row.stay_until != null || floorInfo.changed) {
row.stay_until = null; await save(row);
}
continue;
}
/* empty city (CPU only): timer restarts after players leave */
if (row.stay_until == null) {
row.stay_until = now + roamerStayMs(cfg);
row.last_tick_at = now;
await save(row);
continue;
}
/* slow empty-city damage down to THIS visit's rolled
floor, never below it — and never raise standing back
up to the floor if another roamer/player already pushed
the city below this roamer's floor */
const floor = floorInfo.floor;
const elapsedMin = Math.max(0, now - (row.last_tick_at || now)) / 60000;
let standing = await materialiseCity(slug);
if (elapsedMin > 0 && cfg.roamers.emptyCityDamagePctPerMin > 0 &&
standing > floor) {
const cityRow = cityRowBySlug[slug];
if (cityRow) {
standing = Math.max(floor,
standing - cfg.roamers.emptyCityDamagePctPerMin * elapsedMin);
await env.DB.prepare(
`UPDATE cities SET standing_pct = ?, empty_since = NULL,
updated_at = ? WHERE slug = ?`).bind(standing, now, slug).run();
cityRow.standing_pct = standing; cityRow.empty_since = null;
}
}
row.hp_pct = roamerHpPctNow(row, now, cfg);
row.hp_updated_at = now;
row.last_tick_at = now;
if (standing <= floor + 0.001) {
await save(row);
await depart(row, buildCtx()); /* city at the floor: move on */
continue;
}
if (now >= row.stay_until) {
await save(row);
await depart(row, buildCtx()); /* stay timer done: move on */
continue;
}
await save(row);
}
rows = await loadRoamerRows(env);
return rows.filter(r => r.state !== 'dead' || r.respawn_at != null)
.map(r => publicRoamer(r, now, cfg));
}
async function roamersInCity(env, slug) {
return (await env.DB.prepare(
`SELECT * FROM roamers WHERE state = 'city' AND city_slug = ?`)
.bind(slug).all()).results || [];
}

/* ---------- world snapshot ---------- */

/* ===== roamers-api/routes.js ===== */
/* City-host claim / report / release. The host simulates the
roamers in its city and reports HP/DP/death back. Claims are
leased (claimer must be present in the city), so a shadow host
taking over can claim at once. Death reports are idempotent
and DP deltas carry an event id: no double-counting. */
async function roamerWrite(request, env, path, cfgState) {
const cfg = cfgState.config, now = Date.now();
{
const device = await authDevice(request, env);
if (!device) return fail(request, 401, 'device not registered');
const { body, error } = await readBody(request);
if (error) return fail(request, 400, error);
if (!cityBySlug(cfg, body.citySlug)) return fail(request, 400, 'unknown city');
const kaiju = await myKaiju(env, device.id, body.kaijuId);
if (!kaiju) return fail(request, 404, 'kaiju not found on this device');
await ensureCityRow(env, body.citySlug, now);
try { await tickRoamers(env, cfg, now); } catch (e) {}
const inCity = await roamersInCity(env, body.citySlug);
const presHere = (await env.DB.prepare(
`SELECT kaiju_id FROM presence WHERE city_slug = ? AND last_seen > ?`)
.bind(body.citySlug, now - cfg.world.presenceExpirySec * 1000)
.all()).results || [];
const presentIds = new Set(presHere.map(r => r.kaiju_id));

if (path === '/api/roamers/claim') {
const out = [];
for (const row of inCity) {
const otherClaim = row.claimed_by && row.claimed_by !== kaiju.id &&
now - (row.claim_at || 0) <= claimFreshMs(cfg) &&
presentIds.has(row.claimed_by);
/* claim rolls this visit's empty-city floor if entry
did not (e.g. roamer already here at deploy time) */
const floorInfo = ensureRoamerFloor(row, cfg);
if (!otherClaim) {
/* lock the stay timer: a player is here, fight to
the death; it restarts when the city empties */
await env.DB.prepare(
`UPDATE roamers SET claimed_by = ?, claim_at = ?,
stay_until = NULL, last_tick_at = ?, attrs = ?
WHERE id = ?`)
.bind(kaiju.id, now, now, row.attrs || '{}', row.id).run();
row.claimed_by = kaiju.id; row.claim_at = now;
row.stay_until = null;
} else if (floorInfo.changed) {
await env.DB.prepare(
'UPDATE roamers SET attrs = ? WHERE id = ?')
.bind(row.attrs || '{}', row.id).run();
}
out.push(Object.assign(publicRoamer(row, now, cfg),
{ claimed: !otherClaim }));
}
return ok(request, { citySlug: body.citySlug, roamers: out,
configVersion: cfgState.version });
}

/* report + release share the report application */
const reports = Array.isArray(body.reports)
? body.reports.slice(0, cfg.roamers.maxReportsPerRequest || 8) : [];
const updated = [];
for (const rep of reports) {
if (!isPlainObject(rep) || !isId(rep.id)) continue;
const row = inCity.find(r => r.id === rep.id) ||
await env.DB.prepare('SELECT * FROM roamers WHERE id = ?')
.bind(rep.id).first();
if (!row) continue;
const mine = row.claimed_by === kaiju.id;
const otherLive = row.claimed_by && !mine &&
now - (row.claim_at || 0) <= claimFreshMs(cfg) &&
presentIds.has(row.claimed_by);
if (otherLive) continue; /* another live host owns it */
if (row.state === 'dead') {
updated.push({ id: row.id, dp: row.dp, state: 'dead',
respawnAt: row.respawn_at, duplicate: true });
continue;
}
const attrs = parseAttrs(row.attrs);
const eventId = typeof rep.eventId === 'string'
? rep.eventId.slice(0, 80) : null;
let delta = Math.trunc(Number(rep.dpDelta) || 0);
if (eventId && attrs.lastEventId === eventId) delta = 0;
if (delta > cfg.roamers.maxDpGainPerReport)
delta = cfg.roamers.maxDpGainPerReport;
const newDp = Math.max(0, row.dp + delta);
const dead = !!rep.dead;
const hpPct = dead ? 0 : (rep.hpPct != null &&
isFinite(Number(rep.hpPct))
? clampPct(Number(rep.hpPct)) : roamerHpPctNow(row, now, cfg));
if (eventId) attrs.lastEventId = eventId;
if (dead) {
delete attrs.emptyCityFloorPct; /* visit over */
delete attrs.floorCitySlug;
attrs.lastKillerId = typeof rep.killerId === 'string'
? rep.killerId.slice(0, 64) : null;
attrs.deaths = (attrs.deaths || 0) + 1;
}
await env.DB.prepare(
`UPDATE roamers SET dp = ?, hp_pct = ?, hp_updated_at = ?,
state = ?, city_slug = ?, from_slug = ?, to_slug = ?,
depart_at = ?, arrive_at = ?, stay_until = ?,
respawn_at = ?, claimed_by = ?, claim_at = ?,
last_tick_at = ?, attrs = ? WHERE id = ?`)
.bind(newDp, hpPct, now,
dead ? 'dead' : row.state,
dead ? null : row.city_slug,
dead ? null : row.from_slug,
dead ? null : row.to_slug,
dead ? null : row.depart_at,
dead ? null : row.arrive_at,
dead ? null : row.stay_until,
dead ? now + cfg.roamers.respawnMinutes * 60000 : row.respawn_at,
dead ? null : kaiju.id,
dead ? 0 : now, now, JSON.stringify(attrs), row.id).run();
updated.push({ id: row.id, dp: newDp,
state: dead ? 'dead' : row.state,
respawnAt: dead ? now + cfg.roamers.respawnMinutes * 60000 : null });
}
if (path === '/api/roamers/release') {
/* host leaving: free the claim, restart stay timers.
Empty-city damage resumes from the standing % the
host last reported. */
await env.DB.prepare(
`UPDATE roamers SET claimed_by = NULL, claim_at = 0,
stay_until = NULL, last_tick_at = ?
WHERE state = 'city' AND city_slug = ? AND claimed_by = ?`)
.bind(now, body.citySlug, kaiju.id).run();
return ok(request, { released: true, citySlug: body.citySlug,
updated });
}
return ok(request, { citySlug: body.citySlug, updated,
configVersion: cfgState.version });
}
}

/* ===== roamers-api/index.js ===== */
/* kaiju-roamers-api v1.5.0 (game v1.16.3) — CPU roamers ONLY.
Separate worker beside kaiju-world-api (untouched v1.2.0),
sharing the same D1 database bound as DB.
GET  /api/health
GET  /api/roamers           tick + list all roamers
POST /api/roamers/claim     city host claims its city's roamers
POST /api/roamers/report    host reports HP/DP/death
POST /api/roamers/release   host leaving: final report + unclaim */
export default {
async fetch(request, env) {
const url = new URL(request.url);
const path = url.pathname.replace(/\/+$/, '') || '/';
try {
if (request.method === 'OPTIONS')
return new Response(null, { status: 204, headers: corsHeaders(request) });
if (!env.DB) return fail(request, 500, 'D1 binding DB is missing');
if (path === '/api/health' || path === '/')
return ok(request, { service: 'kaiju-roamers-api', version: VERSION,
features: ['roamers', 'level-spread-birth-tiers',
'active-player-tier-min'] });
await ensureSchema(env);
const cfgState = await loadConfig(env);
if (path === '/api/roamers') {
if (request.method !== 'GET')
return fail(request, 405, 'method not allowed');
const roamers = await tickRoamers(env, cfgState.config, Date.now());
return ok(request, { roamers, configVersion: cfgState.version });
}
if (path === '/api/roamers/claim' || path === '/api/roamers/report' ||
path === '/api/roamers/release') {
if (request.method !== 'POST')
return fail(request, 405, 'method not allowed');
return roamerWrite(request, env, path, cfgState);
}
return fail(request, 404, 'unknown endpoint');
} catch (err) {
return fail(request, 500,
'server error: ' + (err && err.message ? err.message : 'unknown'));
}
}
};
