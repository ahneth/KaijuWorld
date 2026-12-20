KAIJU WORLD v1.3.0 — 8 NEW CITIES + DESTROYED-CITY COUNTDOWN
==============================================================
Upload ALL 28 files in this zip flat (same folder) to GitHub Pages /
your web server over HTTPS, overwriting the old release. Open
index.html. Same filenames as v1.2.1 — nothing to delete, nothing
to hand-edit (the live Worker URL is already in world-config.js).

NO WORKER RE-PASTE. One small D1 SQL paste (below) registers the
new cities in the permanent world. Until you run it, the 8 new
cities still show on the globe and are playable peer-to-peer /
offline (the game merges its built-in city list with the server
config), but the permanent world will not remember their damage,
occupants or DP reports — the Worker only accepts city slugs that
exist in its config document.

WHAT'S NEW
----------
- 8 new hand-authored cities (14 total), each with real geography,
  districts, roads/rails/bridges and 6 landmarks:
  * Melbourne 🚋 — Eureka Tower, Flinders Street Station, MCG,
    Arts Centre spire, Melbourne Star, Shrine of Remembrance,
    Yarra River + Port Phillip Bay
  * Cairo 🔺 — Giza Pyramids, Great Sphinx, Cairo Tower, Citadel,
    Al-Azhar Mosque, Egyptian Museum, the Nile + Giza desert
  * Rio de Janeiro 🏖️ — Christ the Redeemer, Sugarloaf, Maracanã,
    Copacabana curve, Rio Cathedral, Niterói Museum, Guanabara Bay
  * Delhi 🪷 — India Gate, Red Fort, Lotus Temple, Qutub Minar,
    Humayun's Tomb, Rashtrapati Bhavan, Yamuna River
  * Seoul 🏯 — N Seoul Tower, Gyeongbokgung, Lotte World Tower,
    63 Building, Dongdaemun DDP, Bukhansan, Han River
  * Beijing 🐉 — Forbidden City, Tiananmen, Temple of Heaven,
    CCTV Headquarters, Bird's Nest, Beihai White Pagoda, ring roads
  * Moscow 🪆 — Kremlin, St Basil's, Ostankino Tower, Moscow-City,
    Bolshoi Theatre, Christ the Saviour, Moskva River
  * Rome 🏛️ — Colosseum, St Peter's, Pantheon, Roman Forum,
    Castel Sant'Angelo, Vittoriano, Tiber River
  Skyscraper landmarks (Eureka, Cairo Tower, Lotte, CCTV,
  Ostankino…) tower over normal buildings as before. The original
  6 cities are unchanged, building for building.
- 🏚️ DESTROYED-CITY COUNTDOWN: when a city reaches 100% destroyed
  (0% standing — every building and landmark down), a 5:00 countdown
  starts for everyone inside, with warnings at 1:00 and 0:10. At
  zero ALL kaiju are ejected to the globe — DP and HP kept, no death
  penalty — and the empty city regrows from 0%. Joiners see the same
  remaining time; host migration keeps the deadline.
- 🔒 REBUILDING GATE: a city below 25% rebuilt cannot be entered
  (locked pin, city card and ENTER button show the %). At 25% or
  above entry opens again. Kaiju already inside are not ejected by
  the gate — only the countdown ejects. Leaving at the glowing edge
  before the timer ends still works normally.
- Both numbers are config: rules.destroyedCityTimerMinutes (5) and
  rules.minEnterRecoveryPct (25). Set either to 0 in the config
  document to switch it off. No Worker change needed — the SQL
  below writes them, and games without them in the document use
  these defaults automatically.
- Old versions: v1.3.0 still meets v1.1.x/v1.2.x players in the
  lobby and the original 6 cities. The 8 new cities require v1.3.0
  (old games have no blueprint for them), and the SQL raises
  minimumGameVersion to 1.3.0 so everyone updates together.

ONE-TIME D1 SQL (permanent world)
---------------------------------
Cloudflare dashboard -> D1 -> kaiju-world-db -> Console.
Paste this whole block and run it ONCE. It appends the 8 cities to
the config document, raises minimumGameVersion and writes the two
new rules. Existing kaiju, DP, city damage and leaderboard are
untouched, and any custom config fields are preserved.

-- Kaiju World v1.3.0: add the 8 new cities to the permanent world.
-- Paste into the D1 console (kaiju-world-db) and run ONCE.
-- No Worker re-paste. Existing kaiju/DP/cities/leaderboard untouched.
-- Also raises minimumGameVersion to 1.3.0 (old games cannot draw
-- the new cities) and writes the two new city-logic rules.
UPDATE config
SET document = json_set(document,
  '$.cities[#]', json('{"slug":"rio","name":"RIO DE JANEIRO","icon":"🏖️","lat":-22.91,"lon":-43.17,"enabled":true,"sortOrder":25,"buildingDensity":1,"heightCap":248,"landmarkHp":3100,"landmarkDp":300,"armyStrengthMultiplier":1,"accentColor":"#00bfa5"}'),
  '$.cities[#]', json('{"slug":"rome","name":"ROME","icon":"🏛️","lat":41.9,"lon":12.5,"enabled":true,"sortOrder":45,"buildingDensity":1,"heightCap":248,"landmarkHp":3100,"landmarkDp":300,"armyStrengthMultiplier":1,"accentColor":"#c96f2e"}'),
  '$.cities[#]', json('{"slug":"cairo","name":"CAIRO","icon":"🔺","lat":30.04,"lon":31.24,"enabled":true,"sortOrder":47,"buildingDensity":1,"heightCap":248,"landmarkHp":3100,"landmarkDp":300,"armyStrengthMultiplier":1,"accentColor":"#e8a33d"}'),
  '$.cities[#]', json('{"slug":"moscow","name":"MOSCOW","icon":"🪆","lat":55.76,"lon":37.62,"enabled":true,"sortOrder":48,"buildingDensity":1,"heightCap":248,"landmarkHp":3100,"landmarkDp":300,"armyStrengthMultiplier":1,"accentColor":"#d32f2f"}'),
  '$.cities[#]', json('{"slug":"delhi","name":"DELHI","icon":"🪷","lat":28.61,"lon":77.21,"enabled":true,"sortOrder":49,"buildingDensity":1,"heightCap":248,"landmarkHp":3100,"landmarkDp":300,"armyStrengthMultiplier":1,"accentColor":"#ef6c00"}'),
  '$.cities[#]', json('{"slug":"beijing","name":"BEIJING","icon":"🐉","lat":39.9,"lon":116.4,"enabled":true,"sortOrder":52,"buildingDensity":1,"heightCap":248,"landmarkHp":3100,"landmarkDp":300,"armyStrengthMultiplier":1,"accentColor":"#c62828"}'),
  '$.cities[#]', json('{"slug":"seoul","name":"SEOUL","icon":"🏯","lat":37.57,"lon":126.98,"enabled":true,"sortOrder":54,"buildingDensity":1,"heightCap":248,"landmarkHp":3100,"landmarkDp":300,"armyStrengthMultiplier":1,"accentColor":"#5e35b1"}'),
  '$.cities[#]', json('{"slug":"melbourne","name":"MELBOURNE","icon":"🚋","lat":-37.81,"lon":144.96,"enabled":true,"sortOrder":65,"buildingDensity":1,"heightCap":248,"landmarkHp":3100,"landmarkDp":300,"armyStrengthMultiplier":1,"accentColor":"#26a69a"}'),
  '$.liveops.minimumGameVersion', '1.3.0',
  '$.rules.destroyedCityTimerMinutes', 5,
  '$.rules.minEnterRecoveryPct', 25),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
-- Check afterwards (should list 14 city slugs):
-- SELECT json_extract(document,'$.liveops.minimumGameVersion') AS min_version,
--        (SELECT group_concat(json_extract(value,'$.slug'),', ')
--         FROM json_each(json_extract(document,'$.cities'))) AS cities
-- FROM config WHERE key='world';

HOW IT WORKS
------------
- Game files: https://ahneth.github.io/KaijuWorld
- Worker (world memory + config + phone book):
  https://kaiju-world-api.kneth-vpn.workers.dev
- Fighting/movement/beams travel directly between phones
  (PeerJS). Anyone with the link can join; no account/password.
- Kaiju are tied to the phone (selection screen at startup,
  back-to-selection from the globe, create/delete).
- No tokens or passwords live in the game files — never add any.

AUTO-UPDATE
-----------
sw.js is network-first with offline fallback. After uploading,
installed copies pick up v1.3.0 on next launch (title/selection
show v1.3.0). Ask friends to reopen the game to update.
