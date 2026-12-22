/* Kaiju World — permanent world addresses (v1.16.0).
   FOUR workers, ONE shared D1 database:
   - KAIJU_WORLD_API: original kaiju-world-api worker (kaiju, DP,
     cities, leaderboard, JSON config). Untouched at v1.2.0.
   - KAIJU_NAMES_API: tiny kaiju-names-api worker
     (unique-name check only, reads the shared kaiju table).
   - KAIJU_ROAMERS_API: kaiju-roamers-api worker
     (CPU roamers only, same D1 bound as DB).
   - KAIJU_PRESENCE_API: NEW kaiju-presence-api worker (v1.16.0):
     login handshake + session lease (heartbeat 10s, inactive
     30s, offline 90s), one-instance lock with takeover/kick,
     authoritative roster, session-tied city host claims.
   FAIL-CLOSED: if the presence lease cannot be confirmed, a
   permanent kaiju does NOT play/save in the permanent world —
   the game shows ALONE and offers a separate offline sandbox
   whose progress is never saved or merged. Names/roamers still
   fall back on their own; the main worker alone is not enough
   to save permanent progress any more. */
window.KAIJU_WORLD_API = "https://kaiju-world-api.kneth-vpn.workers.dev";
window.KAIJU_NAMES_API = "https://kaiju-names-api.kneth-vpn.workers.dev";
window.KAIJU_ROAMERS_API = "https://kaiju-roamers-api.kneth-vpn.workers.dev";
window.KAIJU_PRESENCE_API = "https://kaiju-presence-api.kneth-vpn.workers.dev";
