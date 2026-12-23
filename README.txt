KAIJU WORLD v1.18.6 — RESTORED GODZILLA + KONG IN GAME
==================================================================

SINGLE PACKAGE: everything for this release is in this ONE zip
(game root code only — no worker change, no SQL). Deploy this
zip straight over v1.18.5 (or any v1.18.x).

DEPLOY LIST
1. GAME ROOT: upload the WHOLE ROOT code files in this zip
   (22 files: index.html, style.css, app.js, world.js,
   profile.js, audio.js, data.js, city.js, landmarks.js,
   kaiju.js, kaiju3d.js, army.js, effects.js, scene-setup.js,
   utils.js, net.js, world-config.js, three.min.js,
   peerjs.min.js, manifest.webmanifest, sw.js, README.txt).
2. images/: UNCHANGED — skip the folder.
3. bgm/: UNCHANGED — skip the folder.
4. sfx/: UNCHANGED — skip the folder.
5. DELETE if present: proto-models.js (prototype sheets viewer,
   removed now the models are integrated) and the old
   godzilla3d.js orphan (renamed kaiju3d.js in v1.18.1).
   Nothing else to delete.
6. WORKERS: all UNTOUCHED (main kaiju-world-api v1.2.0, names,
   presence v1.1.0, roamers v1.5.0) — upload nothing.
   No SQL to run. No config change.

CHANGES
- GODZILLA = RESTORED FALLBACK SHEET, IN GAME: head a bit
  smaller and narrower, forehead flatter, nose and jaw
  sticking out more, cheeks puffier. Near-black base grey,
  round cream oval belly, SINGLE whitish-blue fin row behind
  the head, short low arms, light-yellow eyes, low brows.
- KONG = RESTORED FALLBACK SHEET, IN GAME: inverted-trapezoid
  muscular torso, concave back / stretched shoulders, smaller
  upper arms with BIG forearms, big thighs, short legs pushing
  back, angular tan pec/ab plates, dark cap cranium, brow
  ridge, ONE narrow top bump, ONE integrated tan muzzle
  sloping down/out (lower lip/chin frontmost), small white
  eyes, nostril dots, wide straight angry mouth, NO fangs or
  teeth, rounded chin, small ears.
- EXACT SHARED SCALE: Godzilla stands 170 units, hunched Kong
  149 units at Lv1 (same world units as the sheets). Inner
  normalization keeps that ratio exact under the species
  scales; level growth (+0.5%/level) stacks on top. Wading
  body heights, Kong name/HP label height and Kong chunk
  launch point follow the new models.
- ALL MOVES RIGGED: walk/knuckle-walk, STOMP, HIT (Godzilla
  arm swipe; Kong alternating swinging punches), BEAM charge
  + atomic breath, Kong chunk throw, ROAR, Kong chest beat
  (rises upright, fists pump chest, red glow), collapse/down.
  Kong's integrated muzzle has no separate jaw, so his face
  stays exactly as the sheet while his head pitches.
- ALL COLOURS KEPT: creation colour is the body colour on
  both new models (all 16 colours); Godzilla fins/belly/eyes
  and Kong tan face/chest/knuckles/toes + white eyes fixed.
- PROTOTYPE VIEWER REMOVED: title button, sheets dialog,
  proto-models.js and its CSS are gone.
- UNCHANGED: other four kaiju, HP/damage/speed/DP/levels,
  cities, audio, workers, SQL, config.
- Version 1.18.6 everywhere (?v=, sw.js, KW_VERSION, help).
  Same 22 root files as v1.18.5.

RETEST (phone):
1. Upload game root (delete proto-models.js / godzilla3d.js
   if present); title and selection show v1.18.6 and there is
   NO prototype sheets button.
2. Enter a city as Godzilla, leave, re-enter: restored head
   (flat forehead, puffy cheeks, nose/jaw out), oval belly,
   single blue fin row; walk, STOMP, HIT, hold BEAM, ROAR.
3. Enter a city as Kong, leave, re-enter: hunched restored
   body/face, clearly shorter than Godzilla; knuckle-walk,
   STOMP, HIT twice (L/R punches), tap/hold BEAM (chunk),
   ROAR/chest beat with red glow.
4. Spot-check colours: e.g. red Kong = red fur + tan chest;
   grey Godzilla = near-black grey + cream belly/blue fins.


==================================================================
HISTORY (compressed — same meanings, short bullets)
==================================================================

v1.18.5 — YOUR COLOUR IS BACK + DARKER GODZILLA
- Creation colour is the 3D body colour again (all 16 colours,
  all six species); signature accents fixed. Grey Godzilla
  near-black charcoal #34383c.

v1.18.4 — GHIDORAH YELLOW WINGS (+ v1.18.3 SMALLER KAIJU)
- Ghidorah wings all yellow, lighter than the body (membrane
  #f7e184, bones #f0d26e), 3D + classic; black-wing root fix
  (glow options sent into metalness slot rendered NaN/black;
  also affected every kaiju's mouth).
- Every kaiju base size 25% smaller (scale = species sizeScale
  x 0.75 x level growth); hitboxes/reach/labels/camera follow.

v1.18.3 — SMALLER KAIJU (BASE SIZE -25%)
- All six kaiju 25% smaller at base: scale = species sizeScale
  x 0.75 x level growth (+0.5%/level, Lv200 cap), in city and
  preview; hitboxes/reach/beam origins/labels/camera follow.
  HP/damage/speed/STOMP radius/building damage unchanged
  (normal building still exactly 2 stomps).

v1.18.2 — ENTRY-CRASH FIX + KONG REDESIGN
- Fixed "o.material.map.dispose is not a function" on Mecha/
  Gamera city entry: disposal helpers handle material arrays
  (land plate) safely everywhere.
- Kong: head held high, much smaller back, hunched 4-limb
  knuckle-walk; HIT = alternating swinging punches L/R.

v1.18.1 — CITY-ENTRY FIX (MECHA/GAMERA/MOTHRA/KONG)
- Entry guarded end to end: model build 3D -> classic -> empty
  per species with validation, animation never throws (classic
  rebuild once), ring/label/HP/scene attach guarded, host+guest
  entry completes or reports and returns to globe, city-loop
  snag shown once, diagnostics shows last snag. Renamed
  godzilla3d.js -> kaiju3d.js (all six models); delete orphan.

v1.18.0 — ALL SIX KAIJU IN TRUE 3D (APPROVED SHEETS)
- All six approved 3D models in game, every move animated:
  Godzilla puffy cheeks/blue fins behind head/big legs;
  Ghidorah ~45deg lean, eyelids, bat wings, 2 tails; Mecha
  silver armour, red eyes/core; Gamera olive, eyelids
  width-to-width, hex shell, jet spin; Mothra almost flat,
  orange/yellow/brown-spotted wings, blue eyes, yellowish-
  green beam; Kong hunched on 4 limbs, bigger chest, white
  eyes, no fangs, fist chest-beat. Colour tint/growth/wading
  kept, Mothra never submerges. Sheets viewer, 3D toggle and
  FPS pill removed (tris/FPS in diagnostics only).


v1.17.2 — 3D GODZILLA TITLE-POSTER REMODEL
- Godzilla-only sculpted mesh remodelled to title poster: grey
  hide, amber eyes/pupils, thick blue crystal plates head->tail,
  see-through back fixed (winding + DoubleSide). HUD 3D toggle +
  FPS readout for phone cost judging. 7,146 tris.

v1.17.1 — 3D GODZILLA MODELLING FIX
- Teal-grey hide, big yellow eyes/pupils, sage segmented belly,
  blue crystal plates, huge tail (superseded by v1.17.2 poster
  remodel; back was see-through — winding bug).

v1.17.0 — PROTOTYPE 3D GODZILLA (SD, big eyes + pupils)
- Godzilla only: sculpted low-poly 3D mesh in new root file
  godzilla3d.js, city HUD 3D/OLD toggle + FPS/triangle readout,
  city-entry fail-safe falls back to classic model.

v1.16.3 — ACTIVE-PLAYER ROAMER TIERS (1/3/2/1)
- Roamer birth/rebirth Min = 20th-percentile LEVEL of kaiju
  ACTIVE in the last 3 days (kaiju.last_active_at, presence
  worker v1.1.0; roamers worker v1.5.0); Max = highest level
  of ALL player kaiju. Quitters age out, so weak roamers no
  longer stuck at quitter level (Lv 9).
- Slot mix 1 weak / 3 medium / 2 medium-high / 1 high at
  Min/+20%/+40%/+60% of the level spread, DP +/-30%.
  Existing roamers never rescaled; optional wipe SQL
  re-spawned all 7 in the new tiers.
v1.16.2 — ROAMER LEVEL-SPREAD TIERS (Min over ALL, superseded)
- Min = 20th-percentile level of ALL player kaiju, Max =
  highest level; slots 2 weak / 2 medium / 2 medium-high /
  1 high at Min/+20%/+40%/+60% of the level spread, DP
  +/-30% (roamers worker v1.4.0). Replaced in v1.16.3:
  inactive quitters dragged Min (weak Lv 9) too low.

v1.16.1 — ROAMER DP = MEDIAN OF ALL PLAYERS (superseded)
- Birth/rebirth DP was +/-30% of the median DP of ALL player
  kaiju, online + offline (roamers worker v1.3.0); existing
  roamers never rescaled. Replaced in v1.16.2 because a
  mostly-inactive player base could freeze the median.

v1.16.0 — PRESENCE LEASE + ONE-INSTANCE LOCK
- Login handshake + D1 session lease (new kaiju-presence-api
  worker, auto-deploy): heartbeat 10s, inactive 30s, offline
  90s; roster/city occupants/host D1-authoritative, host
  claim tied to session.
- One live instance per kaiju + phone: "already online" +
  TAKE OVER kicks the old instance; stale-session reports
  rejected. No lease = ALONE sandbox, progress never merged.
- Background resume forces re-handshake + authoritative
  reload; in-city lease expiry ejects to globe + cooldown.
- Diagnostics on status pill; PeerJS TURN-relay retry with
  exact failure reason; ghost roamers fixed.

v1.15.10 — WADING KAIJU + LAND-ONLY TANKS
- Tanks land/road/bridge only; stop at shore and shell a kaiju
  in the sea, never drive on water.
- Kaiju submerge by distance from shore, max 25%; wake rings,
  bow foam, footstep splashes; Mothra flies, ripple only.
- Corner entry prefers dry-land corners.

v1.15.9 — 3D BUTTONS + CITY CAMERA ZOOM/TILT
- Every button raised with thick bottom edge + top highlight;
  press/hold sinks in, edge collapses, inner shadow. Cards/
  panels flat; disabled/cooldown buttons sit flat.
- City camera: pinch/spread (wheel or +/-) zoom 0.55-2x,
  swipe up/down tilt 18-57 deg, remembered for the session,
  press 0 to reset. Joystick/buttons never join gestures.


v1.15.8 — CLEAN GLOBE: DOT + PLAIN NAME, DETAIL POPUP
- Globe pins: dot + plain city name above only. No tag/%/bars/
  occupant names/selected picture. Occupied = gold ring,
  locked = grey + lock, full = red, cooldown = purple.
  Travelling roamers = icon only.
- Name not clickable; tap DOT for detail popup (% standing,
  who is inside, ENTER); tap anywhere else minimises;
  drag/pinch does not. Cities-list row opens it; starts shut.
- All 20 dot lat/lon checked vs real centres; coastlines
  refined so dots sit on land (London was tag-stack offset).

v1.15.7 — ROAMER-CITY ENTRY FIX + NO EDGE BANNER
- Roamer-only city could freeze entering 15-20s then drop to
  globe: roamers counted as a host to join. Now only real
  players are a host; roamer-only/empty = you host at once
  and claim the roamers; ghost id = one 2.5s probe, then host
  locally. Entering screen: progress + Cancel.
- Edge-distance banner removed (blocked HP bars/view); leave
  only at the glowing green edge, Leave lights up there.


v1.15.6 — RANDOM CORNER CITY ENTRY
- Every entry (host, guest, CPU roamer) starts in a random map
  corner facing centre; occupied/last corner avoided; host picks
  authoritatively, shadow takeover keeps positions.

v1.15.5 — GLOBE SHAKE FIX + SMOOTH TURN
- Pins were rebuilt on every refresh and smoothed by a button
  transition, so they shook/juddered; reduced-motion froze turn.
- Fix: pins built once and glued to globe, labels update only on
  change, idle turn 1/min west-to-east regardless of reduced-
  motion, refreshes never re-centre or reset the idle timer.

v1.15.4 — GLOBE IDLE TURN REALLY TURNS
- Bug: every periodic config refresh re-centred the selected city
  and reset the idle timer, so the turn never started; dragging
  away got scrolled back.
- Fix: refreshes never move the globe. Centring once only, on
  explicit select / entering / returning. Idle 6 deg/s = 1 turn/
  minute, west-to-east (centred longitude walks west, cities
  drift right), resumes after selecting a city.

v1.15.3 — ROAMER AI FIGHT-BACK
- Roamers strafed sideways and swung at air, hovered in a range
  where neither HIT nor beam could fire, and only aggroed close.
- Fix: face the foe while strafing, melee range inside HIT, beam
  from 200, instant lock-on to whoever hurt them. Rampage-like.

v1.15.2 — GLOBE TURN 1 FULL TURN / MINUTE
- Idle rotation sped up from ~0.8 deg/s (7.5 min/turn, invisible)
  to exactly 6 deg/s. Pauses while touched.

v1.15.1 — D1-CONFIGURABLE ROAMERS
- Every CPU roamer tunable reads from the D1 config document:
  roamers section (enabled, count, maxPerCity, stay/travel/
  respawn, empty-city floor range, damage rate, birth DP spread,
  HP/regen, aggro, claim/report caps, travel shape, name pool,
  in-city AI) plus rules.maxPlayersPerCity / minEnterRecoveryPct
  and world timers. Defaults match v1.15.0 exactly; hard safety
  ceilings stay in code.
- Server (separate zip): run config-roamers-seed.sql once (pure
  SQL, seeds missing values only, never overwrites), paste the 12
  kaiju-roamers-api chunks (health 1.2.1). Tuning after that =
  SQL edit in D1, no Worker paste. kaiju-world-api/names untouched.

v1.15.0 — GLOBE PINCH ZOOM + SLOW TURN + ROAMER FLOOR
- Pinch/spread (wheel, +/- on desktop) zooms 0.72x whole planet
  (labels declutter) to 2.8x one region (pins spread), centred on
  fingers/cursor. Drag spins with inertia; pin tap still selects;
  a pinch starting on a pin does not select on lift.
- Idle Earth turn added (very slow at first; see v1.15.2/1.15.5).
- Roamer smashing an EMPTY city stops at a random 50-70% standing,
  re-rolled per visit (config roamers.emptyCityFloorMin/MaxPct).
  Permanent world needed roamers worker v1.2.0; local roamers same.

v1.14.0 — DISTANCE MIXING
- Opponent/world sounds mixed by distance + direction: big sounds
  (roar, beam, landmark fall, jet) full close, ~35% mid-city,
  ~12% dull rumble across the city, panned left/right. Medium
  sounds fade by ~3200 units, small by ~1500. Far = low-pass dull;
  BGM ducking scales with loudness where you stand. Own kaiju
  always full + centred; opponent stomps use their species sound;
  guests hear footsteps/charge/army/damage; flying wing loop
  fades and pans as it passes.

v1.13.1 — DAMAGE EXPLOSION + TITLE ROAR
- sfx/damage.mp3 replaced with approved low-volume explosion for
  every species when your kaiju takes damage.
- Title tap plays the Godzilla roar over the selection march and
  stays on selection. sfx/title-sting.mp3 removed (old GitHub copy
  is a harmless orphan). SW precaches roar + selection theme.

v1.13.0 — INTENSE AUDIO REDO
- Selection/Godzilla BGM = approved heavy march (108 BPM, 40s
  loops); Godzilla roar = real animal layers (CC0/public domain,
  no film sample); beam/hit/stomp/walk/damage approved set.
- Same recipe, original compositions, for world/globe theme and
  Ghidorah/Mecha/Gamera/Mothra/Kong themes, roars and attacks;
  new wing fly-loop; loudness matched. Sources in bgm/SOURCES.txt.
- Loader unchanged: lazy, crossfade, ducking, mute + background
  silence, synth fallback if a file fails.

v1.12.0 — RENDERED BGM/SFX FILES + TITLE TAP FIX
- bgm/ + sfx/ folders added (47 mp3, ~3.3MB): selection, world and
  per-kaiju themes (30-45s seamless loops, crossfade, ducking);
  roar/beam/hit/stomp per species + walk, fly-loop, damage,
  building-smash, landmark-fall, army, explosion, death, levelup,
  UI sounds. Lazy load + cache; synth fallback on failure.
- Title tap fixed: it used to flash selection and jump into the
  world map (trailing click hit the card underneath); now it stays
  on kaiju selection.

v1.11.2 — SHORT DP NUMBERS + ROAMER NAMES
- DP displays shortened everywhere: 82,629 -> 82.6K, 91,023 -> 91K,
  1,980,050 -> 1.98M; exact under 1,000. Display only.
- Players-tab roamer rows show full names (wrap, no cut-off) and
  no HP%.

v1.11.1 — 30-SECOND COOLDOWN + PULSING PILL
- Cooldown after leaving/dying/ejection cut from 60s to 30s for
  all (no travel time; entering instant once it ends). Per phone
  + per kaiju, timestamp-saved, mirrored in permanent-world attrs.
- Big pulsing tap-through countdown pill over the globe with
  progress bar and READY flash; countdown also on ENTER, card,
  Cities list, pins and status pill.
- A running 60s deadline from v1.11.0 is capped to 30s from its
  start. Config rules.cityCooldownSeconds=30; SQL only needed if
  the optional v1.11.0 SQL stored 60 (snippet in that release:
  store 30 + minimumGameVersion 1.11.1).

v1.11.0 — CITY COOLDOWN (NO CITY-HOPPING)
- Leaving/dying/ejection starts a cooldown (60s then, 30s now):
  wait on the globe, ENTER disabled for ANY city, countdown shown
  everywhere. Cannot be skipped by switching kaiju, reloading or
  restarting; closing the app inside a city counts as leaving;
  server remembers it in attrs; hosts reject guests on cooldown;
  failed entry does not start one; migration rejoin not blocked.
- Config rules.cityCooldownSeconds (0 = off). Optional SQL stored
  it + raised minimum version; game defaults work without SQL.

v1.10.0 — BRIGHT LAVA BANNER + ROAMER BIRTH DP
- Selection banner = bright lava design 2 artwork (readable at
  phone size); world map keeps no banner.
- Roamer DP rolls only at birth/rebirth: +/-30% of average DP of
  players ONLINE (one kaiju per phone), never rescaled after.
  Fixes: presence registers before the roamer tick; nobody online
  = birth waits (no leaderboard fallback); roamers never counted
  in the average. Existing roamers keep DP until reborn.
- Needed roamers worker v1.1.0 paste (separate server zip).

v1.9.6 — MUTE BELOW LEAVE + QUADRATIC LEVEL CURVE
- City mute button sits directly below Leave (top-right), synced
  with globe mute; EXIT pill/countdown shift to avoid overlap.
- Levels: total DP for level L = 50 x (L-1)^2, cap Lv 200
  (Lv10 4,050; Lv100 490,050; Lv200 1,980,050). Nobody's DP
  changes; levels/HP/damage/size/death loss recalculate from DP.
- One pure-SQL snippet stored progression.levelCurve, removed old
  dpBase/dpGrowth, raised minimumGameVersion to 1.9.6 (safe to
  re-run; game already correct before running it).

v1.9.5 — MUTE MOVED, LEAVE TOP-RIGHT, PLAY BUTTON WORKS
- LEAVE back in top-right; top row three equal boxes (HP, DP,
  Leave); mute small round button below, synced with globe.
- Whole kaiju card plays that kaiju (icon, name, green play);
  delete never triggers play.

v1.9.4 — CITY MUTE, COUNTDOWN FIT, 90% RULE, NO PLANES
- Mute button in city battle, synced both ways with globe mute.
- CITY DESTROYED banner wraps in portrait; compass/list step down.
- At 90% destroyed (<=10% standing) the 5:00 ejection countdown
  starts (config rules.destroyedCityStartPct, default 90, 0=off;
  optional SQL stored it explicitly).
- Travelling roamers show species emoji, never a plane.

v1.9.3 — BACKGROUND BGM FIX
- Switching app/hiding/unfocusing stops BGM scheduler, silences
  master gain and suspends audio immediately; returning resumes
  only if unlocked and unmuted. Stuck inputs cleared; no render
  catch-up burst. Host/shadow/presence timers keep running.

v1.9.2 — UI POLISH
- World map banner removed (globe gets the space); selection
  banner glow; kaiju icons ringed in their own colour; entering a
  city shows its landmark icon + name big in the centre; city HUD
  top boxes equal height, Leave bigger.

v1.9.1 — GHOST PRESENCE + ROAMERS FIX
- Leaving/dying/ejection clears your presence instantly (pin,
  card, Players show World map + real count; server was right,
  phone showed a stale snapshot).
- Roamers worker crash (missing name_key column) fixed in server
  package; names + main workers untouched.

v1.9.0 — CPU ROAMERS + UNIQUE NAMES (NEW SMALL WORKERS)
- kaiju-world-api stays untouched; two new small workers share
  the same D1: kaiju-names-api (unique-name check) and
  kaiju-roamers-api (CPU roamers). Create with those exact names,
  paste, bind same D1 as DB. Until deployed: name check says
  unavailable, local roamers roam instead. URLs in world-config.js.
- 7 wild CPU roamers roam forever, max 2/city, city holds 4 total
  (players + CPU). Born at +/-30% of online players' average DP,
  random species/colour/name, CPU badge everywhere, never ranked.
  Stay 5-10 min/city, glide to a nearby city (tap to follow),
  smash empty cities only to a floor, lock in and fight to the
  death if a player enters. Kill one: gain 20% of its DP; it
  kills you: it gains your 20% and becomes a nemesis. Reborn
  re-rolled after 10 min. HP regen +10%/min off-screen; enter at
  current HP. Local roamers in offline peer mode too.
- Unique names: live check while typing, taken blocked at create,
  case-insensitive, living roamer names count, existing duplicates
  grandfathered. (Tiny race: main worker create does not validate,
  so same-second same-name creates could both succeed.)
- Everyone should update: old-version hosts cannot simulate roamers.

v1.8.1 — DECLUTTERED GLOBE + HELP + UNIQUE NAMES
- Banner floats small over the globe; sections below tighter.
  Pins are dot + name + % (+ occupant mini-kaiju); landmark icon
  only on selected pin + city card.
- ? button (title + selection) opens the full explanation popup.
- Unique names needed worker v1.2.1 paste into kaiju-world-api
  (one paste, no SQL, duplicates grandfathered, delete frees the
  name; health must say 1.2.1). Before that, create still works
  with an honest "needs server update" note.

v1.8.0 — PAINTED KAIJU + CITY ICONS, IMAGES FOLDER
- Fierce SD lava-medallion icons for all 6 kaiju (colour = ring)
  and 20 square city landmark icons, used on cards, pins, lists,
  HUD. All images live in images/ (poster, banner, favicons,
  kaiju-<species>.jpg, city-<city>.jpg); config-only additions
  fall back to emoji until art exists.
- Delete old root image orphans from GitHub (title-poster.jpg,
  banner.jpg, favicon.*, apple-touch-icon.png, icon-*.png).

v1.7.0 — SHADOW HOST (HOT STANDBY)
- 2nd kaiju in a city is shadow host: guests connect to primary +
  shadow and send inputs to both; shadow keeps a live copy
  (buildings, HP, DP, countdown, army, positions).
- Host leaves/dies: one handover message, shadow promotes
  instantly, no reconnect. Host crash: 500ms heartbeat, silence
  detected ~1.4s, shadow promotes; next player becomes shadow.
- Epoch + sequence/event ids stop double damage/DP/toasts; newer
  epoch wins a split. Crown = host, moon = shadow in UI.
- Needs everyone on v1.7.0+; older kaiju in city = classic
  few-seconds handover. Solo = host only.

v1.6.1 — FAST KONG + MOTHRA, GLOW NOT RINGS
- Kong chest-beat: soft red glow, no rings (+25% attack, +22%
  speed). Hunched knuckle-walk; chest beat stands upright.
- Speed for HP: Godzilla 13000/185, Gamera 12000/162, Mecha
  11500/205, Ghidorah 9500/235, Kong 8200/255, Mothra 6800/285.
  Existing kaiju keep HP %.
- Mothra scale flies flat + fast; STOMP is a body slam (damage on
  impact, building damage unchanged = 2 stomps). Kong chunk flat
  + fast.
- One pure-SQL snippet updated Kong/Mothra HP/speed/trait in the
  live config (safe to re-run; check shows mothra 6800 285,
  kong 8200 255).

v1.6.0 — BORDERLESS INTERFACE
- Thick borders gone: soft glass surfaces, gentle shadows, one
  design system (deep purple/navy, lava orange + crystal blue),
  segmented tabs, slim bars, polished buttons, 44px colour dots.
  Purely visual; no gameplay/DP/city/server change.

v1.5.5 — LAVA BANNER
- Wide cracked-lava KAIJU WORLD banner on selection (and compact
  on globe then; removed from globe in v1.9.2). Precached by sw.js.

v1.5.4 — "FOUND ALL 1 KAIJU" FIX
- World really held 6 active kaiju; game lied when the kaiju-list
  request failed and it kept an old local copy.
- Fix: list retries 3x with 15s timeout, lost registration
  re-registers, selection says plainly when the list has not
  loaded and keeps retrying, "delete one" only when the full list
  really loaded and is full. Optional SQL cleanup removes already-
  deleted rows/orphan presence only (never active kaiju, does not
  free a slot by itself).

v1.5.3 — INVISIBLE KAIJU FIX
- Kaiju-list request had no cache-busting, so a stale 1-kaiju
  answer replayed forever and new cards vanished at the 6 cap.
- Fix: every world request cache-proof (no-store + cache-buster);
  every server kaiju becomes a visible card; self-heal reconcile;
  "already has 6" re-fetches and lists all, retries create if
  under cap; delete frees the slot; phone-only kaiju adopts its
  server record instead of duplicating.

v1.5.2 — 2ND KAIJU FIX + AGILE KONG (+ SQL FIX)
- Selection merge no longer drops new kaiju: server-confirmed show
  Permanent world, unconfirmed stay visible as phone-only/unsynced
  with reason and sync in background, no duplicates.
- Kong chest-beat red aura (later glow-only in v1.6.1), chunk
  flatter + faster, base speed raised (final stats in v1.6.1).
  Optional SQL set Kong speed in live config.
- SQL fix: old one-paste D1 SQL failed ("too many terms in
  compound SELECT", 21 UNION ALLs; nothing half-written). Same job
  split into 11 small steps (see v1.5.0), also in
  KaijuWorld-SQL-steps.txt. No game re-upload needed for that fix.

v1.5.1 — PAINTED TITLE POSTER
- Painted poster (lava logo, kaiju on mini globe with landmarks),
  slow zoom/pan, twinkles, TAP TO CONTINUE, version in corner,
  precached for offline; never replays on return from a city.
  Everything else v1.5.0; minimum version stayed 1.5.0.

v1.5.0 — SYDNEY + 20 CITIES + MOTHRA + KING KONG
- Melbourne removed (mix-up), Sydney in. 20 cities total; new:
  Sydney, Honolulu, Dubai, Buenos Aires, Cape Town, Mexico City,
  Singapore, each hand-authored with landmarks; older 13 unchanged.
- Mothra: hovers (tank shells 45% damage), wing-slap HIT, dive
  STOMP, poison scale cloud (damage over time + slow), chirp ROAR
  (stuns army, slows/stings kaiju), weak to HIT. Kong: grappler,
  double-fist HIT (biggest, swats flyers), building-chunk throw
  (no beam), chest-beat ROAR buff. Both: cards, icons, sync,
  roars, themes; normal building = 2 stomps for everyone.
- Destroyed-city countdown + rebuilding gate (below 25% rebuilt
  cannot enter) are config values; minimum version raised to 1.5.0.
- One-time D1 SQL, 11 small steps in order (D1 console, one paste
  at a time, safe to re-run, restart from STEP 1 if interrupted;
  existing kaiju/DP/damage/config untouched; full SQL in
  KaijuWorld-SQL-steps.txt and the v1.15.4 README):
  STEP 1 remove Melbourne + tidy lists; STEPS 2-6 register the 20
  cities (4 per step); STEPS 7-9 register 6 species (2 per step);
  STEP 10 rules (5-min countdown, 25% gate) + min version 1.5.0;
  STEP 11 read-only check (expect 20 cities, 6 species, min 1.5.0).
  Until run, new cities/kaiju play peer-to-peer but the permanent
  world does not remember their damage/occupants/DP.

==================================================================
HOW IT WORKS
==================================================================
- Game: https://ahneth.github.io/KaijuWorld (GitHub Pages, HTTPS).
- Permanent world (kaiju, DP, HP, city damage, config, presence):
  Cloudflare Workers + D1 — kaiju-world-api (main, do not paste
  over casually), kaiju-names-api, kaiju-roamers-api, sharing one
  D1 database. Health: <worker>.kneth-vpn.workers.dev/api/health.
- Everything tunable lives in one nested JSON config document in
  D1 (deep-merge; unknown sections preserved). Tuning = SQL edit.
- City fighting/movement/beams travel directly between phones
  (PeerJS): first entrant hosts, second is shadow host. Anyone
  with the link can join; no account/password.
- Kaiju are tied to the phone: selection at startup, back-to-
  selection from the globe, create/delete, max 6 per phone.
- Cities regenerate only while empty (full damage in 30 min);
  90%-destroyed starts a 5-min ejection countdown; entry blocked
  below 25% rebuilt. Death loses 20% DP to the killer. Leaderboard
  by DP; CPU roamers never rank. Max 4 kaiju per city incl. CPU.
- No tokens or passwords live in the game files — never add any.
- Deploy order for game-only releases: upload root code files,
  skip images//bgm//sfx/ unless the release says they changed.
  ONE zip per release: game root code + workers/ + SQL together
  in the same package when a release changes them (pure-SQL
  files copy-all-and-run in D1; worker.js uploads auto-deploy).

AUTO-UPDATE
- sw.js is network-first with offline fallback; bump its VERSION
  with every release (matches ?v= strings in index.html). After
  uploading, installed copies pick up the new version on next
  launch; if one is stuck, refresh once in a Chrome tab.
