/* ============================================================
   Kaiju World v1.2.0 — permanent world API (Cloudflare Worker)
   ------------------------------------------------------------
   FLEXIBLE CONFIG EDITION.

   The world is described by ONE nested JSON document in D1:
     config(key='world', document='{...}', version, updated_at)
   The document contains species[], cities[], colours[], rules{},
   progression{}, combat{}, world{} and liveops{} sections.
   It is deep-merged over the built-in defaults below, so partial
   documents are allowed. Unknown sections and fields are preserved
   and returned by GET /api/config, which means future nested data
   can be added in the D1 console with no migration and no Worker
   code change. Known values are still clamped by hard safety
   ceilings in code so a config typo cannot break the world.

   Kaiju and city records also carry an `attrs` JSON column for
   future per-record fields. Only fields used in queries (ids,
   device, DP, city slug, host lease) are fixed columns.

   Deploy: paste worker-paste.js into the existing Worker named
   kaiju-world-api and Deploy. The D1 binding must be named DB.
   Run migration.sql once in the D1 console first (it only creates
   and seeds the config document; existing kaiju/cities/leaderboard
   are preserved). This Worker also repairs/seeds missing config
   and attrs columns by itself, so deploy order cannot break the
   live world. No secrets or tokens live in this file.
   ============================================================ */

const VERSION = '1.2.0';
const GAME_ORIGIN = 'https://ahneth.github.io'; /* the GitHub Pages game */
const CONFIG_KEY = 'world';
const CONFIG_CACHE_MS = 5000;      /* short cache: D1 edits appear in seconds */
const MAX_BODY_BYTES = 16384;      /* hard ceiling, not configurable */
const MAX_ATTRS_BYTES = 4096;      /* hard ceiling for per-record JSON */
const HARD_MAX_DP_GAIN = 50000;    /* hard ceiling above config DP caps */
const HARD_MAX_DP_LOSS = 1000000000000;
const HARD_MAX_PROGRESS_ENTRIES = 32;

/* Built-in defaults. These match v1.1.1 balance exactly and are the
   fallback if the config table/document is missing or invalid. */
const DEFAULT_CONFIG = {
  "cities": [
    {
      "accentColor": "#ff7043",
      "armyStrengthMultiplier": 1,
      "buildingDensity": 1,
      "enabled": true,
      "heightCap": 248,
      "icon": "🌉",
      "landmarkDp": 300,
      "landmarkHp": 3100,
      "lat": 37.77,
      "lon": -122.42,
      "name": "SAN FRANCISCO",
      "slug": "sf",
      "sortOrder": 10
    },
    {
      "accentColor": "#4dd8ff",
      "armyStrengthMultiplier": 1,
      "buildingDensity": 1,
      "enabled": true,
      "heightCap": 248,
      "icon": "🗽",
      "landmarkDp": 300,
      "landmarkHp": 3100,
      "lat": 40.71,
      "lon": -74.01,
      "name": "NEW YORK",
      "slug": "nyc",
      "sortOrder": 20
    },
    {
      "accentColor": "#ef5350",
      "armyStrengthMultiplier": 1,
      "buildingDensity": 1,
      "enabled": true,
      "heightCap": 248,
      "icon": "🎡",
      "landmarkDp": 300,
      "landmarkHp": 3100,
      "lat": 51.51,
      "lon": -0.13,
      "name": "LONDON",
      "slug": "london",
      "sortOrder": 30
    },
    {
      "accentColor": "#f4a7c3",
      "armyStrengthMultiplier": 1,
      "buildingDensity": 1,
      "enabled": true,
      "heightCap": 248,
      "icon": "🥐",
      "landmarkDp": 300,
      "landmarkHp": 3100,
      "lat": 48.85,
      "lon": 2.35,
      "name": "PARIS",
      "slug": "paris",
      "sortOrder": 40
    },
    {
      "accentColor": "#ffd54f",
      "armyStrengthMultiplier": 1,
      "buildingDensity": 1,
      "enabled": true,
      "heightCap": 248,
      "icon": "🌃",
      "landmarkDp": 300,
      "landmarkHp": 3100,
      "lat": 22.32,
      "lon": 114.17,
      "name": "HONG KONG",
      "slug": "hk",
      "sortOrder": 50
    },
    {
      "accentColor": "#ff8fab",
      "armyStrengthMultiplier": 1,
      "buildingDensity": 1,
      "enabled": true,
      "heightCap": 248,
      "icon": "🗼",
      "landmarkDp": 300,
      "landmarkHp": 3100,
      "lat": 35.68,
      "lon": 139.69,
      "name": "TOKYO",
      "slug": "tokyo",
      "sortOrder": 60
    }
  ],
  "colours": [
    {
      "enabled": true,
      "hex": "#f5f5f5",
      "id": "white",
      "name": "White",
      "sortOrder": 10
    },
    {
      "enabled": true,
      "hex": "#8d949c",
      "id": "grey",
      "name": "Grey",
      "sortOrder": 20
    },
    {
      "enabled": true,
      "hex": "#33373d",
      "id": "black",
      "name": "Black",
      "sortOrder": 30
    },
    {
      "enabled": true,
      "hex": "#e53935",
      "id": "red",
      "name": "Red",
      "sortOrder": 40
    },
    {
      "enabled": true,
      "hex": "#f48fb1",
      "id": "pink",
      "name": "Pink",
      "sortOrder": 50
    },
    {
      "enabled": true,
      "hex": "#fb8c00",
      "id": "orange",
      "name": "Orange",
      "sortOrder": 60
    },
    {
      "enabled": true,
      "hex": "#fdd835",
      "id": "yellow",
      "name": "Yellow",
      "sortOrder": 70
    },
    {
      "enabled": true,
      "hex": "#43a047",
      "id": "green",
      "name": "Green",
      "sortOrder": 80
    },
    {
      "enabled": true,
      "hex": "#7fe3b1",
      "id": "mint",
      "name": "Mint",
      "sortOrder": 90
    },
    {
      "enabled": true,
      "hex": "#00897b",
      "id": "teal",
      "name": "Teal",
      "sortOrder": 100
    },
    {
      "enabled": true,
      "hex": "#1e88e5",
      "id": "blue",
      "name": "Blue",
      "sortOrder": 110
    },
    {
      "enabled": true,
      "hex": "#283593",
      "id": "navy",
      "name": "Navy",
      "sortOrder": 120
    },
    {
      "enabled": true,
      "hex": "#8e24aa",
      "id": "purple",
      "name": "Purple",
      "sortOrder": 130
    },
    {
      "enabled": true,
      "hex": "#795548",
      "id": "brown",
      "name": "Brown",
      "sortOrder": 140
    },
    {
      "enabled": true,
      "hex": "#d4a017",
      "id": "gold",
      "name": "Gold",
      "sortOrder": 150
    },
    {
      "enabled": true,
      "hex": "#c0c8ce",
      "id": "silver",
      "name": "Silver",
      "sortOrder": 160
    }
  ],
  "combat": {
    "army": {
      "extraJetChance": 0.5,
      "extraJetPlayerThreshold": 3,
      "heli": {
        "altitude": 205,
        "damage": 15,
        "fireIntervalMaxSec": 3.4,
        "fireIntervalMinSec": 2.2,
        "hp": 60,
        "orbitRadiusX": 340,
        "orbitRadiusY": 250,
        "orbitSpeed": 0.55,
        "projectileSpeed": 430,
        "range": 640,
        "spawnBase": 2,
        "spawnPerTwoPlayers": 1,
        "speed": 1.4
      },
      "jet": {
        "altitude": 285,
        "bombRange": 310,
        "bombsPerPass": 2,
        "damage": 20,
        "fireIntervalSec": 0.45,
        "hp": 45,
        "speed": 580
      },
      "jetInitialDelaySec": 5,
      "jetIntervalMaxSec": 13,
      "jetIntervalMinSec": 8,
      "spawnIntervalSec": 2.2,
      "tank": {
        "altitude": 0,
        "damage": 11,
        "fireIntervalMaxSec": 2.7,
        "fireIntervalMinSec": 1.7,
        "hp": 70,
        "preferredRange": 310,
        "projectileSpeed": 460,
        "range": 580,
        "retreatRange": 215,
        "retreatSpeed": 42,
        "spawnBase": 3,
        "spawnPerPlayer": 1,
        "speed": 76
      }
    },
    "beam": {
      "armyDamageMultiplier": 1.15,
      "baseDamageFactor": 0.92,
      "buildingDamageMultiplier": 1,
      "chargeBreakDamage": 38,
      "chargeBreakEnergyLossMul": 0.3,
      "chargeDamageFactor": 2.55,
      "chargeTimeSec": 1.25,
      "durationBaseSec": 0.3,
      "durationChargeSec": 0.78,
      "energyDelaySec": 0.55,
      "energyMax": 100,
      "energyRegenPerSec": 15,
      "fireballBaseDamage": 95,
      "fireballChargeDamage": 335,
      "fireballLiftBase": 100,
      "fireballLiftCharge": 70,
      "fireballSpeedBase": 505,
      "fireballSpeedCharge": 175,
      "fireballSplashBase": 122,
      "fireballSplashCharge": 155,
      "flyerDamageMultiplier": 1.15,
      "kaijuDamageMultiplier": 1,
      "minEnergyCost": 12,
      "rangeBase": 520,
      "rangeCharge": 350,
      "tapPow": 0.12,
      "tierThresholds": [
        0.34,
        0.67,
        0.99
      ],
      "widthBase": 52,
      "widthCharge": 95
    },
    "building": {
      "crushCooldownSec": 0.28,
      "crushDamage": 36,
      "densitySkip": 0.05,
      "heightCap": 248,
      "hpBase": 126,
      "hpPerHeight": 1.82,
      "landmarkHp": 3100,
      "natureLandmarkHp": 2100,
      "rawHeightCap": 265,
      "twinChance": 0.4
    },
    "hit": {
      "buildingDamage": 18,
      "buildingRange": 275,
      "cooldownSec": 0.55,
      "damage": 350,
      "durationSec": 0.48,
      "flyerRange": 330,
      "flyerStunSec": 2.2,
      "knockback": 430,
      "range": 285,
      "stunSec": 0.32
    },
    "stomp": {
      "cooldownSec": 0.85,
      "kaijuDamageMultiplier": 0.15,
      "knockback": 300,
      "tankDamage": 90
    }
  },
  "liveops": {
    "announcement": "",
    "features": {
      "createKaiju": true,
      "deleteKaiju": true,
      "multiplayer": true
    },
    "maintenanceMessage": "Kaiju World is taking a short nap for maintenance. Please try again soon! 🌍",
    "maintenanceMode": false,
    "minimumGameVersion": "1.1.0"
  },
  "progression": {
    "damageBonusCapMultiplier": 2,
    "damageBonusPctPerLevel": 0.5,
    "deathDpLossPct": 20,
    "dpAwards": {
      "buildingBase": 8,
      "buildingMax": 34,
      "buildingMin": 8,
      "buildingPerHeightDivisor": 10,
      "heli": 6,
      "jet": 10,
      "killTransferPct": 100,
      "landmark": 300,
      "tank": 4
    },
    "dpBase": 100,
    "dpCaps": {
      "gainPerReport": 5000,
      "lossPerReport": 1000000000,
      "maxEntriesPerReport": 8
    },
    "dpGrowth": 1.55,
    "hpBonusCapMultiplier": 2.5,
    "hpBonusPctPerLevel": 0.75,
    "levelCap": 200,
    "sizeGrowthPctPerLevel": 0.5
  },
  "rules": {
    "bannedWords": [],
    "maxKaijuPerPhone": 6,
    "maxPlayersPerCity": 4,
    "nameMaxLength": 16,
    "nameMinLength": 1
  },
  "schemaVersion": 1,
  "species": [
    {
      "accentColor": "#4dd8ff",
      "baseHp": 13000,
      "beamColor": "#4dd8ff",
      "beamCoreColor": "#e8fbff",
      "beamDamage": 150,
      "beamScale": 1.65,
      "cooldowns": {
        "hitSec": 0.55,
        "specialSec": 6,
        "stompSec": 0.85
      },
      "enabled": true,
      "hitDamage": 350,
      "icon": "🦖",
      "id": "godzilla",
      "name": "GODZILLA",
      "sizeScale": 1.12,
      "sortOrder": 10,
      "special": {
        "armyDamage": 26,
        "armyRadius": 360,
        "buildingDamage": 20,
        "buildingRadius": 260,
        "cooldownSec": 6,
        "damage": 55,
        "icon": "📣",
        "kaijuRadius": 395,
        "knockback": 380,
        "name": "ROAR",
        "radius": 395,
        "stunSec": 0.9
      },
      "speed": 185,
      "stompDamage": 245,
      "stompRadius": 165
    },
    {
      "accentColor": "#ffd23f",
      "baseHp": 9500,
      "beamColor": "#ffe14d",
      "beamCoreColor": "#fffbe0",
      "beamDamage": 105,
      "beamScale": 1,
      "cooldowns": {
        "hitSec": 0.55,
        "specialSec": 7,
        "stompSec": 0.85
      },
      "enabled": true,
      "hitDamage": 350,
      "icon": "🐲",
      "id": "ghidorah",
      "name": "GHIDORAH",
      "sizeScale": 1.05,
      "sortOrder": 20,
      "special": {
        "armyDamage": 92,
        "armyStunSec": 2.4,
        "buildingDamage": 75,
        "cooldownSec": 7,
        "damage": 120,
        "durationSec": 1.38,
        "icon": "🌀",
        "name": "ANTI-GRAV",
        "radius": 500
      },
      "speed": 235,
      "stompDamage": 203,
      "stompRadius": 140
    },
    {
      "accentColor": "#b0bec5",
      "baseHp": 11500,
      "beamColor": "#cfe8ff",
      "beamCoreColor": "#ffffff",
      "beamDamage": 125,
      "beamScale": 1,
      "cooldowns": {
        "hitSec": 0.55,
        "specialSec": 5,
        "stompSec": 0.85
      },
      "enabled": true,
      "hitDamage": 350,
      "icon": "🤖",
      "id": "mecha",
      "name": "MECHA GODZILLA",
      "sizeScale": 1.08,
      "sortOrder": 30,
      "special": {
        "buildingDamage": 58,
        "cooldownSec": 5,
        "damage": 30,
        "icon": "🚀",
        "missileCount": 8,
        "missileDamage": 78,
        "missileSpeed": 700,
        "name": "MISSILES",
        "radius": 142
      },
      "speed": 205,
      "stompDamage": 224,
      "stompRadius": 150
    },
    {
      "accentColor": "#66bb3a",
      "baseHp": 12000,
      "beamColor": "#ff7043",
      "beamCoreColor": "#ffe082",
      "beamDamage": 120,
      "beamScale": 1.15,
      "cooldowns": {
        "hitSec": 0.55,
        "specialSec": 11,
        "stompSec": 0.85
      },
      "enabled": true,
      "hitDamage": 350,
      "icon": "🐢",
      "id": "gamera",
      "name": "GAMERA",
      "sizeScale": 1.1,
      "sortOrder": 40,
      "special": {
        "armyDamage": 74,
        "buildingDamage": 44,
        "cooldownSec": 11,
        "damage": 66,
        "dizzyStunSec": 0.95,
        "durationSec": 3,
        "icon": "🌀",
        "name": "JET SPIN",
        "radius": 150,
        "shellGuardPct": 15,
        "speed": 465
      },
      "speed": 162,
      "stompDamage": 259,
      "stompRadius": 182
    }
  ],
  "world": {
    "cityRecoveryMinutes": 30,
    "heartbeatSec": 8,
    "hostHeartbeatSec": 7,
    "hostLeaseSec": 20,
    "hpRegenPctPerMin": 10,
    "leaderboardSize": 50,
    "presenceExpirySec": 45,
    "progressFlushSec": 5,
    "reviveHpPct": 50
  }
};

/* ---------- CORS: only the game page may call this API ---------- */
function originAllowed(origin) {
  if (!origin) return true; /* non-browser tool, no CORS involved */
  if (origin === GAME_ORIGIN || origin === 'null') return true;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}
function corsHeaders(request) {
  const origin = request.headers.get('Origin');
  const h = {
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Device-Id, X-Device-Secret, X-Game-Version',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
  if (origin && originAllowed(origin)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}
function json(request, status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json' }, corsHeaders(request))
  });
}
const ok = (request, obj) => json(request, 200,
  Object.assign({ ok: true, version: VERSION, serverTime: Date.now() }, obj || {}));
const fail = (request, status, error, extra) => json(request, status,
  Object.assign({ ok: false, version: VERSION, error }, extra || {}));

/* ---------- small helpers ---------- */
const isPlainObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = v => JSON.parse(JSON.stringify(v));
const clampNum = (v, fallback, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};
const clampInt = (v, fallback, min, max) => Math.round(clampNum(v, fallback, min, max));
const cleanStr = (v, fallback, maxLen) =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, maxLen || 80) : fallback;
const cleanBool = (v, fallback) => typeof v === 'boolean' ? v : fallback;
const isSlug = s => typeof s === 'string' && /^[a-z0-9][a-z0-9_-]{0,31}$/.test(s);
const isHex = s => typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s);
const clampPct = v => Math.max(0, Math.min(100, Number(v) || 0));

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const isId = s => typeof s === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(s);
const isSecret = s => typeof s === 'string' && s.length >= 32 && s.length <= 128;

function versionParts(v) {
  const m = String(v || '').match(/^(\d+)\.(\d+)\.(\d+)$/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function versionAtLeast(v, minimum) {
  const a = versionParts(v), b = versionParts(minimum);
  if (!a || !b) return true; /* old clients without a header keep working */
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return true;
}

/* ---------- config document: deep merge + safety ceilings ---------- */
function identityOf(item) {
  if (!isPlainObject(item)) return null;
  if (typeof item.id === 'string') return 'id:' + item.id;
  if (typeof item.slug === 'string') return 'slug:' + item.slug;
  return null;
}
/* Deep-merge override over base. Plain objects merge key by key.
   Arrays of identified objects (species/cities/colours) merge by
   id/slug, so a partial document can add ONE mothra or Sydney
   without deleting the defaults. Other arrays replace. Unknown
   keys survive untouched. */
function deepMerge(base, override) {
  if (Array.isArray(base) && Array.isArray(override)) {
    const baseIds = base.map(identityOf);
    const overIds = override.map(identityOf);
    if (baseIds.some(Boolean) || overIds.some(Boolean)) {
      const out = base.map(clone);
      const pos = new Map();
      out.forEach((item, i) => { const id = identityOf(item); if (id) pos.set(id, i); });
      for (const item of override) {
        const id = identityOf(item);
        if (id && pos.has(id)) out[pos.get(id)] = deepMerge(out[pos.get(id)], item);
        else {
          if (id) pos.set(id, out.length);
          out.push(clone(item));
        }
      }
      return out;
    }
    return clone(override);
  }
  if (isPlainObject(base) && isPlainObject(override)) {
    const out = clone(base);
    for (const key of Object.keys(override)) {
      out[key] = key in out ? deepMerge(out[key], override[key]) : clone(override[key]);
    }
    return out;
  }
  return clone(override);
}

function sanitizeSpecies(list) {
  const seen = new Set(), out = [];
  for (const raw of Array.isArray(list) ? list : []) {
    if (!isPlainObject(raw) || !isSlug(raw.id) || seen.has(raw.id)) continue;
    seen.add(raw.id);
    const s = Object.assign({}, raw);
    s.name = cleanStr(raw.name, raw.id.toUpperCase(), 40);
    s.icon = cleanStr(raw.icon, '🦖', 8);
    s.accentColor = isHex(raw.accentColor) ? raw.accentColor : '#ffd23f';
    s.beamColor = isHex(raw.beamColor) ? raw.beamColor : s.accentColor;
    s.beamCoreColor = isHex(raw.beamCoreColor) ? raw.beamCoreColor : '#ffffff';
    s.enabled = cleanBool(raw.enabled, true);
    s.sortOrder = clampNum(raw.sortOrder, 1000, -100000, 100000);
    s.baseHp = clampNum(raw.baseHp, 11000, 100, 1000000);
    s.speed = clampNum(raw.speed, 190, 10, 2000);
    s.sizeScale = clampNum(raw.sizeScale, 1.08, 0.2, 5);
    s.stompDamage = clampNum(raw.stompDamage, 220, 0, 100000);
    s.stompRadius = clampNum(raw.stompRadius, 155, 10, 2000);
    s.hitDamage = clampNum(raw.hitDamage, 350, 0, 100000);
    s.beamDamage = clampNum(raw.beamDamage, 125, 0, 100000);
    s.beamScale = clampNum(raw.beamScale, 1, 0.1, 10);
    s.cooldowns = isPlainObject(raw.cooldowns) ? Object.assign({}, raw.cooldowns) : {};
    s.cooldowns.stompSec = clampNum(s.cooldowns.stompSec, 0.85, 0, 60);
    s.cooldowns.hitSec = clampNum(s.cooldowns.hitSec, 0.55, 0, 60);
    s.cooldowns.specialSec = clampNum(s.cooldowns.specialSec, 8, 0, 300);
    s.special = isPlainObject(raw.special) ? Object.assign({}, raw.special) : {};
    s.special.name = cleanStr(s.special.name, 'ROAR', 24);
    s.special.icon = cleanStr(s.special.icon, '📣', 8);
    s.special.cooldownSec = clampNum(s.special.cooldownSec, s.cooldowns.specialSec, 0, 300);
    s.special.damage = clampNum(s.special.damage, 55, 0, 100000);
    s.special.radius = clampNum(s.special.radius, 360, 10, 3000);
    for (const k of ['armyDamage', 'buildingDamage', 'missileDamage']) {
      if (s.special[k] != null) s.special[k] = clampNum(s.special[k], 0, 0, 100000);
    }
    if (s.special.durationSec != null)
      s.special.durationSec = clampNum(s.special.durationSec, 1, 0, 60);
    if (s.special.missileCount != null)
      s.special.missileCount = clampInt(s.special.missileCount, 8, 0, 64);
    if (s.special.speed != null) s.special.speed = clampNum(s.special.speed, 465, 10, 3000);
    if (s.special.stunSec != null) s.special.stunSec = clampNum(s.special.stunSec, 0, 0, 30);
    if (s.special.knockback != null)
      s.special.knockback = clampNum(s.special.knockback, 0, 0, 5000);
    for (const k of ['armyRadius', 'buildingRadius', 'kaijuRadius']) {
      if (s.special[k] != null) s.special[k] = clampNum(s.special[k], 360, 10, 3000);
    }
    if (s.special.armyStunSec != null)
      s.special.armyStunSec = clampNum(s.special.armyStunSec, 0, 0, 30);
    if (s.special.dizzyStunSec != null)
      s.special.dizzyStunSec = clampNum(s.special.dizzyStunSec, 0, 0, 30);
    if (s.special.shellGuardPct != null)
      s.special.shellGuardPct = clampNum(s.special.shellGuardPct, 0, 0, 90);
    if (s.special.missileSpeed != null)
      s.special.missileSpeed = clampNum(s.special.missileSpeed, 700, 10, 5000);
    out.push(s);
    if (out.length >= 64) break; /* hard ceiling */
  }
  return out.sort((a, b) => a.sortOrder - b.sortOrder);
}
function sanitizeCities(list) {
  const seen = new Set(), out = [];
  for (const raw of Array.isArray(list) ? list : []) {
    if (!isPlainObject(raw) || !isSlug(raw.slug) || seen.has(raw.slug)) continue;
    seen.add(raw.slug);
    const c = Object.assign({}, raw);
    c.name = cleanStr(raw.name, raw.slug.toUpperCase(), 48);
    c.icon = cleanStr(raw.icon, '🏙️', 8);
    c.lat = clampNum(raw.lat, 0, -85, 85);
    c.lon = clampNum(raw.lon, 0, -180, 180);
    c.enabled = cleanBool(raw.enabled, true);
    c.sortOrder = clampNum(raw.sortOrder, 1000, -100000, 100000);
    c.buildingDensity = clampNum(raw.buildingDensity, 1, 0.05, 5);
    c.heightCap = clampNum(raw.heightCap, 248, 40, 1000);
    c.landmarkHp = clampNum(raw.landmarkHp, 3100, 1, 1000000);
    c.landmarkDp = clampNum(raw.landmarkDp, 300, 0, 100000);
    c.armyStrengthMultiplier = clampNum(raw.armyStrengthMultiplier, 1, 0, 20);
    c.accentColor = isHex(raw.accentColor) ? raw.accentColor : '#ffd23f';
    out.push(c);
    if (out.length >= 128) break; /* hard ceiling */
  }
  return out.sort((a, b) => a.sortOrder - b.sortOrder);
}
function sanitizeColours(list) {
  const seen = new Set(), out = [];
  for (const raw of Array.isArray(list) ? list : []) {
    if (!isPlainObject(raw) || !isSlug(raw.id) || seen.has(raw.id)) continue;
    seen.add(raw.id);
    const c = Object.assign({}, raw);
    c.name = cleanStr(raw.name, raw.id, 32);
    c.hex = isHex(raw.hex) ? raw.hex : '#8d949c';
    c.enabled = cleanBool(raw.enabled, true);
    c.sortOrder = clampNum(raw.sortOrder, 1000, -100000, 100000);
    out.push(c);
    if (out.length >= 64) break; /* hard ceiling */
  }
  return out.sort((a, b) => a.sortOrder - b.sortOrder);
}
function sanitizeConfig(input) {
  const cfg = isPlainObject(input) ? clone(input) : clone(DEFAULT_CONFIG);
  cfg.schemaVersion = clampInt(cfg.schemaVersion, 1, 1, 1000);
  cfg.species = sanitizeSpecies(cfg.species);
  cfg.cities = sanitizeCities(cfg.cities);
  cfg.colours = sanitizeColours(cfg.colours);
  if (!cfg.species.length) cfg.species = sanitizeSpecies(DEFAULT_CONFIG.species);
  if (!cfg.cities.length) cfg.cities = sanitizeCities(DEFAULT_CONFIG.cities);
  if (!cfg.colours.length) cfg.colours = sanitizeColours(DEFAULT_CONFIG.colours);

  cfg.rules = isPlainObject(cfg.rules) ? cfg.rules : {};
  cfg.rules.maxKaijuPerPhone = clampInt(cfg.rules.maxKaijuPerPhone, 6, 1, 64);
  cfg.rules.maxPlayersPerCity = clampInt(cfg.rules.maxPlayersPerCity, 4, 1, 64);
  cfg.rules.nameMinLength = clampInt(cfg.rules.nameMinLength, 1, 1, 32);
  cfg.rules.nameMaxLength = clampInt(cfg.rules.nameMaxLength, 16,
    cfg.rules.nameMinLength, 32);
  cfg.rules.bannedWords = (Array.isArray(cfg.rules.bannedWords) ? cfg.rules.bannedWords : [])
    .filter(w => typeof w === 'string' && w.trim())
    .map(w => w.trim().slice(0, 32)).slice(0, 100);

  cfg.progression = isPlainObject(cfg.progression) ? cfg.progression : {};
  const p = cfg.progression;
  p.dpBase = clampNum(p.dpBase, 100, 1, 1000000);
  p.dpGrowth = clampNum(p.dpGrowth, 1.55, 1.001, 10);
  p.levelCap = clampInt(p.levelCap, 200, 1, 1000);
  p.sizeGrowthPctPerLevel = clampNum(p.sizeGrowthPctPerLevel, 0.5, 0, 20);
  p.hpBonusPctPerLevel = clampNum(p.hpBonusPctPerLevel, 0.75, 0, 50);
  p.hpBonusCapMultiplier = clampNum(p.hpBonusCapMultiplier, 2.5, 1, 100);
  p.damageBonusPctPerLevel = clampNum(p.damageBonusPctPerLevel, 0.5, 0, 50);
  p.damageBonusCapMultiplier = clampNum(p.damageBonusCapMultiplier, 2, 1, 100);
  p.deathDpLossPct = clampNum(p.deathDpLossPct, 20, 0, 100);
  p.dpAwards = isPlainObject(p.dpAwards) ? p.dpAwards : {};
  p.dpAwards.buildingBase = clampNum(p.dpAwards.buildingBase, 8, 0, 100000);
  p.dpAwards.buildingPerHeightDivisor =
    clampNum(p.dpAwards.buildingPerHeightDivisor, 10, 0.1, 100000);
  p.dpAwards.buildingMin = clampNum(p.dpAwards.buildingMin, 8, 0, 100000);
  p.dpAwards.buildingMax = clampNum(p.dpAwards.buildingMax, 34,
    p.dpAwards.buildingMin, 100000);
  p.dpAwards.landmark = clampNum(p.dpAwards.landmark, 300, 0, 100000);
  p.dpAwards.tank = clampNum(p.dpAwards.tank, 4, 0, 100000);
  p.dpAwards.heli = clampNum(p.dpAwards.heli, 6, 0, 100000);
  p.dpAwards.jet = clampNum(p.dpAwards.jet, 10, 0, 100000);
  p.dpAwards.killTransferPct = clampNum(p.dpAwards.killTransferPct, 100, 0, 1000);
  p.dpCaps = isPlainObject(p.dpCaps) ? p.dpCaps : {};
  p.dpCaps.gainPerReport = clampInt(p.dpCaps.gainPerReport, 5000, 0, HARD_MAX_DP_GAIN);
  p.dpCaps.lossPerReport = clampInt(p.dpCaps.lossPerReport, 1000000000, 0, HARD_MAX_DP_LOSS);
  p.dpCaps.maxEntriesPerReport =
    clampInt(p.dpCaps.maxEntriesPerReport, 8, 1, HARD_MAX_PROGRESS_ENTRIES);

  cfg.combat = isPlainObject(cfg.combat) ? cfg.combat : {};
  const combat = cfg.combat;
  combat.hit = isPlainObject(combat.hit) ? combat.hit : {};
  combat.hit.damage = clampNum(combat.hit.damage, 350, 0, 100000);
  combat.hit.buildingDamage = clampNum(combat.hit.buildingDamage, 18, 0, 100000);
  combat.hit.cooldownSec = clampNum(combat.hit.cooldownSec, 0.55, 0, 60);
  combat.hit.durationSec = clampNum(combat.hit.durationSec, 0.48, 0.01, 10);
  combat.hit.range = clampNum(combat.hit.range, 285, 10, 3000);
  combat.hit.buildingRange = clampNum(combat.hit.buildingRange, 275, 10, 3000);
  combat.hit.flyerStunSec = clampNum(combat.hit.flyerStunSec, 2.2, 0, 30);
  combat.hit.flyerRange = clampNum(combat.hit.flyerRange, 330, 10, 3000);
  combat.hit.knockback = clampNum(combat.hit.knockback, 430, 0, 5000);
  combat.hit.stunSec = clampNum(combat.hit.stunSec, 0.32, 0, 30);
  combat.stomp = isPlainObject(combat.stomp) ? combat.stomp : {};
  combat.stomp.cooldownSec = clampNum(combat.stomp.cooldownSec, 0.85, 0, 60);
  combat.stomp.kaijuDamageMultiplier =
    clampNum(combat.stomp.kaijuDamageMultiplier, 0.15, 0, 100);
  combat.stomp.tankDamage = clampNum(combat.stomp.tankDamage, 90, 0, 100000);
  combat.stomp.knockback = clampNum(combat.stomp.knockback, 300, 0, 5000);
  combat.beam = isPlainObject(combat.beam) ? combat.beam : {};
  const beam = combat.beam;
  beam.chargeTimeSec = clampNum(beam.chargeTimeSec, 1.25, 0.05, 60);
  beam.minEnergyCost = clampNum(beam.minEnergyCost, 12, 0, 10000);
  beam.energyMax = clampNum(beam.energyMax, 100, 1, 10000);
  beam.energyRegenPerSec = clampNum(beam.energyRegenPerSec, 15, 0, 10000);
  beam.energyDelaySec = clampNum(beam.energyDelaySec, 0.55, 0, 60);
  beam.tierThresholds = (Array.isArray(beam.tierThresholds) ? beam.tierThresholds : [])
    .map(v => clampNum(v, 0.5, 0.01, 0.999)).sort((a, b) => a - b).slice(0, 8);
  if (!beam.tierThresholds.length) beam.tierThresholds = [0.34, 0.67, 0.99];
  beam.baseDamageFactor = clampNum(beam.baseDamageFactor, 0.92, 0, 100);
  beam.chargeDamageFactor = clampNum(beam.chargeDamageFactor, 2.55, 0, 100);
  beam.durationBaseSec = clampNum(beam.durationBaseSec, 0.3, 0, 60);
  beam.durationChargeSec = clampNum(beam.durationChargeSec, 0.78, 0, 60);
  beam.rangeBase = clampNum(beam.rangeBase, 520, 10, 10000);
  beam.rangeCharge = clampNum(beam.rangeCharge, 350, 0, 10000);
  beam.widthBase = clampNum(beam.widthBase, 52, 1, 2000);
  beam.widthCharge = clampNum(beam.widthCharge, 95, 0, 2000);
  beam.tapPow = clampNum(beam.tapPow, 0.12, 0, 1);
  beam.chargeBreakDamage = clampNum(beam.chargeBreakDamage, 38, 0, 100000);
  beam.chargeBreakEnergyLossMul =
    clampNum(beam.chargeBreakEnergyLossMul, 0.3, 0, 10);
  beam.fireballBaseDamage = clampNum(beam.fireballBaseDamage, 95, 0, 100000);
  beam.fireballChargeDamage = clampNum(beam.fireballChargeDamage, 335, 0, 100000);
  beam.fireballSplashBase = clampNum(beam.fireballSplashBase, 122, 0, 3000);
  beam.fireballSplashCharge = clampNum(beam.fireballSplashCharge, 155, 0, 3000);
  beam.fireballSpeedBase = clampNum(beam.fireballSpeedBase, 505, 0, 5000);
  beam.fireballSpeedCharge = clampNum(beam.fireballSpeedCharge, 175, 0, 5000);
  beam.fireballLiftBase = clampNum(beam.fireballLiftBase, 100, -5000, 5000);
  beam.fireballLiftCharge = clampNum(beam.fireballLiftCharge, 70, -5000, 5000);
  for (const k of ['buildingDamageMultiplier', 'kaijuDamageMultiplier',
    'armyDamageMultiplier', 'flyerDamageMultiplier']) {
    beam[k] = clampNum(beam[k], k === 'armyDamageMultiplier' ||
      k === 'flyerDamageMultiplier' ? 1.15 : 1, 0, 100);
  }
  combat.building = isPlainObject(combat.building) ? combat.building : {};
  const b = combat.building;
  b.hpBase = clampNum(b.hpBase, 126, 0, 1000000);
  b.hpPerHeight = clampNum(b.hpPerHeight, 1.82, 0, 1000);
  b.rawHeightCap = clampNum(b.rawHeightCap, 265, 10, 5000);
  b.heightCap = clampNum(b.heightCap, 248, 10, 5000);
  b.densitySkip = clampNum(b.densitySkip, 0.05, 0, 0.99);
  b.twinChance = clampNum(b.twinChance, 0.4, 0, 1);
  b.crushDamage = clampNum(b.crushDamage, 36, 0, 100000);
  b.crushCooldownSec = clampNum(b.crushCooldownSec, 0.28, 0, 60);
  b.landmarkHp = clampNum(b.landmarkHp, 3100, 1, 1000000);
  b.natureLandmarkHp = clampNum(b.natureLandmarkHp, 2100, 1, 1000000);
  combat.army = isPlainObject(combat.army) ? combat.army : {};
  const army = combat.army;
  army.spawnIntervalSec = clampNum(army.spawnIntervalSec, 2.2, 0.1, 3600);
  army.jetInitialDelaySec = clampNum(army.jetInitialDelaySec, 5, 0, 3600);
  army.jetIntervalMinSec = clampNum(army.jetIntervalMinSec, 8, 0.1, 3600);
  army.jetIntervalMaxSec = clampNum(army.jetIntervalMaxSec, 13,
    army.jetIntervalMinSec, 3600);
  army.extraJetPlayerThreshold = clampInt(army.extraJetPlayerThreshold, 3, 1, 64);
  army.extraJetChance = clampNum(army.extraJetChance, 0.5, 0, 1);
  for (const kind of ['tank', 'heli', 'jet']) {
    army[kind] = isPlainObject(army[kind]) ? army[kind] : {};
    const u = army[kind], d = DEFAULT_CONFIG.combat.army[kind];
    for (const k of Object.keys(d)) {
      u[k] = clampNum(u[k], d[k], 0, 100000);
    }
    u.hp = clampNum(u.hp, d.hp, 1, 1000000);
    u.damage = clampNum(u.damage, d.damage, 0, 100000);
  }

  cfg.world = isPlainObject(cfg.world) ? cfg.world : {};
  cfg.world.cityRecoveryMinutes = clampNum(cfg.world.cityRecoveryMinutes, 30, 0.01, 100000);
  cfg.world.hpRegenPctPerMin = clampNum(cfg.world.hpRegenPctPerMin, 10, 0, 100);
  cfg.world.reviveHpPct = clampNum(cfg.world.reviveHpPct, 50, 0, 100);
  cfg.world.presenceExpirySec = clampNum(cfg.world.presenceExpirySec, 45, 5, 86400);
  cfg.world.hostLeaseSec = clampNum(cfg.world.hostLeaseSec, 20, 3, 86400);
  cfg.world.heartbeatSec = clampNum(cfg.world.heartbeatSec, 8, 1, 3600);
  cfg.world.hostHeartbeatSec = clampNum(cfg.world.hostHeartbeatSec, 7, 1, 3600);
  cfg.world.progressFlushSec = clampNum(cfg.world.progressFlushSec, 5, 1, 3600);
  cfg.world.leaderboardSize = clampInt(cfg.world.leaderboardSize, 50, 1, 500);

  cfg.liveops = isPlainObject(cfg.liveops) ? cfg.liveops : {};
  cfg.liveops.announcement =
    typeof cfg.liveops.announcement === 'string'
      ? cfg.liveops.announcement.slice(0, 240) : '';
  cfg.liveops.maintenanceMode = cleanBool(cfg.liveops.maintenanceMode, false);
  cfg.liveops.maintenanceMessage = cleanStr(cfg.liveops.maintenanceMessage,
    DEFAULT_CONFIG.liveops.maintenanceMessage, 240);
  cfg.liveops.minimumGameVersion =
    versionParts(cfg.liveops.minimumGameVersion)
      ? cfg.liveops.minimumGameVersion : '1.1.0';
  cfg.liveops.features = isPlainObject(cfg.liveops.features)
    ? cfg.liveops.features : {};
  for (const k of ['multiplayer', 'createKaiju', 'deleteKaiju']) {
    cfg.liveops.features[k] = cleanBool(cfg.liveops.features[k], true);
  }
  return cfg;
}
const DEFAULT_SANITIZED = sanitizeConfig(clone(DEFAULT_CONFIG));

/* ---------- schema repair + config loading ---------- */
let schemaDb = null, schemaPromise = null;
let configDb = null, configCache = null;

async function ensureAttrsColumn(env, table) {
  const info = await env.DB.prepare('PRAGMA table_info(' + table + ')').all();
  const cols = (info.results || []).map(r => r.name);
  if (cols.length && !cols.includes('attrs')) {
    await env.DB.prepare(
      "ALTER TABLE " + table + " ADD COLUMN attrs TEXT NOT NULL DEFAULT '{}'").run();
  }
}
async function ensureSchema(env) {
  if (schemaDb === env.DB && schemaPromise) return schemaPromise;
  schemaDb = env.DB;
  schemaPromise = (async () => {
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS devices (
      id TEXT PRIMARY KEY, secret_hash TEXT NOT NULL, created_at INTEGER NOT NULL)`).run();
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS kaiju (
      id TEXT PRIMARY KEY, device_id TEXT NOT NULL, name TEXT NOT NULL,
      species TEXT NOT NULL, colour TEXT NOT NULL,
      dp INTEGER NOT NULL DEFAULT 0, hp_pct REAL NOT NULL DEFAULT 100,
      hp_updated_at INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL, deleted_at INTEGER,
      attrs TEXT NOT NULL DEFAULT '{}')`).run();
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS cities (
      slug TEXT PRIMARY KEY, standing_pct REAL NOT NULL DEFAULT 100,
      empty_since INTEGER, updated_at INTEGER NOT NULL, host_peer_id TEXT,
      host_kaiju_id TEXT, host_heartbeat INTEGER NOT NULL DEFAULT 0,
      attrs TEXT NOT NULL DEFAULT '{}')`).run();
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS presence (
      kaiju_id TEXT PRIMARY KEY, device_id TEXT NOT NULL, city_slug TEXT,
      peer_id TEXT, last_seen INTEGER NOT NULL)`).run();
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS config (
      key TEXT PRIMARY KEY, document TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1, updated_at INTEGER NOT NULL)`).run();
    await env.DB.prepare(
      'CREATE INDEX IF NOT EXISTS idx_kaiju_device ON kaiju(device_id, deleted_at)').run();
    await env.DB.prepare(
      'CREATE INDEX IF NOT EXISTS idx_kaiju_board ON kaiju(deleted_at, dp DESC)').run();
    await env.DB.prepare(
      'CREATE INDEX IF NOT EXISTS idx_presence_seen ON presence(last_seen)').run();
    await env.DB.prepare(
      'CREATE INDEX IF NOT EXISTS idx_presence_city ON presence(city_slug, last_seen)').run();
    await ensureAttrsColumn(env, 'kaiju');
    await ensureAttrsColumn(env, 'cities');
    await env.DB.prepare(
      `INSERT OR IGNORE INTO config (key, document, version, updated_at)
       VALUES (?, ?, 1, ?)`).bind(CONFIG_KEY, JSON.stringify(DEFAULT_CONFIG), Date.now()).run();
  })();
  try {
    await schemaPromise;
  } catch (e) {
    schemaPromise = null;
    throw e;
  }
}
async function loadConfig(env, force) {
  if (configDb !== env.DB) { configDb = env.DB; configCache = null; }
  const now = Date.now();
  if (!force && configCache && now - configCache.loadedAt < CONFIG_CACHE_MS) {
    return configCache;
  }
  let result;
  try {
    await ensureSchema(env);
    const row = await env.DB.prepare(
      'SELECT document, version, updated_at FROM config WHERE key = ?')
      .bind(CONFIG_KEY).first();
    if (!row) {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO config (key, document, version, updated_at)
         VALUES (?, ?, 1, ?)`).bind(CONFIG_KEY, JSON.stringify(DEFAULT_CONFIG), now).run();
      result = { config: clone(DEFAULT_SANITIZED), version: 1, updatedAt: now,
        source: 'default-seeded', error: null, loadedAt: now };
    } else {
      try {
        const doc = JSON.parse(row.document);
        if (!isPlainObject(doc)) throw new Error('config document is not a JSON object');
        result = { config: sanitizeConfig(deepMerge(DEFAULT_CONFIG, doc)),
          version: row.version || 1, updatedAt: row.updated_at || 0,
          source: 'document', error: null, loadedAt: now };
      } catch (e) {
        /* Invalid JSON must never take the world down. */
        result = { config: clone(DEFAULT_SANITIZED), version: row.version || 1,
          updatedAt: row.updated_at || 0, source: 'default-fallback',
          error: 'invalid config JSON: ' + (e.message || 'parse error'), loadedAt: now };
      }
    }
  } catch (e) {
    result = { config: clone(DEFAULT_SANITIZED), version: 0, updatedAt: 0,
      source: 'default-fallback',
      error: 'config unavailable: ' + (e.message || 'database error'), loadedAt: now };
  }
  configCache = result;
  return result;
}
const speciesById = (cfg, id) => cfg.species.find(s => s.id === id) || null;
const cityBySlug = (cfg, slug) => cfg.cities.find(c => c.slug === slug) || null;
const colourById = (cfg, id) => cfg.colours.find(c => c.id === id) || null;

function cleanName(raw, cfg) {
  if (typeof raw !== 'string') return null;
  const name = raw.trim().replace(/\s+/g, ' ');
  if (name.length < cfg.rules.nameMinLength || name.length > cfg.rules.nameMaxLength) {
    return null;
  }
  if (!/^[\p{L}\p{N} ._'’-]+$/u.test(name)) return null;
  const folded = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const word of cfg.rules.bannedWords) {
    const w = word.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (w && folded.includes(w)) return null;
  }
  return name;
}
function parseAttrs(raw) {
  try {
    const v = JSON.parse(raw || '{}');
    return isPlainObject(v) ? v : {};
  } catch (e) { return {}; }
}
function cleanAttrs(raw, existing) {
  const base = isPlainObject(existing) ? clone(existing) : {};
  if (!isPlainObject(raw)) return base;
  const merged = Object.assign({}, base, clone(raw));
  let text = JSON.stringify(merged);
  if (text.length > MAX_ATTRS_BYTES) {
    /* Keep the old attrs rather than storing an oversized document. */
    return base;
  }
  return merged;
}
function recoveryNow(city, occupantCount, now, cfg) {
  const base = clampPct(city.standing_pct);
  if (occupantCount > 0 || city.empty_since == null) return base;
  const fullMs = cfg.world.cityRecoveryMinutes * 60000;
  return clampPct(base + (now - city.empty_since) / fullMs * 100);
}
function hpPctNow(row, now, inCity, cfg) {
  const base = row.hp_pct == null ? 100 : clampPct(row.hp_pct);
  if (inCity || base >= 100 || !row.hp_updated_at) return base;
  return clampPct(base + Math.max(0, now - row.hp_updated_at) / 60000 *
    cfg.world.hpRegenPctPerMin);
}
function publicKaiju(row, now, inCity, cfg) {
  return { id: row.id, name: row.name, species: row.species, colour: row.colour,
    dp: row.dp, hpPct: Math.round(hpPctNow(row, now || Date.now(), inCity, cfg) * 10) / 10,
    hpUpdatedAt: now || Date.now(), createdAt: row.created_at,
    updatedAt: row.updated_at, attrs: parseAttrs(row.attrs) };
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
async function authDevice(request, env) {
  const id = request.headers.get('X-Device-Id');
  const secret = request.headers.get('X-Device-Secret');
  if (!isId(id) || !isSecret(secret)) return null;
  const row = await env.DB.prepare('SELECT id, secret_hash FROM devices WHERE id = ?')
    .bind(id).first();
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
async function touchPresence(env, deviceId, kaijuId, citySlug, peerId, now) {
  await env.DB.prepare(
    `INSERT INTO presence (kaiju_id, device_id, city_slug, peer_id, last_seen)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(kaiju_id) DO UPDATE SET device_id = excluded.device_id,
       city_slug = excluded.city_slug, peer_id = excluded.peer_id,
       last_seen = excluded.last_seen`)
    .bind(kaijuId, deviceId, citySlug || null,
      typeof peerId === 'string' ? peerId.slice(0, 80) : null, now).run();
}
async function ensureCityRow(env, slug, now, attrs) {
  await env.DB.prepare(
    `INSERT OR IGNORE INTO cities
       (slug, standing_pct, empty_since, updated_at, host_peer_id,
        host_kaiju_id, host_heartbeat, attrs)
     VALUES (?, 100, NULL, ?, NULL, NULL, 0, ?)`)
    .bind(slug, now, JSON.stringify(cleanAttrs(attrs, {}))).run();
  return env.DB.prepare('SELECT * FROM cities WHERE slug = ?').bind(slug).first();
}
async function cityOccupancy(env, slug, exceptKaijuId, now, cfg) {
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM presence
      WHERE city_slug = ? AND last_seen > ? AND kaiju_id <> ?`)
    .bind(slug, now - cfg.world.presenceExpirySec * 1000, exceptKaijuId || '').first();
  return row ? row.n : 0;
}
async function mergeKaijuAttrs(env, kaiju, attrs) {
  if (!isPlainObject(attrs)) return;
  const merged = cleanAttrs(attrs, parseAttrs(kaiju.attrs));
  await env.DB.prepare('UPDATE kaiju SET attrs = ? WHERE id = ?')
    .bind(JSON.stringify(merged), kaiju.id).run();
}
async function mergeCityAttrs(env, city, attrs) {
  if (!isPlainObject(attrs)) return;
  const merged = cleanAttrs(attrs, parseAttrs(city.attrs));
  await env.DB.prepare('UPDATE cities SET attrs = ? WHERE slug = ?')
    .bind(JSON.stringify(merged), city.slug).run();
}

/* ---------- world snapshot ---------- */
async function worldSnapshot(env, now, cfgState) {
  const cfg = cfgState.config;
  const presenceMs = cfg.world.presenceExpirySec * 1000;
  const hostLeaseMs = cfg.world.hostLeaseSec * 1000;
  const cityRows = (await env.DB.prepare('SELECT * FROM cities').all()).results || [];
  const presRows = (await env.DB.prepare(
    `SELECT p.kaiju_id, p.city_slug, p.peer_id, p.last_seen,
            k.name, k.species, k.colour, k.dp, k.hp_pct, k.hp_updated_at, k.attrs
       FROM presence p JOIN kaiju k ON k.id = p.kaiju_id
      WHERE p.last_seen > ? AND k.deleted_at IS NULL
      ORDER BY p.last_seen DESC`).bind(now - presenceMs).all()).results || [];
  const boardRows = (await env.DB.prepare(
    `SELECT id, name, species, colour, dp, hp_pct, hp_updated_at,
            created_at, updated_at, attrs FROM kaiju
      WHERE deleted_at IS NULL ORDER BY dp DESC, created_at ASC LIMIT ?`)
    .bind(cfg.world.leaderboardSize).all()).results || [];

  const presence = presRows.map(r => ({
    id: r.kaiju_id, name: r.name, species: r.species, colour: r.colour, dp: r.dp,
    location: r.city_slug || 'world', peerId: r.peer_id, lastSeen: r.last_seen,
    hpPct: Math.round(hpPctNow(r, now, !!r.city_slug, cfg) * 10) / 10,
    attrs: parseAttrs(r.attrs)
  }));
  const cities = {};
  for (const cityCfg of cfg.cities) {
    const slug = cityCfg.slug;
    const row = cityRows.find(c => c.slug === slug) ||
      { slug, standing_pct: 100, empty_since: null, updated_at: 0,
        host_heartbeat: 0, attrs: '{}' };
    const occupants = presence.filter(p => p.location === slug);
    const hostFresh = row.host_kaiju_id &&
      (now - (row.host_heartbeat || 0) <= hostLeaseMs);
    const hostRow = hostFresh ? presRows.find(r => r.kaiju_id === row.host_kaiju_id) : null;
    cities[slug] = {
      slug,
      standingPct: Math.round(recoveryNow(row, occupants.length, now, cfg) * 10) / 10,
      baseStandingPct: clampPct(row.standing_pct),
      emptySince: occupants.length ? null : row.empty_since,
      occupantCount: occupants.length,
      maxPlayers: cfg.rules.maxPlayersPerCity,
      enabled: cityCfg.enabled,
      occupants: occupants.map(o => ({ id: o.id, name: o.name, species: o.species,
        colour: o.colour, dp: o.dp })),
      hostKaijuId: hostFresh ? row.host_kaiju_id : null,
      hostName: hostRow ? hostRow.name : null,
      hostPeerId: hostFresh ? row.host_peer_id : null,
      updatedAt: row.updated_at || 0,
      attrs: parseAttrs(row.attrs)
    };
  }
  return { cities,
    leaderboard: boardRows.map(r => publicKaiju(r, now, false, cfg)),
    presence,
    configVersion: cfgState.version,
    configError: cfgState.error,
    liveops: cfg.liveops };
}

/* ---------- router ---------- */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method.toUpperCase();
    const now = Date.now();

    if (method === 'OPTIONS') {
      if (!originAllowed(request.headers.get('Origin')))
        return fail(request, 403, 'origin not allowed');
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }
    if (!originAllowed(request.headers.get('Origin')))
      return fail(request, 403, 'origin not allowed');
    if (!env.DB) return fail(request, 500,
      'database binding DB is missing — see README-DEPLOY.txt');

    try {
      const cfgState = await loadConfig(env);
      const cfg = cfgState.config;
      const features = cfg.liveops.features;

      if (path === '/' || path === '/api/health') {
        if (method !== 'GET') return fail(request, 405, 'method not allowed');
        return ok(request, { service: 'kaiju-world-api',
          configVersion: cfgState.version, configSource: cfgState.source,
          configError: cfgState.error,
          maintenanceMode: cfg.liveops.maintenanceMode });
      }
      if (path === '/api/config') {
        if (method !== 'GET') return fail(request, 405, 'method not allowed');
        return ok(request, { config: cfg, configVersion: cfgState.version,
          configUpdatedAt: cfgState.updatedAt, configSource: cfgState.source,
          configError: cfgState.error });
      }
      if (path === '/api/world') {
        if (method !== 'GET') return fail(request, 405, 'method not allowed');
        return ok(request, await worldSnapshot(env, now, cfgState));
      }

      /* Live-ops gates. Reads above stay available so the game can
         show the announcement / maintenance / update message. */
      const writePath = method !== 'GET';
      const gameplayWrite = path === '/api/kaiju' || path.startsWith('/api/kaiju/') ||
        path === '/api/presence' || path.startsWith('/api/city/') ||
        path === '/api/progress';
      if (writePath && gameplayWrite && cfg.liveops.maintenanceMode) {
        return fail(request, 503, cfg.liveops.maintenanceMessage,
          { maintenance: true, configVersion: cfgState.version });
      }
      const gameVersion = request.headers.get('X-Game-Version');
      if (writePath && gameplayWrite && gameVersion &&
          !versionAtLeast(gameVersion, cfg.liveops.minimumGameVersion)) {
        return fail(request, 426,
          'please update Kaiju World to v' + cfg.liveops.minimumGameVersion +
          ' or newer', { minimumGameVersion: cfg.liveops.minimumGameVersion });
      }

      if (path === '/api/device') {
        if (method !== 'POST') return fail(request, 405, 'method not allowed');
        const { body, error } = await readBody(request);
        if (error) return fail(request, 400, error);
        if (!isId(body.deviceId) || !isSecret(body.secret))
          return fail(request, 400, 'deviceId and a 32+ character secret are required');
        const hash = await sha256Hex(body.secret);
        const existing = await env.DB.prepare(
          'SELECT id, secret_hash FROM devices WHERE id = ?').bind(body.deviceId).first();
        if (existing) {
          if (!safeEqual(existing.secret_hash, hash))
            return fail(request, 401, 'device secret does not match');
          return ok(request, { deviceId: body.deviceId, returning: true,
            configVersion: cfgState.version });
        }
        await env.DB.prepare(
          'INSERT INTO devices (id, secret_hash, created_at) VALUES (?, ?, ?)')
          .bind(body.deviceId, hash, now).run();
        return ok(request, { deviceId: body.deviceId, returning: false,
          configVersion: cfgState.version });
      }

      const device = await authDevice(request, env);
      if (!device) return fail(request, 401, 'unknown device or wrong secret');

      if (path === '/api/my-kaiju') {
        if (method !== 'GET') return fail(request, 405, 'method not allowed');
        const rows = (await env.DB.prepare(
          `SELECT k.*, p.city_slug AS presence_city, p.last_seen AS presence_seen
             FROM kaiju k LEFT JOIN presence p ON p.kaiju_id = k.id
            WHERE k.device_id = ? AND k.deleted_at IS NULL
            ORDER BY k.created_at ASC`).bind(device.id).all()).results || [];
        return ok(request, {
          kaiju: rows.map(r => publicKaiju(r, now,
            !!(r.presence_city &&
              now - (r.presence_seen || 0) <= cfg.world.presenceExpirySec * 1000), cfg)),
          maxKaiju: cfg.rules.maxKaijuPerPhone,
          configVersion: cfgState.version });
      }

      if (path === '/api/kaiju') {
        if (method !== 'POST') return fail(request, 405, 'method not allowed');
        if (!features.createKaiju)
          return fail(request, 403, 'creating kaiju is switched off right now');
        const { body, error } = await readBody(request);
        if (error) return fail(request, 400, error);
        const name = cleanName(body.name, cfg);
        if (!name) return fail(request, 400,
          'name must be ' + cfg.rules.nameMinLength + '-' +
          cfg.rules.nameMaxLength + ' letters/numbers and not banned');
        const species = speciesById(cfg, body.species);
        if (!species || !species.enabled) return fail(request, 400, 'unknown species');
        const colour = colourById(cfg, body.colour);
        if (!colour || !colour.enabled) return fail(request, 400, 'unknown colour');
        const count = await env.DB.prepare(
          'SELECT COUNT(*) AS n FROM kaiju WHERE device_id = ? AND deleted_at IS NULL')
          .bind(device.id).first();
        if (count && count.n >= cfg.rules.maxKaijuPerPhone)
          return fail(request, 409, 'this phone already has ' +
            cfg.rules.maxKaijuPerPhone + ' kaiju — delete one first');
        const id = 'k' + crypto.randomUUID().replace(/-/g, '').slice(0, 24);
        await env.DB.prepare(
          `INSERT INTO kaiju (id, device_id, name, species, colour, dp, hp_pct,
             hp_updated_at, created_at, updated_at, deleted_at, attrs)
           VALUES (?, ?, ?, ?, ?, 0, 100, ?, ?, ?, NULL, ?)`)
          .bind(id, device.id, name, body.species, body.colour, now, now, now,
            JSON.stringify(cleanAttrs(body.attrs, {}))).run();
        const row = await myKaiju(env, device.id, id);
        return ok(request, { kaiju: publicKaiju(row, now, false, cfg) });
      }

      const delMatch = path.match(/^\/api\/kaiju\/([A-Za-z0-9_-]{8,64})$/);
      if (delMatch) {
        if (method !== 'DELETE') return fail(request, 405, 'method not allowed');
        if (!features.deleteKaiju)
          return fail(request, 403, 'deleting kaiju is switched off right now');
        const row = await myKaiju(env, device.id, delMatch[1]);
        if (!row) return fail(request, 404, 'kaiju not found on this device');
        await env.DB.prepare('UPDATE kaiju SET deleted_at = ?, updated_at = ? WHERE id = ?')
          .bind(now, now, row.id).run();
        await env.DB.prepare('DELETE FROM presence WHERE kaiju_id = ?').bind(row.id).run();
        await env.DB.prepare(
          `UPDATE cities SET host_kaiju_id = NULL, host_peer_id = NULL,
             host_heartbeat = 0 WHERE host_kaiju_id = ?`).bind(row.id).run();
        return ok(request, { deleted: row.id });
      }

      if (path === '/api/presence') {
        if (method !== 'POST') return fail(request, 405, 'method not allowed');
        const { body, error } = await readBody(request);
        if (error) return fail(request, 400, error);
        if (!body.kaijuId) {
          await env.DB.prepare('DELETE FROM presence WHERE device_id = ?')
            .bind(device.id).run();
          return ok(request, { presence: null });
        }
        const kaiju = await myKaiju(env, device.id, body.kaijuId);
        if (!kaiju) return fail(request, 404, 'kaiju not found on this device');
        const citySlug = body.citySlug || null;
        const cityCfg = citySlug ? cityBySlug(cfg, citySlug) : null;
        if (citySlug && !cityCfg)
          return fail(request, 400, 'unknown city');
        if (citySlug) {
          await ensureCityRow(env, citySlug, now);
          const others = await cityOccupancy(env, citySlug, kaiju.id, now, cfg);
          const alreadyThere = await env.DB.prepare(
            `SELECT kaiju_id FROM presence WHERE kaiju_id = ? AND city_slug = ?
              AND last_seen > ?`)
            .bind(kaiju.id, citySlug, now - cfg.world.presenceExpirySec * 1000).first();
          if (!alreadyThere && !cityCfg.enabled)
            return fail(request, 403, 'that city is closed right now');
          if (!alreadyThere && others >= cfg.rules.maxPlayersPerCity)
            return fail(request, 409, 'city is full (' +
              cfg.rules.maxPlayersPerCity + '/' + cfg.rules.maxPlayersPerCity + ')');
        }
        if (body.hpPct != null) {
          const hp = Number(body.hpPct);
          if (!isFinite(hp) || hp < 0 || hp > 100)
            return fail(request, 400, 'hpPct must be 0-100');
          await env.DB.prepare('UPDATE kaiju SET hp_pct = ?, hp_updated_at = ? WHERE id = ?')
            .bind(hp, now, kaiju.id).run();
        } else if (citySlug) {
          await env.DB.prepare('UPDATE kaiju SET hp_pct = ?, hp_updated_at = ? WHERE id = ?')
            .bind(hpPctNow(kaiju, now, false, cfg), now, kaiju.id).run();
        }
        await mergeKaijuAttrs(env, kaiju, body.attrs);
        await touchPresence(env, device.id, kaiju.id, citySlug, body.peerId, now);
        return ok(request, { presence: { kaijuId: kaiju.id, citySlug } });
      }

      if (path === '/api/city/claim-host' || path === '/api/city/host-heartbeat' ||
          path === '/api/city/release-host' || path === '/api/city/state') {
        if (method !== 'POST') return fail(request, 405, 'method not allowed');
        const { body, error } = await readBody(request);
        if (error) return fail(request, 400, error);
        const cityCfg = cityBySlug(cfg, body.citySlug);
        if (!cityCfg) return fail(request, 400, 'unknown city');
        const kaiju = await myKaiju(env, device.id, body.kaijuId);
        if (!kaiju) return fail(request, 404, 'kaiju not found on this device');
        /* Config cities auto-create at 100% on first use. */
        const city = await ensureCityRow(env, body.citySlug, now, body.cityAttrs);
        const leaseFresh = city.host_kaiju_id &&
          (now - (city.host_heartbeat || 0) <= cfg.world.hostLeaseSec * 1000);
        const iAmHost = leaseFresh && city.host_kaiju_id === kaiju.id;
        const peerId = typeof body.peerId === 'string' ? body.peerId.slice(0, 80) : null;

        if (path === '/api/city/claim-host') {
          const others = await cityOccupancy(env, body.citySlug, kaiju.id, now, cfg);
          const alreadyThere = await env.DB.prepare(
            `SELECT kaiju_id FROM presence WHERE kaiju_id = ? AND city_slug = ?
              AND last_seen > ?`)
            .bind(kaiju.id, body.citySlug, now - cfg.world.presenceExpirySec * 1000).first();
          if (!alreadyThere && !iAmHost && !cityCfg.enabled)
            return fail(request, 403, 'that city is closed right now');
          if (!alreadyThere && !iAmHost && others >= cfg.rules.maxPlayersPerCity)
            return fail(request, 409, 'city is full (' +
              cfg.rules.maxPlayersPerCity + '/' + cfg.rules.maxPlayersPerCity + ')');
          if (leaseFresh && city.host_kaiju_id !== kaiju.id) {
            await touchPresence(env, device.id, kaiju.id, body.citySlug, peerId, now);
            return ok(request, { host: false, citySlug: body.citySlug,
              hostKaijuId: city.host_kaiju_id, hostPeerId: city.host_peer_id,
              maxPlayers: cfg.rules.maxPlayersPerCity });
          }
          const base = recoveryNow(city, others, now, cfg);
          await env.DB.prepare(
            `UPDATE cities SET host_kaiju_id = ?, host_peer_id = ?,
               host_heartbeat = ?, standing_pct = ?, empty_since = NULL,
               updated_at = ? WHERE slug = ?`)
            .bind(kaiju.id, peerId, now, base, now, body.citySlug).run();
          await env.DB.prepare('UPDATE kaiju SET hp_pct = ?, hp_updated_at = ? WHERE id = ?')
            .bind(hpPctNow(kaiju, now, false, cfg), now, kaiju.id).run();
          await mergeCityAttrs(env, city, body.cityAttrs);
          await touchPresence(env, device.id, kaiju.id, body.citySlug, peerId, now);
          return ok(request, { host: true, citySlug: body.citySlug,
            hostKaijuId: kaiju.id, standingPct: Math.round(base * 10) / 10,
            maxPlayers: cfg.rules.maxPlayersPerCity });
        }
        if (path === '/api/city/host-heartbeat') {
          if (!iAmHost)
            return fail(request, 409, 'you are not the city host (lease may have expired)');
          await env.DB.prepare('UPDATE cities SET host_heartbeat = ? WHERE slug = ?')
            .bind(now, body.citySlug).run();
          await mergeCityAttrs(env, city, body.cityAttrs);
          await touchPresence(env, device.id, kaiju.id, body.citySlug, peerId, now);
          return ok(request, { host: true, citySlug: body.citySlug });
        }
        if (path === '/api/city/state') {
          if (!iAmHost) return fail(request, 409, 'only the city host reports city state');
          const empty = !!body.empty;
          await env.DB.prepare(
            `UPDATE cities SET standing_pct = ?, empty_since = ?, updated_at = ?,
               host_heartbeat = ? WHERE slug = ?`)
            .bind(clampPct(body.standingPct), empty ? now : null, now, now,
              body.citySlug).run();
          await mergeCityAttrs(env, city, body.cityAttrs);
          return ok(request, { citySlug: body.citySlug,
            standingPct: clampPct(body.standingPct), empty });
        }
        /* release-host */
        if (city.host_kaiju_id === kaiju.id) {
          const empty = !!body.empty;
          await env.DB.prepare(
            `UPDATE cities SET host_kaiju_id = NULL, host_peer_id = NULL,
               host_heartbeat = 0, standing_pct = COALESCE(?, standing_pct),
               empty_since = CASE WHEN ? THEN ? ELSE empty_since END,
               updated_at = ? WHERE slug = ?`)
            .bind(body.standingPct == null ? null : clampPct(body.standingPct),
              empty ? 1 : 0, now, now, body.citySlug).run();
          await mergeCityAttrs(env, city, body.cityAttrs);
        }
        return ok(request, { released: true, citySlug: body.citySlug });
      }

      if (path === '/api/progress') {
        if (method !== 'POST') return fail(request, 405, 'method not allowed');
        const { body, error } = await readBody(request);
        if (error) return fail(request, 400, error);
        if (!cityBySlug(cfg, body.citySlug)) return fail(request, 400, 'unknown city');
        const kaiju = await myKaiju(env, device.id, body.kaijuId);
        if (!kaiju) return fail(request, 404, 'kaiju not found on this device');
        const city = await ensureCityRow(env, body.citySlug, now, body.cityAttrs);
        const leaseFresh = city.host_kaiju_id &&
          (now - (city.host_heartbeat || 0) <= cfg.world.hostLeaseSec * 1000);
        if (!leaseFresh || city.host_kaiju_id !== kaiju.id)
          return fail(request, 409, 'only the current city host reports progress');
        const rawEntries = Array.isArray(body.entries) ? body.entries : [];
        if (rawEntries.length > cfg.progression.dpCaps.maxEntriesPerReport)
          return fail(request, 400, 'too many progress entries (max ' +
            cfg.progression.dpCaps.maxEntriesPerReport + ')');
        /* Validate everything before applying anything. */
        const prepared = [];
        for (const e of rawEntries) {
          if (!isPlainObject(e) || !isId(e.kaijuId)) continue;
          const delta = Math.trunc(Number(e.dpDelta) || 0);
          const hasHp = e.hpPct != null;
          if (hasHp && (!isFinite(Number(e.hpPct)) ||
              Number(e.hpPct) < 0 || Number(e.hpPct) > 100))
            return fail(request, 400, 'hpPct must be 0-100');
          if (!delta && !hasHp && !isPlainObject(e.attrs)) continue;
          if (delta > cfg.progression.dpCaps.gainPerReport)
            return fail(request, 400, 'dpDelta too large (max +' +
              cfg.progression.dpCaps.gainPerReport + ' per report)');
          if (-delta > cfg.progression.dpCaps.lossPerReport)
            return fail(request, 400, 'dpDelta loss too large (max -' +
              cfg.progression.dpCaps.lossPerReport + ' per report)');
          const target = await env.DB.prepare(
            'SELECT * FROM kaiju WHERE id = ? AND deleted_at IS NULL')
            .bind(e.kaijuId).first();
          if (!target) continue;
          if (delta < 0 && -delta > target.dp)
            return fail(request, 400, 'dpDelta loss bigger than the kaiju DP');
          prepared.push({ target, delta, hasHp,
            hpPct: hasHp ? Number(e.hpPct) : null, attrs: e.attrs });
        }
        const updated = [];
        for (const item of prepared) {
          const target = item.target;
          const newDp = Math.max(0, target.dp + item.delta);
          const attrs = cleanAttrs(item.attrs, parseAttrs(target.attrs));
          if (item.hasHp) {
            await env.DB.prepare(
              `UPDATE kaiju SET dp = ?, hp_pct = ?, hp_updated_at = ?,
                 updated_at = ?, attrs = ? WHERE id = ?`)
              .bind(newDp, item.hpPct, now, now, JSON.stringify(attrs), target.id).run();
          } else {
            await env.DB.prepare(
              'UPDATE kaiju SET dp = ?, updated_at = ?, attrs = ? WHERE id = ?')
              .bind(newDp, now, JSON.stringify(attrs), target.id).run();
          }
          updated.push({ id: target.id, dp: newDp,
            hpPct: item.hasHp ? item.hpPct : undefined, attrs });
        }
        if (body.standingPct != null) {
          await env.DB.prepare(
            `UPDATE cities SET standing_pct = ?, updated_at = ?,
               host_heartbeat = ? WHERE slug = ?`)
            .bind(clampPct(body.standingPct), now, now, body.citySlug).run();
        } else {
          await env.DB.prepare('UPDATE cities SET host_heartbeat = ? WHERE slug = ?')
            .bind(now, body.citySlug).run();
        }
        await mergeCityAttrs(env, city, body.cityAttrs);
        await touchPresence(env, device.id, kaiju.id, body.citySlug, body.peerId, now);
        return ok(request, { updated, citySlug: body.citySlug,
          configVersion: cfgState.version });
      }

      return fail(request, 404, 'unknown endpoint');
    } catch (err) {
      return fail(request, 500,
        'server error: ' + (err && err.message ? err.message : 'unknown'));
    }
  }
};
