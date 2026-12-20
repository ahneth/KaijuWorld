KAIJU WORLD v1.0.3
==================
Upload ALL files in this zip flat (same folder) to GitHub Pages / your web
server over HTTPS. Open index.html. No server of your own is needed:
players connect directly to each other (PeerJS Cloud is only the phone
book that introduces them).

WHAT'S NEW IN v1.0.3
- TITLE PAGE: the game now opens on a title poster like Kaiju Rampage —
  the top curve of the globe fills the lower screen with all four kaiju
  posed fighting on top of it (Godzilla beaming, Mecha swinging,
  Ghidorah roaring, Gamera spinning) among little city silhouettes.
  It breathes a little (bobbing kaiju, drifting clouds, twinkling
  stars, pulsing TAP TO CONTINUE). Tap to continue: that tap unlocks
  the roar + theme music, then you create/continue your kaiju.
  Coming back from a city never replays the title.
- 3D GLOBE WORLD MAP: the flat map is gone. Spin the globe by dragging
  (it keeps spinning with inertia, tilts a little, and slowly
  auto-rotates when idle). The six cities sit at their real places:
  San Francisco, New York, London, Paris, Hong Kong, Tokyo. Pins on
  the far side of the planet hide until you spin them round. Tap a pin
  (or a city in the list) and the globe eases round to face it; the
  city card shows % standing, who is inside, and ENTER.
- MINI KAIJU ICONS: every player inside a city shows as a mini kaiju
  icon on that city's pin — their species shape in their chosen
  colour — so you can see WHO is in there at a glance. The city card
  and city list show the same icons with names and levels. They update
  live as players enter and leave.
- MAX 4 PLAYERS PER CITY (was 8) for now, while we stress test. The
  card shows x/4; a full city says FULL 4/4 and ENTER is disabled, and
  the city host turns a 5th joiner away with a clear "city is full"
  message back on the globe.
- Leaving a city (or dying) returns you to the globe facing that city.
- Everything else is unchanged from the last version: huge 3x cities, 2-stomp
  buildings, 3100 HP landmarks worth 300 DP, PlayStation diamond
  buttons (BEAM top, HIT left, ROAR right, STOMP bottom), leave only
  at the glowing city edge, 0.5% growth per level, cap Lv200, GODZZZ.

HOW IT WORKS
- Tap the title, then create a kaiju (name, 1 of 4 species, 1 of 16
  colours) or continue your saved kaiju. Your kaiju + DP are saved on
  your device (localStorage).
- Spin the globe, tap a city pin, press ENTER. First player into a
  city is the city HOST. If the host leaves, the next player becomes
  host automatically. Max 4 kaiju per city.
- In-city controls are the Kaiju Rampage controls: joystick bottom-left,
  BEAM / HIT / ROAR / STOMP diamond buttons bottom-right, drag to look
  around. Tap BEAM for a quick blast, HOLD to charge Lv1-Lv3-FULL.
- STOMP crushes buildings and landmarks but only tickles kaiju.
  HIT does big damage to kaiju and swats jets/helicopters from the sky,
  but barely scratches buildings. Godzilla/Mecha swing their arms,
  Ghidorah whips its three heads, Gamera headbutts.
- Kaiju HP is Rampage battle HP (Godzilla 13000, Ghidorah 9500,
  Mecha 11500, Gamera 12000) plus a level bonus.
- Smash buildings / landmarks / army for Destruction Points (DP).
  DP levels you up (each level needs much more DP, cap Lv200) and you
  grow 0.5% bigger per level.
- Killed by another kaiju? You lose 20% of your DP, the killer gains it.
  Killed by the army? The 20% is lost to nobody. You respawn on the globe.
- Cities rebuild only while EMPTY: full repairs take 30 minutes.
  The green bar shows % standing. You can enter below 100% - only that
  % of buildings/landmarks will be standing.
- Leaderboard (by DP) + active players are beside the globe.
  The board shows players online now. If nobody is online, the world
  starts fresh next time (your device remembers city damage). A forever
  leaderboard would need a small registry server later.

AUTO-UPDATE
sw.js checks for a new version on launch and when the app comes back to
the front, so installed copies update themselves after you upload a new
release (keep the same filenames, they overwrite cleanly).
