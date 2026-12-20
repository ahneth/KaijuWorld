KAIJU WORLD v1.2.0 — FLEXIBLE CONFIG WORLD
==========================================
Upload ALL 28 files in this zip flat (same folder) to GitHub Pages /
your web server over HTTPS, overwriting the old release. Open
index.html. Same filenames as v1.1.1 — nothing to delete, nothing
to hand-edit (the live Worker URL is already in world-config.js).

IMPORTANT UPDATE ORDER
----------------------
This game expects the v1.2.0 Worker for the flexible config.
Update the server FIRST using KaijuWorldServer_1.2.0_*.zip:
  1. Run migration.sql in the D1 Console (preserves your world).
  2. Paste worker-paste.js in the Worker Edit code page, Deploy.
  3. Check https://kaiju-world-api.kneth-vpn.workers.dev/api/config
Then upload these 28 game files. Full phone steps + config
cookbook are in the server package README-DEPLOY.txt.
(The game still works if you upload it first — it falls back to
built-in defaults — but do the server first for the full update.)

WHAT'S NEW IN v1.2.0
--------------------
- FLEXIBLE JSON CONFIG. Species, cities, colours, DP/progression,
  combat, army, recovery/regen, announcements, maintenance,
  minimum version and feature switches now live in ONE nested
  JSON document in the database. The game fetches /api/config at
  startup and builds the kaiju selection screen, globe city pins,
  caps and rules from it.
- CONFIG-ONLY CONTENT WORKS. A species added only in config (e.g.
  Mothra) appears in selection with its name/icon/stats and a
  generic winged model in your colour. A city added only in
  config (e.g. Sydney) gets a globe pin at its real lat/lon and
  a generated playable layout with landmarks. Adding them later
  needs NO Worker code change — only a D1 config edit.
- ANNOUNCEMENTS + MAINTENANCE. The world owner can post a banner
  or pause gameplay from config; messages show on the selection
  screen and globe.
- Defaults match v1.1.1 balance exactly: same 4 species, 6
  cities, 16 colours, HP, DP curve, 2-stomp buildings, max 4 per
  city, max 6 kaiju per phone, revive 50%, +10%/min regen,
  leave-city HP kept, glowing-edge leave, diamond buttons.
- Offline fallback: if the Worker/config is unreachable, the
  game uses built-in defaults in offline peer mode as before.

COMPATIBILITY
-------------
v1.2.0 can still meet v1.1.x players in the original cities with
the original species. Before switching on a config-only species
or city for everyone, raise liveops.minimumGameVersion to 1.2.0
in the config so older games update first (cookbook in the
server README).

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
installed copies pick up v1.2.0 on next launch (title/selection
show v1.2.0). Ask friends to reopen the game to update.
