Kaiju World v1.15.4 — globe idle-turn fix: background config refresh no longer auto-scrolls back to the selected city / resets the idle timer. Idle turn 6 deg/s (1 full turn/minute), west-to-east like Earth, resumes after selecting a city.
Deploy: upload whole root code files; skip images/, bgm/, sfx/. No worker, no SQL.

KAIJU WORLD v1.15.4 — GLOBE IDLE TURN REALLY TURNS
==================================================================
DEPLOY (game): upload the WHOLE ROOT code files (changed:
index.html, app.js, world.js, profile.js, audio.js, sw.js,
README.txt — more than 3, so whole root). images/, bgm/ and
sfx/ are UNCHANGED — skip those folders. Commit as usual.
No Worker change, no SQL. Do NOT touch any kaiju-*-api worker.

ROOT CAUSE: refreshConfigUI() ran on every periodic config
refresh (every 4th heartbeat) and called
globeFaceCity(selectedCity) — auto-scrolling the globe back to
the focused city and resetting Globe.idle=0 each time, so the
2.5s idle delay never elapsed and the turn never started.
Dragging away just got scrolled back.

FIX: config/world refreshes never move the globe. Centring
happens once only: explicit city select (pin / Cities list /
roamer pin), entering the world, returning from a city. After
the centre ease lands, idle resumes even with a city selected.
Re-facing an already-centred city leaves the idle timer alone.
Idle speed unchanged: 6 deg/s = one full turn in 1 minute,
easing in over 3s after 2.5s untouched, pausing while touched.
Direction verified in code: idle adds +yaw; yawToFaceLon(lon)
= -90deg-lon, so the centred longitude walks westward and a
fixed city drifts right across the face — surface moving
west-to-east, counterclockwise from the north pole, like Earth.

RETEST: version reads v1.15.4; open the globe, hands off —
after ~2.5s it turns, cities drifting right, full turn ~1 min,
and it does NOT scroll back to the selected city. Tap a city:
it centres once, then after a few seconds the turn resumes.
Drag away from the selected city: it stays where you left it.

Kaiju World v1.15.3 — roamer AI fight-back fix: foe-facing, closer melee range, beam from 200, instant retaliation.
Deploy: upload whole root code files; skip images/, bgm/, sfx/. No worker, no SQL.

KAIJU WORLD v1.15.2 — GLOBE IDLE TURN: 1 FULL TURN / MINUTE
==================================================================
DEPLOY (game): upload the WHOLE ROOT code files (7 changed:
index.html, world.js, app.js, profile.js, audio.js, sw.js,
README.txt — more than 3, so whole root). images/, bgm/ and
sfx/ are UNCHANGED — skip those folders. Commit as usual.
No Worker change, no SQL. Do NOT touch any kaiju-*-api worker.

WHAT CHANGED: idle globe rotation sped up from ~0.8 deg/s
(one full turn in 7.5 minutes, too slow to notice) to exactly
6 deg/s = 360deg/60s, one full turn in 1 minute
(GLOBE_IDLE_SPEED = Math.PI/30 rad/s in world.js). Still
starts after 2.5s untouched, eases in over 3s, and pauses
while touched/pinched/dragged. Version bumped to 1.15.2
everywhere (?v= strings, sw.js, title/selection version
line, KW_VERSION). Same file list as v1.15.1, nothing to
delete.

RETEST: version reads v1.15.2; open the globe, hands off —
after ~2.5s it should visibly turn, a city label crossing
the face in about a minute for a full turn. Touch/drag it:
turn pauses, resumes ~2.5s after you let go.

KAIJU WORLD v1.15.1 — D1-CONFIGURABLE ROAMERS
==================================================================
DEPLOY (game): upload the WHOLE ROOT code files (6 changed:
index.html, app.js, profile.js, audio.js, sw.js, README.txt
— more than 3, so whole root). images/, bgm/ and sfx/ are
UNCHANGED — skip those folders. Commit as usual.
SERVER (separate server zip, same version): 1) run
config-roamers-seed.sql once in D1 (pure SQL copy-all; seeds
every roamer tunable into the config document only where
missing, never overwrites existing tuning, ends with check
SELECTs), 2) paste the 12 kaiju-roamers-api chunks in order
(health must say 1.2.1). Do NOT touch kaiju-world-api or
kaiju-names-api. Any order works: built-in defaults match
v1.15.0 behaviour exactly.

WHAT CHANGED: every CPU roamer tunable now reads from the
D1 config document — roamers section (enabled, count,
maxPerCity, stay/travel/respawn minutes, empty-city floor
min/max/step, damage %/min, birth DP spread, fallback DP,
birth HP, HP regen, aggro range, claim freshness, nearest-
city choices, no-destination retry, travel distance shape,
DP-gain/report caps, name pool shape + names, and the whole
in-city AI under roamers.ai) plus rules.maxPlayersPerCity /
minEnterRecoveryPct and world.cityRecoveryMinutes /
presenceExpirySec / hpRegenPctPerMin / configCacheSec.
Audit found the headline tunables were already config-driven
in worker + game; this release moves the last hardcoded
behaviour (nearest-3 city pick, travel factor 0.5-2 over
60 degrees, 1-min no-destination retry, 60s claim lease,
50000 DP/report cap, 8 reports/request, name length/pool,
birth HP, floor roll step, AI constants) into the same
document with identical defaults. Hard safety ceilings stay
in code (count <=32, DP gain/report <=50000, reports <=32).
Tuning from now on = SQL edit in D1 (cookbook with floor /
count / stay / damage / on-off examples in the server zip
README-DEPLOY.txt). No Worker paste for tuning again.
Version bumped to 1.15.1 everywhere (?v= strings, sw.js,
title/selection version line). Same file list as v1.15.0,
nothing to delete.

RETEST: version reads v1.15.1; roamers health says 1.2.1;
seed SQL check SELECTs show count 7, floor 50-70, stay 5-10
(or your existing custom values). Then try a cookbook SQL
(e.g. floor 40-60): next roamer city visits should stop in
the new range with no code deploy.

KAIJU WORLD v1.15.0 — GLOBE PINCH ZOOM + SLOW TURN + ROAMER FLOOR
==================================================================
DEPLOY (game): upload the WHOLE ROOT code files (more than 3
changed: index.html, app.js, world.js, profile.js, style.css,
audio.js, sw.js, README.txt). images/, bgm/ and sfx/ are
UNCHANGED — skip those folders. Commit as usual.
No SQL. Do NOT touch kaiju-world-api or kaiju-names-api.
kaiju-roamers-api DOES need its v1.2.0 paste (separate server
zip) for the permanent-world roamer floor below; the game
itself works before/after in any order.

1. GLOBE ZOOM: pinch two fingers together / spread them apart
   on the world globe to zoom out / in (mouse wheel and +/-
   keys on desktop). Zoom clamps 0.72x (whole planet, labels
   declutter: bars/icons hide) to 2.8x (one region, pins spread
   apart, labels grow slightly). Zoom centres on the point
   between your fingers / under the cursor. One-finger drag
   still spins with inertia, tapping a pin still selects it
   (a pinch starting on a pin does not select it on lift).
2. SLOW TURN: untouched, the Earth turns very, very slowly
   (~0.8 degrees/sec, full turn ~7.5 minutes) after a 2.5s
   pause, easing in gently. Touching/pinching pauses it;
   it resumes after the brief pause. Reduced-motion phones
   stay still.
3. ROAMER FLOOR: a CPU roamer smashing an EMPTY city now
   stops at a random 50-70% standing — rolled once per roamer
   per city visit (on entry/claim, kept for that visit, then
   it leaves; next city re-rolls) instead of always 60%.
   Config: roamers.emptyCityFloorMinPct=50 /
   emptyCityFloorMaxPct=70 (legacy emptyCityFloorPct ignored
   for the roll). Offline/local roamers do the same in-game;
   permanent world needs the roamers worker v1.2.0 paste.
Version bumped to 1.15.0 everywhere (?v= strings, sw.js,
title/selection version line). Same file list as v1.14.0,
nothing to delete.

RETEST: version reads v1.15.0. On the globe spread two fingers
over Europe/Asia — pins spread apart; pinch together — whole
planet, tidier labels. Leave it untouched ~10s — Earth creeps
round slowly; touch it — it stops. Watch an empty city with a
roamer over visits: it should leave somewhere 50-70%, not
always 60% (after the roamers worker paste).

KAIJU WORLD v1.14.0 — DISTANCE MIXING
======================================
Upload this package root + images/ + bgm/ + sfx/ to GitHub as usual,
commit. No worker paste. All three workers stay untouched. No SQL.
No new audio files; same file list as v1.13.1, nothing to delete.

Opponent kaiju and world sounds are now mixed by distance and
direction from your kaiju:
- Big sounds (roar, beam, landmark fall, jet): full volume close,
  about 35% mid-city, faint dull rumble (about 12%) across the city,
  panned to the correct left/right side.
- Medium sounds (stomp, hit, explosion, tank cannon) fade to
  silence by about 3200 units; small sounds (footsteps, charge/beam
  loops, swing, heli missile, crumble, fly loop) by about 1500.
- Far sounds are low-passed dull; BGM ducking scales with how loud
  the sound is where you stand. Your own kaiju stays full + centred.
- Opponent stomps use their own species sound. Guests hear
  footsteps, charge/beam loops, army weapons and their own damage.
- A flying Mothra/Ghidorah wing loop fades and pans as it passes.
Version bumped to 1.14.0 everywhere (?v= strings, sw.js,
title/selection version line).

RETEST: version reads v1.14.0. Enter a city with a rival/CPU far
away: its roar/beam should be faint, dull and on the correct side;
walk close and it gets full and bright. Far footsteps/tank fire
should fade out instead of blasting. Your own sounds unchanged.

KAIJU WORLD v1.13.1 — DAMAGE EXPLOSION + TITLE ROAR
=====================================================
Upload this package root + images/ + bgm/ + sfx/ to GitHub as usual,
commit. No worker paste. All three workers stay untouched. No SQL.

1. DAMAGE SFX: sfx/damage.mp3 is replaced with the approved
   low-volume explosion (sample B, medium boom) — same stable
   filename, so it just overwrites. It plays for EVERY kaiju
   species when your kaiju takes damage: a quiet background
   thump instead of the old annoying damage sound.
2. TITLE TAP: tapping the title poster now plays the Godzilla
   roar (v5 animal layers) instead of the title sting, over the
   selection march, and still stays on kaiju selection.
   sfx/title-sting.mp3 is removed from this package; the old copy
   on GitHub is now an unused orphan — delete it if you like,
   harmless if left. The service worker precaches
   sfx/godzilla-roar.mp3 + bgm/selection.mp3 for the first tap.
3. Version bumped to 1.13.1 everywhere (?v= strings, sw.js,
   title/selection version line). No other gameplay, DP, city
   or server changes.

RETEST: tap title -> Godzilla roar + heavy selection march, STAYS
on selection, version reads v1.13.1. Enter a city as any kaiju,
let tanks/heli/jets or a rival hit you -> low explosion thump.

KAIJU WORLD v1.13.0 — INTENSE AUDIO REDO (APPROVED RECIPE, ALL KAIJU)
======================================================================
Upload this package root + images/ + bgm/ + sfx/ to GitHub as usual,
commit. No worker paste. All three workers stay untouched. No SQL.

The weak electronic v1.12 sounds are replaced:
1. Selection + Godzilla BGM = approved v3 heavy march tracks
   (108 BPM brass midrange/strings/choir/taiko, huge dynamics,
   40s seamless loops). Godzilla roar = approved v5 real animal
   layers (T. rex-style calls + tiger + lion + elephant, CC0 /
   public domain, no film sample); beam/hit/stomp/walk/damage =
   approved v3 set.
2. Same recipe for the rest, original compositions (film themes
   only as character reference, no copied melody/audio):
   - world.mp3: globe suspense march, lighter (38s)
   - ghidorah: dissonant bells/choir, triple motif; triple-cackle
     roar (elephant trumpet pitched up x3), crackling gravity beam
   - mecha: metallic industrial march + anvils; servo-metal roar,
     eye beam, metal clang hit/stomp
   - gamera: heroic warm march; deep animal roar, fireball,
     shell slam
   - mothra: ethereal choir/harp over suspense pulse; bird-chirp
     roar, scale-cloud shimmer, wing slap, dive body slam
   - kong: tribal drums + brass; ape roar with chest beats,
     building-chunk throw, double fist slam
   BGM 37-40s seamless loops, loudness matched to the approved
   selection track. Roar/beam/hit/stomp per species, new wing
   fly-loop, army/world SFX loudness-matched.
3. Animal-layer sources + licences: bgm/SOURCES.txt.
4. Loader unchanged: lazy load, crossfade, ducking under roars,
   mute + background silence, synth fallback if a file fails.
   Title tap still stays on kaiju selection (v1.12 fix kept).

RETEST: tap title -> sting + heavy selection march, STAYS on
selection. Pick each kaiju, enter a city: your kaiju's theme,
ROAR/BEAM/HIT/STOMP, walk, army fire. Globe = world theme.
Title/selection version should read v1.13.0.

KAIJU WORLD v1.12.0 — RENDERED BGM/SFX FILES + TITLE TAP FIX
================================================================
Upload this package root + images/ + bgm/ + sfx/ to GitHub as usual,
commit. NEW FOLDERS: bgm/ and sfx/ must be uploaded too (47 mp3
files, about 3.3MB total). No worker paste. All three workers stay
untouched. No SQL.

1. RENDERED MUSIC (bgm/ folder, original compositions, no movie
   recordings): selection.mp3 (first music after the title tap),
   world.mp3 (globe), and one theme per kaiju — godzilla, ghidorah,
   mecha, gamera, mothra, kong — played in cities as YOUR kaiju's
   theme. 30-45 second seamless loops, crossfading between screens,
   ducking under roars. Title page itself stays silent until the
   tap (browser autoplay rule); the tap fires sfx/title-sting.mp3
   and the selection theme starts.
2. RENDERED SOUND EFFECTS (sfx/ folder): roar/beam/hit/stomp for
   each of the 6 kaiju (24 files), plus walk, fly-loop (Mothra/
   Ghidorah hover in city), damage, building-smash, landmark-fall,
   tank-cannon, heli-missile, jet-bomb, explosion, death, levelup,
   ui-tap, cooldown-ready, enter-city, title-sting.
3. Loading: tracks load lazily per screen/species and cache after
   first play (service worker runtime cache; only title-sting +
   selection theme are precached). If an audio file ever fails to
   load, the old synthesized sounds cover for it automatically.
   Mute buttons and background-silence (v1.9.3) unchanged.
4. TITLE TAP FIXED: tapping the title poster used to flash the
   kaiju selection screen and jump straight into the world map
   (the tap's trailing click landed on the kaiju card underneath).
   Now the title tap stays on kaiju selection; only tapping a
   kaiju card / play button enters the globe.

RETEST: tap title -> sting + selection music, STAYS on selection.
Tap a kaiju -> world theme on globe. Enter a city -> your kaiju's
theme + entry fanfare + roar. Try BEAM/HIT/STOMP/ROAR per species,
walk around, let tanks/heli/jets shoot. Mute + switch apps (silence).
Title/selection version should read v1.12.0.

KAIJU WORLD v1.11.2 — SHORT DP NUMBERS (K / M) + ROAMER NAMES
====================================================================
Upload this package root + images/ to GitHub as usual, commit.
No worker paste. All three workers stay untouched. No SQL.

1. SHORT DP DISPLAY (K = thousands, M = millions): DP now
   displays shortened everywhere — kaiju selection, your card
   on the globe, Players, the leaderboard, the city HUD,
   floating gains and death transfers.
     82,629 DP  ->  82.6K DP
     91,023 DP  ->  91K DP
     1,421 to next level  ->  1.4K
     1,980,050 (Lv 200 total)  ->  1.98M
   Under 1,000 DP still shows the exact number. Display only —
   real DP, levels and the 20% death transfer are unchanged.

2. ROAMER NAMES IN PLAYERS: CPU roamer rows now show each
   roamer's FULL name (wrapping instead of cutting off with
   ...) and no longer show HP% — just the species icon,
   CPU badge, city or travel destination and short DP.
   The K-format DP gives the space back.

RETEST: open the globe Players tab — roamer rows should show
full names, no HP%, and DP like 91K / 72.1K; your card should
read e.g. 82.6K DP. Title/selection version should read
v1.11.2.

KAIJU WORLD v1.11.1 — 30-SECOND COOLDOWN FOR ALL + PULSING PILL
====================================================================
Upload this package root + images/ to GitHub as usual, commit.
No worker paste. All three workers stay untouched.
(Travel time between cities is still NOT added — cooldown only,
as decided. Entering is instant once the cooldown ends.)

1. 30 SECONDS FOR ALL (ch): leaving a city, dying, or being
   ejected from a destroyed city now starts a 30-SECOND cooldown
   (it was 60 seconds in v1.11.0 — too momentum-cooling).
   Same length for all three. Everything else is unchanged:
   wait in the world/globe view, ENTER disabled for ANY city
   until the timer ends, per PHONE and per KAIJU (switching
   kaiju does not bypass it), saved as a timestamp (reload, app
   switch, phone restart keep the deadline; time away counts
   down), closing/killing the app inside a city counts as
   leaving, and the permanent world remembers it in attrs.

2. BIG PULSING COUNTDOWN PILL: a large pill sits centre-bottom
   over the globe showing the seconds counting down, pulsing
   every second with a progress bar underneath. At zero it
   flashes READY! and disappears. It is tap-through
   (pointer-events: none): spinning the globe, tapping pins,
   switching tabs and scrolling all keep working underneath it.
   The countdown also still shows on the ENTER button, the
   selected-city card, the Cities list, every pin and the
   status pill.

3. COOLDOWN ALREADY RUNNING WHEN YOU UPDATE: a 60-second
   deadline from v1.11.0 is cut to 30 seconds measured from
   when it STARTED — e.g. 50s left becomes 20s left, and if you
   already waited 40s you are ready straight away. New cooldown
   records remember their start time (phone storage + the
   kaiju's permanent-world attrs) so the cap stays exact even
   after cleared storage.

4. CONFIG + SQL: the default is now rules.cityCooldownSeconds
   = 30 (0 switches it off, max 3600). If you never ran the
   OPTIONAL v1.11.0 SQL, the live config document has no stored
   value and 30 applies automatically — NO SQL NEEDED.
   ONLY if that optional SQL was run (a stored 60 overrides the
   new default), run this once to store 30 instead
   (pure SQL, D1 console, copy all and run):

UPDATE config
SET document = json_set(document,
    '$.rules.cityCooldownSeconds', 30,
    '$.liveops.minimumGameVersion', '1.11.1'),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
SELECT json_extract(document,'$.rules.cityCooldownSeconds') AS cooldown_seconds, json_extract(document,'$.liveops.minimumGameVersion') AS min_version FROM config WHERE key = 'world';

   Check should show cooldown_seconds 30, min_version 1.11.1.
   ("This query returned no data" for the UPDATE is normal.)
   Raising the minimum version also asks v1.11.0 players to
   update, so nobody keeps the old 60-second wait.

RETEST: enter a city, leave at the edge — the big pill over the
globe should pulse from 0:30, ENTER stays disabled on every
city, switching kaiju and reloading keep the countdown, and at
zero the pill flashes READY! and ENTER works again. Same after
dying. Title/selection version should read v1.11.1.

KAIJU WORLD v1.11.0 — 1-MINUTE CITY COOLDOWN (NO CITY-HOPPING)
====================================================================
Upload this package root + images/ to GitHub as usual, commit.
No worker paste. All three workers stay untouched. No SQL.
(Travel time between cities is NOT in this release — still
deciding. Entering is instant once the cooldown ends.)

1. THE RULE (ch): leaving a city, dying, or being ejected from
   a destroyed city starts a 60-SECOND COOLDOWN. You must wait
   in the world/globe view — ENTER is disabled for ANY city
   until the timer ends. No leaving and rejoining non-stop.
   The countdown (mm:ss) shows on the ENTER button, the
   selected-city card, the Cities list, every globe pin and
   the status pill, ticking every second.

2. CANNOT BE SKIPPED:
   - Per PHONE and per KAIJU: switching kaiju (or creating a
     new one) does not bypass it.
   - Saved as a timestamp: reload, app switch and phone
     restart keep the same deadline. Time away still counts
     down, so returning after a minute = enter straight away.
   - Closing/killing the app INSIDE a city counts as leaving
     (in-city heartbeat marker; cooldown runs from when you
     actually left, not from when you reopen).
   - Mirrored into the kaiju's permanent-world attrs through
     the existing presence call, so the server remembers it
     even if local storage is cleared. No worker change needed
     (attrs is already generic JSON).
   - A city host also rejects a joining guest who reports an
     active cooldown. Migration rejoin inside the same city is
     NOT blocked (you never left).
   - Failed entry (full / rebuilding / unreachable / version)
     does NOT start a cooldown — you never got in.

3. CONFIG: rules.cityCooldownSeconds = 60 in the default
   config document (0 switches it off, max 3600). Server
   documents without the key inherit 60 automatically, so no
   SQL is required. Optional, only if you want it stored in
   the live document / minimum version raised:
   (pure SQL, D1 console, copy all and run)

UPDATE config
SET document = json_set(document,
    '$.rules.cityCooldownSeconds', 60,
    '$.liveops.minimumGameVersion', '1.11.0'),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
SELECT json_extract(document,'$.rules.cityCooldownSeconds') AS cooldown_seconds, json_extract(document,'$.liveops.minimumGameVersion') AS min_version FROM config WHERE key = 'world';

   Check should show cooldown_seconds 60, min_version 1.11.0.
   ("This query returned no data" for the UPDATE is normal.)

RETEST: enter a city, leave at the edge — ENTER should read
a 1:00 countdown and stay disabled on every city; switch
kaiju and reload the app, countdown should still be there;
after it hits 0:00, ENTER works again. Same after dying.

KAIJU WORLD v1.10.0 — BRIGHT LAVA BANNER + ROAMER BIRTH DP
====================================================================
Upload this package root + images/ to GitHub as usual, commit.
THEN paste the updated kaiju-roamers-api worker (v1.1.0) from
KaijuWorldServer_1.10.0_20261220_2141.zip (3 chunks, in order).
Do NOT touch kaiju-world-api or kaiju-names-api. No SQL.

1. BANNER DESIGN 2 (ch picked it): the kaiju selection banner
   is the new bright glowing-lava KAIJU WORLD artwork
   (images/banner.jpg, 1800x600). Letters are bright orange/
   yellow on deep blue — readable at phone size. The old
   lights-behind-the-letters glow hack in style.css is removed;
   the artwork needs no help now. Title poster unchanged.
   World map still has no banner (globe keeps the space).

2. WHY WERE THE ROAMERS' DP SO LOW? (ch: solo, 37,272 DP,
   roamers 5,310-8,936 DP)
   A roamer's DP is rolled ONLY when it is born or reborn:
   +/-30% of the average DP of the PLAYERS online at that
   moment. Existing roamers are NEVER rescaled when a stronger
   player comes online — those roamers were born earlier, when
   the online average was much lower, so they stayed low.
   Two birth-average bugs made it worse:
   a) The game ticked the roamers worker BEFORE registering
      your presence, so a roamer reborn in the first tick after
      opening the game saw nobody online and fell back to the
      leaderboard average of ALL kaiju (every Papa kaiju on
      the phone, ~9k) instead of the player actually online.
   b) That leaderboard fallback also fired whenever a rebirth
      came due with nobody online.
   Roamers themselves were NOT in the average (checked: the
   worker reads presence + kaiju only, never the roamers
   table) — and now that exclusion is explicit and tested.

3. THE FIX (birth/rebirth only, existing roamers untouched):
   - Game: presence registers BEFORE the roamer tick, every
     heartbeat (presenceThenSync in app.js).
   - Worker v1.1.0: average = players online only, one kaiju
     per phone (switching kaiju no longer leaves a ghost
     presence diluting the average). Nobody online = the
     birth/rebirth WAITS for a player; no leaderboard fallback.
   - Offline/local roamers: same players-only average, roamer
     ids explicitly excluded, your current DP counts for you.
   Solo at 37,272 DP, the next reborn roamer lands at
   26,090-48,454 DP. Current roamers keep their DP until they
   die and are reborn — kill the weak ones to cycle them.

DEPLOY ORDER: game upload first, then roamers worker chunks.
Check https://kaiju-roamers-api.kneth-vpn.workers.dev/api/health
says version 1.1.0. Then open the globe (presence registers,
tick runs) — Players tab roamer DP only changes on rebirth.

KAIJU WORLD v1.9.6 — MUTE BELOW LEAVE + NEW LEVEL CURVE
====================================================================
Upload this package root + images/ to GitHub as usual, commit.
No worker paste. All three workers stay untouched.
One pure-SQL snippet below updates the world config document
(new level curve + minimum version). Run it once in D1.

1. MUTE BUTTON MOVED AGAIN (sorry, wrong spot in v1.9.5! 🫣):
   the small round 🔊/🔇 button in the city battle screen now
   sits DIRECTLY BELOW the Leave button in the top-right corner,
   centred under it. The edge/EXIT pill and the red
   destroyed-city countdown banner shift left a little and cap
   their width, so nothing overlaps the mute button and it
   never covers them. Still synced with the globe mute button.

2. NEW LEVEL CURVE — QUADRATIC, NO MORE EXPONENTIAL:
   total DP needed for level L is now 50 x (L-1)^2, cap Lv 200.
     Lv 2 = 50 DP · Lv 10 = 4,050 DP · Lv 25 = 28,800 DP
     Lv 100 = 490,050 DP · Lv 200 MAX = 1,980,050 DP
   Nobody's DP changes — levels are simply recalculated from
   the DP they already have (28,814 DP: Lv 12 -> Lv 25).
   Everything that reads the level follows automatically:
   selection cards, globe card + DP bar ("x to Lv n"), city
   HUD, player lists, leaderboard, kaiju size (+0.5%/level),
   HP bonus, damage bonus, CPU roamer birth level (born from
   DP within +/-30% of online players, level from the new
   curve) and death: losing 20% DP drops levels on the new
   curve (28,814 -> 23,052 DP = Lv 25 -> Lv 22).
   Config: progression.levelCurve {coefficient:50, exponent:2,
   type:"quadratic"} replaces the retired progression.dpBase /
   progression.dpGrowth. The game ignores and drops the old
   fields even if the server document still carries them, so
   the curve is correct before the SQL is run; the SQL below
   stores the new fields, removes the old ones, and raises
   minimumGameVersion to 1.9.6 so old-version players (who
   would compute different levels/HP/damage) are asked to
   update instead of fighting on the old curve.

PERMANENT-WORLD SQL (pure SQL, copy all, run once)
--------------------------------------------------------------------
Cloudflare dashboard -> D1 -> kaiju-world-db -> Console.
Safe to re-run. The UPDATE answers "This query returned no
data" — normal. The SELECT must show the levelCurve JSON,
dpBase NULL and minVersion 1.9.6.
--------------------------------------------------------------------
UPDATE config
SET document = json_remove(
  json_set(document,
    '$.progression.levelCurve',
      json('{"coefficient":50,"exponent":2,"type":"quadratic"}'),
    '$.progression.levelCap', 200,
    '$.liveops.minimumGameVersion', '1.9.6'),
  '$.progression.dpBase', '$.progression.dpGrowth'),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
SELECT json_extract(document,'$.progression.levelCurve')
         AS levelCurve,
       json_extract(document,'$.progression.dpBase')
         AS dpBase_should_be_null,
       json_extract(document,'$.liveops.minimumGameVersion')
         AS minVersion
FROM config WHERE key = 'world';

KAIJU WORLD v1.9.5 — MUTE MOVED, LEAVE TOP-RIGHT, PLAY BUTTON WORKS
====================================================================
Upload this package root + images/ to GitHub as usual, commit.
No worker paste, no SQL. All three workers stay untouched.

1. MUTE BUTTON MOVED: the city battle mute is no longer a big
   box in the top bar. LEAVE is back in the top-right corner,
   and the top row is three equal-height boxes again (HP, DP,
   Leave) with more room for the city name. Mute is now a small
   round 🔊/🔇 button below the top bar, right of centre under
   the DP/Leave boxes — the spot marked on ch's screenshot. It
   steps down out of the way while the red destroyed-city
   countdown banner shows, and stays synced with the globe mute
   button (mute in the city, still muted on the globe).
2. GREEN PLAY BUTTON WORKS: the green ▶ button on each kaiju
   selection card did nothing before — you had to tap the icon
   or name. Now the whole card plays that kaiju: icon, name,
   card, and the green ▶ button all select it. The 🗑️ delete
   button is unchanged and never triggers play.

KAIJU WORLD v1.9.4 — CITY MUTE, COUNTDOWN FIT + 90% RULE, NO PLANES
====================================================================
Upload this package root + images/ to GitHub as usual, commit.
No worker paste. All three workers stay untouched.
One OPTIONAL pure-SQL snippet below stores the new 90% rule in the
world config document (the game already defaults to 90 without it).

1. MUTE BUTTON IN CITY BATTLE: a 🔊 Sound button now sits in the
   city top bar beside Leave (same height as the HP / DP / Leave
   boxes). It is synced with the globe mute button — mute in the
   city, it stays muted on the globe, and the other way round.
2. COUNTDOWN FITS PORTRAIT: the red CITY DESTROYED banner is now
   two centred lines (CITY DESTROYED / EVERYONE OUT IN 1:23),
   wrapping inside the screen instead of one long line cropped at
   both edges. The edge compass and player list step down below it.
3. NEW RULE — 90% DESTROYED STARTS THE COUNTDOWN: no more waiting
   for 100%. At 90% destroyed (10% or less standing) the 5:00
   countdown starts; at zero everyone is ejected to the globe,
   DP/HP kept, exactly as before. Host, guests and shadow host
   share the same deadline. The threshold is config
   rules.destroyedCityStartPct (default 90, 0 = countdown off).
4. KAIJU DO NOT FLY ON PLANES: travelling CPU roamers no longer
   show ✈️. The Players list and the globe travel label show the
   emoji most resembling that kaiju: 🦖 Godzilla, 🐉 Ghidorah,
   🤖 Mecha Godzilla, 🐢 Gamera, 🦋 Mothra, 🦍 King Kong.

OPTIONAL PERMANENT-WORLD SQL (pure SQL, copy all, run once)
--------------------------------------------------------------------
The game defaults rules.destroyedCityStartPct to 90 by itself, so
this is only to store the value explicitly in the D1 config
document for future editing. Cloudflare dashboard -> D1 ->
kaiju-world-db -> Console. Safe to re-run. The UPDATE answers
"This query returned no data" — normal. The SELECT must show 90.
--------------------------------------------------------------------
UPDATE config
SET document = json_set(document,
  '$.rules.destroyedCityStartPct', 90),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
SELECT json_extract(document,'$.rules.destroyedCityStartPct')
  AS destroyed_start_pct
FROM config WHERE key = 'world';
--------------------------------------------------------------------

KAIJU WORLD v1.9.3 — BACKGROUND BGM FIX (NO WORKER CHANGES)
====================================================================
Upload this package root + images/ to GitHub as usual, commit.
No worker paste, no SQL. All three workers stay untouched.

WHY THE BGM KEPT PLAYING IN OTHER APPS:
The theme music is scheduled by a timer into the phone's audio
system (WebAudio). Android keeps an installed PWA's audio running
when you switch apps — the picture stops, timers and audio do
not — and the game never told the audio to pause. So the scheduler
kept feeding notes forever until you killed the app.

THE FIX:
1. Switching app / hiding / unfocusing / freezing the game now
   stops the BGM scheduler, silences the master gain instantly and
   suspends the whole audio system — BGM and any ringing roar/SFX
   go quiet straight away. No need to kill the app.
2. Coming back resumes the music by itself, but only if you had
   tapped to unlock audio and sound is not muted. Muted stays muted.
3. Stuck joystick/beam/keys are cleared on switch-away, and the
   render loop does no catch-up burst on return.
4. ONLY audio pauses: host/shadow/presence timers keep running in
   the background, so a host switching apps does not drop the city
   for the other players. Your kaiju/DP/city state are untouched.

KAIJU WORLD v1.9.2 — UI POLISH (NO WORKER CHANGES)
====================================================================
Upload this package root + images/ to GitHub as usual, commit.
No worker paste, no SQL. All three workers stay untouched.
1. World map: banner removed, globe gets the space.
2. Kaiju selection: banner has lights/glow behind the letters so
   KAIJU WORLD reads clearly.
3. Every kaiju icon wears a thick ring in that kaiju's own colour
   (selection cards, my-kaiju, Players, leaderboard, pins, HUD).
4. Entering a city shows the CITY landmark icon big in the centre
   with the city name under it (was a small kaiju icon).
5. City HUD top: blank space beside DP removed, Leave button
   bigger, and the 3 top boxes (HP/beam, DP/city, Leave) are
   exactly the same height.

KAIJU WORLD v1.9.1 — GHOST PRESENCE + ROAMERS FIX
====================================================================
1. GHOST IN HONG KONG FIXED: leaving a city (or dying / being
   ejected) clears your presence instantly. Pin, city card and
   Players tab show you back on the World map and the city at its
   real count (e.g. Hong Kong 0/4) straight away. The server was
   already correct — the phone was showing a stale snapshot.
2. ROAMERS: the kaiju-roamers-api worker crashed on a missing
   kaiju.name_key column, so no CPU roamers spawned. Fixed worker
   is in the separate server update package
   (KaijuWorldServer_1.9.1_*.zip, roamers only, chunked paste).
   Names worker and main kaiju-world-api worker: DO NOT TOUCH.
Upload this package root + images/ to GitHub as usual.

KAIJU WORLD v1.9.0 — CPU ROAMERS + UNIQUE NAMES (NEW SMALL WORKERS)
====================================================================
Upload the root files AND the whole images/ folder to GitHub Pages /
your web server over HTTPS, overwriting the old release. Code files
keep their stable flat filenames; all images stay in images/.

IMPORTANT — kaiju-world-api STAYS UNTOUCHED (v1.2.0)
--------------------------------------------------------------------
Do NOT paste anything into the existing kaiju-world-api Worker.
New features live in TWO NEW small workers sharing the same D1
database (separate server zip KaijuWorldServer_1.9.0):
  1. kaiju-names-api    — unique-name check only (tiny paste)
  2. kaiju-roamers-api  — CPU roamers only
Create each as a Hello World worker with exactly that name, paste
its worker-*-paste.js, bind the SAME D1 database as DB, Deploy.
Full steps in the server zip README-DEPLOY.txt. No SQL needed.
Until they are deployed the game still works: name check says
unavailable, and LOCAL roamers roam instead of server roamers.
world-config.js already points at:
  https://kaiju-names-api.kneth-vpn.workers.dev
  https://kaiju-roamers-api.kneth-vpn.workers.dev
(edit those two lines only if your workers.dev subdomain differs)

WHAT'S NEW
--------------------------------------------------------------------
- 7 WILD CPU ROAMERS (config roamers.count, 6-8 by design) roam
  the permanent world forever, max 2 per city, and a city holds
  4 kaiju TOTAL counting players + CPU (ENTER blocks when full).
- Born with DP random within +/-30% of the average DP of players
  ONLINE (one player online = that player is the average; nobody
  online = leaderboard average, then 1000). Random species,
  colour and fun/scary name that never collides with a player
  kaiju or another roamer. Look for the CPU badge on globe pins,
  city card, Players tab and city HUD. Never on the leaderboard.
- Stay 5-10 minutes per city, then glide across the globe to a
  nearby city (tap the gliding icon to follow). Alone, they
  slowly smash the city but never below 60% standing, then leave.
  If a player enters, they LOCK IN and fight to the death: smash
  buildings, beam/HIT/STOMP/special, no fleeing. If all players
  leave and the roamer lives, its stay timer restarts.
- DP transfer both ways: kill one, gain 20% of its DP; it kills
  you, IT gains your 20% and grows into a nemesis. Dead roamer is
  reborn fully re-rolled after 10 minutes.
- HP regen +10%/min while travelling/off-screen (timestamp maths
  on the roamers worker — almost no processing cost), enter
  cities at current HP.
- LOCAL ROAMERS in offline peer mode too, same rules simplified
  (also the fallback if kaiju-roamers-api is unreachable).
- UNIQUE NAMES via kaiju-names-api: live check while typing,
  taken names blocked at CREATE & PLAY, case-insensitive, living
  roamer names count as taken, existing duplicates grandfathered.
  Honest note: create itself still goes to the untouched main
  worker, which does not validate names, so two phones creating
  the same name in the same second could both succeed (tiny race).
- Everyone should update to v1.9.0: an old-version city host
  cannot simulate roamers for the room.

UPDATE CHECK
--------------------------------------------------------------------
Title shows v1.9.0. Globe: city rows/pins show CPU occupants,
Players tab lists "CPU Roamers (7 wild)" separately, Board note
says roamers never rank. Enter a city with a roamer: HUD shows
2/4 (1 CPU) and the roamer smashes/fights. Create screen: type an
existing kaiju name — after kaiju-names-api deploy it must say
"already taken". Installed app not updating? Refresh once in a
Chrome tab (service worker then auto-updates future releases).

PREVIOUS NOTES (v1.8.1 and earlier) — kept below
====================================================================
KAIJU WORLD v1.8.1 — DECLUTTERED GLOBE + ? HELP + UNIQUE NAMES
====================================================================
Upload the root files AND the whole images/ folder to GitHub Pages /
your web server over HTTPS, overwriting the old release. Code files
keep their stable flat filenames; all images stay in images/.

IMPORTANT — ONE WORKER PASTE FOR UNIQUE NAMES
--------------------------------------------------------------------
Kaiju names are now unique in the permanent world. That needs the
server update KaijuWorldServer_1.2.1 (separate zip): paste its
worker-paste.js into the Cloudflare Worker kaiju-world-api and
Deploy (one paste, zero indentation, no SQL required — the Worker
adds the name column/index and grandfathers existing duplicates
by itself; nobody is deleted). Until you deploy it, the game
honestly shows "name check needs the world server update" on the
create screen and still lets you hatch. After deploying, check
https://kaiju-world-api.kneth-vpn.workers.dev/api/health says
"version":"1.2.1".

WHAT'S NEW
--------------------------------------------------------------------
- DECLUTTERED WORLD MAP: the banner shrank and now floats over
  the top of the globe instead of taking its own row, so the
  globe is bigger. Sections below (selected city, your kaiju,
  tabs, city/board/players lists) use smaller fonts and tighter
  padding — still readable, still tappable.
- PLAIN GLOBE PINS: pins no longer show every city's landmark
  icon. A pin is just dot + city name + % standing (plus mini
  kaiju icons when somebody is inside). The landmark icon shows
  enlarged on the SELECTED pin and in the selected-city card.
- ? HELP BUTTON: the explanation left the globe page. A ? button
  at the top-right of the TITLE page and the KAIJU SELECTION page
  opens the full explanation as a scrollable popup dialogue
  (close with ✕, "Got it!", backdrop tap or Escape). Tapping ?
  never triggers tap-to-continue.
- UNIQUE KAIJU NAMES (case-insensitive): creating a kaiju checks
  the name live as you type ("✅ available" / "🚫 already taken"),
  checks again when you tap CREATE & PLAY, and the server refuses
  a taken name at create time (409 name_taken) — two phones
  racing for one name cannot both hatch. Your own phone's kaiju
  names are blocked instantly too. Kaiju that already shared a
  name (e.g. two PapaKONG) keep theirs and all their DP —
  grandfathered, nobody deleted. Deleting a kaiju frees its name.
- No gameplay, DP, city, balance or config changes.

UPDATE CHECK
--------------------------------------------------------------------
After uploading (root files + images/ folder): title shows v1.8.1
with a ? at top-right; selection shows ? too; the globe banner
floats small over the globe top, pins are dot+name only, tapping
a city shows its landmark icon on the pin and card, and no
explanation section sits under the lists. Type an existing kaiju
name on the create screen: after the Worker v1.2.1 deploy it must
say "already taken" and block CREATE & PLAY. Installed app not
updating? Refresh once in a Chrome tab (the service worker then
auto-updates future releases).

PREVIOUS NOTES (v1.8.0 and earlier) — kept below
====================================================================
KAIJU WORLD v1.8.0 — PAINTED KAIJU + CITY ICONS, IMAGES FOLDER
====================================================================
Upload the root files AND the whole images/ folder to GitHub Pages /
your web server over HTTPS, overwriting the old release. Code files
keep their stable flat filenames; ALL images now live in images/.
NO Worker re-paste. NO SQL needed for this release.

IMPORTANT — DELETE THESE OLD ROOT IMAGE FILES FROM GITHUB
--------------------------------------------------------------------
They moved into images/, so the root copies are orphans now:
  title-poster.jpg        banner.jpg
  favicon.ico             favicon.svg          favicon-32.png
  apple-touch-icon.png    icon-192.png         icon-512.png
  icon-maskable-512.png
(Deleting is tidy-up, not required for the game to run — but do it
so nobody edits the wrong copy later.)

WHAT'S NEW
--------------------------------------------------------------------
- FIERCE SD KAIJU ICONS: kaiju emoji are gone. Godzilla, Ghidorah,
  Mecha, Gamera, Mothra and Kong are painted lava-medallion icons
  (angry glowing eyes, battle poses) on selection cards, the create
  screen, globe occupant icons, leaderboard, players list, your
  kaiju card and the city HUD. Your chosen colour is the ring
  around the medallion, so players are still told apart by colour.
- 20 SQUARE CITY ICONS showing the landmarks: New York (Statue of
  Liberty + Empire State), Tokyo (Tokyo Tower + Fuji), Hong Kong
  (Bank of China + IFC + Star Ferry), Paris (Eiffel Tower), London
  (Big Ben + London Eye), San Francisco (Golden Gate), Cairo
  (Pyramids + Sphinx), Rio (Christ the Redeemer + Sugarloaf), Delhi
  (India Gate + Lotus Temple), Seoul (palace + Lotte Tower),
  Beijing (Forbidden City + CCTV), Moscow (St Basil's + Kremlin),
  Rome (Colosseum + St Peter's), Sydney (Opera House + Harbour
  Bridge), Honolulu (Diamond Head + Waikiki), Dubai (Burj Khalifa
  + Burj Al Arab), Buenos Aires (Obelisco + La Boca), Cape Town
  (Table Mountain), Mexico City (Angel + cathedral) and Singapore
  (Marina Bay Sands + Merlion + Supertrees). They appear on globe
  pins, the Cities list, the selected-city card, players' locations
  and the city HUD.
- IMAGES FOLDER: title poster, banner, favicon/desktop/home-screen
  icons and all 26 new icons (images/kaiju-<species>.jpg,
  images/city-<city>.jpg, 256x256) live in images/. index.html,
  manifest.webmanifest, style.css, app.js and sw.js precache all
  point there. Config-only species/cities added later still fall
  back to their config emoji until icon art is added for them.
- No gameplay, DP, city, balance or server changes.

UPDATE CHECK
--------------------------------------------------------------------
After uploading (root files + images/ folder), open the game: title
+ selection show v1.8.0, selection cards show medallion icons, and
the globe pins/city list show landmark thumbnails. Installed app
not updating? Refresh once in a Chrome tab (the service worker then
auto-updates future releases). If icons 404, the images/ folder did
not upload — check it sits beside index.html.

PREVIOUS NOTES (v1.7.0 and earlier) — kept below
====================================================================
KAIJU WORLD v1.7.0 — SHADOW HOST (HOT STANDBY) 🌙👑
====================================================================
Upload ALL 30 files in this zip flat (same folder) to GitHub Pages /
your web server over HTTPS, overwriting the old release. Same stable
filenames as v1.6.1 — nothing new to add, nothing to delete, nothing
to hand-edit. NO Worker re-paste. NO SQL needed for this release.
(If you never ran the v1.6.1 Kong/Mothra SQL below, it is still in
the previous notes — run it once so live HP/speed match.)

WHAT'S NEW
--------------------------------------------------------------------
- 🌙 SHADOW HOST (hot standby): the second kaiju into a city is now
  the shadow host. Guests connect to BOTH the 👑 primary host and
  the 🌙 shadow, and send every input/action to both. The primary
  broadcasts the authoritative city (~10 updates/sec + full state
  every 3s) to everyone including the shadow, which keeps a live
  copy ready: buildings, HP, DP, destroyed-city countdown, army
  and kaiju positions.
- ⚡ INSTANT TAKEOVER: host leaves or dies -> one handover message,
  shadow promotes immediately, guests just switch which link they
  listen to. No reconnect, no reload, no "reconnecting" pill, kaiju
  keep moving. Toast: "👑 <name> is now host!".
- 💥 CRASH TAKEOVER: primary<->shadow heartbeat every 500ms. If the
  host phone crashes/hangs, silence is detected in ~1.4s and the
  shadow promotes. After promotion the next player in join order
  becomes the new shadow, receives the full city state, confirms
  ready, and is hot. The new host also claims the city address in
  the background so new joiners still find the city.
- 🛡️ NO DOUBLE ANYTHING: every host message carries an epoch +
  sequence/event ids. Stale snapshots and replayed DP/toast/eject
  events are ignored, so buildings never die twice and DP is never
  counted twice. If two hosts ever meet (network split), the newer
  epoch wins and the loser steps down to guest and rejoins.
- 👑🌙 UI: crown = host, moon = shadow host, in the city player
  list and HUD ("🌙 shadow host" when it is you). Nothing else
  changes: same cities, DP, combat, army, countdown rules.
- 👴 OLD VERSIONS: shadow needs everyone on v1.7.0. If any kaiju in
  the city is older, no shadow is assigned and the classic
  few-seconds handover is used, exactly as before. Solo = host with
  no shadow; 2 players = host + shadow works.

UPDATE CHECK
--------------------------------------------------------------------
After uploading, open the game: title + selection show v1.7.0.
Best test: 3-4 phones in one city. Check P2 shows 🌙 in the player
list, then host leaves at the edge — takeover should be a blink
with a "👑 <name> is now host!" toast and P3 gaining the 🌙.
Then try host force-closing the app: takeover in about 1-2 seconds.
Installed app not updating? Refresh once in a Chrome tab (the
service worker then auto-updates future releases).

PREVIOUS NOTES (v1.6.1 and earlier) — kept below
====================================================================
KAIJU WORLD v1.6.1 — FAST KONG + MOTHRA, GLOW NOT RINGS 🦍🦋
====================================================================
Upload ALL 30 files in this zip flat (same folder) to GitHub Pages /
your web server over HTTPS, overwriting the old release. Same stable
filenames as v1.6.0 — nothing new to add, nothing to delete, nothing
to hand-edit. NO Worker re-paste. One small pure-SQL snippet below
updates the permanent-world config so the live stats match (run it
once; without it the server config still overrides Kong/Mothra HP
and speed with the old values).

WHAT'S NEW
--------------------------------------------------------------------
- 🔴 KONG GLOW, NO RINGS: the big red chest-beat rings are GONE.
  Just a soft red pulsing glow around his body + a flat ground
  glow for the whole +25% attack / +22% speed boost.
- 🦍 SMOOTH BACK + KNUCKLE-WALK: the bumps on Kong's back are
  removed. He now walks hunched over like a real ape — torso
  pitched forward, long arms down/forward, fists planted in front
  near the ground, head up looking forward. CHEST BEAT rises
  upright to pump his chest, then drops back into the hunch.
  Fist slam and chunk throw keep the hunch.
- 💨 SPEED FOR HP (much much faster, much lower HP):
    GODZILLA      HP 13,000 · SPEED 185
    GAMERA        HP 12,000 · SPEED 162
    MECHA         HP 11,500 · SPEED 205
    GHIDORAH      HP  9,500 · SPEED 235
    KING KONG     HP  8,200 · SPEED 255  (was 12,500 / 190)
    MOTHRA        HP  6,800 · SPEED 285  (was  9,000 / 252, fastest)
  Existing kaiju keep their HP % — only the max changes, so a
  Kong at 50% stays at 50% of the new 8,200.
- 🦋 MOTHRA SCALE CLOUD FLAT + FAST: thrown like Kong's chunk
  (~12 degrees tap, ~14 degrees full, speed 638-840) instead of
  the old ~30-degree lob. Full-charge range drops from ~2,600 to
  ~1,515 — same as Kong's chunk. Poison patch + slow unchanged.
- 🦋 MOTHRA BODY SLAM: STOMP is now a real ground slam. She rises,
  dives from hover, slams her whole body into the street with a
  shockwave, crater and dust, then climbs back to hover. Damage
  lands on impact (~0.3s after the press); building damage is
  unchanged, so a normal building still takes exactly 2 stomps.

PERMANENT-WORLD SQL (run once, pure SQL, copy all)
--------------------------------------------------------------------
The game defaults above are already new, but your live config
document lists Kong/Mothra with the old HP/speed and overrides
them. Copy ALL of the SQL between the dashed lines into the D1
console and run it once. Safe to re-run. The UPDATE answers
"This query returned no data" — normal. The final SELECT should
show two rows: mothra 6800 285 and kong 8200 255.
--------------------------------------------------------------------
UPDATE config
SET document = json_set(document,
  '$.species[' || (SELECT key FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='kong') || '].baseHp', 8200,
  '$.species[' || (SELECT key FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='kong') || '].speed', 255,
  '$.species[' || (SELECT key FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='kong') || '].trait', '🦍 Very fast · 💔 HP 8,200',
  '$.species[' || (SELECT key FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='mothra') || '].baseHp', 6800,
  '$.species[' || (SELECT key FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='mothra') || '].speed', 285,
  '$.species[' || (SELECT key FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='mothra') || '].trait', '🦋 Fastest · 💔 HP 6,800'),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world'
  AND EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='kong')
  AND EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='mothra');
SELECT json_extract(value,'$.id') AS species,
  json_extract(value,'$.baseHp') AS base_hp,
  json_extract(value,'$.speed') AS speed
FROM config, json_each(json_extract(document,'$.species'))
WHERE config.key = 'world'
  AND json_extract(value,'$.id') IN ('kong','mothra');
--------------------------------------------------------------------

UPDATE CHECK
--------------------------------------------------------------------
1. Upload/overwrite the 30 files on GitHub, run the SQL above once.
2. Open the game: poster shows v1.6.1. Create/select Kong: card
   shows HP 8,200 · SPEED 255; Mothra HP 6,800 · SPEED 285.
3. In a city as Kong: he knuckle-walks hunched with fists in
   front, smooth back. CHEST BEAT -> rises upright, soft red
   pulsing glow, NO rings.
4. As Mothra: SCALE flies flat and fast like Kong's chunk;
   STOMP dives and body-slams the ground with a shockwave.
5. Installed app: sw.js auto-update picks up v1.6.1 on next launch.

====================================================================
PREVIOUS NOTES (v1.6.0 and earlier) — kept below
====================================================================

KAIJU WORLD v1.6.0 — BORDERLESS INTERFACE ✨🦖
====================================================================
Upload ALL 30 files in this zip flat (same folder) to GitHub Pages /
your web server over HTTPS, overwriting the old release. Same stable
filenames as v1.5.5 — nothing new to add, nothing to delete, nothing
to hand-edit. NO Worker re-paste, NO SQL. No gameplay, DP, city or
server changes — this release is purely how the game looks and feels.

WHAT'S NEW
--------------------------------------------------------------------
- The thick coloured borders around every section are GONE. Banner,
  status pill, kaiju cards, create panel, globe, city card, your
  kaiju card, tabs, city list and explanation now use soft layered
  glass surfaces with gentle shadows instead of outlines.
- One design system everywhere (title, selection, create, globe,
  city HUD): deep purple/navy background, lava orange + crystal
  blue accents used sparingly, one corner-radius and shadow scale,
  calmer typography with muted secondary text and clearer hierarchy.
- Banner blends into the page (no frame), globe panel is frameless
  with glassy pin labels, tabs are a segmented control, HP / DP /
  recovery bars are slim with rounded tracks.
- Buttons polished: primary gradient, ghost secondary, selected
  species/city shown by warm fill + glow instead of a thick outline,
  colour dots are bigger (44px touch targets, 6 per row on phones).
- City HUD matches: glass HP/energy/score panels, borderless
  joystick and action buttons, soft toasts and pills.
- Small tidy: city list subtitles shortened ("Fully rebuilt") so
  they no longer truncate, and long kaiju names fit the globe card.

UPDATE CHECK
--------------------------------------------------------------------
1. Upload/overwrite the 30 files on GitHub.
2. Open the game: poster shows v1.6.0.
3. Tap through: selection and globe should feel borderless and
   calm — soft cards, segmented Cities/Board/Players tabs.
4. Enter a city: HUD panels and buttons match the new style.
5. Installed app: sw.js auto-update picks up v1.6.0 on next launch.

====================================================================
PREVIOUS NOTES (v1.5.5 and earlier) — kept below
====================================================================

KAIJU WORLD v1.5.5 — LAVA BANNER 🔥🦖
====================================================================
Upload ALL 30 files in this zip flat (same folder) to GitHub Pages /
your web server over HTTPS, overwriting the old release. Same stable
filenames as before plus ONE new file, banner.jpg — nothing to
delete, nothing to hand-edit. NO Worker re-paste, NO SQL.

WHAT'S NEW
--------------------------------------------------------------------
- New wide horizontal KAIJU WORLD banner in cracked lava stone,
  matching the title poster: mini Godzilla on the left, Mothra on
  the right, planet Earth behind the letters, blue crystals and
  glowing lava cracks on deep purple.
- Kaiju selection page: the banner replaces the old yellow/blue
  text logo at the top. Tagline, world status, your kaiju cards
  and CREATE NEW KAIJU all stay below it.
- World globe page: a compact version of the same banner now sits
  at the very top, full width with rounded corners. The globe
  shrinks a little to make room — city pins, the city card, your
  kaiju card and the Cities/Board/Players tabs are unchanged.
- banner.jpg is 1800x600, ~220KB, and sw.js precaches it, so it
  shows offline too after the first load.

UPDATE CHECK
--------------------------------------------------------------------
1. Upload/overwrite the 30 files on GitHub (remember the new
   banner.jpg!).
2. Open the game: poster shows v1.5.5.
3. Tap through: selection opens with the lava banner on top;
   pick a kaiju and the globe page shows the compact banner
   above the spinning globe.
4. Installed app: sw.js auto-update picks up v1.5.5 on next launch.

====================================================================
PREVIOUS NOTES (v1.5.4 and earlier) — kept below
====================================================================

KAIJU WORLD v1.5.4 — "FOUND ALL 1 KAIJU" FIX 🦖🔍
====================================================================
Upload ALL 29 files in this zip flat (same folder) to GitHub Pages /
your web server over HTTPS, overwriting the old release. Same stable
filenames as before — nothing to delete, nothing to hand-edit.
NO Worker re-paste. Game files only. Optional SQL cleanup below.

WHAT GIVES? (your screenshot: 1/6 shown, create said delete one)
--------------------------------------------------------------------
The permanent world really holds 6 ACTIVE kaiju for your phone —
checked live on the leaderboard: PapaGODZ (29,171 DP), PapaKONG
gold (6,994 DP), PapaGHID (1,236 DP), PapaMOTH, PapaKING and a
second PapaKONG red. So the 6 cap was telling the truth, and
deleted kaiju never counted towards it (the Worker cap query and
the kaiju-list query use the exact same "not deleted" filter —
verified against the Worker code and the live API).

The liar was the game: when the kaiju-LIST request failed or timed
out on a slow connection, selection silently kept its old local
copy (only PapaGODZ), and the create flow then announced "Found
all 1 kaiju — delete one to make room". It never checked whether
the list had actually loaded. Sorry! 🙇

THE FIX (game-side only)
--------------------------------------------------------------------
- The kaiju list now retries up to 3 times with a 15-second
  timeout (was one try, 7 seconds), and a lost device
  registration re-registers and retries automatically.
- The device registration POST is no longer repeated before
  every list/create/delete call — half the round trips.
- Selection says plainly when the list has NOT loaded ("cards
  below may be out of date — retrying…") and keeps retrying in
  the background until all your cards appear by themselves.
- "Delete one to make room" is now ONLY said when the full list
  really loaded and really is full. If the list cannot load,
  the game says do NOT delete the kaiju above and keeps trying.

UPDATE CHECK
--------------------------------------------------------------------
1. Upload/overwrite the 29 files on GitHub.
2. Open the game: poster/selection show v1.5.4.
3. Selection should show 6/6: PapaGODZ, PapaKONG x2, PapaGHID,
   PapaMOTH, PapaKING, DP intact. If it first shows fewer, stay
   on the screen — it retries by itself every few seconds.
4. Delete a duplicate you do not want (🗑️ — e.g. the 0 DP red
   PapaKONG or PapaKING), then CREATE NEW KAIJU — PapaTURTLE
   should hatch. 🐢
5. Installed app: sw.js auto-update picks up v1.5.4 on next launch.

OPTIONAL SQL CLEANUP (KaijuWorld-SQL-cleanup.txt, sent separately)
--------------------------------------------------------------------
Pure SQL, no comments, copy all and run once in the D1 console.
It permanently removes already-deleted kaiju rows and orphan
presence rows, and the final check shows active/deleted counts
plus your active kaiju list. It NEVER touches active kaiju —
PapaGODZ and the leaderboard are safe. Honest note: this cleanup
does NOT free a create slot by itself, because your 6 kaiju are
active, not deleted. The game update above is what unblocks you:
once all 6 cards show, deleting one duplicate frees the slot.
The UPDATE/DELETE statements answer "This query returned no
data" — normal. Only the final SELECT shows a result row.

====================================================================
PREVIOUS NOTES (v1.5.3 and earlier) — kept below
====================================================================

KAIJU WORLD v1.5.3 — INVISIBLE KAIJU FIX 🦖🔍
====================================================================
Upload ALL 29 files in this zip flat (same folder) to GitHub Pages /
your web server over HTTPS, overwriting the old release. Same stable
filenames as before — nothing to delete, nothing to hand-edit.
NO Worker re-paste, NO SQL. Game files only.

THE BUG (your screenshots: selection 1/6, create said "already has
6 kaiju")
--------------------------------------------------------------------
The permanent world really did hold 6 kaiju for your phone, but the
selection screen only showed PapaGODZ. The kaiju-list request
(/api/my-kaiju) had no cache-busting and no no-store, and the
Worker sends no Cache-Control — so a stale first answer (only
PapaGODZ) could be replayed from cache forever. Every new kaiju
was created on the server, then the selection merge trusted the
stale list and dropped its card, until the server hit the 6 cap
with 5 invisible kaiju occupying slots.

THE FIX (game-side only)
--------------------------------------------------------------------
- Every permanent-world request is now cache-proof: fetch
  cache:'no-store', and every GET carries a unique cache-buster.
  The kaiju list you see is always the server's current list.
- EVERY server kaiju becomes a visible card (name, species,
  colour, DP, HP) and the count matches the server. Odd or
  unknown species/colour values can no longer filter a kaiju
  out of the list, and one bad record cannot hide the rest.
- SELF-HEAL: selection reconciles with a fresh server fetch
  (twice if the visible cards do not cover the server count).
  If creating ever hits "already has 6 kaiju", the game
  re-fetches, lists ALL your kaiju, and tells you to delete one
  to make room — never a dead end with invisible blockers. If
  the recovered list is under the cap, it retries creating once
  automatically.
- Delete works on any recovered card and frees the slot
  (confirmed with a fresh fetch). A kaiju already gone on the
  server no longer blocks local deletion.
- A phone-only kaiju that already exists on the server (same
  name+species+colour, id lost) adopts the server record
  instead of duplicating.

UPDATE CHECK
--------------------------------------------------------------------
1. Upload/overwrite the 29 files on GitHub.
2. Open the game: poster/selection show v1.5.3.
3. Selection should now show ALL your kaiju (6/6 if the server
   was full) — PapaGODZ plus the 5 that were invisible, DP intact.
4. Delete one you do not want (🗑️), then CREATE NEW KAIJU —
   PapaTURTLE should hatch. 🐢
5. Installed app: sw.js auto-update picks up v1.5.3 on next launch.

====================================================================
PREVIOUS NOTES (v1.5.2 and earlier) — kept below
====================================================================

KAIJU WORLD v1.5.2 — 2ND KAIJU FIX + AGILE KONG 🦍🔴
====================================================================
Upload ALL 29 files in this zip flat (same folder) to GitHub Pages /
your web server over HTTPS, overwriting the old release. Same stable
filenames as before — nothing to delete, nothing to hand-edit.
NO Worker re-paste. One small OPTIONAL SQL below sets Kong's speed in
the permanent-world config (only needed if your config already lists
Kong — see KONG SPEED SQL). The earlier SQL-fix package also used the
1.5.2 name for its README only; this package is the real v1.5.2 game
(title + selection screens show v1.5.2) and includes those SQL notes
further down.

WHAT'S FIXED / NEW
------------------
- 🐲 2ND KAIJU NO LONGER VANISHES (any species — Ghidorah too):
  the selection merge used to trust the server list completely, so a
  server list fetched before your new kaiju was created (or one that
  does not know the species yet) silently dropped the new card when
  you came back to selection. Now EVERY kaiju on this phone is kept:
  server-confirmed ones show 🌍 Permanent world; unconfirmed ones
  stay visible as 📱 This phone only · ⏳ unsynced, with the reason
  on the card, and sync automatically in the background (no
  duplicates — the game re-checks the server before re-creating).
  If the world config does not know the species yet (Kong/Mothra
  before the species SQL), the card says so plainly and the kaiju
  still hatches and plays on this phone.
- 🔴 KONG CHEST-BEAT RED AURA: pumping his chest now wraps Kong in a
  pulsing red aura (shells + rings + rising embers, visible from
  every side) for the whole boost, fading out as it ends.
  Chest beat = +25% attack AND +22% movement speed for 6 seconds.
- 🪨 CHUNK THROW FLATTER + FASTER: same launch angle as a Gamera
  fireball (~12 degrees tap, ~14 degrees full, was ~38 degrees),
  but quicker (638-840 vs fireball 526-680). Apex drops from
  ~379/668 to ~217/255 — no more sky-high lob.
- 💨 AGILE APE: Kong base SPEED 168 -> 190 (about Godzilla's 185,
  faster than Gamera's 162, slower than Ghidorah 235 / Mothra 252).
  Selection card shows SPEED 190. Yes, apes are agile. 🦍

KONG SPEED SQL (only if your world config already lists Kong)
-------------------------------------------------------------
The game default is already 190, but a server config document that
lists Kong at the old speed 168 overrides it. Run this once in the
D1 console (pure SQL, copy all, safe to re-run). The UPDATE answers
"This query returned no data" — normal. The final SELECT should show
kong_speed 190 and kong_speed_buff 1.22. If it shows no row, Kong is
not in your config yet — run the species SQL further down first
(it registers Kong; then run this speed SQL after it).

UPDATE config
SET document = json_set(document,
  '$.species[' || (SELECT key FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='kong') || '].speed', 190,
  '$.species[' || (SELECT key FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='kong') || '].special.speedBuffMul', 1.22),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world'
  AND EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='kong');

SELECT json_extract(value,'$.speed') AS kong_speed,
  json_extract(value,'$.special.speedBuffMul') AS kong_speed_buff
FROM config, json_each(json_extract(document,'$.species'))
WHERE config.key = 'world'
  AND json_extract(value,'$.id') = 'kong';

UPDATE CHECK
------------
1. Upload/overwrite the 29 files on GitHub.
2. Open the game: poster shows v1.5.2. Create a 2nd kaiju (try
   Ghidorah), play it, come back to selection — BOTH cards show.
   Reload — both still show.
3. Play Kong: CHEST BEAT -> red pulsing aura + faster feet;
   CHUNK flies flat and fast like a fireball, not into the sky.
4. Installed app: sw.js auto-update picks up v1.5.2 on next launch.

====================================================================
PREVIOUS NOTES (SQL fix + v1.5.1 poster + v1.5.0 steps) — kept below
====================================================================

KAIJU WORLD v1.5.2 — SQL FIX ONLY (game itself is still v1.5.1) 🛠️
====================================================================
The old one-paste D1 SQL failed with:
    too many terms in compound SELECT: SQLITE_ERROR
It chained 21 SELECTs together with UNION ALL for the 20 cities, and
Cloudflare D1 refuses that many chained SELECTs in one statement.
Nothing was half-written — that single statement failed as a whole,
so your permanent world is unchanged. Sorry about that!

THE FIX: the same job is now 11 small steps (STEP 1 to 11) in the
v1.5.0 notes below, and also in the standalone file
KaijuWorld-SQL-steps.txt. None of the steps uses UNION ALL at all,
so this error cannot happen again. Each step is one small statement:
  STEP 1      remove Melbourne + tidy the lists
  STEP 2-6    cities (4 per step, 20 total)
  STEP 7-9    kaiju species (2 per step, 6 total)
  STEP 10     rules (5-min countdown, 25% gate) + min version 1.5.0
  STEP 11     CHECK (read-only; expect 20 cities, 6 species)
Run them in order, one paste at a time, in the D1 console
(kaiju-world-db). Safe to re-run; interrupted? Restart from STEP 1.
Existing kaiju, DP, city damage, leaderboard and custom config
fields are untouched.

GAME RE-UPLOAD: OPTIONAL / NOT NEEDED for this fix.
The game files in this package are v1.5.1 unchanged, except one help
sentence that no longer mentions the old one-paste SQL. The game
will still show v1.5.1 on the title/selection screens — that is
correct, not a failed upload. Only the README/SQL changed, so you
can skip re-uploading to GitHub entirely and just run the 11 steps.
No Worker re-paste either.

================================================================
KAIJU WORLD v1.5.1 — PAINTED TITLE POSTER 🎨🦖
================================================
Upload ALL 29 files in this zip flat (same folder) to GitHub Pages /
your web server over HTTPS, overwriting the old release. Open
index.html. Same filenames as before plus ONE new file,
title-poster.jpg — nothing to delete, nothing to hand-edit (the live
Worker URL is already in world-config.js).

NO WORKER RE-PASTE and NO SQL for this release — it is a title-screen
change only. (If you never registered the 20 cities + Mothra + King
Kong in the permanent world, run the 11 small D1 SQL steps in the
v1.5.0 notes below — STEP 1 to 11, one paste at a time. Do NOT use
the old one-paste SQL from earlier packages: D1 rejects it with
"too many terms in compound SELECT".)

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
PREVIOUS RELEASE NOTES (v1.5.0) — kept for the 11-step D1 SQL
================================================================

KAIJU WORLD v1.5.0 — SYDNEY + 20 CITIES + MOTHRA + KING KONG
==============================================================
Upload ALL 28 files in this zip flat (same folder) to GitHub Pages /
your web server over HTTPS, overwriting the old release. Open
index.html. Same filenames as before — nothing to delete, nothing to
hand-edit (the live Worker URL is already in world-config.js).

NO WORKER RE-PASTE. Eleven small D1 SQL steps (below, STEP 1 to 11)
register the cities and species in the permanent world. Until you run it, the new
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
SQL, STEP 1 below removes Melbourne from the server config too;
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

ONE-TIME D1 SQL (permanent world) — 11 SMALL STEPS
--------------------------------------------------
Cloudflare dashboard -> D1 -> kaiju-world-db -> Console.
Run STEP 1 to STEP 11 below, ONE step at a time, in order: copy only
the SQL between that step's dashed lines, paste, run, clear, next.
Do NOT paste the whole block at once (that was the old broken way).
It works whether or not you ran the v1.3.0 SQL, it is safe to run
twice, and if you get interrupted just restart from STEP 1. Existing
kaiju, DP, city damage, leaderboard and custom config fields are
untouched. The same steps are also in the standalone file
KaijuWorld-SQL-steps.txt if that is easier to copy from on Android.

KAIJU WORLD — D1 SQL, STEP BY STEP (fixes "too many terms in compound SELECT")
==============================================================================
Sorry about that error! The old one-paste SQL chained 21 SELECTs together
with UNION ALL for the cities, and Cloudflare D1 refuses that many chained
SELECTs in one statement. It was not you, and nothing was half-written:
that single statement failed as a whole, so your world is unchanged.

This file replaces it. The SAME job is now split into 11 small steps:
  STEP 1      remove Melbourne + tidy the lists
  STEP 2-6    cities (4 cities per step, 20 total)
  STEP 7-9    kaiju species (2 per step, 6 total, incl. Mothra + King Kong)
  STEP 10     rules (5-min countdown, 25% gate) + minimum version 1.5.0
  STEP 11     CHECK (read-only, changes nothing)

None of these steps uses UNION ALL at all — zero chained SELECTs — so the
"too many terms" error cannot happen again.

HOW TO RUN (Android friendly)
-----------------------------
1. Cloudflare dashboard -> D1 -> kaiju-world-db -> Console.
2. For STEP 1: copy ONLY the SQL between the two dashed lines
   (the lines starting with -- are comments, copying them is fine;
   do NOT copy the dashed lines or the STEP heading).
3. Paste into the D1 console, run it, wait for success.
4. Clear the console, then do STEP 2 the same way. Then 3, 4, ... 11.
   One step at a time, in order. Do not paste two steps together.

SAFE TO RE-RUN
--------------
- Every step is idempotent: running a step twice adds nothing twice.
- If you get interrupted, just start again from STEP 1 and go to 11.
- Works whether or not you ran the old v1.3.0 SQL, and whether or not
  Melbourne is in your config.
- Existing kaiju, DP, city damage, leaderboard, existing city/species
  entries and any custom config fields are untouched. A city/species
  that already exists is left exactly as it is; only missing ones are
  added. (So if you hand-tuned a city in the config, your tuning stays.)
- No Worker re-paste. No game re-upload needed for this fix.

EXPECTED END RESULT (STEP 11 shows it)
--------------------------------------
min_version 1.5.0 - city_count 20 - species_count 6
cities: sf, nyc, london, paris, hk, tokyo, rio, rome, cairo, moscow,
        delhi, beijing, seoul, sydney, honolulu, dubai, buenosaires,
        capetown, mexicocity, singapore   (order may differ if some
        were already registered; melbourne must NOT be there)
species: godzilla, ghidorah, mecha, gamera, mothra, kong
destroyed_timer_min 5 - min_enter_pct 25


==============================================================================
STEP 1 of 11 — Remove Melbourne + make sure the cities/species lists exist
Copy ONLY the SQL between the dashed lines, paste in D1 console, run.
------------------------------------------------------------------------------
-- Remove Melbourne (mix-up city) if present. Keep every other city
-- exactly as it is, and make sure $.cities / $.species are arrays.
UPDATE config
SET document = json_set(document,
  '$.cities', json(coalesce(
    CASE WHEN json_type(document,'$.cities') = 'array' THEN
      (SELECT json_group_array(json(value))
       FROM json_each(json_extract(document,'$.cities'))
       WHERE json_extract(value,'$.slug') <> 'melbourne')
    END, '[]')),
  '$.species', CASE WHEN json_type(document,'$.species') = 'array'
    THEN json(json_extract(document,'$.species')) ELSE json('[]') END),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
------------------------------------------------------------------------------
Done? Clear the console and continue with STEP 2.

==============================================================================
STEP 2 of 11 — Cities: San Francisco, New York, London, Paris
Copy ONLY the SQL between the dashed lines, paste in D1 console, run.
------------------------------------------------------------------------------
-- Add any missing cities: sf, nyc, london, paris (existing entries untouched).
UPDATE config
SET document = json_insert(document,
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='sf') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#ff7043","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🌉","landmarkDp":300,"landmarkHp":3100,"lat":37.77,"lon":-122.42,"name":"SAN FRANCISCO","slug":"sf","sortOrder":10}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='nyc') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#4dd8ff","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🗽","landmarkDp":300,"landmarkHp":3100,"lat":40.71,"lon":-74.01,"name":"NEW YORK","slug":"nyc","sortOrder":20}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='london') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#ef5350","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🎡","landmarkDp":300,"landmarkHp":3100,"lat":51.51,"lon":-0.13,"name":"LONDON","slug":"london","sortOrder":30}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='paris') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#f4a7c3","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🥐","landmarkDp":300,"landmarkHp":3100,"lat":48.85,"lon":2.35,"name":"PARIS","slug":"paris","sortOrder":40}')
),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
------------------------------------------------------------------------------
Done? Clear the console and continue with STEP 3.

==============================================================================
STEP 3 of 11 — Cities: Hong Kong, Tokyo, Rio de Janeiro, Rome
Copy ONLY the SQL between the dashed lines, paste in D1 console, run.
------------------------------------------------------------------------------
-- Add any missing cities: hk, tokyo, rio, rome (existing entries untouched).
UPDATE config
SET document = json_insert(document,
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='hk') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#ffd54f","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🌃","landmarkDp":300,"landmarkHp":3100,"lat":22.32,"lon":114.17,"name":"HONG KONG","slug":"hk","sortOrder":50}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='tokyo') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#ff8fab","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🗼","landmarkDp":300,"landmarkHp":3100,"lat":35.68,"lon":139.69,"name":"TOKYO","slug":"tokyo","sortOrder":60}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='rio') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#00bfa5","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🏖️","landmarkDp":300,"landmarkHp":3100,"lat":-22.91,"lon":-43.17,"name":"RIO DE JANEIRO","slug":"rio","sortOrder":25}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='rome') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#c96f2e","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🏛️","landmarkDp":300,"landmarkHp":3100,"lat":41.9,"lon":12.5,"name":"ROME","slug":"rome","sortOrder":45}')
),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
------------------------------------------------------------------------------
Done? Clear the console and continue with STEP 4.

==============================================================================
STEP 4 of 11 — Cities: Cairo, Moscow, Delhi, Beijing
Copy ONLY the SQL between the dashed lines, paste in D1 console, run.
------------------------------------------------------------------------------
-- Add any missing cities: cairo, moscow, delhi, beijing (existing entries untouched).
UPDATE config
SET document = json_insert(document,
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='cairo') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#e8a33d","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🔺","landmarkDp":300,"landmarkHp":3100,"lat":30.04,"lon":31.24,"name":"CAIRO","slug":"cairo","sortOrder":47}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='moscow') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#d32f2f","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🪆","landmarkDp":300,"landmarkHp":3100,"lat":55.76,"lon":37.62,"name":"MOSCOW","slug":"moscow","sortOrder":48}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='delhi') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#ef6c00","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🪷","landmarkDp":300,"landmarkHp":3100,"lat":28.61,"lon":77.21,"name":"DELHI","slug":"delhi","sortOrder":49}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='beijing') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#c62828","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🐉","landmarkDp":300,"landmarkHp":3100,"lat":39.9,"lon":116.4,"name":"BEIJING","slug":"beijing","sortOrder":52}')
),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
------------------------------------------------------------------------------
Done? Clear the console and continue with STEP 5.

==============================================================================
STEP 5 of 11 — Cities: Seoul, Sydney, Honolulu, Dubai
Copy ONLY the SQL between the dashed lines, paste in D1 console, run.
------------------------------------------------------------------------------
-- Add any missing cities: seoul, sydney, honolulu, dubai (existing entries untouched).
UPDATE config
SET document = json_insert(document,
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='seoul') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#5e35b1","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🏯","landmarkDp":300,"landmarkHp":3100,"lat":37.57,"lon":126.98,"name":"SEOUL","slug":"seoul","sortOrder":54}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='sydney') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#039be5","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🐚","landmarkDp":300,"landmarkHp":3100,"lat":-33.87,"lon":151.21,"name":"SYDNEY","slug":"sydney","sortOrder":65}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='honolulu') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#ec407a","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🌺","landmarkDp":300,"landmarkHp":3100,"lat":21.31,"lon":-157.86,"name":"HONOLULU","slug":"honolulu","sortOrder":15}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='dubai') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#d4a017","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🏙️","landmarkDp":300,"landmarkHp":3100,"lat":25.2,"lon":55.27,"name":"DUBAI","slug":"dubai","sortOrder":46}')
),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
------------------------------------------------------------------------------
Done? Clear the console and continue with STEP 6.

==============================================================================
STEP 6 of 11 — Cities: Buenos Aires, Cape Town, Mexico City, Singapore
Copy ONLY the SQL between the dashed lines, paste in D1 console, run.
------------------------------------------------------------------------------
-- Add any missing cities: buenosaires, capetown, mexicocity, singapore (existing entries untouched).
UPDATE config
SET document = json_insert(document,
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='buenosaires') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#4fc3f7","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"💃","landmarkDp":300,"landmarkHp":3100,"lat":-34.6,"lon":-58.38,"name":"BUENOS AIRES","slug":"buenosaires","sortOrder":27}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='capetown') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#fb8c00","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"⛰️","landmarkDp":300,"landmarkHp":3100,"lat":-33.92,"lon":18.42,"name":"CAPE TOWN","slug":"capetown","sortOrder":46.5}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='mexicocity') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#43a047","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🌮","landmarkDp":300,"landmarkHp":3100,"lat":19.43,"lon":-99.13,"name":"MEXICO CITY","slug":"mexicocity","sortOrder":17}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.cities')) WHERE json_extract(value,'$.slug')='singapore') THEN '$.cities' ELSE '$.cities[#]' END,
  json('{"accentColor":"#ef5350","armyStrengthMultiplier":1,"buildingDensity":1,"enabled":true,"heightCap":248,"icon":"🦁","landmarkDp":300,"landmarkHp":3100,"lat":1.35,"lon":103.82,"name":"SINGAPORE","slug":"singapore","sortOrder":56}')
),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
------------------------------------------------------------------------------
Done? Clear the console and continue with STEP 7.

==============================================================================
STEP 7 of 11 — Kaiju species: Godzilla + Ghidorah
Copy ONLY the SQL between the dashed lines, paste in D1 console, run.
------------------------------------------------------------------------------
-- Add any missing species: godzilla, ghidorah (existing entries untouched).
UPDATE config
SET document = json_insert(document,
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='godzilla') THEN '$.species' ELSE '$.species[#]' END,
  json('{"accentColor":"#4dd8ff","baseHp":13000,"beamColor":"#4dd8ff","beamCoreColor":"#e8fbff","beamDamage":150,"beamScale":1.65,"cooldowns":{"hitSec":0.55,"specialSec":6,"stompSec":0.85},"enabled":true,"hitDamage":350,"icon":"🦖","id":"godzilla","name":"GODZILLA","sizeScale":1.12,"sortOrder":10,"special":{"armyDamage":26,"armyRadius":360,"buildingDamage":20,"buildingRadius":260,"cooldownSec":6,"damage":55,"icon":"📣","kaijuRadius":395,"knockback":380,"name":"ROAR","radius":395,"stunSec":0.9},"speed":185,"stompDamage":245,"stompRadius":165}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='ghidorah') THEN '$.species' ELSE '$.species[#]' END,
  json('{"accentColor":"#ffd23f","baseHp":9500,"beamColor":"#ffe14d","beamCoreColor":"#fffbe0","beamDamage":105,"beamScale":1,"cooldowns":{"hitSec":0.55,"specialSec":7,"stompSec":0.85},"enabled":true,"hitDamage":350,"icon":"🐲","id":"ghidorah","name":"GHIDORAH","sizeScale":1.05,"sortOrder":20,"special":{"armyDamage":92,"armyStunSec":2.4,"buildingDamage":75,"cooldownSec":7,"damage":120,"durationSec":1.38,"icon":"🌀","name":"ANTI-GRAV","radius":500},"speed":235,"stompDamage":203,"stompRadius":140}')
),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
------------------------------------------------------------------------------
Done? Clear the console and continue with STEP 8.

==============================================================================
STEP 8 of 11 — Kaiju species: Mecha Godzilla + Gamera
Copy ONLY the SQL between the dashed lines, paste in D1 console, run.
------------------------------------------------------------------------------
-- Add any missing species: mecha, gamera (existing entries untouched).
UPDATE config
SET document = json_insert(document,
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='mecha') THEN '$.species' ELSE '$.species[#]' END,
  json('{"accentColor":"#b0bec5","baseHp":11500,"beamColor":"#cfe8ff","beamCoreColor":"#ffffff","beamDamage":125,"beamScale":1,"cooldowns":{"hitSec":0.55,"specialSec":5,"stompSec":0.85},"enabled":true,"hitDamage":350,"icon":"🤖","id":"mecha","name":"MECHA GODZILLA","sizeScale":1.08,"sortOrder":30,"special":{"buildingDamage":58,"cooldownSec":5,"damage":30,"icon":"🚀","missileCount":8,"missileDamage":78,"missileSpeed":700,"name":"MISSILES","radius":142},"speed":205,"stompDamage":224,"stompRadius":150}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='gamera') THEN '$.species' ELSE '$.species[#]' END,
  json('{"accentColor":"#66bb3a","baseHp":12000,"beamColor":"#ff7043","beamCoreColor":"#ffe082","beamDamage":120,"beamScale":1.15,"cooldowns":{"hitSec":0.55,"specialSec":11,"stompSec":0.85},"enabled":true,"hitDamage":350,"icon":"🐢","id":"gamera","name":"GAMERA","sizeScale":1.1,"sortOrder":40,"special":{"armyDamage":74,"buildingDamage":44,"cooldownSec":11,"damage":66,"dizzyStunSec":0.95,"durationSec":3,"icon":"🌀","name":"JET SPIN","radius":150,"shellGuardPct":15,"speed":465},"speed":162,"stompDamage":259,"stompRadius":182}')
),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
------------------------------------------------------------------------------
Done? Clear the console and continue with STEP 9.

==============================================================================
STEP 9 of 11 — Kaiju species: Mothra + King Kong
Copy ONLY the SQL between the dashed lines, paste in D1 console, run.
------------------------------------------------------------------------------
-- Add any missing species: mothra, kong (existing entries untouched).
UPDATE config
SET document = json_insert(document,
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='mothra') THEN '$.species' ELSE '$.species[#]' END,
  json('{"accentColor":"#ce93d8","baseHp":9000,"beamColor":"#ce93d8","beamCoreColor":"#f3e5f5","beamDamage":95,"beamScale":1.1,"cooldowns":{"hitSec":0.5,"specialSec":7,"stompSec":0.85},"enabled":true,"hitDamage":350,"icon":"🦋","id":"mothra","name":"MOTHRA","sizeScale":1.02,"sortOrder":50,"special":{"armyDamage":30,"armyRadius":420,"armyStunSec":2.2,"buildingDamage":14,"cooldownSec":7,"damage":42,"hitWeaknessPct":20,"hoverHeight":64,"icon":"📣","kaijuRadius":430,"name":"CHIRP","radius":430,"slowPct":38,"slowSec":3.2,"tankDamageMul":0.45},"speed":252,"stompDamage":232,"stompRadius":170}'),
  CASE WHEN EXISTS (SELECT 1 FROM json_each(json_extract(document,'$.species')) WHERE json_extract(value,'$.id')='kong') THEN '$.species' ELSE '$.species[#]' END,
  json('{"accentColor":"#ffb74d","baseHp":12500,"beamColor":"#ffb74d","beamCoreColor":"#fff3e0","beamDamage":140,"beamScale":1.2,"cooldowns":{"hitSec":0.65,"specialSec":9,"stompSec":0.85},"enabled":true,"hitDamage":430,"icon":"🦍","id":"kong","name":"KING KONG","sizeScale":1.14,"sortOrder":60,"special":{"armyDamage":34,"armyRadius":330,"armyStunSec":1.6,"atkBuffMul":1.25,"atkBuffSec":6,"buildingDamage":18,"cooldownSec":9,"damage":40,"icon":"🦍","kaijuRadius":340,"name":"CHEST BEAT","radius":340},"speed":168,"stompDamage":266,"stompRadius":172}')
),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
------------------------------------------------------------------------------
Done? Clear the console and continue with STEP 10.

==============================================================================
STEP 10 of 11 — Rules + minimum game version
Copy ONLY the SQL between the dashed lines, paste in D1 console, run.
------------------------------------------------------------------------------
-- Destroyed-city countdown (5 min), rebuilding gate (25%),
-- and minimum game version 1.5.0 (older games cannot draw
-- the new cities / Mothra / King Kong).
UPDATE config
SET document = json_set(document,
  '$.liveops.minimumGameVersion', '1.5.0',
  '$.rules.destroyedCityTimerMinutes', 5,
  '$.rules.minEnterRecoveryPct', 25),
  version = version + 1,
  updated_at = CAST(strftime('%s','now') AS INTEGER) * 1000
WHERE key = 'world';
------------------------------------------------------------------------------
Done? Clear the console and continue with STEP 11.

==============================================================================
STEP 11 of 11 — CHECK — run this last and read the result
Copy ONLY the SQL between the dashed lines, paste in D1 console, run.
------------------------------------------------------------------------------
-- CHECK ONLY (changes nothing). Expect: min_version 1.5.0,
-- city_count 20 (no melbourne in the list), species_count 6,
-- destroyed_timer_min 5, min_enter_pct 25.
SELECT json_extract(document,'$.liveops.minimumGameVersion') AS min_version,
  (SELECT count(*) FROM json_each(json_extract(document,'$.cities'))) AS city_count,
  (SELECT group_concat(json_extract(value,'$.slug'),', ')
   FROM json_each(json_extract(document,'$.cities'))) AS cities,
  (SELECT count(*) FROM json_each(json_extract(document,'$.species'))) AS species_count,
  (SELECT group_concat(json_extract(value,'$.id'),', ')
   FROM json_each(json_extract(document,'$.species'))) AS species,
  json_extract(document,'$.rules.destroyedCityTimerMinutes') AS destroyed_timer_min,
  json_extract(document,'$.rules.minEnterRecoveryPct') AS min_enter_pct
FROM config WHERE key = 'world';
------------------------------------------------------------------------------
Done! If STEP 11 matches the expected result above, your permanent
world now has all 20 cities + 6 kaiju. Open the game and check for
the Permanent world pill, spin the globe to Sydney, and go smash
something as Mothra or King Kong. 🦋🦍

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
1. D1 console: run STEP 1 to STEP 11 above, one at a time, in order.
2. Upload/overwrite the 28 files on GitHub.
3. Open the game, confirm v1.5.0 + Permanent world, spin the globe
   to Sydney, create a Mothra or Kong and go smash something.

AUTO-UPDATE
-----------
sw.js is network-first with offline fallback. After uploading,
installed copies pick up v1.5.0 on next launch (title/selection
show v1.5.0).
