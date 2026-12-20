/* Kaiju World — permanent world address (v1.7.0).
   The Cloudflare Worker is deployed and live; the game talks to it
   for kaiju/DP, city damage, presence, city hosts and the all-time
   leaderboard, and the flexible JSON config (/api/config) that
   defines species, cities, colours and rules. If it is ever
   unreachable, the game falls back to offline peer mode with
   built-in defaults and still works. */
window.KAIJU_WORLD_API = "https://kaiju-world-api.kneth-vpn.workers.dev";
