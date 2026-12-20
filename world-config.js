/* Kaiju World — permanent world addresses (v1.11.2).
   THREE workers, ONE shared D1 database:
   - KAIJU_WORLD_API: original kaiju-world-api worker (kaiju, DP,
     cities, presence, hosts, leaderboard, JSON config).
     Untouched at v1.2.0 — do not update it for these features.
   - KAIJU_NAMES_API: NEW tiny kaiju-names-api worker
     (unique-name check only, reads the shared kaiju table).
   - KAIJU_ROAMERS_API: NEW kaiju-roamers-api worker
     (CPU roamers only, same D1 bound as DB).
   Each falls back gracefully on its own: names down = check
   unavailable; roamers down = local roamers; main down =
   offline peer mode. */
window.KAIJU_WORLD_API = "https://kaiju-world-api.kneth-vpn.workers.dev";
window.KAIJU_NAMES_API = "https://kaiju-names-api.kneth-vpn.workers.dev";
window.KAIJU_ROAMERS_API = "https://kaiju-roamers-api.kneth-vpn.workers.dev";
