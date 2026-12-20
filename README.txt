KAIJU WORLD v1.5.1 — PAINTED TITLE POSTER 🎨🦖
================================================
Upload ALL 29 files in this zip flat (same folder) to GitHub Pages /
your web server over HTTPS, overwriting the old release. Open
index.html. Same filenames as before plus ONE new file,
title-poster.jpg — nothing to delete, nothing to hand-edit (the live
Worker URL is already in world-config.js).

NO WORKER RE-PASTE and NO SQL for this release — it is a title-screen
change only. (If you never ran the v1.5.0 one-paste SQL, it is still
in the v1.5.0 notes below; run it once so the permanent world
registers the 20 cities + Mothra + King Kong.)

WHAT'S NEW
----------
- 🎨 NEW TITLE POSTER: the polygon-drawn title scene is gone. The
  game opens on a painted poster — cracked lava-stone KAIJU WORLD
  logo, the big blue-spiked dinosaur kaiju roaring on top of a
  miniature globe with the Eiffel Tower, Statue of Liberty, Pyramids,
  Colosseum, Tokyo Tower, Great Wall, Sydney Opera House and more.
- Minor animation only: slow zoom/pan, twinkling stars, a soft glow
  pulse over the logo, and the pulsing 👆 TAP TO CONTINUE pill.
  Version label (v1.5.1) sits in the bottom corner.
- Tap anywhere: roar + theme unlock and you land on kaiju selection,
  exactly as before. The poster never replays when you return from a
  city or switch kaiju.
- title-poster.jpg is 1152x2048, ~559KB, precached by sw.js so the
  title works offline in the installed app. On tall phones the whole
  poster is shown over a blurred copy of itself, so the logo's first
  and last letters are never cropped.
- Everything else is v1.5.0 unchanged: 20 cities, 6 kaiju (Mothra +
  King Kong), destroyed-city countdown, rebuilding gate, permanent
  world. minimumGameVersion stays 1.5.0 — v1.5.0 players can still
  meet v1.5.1 players, no forced update.

UPDATE CHECK
------------
1. Upload/overwrite the 29 files on GitHub (remember the new
   title-poster.jpg!).
2. Open the game: painted poster, TAP TO CONTINUE, v1.5.1 in the
   corner. Tap -> roar -> kaiju selection shows v1.5.1.
3. Installed app: sw.js auto-update (network-first) picks up v1.5.1
   on next launch; if it still shows the old polygon title, close
   and reopen once.

================================================================
PREVIOUS RELEASE NOTES (v1.5.0) — kept for the one-paste SQL
================================================================

KAIJU WORLD v1.5.0 — SYDNEY + 20 CITIES + MOTHRA + KING KONG
==============================================================
Upload ALL 28 files in this zip flat (same folder) to GitHub Pages /
your web server over HTTPS, overwriting the old release. Open
index.html. Same filenames as before — nothing to delete, nothing to
hand-edit (the live Worker URL is already in world-config.js).

NO WORKER RE-PASTE. One small D1 SQL paste (below) registers the
cities and species in the permanent world. Until you run it, the new
cities/kaiju still show and are playable peer-to-peer / offline (the
game merges its built-in lists with the server config), but the
permanent world will not remember their damage, occupants or DP
reports — the Worker only accepts city slugs / species that exist in
its config document.

SORRY MELBOURNE! 🦘
-------------------
Melbourne was a mix-up — Sydney was meant. Melbourne is REMOVED and
Sydney (🐚, -33.87, 151.21) is in: Sydney Harbour with branching
bays, Opera House sails, Harbour Bridge arch, Sydney Tower Eye,
Crown Sydney, Luna Park, Bondi Pavilion, Circular Quay, The Rocks,
Barangaroo, Darling Harbour, Royal Botanic Gardens, ferry lines,
harbour islands, North Shore vs CBD. If you already ran the v1.3.0
SQL, the SQL below removes Melbourne from the server config too;
the game also filters it out locally either way.

WHAT'S NEW
----------
- 🌍 20 CITIES total. New in this release (7): Sydney 🐚,
  Honolulu 🌺 (Waikiki curve, Diamond Head, Pearl Harbor, Aloha
  Tower, Iolani Palace, USS Arizona Memorial, Duke statue, Hanauma
  Bay), Dubai 🏙️ (Burj Khalifa — tallest landmark in the game,
  Palm Jumeirah, Burj Al Arab, Dubai Frame, Cayan Tower, Museum of
  the Future, Dubai Creek, desert edge), Buenos Aires 💃 (Obelisco,
  Casa Rosada, Caminito/La Boca, Puente de la Mujer, Floralis,
  Kavanagh, Puerto Madero, wide Rio de la Plata), Cape Town ⛰️
  (Table Mountain + tablecloth cloud, Lion's Head, V&A Waterfront,
  stadium, Robben Island, Castle of Good Hope), Mexico City 🌮
  (Angel de la Independencia, Zocalo Cathedral, Bellas Artes,
  Chapultepec Castle, Torre Latinoamericana, Xochimilco, mountain
  ring) and Singapore 🦁 (Marina Bay Sands, Supertrees, Merlion,
  Singapore Flyer, Jewel Changi, Esplanade, island coastline).
  Every continent covered. The 13 older cities that stay are
  unchanged, building for building (seeded generation verified).
- 🦋 MOTHRA (6 species total): HP 9000, fastest kaiju, HOVERS above
  the streets — tank shells mostly pass under her (45% damage) but
  jets/helis hit normally. HIT = wing slap (350, extra vs flyers),
  STOMP = wing-gust dive (crushes buildings like a normal stomp,
  blows flyers, little kaiju damage), charged SCALE = arcing poison
  scale cloud that bursts into a patch: damage over time to
  buildings/army/kaiju and SLOWS rival kaiju inside. ROAR = CHIRP
  (silk song: stuns army, slows + stings kaiju). Weak to HIT (+20%
  damage taken). Signature eye-spot wings stay orange/black/white in
  all 16 colours.
- 🦍 KING KONG: HP 12500, slow strong grappler. HIT = double fist
  slam (430 — biggest HIT in the game, swats flyers, cracks
  buildings), STOMP = heavy stomp, charged CHUNK = rips up a
  building chunk and hurls it in a big arc with splash + knockback
  (no energy beam!), ROAR = CHEST BEAT (+25% attack for 6 seconds,
  shakes the street, stuns nearby army). Tan chest/face stay in all
  16 colours.
- Both get: selection cards with full move lists, mini globe/
  occupant icons, name labels + coloured rings, multiplayer sync
  (cloud patches and buffs/slows included, host migration keeps
  them), synthesized roars (Mothra chirp trill, Kong grunt + chest
  thumps) and quiet per-kaiju BGM themes. DP/levels/growth/HP
  regen/death rules apply as usual. Normal buildings still take
  2 stomps for everyone.
- 🏚️ DESTROYED-CITY COUNTDOWN (from v1.3.0, kept): at 100%
  destroyed a 5:00 countdown starts; at zero everyone is ejected to
  the globe, DP/HP kept. 🔒 REBUILDING GATE: below 25% rebuilt a
  city cannot be entered. Both are config values
  (rules.destroyedCityTimerMinutes / rules.minEnterRecoveryPct,
  0 = off).
- Old versions: the 7 new cities and Mothra/Kong need v1.5.0 (old
  games cannot draw them), so the SQL raises minimumGameVersion to
  1.5.0 and everyone updates together. Ask friends to reopen the
  game before playing.

ONE-TIME D1 SQL (permanent world)
---------------------------------
Cloudflare dashboard -> D1 -> kaiju-world-db -> Console.
Paste this whole block and run it ONCE. It works whether or not you
ran the v1.3.0 SQL, and it is safe to run twice. Existing kaiju, DP,
city damage, leaderboard and custom config fields are untouched.

-- Kaiju World v1.5.0: register 20 cities + Mothra + King Kong.
-- Paste into the D1 console (kaiju-world-db) and run ONCE.
-- No Worker re-paste. Safe in every case: whether or not you ran the
-- v1.3.0 SQL, and safe to run twice (nothing duplicates).
-- Removes Melbourne (that was a mix-up — Sydney instead!), adds any
-- missing cities/species, preserves existing entries and custom
-- fields, raises minimumGameVersion to 1.5.0 and writes the
-- destroyed-city countdown + rebuilding-gate rules.
UPDATE config
SET document = json_set(document,
  '$.cities', (SELECT json_group_array(json(value)) FROM (SELECT key AS seq, value FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')<>'melbourne'
      UNION ALL SELECT 1000 AS seq, json('{"accentColor":"#ff7043","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🌉","landmarkDp":300,"landmarkHp":3100,"lat":37.77,"lon":-122.42,"name":"SAN FRANCISCO","slug":"sf","sortOrder":10}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='sf')
      UNION ALL SELECT 1001 AS seq, json('{"accentColor":"#4dd8ff","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🗽","landmarkDp":300,"landmarkHp":3100,"lat":40.71,"lon":-74.01,"name":"NEW YORK","slug":"nyc","sortOrder":20}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='nyc')
      UNION ALL SELECT 1002 AS seq, json('{"accentColor":"#ef5350","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🎡","landmarkDp":300,"landmarkHp":3100,"lat":51.51,"lon":-0.13,"name":"LONDON","slug":"london","sortOrder":30}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='london')
      UNION ALL SELECT 1003 AS seq, json('{"accentColor":"#f4a7c3","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🥐","landmarkDp":300,"landmarkHp":3100,"lat":48.85,"lon":2.35,"name":"PARIS","slug":"paris","sortOrder":40}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='paris')
      UNION ALL SELECT 1004 AS seq, json('{"accentColor":"#ffd54f","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🌃","landmarkDp":300,"landmarkHp":3100,"lat":22.32,"lon":114.17,"name":"HONG KONG","slug":"hk","sortOrder":50}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='hk')
      UNION ALL SELECT 1005 AS seq, json('{"accentColor":"#ff8fab","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🗼","landmarkDp":300,"landmarkHp":3100,"lat":35.68,"lon":139.69,"name":"TOKYO","slug":"tokyo","sortOrder":60}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='tokyo')
      UNION ALL SELECT 1006 AS seq, json('{"accentColor":"#00bfa5","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🏖️","landmarkDp":300,"landmarkHp":3100,"lat":-22.91,"lon":-43.17,"name":"RIO DE JANEIRO","slug":"rio","sortOrder":25}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='rio')
      UNION ALL SELECT 1007 AS seq, json('{"accentColor":"#c96f2e","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🏛️","landmarkDp":300,"landmarkHp":3100,"lat":41.9,"lon":12.5,"name":"ROME","slug":"rome","sortOrder":45}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='rome')
      UNION ALL SELECT 1008 AS seq, json('{"accentColor":"#e8a33d","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🔺","landmarkDp":300,"landmarkHp":3100,"lat":30.04,"lon":31.24,"name":"CAIRO","slug":"cairo","sortOrder":47}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='cairo')
      UNION ALL SELECT 1009 AS seq, json('{"accentColor":"#d32f2f","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🪆","landmarkDp":300,"landmarkHp":3100,"lat":55.76,"lon":37.62,"name":"MOSCOW","slug":"moscow","sortOrder":48}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='moscow')
      UNION ALL SELECT 1010 AS seq, json('{"accentColor":"#ef6c00","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🪷","landmarkDp":300,"landmarkHp":3100,"lat":28.61,"lon":77.21,"name":"DELHI","slug":"delhi","sortOrder":49}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='delhi')
      UNION ALL SELECT 1011 AS seq, json('{"accentColor":"#c62828","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🐉","landmarkDp":300,"landmarkHp":3100,"lat":39.9,"lon":116.4,"name":"BEIJING","slug":"beijing","sortOrder":52}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='beijing')
      UNION ALL SELECT 1012 AS seq, json('{"accentColor":"#5e35b1","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🏯","landmarkDp":300,"landmarkHp":3100,"lat":37.57,"lon":126.98,"name":"SEOUL","slug":"seoul","sortOrder":54}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='seoul')
      UNION ALL SELECT 1013 AS seq, json('{"accentColor":"#039be5","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🐚","landmarkDp":300,"landmarkHp":3100,"lat":-33.87,"lon":151.21,"name":"SYDNEY","slug":"sydney","sortOrder":65}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='sydney')
      UNION ALL SELECT 1014 AS seq, json('{"accentColor":"#ec407a","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🌺","landmarkDp":300,"landmarkHp":3100,"lat":21.31,"lon":-157.86,"name":"HONOLULU","slug":"honolulu","sortOrder":15}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='honolulu')
      UNION ALL SELECT 1015 AS seq, json('{"accentColor":"#d4a017","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🏙️","landmarkDp":300,"landmarkHp":3100,"lat":25.2,"lon":55.27,"name":"DUBAI","slug":"dubai","sortOrder":46}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='dubai')
      UNION ALL SELECT 1016 AS seq, json('{"accentColor":"#4fc3f7","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"💃","landmarkDp":300,"landmarkHp":3100,"lat":-34.6,"lon":-58.38,"name":"BUENOS AIRES","slug":"buenosaires","sortOrder":27}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='buenosaires')
      UNION ALL SELECT 1017 AS seq, json('{"accentColor":"#fb8c00","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"⛰️","landmarkDp":300,"landmarkHp":3100,"lat":-33.92,"lon":18.42,"name":"CAPE TOWN","slug":"capetown","sortOrder":46.5}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='capetown')
      UNION ALL SELECT 1018 AS seq, json('{"accentColor":"#43a047","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🌮","landmarkDp":300,"landmarkHp":3100,"lat":19.43,"lon":-99.13,"name":"MEXICO CITY","slug":"mexicocity","sortOrder":17}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='mexicocity')
      UNION ALL SELECT 1019 AS seq, json('{"accentColor":"#ef5350","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🦁","landmarkDp":300,"landmarkHp":3100,"lat":1.35,"lon":103.82,"name":"SINGAPORE","slug":"singapore","sortOrder":56}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='singapore')
      ORDER BY seq)),
  '$.species', (SELECT json_group_array(json(value)) FROM (SELECT key AS seq, value FROM json_each(json_extract(document,'$.species'))
      UNION ALL SELECT 1000 AS seq, json('{"accentColor":"#4dd8ff","baseHp":13000,"beamColor":"#4dd8ff","beamCoreColor":"#e8fbff","beamDamage":150,"beamScale":1.65,"cooldowns":{"hitSec":0.55,"specialSec":6,"stompSec":0.85},"enabled":true,"hitDamage":350,"icon":"🦖","id":"godzilla","name":"GODZILLA","sizeScale":1.12,"sortOrder":10,"special":{"armyDamage":26,"armyRadius":360,"buildingDamage":20,"buildingRadius":260,"cooldownSec":6,"damage":55,"icon":"📣","kaijuRadius":395,"knockback":380,"name":"ROAR","radius":395,"stunSec":0.9},"speed":185,"stompDamage":245,"stompRadius":165}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='godzilla')
      UNION ALL SELECT 1001 AS seq, json('{"accentColor":"#ffd23f","baseHp":9500,"beamColor":"#ffe14d","beamCoreColor":"#fffbe0","beamDamage":105,"beamScale":1,"cooldowns":{"hitSec":0.55,"specialSec":7,"stompSec":0.85},"enabled":true,"hitDamage":350,"icon":"🐲","id":"ghidorah","name":"GHIDORAH","sizeScale":1.05,"sortOrder":20,"special":{"armyDamage":92,"armyStunSec":2.4,"buildingDamage":75,"cooldownSec":7,"damage":120,"durationSec":1.38,"icon":"🌀","name":"ANTI-GRAV","radius":500},"speed":235,"stompDamage":203,"stompRadius":140}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='ghidorah')
      UNION ALL SELECT 1002 AS seq, json('{"accentColor":"#b0bec5","baseHp":11500,"beamColor":"#cfe8ff","beamCoreColor":"#ffffff","beamDamage":125,"beamScale":1,"cooldowns":{"hitSec":0.55,"specialSec":5,"stompSec":0.85},"enabled":true,"hitDamage":350,"icon":"🤖","id":"mecha","name":"MECHA GODZILLA","sizeScale":1.08,"sortOrder":30,"special":{"buildingDamage":58,"cooldownSec":5,"damage":30,"icon":"🚀","missileCount":8,"missileDamage":78,"missileSpeed":700,"name":"MISSILES","radius":142},"speed":205,"stompDamage":224,"stompRadius":150}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='mecha')
      UNION ALL SELECT 1003 AS seq, json('{"accentColor":"#66bb3a","baseHp":12000,"beamColor":"#ff7043","beamCoreColor":"#ffe082","beamDamage":120,"beamScale":1.15,"cooldowns":{"hitSec":0.55,"specialSec":11,"stompSec":0.85},"enabled":true,"hitDamage":350,"icon":"🐢","id":"gamera","name":"GAMERA","sizeScale":1.1,"sortOrder":40,"special":{"armyDamage":74,"buildingDamage":44,"cooldownSec":11,"damage":66,"dizzyStunSec":0.95,"durationSec":3,"icon":"🌀","name":"JET SPIN","radius":150,"shellGuardPct":15,"speed":465},"speed":162,"stompDamage":259,"stompRadius":182}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='gamera')
      UNION ALL SELECT 1004 AS seq, json('{"accentColor":"#ce93d8","baseHp":9000,"beamColor":"#ce93d8","beamCoreColor":"#f3e5f5","beamDamage":95,"beamScale":1.1,"cooldowns":{"hitSec":0.5,"specialSec":7,"stompSec":0.85},"enabled":true,"hitDamage":350,"icon":"🦋","id":"mothra","name":"MOTHRA","sizeScale":1.02,"sortOrder":50,"special":{"armyDamage":30,"armyRadius":420,"armyStunSec":2.2,"buildingDamage":14,"cooldownSec":7,"damage":42,"hitWeaknessPct":20,"hoverHeight":64,"icon":"📣","kaijuRadius":430,"name":"CHIRP","radius":430,"slowPct":38,"slowSec":3.2,"tankDamageMul":0.45},"speed":252,"stompDamage":232,"stompRadius":170}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='mothra')
      UNION ALL SELECT 1005 AS seq, json('{"accentColor":"#ffb74d","baseHp":12500,"beamColor":"#ffb74d","beamCoreColor":"#fff3e0","beamDamage":140,"beamScale":1.2,"cooldowns":{"hitSec":0.65,"specialSec":9,"stompSec":0.85},"enabled":true,"hitDamage":430,"icon":"🦍","id":"kong","name":"KING KONG","sizeScale":1.14,"sortOrder":60,"special":{"armyDamage":34,"armyRadius":330,"armyStunSec":1.6,"atkBuffMul":1.25,"atkBuffSec":6,"buildingDamage":18,"cooldownSec":9,"damage":40,"icon":"🦍","kaijuRadius":340,"name":"CHEST BEAT","radius":340},"speed":168,"stompDamage":266,"stompRadius":172}') AS value WHERE NOT EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='kong')
      ORDER BY seq)),
  '$.liveops.minimumGameVersion', '1.5.0',
  '$.rules.destroyedCityTimerMinutes', 5,
  '$.rules.minEnterRecoveryPct', 25),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
-- Check afterwards (min_version 1.5.0, 20 cities, 6 species):
-- SELECT json_extract(document,'$.liveops.minimumGameVersion') AS min_version,
--   (SELECT count(*) FROM json_each(json_extract(document,'$.cities'))) AS city_count,
--   (SELECT group_concat(json_extract(value,'$.slug'),', ')
--    FROM json_each(json_extract(document,'$.cities'))) AS cities,
--   (SELECT count(*) FROM json_each(json_extract(document,'$.species'))) AS species_count,
--   (SELECT group_concat(json_extract(value,'$.id'),', ')
--    FROM json_each(json_extract(document,'$.species'))) AS species
-- FROM config WHERE key='world';

HOW IT WORKS
------------
- Game files: https://ahneth.github.io/KaijuWorld
- Worker (world memory + config + phone book):
  https://kaiju-world-api.kneth-vpn.workers.dev
- Fighting/movement/beams travel directly between phones
  (PeerJS). Anyone with the link can join; no account/password.
- Kaiju are tied to the phone (selection screen at startup,
  back-to-selection from the globe, create/delete, max 6).
- No tokens or passwords live in the game files — never add any.

YOUR STEPS
----------
1. D1 console: run the SQL above once.
2. Upload/overwrite the 28 files on GitHub.
3. Open the game, confirm v1.5.0 + Permanent world, spin the globe
   to Sydney, create a Mothra or Kong and go smash something.

AUTO-UPDATE
-----------
sw.js is network-first with offline fallback. After uploading,
installed copies pick up v1.5.0 on next launch (title/selection
show v1.5.0).
