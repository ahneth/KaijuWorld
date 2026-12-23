/* Kaiju World v1.15.6 — profile.js: flexible config document, colours,
   DP/levels, save data, generic species/cities, recovery + HP maths.
   The permanent world config is ONE nested JSON document served by
   GET /api/config. It deep-merges over DEFAULT_WORLD_CONFIG below:
   partial documents work, species/cities/colours merge by id/slug,
   and unknown sections/fields are preserved for future features. */
"use strict";
const KW_VERSION='1.18.5';
/* v1.18.3: every kaiju's BASE size is 25% smaller. This factor
   multiplies the species sizeScale (config, relative proportions
   between species unchanged) AND sits under the per-level growth
   (sizeGrowthPctPerLevel, 0.5%/level): effective model scale =
   sizeScale x 0.75 x growth. Applied in code, not just defaults,
   so the permanent-world config cannot revert it. No SQL/worker. */
const KAIJU_BASE_SCALE=.75;
const DEFAULT_WORLD_CONFIG={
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
    },
    {
          "accentColor": "#00bfa5",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "🏖️",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": -22.91,
          "lon": -43.17,
          "name": "RIO DE JANEIRO",
          "slug": "rio",
          "sortOrder": 25
    },
    {
          "accentColor": "#c96f2e",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "🏛️",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": 41.9,
          "lon": 12.5,
          "name": "ROME",
          "slug": "rome",
          "sortOrder": 45
    },
    {
          "accentColor": "#e8a33d",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "🔺",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": 30.04,
          "lon": 31.24,
          "name": "CAIRO",
          "slug": "cairo",
          "sortOrder": 47
    },
    {
          "accentColor": "#d32f2f",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "🪆",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": 55.76,
          "lon": 37.62,
          "name": "MOSCOW",
          "slug": "moscow",
          "sortOrder": 48
    },
    {
          "accentColor": "#ef6c00",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "🪷",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": 28.61,
          "lon": 77.21,
          "name": "DELHI",
          "slug": "delhi",
          "sortOrder": 49
    },
    {
          "accentColor": "#c62828",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "🐉",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": 39.9,
          "lon": 116.4,
          "name": "BEIJING",
          "slug": "beijing",
          "sortOrder": 52
    },
    {
          "accentColor": "#5e35b1",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "🏯",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": 37.57,
          "lon": 126.98,
          "name": "SEOUL",
          "slug": "seoul",
          "sortOrder": 54
    },
    {
          "accentColor": "#039be5",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "🐚",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": -33.87,
          "lon": 151.21,
          "name": "SYDNEY",
          "slug": "sydney",
          "sortOrder": 65
    },
    {
          "accentColor": "#ec407a",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "🌺",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": 21.31,
          "lon": -157.86,
          "name": "HONOLULU",
          "slug": "honolulu",
          "sortOrder": 15
    },
    {
          "accentColor": "#d4a017",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "🏙️",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": 25.2,
          "lon": 55.27,
          "name": "DUBAI",
          "slug": "dubai",
          "sortOrder": 46
    },
    {
          "accentColor": "#4fc3f7",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "💃",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": -34.6,
          "lon": -58.38,
          "name": "BUENOS AIRES",
          "slug": "buenosaires",
          "sortOrder": 27
    },
    {
          "accentColor": "#fb8c00",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "⛰️",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": -33.92,
          "lon": 18.42,
          "name": "CAPE TOWN",
          "slug": "capetown",
          "sortOrder": 46.5
    },
    {
          "accentColor": "#43a047",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "🌮",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": 19.43,
          "lon": -99.13,
          "name": "MEXICO CITY",
          "slug": "mexicocity",
          "sortOrder": 17
    },
    {
          "accentColor": "#ef5350",
          "armyStrengthMultiplier": 1,
          "buildingDensity": 1,
          "enabled": true,
          "heightCap": 248,
          "icon": "🦁",
          "landmarkDp": 300,
          "landmarkHp": 3100,
          "lat": 1.35,
          "lon": 103.82,
          "name": "SINGAPORE",
          "slug": "singapore",
          "sortOrder": 56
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
      "chunkSpeedBase": 610,
      "chunkSpeedCharge": 230,
      "chunkLiftBase": 125,
      "chunkLiftCharge": 85,
      "scaleSpeedBase": 610,
      "scaleSpeedCharge": 230,
      "scaleLiftBase": 125,
      "scaleLiftCharge": 85,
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
    "dpCaps": {
      "gainPerReport": 5000,
      "lossPerReport": 1000000000,
      "maxEntriesPerReport": 8
    },
    "hpBonusCapMultiplier": 2.5,
    "hpBonusPctPerLevel": 0.75,
    "levelCap": 200,
    "levelCurve": {
      "coefficient": 50,
      "exponent": 2,
      "type": "quadratic"
    },
    "sizeGrowthPctPerLevel": 0.5
  },
  "roamers": {
      "aggroRange": 2200,
      "ai": {
        "aggroMemorySec": 20,
        "approachBuffer": 45,
        "beamChance": 0.35,
        "beamCooldownMaxSec": 1.6,
        "beamCooldownMinSec": 0.7,
        "beamHoldMaxSec": 1.3,
        "beamHoldMinSec": 0.55,
        "beamHoldMoveMag": 0.55,
        "beamMaxRange": 980,
        "beamMinEnergy": 28,
        "beamMinRange": 200,
        "beamTapChance": 0.35,
        "beamTapHoldMaxSec": 0.25,
        "beamTapHoldMinSec": 0.1,
        "buildingApproachRange": 150,
        "buildingBeamChance": 0.4,
        "buildingBeamCooldownMaxSec": 1.6,
        "buildingBeamCooldownMinSec": 0.8,
        "buildingBeamHoldMaxSec": 0.8,
        "buildingBeamHoldMinSec": 0.15,
        "buildingBeamMaxRange": 850,
        "buildingBeamMinEnergy": 40,
        "buildingBeamMinRange": 340,
        "buildingHitChance": 0.5,
        "buildingHitCooldownMaxSec": 1,
        "buildingHitCooldownMinSec": 0.5,
        "buildingHitRange": 280,
        "buildingIdleCooldownMaxSec": 0.7,
        "buildingIdleCooldownMinSec": 0.3,
        "buildingNearMoveMag": 0.35,
        "buildingSearchRange": 1500,
        "buildingSpecialChance": 0.12,
        "buildingSpecialCooldownMaxSec": 1.6,
        "buildingSpecialCooldownMinSec": 0.8,
        "buildingStompCooldownMaxSec": 1,
        "buildingStompCooldownMinSec": 0.5,
        "buildingStompExtraRange": 70,
        "desiredRange": 225,
        "desiredRangeBySpecies": {
          "gamera": 215,
          "kong": 215,
          "mothra": 430
        },
        "hitCooldownMaxSec": 0.95,
        "hitCooldownMinSec": 0.4,
        "hitRange": 275,
        "idleCooldownMaxSec": 0.6,
        "idleCooldownMinSec": 0.25,
        "initialAttackDelaySec": 1,
        "initialStrafeSec": 3,
        "landmarkPreferenceFactor": 0.55,
        "retreatBuffer": 55,
        "retreatMoveMag": 0.8,
        "specialChance": 0.75,
        "specialCooldownMaxSec": 1.2,
        "specialCooldownMinSec": 0.6,
        "specialRangeBySpecies": {
          "gamera": 270,
          "ghidorah": 500,
          "godzilla": 395,
          "kong": 720,
          "mecha": 950,
          "mothra": 430
        },
        "specialRangeFallback": 420,
        "stompCooldownMaxSec": 1.1,
        "stompCooldownMinSec": 0.5,
        "stompRange": 245,
        "strafeMaxSec": 4.5,
        "strafeMinSec": 2,
        "strafeMoveMag": 0.65,
        "thinkIntervalSec": 0.35,
        "wanderIntervalTicks": 8,
        "wanderMarginX": 500,
        "wanderMarginY": 450
      },
      "birthHpPct": 100,
      "ai": {
        "aggroMemorySec": 20,
        "approachBuffer": 45,
        "beamChance": 0.35,
        "beamCooldownMaxSec": 1.6,
        "beamCooldownMinSec": 0.7,
        "beamHoldMaxSec": 1.3,
        "beamHoldMinSec": 0.55,
        "beamHoldMoveMag": 0.55,
        "beamMaxRange": 980,
        "beamMinEnergy": 28,
        "beamMinRange": 200,
        "beamTapChance": 0.35,
        "beamTapHoldMaxSec": 0.25,
        "beamTapHoldMinSec": 0.1,
        "buildingApproachRange": 150,
        "buildingBeamChance": 0.4,
        "buildingBeamCooldownMaxSec": 1.6,
        "buildingBeamCooldownMinSec": 0.8,
        "buildingBeamHoldMaxSec": 0.8,
        "buildingBeamHoldMinSec": 0.15,
        "buildingBeamMaxRange": 850,
        "buildingBeamMinEnergy": 40,
        "buildingBeamMinRange": 340,
        "buildingHitChance": 0.5,
        "buildingHitCooldownMaxSec": 1,
        "buildingHitCooldownMinSec": 0.5,
        "buildingHitRange": 280,
        "buildingIdleCooldownMaxSec": 0.7,
        "buildingIdleCooldownMinSec": 0.3,
        "buildingNearMoveMag": 0.35,
        "buildingSearchRange": 1500,
        "buildingSpecialChance": 0.12,
        "buildingSpecialCooldownMaxSec": 1.6,
        "buildingSpecialCooldownMinSec": 0.8,
        "buildingStompCooldownMaxSec": 1,
        "buildingStompCooldownMinSec": 0.5,
        "buildingStompExtraRange": 70,
        "desiredRange": 225,
        "desiredRangeBySpecies": {
          "gamera": 215,
          "kong": 215,
          "mothra": 430
        },
        "hitCooldownMaxSec": 0.95,
        "hitCooldownMinSec": 0.4,
        "hitRange": 275,
        "idleCooldownMaxSec": 0.6,
        "idleCooldownMinSec": 0.25,
        "initialAttackDelaySec": 1,
        "initialStrafeSec": 3,
        "landmarkPreferenceFactor": 0.55,
        "retreatBuffer": 55,
        "retreatMoveMag": 0.8,
        "specialChance": 0.75,
        "specialCooldownMaxSec": 1.2,
        "specialCooldownMinSec": 0.6,
        "specialRangeBySpecies": {
          "gamera": 270,
          "ghidorah": 500,
          "godzilla": 395,
          "kong": 720,
          "mecha": 950,
          "mothra": 430
        },
        "specialRangeFallback": 420,
        "strafeMaxSec": 4.5,
        "strafeMinSec": 2,
        "strafeMoveMag": 0.65,
        "thinkIntervalSec": 0.35,
        "wanderIntervalTicks": 8,
        "wanderMarginX": 500,
        "wanderMarginY": 450
      },
      "birthHpPct": 100,
      "birthDpSpreadPct": 30,
      "birthTierActiveDays": 3,
      "birthTierMinPercentile": 20,
      "birthTierSpreadFractions": [0, 0.2, 0.2, 0.2, 0.4, 0.4, 0.6],
      "claimFreshSec": 60,
      "count": 7,
      "emptyCityDamagePctPerMin": 1.5,
      "emptyCityFloorPct": 60,
      "emptyCityFloorMinPct": 50,
      "emptyCityFloorMaxPct": 70,
      "emptyCityFloorStepPct": 0.1,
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
  },
  "rules": {
    "bannedWords": [],
    "cityCooldownSeconds": 30,
    "destroyedCityStartPct": 90,
    "destroyedCityTimerMinutes": 5,
    "maxKaijuPerPhone": 6,
    "minEnterRecoveryPct": 25,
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
    },
    {
      "accentColor": "#ce93d8",
      "baseHp": 6800,
      "beamColor": "#aee63f",
      "beamCoreColor": "#f4ffd6",
      "beamDamage": 95,
      "beamScale": 1.1,
      "cooldowns": {
        "hitSec": 0.5,
        "specialSec": 7,
        "stompSec": 0.85
      },
      "enabled": true,
      "hitDamage": 350,
      "icon": "🦋",
      "id": "mothra",
      "name": "MOTHRA",
      "sizeScale": 1.02,
      "sortOrder": 50,
      "special": {
        "armyDamage": 30,
        "armyRadius": 420,
        "armyStunSec": 2.2,
        "buildingDamage": 14,
        "cooldownSec": 7,
        "damage": 42,
        "hitWeaknessPct": 20,
        "hoverHeight": 64,
        "icon": "📣",
        "kaijuRadius": 430,
        "name": "CHIRP",
        "radius": 430,
        "slowPct": 38,
        "slowSec": 3.2,
        "tankDamageMul": 0.45
      },
      "speed": 285,
      "stompDamage": 232,
      "stompRadius": 170
    },
    {
      "accentColor": "#ffb74d",
      "baseHp": 8200,
      "beamColor": "#ffb74d",
      "beamCoreColor": "#fff3e0",
      "beamDamage": 140,
      "beamScale": 1.2,
      "cooldowns": {
        "hitSec": 0.65,
        "specialSec": 9,
        "stompSec": 0.85
      },
      "enabled": true,
      "hitDamage": 430,
      "icon": "🦍",
      "id": "kong",
      "name": "KING KONG",
      "sizeScale": 1.14,
      "sortOrder": 60,
      "special": {
        "armyDamage": 34,
        "armyRadius": 330,
        "armyStunSec": 1.6,
        "atkBuffMul": 1.25,
        "atkBuffSec": 6,
        "speedBuffMul": 1.22,
        "buildingDamage": 18,
        "cooldownSec": 9,
        "damage": 40,
        "icon": "💪",
        "kaijuRadius": 340,
        "name": "CHEST BEAT",
        "radius": 340
      },
      "speed": 255,
      "stompDamage": 266,
      "stompRadius": 172
    }
  ],
  "world": {
    "cityRecoveryMinutes": 30,
    "configCacheSec": 5,
    "configCacheSec": 5,
    "heartbeatSec": 10,
    "hostHeartbeatSec": 7,
    "hostLeaseSec": 20,
    "hpRegenPctPerMin": 10,
    "leaderboardSize": 50,
    "presenceExpirySec": 90,
    "progressFlushSec": 5,
    "reviveHpPct": 50
  }
};
let WORLD_CONFIG=null;
let CONFIG_META={version:0,source:'default',error:null,updatedAt:0};
let COLOURS=[],COLOUR_ORDER=[],CITY_LATLON={},CITY_KEYS=[],CITY_ORDER=[];
let SPECIES_ORDER=[],ALL_SPECIES_ORDER=[];
let MAX_KAIJU=6,MAX_CITY_PLAYERS=4;
let HIT_DMG=350,HIT_CD=.55,HIT_DUR=.48,STOMP_CD=.85,HIT_BUILD_DMG=18;
let CHARGE_TIME=1.25,BEAM_MIN_COST=12;
let LEVEL_CAP=200,DP_TABLE=[0,0];
let RECOVERY_FULL_MS=30*60*1000,HP_REGEN_PER_MIN=10,HP_REVIVE_PCT=50;

const isPlainObject=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const cloneConfig=v=>JSON.parse(JSON.stringify(v));
const cfgNum=(v,fallback,min,max)=>{
  const n=Number(v);return Number.isFinite(n)?clamp(n,min,max):fallback;
};
const cfgInt=(v,fallback,min,max)=>Math.round(cfgNum(v,fallback,min,max));
const cfgStr=(v,fallback,maxLen)=>typeof v==='string'&&v.trim()
  ?v.trim().slice(0,maxLen||80):fallback;
const cfgBool=(v,fallback)=>typeof v==='boolean'?v:fallback;
const isConfigSlug=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,31}$/.test(s);
const isConfigHex=s=>typeof s==='string'&&/^#[0-9a-fA-F]{6}$/.test(s);
function configIdentity(item){
  if(!isPlainObject(item))return null;
  if(typeof item.id==='string')return'id:'+item.id;
  if(typeof item.slug==='string')return'slug:'+item.slug;
  return null;
}
function deepMergeConfig(base,override){
  if(Array.isArray(base)&&Array.isArray(override)){
    const ids=base.map(configIdentity).concat(override.map(configIdentity));
    if(ids.some(Boolean)){
      const out=base.map(cloneConfig),pos=new Map();
      out.forEach((item,i)=>{const id=configIdentity(item);if(id)pos.set(id,i);});
      for(const item of override){
        const id=configIdentity(item);
        if(id&&pos.has(id))out[pos.get(id)]=deepMergeConfig(out[pos.get(id)],item);
        else{if(id)pos.set(id,out.length);out.push(cloneConfig(item));}
      }
      return out;
    }
    return cloneConfig(override);
  }
  if(isPlainObject(base)&&isPlainObject(override)){
    const out=cloneConfig(base);
    for(const key of Object.keys(override))
      out[key]=key in out?deepMergeConfig(out[key],override[key]):cloneConfig(override[key]);
    return out;
  }
  return cloneConfig(override);
}
function sanitizeClientConfig(input){
  const cfg=isPlainObject(input)?cloneConfig(input):cloneConfig(DEFAULT_WORLD_CONFIG);
  cfg.schemaVersion=cfgInt(cfg.schemaVersion,1,1,1000);
  const cleanList=(list,key,max)=>{
    const seen=new Set(),out=[];
    for(const raw of Array.isArray(list)?list:[]){
      if(!isPlainObject(raw)||!isConfigSlug(raw[key])||seen.has(raw[key]))continue;
      seen.add(raw[key]);out.push(Object.assign({},raw));
      if(out.length>=max)break;
    }
    return out;
  };
  cfg.species=cleanList(cfg.species,'id',64);
  cfg.cities=cleanList(cfg.cities,'slug',128);
  cfg.colours=cleanList(cfg.colours,'id',64);
  if(!cfg.species.length)cfg.species=cloneConfig(DEFAULT_WORLD_CONFIG.species);
  if(!cfg.cities.length)cfg.cities=cloneConfig(DEFAULT_WORLD_CONFIG.cities);
  if(!cfg.colours.length)cfg.colours=cloneConfig(DEFAULT_WORLD_CONFIG.colours);
  for(const s of cfg.species){
    s.name=cfgStr(s.name,s.id.toUpperCase(),40);
    s.icon=cfgStr(s.icon,'🦖',8);
    s.accentColor=isConfigHex(s.accentColor)?s.accentColor:'#ffd23f';
    s.beamColor=isConfigHex(s.beamColor)?s.beamColor:s.accentColor;
    s.beamCoreColor=isConfigHex(s.beamCoreColor)?s.beamCoreColor:'#ffffff';
    s.enabled=cfgBool(s.enabled,true);
    s.sortOrder=cfgNum(s.sortOrder,1000,-100000,100000);
    s.baseHp=cfgNum(s.baseHp,11000,100,1000000);
    s.speed=cfgNum(s.speed,190,10,2000);
    s.sizeScale=cfgNum(s.sizeScale,1.08,.2,5);
    s.stompDamage=cfgNum(s.stompDamage,220,0,100000);
    s.stompRadius=cfgNum(s.stompRadius,155,10,2000);
    s.hitDamage=cfgNum(s.hitDamage,350,0,100000);
    s.beamDamage=cfgNum(s.beamDamage,125,0,100000);
    s.beamScale=cfgNum(s.beamScale,1,.1,10);
    s.cooldowns=isPlainObject(s.cooldowns)?s.cooldowns:{};
    s.cooldowns.stompSec=cfgNum(s.cooldowns.stompSec,.85,0,60);
    s.cooldowns.hitSec=cfgNum(s.cooldowns.hitSec,.55,0,60);
    s.cooldowns.specialSec=cfgNum(s.cooldowns.specialSec,8,0,300);
    s.special=isPlainObject(s.special)?s.special:{};
    s.special.name=cfgStr(s.special.name,'ROAR',24);
    s.special.icon=cfgStr(s.special.icon,'📣',8);
    s.special.cooldownSec=cfgNum(s.special.cooldownSec,s.cooldowns.specialSec,0,300);
    s.special.damage=cfgNum(s.special.damage,55,0,100000);
    s.special.radius=cfgNum(s.special.radius,360,10,3000);
  }
  cfg.species.sort((a,b)=>a.sortOrder-b.sortOrder);
  for(const c of cfg.cities){
    c.name=cfgStr(c.name,c.slug.toUpperCase(),48);
    c.icon=cfgStr(c.icon,'🏙️',8);
    c.lat=cfgNum(c.lat,0,-85,85);c.lon=cfgNum(c.lon,0,-180,180);
    c.enabled=cfgBool(c.enabled,true);
    c.sortOrder=cfgNum(c.sortOrder,1000,-100000,100000);
    c.buildingDensity=cfgNum(c.buildingDensity,1,.05,5);
    c.heightCap=cfgNum(c.heightCap,248,40,1000);
    c.landmarkHp=cfgNum(c.landmarkHp,3100,1,1000000);
    c.landmarkDp=cfgNum(c.landmarkDp,300,0,100000);
    c.armyStrengthMultiplier=cfgNum(c.armyStrengthMultiplier,1,0,20);
    c.accentColor=isConfigHex(c.accentColor)?c.accentColor:'#ffd23f';
  }
  cfg.cities.sort((a,b)=>a.sortOrder-b.sortOrder);
  for(const c of cfg.colours){
    c.name=cfgStr(c.name,c.id,32);
    c.hex=isConfigHex(c.hex)?c.hex:'#8d949c';
    c.enabled=cfgBool(c.enabled,true);
    c.sortOrder=cfgNum(c.sortOrder,1000,-100000,100000);
  }
  cfg.colours.sort((a,b)=>a.sortOrder-b.sortOrder);
  cfg.rules=isPlainObject(cfg.rules)?cfg.rules:{};
  cfg.rules.maxKaijuPerPhone=cfgInt(cfg.rules.maxKaijuPerPhone,6,1,64);
  cfg.rules.maxPlayersPerCity=cfgInt(cfg.rules.maxPlayersPerCity,4,1,64);
  cfg.rules.nameMinLength=cfgInt(cfg.rules.nameMinLength,1,1,32);
  cfg.rules.nameMaxLength=cfgInt(cfg.rules.nameMaxLength,16,cfg.rules.nameMinLength,32);
  /* v1.3.0 city logic, v1.9.4 threshold: countdown starts at
     destroyedCityStartPct destroyed (default 90 = <=10% standing);
     0 disables the countdown / the rebuilding entry gate. Server
     documents without these keys inherit the defaults above
     through the union deep-merge, so no SQL is required. */
  cfg.rules.cityCooldownSeconds=cfgNum(cfg.rules.cityCooldownSeconds,30,0,3600);
  cfg.rules.destroyedCityStartPct=cfgNum(cfg.rules.destroyedCityStartPct,90,0,100);
  cfg.rules.destroyedCityTimerMinutes=cfgNum(cfg.rules.destroyedCityTimerMinutes,5,0,120);
  cfg.rules.minEnterRecoveryPct=cfgNum(cfg.rules.minEnterRecoveryPct,25,0,100);
  cfg.rules.bannedWords=(Array.isArray(cfg.rules.bannedWords)?cfg.rules.bannedWords:[])
    .filter(w=>typeof w==='string'&&w.trim()).map(w=>w.trim().slice(0,32)).slice(0,100);
  cfg.progression=isPlainObject(cfg.progression)?cfg.progression:{};
  const p=cfg.progression;
  /* v1.9.6 level curve: total DP for level L is
     coefficient x (L-1)^exponent = 50 x (L-1)^2, cap 200.
     The old exponential dpBase/dpGrowth fields are retired —
     dropped here so a server document that still carries them
     can never resurrect the old curve. */
  p.levelCurve=isPlainObject(p.levelCurve)?p.levelCurve:{};
  p.levelCurve.type='quadratic';
  p.levelCurve.coefficient=cfgNum(p.levelCurve.coefficient,50,.0001,1000000);
  p.levelCurve.exponent=cfgNum(p.levelCurve.exponent,2,.1,10);
  delete p.dpBase;delete p.dpGrowth;
  p.levelCap=cfgInt(p.levelCap,200,1,1000);
  p.sizeGrowthPctPerLevel=cfgNum(p.sizeGrowthPctPerLevel,.5,0,20);
  p.hpBonusPctPerLevel=cfgNum(p.hpBonusPctPerLevel,.75,0,50);
  p.hpBonusCapMultiplier=cfgNum(p.hpBonusCapMultiplier,2.5,1,100);
  p.damageBonusPctPerLevel=cfgNum(p.damageBonusPctPerLevel,.5,0,50);
  p.damageBonusCapMultiplier=cfgNum(p.damageBonusCapMultiplier,2,1,100);
  p.deathDpLossPct=cfgNum(p.deathDpLossPct,20,0,100);
  p.dpAwards=isPlainObject(p.dpAwards)?p.dpAwards:{};
  for(const k of['buildingBase','buildingMin','buildingMax','landmark','tank','heli','jet'])
    p.dpAwards[k]=cfgNum(p.dpAwards[k],DEFAULT_WORLD_CONFIG.progression.dpAwards[k],0,100000);
  p.dpAwards.buildingPerHeightDivisor=cfgNum(p.dpAwards.buildingPerHeightDivisor,10,.1,100000);
  p.dpAwards.killTransferPct=cfgNum(p.dpAwards.killTransferPct,100,0,1000);
  p.dpCaps=isPlainObject(p.dpCaps)?p.dpCaps:{};
  p.dpCaps.gainPerReport=cfgInt(p.dpCaps.gainPerReport,5000,0,50000);
  p.dpCaps.lossPerReport=cfgInt(p.dpCaps.lossPerReport,1000000000,0,1000000000000);
  p.dpCaps.maxEntriesPerReport=cfgInt(p.dpCaps.maxEntriesPerReport,8,1,32);
  cfg.combat=isPlainObject(cfg.combat)?cfg.combat:{};
  /* numeric combat sections: every field the game reads is clamped,
     unknown future fields pass through untouched */
  const cleanNums=(obj,defaults,min,max)=>{
    const o=isPlainObject(obj)?obj:{};
    for(const k of Object.keys(defaults))
      if(typeof defaults[k]==='number')o[k]=cfgNum(o[k],defaults[k],min,max);
    return o;
  };
  const dc=DEFAULT_WORLD_CONFIG.combat;
  cfg.combat.hit=cleanNums(cfg.combat.hit,dc.hit,0,100000);
  cfg.combat.stomp=cleanNums(cfg.combat.stomp,dc.stomp,0,100000);
  cfg.combat.beam=cleanNums(cfg.combat.beam,dc.beam,-5000,100000);
  cfg.combat.beam.tierThresholds=(Array.isArray(cfg.combat.beam.tierThresholds)
    ?cfg.combat.beam.tierThresholds:dc.beam.tierThresholds)
    .map(v=>cfgNum(v,.5,.01,.999)).sort((a,b)=>a-b).slice(0,8);
  if(!cfg.combat.beam.tierThresholds.length)cfg.combat.beam.tierThresholds=[.34,.67,.99];
  cfg.combat.building=cleanNums(cfg.combat.building,dc.building,0,1000000);
  cfg.combat.army=isPlainObject(cfg.combat.army)?cfg.combat.army:{};
  cfg.combat.army.spawnIntervalSec=cfgNum(cfg.combat.army.spawnIntervalSec,2.2,.1,3600);
  cfg.combat.army.jetInitialDelaySec=cfgNum(cfg.combat.army.jetInitialDelaySec,5,0,3600);
  cfg.combat.army.jetIntervalMinSec=cfgNum(cfg.combat.army.jetIntervalMinSec,8,.1,3600);
  cfg.combat.army.jetIntervalMaxSec=cfgNum(cfg.combat.army.jetIntervalMaxSec,13,
    cfg.combat.army.jetIntervalMinSec,3600);
  cfg.combat.army.extraJetPlayerThreshold=cfgInt(cfg.combat.army.extraJetPlayerThreshold,3,1,64);
  cfg.combat.army.extraJetChance=cfgNum(cfg.combat.army.extraJetChance,.5,0,1);
  for(const kind of['tank','heli','jet'])
    cfg.combat.army[kind]=cleanNums(cfg.combat.army[kind],dc.army[kind],0,100000);
  cfg.world=isPlainObject(cfg.world)?cfg.world:{};
  cfg.world.cityRecoveryMinutes=cfgNum(cfg.world.cityRecoveryMinutes,30,.01,100000);
  cfg.world.hpRegenPctPerMin=cfgNum(cfg.world.hpRegenPctPerMin,10,0,100);
  cfg.world.reviveHpPct=cfgNum(cfg.world.reviveHpPct,50,0,100);
  cfg.world.presenceExpirySec=cfgNum(cfg.world.presenceExpirySec,45,5,86400);
  cfg.world.hostLeaseSec=cfgNum(cfg.world.hostLeaseSec,20,3,86400);
  cfg.world.heartbeatSec=cfgNum(cfg.world.heartbeatSec,8,1,3600);
  cfg.world.hostHeartbeatSec=cfgNum(cfg.world.hostHeartbeatSec,7,1,3600);
  cfg.world.progressFlushSec=cfgNum(cfg.world.progressFlushSec,5,1,3600);
  cfg.world.leaderboardSize=cfgInt(cfg.world.leaderboardSize,50,1,500);
  cfg.world.configCacheSec=cfgNum(cfg.world.configCacheSec,5,0,3600);
  cfg.world.configCacheSec=cfgNum(cfg.world.configCacheSec,5,0,3600);
  /* v1.9.0 CPU roamers (config section; server document wins,
     built-in defaults fill gaps for offline peer mode).
     v1.15.1: every roamer behaviour tunable lives here / in
     the D1 document — count, caps, timers, travel shape,
     claim/report limits, name pool shape and the in-city AI
     (roamers.ai) — so tuning is a D1 SQL edit, no code. */
  cfg.roamers=isPlainObject(cfg.roamers)?cfg.roamers:{};
  const rm=cfg.roamers,rmDef=DEFAULT_WORLD_CONFIG.roamers;
  rm.enabled=cfgBool(rm.enabled,true);
  rm.count=cfgInt(rm.count,rmDef.count,0,32);
  rm.maxPerCity=cfgInt(rm.maxPerCity,rmDef.maxPerCity,0,16);
  rm.birthDpSpreadPct=cfgNum(rm.birthDpSpreadPct,rmDef.birthDpSpreadPct,0,95);
  /* v1.16.3 level-spread birth tiers: Min level is this
     percentile of kaiju active in the last birthTierActiveDays
     (default 3); Max is the highest level of ALL player kaiju;
     each slot then sits at Min + fraction x (Max-Min) levels
     (see app.js; the roamers worker does the same in D1). */
  rm.birthTierActiveDays=cfgNum(rm.birthTierActiveDays,
    rmDef.birthTierActiveDays,0,3650);
  rm.birthTierMinPercentile=cfgNum(rm.birthTierMinPercentile,
    rmDef.birthTierMinPercentile,0,100);
  rm.birthTierSpreadFractions=(Array.isArray(rm.birthTierSpreadFractions)
    ?rm.birthTierSpreadFractions:rmDef.birthTierSpreadFractions)
    .map(v=>cfgNum(v,0,0,1)).slice(0,32);
  if(!rm.birthTierSpreadFractions.length)
    rm.birthTierSpreadFractions=rmDef.birthTierSpreadFractions.slice();
  /* v1.16.3 slot mix 1 weak / 3 medium / 2 medium-high / 1 high:
     a server document still carrying the exact v1.16.2 default
     [0,0,.2,.2,.4,.4,.6] is that old default, not a tuning
     choice — migrate it; any other fractions are honoured. */
  const legacyFractions=[0,0,.2,.2,.4,.4,.6];
  if(rm.birthTierSpreadFractions.length===legacyFractions.length&&
     rm.birthTierSpreadFractions.every((v,i)=>
       Math.abs(v-legacyFractions[i])<1e-9))
    rm.birthTierSpreadFractions=rmDef.birthTierSpreadFractions.slice();
  rm.fallbackDp=cfgNum(rm.fallbackDp,rmDef.fallbackDp,0,1000000000);
  rm.stayMinMinutes=cfgNum(rm.stayMinMinutes,rmDef.stayMinMinutes,.05,1440);
  rm.stayMaxMinutes=cfgNum(rm.stayMaxMinutes,rmDef.stayMaxMinutes,rm.stayMinMinutes,1440);
  rm.respawnMinutes=cfgNum(rm.respawnMinutes,rmDef.respawnMinutes,0,10080);
  rm.travelMinutes=cfgNum(rm.travelMinutes,rmDef.travelMinutes,.05,1440);
  rm.emptyCityFloorPct=cfgNum(rm.emptyCityFloorPct,rmDef.emptyCityFloorPct,0,100);
  /* v1.15.0: per-visit randomized floor range (legacy single
     emptyCityFloorPct above is kept for old configs but the
     roll below uses min/max; max is clamped to at least min) */
  rm.emptyCityFloorMinPct=cfgNum(rm.emptyCityFloorMinPct,
    rmDef.emptyCityFloorMinPct,0,100);
  rm.emptyCityFloorMaxPct=cfgNum(rm.emptyCityFloorMaxPct,
    rmDef.emptyCityFloorMaxPct,rm.emptyCityFloorMinPct,100);
  rm.emptyCityDamagePctPerMin=cfgNum(rm.emptyCityDamagePctPerMin,rmDef.emptyCityDamagePctPerMin,0,100);
  rm.hpRegenPctPerMin=cfgNum(rm.hpRegenPctPerMin,rmDef.hpRegenPctPerMin,0,100);
  rm.aggroRange=cfgNum(rm.aggroRange,rmDef.aggroRange,0,100000);
  rm.birthHpPct=cfgNum(rm.birthHpPct,rmDef.birthHpPct,1,100);
  rm.claimFreshSec=cfgNum(rm.claimFreshSec,rmDef.claimFreshSec,1,3600);
  rm.emptyCityFloorStepPct=cfgNum(rm.emptyCityFloorStepPct,
    rmDef.emptyCityFloorStepPct,.01,100);
  /* hard safety ceiling stays in code: config may lower the
     per-report DP gain cap, never raise it past 50000 */
  rm.maxDpGainPerReport=cfgInt(rm.maxDpGainPerReport,
    rmDef.maxDpGainPerReport,0,50000);
  rm.maxNames=cfgInt(rm.maxNames,rmDef.maxNames,1,1000);
  rm.maxReportsPerRequest=cfgInt(rm.maxReportsPerRequest,
    rmDef.maxReportsPerRequest,1,32);
  rm.nameMaxLength=cfgInt(rm.nameMaxLength,rmDef.nameMaxLength,4,64);
  rm.nameVariantMaxSuffix=cfgInt(rm.nameVariantMaxSuffix,
    rmDef.nameVariantMaxSuffix,2,9999);
  rm.nearestCityChoices=cfgInt(rm.nearestCityChoices,
    rmDef.nearestCityChoices,1,128);
  rm.noDestinationRetryMinutes=cfgNum(rm.noDestinationRetryMinutes,
    rmDef.noDestinationRetryMinutes,.01,1440);
  rm.travelDistanceBaseDeg=cfgNum(rm.travelDistanceBaseDeg,
    rmDef.travelDistanceBaseDeg,1,360);
  rm.travelFactorMin=cfgNum(rm.travelFactorMin,rmDef.travelFactorMin,0,100);
  rm.travelFactorMax=cfgNum(rm.travelFactorMax,rmDef.travelFactorMax,
    rm.travelFactorMin,100);
  rm.ai=isPlainObject(rm.ai)?rm.ai:{};
  for(const k of Object.keys(rmDef.ai)){
    if(typeof rmDef.ai[k]==='number')
      rm.ai[k]=cfgNum(rm.ai[k],rmDef.ai[k],0,100000);
  }
  for(const section of['desiredRangeBySpecies','specialRangeBySpecies']){
    rm.ai[section]=isPlainObject(rm.ai[section])?rm.ai[section]:{};
    for(const k of Object.keys(rmDef.ai[section]))
      rm.ai[section][k]=cfgNum(rm.ai[section][k],
        rmDef.ai[section][k],0,100000);
  }
  rm.names=(Array.isArray(rm.names)?rm.names:[])
    .filter(n=>typeof n==='string'&&n.trim())
    .map(n=>n.trim().replace(/\s+/g,' ').slice(0,rm.nameMaxLength))
    .slice(0,rm.maxNames);
  if(!rm.names.length)rm.names=rmDef.names.slice(0,rm.maxNames);
  cfg.liveops=isPlainObject(cfg.liveops)?cfg.liveops:{};
  cfg.liveops.announcement=typeof cfg.liveops.announcement==='string'
    ?cfg.liveops.announcement.slice(0,240):'';
  cfg.liveops.maintenanceMode=cfgBool(cfg.liveops.maintenanceMode,false);
  cfg.liveops.maintenanceMessage=cfgStr(cfg.liveops.maintenanceMessage,
    DEFAULT_WORLD_CONFIG.liveops.maintenanceMessage,240);
  cfg.liveops.minimumGameVersion=/^\d+\.\d+\.\d+$/.test(cfg.liveops.minimumGameVersion||'')
    ?cfg.liveops.minimumGameVersion:'1.1.0';
  cfg.liveops.features=isPlainObject(cfg.liveops.features)?cfg.liveops.features:{};
  for(const k of['multiplayer','createKaiju','deleteKaiju'])
    cfg.liveops.features[k]=cfgBool(cfg.liveops.features[k],true);
  return cfg;
}
function genericSpeciesDef(s){
  const name=s.name||String(s.id||'kaiju').toUpperCase();
  return{name,emoji:s.icon||'🦖',
    desc:cfgStr(s.desc,'A newly discovered kaiju from the flexible world config!',180),
    stat:'HP '+Math.round(s.baseHp||11000).toLocaleString(),
    tag:cfgStr(s.tag,'New species — config-powered!',100),
    trait:cfgStr(s.trait,'✨ New · 🌍 Config species',100),
    moves:Array.isArray(s.moves)&&s.moves.length?s.moves:[
      ['👣','STOMP','Crushes buildings and landmarks. Only tickles kaiju!'],
      ['👊','HIT','Huge damage to kaiju and swats flyers from the sky.'],
      ['🔥','BEAM','Tap BEAM for a quick blast. HOLD to charge!'],
      [(s.special&&s.special.icon)||'📣',(s.special&&s.special.name)||'ROAR',
        'A mighty special shockwave.']],
    color:s.accentColor||'#ffd23f',hp:(s.baseHp||11000)/10,speed:s.speed||190,
    beamDmg:s.beamDamage||125,beamColor:s.beamColor||s.accentColor||'#ffd23f',
    beamCore:s.beamCoreColor||'#ffffff',beamScale:s.beamScale||1,
    stompR:s.stompRadius||155,stompDmg:s.stompDamage||220,scale:s.sizeScale||1.08,
    hitDmg:s.hitDamage||350,specialName:(s.special&&s.special.name)||'ROAR',
    specialIcon:(s.special&&s.special.icon)||'📣',
    specialCd:(s.special&&s.special.cooldownSec)||8,config:s,generic:true};
}
function speciesDef(id){
  if(KAIJU[id])return KAIJU[id];
  const s=WORLD_CONFIG&&WORLD_CONFIG.species.find(x=>x.id===id);
  if(s)return genericSpeciesDef(s);
  return genericSpeciesDef({id:id||'kaiju',name:String(id||'KAIJU').toUpperCase(),
    icon:'🦖',accentColor:'#ffd23f',baseHp:11000,speed:190,sizeScale:1.08,
    stompDamage:220,stompRadius:155,hitDamage:350,beamDamage:125,beamScale:1,
    special:{name:'ROAR',icon:'📣',cooldownSec:8,damage:55,radius:360}});
}
function genericCityLayout(c){
  const rng=mulberry32(citySeed(c.slug)^0x51ab3);
  const R=(a,b)=>a+rng()*(b-a);
  const accent=c.accentColor||'#ffd23f';
  const palettes=[
    ['#f4a261','#e9c46a','#a8dadc','#f1fa8c','#ffb4a2','#bdb2ff','#ffc8dd','#90e0a8'],
    ['#ffd6a5','#fdffb6','#caffbf','#9bf6ff','#a0c4ff','#ffc6ff','#ffadad','#bdb2ff'],
    ['#f9c74f','#f9844a','#90be6d','#43aa8b','#577590','#f3722c','#f8961e','#a8dadc'],
    ['#e3d5b8','#d9c7a7','#b5654d','#e8e0cc','#9c6644','#cbb59a','#e6ccb2','#b08968']];
  const palette=palettes[Math.floor(rng()*palettes.length)];
  const riverX=R(1750,3450);
  const landmarks=[
    {type:'genericTower',name:c.name+' Tower',x:R(2050,2850),y:R(1150,1650)},
    {type:'genericMonument',name:c.name+' Monument',x:R(3150,3950),y:R(950,1450)},
    {type:'genericWheel',name:c.name+' Wheel',x:R(1200,1800),y:R(2050,2550)},
    {type:'genericCastle',name:c.name+' Castle',x:R(3650,4450),y:R(2050,2600)},
    {type:'genericPyramid',name:c.name+' Pyramid',x:R(2250,3050),y:R(2450,2950)},
    {type:'genericStadium',name:c.name+' Stadium',x:R(4050,4750),y:R(650,1050)}];
  return{name:c.name,emoji:c.icon||'🏙️',
    desc:cfgStr(c.desc,'A config-created city, generated from its globe pin.',180),
    stat:cfgStr(c.stat,'🌍 CONFIG CITY',60),accent,
    tag:cfgStr(c.tag,'New city — added by config, no code change!',120),
    spots:landmarks.map(l=>l.name),skip:.08,
    sky:0x8fc1e9,fog:0xdfe9f2,sun:0xfff2d8,ground:'#93a3ad',block:'#b8c4c9',
    road:'#454a5e',water:'#2b7fbf',park:'#57a773',palette,
    land:[
      [[0,0],[5200,0],[5200,3500],[0,3500]],
      [[420,2860],[1050,2780],[1250,3080],[900,3380],[430,3340]]],
    parks:[
      [[520,520],[1280,470],[1340,1050],[580,1120]],
      [[3820,420],[4620,380],[4700,920],[3900,980]],
      [[760,2380],[1540,2320],[1600,2920],[820,2980]],
      [[3380,2520],[4260,2460],[4340,3060],[3460,3120]],
      [[2180,420],[2860,380],[2920,820],[2240,880]]],
    waterLines:[{pts:[[riverX,0],[riverX-260,760],[riverX+180,1500],
      [riverX-220,2280],[riverX+120,3500]],w:150}],
    grids:[
      {cx:1450,cy:1450,w:2500,h:2400,ang:R(-.12,.12),sp:94},
      {cx:3850,cy:1450,w:2400,h:2400,ang:R(-.1,.1),sp:96},
      {cx:2600,cy:2850,w:4300,h:1100,ang:R(-.06,.06),sp:98}],
    roads:[
      {pts:[[180,1750],[1500,1620],[2900,1780],[4300,1640],[5050,1760]],w:34,name:'MAIN ST'},
      {pts:[[2600,180],[2480,1050],[2660,1900],[2520,3300]],w:32,name:c.name+' AVE'},
      {pts:[[420,760],[1800,900],[3400,760],[4880,900]],w:28,name:'HARBOUR RD'},
      {pts:[[520,2860],[1900,2720],[3500,2880],[4920,2740]],w:28,name:'RIVERSIDE DR'}],
    rails:[{pts:[[260,1180],[1500,1080],[2850,1220],[4200,1080],[5000,1200]],
      color:'#e53935'}],
    ferryLines:[[[riverX-420,1500],[riverX,1760],[riverX+460,2020]]],
    bridges:[
      {a:[riverX-430,1640],b:[riverX+430,1740],towers:true},
      {a:[riverX-360,820],b:[riverX+360,900]}],
    zones:[
      {x:2600,y:1500,r:720,tall:1},{x:1500,y:1900,r:560,tall:.65},
      {x:3900,y:1800,r:600,tall:.72},{x:2600,y:2750,r:620,tall:.5}],
    labels:[
      {t:c.name,x:2600,y:620,c:'rgba(255,255,255,.72)',s:42},
      {t:'DOWNTOWN',x:2600,y:2050,c:'rgba(255,255,255,.65)',s:34},
      {t:'🌳 CENTRAL PARK',x:900,y:800,c:'#1e5631',s:28},
      {t:'RIVER',x:riverX,y:1180,c:'#eaf6ff',rot:-Math.PI/2,s:30},
      {t:'HARBOUR',x:4520,y:2250,c:'rgba(255,255,255,.6)',s:30}],
    landmarks,spawn:{x:2600,y:1900},generic:true};
}
function cityDef(key){
  if(CITIES[key])return CITIES[key];
  const c=WORLD_CONFIG&&WORLD_CONFIG.cities.find(x=>x.slug===key);
  if(c)return genericCityLayout(c);
  return genericCityLayout({slug:key||'city',name:String(key||'CITY').toUpperCase(),
    icon:'🏙️',accentColor:'#ffd23f'});
}
function rebuildProgression(){
  const p=WORLD_CONFIG.progression;
  LEVEL_CAP=p.levelCap;
  DP_TABLE=[0,0];
  for(let L=2;L<=LEVEL_CAP+1;L++)
    DP_TABLE[L]=Math.round(p.levelCurve.coefficient*
      Math.pow(L-1,p.levelCurve.exponent));
}
function applyWorldConfig(raw,meta){
  const doc=isPlainObject(raw)&&isPlainObject(raw.config)?raw.config:raw;
  /* UNION merge: built-in defaults + server document, matched by
     slug/id, server fields win per city. A server config that still
     lists only the original 6 cities therefore still shows all 14
     built-in cities on the globe (v1.5.0); the server only needs the
     SQL snippet in the package README to accept the new slugs for
     presence/host/DP in the permanent world. */
  const merged=isPlainObject(doc)?deepMergeConfig(DEFAULT_WORLD_CONFIG,doc)
    :cloneConfig(DEFAULT_WORLD_CONFIG);
  /* v1.5.0 Sydney swap: Melbourne was added by mistake in v1.3.0 and
     Sydney was always the intended city. A server document that still
     lists melbourne (v1.3.0 SQL already run, README SQL not run yet)
     must not resurrect it through the union merge — drop retired
     slugs here so the globe always shows the 20 intended cities.
     (To ever bring a retired city back, remove it from this set and
     give it a blueprint + config entry again.) */
  const RETIRED_CITY_SLUGS=new Set(['melbourne']);
  if(Array.isArray(merged.cities))
    merged.cities=merged.cities.filter(c=>c&&!RETIRED_CITY_SLUGS.has(c.slug));
  for(const slug of RETIRED_CITY_SLUGS)delete CITIES[slug];
  WORLD_CONFIG=sanitizeClientConfig(merged);
  if(meta)CONFIG_META=Object.assign({},CONFIG_META,meta);
  const cfg=WORLD_CONFIG;
  COLOURS=cfg.colours.map(c=>({id:c.id,name:c.name,hex:c.hex,
    enabled:c.enabled,sortOrder:c.sortOrder,config:c}));
  COLOUR_ORDER=cfg.colours.filter(c=>c.enabled).map(c=>c.id);
  CITY_LATLON={};CITY_ORDER=cfg.cities.map(c=>c.slug);
  CITY_KEYS=cfg.cities.filter(c=>c.enabled).map(c=>c.slug);
  for(const c of cfg.cities)CITY_LATLON[c.slug]={lat:c.lat,lon:c.lon};
  ALL_SPECIES_ORDER=cfg.species.map(s=>s.id);
  SPECIES_ORDER=cfg.species.filter(s=>s.enabled).map(s=>s.id);
  for(const s of cfg.species){
    const def=KAIJU[s.id]||genericSpeciesDef(s);
    def.name=s.name;def.emoji=s.icon;def.color=s.accentColor;
    def.beamColor=s.beamColor;def.beamCore=s.beamCoreColor;
    /* v1.18.0: Mothra's beam is yellowish-green (approved) —
       forced here so the permanent-world config cannot revert
       it; no worker/SQL change needed. Her eyes stay blue. */
    if(s.id==='mothra'){def.beamColor='#aee63f';def.beamCore='#f4ffd6';}
    def.hp=s.baseHp/10;def.speed=s.speed;def.scale=s.sizeScale;
    def.stompDmg=s.stompDamage;def.stompR=s.stompRadius;
    def.hitDmg=s.hitDamage;def.beamDmg=s.beamDamage;def.beamScale=s.beamScale;
    def.specialName=s.special.name;def.specialIcon=s.special.icon;
    def.specialCd=s.special.cooldownSec;def.config=s;
    def.stat='HP '+Math.round(s.baseHp).toLocaleString()+' · SPEED '+Math.round(s.speed);
    if(s.desc)def.desc=s.desc;
    if(s.tag)def.tag=s.tag;
    if(s.trait)def.trait=s.trait;
    if(Array.isArray(s.moves)&&s.moves.length)def.moves=s.moves;
    KAIJU[s.id]=def;
  }
  for(const c of cfg.cities){
    const def=CITIES[c.slug]||genericCityLayout(c);
    def.name=c.name;def.emoji=c.icon;def.accent=c.accentColor;
    def.config=c;def.buildingDensity=c.buildingDensity;
    def.heightCap=c.heightCap;def.landmarkHp=c.landmarkHp;
    def.landmarkDp=c.landmarkDp;def.armyStrengthMultiplier=c.armyStrengthMultiplier;
    if(c.desc)def.desc=c.desc;
    if(c.tag)def.tag=c.tag;
    if(c.stat)def.stat=c.stat;
    CITIES[c.slug]=def;
  }
  MAX_KAIJU=cfg.rules.maxKaijuPerPhone;
  MAX_CITY_PLAYERS=cfg.rules.maxPlayersPerCity;
  HIT_DMG=cfg.combat.hit?cfgNum(cfg.combat.hit.damage,350,0,100000):350;
  HIT_BUILD_DMG=cfg.combat.hit?cfgNum(cfg.combat.hit.buildingDamage,18,0,100000):18;
  HIT_CD=cfg.combat.hit?cfgNum(cfg.combat.hit.cooldownSec,.55,0,60):.55;
  HIT_DUR=cfg.combat.hit?cfgNum(cfg.combat.hit.durationSec,.48,.01,10):.48;
  STOMP_CD=cfg.combat.stomp?cfgNum(cfg.combat.stomp.cooldownSec,.85,0,60):.85;
  CHARGE_TIME=cfg.combat.beam?cfgNum(cfg.combat.beam.chargeTimeSec,1.25,.05,60):1.25;
  BEAM_MIN_COST=cfg.combat.beam?cfgNum(cfg.combat.beam.minEnergyCost,12,0,10000):12;
  RECOVERY_FULL_MS=cfg.world.cityRecoveryMinutes*60000;
  HP_REGEN_PER_MIN=cfg.world.hpRegenPctPerMin;
  HP_REVIVE_PCT=cfg.world.reviveHpPct;
  rebuildProgression();
  return WORLD_CONFIG;
}
const colourById=id=>COLOURS.find(c=>c.id===id)||
  {id:id||'grey',name:String(id||'Grey'),hex:'#8d949c',enabled:true};
function featureEnabled(name){
  return !WORLD_CONFIG||!WORLD_CONFIG.liveops.features||
    WORLD_CONFIG.liveops.features[name]!==false;
}
function compareVersions(a,b){
  const pa=String(a||'0.0.0').split('.').map(Number);
  const pb=String(b||'0.0.0').split('.').map(Number);
  for(let i=0;i<3;i++){if((pa[i]||0)!==(pb[i]||0))return(pa[i]||0)-(pb[i]||0);}
  return 0;
}
function gameVersionAllowed(){
  return !WORLD_CONFIG||compareVersions(KW_VERSION,
    WORLD_CONFIG.liveops.minimumGameVersion)>=0;
}
function liveopsBlockReason(action){
  if(!WORLD_CONFIG)return'';
  if(WORLD_CONFIG.liveops.maintenanceMode)
    return WORLD_CONFIG.liveops.maintenanceMessage;
  if(!gameVersionAllowed())
    return'⚠️ Please update Kaiju World to v'+
      WORLD_CONFIG.liveops.minimumGameVersion+' or newer.';
  if(action==='create'&&!featureEnabled('createKaiju'))
    return'🥚 Creating kaiju is switched off right now.';
  if(action==='delete'&&!featureEnabled('deleteKaiju'))
    return'🗑️ Deleting kaiju is switched off right now.';
  return'';
}

/* ---- DP / levels (all values from config.progression) ---- */
/* DP needed to go from level L to L+1 on the quadratic curve */
const dpStep=L=>dpForLevel(L+1)-dpForLevel(L);
function dpForLevel(L){return DP_TABLE[clamp(L,1,LEVEL_CAP+1)];}
function levelFromDP(dp){
  let lo=1,hi=LEVEL_CAP;
  while(lo<hi){const mid=(lo+hi+1)>>1;
    if(dp>=DP_TABLE[mid])lo=mid;else hi=mid-1;}
  return lo;
}
function levelProgress(dp){
  const L=levelFromDP(dp),base=dpForLevel(L);
  if(L>=LEVEL_CAP)return{level:L,into:dp-base,need:Math.max(1,dp-base),frac:1,nextAt:base,max:true};
  const next=dpForLevel(L+1);
  return{level:L,into:dp-base,need:next-base,frac:clamp((dp-base)/(next-base),0,1),nextAt:next,max:false};
}
const sizeScaleForLevel=L=>1+(WORLD_CONFIG.progression.sizeGrowthPctPerLevel/100)*
  (clamp(L,1,LEVEL_CAP)-1);
/* full visual scale for a kaiju: species proportion x 0.75 base
   (v1.18.3) x level growth on top */
const kaijuModelScale=(species,level)=>speciesDef(species).scale*
  KAIJU_BASE_SCALE*sizeScaleForLevel(level||1);
const hpMulForLevel=L=>Math.min(WORLD_CONFIG.progression.hpBonusCapMultiplier,
  1+(WORLD_CONFIG.progression.hpBonusPctPerLevel/100)*(clamp(L,1,LEVEL_CAP)-1));
const dmgMulForLevel=L=>Math.min(WORLD_CONFIG.progression.damageBonusCapMultiplier,
  1+(WORLD_CONFIG.progression.damageBonusPctPerLevel/100)*(clamp(L,1,LEVEL_CAP)-1));
const deathLoss=dp=>Math.floor(dp*WORLD_CONFIG.progression.deathDpLossPct/100);

/* ---- kaiju on this phone ---- */
const PROFILE_KEY='kaiju-world-profile-v1',CITIES_KEY='kaiju-world-cities-v1';
const KAIJU_LIST_KEY='kaiju-world-kaiju-v2',SELECTED_KEY='kaiju-world-selected-v2';
const DEVICE_KEY='kaiju-world-device-v2';
function validProfile(p){
  /* v1.5.3: any non-empty species/colour string is valid here —
     speciesDef()/colourById() already fall back gracefully. The
     old slug test was a silent filter that could hide a server
     kaiju from selection while it still occupied a slot. */
  return!!(p&&p.id&&p.name&&
    typeof p.species==='string'&&p.species&&
    typeof p.colour==='string'&&p.colour);
}
function loadKaijuList(){
  try{
    const list=JSON.parse(localStorage.getItem(KAIJU_LIST_KEY)||'[]');
    if(Array.isArray(list)){
      const seen=new Set();
      return list.filter(validProfile)
        .filter(p=>{if(seen.has(p.id))return false;seen.add(p.id);return true;})
        .map(p=>{p.dp=Math.max(0,Math.floor(p.dp||0));
          p.dpServer=p.dpServer==null?null:Math.max(0,Math.floor(p.dpServer));
          return p;});
    }
  }catch(e){}
  return[];
}
function saveKaijuList(list){
  try{localStorage.setItem(KAIJU_LIST_KEY,
    JSON.stringify(list.slice(0,Math.max(MAX_KAIJU,list.length))));}catch(e){}
}
function upsertLocalKaiju(p){
  /* v1.16.0 FAIL-CLOSED sandbox: an offline sandbox clone is
     never written to the phone kaiju list, so its DP/HP can
     never be saved or merged into the permanent kaiju later. */
  if(!p||p.sandbox)return;
  if(!validProfile(p))return;
  const list=loadKaijuList();
  const i=list.findIndex(k=>k.id===p.id);
  const copy={id:p.id,name:p.name,species:p.species,colour:p.colour,
    dp:Math.max(0,Math.floor(p.dp||0)),
    /* last DP the permanent world is known to hold (null = unknown);
       local dp may differ while a progress flush is still pending */
    dpServer:p.dpServer==null?null:Math.max(0,Math.floor(p.dpServer)),
    server:!!p.server,
    /* v1.5.2: a kaiju the permanent world has not confirmed yet
       (created offline, species not in server config, or missing
       from the server list) stays visible as phone-only/unsynced
       and is retried — it is never silently dropped. */
    pendingSync:!!p.pendingSync,
    syncError:typeof p.syncError==='string'?p.syncError.slice(0,240):'', 
    hpPct:p.hpPct==null?100:clamp(p.hpPct,0,100),
    hpUpdatedAt:p.hpUpdatedAt||Date.now(),
    createdAt:p.createdAt||Date.now(),worldPos:p.worldPos||{x:.74,y:.52},
    attrs:isPlainObject(p.attrs)?p.attrs:{}};
  if(i>=0)list[i]=copy;else list.push(copy);
  saveKaijuList(list);
}
function deleteLocalKaiju(id){
  saveKaijuList(loadKaijuList().filter(k=>k.id!==id));
  try{if(localStorage.getItem(SELECTED_KEY)===id)
    localStorage.removeItem(SELECTED_KEY);}catch(e){}
}
function loadProfile(){
  const list=loadKaijuList();
  let sel=null;
  try{sel=localStorage.getItem(SELECTED_KEY);}catch(e){}
  return list.find(k=>k.id===sel)||list[0]||null;
}
function saveProfile(p){
  if(!p||p.sandbox)return; /* sandbox progress is discarded */
  upsertLocalKaiju(p);
  try{localStorage.setItem(SELECTED_KEY,p.id);}catch(e){}
}
function newProfile(name,species,colour){
  return{id:'k'+Date.now().toString(36)+Math.random().toString(36).slice(2,10),
    name:String(name||'Kaiju').slice(0,WORLD_CONFIG.rules.nameMaxLength),
    species,colour,dp:0,server:false,pendingSync:true,syncError:'',hpPct:100,hpUpdatedAt:Date.now(),
    worldPos:{x:.74,y:.52},createdAt:Date.now(),attrs:{}};
}
function randomHex(bytes){
  const a=new Uint8Array(bytes);
  if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);
  else for(let i=0;i<bytes;i++)a[i]=Math.floor(Math.random()*256);
  return[...a].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function loadDevice(){
  try{
    const d=JSON.parse(localStorage.getItem(DEVICE_KEY)||'null');
    if(d&&d.id&&d.secret&&d.secret.length>=32)return d;
  }catch(e){}
  const d={id:'dev-'+randomHex(10),secret:randomHex(32)};
  try{localStorage.setItem(DEVICE_KEY,JSON.stringify(d));}catch(e){}
  return d;
}


/* ---- v1.11.0 city cooldown (anti city-hopping) ----
   Leaving a city, dying, or being ejected starts a cooldown
   (rules.cityCooldownSeconds, default 30 since v1.11.1 — the same
   for leave, death and ejection): no city can be entered until it
   ends, the player waits on the globe. Stored as an absolute
   timestamp so reload / app-switch / phone restart keep the same
   deadline (time away still counts down). Kept BOTH per phone
   (switching or creating another kaiju cannot bypass it) and per
   kaiju, and mirrored into the kaiju's server attrs via presence
   so the permanent world remembers it too. 0 disables.
   v1.11.1: records carry startedAt/durationSecs. A record without
   startedAt was written by v1.11.0, whose default was 60s, so a
   still-running legacy deadline is capped to the current length
   measured from its start (until - 60s): mid-cooldown players wait
   30s in total, not 60. The cap is persisted once, on first load. */
const CITY_COOLDOWN_KEY='kaiju-world-city-cooldown-v1';
const CITY_SESSION_KEY='kaiju-world-in-city-v1';
const LEGACY_CITY_COOLDOWN_SECONDS=60; /* v1.11.0 default */
function cityCooldownSeconds(){
  const n=Number(WORLD_CONFIG&&WORLD_CONFIG.rules&&
    WORLD_CONFIG.rules.cityCooldownSeconds);
  return Number.isFinite(n)?clamp(n,0,3600):30;
}
function saveCityCooldown(st){
  try{localStorage.setItem(CITY_COOLDOWN_KEY,JSON.stringify(st));}catch(e){}
}
function loadCityCooldown(){
  let st=null;
  try{
    const d=JSON.parse(localStorage.getItem(CITY_COOLDOWN_KEY)||'null');
    if(d&&typeof d==='object')st={phoneUntil:+d.phoneUntil||0,
      byKaiju:(d.byKaiju&&typeof d.byKaiju==='object')?d.byKaiju:{},
      reason:typeof d.reason==='string'?d.reason:'left',
      city:typeof d.city==='string'?d.city:null,
      startedAt:+d.startedAt||0,durationSecs:+d.durationSecs||0};
  }catch(e){}
  if(!st)return{phoneUntil:0,byKaiju:{},reason:'left',city:null,
    startedAt:0,durationSecs:0};
  const secs=cityCooldownSeconds(),now=Date.now();
  const latest=Math.max(st.phoneUntil||0,
    ...Object.values(st.byKaiju).map(v=>+v||0));
  if(!st.startedAt&&latest>now&&secs<LEGACY_CITY_COOLDOWN_SECONDS){
    /* legacy v1.11.0 deadline: shorten it by the difference so it
       ends secs after it started; already-served waits expire */
    const shift=(LEGACY_CITY_COOLDOWN_SECONDS-secs)*1000;
    if(st.phoneUntil)st.phoneUntil-=shift;
    for(const id of Object.keys(st.byKaiju))
      if(+st.byKaiju[id])st.byKaiju[id]=+st.byKaiju[id]-shift;
    st.startedAt=latest-LEGACY_CITY_COOLDOWN_SECONDS*1000;
    st.durationSecs=secs;
    saveCityCooldown(st);
  }
  return st;
}
function cityCooldownUntilFor(kaijuId){
  const st=loadCityCooldown();
  return Math.max(st.phoneUntil||0,
    kaijuId?(+st.byKaiju[kaijuId]||0):0);
}
function cityCooldownMsFor(kaijuId){
  return Math.max(0,cityCooldownUntilFor(kaijuId)-Date.now());
}
function cityCooldownReason(){return loadCityCooldown().reason||'left';}
function cityCooldownStartedAt(){return loadCityCooldown().startedAt||0;}
/* start (or extend, never shorten) the cooldown; untilOverride is
   used when recovering an interrupted city session so the wait is
   measured from when the player actually left, not from reopen */
function startCityCooldown(kaijuId,reason,city,untilOverride,startedAt){
  const secs=cityCooldownSeconds();
  clearInCityMarker();
  if(secs<=0)return 0;
  const now=Date.now();
  const until=untilOverride||(now+secs*1000);
  if(until<=now)return 0;
  const st=loadCityCooldown();
  const prevUntil=Math.max(st.phoneUntil||0,
    kaijuId?(+st.byKaiju[kaijuId]||0):0);
  st.phoneUntil=Math.max(st.phoneUntil||0,until);
  if(kaijuId)st.byKaiju[kaijuId]=Math.max(+st.byKaiju[kaijuId]||0,until);
  /* the start of whichever deadline now governs the wait */
  if(until>=prevUntil){
    st.startedAt=startedAt||(untilOverride?until-secs*1000:now);
    st.durationSecs=secs;
  }
  /* prune long-expired per-kaiju entries so the record stays tiny */
  for(const id of Object.keys(st.byKaiju))
    if(st.byKaiju[id]<now-3600000)delete st.byKaiju[id];
  st.reason=reason||'left';st.city=city||null;
  saveCityCooldown(st);
  return cityCooldownUntilFor(kaijuId);
}
/* adopt a deadline the permanent world remembers (attrs) if it is
   later than ours — e.g. local storage was cleared mid-cooldown.
   v1.11.1 cap: with a known start, the deadline ends at most
   cityCooldownSeconds after it. Without one (v1.11.0 attrs), a
   remaining wait longer than the current length can only be a
   legacy 60s deadline, so it is capped to the current length from
   its start (until - 60s); a shorter remaining wait is left alone
   because it may be a fresh deadline from a current client. */
function adoptCityCooldown(kaijuId,until,reason,startedAt){
  until=+until||0;startedAt=+startedAt||0;
  if(!kaijuId||until<=Date.now())return 0;
  const secs=cityCooldownSeconds();
  if(secs>0&&startedAt)until=Math.min(until,startedAt+secs*1000);
  else if(secs>0&&secs<LEGACY_CITY_COOLDOWN_SECONDS&&
          until-Date.now()>secs*1000){
    startedAt=until-LEGACY_CITY_COOLDOWN_SECONDS*1000;
    until=startedAt+secs*1000;
  }
  if(until<=Date.now())return cityCooldownUntilFor(kaijuId);
  if(until<=cityCooldownUntilFor(kaijuId))return cityCooldownUntilFor(kaijuId);
  return startCityCooldown(kaijuId,reason||'left',null,until,
    startedAt||undefined);
}
/* in-city heartbeat marker: if the app is killed / reloaded inside
   a city, the next globe visit converts the marker into a cooldown
   ending cooldownSeconds after the last heartbeat, so closing the
   app is not a hop shortcut (but being away longer than the
   cooldown means the wait already happened) */
function markInCity(kaijuId,city){
  try{localStorage.setItem(CITY_SESSION_KEY,JSON.stringify(
    {kaijuId:kaijuId||null,city:city||null,at:Date.now()}));}catch(e){}
}
function clearInCityMarker(){
  try{localStorage.removeItem(CITY_SESSION_KEY);}catch(e){}
}
function recoverInterruptedCity(){
  let m=null;
  try{m=JSON.parse(localStorage.getItem(CITY_SESSION_KEY)||'null');}catch(e){}
  clearInCityMarker();
  if(!m||!m.at)return 0;
  const until=m.at+cityCooldownSeconds()*1000;
  if(until<=Date.now())return 0;
  return startCityCooldown(m.kaijuId,'left',m.city,until,m.at);
}

/* ---- city recovery state ---- */
function recoveryNow(st,now){
  if(!st)return 100;
  now=now||Date.now();
  if(st.emptySince==null||st.occupantCount>0)
    return clamp(st.recoveryBase==null?100:st.recoveryBase,0,100);
  const gained=(now-st.emptySince)/RECOVERY_FULL_MS*100;
  return clamp((st.recoveryBase||0)+gained,0,100);
}
function loadCityCache(){
  try{return JSON.parse(localStorage.getItem(CITIES_KEY)||'{}')||{};}catch(e){return{};}
}
function saveCityCache(cities){
  /* v1.16.0: sandbox city damage is never cached/merged */
  try{if(typeof KW!=='undefined'&&KW.profile&&KW.profile.sandbox)return;}catch(e){}
  try{localStorage.setItem(CITIES_KEY,JSON.stringify(cities));}catch(e){}
}
function mergeCityState(cities,key,st){
  if(!st||!isConfigSlug(key))return false;
  const cur=cities[key];
  if(!cur||(st.updatedAt||0)>=(cur.updatedAt||0)){cities[key]=st;return true;}
  return false;
}
function citySeed(key){
  let h=2166136261;const s='kaiju-world-v1-'+key;
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}
  return h>>>0;
}

/* ---- persistent HP ---- */
function hpPctNow(p,now){
  if(!p)return 100;
  const base=p.hpPct==null?100:clamp(p.hpPct,0,100);
  if(base>=100)return 100;
  const since=p.hpUpdatedAt||0;
  if(!since)return base;
  const gained=((now||Date.now())-since)/60000*HP_REGEN_PER_MIN;
  return clamp(base+Math.max(0,gained),0,100);
}
function setHpPct(p,pct,now){
  if(!p)return;
  p.hpPct=clamp(pct,0,100);
  p.hpUpdatedAt=now||Date.now();
  saveProfile(p);
}
function hpHintText(pct){
  const shown=Math.floor(pct);
  if(pct>=100)return'❤️ 100% HP';
  if(HP_REGEN_PER_MIN<=0)return'❤️ '+shown+'% HP';
  const mins=Math.ceil((100-pct)/HP_REGEN_PER_MIN);
  return'❤️ '+shown+'% HP · +'+HP_REGEN_PER_MIN+'%/min · full in ~'+mins+' min';
}
applyWorldConfig(null,{version:0,source:'default',error:null,updatedAt:0});
