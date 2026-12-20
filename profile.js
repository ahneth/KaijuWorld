/* Kaiju World v1.0.3 — profile.js: colours, DP/levels, save, city recovery maths */
"use strict";
const KW_VERSION='1.0.3';
const COLOURS=[
 {id:'white',name:'White',hex:'#f5f5f5'},{id:'grey',name:'Grey',hex:'#8d949c'},
 {id:'black',name:'Black',hex:'#33373d'},{id:'red',name:'Red',hex:'#e53935'},
 {id:'pink',name:'Pink',hex:'#f48fb1'},{id:'orange',name:'Orange',hex:'#fb8c00'},
 {id:'yellow',name:'Yellow',hex:'#fdd835'},{id:'green',name:'Green',hex:'#43a047'},
 {id:'mint',name:'Mint',hex:'#7fe3b1'},{id:'teal',name:'Teal',hex:'#00897b'},
 {id:'blue',name:'Blue',hex:'#1e88e5'},{id:'navy',name:'Navy',hex:'#283593'},
 {id:'purple',name:'Purple',hex:'#8e24aa'},{id:'brown',name:'Brown',hex:'#795548'},
 {id:'gold',name:'Gold',hex:'#d4a017'},{id:'silver',name:'Silver',hex:'#c0c8ce'}];
const colourById=id=>COLOURS.find(c=>c.id===id)||COLOURS[1];
/* city pins at their true places on the 3D globe (v1.0.3) */
const CITY_LATLON={
 sf:{lat:37.77,lon:-122.42},nyc:{lat:40.71,lon:-74.01},
 london:{lat:51.51,lon:-0.13},paris:{lat:48.85,lon:2.35},
 hk:{lat:22.32,lon:114.17},tokyo:{lat:35.68,lon:139.69}};
const CITY_KEYS=Object.keys(CITY_LATLON);
/* ---- DP / levels: DP to go L -> L+1 is round(100 * 1.55^(L-1)).
   Level cap 200 (v1.0.3). Size grows only 0.5% per level, so a
   Lv200 kaiju is 1 + 0.005*199 = 1.995x its Lv1 size. HP/damage
   bonuses stay modest across 200 levels: HP +0.75%/level capped
   at 2.5x, damage +0.5%/level capped at 2.0x (both reached only
   near the cap). ---- */
const LEVEL_CAP=200;
const dpStep=L=>Math.round(100*Math.pow(1.55,L-1));
const DP_TABLE=[0,0]; /* DP_TABLE[L] = total DP needed to reach level L */
for(let L=2;L<=LEVEL_CAP+1;L++)DP_TABLE[L]=DP_TABLE[L-1]+dpStep(L-1);
function dpForLevel(L){return DP_TABLE[clamp(L,1,LEVEL_CAP+1)];}
function levelFromDP(dp){
  let lo=1,hi=LEVEL_CAP;
  while(lo<hi){const mid=(lo+hi+1)>>1;
    if(dp>=DP_TABLE[mid])lo=mid;else hi=mid-1;}
  return lo;
}
function levelProgress(dp){
  const L=levelFromDP(dp),base=dpForLevel(L);
  if(L>=LEVEL_CAP)return{level:L,into:dp-base,need:Math.max(1,dp-base),frac:1,nextAt:base,max:true};
  const next=dpForLevel(L+1);
  return{level:L,into:dp-base,need:next-base,frac:clamp((dp-base)/(next-base),0,1),nextAt:next,max:false};
}
const sizeScaleForLevel=L=>1+0.005*(clamp(L,1,LEVEL_CAP)-1);
const hpMulForLevel=L=>Math.min(2.5,1+0.0075*(clamp(L,1,LEVEL_CAP)-1));
const dmgMulForLevel=L=>Math.min(2.0,1+0.005*(clamp(L,1,LEVEL_CAP)-1));
const deathLoss=dp=>Math.floor(dp*0.20);
/* ---- profile save (localStorage on this device) ---- */
const PROFILE_KEY='kaiju-world-profile-v1',CITIES_KEY='kaiju-world-cities-v1';
function loadProfile(){
  try{const p=JSON.parse(localStorage.getItem(PROFILE_KEY)||'null');
    if(p&&p.id&&p.name&&KAIJU[p.species]){p.dp=Math.max(0,Math.floor(p.dp||0));return p;}
  }catch(e){}
  return null;
}
function saveProfile(p){try{localStorage.setItem(PROFILE_KEY,JSON.stringify(p));}catch(e){}}
function newProfile(name,species,colour){
  return{id:'k'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),
    name:String(name||'Kaiju').slice(0,16),species,colour,dp:0,
    worldPos:{x:.74,y:.52},createdAt:Date.now()};
}
/* ---- city recovery state ----
   state: {recoveryBase (0-100 standing % when it became empty, or live % while
   occupied), emptySince (ms epoch or null while occupied), occupantCount,
   hostName, updatedAt}. While empty, recovery rises 100 points per 30 min. */
const RECOVERY_FULL_MS=30*60*1000;
function recoveryNow(st,now){
  if(!st)return 100;
  now=now||Date.now();
  if(st.emptySince==null||st.occupantCount>0)return clamp(st.recoveryBase==null?100:st.recoveryBase,0,100);
  const gained=(now-st.emptySince)/RECOVERY_FULL_MS*100;
  return clamp((st.recoveryBase||0)+gained,0,100);
}
function loadCityCache(){
  try{return JSON.parse(localStorage.getItem(CITIES_KEY)||'{}')||{};}catch(e){return{};}
}
function saveCityCache(cities){try{localStorage.setItem(CITIES_KEY,JSON.stringify(cities));}catch(e){}}
/* merge by newest updatedAt; returns true if changed */
function mergeCityState(cities,key,st){
  if(!st||!CITIES[key])return false;
  const cur=cities[key];
  if(!cur||(st.updatedAt||0)>=(cur.updatedAt||0)){cities[key]=st;return true;}
  return false;
}
/* deterministic seed per city so every player builds the identical city */
function citySeed(key){
  let h=2166136261;const s='kaiju-world-v1-'+key;
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}
  return h>>>0;
}
