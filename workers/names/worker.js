/* kaiju-names-api v1.0.0 - paste ALL of this file into the
kaiju-names-api Worker (Hello World template), bind the SAME
D1 database as kaiju-world-api with binding name DB, Deploy.
Do NOT touch kaiju-world-api. Zero-indent on purpose:
the dashboard editor auto-indent mangles indented code. */
var u="1.0.0";function p(e){let t=e.headers.get("Origin"),n={"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, X-Device-Id, X-Device-Secret, X-Game-Version","Access-Control-Max-Age":"86400",Vary:"Origin"};
if(t&&(t==="https://ahneth.github.io"||t==="null"||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(t)))n["Access-Control-Allow-Origin"]=t;return n}function f(e,t,n){return new Response(JSON.stringify(n),{status:t,headers:Object.assign({"Content-Type":"application/json"},p(e))})}var l=(e,t)=>f(e,200,Object.assign({ok:!0,version:"1.0.0",serverTime:Date.now()},t||{})),i=(e,t,n,o)=>f(e,t,Object.assign({ok:!1,version:"1.0.0",error:n},o||{}));
var m=(e)=>String(e||"").trim().replace(/\s+/g," ").toLowerCase();var s=null;function d(e){if(s)return s;return s=(async()=>{let n=((await e.DB.prepare("PRAGMA table_info(kaiju)").all()).results||[]).map((a)=>a.name);
if(!n.length)return;if(!n.includes("name_key"))await e.DB.prepare("ALTER TABLE kaiju ADD COLUMN name_key TEXT").run();await e.DB.prepare("CREATE INDEX IF NOT EXISTS idx_kaiju_name_key ON kaiju(name_key)").run();
let o=(await e.DB.prepare(`SELECT id, name, name_key FROM kaiju WHERE deleted_at IS NULL
ORDER BY created_at ASC, id ASC`).all()).results||[],r=new Set(o.map((a)=>a.name_key).filter(Boolean));
for(let a of o){let c=m(a.name);if(!c||a.name_key||r.has(c))continue;r.add(c),await e.DB.prepare("UPDATE kaiju SET name_key = ? WHERE id = ?").bind(c,a.id).run()}})().catch((t)=>{throw s=null,t}),s}async function h(e,t){let n=m(t);
if(!n)return null;let o=await e.DB.prepare(`SELECT id, name FROM kaiju WHERE deleted_at IS NULL
AND (name_key = ? OR lower(trim(name)) = ?) LIMIT 1`).bind(n,n).first();
if(o)return{name:o.name,cpu:!1};try{let r=await e.DB.prepare(`SELECT id, name FROM roamers WHERE state <> 'dead'
AND (name_key = ? OR lower(trim(name)) = ?) LIMIT 1`).bind(n,n).first();
if(r)return{name:r.name,cpu:!0}}catch(r){}return null}function y(e){let t=String(e||"").trim().replace(/\s+/g," ");if(t.length<1||t.length>16)return null;return t}var S={async fetch(e,t){let n=new URL(e.url),o=n.pathname.replace(/\/+$/,"")||"/";
try{if(e.method==="OPTIONS")return new Response(null,{status:204,headers:p(e)});if(!t.DB)return i(e,500,"D1 binding DB is missing");if(o==="/api/health"||o==="/")return l(e,{service:"kaiju-names-api",version:u,features:["name-check"]});
if(o==="/api/name-check"){if(e.method!=="GET")return i(e,405,"method not allowed");let r=y(n.searchParams.get("name"));if(!r)return l(e,{valid:!1,available:!1,taken:!1,error:"name must be 1-16 characters"});
await d(t);let a=await h(t,r);return l(e,{valid:!0,name:r,available:!a,taken:!!a,takenByCpu:!!(a&&a.cpu)})}return i(e,404,"unknown endpoint")}catch(r){return i(e,500,"server error: "+(r&&r.message?r.message:"unknown"))}}};
export{S as default};
