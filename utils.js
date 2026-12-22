/* Kaiju World v1.11.2 — utils.js: helpers */
"use strict";
addEventListener('error',e=>{const d=document.getElementById('err');d.style.display='block';d.textContent='⚠️ '+(e.message||'error');});
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
let seededRng=null; /* set while building a multiplayer city so every player gets the identical arena */
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const srand=()=>seededRng?seededRng():Math.random();
const rnd=(a,b)=>a+srand()*(b-a), irnd=(a,b)=>Math.floor(rnd(a,b+1));
const dist2=(x1,y1,x2,y2)=>{const dx=x2-x1,dy=y2-y1;return dx*dx+dy*dy;};
function angLerp(a,b,t){let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+d*clamp(t,0,1);}
const escHtml=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* v1.11.2 short DP display: exact under 1,000, then K (thousands,
   1 decimal) / M (millions, 2 decimals), trailing .0 trimmed —
   82,629 -> 82.6K, 91,023 -> 91K, 1,421 -> 1.4K,
   1,980,050 -> 1.98M. Display only; real DP never changes. */
function fmtDP(n){
  n=Math.round(Number(n)||0);
  const a=Math.abs(n),trim=v=>v.replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'');
  if(a<1000)return String(n);
  if(a<999950)return trim((n/1000).toFixed(1))+'K';
  return trim((n/1000000).toFixed(2))+'M';
}
/* v1.18.2 safe disposal: a mesh material can be an ARRAY (the
   city land plate uses [landMat,shoreMat]) — then material.map
   is Array.prototype.map, a function with no .dispose, and
   o.material.map.dispose() threw "is not a function" on city
   entry (reported for Mecha/Gamera). Always go through these. */
function disposeMapSafe(mat,keep){
  const mats=Array.isArray(mat)?mat:[mat];
  for(const m of mats)
    if(m&&m.map&&m.map!==keep&&typeof m.map.dispose==='function')
      m.map.dispose();
}
function disposeSafe(obj,opts){
  if(!obj)return;
  if(obj.geometry&&typeof obj.geometry.dispose==='function')
    obj.geometry.dispose();
  const mats=Array.isArray(obj.material)?obj.material:[obj.material];
  for(const m of mats){
    if(!m)continue;
    if(!opts||opts.map!==false)disposeMapSafe(m,opts&&opts.keepMap);
    if(typeof m.dispose==='function')m.dispose();
  }
}
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
