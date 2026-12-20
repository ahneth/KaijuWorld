KAIJU WORLD v1.0.0
==================
Upload ALL files in this zip flat (same folder) to GitHub Pages / your web
server over HTTPS. Open index.html. No server of your own is needed:
players connect directly to each other (PeerJS Cloud is only the phone
book that introduces them).

HOW IT WORKS
- Create a kaiju (name, 1 of 4 species, 1 of 16 colours) or continue your
  saved kaiju. Your kaiju + DP are saved on your device (localStorage).
- Roam the world map. Tap a city pin (or walk to it) and press ENTER.
- First player into a city is the city HOST. If the host leaves, the next
  player becomes host automatically. Max 8 kaiju per city.
- Smash buildings / landmarks / army for Destruction Points (DP).
  DP levels you up (each level needs much more DP) and you grow bigger.
- Killed by another kaiju? You lose 20% of your DP, the killer gains it.
  Killed by the army? The 20% is lost to nobody. You respawn on the map.
- Cities rebuild only while EMPTY: full repairs take 30 minutes.
  The green bar on the map shows % standing. You can enter below 100% -
  only that % of buildings/landmarks will be standing.
- Leaderboard (by DP) + active players are on the world map.
  The board shows players online now. If nobody is online, the world
  starts fresh next time (your device remembers city damage). A forever
  leaderboard would need a small registry server later.

AUTO-UPDATE
sw.js checks for a new version on launch and when the app comes back to
the front, so installed copies update themselves after you upload a new
release (keep the same filenames, they overwrite cleanly).
