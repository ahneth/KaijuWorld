/* Kaiju World v1.17.0 — app.js: title poster, globe, city game
   (v1.17.0 PROTOTYPE sculpted 3D Godzilla mesh + city HUD
   3D/OLD toggle + FPS/triangle readout, Godzilla only;
   v1.16.4 sea/land z-fighting flicker fix: spread landscape
   plates, extruded shoreline, tighter camera depth range;
   v1.16.3 roamer birth = level-spread tiers, Min from kaiju
   active in the last 3 days, Max from ALL player kaiju,
   1 weak / 3 medium / 2 medium-high / 1 high; existing
   roamers unchanged;
   v1.16.0 presence lease + one-instance lock + fail-closed ALONE
   sandbox + diagnostics + TURN-relay join retry;
   v1.15.10 wading kaiju (max 25% submerged) + wakes + land-only tanks;
   v1.15.9 chunky 3D buttons + city pinch/wheel zoom + swipe pitch;
   v1.15.7 roamer-only entry fix + no edge banner + entering progress/cancel;
   v1.15.6 random corner city entry for players + CPU roamers;
    v1.15.0 globe pinch/wheel zoom + very slow idle turn;
    v1.14.0 distance mixing: opponent/world SFX mixed by distance)
   (host-authoritative + shadow host hot standby, CPU roamers) */
"use strict";
const $=id=>document.getElementById(id);
const KW={profile:null,screen:'title',cities:loadCityCache(),roster:[],board:[],roamers:[],localRoamers:null,roamerTimer:null,
  selectedCity:'hk',muted:false,selSpecies:'godzilla',selColour:'grey',
  peerStatus:'',peerOpts:{},deleteTarget:null,createBusy:false,worldTimer:null,cityDetailOpen:false,
  lastEntryCorners:{},
  /* v1.16.0 presence lease / fail-closed sandbox */
  sandbox:false,joinFailure:null,leaseSnapshot:null,
  pendingSessionProfile:null,sessionModalMode:null,
  leaseLostAt:0,lastJoinError:null,resumeGate:false,bgAt:0,bgCityKey:null,resumePromise:null};
let CS=null; /* city session */
let enterSeq=0; /* v1.15.7: cancels an in-flight city entry */
/* v1.15.0: a pinch that starts/ends on a city pin must not also
   select that city when the fingers lift */
let globePinchEndedAt=0;
const globePinchSuppressClick=()=>performance.now()-globePinchEndedAt<450;
/* v1.15.9 city camera: pinch/spread or wheel zooms, one-finger
   swipe up/down on the empty city view tilts the viewing angle
   (pitch). Zoom + pitch targets ease smoothly in renderCity and
   live at module level, so they persist for the whole session —
   leaving and re-entering a city keeps your camera. */
const CITY_CAM_ZOOM_MIN=.55,CITY_CAM_ZOOM_MAX=2;
const CITY_CAM_PITCH_MIN=.32,CITY_CAM_PITCH_MAX=1,CITY_CAM_PITCH_DEF=.63;
let cityCamZoom=1,cityCamZoomTarget=1;
let cityCamPitch=CITY_CAM_PITCH_DEF,cityCamPitchTarget=CITY_CAM_PITCH_DEF;
const cityCamZoomTo=z=>{
  cityCamZoomTarget=clamp(z,CITY_CAM_ZOOM_MIN,CITY_CAM_ZOOM_MAX);
  return cityCamZoomTarget;};
const cityCamPitchTo=p=>{
  cityCamPitchTarget=clamp(p,CITY_CAM_PITCH_MIN,CITY_CAM_PITCH_MAX);
  return cityCamPitchTarget;};
/* MAX_CITY_PLAYERS, HIT_*, STOMP_CD, CHARGE_TIME and BEAM_MIN_COST are
   config-driven globals defined in profile.js and refreshed whenever
   /api/config is applied. Defaults match v1.1.1 balance exactly. */
const cfgPath=(path,fallback)=>{
  let cur=WORLD_CONFIG;
  for(const key of path.split('.')){
    if(!cur||typeof cur!=='object'||!(key in cur))return fallback;
    cur=cur[key];
  }
  return cur==null?fallback:cur;
};
const cfgN=(path,fallback,min,max)=>{
  const n=Number(cfgPath(path,fallback));
  return Number.isFinite(n)?clamp(n,min==null?-1e12:min,max==null?1e12:max):fallback;
};
const energyMax=()=>cfgN('combat.beam.energyMax',100,1,10000);
/* ---- v1.8.1 painted icons (images/ folder) ----
   IMG base is derived from the banner <img> so the same code works
   in the flat package (images/) and the Muse space (assets/images/).
   Unknown/config species or cities fall back to their emoji. */
const IMG_BASE=(()=>{const b=document.querySelector('.kw-banner');
  if(b){const s=b.getAttribute('src')||'';const i=s.lastIndexOf('/');
    if(i>=0)return s.slice(0,i+1);}return 'images/';})();
const KAIJU_ICONS={godzilla:1,ghidorah:1,mecha:1,gamera:1,mothra:1,kong:1};
const CITY_ICONS={nyc:1,tokyo:1,hk:1,paris:1,london:1,sf:1,cairo:1,rio:1,delhi:1,
  seoul:1,beijing:1,moscow:1,rome:1,sydney:1,honolulu:1,dubai:1,buenosaires:1,
  capetown:1,mexicocity:1,singapore:1};
const kaijuIconSrc=sp=>KAIJU_ICONS[sp]?IMG_BASE+'kaiju-'+sp+'.jpg?v=1.15.8':null;
const cityIconSrc=key=>CITY_ICONS[key]?IMG_BASE+'city-'+key+'.jpg?v=1.15.8':null;
function iconImg(src,alt,cls){
  const img=document.createElement('img');
  img.src=src;img.alt=alt||'';img.className=cls||'kw-icon';
  img.loading='lazy';img.decoding='async';img.draggable=false;
  return img;
}
/* fill a fixed box (my-kaiju / delete / city card) with an icon image,
   or the emoji fallback for config-only species/cities */
function setIconBox(el,src,fallbackEmoji,alt){
  if(!el)return;el.innerHTML='';
  if(src)el.appendChild(iconImg(src,alt,'kw-icon-fill'));
  else el.textContent=fallbackEmoji||'';
}
function cityIconEl(key,cls){
  const src=cityIconSrc(key);
  if(src)return iconImg(src,cityDef(key).name+' icon',cls||'city-icon');
  const s=document.createElement('span');s.className=(cls||'city-icon')+' icon-fallback';
  s.textContent=cityDef(key).emoji;return s;
}
const chargePowOf=p=>p.charging?clamp(Math.min(
  p.chargeT/CHARGE_TIME,(p.chargeStartEn||0)/energyMax()),0,1):0;
function chargeTier(pow){
  const thresholds=cfgPath('combat.beam.tierThresholds',[.34,.67,.99]);
  let tier=1;
  for(const t of thresholds)if(pow>=t)tier++;
  return tier;
}
const tierLabel=tier=>{
  const thresholds=cfgPath('combat.beam.tierThresholds',[.34,.67,.99]);
  return tier>thresholds.length?'FULL!':'Lv'+tier;
};
const TIER_LABEL=['','Lv1','Lv2','Lv3','FULL!'];
function cooldownFor(species,kind){
  const def=speciesDef(species),cfg=def.config||{};
  const cds=cfg.cooldowns||{};
  if(kind==='hit')return cfgNum(cds.hitSec,HIT_CD,0,60);
  if(kind==='stomp')return cfgNum(cds.stompSec,STOMP_CD,0,60);
  return def.specialCd||8;
}
function addShake(n){if(CS)CS.shake=Math.min(30,(CS.shake||0)+n*(REDUCED?.3:1));}
function shakeNear(x,y,amt){
  if(!CS||!CS.me)return;
  const d=Math.hypot(x-CS.me.x,y-CS.me.y);
  if(d<1100)addShake(amt*(1-d/1400));
}

/* ================= DP / profile ================= */
function myLevel(){return levelFromDP(KW.profile.dp);}
function addDP(amount,reason,x,y){
  if(!amount)return;
  const before=myLevel();
  KW.profile.dp=Math.max(0,KW.profile.dp+amount);
  /* FAIL-CLOSED: permanent DP is only persisted locally while the
     presence lease is confirmed; unconfirmed gains are rolled
     back on kick/lease loss and never merged. Sandbox DP is
     never saved at all (saveProfile guard). */
  if(KW.profile.sandbox||leaseConfirmed())saveProfile(KW.profile);
  const after=myLevel();
  if(x!=null)floater(x,240,y,(amount>0?'+':'')+fmtDP(amount)+' DP',amount>0?'#ffd23f':'#ff8a80',26);
  if(after>before){
    showBanner('⭐ LEVEL '+after+'! ⭐\nYou grew bigger!');
    try{SFX.level();SFX.roar(KW.profile.species,1);}catch(e){}
    if(CS&&CS.me){burst(CS.me.x,180,CS.me.y,70,['#ffd23f','#ffffff','#69f0ae'],420,1.4,380);
      spawnRing(CS.me.x,6,CS.me.y,340,'#ffd23f',false);}
  }else if(after<before){
    showBanner('💔 Level dropped to '+after);
  }
  refreshMyCard();refreshHudDp();
  if(CS&&KW.profile)refreshHudName();
  Presence.update();
}
function refreshMyCard(){
  if(!KW.profile)return;
  const p=KW.profile,prog=levelProgress(p.dp),col=colourById(p.colour);
  document.documentElement.style.setProperty('--my-colour',col.hex);
  setIconBox($('my-emoji'),kaijuIconSrc(p.species),speciesDef(p.species).emoji,p.name);
  $('my-emoji').style.boxShadow='0 0 0 4px '+col.hex+',0 0 0 6px rgba(255,255,255,.9),0 0 16px '+col.hex+',0 6px 16px rgba(0,0,0,.35)';
  $('my-name').textContent=p.name;
  $('my-level').textContent=prog.max?'Lv '+LEVEL_CAP+' MAX':'Lv '+prog.level;
  $('my-dp-fill').style.width=(prog.frac*100)+'%';
  $('my-dp-text').textContent=fmtDP(p.dp)+' DP · '+(prog.max?'MAX LEVEL! ⭐':fmtDP(prog.need-prog.into)+' to Lv '+(prog.level+1));
  refreshMyHp();
}
function refreshMyHp(){
  if(!KW.profile)return;
  const pct=hpPctNow(KW.profile);
  const fill=$('my-hp-fill'),txt=$('my-hp-text');
  if(fill){fill.style.width=pct+'%';fill.classList.toggle('low',pct<30);}
  if(txt)txt.textContent=hpHintText(pct);
}
function refreshHudDp(){
  if(!KW.profile)return;
  const lv=myLevel();
  $('hud-level').textContent=lv>=LEVEL_CAP?'Lv '+LEVEL_CAP+' MAX':'Lv '+lv;
  $('hud-dp').textContent=fmtDP(KW.profile.dp)+' DP';
}
let toastTimer=null,bannerTimer=null;
function showToast(txt,ms){
  const t=$('toast');t.textContent=txt;t.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,ms||3400);
}
function showBanner(txt,ms){
  const b=$('big-banner');b.textContent=txt;b.hidden=false;
  clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>b.hidden=true,ms||2800);
}
function setLoading(txt,cityKey){
  $('loading').hidden=!txt;
  if(!txt)return;
  $('loading-text').textContent=txt;
  const box=$('loading-icon'),nm=$('loading-city-name');
  if(cityKey){
    setIconBox(box,cityIconSrc(cityKey),cityDef(cityKey).emoji,cityDef(cityKey).name);
    nm.textContent=cityDef(cityKey).name;
  }else{box.innerHTML='';nm.textContent='';}
}

/* ================= KAIJU SELECTION =================
   Many kaiju per phone (config max, default 6), tied to this phone. When the
   permanent world API answers, the server list is the truth and
   the local cache mirrors it; kaiju made while it is unreachable
   stay "this phone only" and still play in peer mode. */
function refreshLiveopsBanner(){
  const banner=$('liveops-banner');if(!banner)return;
  const live=WORLD_CONFIG.liveops;
  const block=liveopsBlockReason('');
  const text=block||live.announcement||'';
  banner.textContent=text;
  banner.hidden=!text;
  banner.classList.toggle('maintenance',!!live.maintenanceMode||!!block);
}
function refreshConfigUI(){
  if(!CITY_KEYS.includes(KW.selectedCity))KW.selectedCity=CITY_KEYS[0]||'hk';
  if(!SPECIES_ORDER.includes(KW.selSpecies))KW.selSpecies=SPECIES_ORDER[0]||'godzilla';
  if(!COLOUR_ORDER.includes(KW.selColour))KW.selColour=COLOUR_ORDER[0]||'grey';
  const input=$('input-name');
  if(input)input.maxLength=WORLD_CONFIG.rules.nameMaxLength;
  refreshLiveopsBanner();
  if(typeof buildCreateOptions==='function')buildCreateOptions();
  renderKaijuList();
  if(KW.profile)refreshMyCard();
  if(KW.screen==='world'){
    buildPins();refreshPinsAndCities();refreshRoster();
    /* v1.15.4: NO globeFaceCity here. This runs on every periodic
       config refresh (every 4th heartbeat), so re-facing the
       selected city kept auto-scrolling the globe back to it and
       resetting Globe.idle=0 — the idle turn never got going.
       Centring happens once, on explicit select / entering /
       returning (selectCity, enterWorld, backToWorld) only. */
  }
  updateNetStatus();
}
async function loadWorldConfig(){
  if(!WorldAPI.configured){refreshLiveopsBanner();return false;}
  const r=await WorldAPI.fetchConfig();
  if(r&&r.config){
    applyWorldConfig(r.config,{version:r.configVersion||0,
      source:r.configSource||'document',error:r.configError||null,
      updatedAt:r.configUpdatedAt||0});
    refreshConfigUI();
    return true;
  }
  refreshLiveopsBanner();
  return false;
}
function setSelectStatus(){
  const el=$('select-status');if(!el)return;
  refreshLiveopsBanner();
  const block=liveopsBlockReason('');
  if(block){
    el.textContent=block;
    el.classList.add('offline');
  }else if(WorldAPI.online&&WorldAPI.lastMyKaijuOk===false){
    /* v1.5.4: reachable world, but the kaiju LIST did not load —
       the cards below may be an old local copy, so say so instead
       of presenting 1/6 as the truth */
    el.textContent='⚠️ Permanent world reached, but your kaiju list '+
      'did not load ('+(WorldAPI.lastMyKaijuError||'unreachable')+
      ') — cards below may be out of date. Retrying…';
    el.classList.add('offline');
  }else if(WorldAPI.presenceChecked&&!WorldAPI.presenceOnline){
    el.textContent='🏝️ ALONE — presence lease unavailable. Permanent '+
      'progress will NOT be saved; sandbox play only until it returns.';
    el.classList.add('offline');
  }else if(WorldAPI.online){
    el.textContent='🌍 Permanent world — presence lease locks one '+
      'instance; tap a kaiju to log in';
    el.classList.remove('offline');
  }else if(!WorldAPI.configured||WorldAPI.checked){
    el.textContent='🏝️ ALONE — permanent world unreachable. Sandbox only; progress NOT saved.';
    el.classList.add('offline');
  }else{
    el.textContent='Finding world… 🌍';
    el.classList.remove('offline');
  }
}
/* Merge the permanent world's kaiju list into the phone list.
   EVERY server kaiju becomes a visible card; every local kaiju
   missing from the server list is kept as phone-only/unsynced
   (v1.5.2), except a never-confirmed local twin of a server
   record (same name+species+colour — created earlier, id lost),
   which adopts the server record instead of duplicating it.
   Returns the merged list. */
function mergeServerKaiju(serverKaiju){
  const localList=loadKaijuList();
  const localById=new Map(localList.map(k=>[k.id,k]));
  const serverIds=new Set(serverKaiju.map(k=>k.id));
  const adoptedTwins=new Set();
  const localOnly=[];
  for(const k of localList){
    if(serverIds.has(k.id))continue;
    if(!k.server){
      const twin=serverKaiju.find(sk=>!localById.has(sk.id)&&
        !adoptedTwins.has(sk.id)&&
        sk.name===k.name&&sk.species===k.species&&sk.colour===k.colour);
      if(twin){adoptedTwins.add(twin.id);continue;} /* server card IS this kaiju */
    }
    localOnly.push(Object.assign({},k,{pendingSync:true,
      syncError:k.syncError||(k.server
        ?'⚠️ Not confirmed by the permanent world yet — kept on this phone, retrying sync.'
        :'')}));
  }
  const merged=serverKaiju.map(k=>{
    const local=localById.get(k.id);
    /* FAIL-CLOSED: server DP is the truth at selection. Local DP
       ahead of the server was never confirmed by a lease/flush,
       so it is discarded, never merged into the permanent kaiju. */
    const p={id:k.id,name:k.name,species:k.species,
      colour:k.colour,dp:k.dp,dpServer:k.dp,
      server:true,pendingSync:false,syncError:'',
      createdAt:k.createdAt,
      hpPct:k.hpPct==null?100:k.hpPct,hpUpdatedAt:k.hpUpdatedAt||Date.now(),
      worldPos:(local&&local.worldPos)||{x:.74,y:.52},attrs:k.attrs||{}};
    reconcileServerDP(p,k.dp,true);
    return p;
  }).concat(localOnly);
  saveKaijuList(merged);
  return loadKaijuList();
}
/* Self-heal reconcile (v1.5.3): fetch the server list FRESH
   (cache-busted, no-store — see net.js), merge, and if the
   visible server cards still do not cover the server count,
   fetch once more and merge again. Selection can never settle
   on fewer kaiju than the permanent world holds for this phone,
   so invisible kaiju can never block creating. */
async function reconcileKaijuList(){
  if(!WorldAPI.configured)return loadKaijuList();
  let serverKaiju=await WorldAPI.fetchMyKaiju();
  if(!Array.isArray(serverKaiju))return loadKaijuList();
  let merged=mergeServerKaiju(serverKaiju);
  const visibleServer=merged.filter(k=>k.server&&!k.pendingSync).length;
  if(visibleServer<serverKaiju.length){
    const again=await WorldAPI.fetchMyKaiju();
    if(Array.isArray(again)&&again.length>=serverKaiju.length){
      serverKaiju=again;
      merged=mergeServerKaiju(serverKaiju);
    }
  }
  setSelectStatus();renderKaijuList();
  return merged;
}
let syncSelectionPromise=null,listRetryTimer=null,listRetryCount=0;
function syncSelection(){
  /* coalesce overlapping calls (title tap + back-to-selection) so
     the pending-kaiju retry below can never run twice at once */
  if(syncSelectionPromise)return syncSelectionPromise;
  syncSelectionPromise=(async()=>{
    setSelectStatus();renderKaijuList();
    if(!WorldAPI.configured)return;
    /* FAIL-CLOSED: know whether the presence lease service is
       reachable before offering permanent play/create/delete */
    await WorldAPI.health('presence');
    setSelectStatus();
    await loadWorldConfig();
    const serverKaiju=await WorldAPI.fetchMyKaiju();
    if(Array.isArray(serverKaiju)){
      listRetryCount=0;
      mergeServerKaiju(serverKaiju);
      setSelectStatus();renderKaijuList();
      await retryPendingKaiju();
      /* after any pending kaiju syncs, one fresh reconcile so the
         cards and count match the server exactly */
      await reconcileKaijuList();
    }else if(KW.screen==='start'&&listRetryCount<6){
      /* v1.5.4: list load failed — keep retrying in the background
         while the player sits on selection, so the real cards
         appear by themselves instead of a stale 1/6 */
      listRetryCount++;
      clearTimeout(listRetryTimer);
      listRetryTimer=setTimeout(()=>{
        if(KW.screen==='start')syncSelection();
      },6000);
    }
    setSelectStatus();renderKaijuList();
  })().finally(()=>{syncSelectionPromise=null;});
  return syncSelectionPromise;
}
/* Background retry for phone-only/unsynced kaiju: register each one
   with the permanent world. Success swaps in the server id (DP/HP
   kept); an "unknown species/colour" rejection means the world
   config document has not been updated yet — the card stays, with
   a clear message, instead of disappearing. */
async function retryPendingKaiju(){
  if(!WorldAPI.configured)return;
  /* FAIL-CLOSED: registering a phone-only kaiju is a permanent
     write — only while the presence service is confirmed, and
     offline DP/HP is NOT carried over (see adopted below). */
  if(!WorldAPI.presenceOnline){
    const h=await WorldAPI.health('presence');
    if(!h||!h.ok)return;
  }
  for(const k of loadKaijuList().filter(x=>x.pendingSync||!x.server)){
    if(k.server){
      /* was once server-confirmed but missing from the list:
         re-check before creating, so we never duplicate it */
      const again=await WorldAPI.fetchMyKaiju();
      if(Array.isArray(again)&&again.some(sk=>sk.id===k.id)){
        upsertLocalKaiju(Object.assign({},k,{server:true,
          pendingSync:false,syncError:''}));
        continue;
      }
      if(!again)break; /* unreachable now — retry next visit */
    }
    const sk=await WorldAPI.createKaiju(k.name,k.species,k.colour);
    const cur=loadKaijuList().find(x=>x.id===k.id);
    if(!cur)continue; /* deleted while retrying */
    if(sk){
      /* Sandbox/phone-only progress never merges: the permanent
         kaiju starts from the server record (0 DP, full HP). */
      const adopted={id:sk.id,name:sk.name,species:sk.species,
        colour:sk.colour,dp:sk.dp||0,
        dpServer:sk.dp||0,server:true,pendingSync:false,syncError:'',
        hpPct:sk.hpPct==null?100:sk.hpPct,hpUpdatedAt:Date.now(),
        createdAt:sk.createdAt||cur.createdAt,
        worldPos:cur.worldPos||{x:.74,y:.52},attrs:sk.attrs||{}};
      saveKaijuList(loadKaijuList().map(x=>x.id===k.id?adopted:x));
      try{if(localStorage.getItem(SELECTED_KEY)===k.id)
        localStorage.setItem(SELECTED_KEY,sk.id);}catch(e){}
      if(KW.profile&&KW.profile.id===k.id)KW.profile=adopted;
    }else if(WorldAPI.online){
      const err=String(WorldAPI.lastError||'');
      if(/already has \d+ kaiju/i.test(err)){
        /* v1.5.3: the phone is full on the server — recover the
           real cards instead of labelling this one unsynced */
        await reconcileKaijuList();
        break;
      }
      const configGap=/unknown (species|colour)/i.test(err);
      const nameTaken=WorldAPI.lastErrorCode==='name_taken'||
        /already taken|name taken/i.test(err);
      upsertLocalKaiju(Object.assign({},cur,{server:false,pendingSync:true,
        syncError:nameTaken
          ?'🚫 The name '+cur.name+' is already used by another kaiju in '+
           'the permanent world, so this phone-only kaiju cannot sync. '+
           'Delete it and create a kaiju with a different name to join '+
           'the permanent world.'
          :configGap
          ?'⚠️ The permanent world does not know '+speciesDef(cur.species).name+
           ' yet — the world config needs updating (run the species SQL). '+
           cur.name+' is safe on this phone and will sync after that.'
          :'⚠️ Permanent world said no ('+err+') — '+cur.name+
           ' is kept on this phone only.'}));
    }else break; /* unreachable — stop, retry on next selection visit */
  }
  renderKaijuList();
}
function renderKaijuList(){
  const list=loadKaijuList();
  const box=$('kaiju-list');if(!box)return;
  box.innerHTML='';
  $('select-count').textContent=list.length+' / '+MAX_KAIJU+' on this phone';
  $('kaiju-empty').hidden=list.length>0;
  const newBtn=$('btn-new-kaiju'),createBox=$('create-box');
  if(!list.length)createBox.hidden=false;
  newBtn.hidden=!createBox.hidden;
  const createBlocked=liveopsBlockReason('create');
  newBtn.disabled=list.length>=MAX_KAIJU||!!createBlocked;
  newBtn.textContent=createBlocked?'🥚 CREATE SWITCHED OFF'
    :list.length>=MAX_KAIJU
    ?'🥚 PHONE FULL ('+MAX_KAIJU+' KAIJU MAX)':'🥚 CREATE NEW KAIJU';
  const createBtn=$('btn-create');
  if(createBtn){createBtn.disabled=!!createBlocked||
      nameCheckState.takenFor===nameKeyOf($('input-name').value);
    createBtn.textContent=createBlocked?'🥚 CREATE SWITCHED OFF':'🥚 CREATE & PLAY';}
  for(const k of list){
   try{ /* one odd record must never hide the rest of the list */
    const lv=levelFromDP(k.dp);
    const card=document.createElement('div');
    card.className='kaiju-card';card.setAttribute('role','listitem');
    const icon=document.createElement('span');icon.className='kc-icon';
    icon.title=k.name+' · '+colourById(k.colour).name;
    icon.style.borderRadius='50%';
    icon.appendChild(miniKaijuIcon(k.species,k.colour,k.name));
    const main=document.createElement('button');
    main.type='button';main.className='kc-main';
    main.style.cssText='background:none;border:none;color:inherit;text-align:left;padding:0;min-width:0';
    main.setAttribute('aria-label','Play as '+k.name);
    const nm=document.createElement('div');nm.className='kc-name';nm.textContent=k.name;
    const meta=document.createElement('div');meta.className='kc-meta';
    meta.textContent=speciesDef(k.species).name+' · '+
      colourById(k.colour).name+' · Lv '+lv+(lv>=LEVEL_CAP?' MAX':'')+
      ' · '+fmtDP(k.dp)+' DP';
    const where=document.createElement('div');where.className='kc-where';
    where.textContent=k.server&&!k.pendingSync?'🌍 Permanent world · 🔐 lease login'
      :k.pendingSync?'🏝️ Phone only · sandbox progress not saved'
      :'🏝️ Phone only · sandbox';
    const hpPct=hpPctNow(k);
    const hpRow=document.createElement('div');hpRow.className='kc-hp';
    const hpBar=document.createElement('div');hpBar.className='hp-bar';
    const hpFill=document.createElement('div');
    hpFill.className='hp-fill'+(hpPct<30?' low':'');hpFill.style.width=hpPct+'%';
    hpBar.appendChild(hpFill);
    const hpTxt=document.createElement('span');hpTxt.className='hp-text';
    hpTxt.textContent=hpHintText(hpPct);
    hpRow.append(hpBar,hpTxt);
    main.append(nm,meta,where);
    if(k.syncError){
      const syncErr=document.createElement('div');
      syncErr.className='kc-sync-error';syncErr.textContent=k.syncError;
      main.appendChild(syncErr);
    }
    main.appendChild(hpRow);
    /* v1.9.5: the whole card plays this kaiju — icon, text and
       the green ▶ button (it was a dead decorative span before).
       Delete below stops propagation, so it never triggers play. */
    const playKaiju=()=>{if(KW.titleTapAt&&performance.now()-KW.titleTapAt<900)return;
      /* audio unlock must never block entering the world */
      try{initAudio();}catch(e){}
      /* never fail silently: if entering the world breaks, say why */
      Promise.resolve(enterWorld(k)).catch(err=>{
        const st=$('select-status');
        if(st){st.textContent='⚠️ Could not enter the world: '+
          ((err&&err.message)||err||'unknown error')+' — tap again.';
          st.classList.add('offline');}
      });};
    main.addEventListener('click',ev=>{ev.stopPropagation();playKaiju();});
    const play=document.createElement('button');
    play.type='button';play.className='kc-play';play.textContent='▶';
    play.setAttribute('aria-label','Play as '+k.name);
    play.addEventListener('click',ev=>{ev.stopPropagation();playKaiju();});
    card.addEventListener('click',playKaiju);
    const del=document.createElement('button');
    del.type='button';del.className='kc-delete';del.textContent='🗑️';
    del.setAttribute('aria-label','Delete '+k.name);
    del.hidden=!!liveopsBlockReason('delete');
    del.addEventListener('click',ev=>{ev.stopPropagation();openDeleteModal(k);});
    card.append(icon,main,play,del);
    box.appendChild(card);
   }catch(e){
    const card=document.createElement('div');
    card.className='kaiju-card';card.setAttribute('role','listitem');
    const nm=document.createElement('div');nm.className='kc-name';
    nm.textContent=k.name||'Kaiju';
    const del=document.createElement('button');
    del.type='button';del.className='kc-delete';del.textContent='🗑️';
    del.setAttribute('aria-label','Delete '+(k.name||'kaiju'));
    del.addEventListener('click',ev=>{ev.stopPropagation();openDeleteModal(k);});
    card.append(nm,del);
    box.appendChild(card);
   }
  }
}
function openDeleteModal(k){
  const block=liveopsBlockReason('delete');
  if(block){$('select-status').textContent=block;return;}
  KW.deleteTarget=k;
  setIconBox($('delete-emoji'),kaijuIconSrc(k.species),speciesDef(k.species).emoji,k.name);
  $('delete-emoji').style.boxShadow='0 0 0 5px '+colourById(k.colour).hex+',0 0 0 7px rgba(255,255,255,.9),0 0 20px '+colourById(k.colour).hex+',0 8px 22px rgba(0,0,0,.4)';
  $('delete-title').textContent='Delete '+k.name+'?';
  $('delete-sub').textContent=k.name+' (Lv '+levelFromDP(k.dp)+', '+
    fmtDP(k.dp)+' DP) will be deleted FOREVER'+
    (k.server?' and removed from the all-time leaderboard':'')+
    '. There is no undo!';
  $('delete-modal').hidden=false;
  try{SFX.pop();}catch(e){}
}
async function confirmDeleteKaiju(){
  const k=KW.deleteTarget;if(!k)return;
  const block=liveopsBlockReason('delete');
  if(block){$('delete-sub').textContent=block;return;}
  const yes=$('btn-delete-yes');yes.disabled=true;
  if(k.server){
    /* FAIL-CLOSED: permanent delete needs the presence service */
    const h=await WorldAPI.health('presence');
    if(!h||!h.ok){
      $('delete-sub').textContent='🏝️ ALONE — presence lease unavailable, so '+
        k.name+' was NOT deleted. Retry when the permanent world returns.';
      yes.disabled=false;setSelectStatus();
      return;
    }
  }
  if(k.server||k.pendingSync){
    const done=await WorldAPI.deleteKaiju(k.id);
    /* "not found" means it is already gone server-side — the slot
       is free, so finish the local delete instead of dead-ending */
    const alreadyGone=/not found/i.test(String(WorldAPI.lastError||''));
    if(!done&&!alreadyGone&&k.server){
      $('delete-sub').textContent='😖 Could not reach the permanent world, so '+
        k.name+' was NOT deleted. Check your connection and try again.';
      yes.disabled=false;setSelectStatus();
      return;
    }
  }
  deleteLocalKaiju(k.id);
  KW.deleteTarget=null;yes.disabled=false;
  $('delete-modal').hidden=true;
  setSelectStatus();renderKaijuList();
  /* v1.5.3: confirm the freed slot with a fresh server list */
  if(WorldAPI.configured)await reconcileKaijuList();
  try{SFX.pop();}catch(e){}
}
function renderSpeciesMoves(key){
  const box=$('species-moves');if(!box)return;
  const k=speciesDef(key);
  box.innerHTML='';
  const head=document.createElement('div');head.className='sm-head';
  const hsrc=kaijuIconSrc(key);
  if(hsrc)head.appendChild(iconImg(hsrc,k.name+' icon','sm-icon'));
  const htxt=document.createElement('span');
  htxt.textContent=(hsrc?'':k.emoji+' ')+k.name+(k.stat?' · '+k.stat:'');
  head.appendChild(htxt);
  box.appendChild(head);
  if(k.desc){const d=document.createElement('div');d.className='sm-desc';
    d.textContent=k.desc;box.appendChild(d);}
  for(const m of k.moves||[]){
    const row=document.createElement('div');row.className='sm-move';
    const b=document.createElement('b');b.textContent=m[0]+' '+m[1];
    const t=document.createElement('span');t.textContent=m[2];
    row.append(b,t);box.appendChild(row);
  }
}
/* create screen: selected species icon wears the chosen colour ring */
function applySelColourRing(){
  const hex=colourById(KW.selColour).hex;
  document.querySelectorAll('.species-card.sel .sp-icon,.sm-icon').forEach(img=>{
    img.style.boxShadow='0 0 0 4px '+hex+',0 0 0 6px rgba(255,255,255,.9),0 0 16px '+hex+',0 6px 16px rgba(0,0,0,.4)';
  });
  document.querySelectorAll('.species-card:not(.sel) .sp-icon').forEach(img=>{
    img.style.boxShadow='0 6px 16px rgba(0,0,0,.4)';
  });
}
function buildCreateOptions(){
  const row=$('species-row');if(!row)return;
  if(!SPECIES_ORDER.includes(KW.selSpecies))KW.selSpecies=SPECIES_ORDER[0]||'godzilla';
  if(!COLOUR_ORDER.includes(KW.selColour))KW.selColour=COLOUR_ORDER[0]||'grey';
  row.innerHTML='';
  row.style.gridTemplateColumns='repeat('+(SPECIES_ORDER.length>4?3:Math.min(4,Math.max(1,SPECIES_ORDER.length)))+',1fr)';
  for(const key of SPECIES_ORDER){
    const k=speciesDef(key),btn=document.createElement('button');
    btn.type='button';btn.className='species-card'+(key===KW.selSpecies?' sel':'');
    btn.dataset.species=key;btn.setAttribute('role','radio');
    btn.setAttribute('aria-checked',key===KW.selSpecies?'true':'false');
    const em=document.createElement('span');em.className='sp-emoji';
    const ksrc=kaijuIconSrc(key);
    if(ksrc)em.appendChild(iconImg(ksrc,k.name+' icon','sp-icon'));
    else em.textContent=k.emoji;
    const nm=document.createElement('span');nm.className='sp-name';nm.textContent=k.name;
    const tg=document.createElement('span');tg.className='sp-tag';tg.textContent=k.trait;
    btn.append(em,nm,tg);
    btn.addEventListener('click',()=>{
      KW.selSpecies=key;selKaiju=key;initAudio();
      row.querySelectorAll('.species-card').forEach(c=>{
        c.classList.toggle('sel',c.dataset.species===key);
        c.setAttribute('aria-checked',c.dataset.species===key?'true':'false');});
      renderSpeciesMoves(key);
      try{SFX.roar(key,.8);}catch(e){}
    });
    row.appendChild(btn);
  }
  renderSpeciesMoves(KW.selSpecies);
  const grid=$('colour-grid');grid.innerHTML='';
  for(const c of COLOURS.filter(c=>c.enabled)){
    const btn=document.createElement('button');
    btn.type='button';btn.className='colour-dot'+(c.id===KW.selColour?' sel':'');
    btn.style.background=c.hex;btn.title=c.name;btn.dataset.colour=c.id;
    btn.setAttribute('role','radio');btn.setAttribute('aria-label',c.name);
    btn.setAttribute('aria-checked',c.id===KW.selColour?'true':'false');
    btn.addEventListener('click',()=>{
      KW.selColour=c.id;initAudio();
      grid.querySelectorAll('.colour-dot').forEach(d=>{
        d.classList.toggle('sel',d.dataset.colour===c.id);
        d.setAttribute('aria-checked',d.dataset.colour===c.id?'true':'false');});
      $('colour-name').textContent='— '+c.name;
      applySelColourRing();
      try{SFX.tick();}catch(e){}
    });
    grid.appendChild(btn);
  }
  $('colour-name').textContent='— '+colourById(KW.selColour).name;
  applySelColourRing();
}
/* ---- v1.8.1 unique kaiju names ----
   Live availability check as the player types (debounced), plus a
   final check inside createKaijuFlow, plus the Worker's own
   create-time validation — a taken name can never hatch. Names
   compare case-insensitively with spaces collapsed, matching the
   Worker. An unreachable / pre-v1.2.1 world is reported honestly
   ("couldn't check"), never faked from the leaderboard. */
const nameKeyOf=name=>String(name||'').trim().replace(/\s+/g,' ').toLowerCase();
const nameCheckState={seq:0,timer:null,takenFor:null};
function setNameCheck(state,text){
  const el=$('name-check');if(!el)return;
  el.hidden=!text;
  el.className='name-check'+(state?' '+state:'');
  el.textContent=text||'';
  const btn=$('btn-create');
  if(btn&&!KW.createBusy&&!liveopsBlockReason('create'))
    btn.disabled=state==='taken';
}
function localNameOwner(name){
  const key=nameKeyOf(name);
  return loadKaijuList().find(k=>nameKeyOf(k.name)===key)||null;
}
async function runNameCheck(name,seq){
  const key=nameKeyOf(name);
  const own=localNameOwner(name);
  if(own){
    nameCheckState.takenFor=key;
    setNameCheck('taken','⚠️ You already have a kaiju called '+own.name+
      ' on this phone — pick a different name.');
    return 'taken';
  }
  if(!WorldAPI.configured){
    nameCheckState.takenFor=null;
    setNameCheck('unknown','📱 Offline world — this name is only checked '+
      'against kaiju on this phone.');
    return 'unknown';
  }
  setNameCheck('checking','🔎 Checking “'+name+'” in the permanent world…');
  const r=await WorldAPI.checkName(name);
  if(seq!==nameCheckState.seq||nameKeyOf($('input-name').value)!==key)
    return 'stale'; /* player kept typing; newer check owns the UI */
  if(!r){
    nameCheckState.takenFor=null;
    setNameCheck('unknown',
      '🌍 Couldn’t reach the name-check service right now — '+
      'the name will be checked again when you hatch.');
    return 'unknown';
  }
  if(r.valid===false){
    nameCheckState.takenFor=null;
    setNameCheck('unknown','⚠️ That name isn’t allowed — use '+
      WORLD_CONFIG.rules.nameMinLength+'–'+WORLD_CONFIG.rules.nameMaxLength+
      ' letters or numbers.');
    return 'invalid';
  }
  if(r.taken||r.available===false){
    nameCheckState.takenFor=key;
    setNameCheck('taken','🚫 “'+name+'” is already taken by another '+
      'kaiju in the permanent world — pick a different name.');
    return 'taken';
  }
  nameCheckState.takenFor=null;
  setNameCheck('available','✅ “'+name+'” is available!');
  return 'available';
}
function scheduleNameCheck(){
  clearTimeout(nameCheckState.timer);
  const seq=++nameCheckState.seq;
  const name=($('input-name').value||'').trim().replace(/\s+/g,' ');
  nameCheckState.takenFor=null;
  if(!name){setNameCheck('','');return;}
  if(name.length<WORLD_CONFIG.rules.nameMinLength||
      name.length>WORLD_CONFIG.rules.nameMaxLength||
      !/^[\p{L}\p{N} ._'’-]+$/u.test(name)){
    setNameCheck('unknown','⚠️ Name must be '+
      WORLD_CONFIG.rules.nameMinLength+'–'+WORLD_CONFIG.rules.nameMaxLength+
      ' letters or numbers (e.g. GODZZZ).');
    return;
  }
  /* own-phone duplicate is instant, no need to wait for debounce */
  if(localNameOwner(name)){runNameCheck(name,seq);return;}
  setNameCheck('checking','🔎 Checking “'+name+'”…');
  nameCheckState.timer=setTimeout(()=>runNameCheck(name,seq),450);
}
function buildStartup(){
  const saved=loadProfile();
  if(saved){KW.selSpecies=saved.species;KW.selColour=saved.colour;}
  buildCreateOptions();
  $('btn-new-kaiju').addEventListener('click',()=>{
    const block=liveopsBlockReason('create');
    if(block){$('select-status').textContent=block;return;}
    initAudio();
    $('create-box').hidden=false;$('btn-new-kaiju').hidden=true;
    $('create-warn').hidden=true;
    try{SFX.tick();}catch(e){}
  });
  $('btn-create-cancel').addEventListener('click',()=>{
    $('create-box').hidden=true;renderKaijuList();
  });
  $('btn-delete-no').addEventListener('click',()=>{
    KW.deleteTarget=null;$('delete-modal').hidden=true;
  });
  $('btn-delete-yes').addEventListener('click',confirmDeleteKaiju);
  const switchBtn=$('btn-switch-kaiju');
  if(switchBtn)switchBtn.addEventListener('click',()=>{initAudio();backToSelection();});
  $('btn-create').addEventListener('click',createKaijuFlow);
  $('input-name').addEventListener('input',scheduleNameCheck);
  renderKaijuList();
}
async function createKaijuFlow(){
  if(KW.createBusy)return;
  initAudio();
  const warn=$('create-warn');
  const block=liveopsBlockReason('create');
  if(block){warn.textContent=block;warn.hidden=false;return;}
  const name=($('input-name').value||'').trim().replace(/\s+/g,' ');
  const folded=name.toLowerCase().replace(/[^a-z0-9]/g,'');
  const banned=WORLD_CONFIG.rules.bannedWords.some(w=>{
    const x=w.toLowerCase().replace(/[^a-z0-9]/g,'');return x&&folded.includes(x);});
  if(!name||name.length<WORLD_CONFIG.rules.nameMinLength||
      name.length>WORLD_CONFIG.rules.nameMaxLength||banned||
      !/^[\p{L}\p{N} ._'’-]+$/u.test(name)){
    warn.textContent='⚠️ Name must be '+WORLD_CONFIG.rules.nameMinLength+'–'+
      WORLD_CONFIG.rules.nameMaxLength+' letters or numbers (e.g. GODZZZ).';
    warn.hidden=false;return;
  }
  /* v1.8.1 final name check (the live check may be stale or the
     name may have been taken since): a taken name never hatches.
     Unknown (unreachable / old Worker) falls through to the
     create call, whose server-side validation is authoritative. */
  const nameVerdict=await runNameCheck(name,++nameCheckState.seq);
  if(nameVerdict==='taken'){
    warn.textContent='🚫 “'+name+'” is already taken — pick a different name.';
    warn.hidden=false;return;
  }
  if(loadKaijuList().length>=MAX_KAIJU){
    /* v1.5.3: reconcile with the server before refusing, in case
       the local list is stale (e.g. a kaiju was deleted) */
    if(WorldAPI.configured)await reconcileKaijuList();
    if(loadKaijuList().length>=MAX_KAIJU){
      warn.textContent='⚠️ This phone already has '+MAX_KAIJU+
        ' kaiju — they are all listed above. Delete one first.';
      warn.hidden=false;return;
    }
  }
  KW.createBusy=true;
  const btn=$('btn-create');btn.disabled=true;btn.textContent='🥚 HATCHING…';
  try{
    /* FAIL-CLOSED: permanent creation needs the presence lease
       service confirmed. Without it, hatch a temporary sandbox
       kaiju only — nothing is saved or merged later. */
    const presenceHealth=WorldAPI.presenceConfigured
      ?await WorldAPI.health('presence'):null;
    if(!presenceHealth||!presenceHealth.ok){
      const p=newProfile(name,KW.selSpecies,KW.selColour);
      $('create-box').hidden=true;warn.hidden=true;
      showSessionModal('alone',p,
        'Presence lease unavailable ('+
        (WorldAPI.lastPresenceError||'unreachable')+').');
      return;
    }
    if(WorldAPI.configured){
      const sk=await WorldAPI.createKaiju(name,KW.selSpecies,KW.selColour);
      if(sk){
        const p={id:sk.id,name:sk.name,species:sk.species,colour:sk.colour,
          dp:sk.dp||0,dpServer:sk.dp||0,server:true,pendingSync:false,syncError:'',
          createdAt:sk.createdAt,hpPct:100,
          hpUpdatedAt:Date.now(),worldPos:{x:.74,y:.52},attrs:sk.attrs||{}};
        upsertLocalKaiju(p);setSelectStatus();
        enterWorld(p);return;
      }
      if(WorldAPI.online){
        const err=String(WorldAPI.lastError||'');
        if(WorldAPI.lastErrorCode==='name_taken'||/already taken|name taken/i.test(err)){
          /* taken between the check and the hatch (or by a kaiju
             the check could not see): block, say so clearly */
          nameCheckState.takenFor=nameKeyOf(name);
          setNameCheck('taken','🚫 “'+name+'” is already taken by another '+
            'kaiju in the permanent world — pick a different name.');
          warn.textContent='🚫 “'+name+'” is already taken — pick a different name.';
          warn.hidden=false;setSelectStatus();return;
        }
        if(/unknown (species|colour)/i.test(err)){
          /* v1.5.2: species not registered in the world config yet
             (e.g. Kong/Mothra before the species SQL). Hatch on
             this phone anyway and SAY so — never silently lose
             the new kaiju. It syncs automatically once the world
             config knows the species. */
          const p=newProfile(name,KW.selSpecies,KW.selColour);
          $('create-box').hidden=true;warn.hidden=true;
          showSessionModal('alone',p,
            'The permanent world does not know '+
            speciesDef(p.species).name+' yet (world config needs updating).');
          return;
        }
        if(/already has \d+ kaiju/i.test(err)){
          /* SELF-HEAL (v1.5.3, made truthful in v1.5.4): the
             server says this phone is full. Fetch its list fresh
             and show EVERY kaiju it holds — no invisible blockers.
             If the recovered list is under the cap, retry create
             once. CRITICAL: only say "delete one" when the list
             really loaded AND really is full. v1.5.3 said "Found
             all 1 kaiju — delete one" when the list fetch had
             simply failed and the local copy held 1 card, while
             the world held 6 ACTIVE kaiju. Never tell a player
             to delete their only visible kaiju on a failed load. */
          let recovered=await reconcileKaijuList();
          for(let round=0;round<2&&WorldAPI.lastMyKaijuOk!==true;round++){
            await sleep(1200);
            recovered=await reconcileKaijuList();
          }
          if(WorldAPI.lastMyKaijuOk===true&&recovered.length<MAX_KAIJU){
            const sk2=await WorldAPI.createKaiju(name,KW.selSpecies,KW.selColour);
            if(sk2){
              const p={id:sk2.id,name:sk2.name,species:sk2.species,colour:sk2.colour,
                dp:sk2.dp||0,dpServer:sk2.dp||0,server:true,pendingSync:false,syncError:'',
                createdAt:sk2.createdAt,hpPct:100,
                hpUpdatedAt:Date.now(),worldPos:{x:.74,y:.52},attrs:sk2.attrs||{}};
              upsertLocalKaiju(p);setSelectStatus();
              enterWorld(p);return;
            }
          }
          $('create-box').hidden=true;warn.hidden=true;
          renderKaijuList();
          if(WorldAPI.lastMyKaijuOk===true&&recovered.length>=MAX_KAIJU){
            $('select-status').textContent='Found all '+recovered.length+
              ' kaiju on this phone in the permanent world — they are '+
              'listed above. Delete one (🗑️) to make room for '+name+'.';
          }else{
            /* list did not load (or disagrees with the cap): the
               world holds kaiju this phone cannot see yet. Keep
               retrying in the background; do NOT ask for a delete. */
            $('select-status').textContent='🌍 The permanent world says '+
              'this phone already has '+MAX_KAIJU+' kaiju, but your '+
              'kaiju list did not load ('+
              (WorldAPI.lastMyKaijuError||'unreachable')+
              '), so the other kaiju are not shown yet. Do NOT delete '+
              'the kaiju above — stay on this screen, the game keeps '+
              'retrying and all '+MAX_KAIJU+' cards will appear. '+
              'Then delete one to make room for '+name+'.';
            listRetryCount=0;
            clearTimeout(listRetryTimer);
            listRetryTimer=setTimeout(()=>{
              if(KW.screen==='start')syncSelection();
            },5000);
          }
          $('select-status').classList.add('offline');
          return;
        }
        /* server answered and said no (bad name, ...) */
        warn.textContent='⚠️ The permanent world said no: '+(err||'try again');
        warn.hidden=false;setSelectStatus();return;
      }
      /* configured but unreachable: sandbox only, never a
         pending permanent kaiju with mergeable progress */
      const p=newProfile(name,KW.selSpecies,KW.selColour);
      $('create-box').hidden=true;warn.hidden=true;
      showSessionModal('alone',p,'Permanent world unreachable.');
      return;
    }
    const p=newProfile(name,KW.selSpecies,KW.selColour);
    showSessionModal('alone',p,'Permanent world is not configured.');
  }finally{
    KW.createBusy=false;btn.disabled=!!liveopsBlockReason('create');btn.textContent='🥚 CREATE & PLAY';
    if(KW.screen==='world'){$('input-name').value='';$('create-box').hidden=true;}
  }
}
/* ================= v1.16.0 PRESENCE LEASE / FAIL-CLOSED =================
   Permanent play requires a confirmed session lease from
   kaiju-presence-api (login handshake, heartbeat 10s, inactive
   30s, offline 90s, one instance per kaiju+phone). Without it:
   ALONE offline sandbox — a clone whose DP/HP/city damage is
   discarded, never saved and never merged. Stale-session
   reports are rejected by the presence worker, and host/progress
   saving stops the moment the lease is unconfirmed. */
function leaseConfirmed(){
  return !!(KW.profile&&KW.profile.server&&!KW.profile.sandbox&&
    PresenceLease.isConfirmed()&&
    PresenceLease.kaijuId===KW.profile.id);
}
function isSandbox(){return !!(KW.profile&&KW.profile.sandbox);}
function snapshotLeaseState(){
  if(!KW.profile||KW.profile.sandbox)return;
  KW.leaseSnapshot={id:KW.profile.id,dp:KW.profile.dp,
    dpServer:KW.profile.dpServer,hpPct:KW.profile.hpPct,
    hpUpdatedAt:KW.profile.hpUpdatedAt,
    attrs:JSON.parse(JSON.stringify(KW.profile.attrs||{})),
    cities:JSON.parse(JSON.stringify(KW.cities||{}))};
}
function rollbackLeaseState(){
  const snap=KW.leaseSnapshot;
  if(!snap||!KW.profile||KW.profile.id!==snap.id)return;
  KW.profile.dp=snap.dp;KW.profile.dpServer=snap.dpServer;
  KW.profile.hpPct=snap.hpPct;KW.profile.hpUpdatedAt=snap.hpUpdatedAt;
  KW.profile.attrs=JSON.parse(JSON.stringify(snap.attrs||{}));
  KW.cities=JSON.parse(JSON.stringify(snap.cities||{}));
  saveProfile(KW.profile);saveCityCache(KW.cities);
}
function actualHostPeerId(){
  return (CityLink.cityPeer&&CityLink.cityPeer.id)||
    (CityLink.peer&&CityLink.peer.id)||
    (CS?cityPeerId(CS.key):null);
}
function presenceHeartbeatState(){
  const loc=(KW.profile&&KW.profile.location)||'world';
  const host=(CS&&CS.role==='host'&&CS.serverHost)
    ?{citySlug:CS.key,peerId:actualHostPeerId(),epoch:CS.epoch||1}
    :null;
  return{location:loc,
    peerId:CS&&CS.role==='host'?actualHostPeerId()
      :(CityLink.peer&&CityLink.peer.id)||null,
    hpPct:CS&&CS.me?Math.round(clamp(CS.me.hp/CS.me.maxhp*100,0,100)*10)/10
      :(KW.profile?hpPctNow(KW.profile):undefined),
    attrs:KW.profile?KW.profile.attrs:undefined,host};
}
function presenceLocationChanged(){
  if(isSandbox()||!KW.profile||!KW.profile.server)return null;
  if(PresenceLease.sessionId)return PresenceLease.heartbeatNow();
  return null; /* no main-worker fallback: fail-closed */
}
function applyPresenceRoster(r){
  if(!r||!Array.isArray(r.roster)||isSandbox())return;
  KW.roster=r.roster.map(p=>({id:p.id,name:p.name,species:p.species,
    colour:p.colour,dp:p.dp,level:levelFromDP(p.dp||0),
    location:p.location||'world',status:p.status||'online',
    peerId:p.peerId||null,lastSeen:p.lastSeen,ageSec:p.ageSec,
    attrs:p.attrs||{}}));
  if(KW.profile&&!KW.roster.some(p=>p.id===KW.profile.id)&&
      leaseConfirmed()){
    const me=Presence.publicProfile();
    if(me){me.status='online';KW.roster.unshift(me);}
  }
  if(r.cities)for(const key of Object.keys(r.cities)){
    const c=r.cities[key];if(!c)continue;
    const cur=KW.cities[key]||{recoveryBase:100,emptySince:null,attrs:{}};
    cur.occupantCount=c.occupantCount||0;
    cur.hostKaijuId=c.hostKaijuId||null;
    cur.hostName=c.hostName||null;
    cur.hostPeerId=c.hostPeerId||null;
    cur.hostEpoch=c.hostEpoch||null;
    cur.hostLeaseExpiresAt=c.hostLeaseExpiresAt||null;
    KW.cities[key]=cur;
  }
  /* cities with no presence host/occupants clear stale host info */
  for(const key of Object.keys(KW.cities)){
    if(r.cities&&!r.cities[key]){
      KW.cities[key].hostKaijuId=null;KW.cities[key].hostName=null;
      KW.cities[key].hostPeerId=null;
      if(KW.screen==='world')KW.cities[key].occupantCount=0;
    }
  }
  forceOwnPresence();
  refreshRoster();refreshPinsAndCities();updateNetStatus();
}
function leaseHandlers(){
  return{
    getState:presenceHeartbeatState,
    onRoster(r){applyPresenceRoster(r);},
    onKicked(){forceSessionExit('kicked');},
    onExpired(){forceSessionExit('expired');},
    onHostReplaced(){
      if(CS)CS.serverHost=false;
      showToast('👑 City host claim was replaced — progress saving paused.',4200);
    },
    onHeartbeatFailed(){
      if(!KW.leaseLostAt)KW.leaseLostAt=Date.now();
      updateNetStatus();
      /* lease lapses at 30s silent: exit permanent play before
         the server counts us inactive, discarding unsaved gains */
      if(Date.now()-PresenceLease.lastConfirmedAt>25000)
        forceSessionExit('expired');
    }
  };
}
async function forceSessionExit(mode,opts){
  if(KW.sessionExiting)return;
  KW.sessionExiting=true;
  try{
    const profile=KW.profile;
    const wasCityKey=CS?CS.key:(opts&&opts.cityKey)||KW.bgCityKey;
    setReconnectBanner(null);
    rollbackLeaseState();
    /* kicked/expired out of a city = eject: globe cooldown applies
       (also written server-side by the presence worker on takeover) */
    if(wasCityKey&&profile&&!profile.sandbox){
      KW.profile=profile;
      beginCityCooldown('ejected',wasCityKey);
    }
    stopWorldSync();
    PresenceLease.stopTimer();
    if(CS){
      const session=CS,wasHost=session.role==='host';
      const state=wasHost?standbyState():null;
      stopHostDuties(session);
      CS=null;
      try{stopAllFlyLoops();}catch(e){}
      await CityLink.leave(state);
    }
    Presence.stop();
    KW.profile=null;KW.roster=[];KW.board=[];KW.sandbox=false;
    KW.joinFailure=null;KW.leaseSnapshot=null;KW.leaseLostAt=0;KW.resumeGate=false;KW.bgAt=0;KW.bgCityKey=null;
    $('screen-world').hidden=true;$('screen-city').hidden=true;
    $('screen-title').hidden=true;$('screen-start').hidden=false;
    KW.screen='start';
    setLoading(null);
    menuBGM();renderKaijuList();setSelectStatus();
    if(profile)showSessionModal(mode,profile,null);
    syncSelection();
  }finally{KW.sessionExiting=false;}
}

function setReconnectBanner(txt){
  const el=$('reconnect-banner');if(!el)return;
  if(txt){el.textContent=txt;el.hidden=false;}
  else el.hidden=true;
}
/* Authoritative reload after a background re-handshake: DP/HP/
   attrs from my-kaiju, city standing/host/occupants from world +
   presence roster, roamers from roamers worker. Local stale
   copies are discarded, never merged (fail-closed). */
async function reloadAuthoritativeState(){
  const profile=KW.profile;if(!profile)return false;
  const [mine,world,pres,roam]=await Promise.all([
    WorldAPI.fetchMyKaiju(),
    WorldAPI.configured?WorldAPI.fetchWorld():null,
    WorldAPI.presenceRoster(),
    leaseConfirmed()?WorldAPI.fetchRoamers():null]);
  let ok=false;
  if(Array.isArray(mine)){
    const k=mine.find(x=>x.id===profile.id);
    if(k){
      profile.name=k.name;profile.species=k.species;
      profile.colour=k.colour;
      profile.dp=k.dp;profile.dpServer=k.dp;
      profile.hpPct=k.hpPct;profile.hpUpdatedAt=k.hpUpdatedAt||Date.now();
      profile.attrs=k.attrs||{};
      if(profile.attrs.cityCooldownUntil)
        adoptCityCooldown(profile.id,profile.attrs.cityCooldownUntil,
          profile.attrs.cityCooldownReason,
          profile.attrs.cityCooldownStartedAt);
      saveProfile(profile);ok=true;
    }
  }
  KW.cities={}; /* stale local city state discarded wholesale */
  if(world){
    if(roam&&Array.isArray(roam.roamers))world.roamers=roam.roamers;
    applyServerWorld(world);ok=true;
  }else if(roam&&Array.isArray(roam.roamers)){
    KW.roamers=roam.roamers.map(normalizeRoamer).filter(Boolean);
    KW.localRoamers=null;
  }
  if(pres&&pres.ok){applyPresenceRoster(pres);ok=true;}
  pruneStaleRoamers();
  return ok;
}
/* Background inactive lease expiry: returning to foreground
   forces a presence re-handshake BEFORE play resumes (input/sim
   gated, reconnecting banner up). Stale local DP/HP/city state
   is rolled back and reloaded authoritatively. Taken over =
   kicked to selection. Was in a city and the lease went
   inactive/offline while away = ejected to globe + cooldown,
   never resumed into a stale city. */
function resumePresence(reason){
  if(KW.resumePromise)return KW.resumePromise;
  if(!KW.profile||KW.profile.sandbox||!KW.profile.server)
    return Promise.resolve(false);
  KW.resumePromise=(async()=>{
    const profile=KW.profile;
    const wasCityKey=CS?CS.key:KW.bgCityKey;
    const hiddenMs=KW.bgAt?Date.now()-KW.bgAt:0;
    const silentMs=PresenceLease.lastConfirmedAt
      ?Date.now()-PresenceLease.lastConfirmedAt:Infinity;
    const stale=hiddenMs>30000||silentMs>30000||
      !PresenceLease.sessionId;
    KW.resumeGate=true;
    setReconnectBanner('🔐 Reconnecting — presence re-handshake…');
    updateNetStatus();
    try{
      rollbackLeaseState(); /* discard stale local gains first */
      const res=await PresenceLease.login(profile,{
        location:(wasCityKey&&!stale)?wasCityKey:'world',
        handlers:leaseHandlers()});
      if(!res||!res.ok){
        setReconnectBanner(null);
        if(res&&res.conflict){
          await forceSessionExit('kicked',{cityKey:wasCityKey});
        }else{
          await forceSessionExit('expired',{cityKey:wasCityKey});
        }
        return false;
      }
      PresenceLease.start(profile,leaseHandlers());
      KW.leaseLostAt=0;
      if(res.roster)applyPresenceRoster(res);
      setReconnectBanner('🔐 Reconnecting — reloading world state…');
      await reloadAuthoritativeState();
      if(wasCityKey&&stale&&CS){
        /* lease expired in a city: eject to globe + cooldown.
           No stale progress flush: ledger discarded. */
        const session=CS,wasHost=session.role==='host';
        const state=wasHost?standbyState():null;
        stopHostDuties(session);
        CS=null;
        try{stopAllFlyLoops();}catch(e){}
        await CityLink.leave(state);
        if(wasHost)PresenceLease.releaseHost(wasCityKey,null,false);
        profile.location='world';
        beginCityCooldown('ejected',wasCityKey);
        snapshotLeaseState();
        backToWorld(wasCityKey);
        showToast('💤 Lease expired while away — ejected to the globe. '+
          'City cooldown '+fmtCountdown(cityCooldownMs())+'.',4600);
      }else if(wasCityKey&&stale&&!CS){
        profile.location='world';
        beginCityCooldown('ejected',wasCityKey);
        snapshotLeaseState();
        if(KW.screen==='city')backToWorld(wasCityKey);
      }else{
        if(CS)profile.location=CS.key;
        snapshotLeaseState();
        await PresenceLease.heartbeatNow();
        if(KW.screen==='world'){
          refreshMyCard();refreshRoster();refreshPinsAndCities();
        }
        if(CS&&CS.role==='host')claimCityRoamers(CS);
      }
      updateNetStatus();
      return true;
    }finally{
      KW.resumeGate=false;KW.bgAt=0;KW.bgCityKey=null;
      setReconnectBanner(null);
      KW.resumePromise=null;
    }
  })();
  return KW.resumePromise;
}
function showSessionModal(mode,profile,detail){
  KW.sessionModalMode=mode;
  KW.pendingSessionProfile=profile;
  const modal=$('session-modal');if(!modal)return;
  const title=$('session-title'),sub=$('session-sub');
  const primary=$('btn-session-primary');
  const sandboxBtn=$('btn-session-sandbox');
  const cancel=$('btn-session-cancel');
  const name=profile?profile.name:'Your kaiju';
  if(mode==='conflict'){
    const ex=detail||{};
    $('session-emoji').textContent='🔐';
    title.textContent=name+' is already online';
    sub.textContent='Another instance is live'+
      (ex.location&&ex.location!=='world'
        ?' in '+cityDef(ex.location).name:' on the world map')+
      ' (seen '+Math.max(0,ex.ageSec||0)+'s ago). Only one instance '+
      'can play. Take over here and the other instance is kicked, '+
      'or play a separate offline sandbox whose progress is not saved.';
    primary.textContent='👑 TAKE OVER HERE';primary.hidden=false;
    sandboxBtn.hidden=false;cancel.textContent='Cancel';
  }else if(mode==='kicked'){
    $('session-emoji').textContent='👢';
    title.textContent='Taken over elsewhere';
    sub.textContent=name+' was taken over by another instance, so '+
      'this instance was kicked. Unsaved progress from this '+
      'instance was discarded — the permanent kaiju is unchanged.';
    primary.textContent='↻ LOG IN AGAIN';primary.hidden=false;
    sandboxBtn.hidden=false;cancel.textContent='Back to kaiju list';
  }else if(mode==='expired'){
    $('session-emoji').textContent='⌛';
    title.textContent='Presence lease lost';
    sub.textContent='The session lease for '+name+' could not be '+
      'confirmed, so permanent play stopped fail-closed. Unsaved '+
      'progress was discarded, not merged.';
    primary.textContent='↻ LOG IN AGAIN';primary.hidden=false;
    sandboxBtn.hidden=false;cancel.textContent='Back to kaiju list';
  }else{ /* alone */
    $('session-emoji').textContent='🏝️';
    title.textContent='ALONE — offline sandbox';
    sub.textContent=(detail?detail+' ':'')+
      'Without a confirmed presence lease, permanent progress '+
      'will NOT be saved or merged. Sandbox play is separate: '+
      'DP, HP and city damage are discarded when you leave.';
    primary.textContent='↻ RETRY LEASE LOGIN';primary.hidden=false;
    sandboxBtn.hidden=false;cancel.textContent='Cancel';
  }
  modal.hidden=false;
  try{SFX.pop();}catch(e){}
}
function hideSessionModal(){
  const modal=$('session-modal');if(modal)modal.hidden=true;
  KW.sessionModalMode=null;
}
function enterSandbox(profile){
  hideSessionModal();
  const clone=Object.assign({},profile,{
    sandbox:true,server:false,pendingSync:false,syncError:'',
    location:'world',
    attrs:JSON.parse(JSON.stringify(profile.attrs||{}))});
  KW.sandbox=true;KW.joinFailure=null;
  enterWorldInner(clone,{sandbox:true});
}

/* globe -> back to kaiju selection, leaving presence cleanly.
   Permanent: logout marks the lease offline at once. Sandbox:
   the clone is simply discarded. */
function backToSelection(){
  if(CS)return;
  Presence.stop();
  stopWorldSync();
  if(!isSandbox())PresenceLease.logout(false);
  else PresenceLease.reset();
  KW.profile=null;KW.roster=[];KW.board=[];KW.sandbox=false;
  KW.joinFailure=null;KW.leaseSnapshot=null;KW.leaseLostAt=0;
  KW.cities=loadCityCache(); /* discard any sandbox city view */
  $('screen-world').hidden=true;$('screen-city').hidden=true;
  $('screen-title').hidden=true;$('screen-start').hidden=false;
  KW.screen='start';
  if(loadKaijuList().length)$('create-box').hidden=true;
  menuBGM();
  syncSelection();
}

/* ================= TITLE + WORLD GLOBE  ================= */
function continueFromTitle(){
  if(KW.screen!=='title')return;
  /* v1.12.0 title-tap fix: the tap that dismisses the poster used
     to flash the selection screen and land its trailing click on
     the kaiju card underneath, auto-entering the world map. Stamp
     the tap and swallow that one click; only a fresh, explicit
     card/play tap may enter the globe now. */
  KW.titleTapAt=performance.now();
  const swallow=e=>{e.stopPropagation();e.preventDefault();
    document.removeEventListener('click',swallow,true);};
  document.addEventListener('click',swallow,true);
  setTimeout(()=>document.removeEventListener('click',swallow,true),900);
  initAudio(); /* tap unlocks audio (browser rule: no title music) */
  const saved=loadProfile();
  selKaiju=saved?saved.species:'godzilla';
  $('screen-title').hidden=true;
  $('screen-start').hidden=false;
  KW.screen='start';
  /* first music = selection theme, with the Godzilla roar on top */
  try{SFX.titleRoar();}catch(e){}
  menuBGM();
  if(loadKaijuList().length)$('create-box').hidden=true;
  syncSelection();
}
/* mini kaiju icons: painted medallion + player-colour ring (v1.8.1);
   silhouette paths remain only as the config-only species fallback */
const MINI_KAIJU_PATHS={
  godzilla:'M7 41 L13 31 L12 21 L16 12 L19 17 L22 9 L25 16 L29 10 L31 17 L37 15 L43 20 L38 25 L34 24 L35 33 L38 41 L31 41 L29 35 L24 35 L22 41 L15 41 L13 36 Z',
  ghidorah:'M9 42 L12 27 L7 14 L13 10 L15 21 L20 27 L22 12 L26 8 L28 21 L33 27 L35 14 L41 12 L38 27 L40 42 L33 42 L31 35 L17 35 L15 42 Z',
  mecha:'M10 42 L12 29 L10 19 L16 15 L16 8 L20 12 L26 8 L28 14 L36 14 L43 19 L38 25 L33 24 L34 33 L37 42 L30 42 L28 35 L22 35 L20 42 Z',
  gamera:'M5 37 Q7 18 23 15 Q39 17 41 35 L37 40 L9 40 Z M11 40 L7 46 L18 46 L20 40 Z M29 40 L27 46 L38 46 L36 40 Z',
  mothra:'M24 14 L27 24 L44 12 Q47 24 36 30 L45 38 Q34 44 27 34 L25 44 L22 44 L20 34 Q13 44 2 38 L11 30 Q0 24 3 12 L20 24 Z',
  kong:'M13 42 L12 26 L8 18 L15 12 L20 16 L28 16 L33 12 L40 18 L36 26 L35 42 L28 42 L27 34 L21 34 L20 42 Z'
};
function miniKaijuIcon(species,colourId,name,cpu){
  const hex=colourById(colourId).hex;
  const span=document.createElement('span');
  span.className='mini-kaiju'+(cpu?' cpu':'');
  span.title=(cpu?'🤖 CPU ':'')+(name||'');
  span.style.setProperty('--ring',hex);
  const src=kaijuIconSrc(species);
  if(src){span.appendChild(iconImg(src,(name||speciesDef(species).name)+' icon','mini-kaiju-img'));
    if(cpu){const b=document.createElement('span');b.className='cpu-dot';b.textContent='🤖';span.appendChild(b);}
    return span;}
  /* config-only species: generic winged silhouette in player colour */
  const extra='<path d="M18 27 L3 13 L15 34 Z M32 27 L47 13 L35 34 Z" fill="'+hex+'" opacity=".72"/>'+
     '<path d="M20 13 L15 4 M30 13 L35 4" stroke="'+shadeHex(hex,.55)+'" stroke-width="2"/>'+
     '<circle cx="15" cy="4" r="2.4" fill="#fff"/><circle cx="35" cy="4" r="2.4" fill="#fff"/>'+
     '<circle cx="36" cy="20" r="1.9" fill="#fff"/>';
  span.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="'+
    (MINI_KAIJU_PATHS[species]||MINI_KAIJU_PATHS.godzilla)+'" fill="'+hex+
    '" stroke="'+shadeHex(hex,.55)+'" stroke-width="1.8" stroke-linejoin="round"/>'+extra+'</svg>';
  return span;
}

/* ================= v1.9.0 CPU ROAMERS =================
   6-8 wild CPU kaiju roam the world (config roamers.count,
   default 7), max 2 per city, city cap 4 kaiju TOTAL. Permanent
   world: the server owns them (lazy tick, birth/rebirth by
   slot level-spread tier — Min from kaiju active in the last
   3 days, Max from ALL player kaiju — DP +/-spread%, config
   roamers.birthDpSpreadPct, default 30; roamers and deleted
   kaiju never count, and existing roamers are never
   rescaled; v1.16.3), empty-city
   damage to a per-visit randomized floor (v1.15.0: rolled
   50-70% on entry/claim, kept for that whole visit, roamer
   leaves when the city reaches its rolled floor),
   5-10min stays, travel glide, 10min rebirth re-roll,
   HP regen off-screen) and the city host claims + simulates +
   reports them. Offline peer mode: the lobby host (or solo
   player) runs the same rules locally and broadcasts them.
   Roamers fight to the death, never flee, and never rank on
   the leaderboard. Killing one transfers 20% of its DP; a
   roamer that kills you gains your 20% and grows. */
const roamerCfg=()=>WORLD_CONFIG.roamers||{};
/* v1.15.0 randomized empty-city floor: rolled once per roamer
   per city visit (entry or claim), persisted for that visit
   (server: roamers.attrs; local: on the roamer row), cleared
   on depart/death so the next city re-rolls. Range from
   config roamers.emptyCityFloorMinPct/MaxPct (50/70). */
function rollEmptyCityFloor(){
  const cfg=roamerCfg();
  const lo=cfg.emptyCityFloorMinPct==null?50:cfg.emptyCityFloorMinPct;
  const hi=Math.max(lo,cfg.emptyCityFloorMaxPct==null?70:cfg.emptyCityFloorMaxPct);
  const step=cfg.emptyCityFloorStepPct>0?cfg.emptyCityFloorStepPct:.1;
  return clamp(Math.round(Math.round((lo+Math.random()*(hi-lo))/step)*step*10000)/10000,0,100);
}
function ensureRoamerFloor(r){
  if(!r||r.state!=='city'||!r.citySlug)return null;
  if(r.emptyCityFloorPct==null||r.floorCitySlug!==r.citySlug){
    r.emptyCityFloorPct=rollEmptyCityFloor();
    r.floorCitySlug=r.citySlug;
  }
  return r.emptyCityFloorPct;
}
function clearRoamerFloor(r){
  if(r){r.emptyCityFloorPct=null;r.floorCitySlug=null;}
}
const isCpuId=id=>typeof id==='string'&&id.indexOf('cpu')===0;
function normalizeRoamer(r){
  if(!r||!r.id)return null;
  return{id:r.id,slot:r.slot,name:r.name||'ROAMER',species:r.species||'godzilla',
    colour:r.colour||'grey',dp:Math.max(0,Math.floor(r.dp||0)),
    level:levelFromDP(r.dp||0),hpPct:r.hpPct==null?100:clamp(r.hpPct,0,100),
    state:r.state||'city',citySlug:r.citySlug||null,fromSlug:r.fromSlug||null,
    toSlug:r.toSlug||null,departAt:r.departAt||null,arriveAt:r.arriveAt||null,
    stayUntil:r.stayUntil||null,respawnAt:r.respawnAt||null,
    emptyCityFloorPct:r.emptyCityFloorPct==null?null:clamp(r.emptyCityFloorPct,0,100),
    claimedBy:r.claimedBy||null,claimed:r.claimed==null?null:!!r.claimed,
    floorCitySlug:r.floorCitySlug||null,cpu:true,
    location:r.state==='city'?r.citySlug:'world'};
}
const aliveRoamers=()=>(KW.roamers||[]).filter(r=>r.state!=='dead');
/* Ghost-roamer prune: a roamer whose stay timer already expired
   (and no live host claim holds it) has departed on the server's
   next tick — showing it in the city is a ghost. Mark it
   travelling at once so pins/occupants/Players stop claiming
   it is inside; the next authoritative fetch replaces the row.
   Same for a travel arrival already due: not in the city until
   the server tick lands it, so it never counts as an occupant. */
function pruneStaleRoamers(now){
  now=now||Date.now();
  let changed=false;
  for(const r of KW.roamers||[]){
    if(r.state==='city'&&r.stayUntil&&r.stayUntil<=now&&!r.claimedBy){
      r.state='travel';r.fromSlug=r.citySlug;r.citySlug=null;
      r.toSlug=null;r.departAt=r.stayUntil;r.arriveAt=null;
      r.stayUntil=null;r.location='world';changed=true;
    }
  }
  return changed;
}
const cityRoamers=key=>{pruneStaleRoamers();
  return aliveRoamers().filter(r=>r.state==='city'&&r.citySlug===key);};

/* ---- local (offline peer mode) roamer authority ---- */
function localRoamerAuthority(){
  /* roamers worker online = it owns the roamers. It down
     (even with the main world up) = local roamers roam instead,
     so the game still works before kaiju-roamers-api is deployed. */
  if(WorldAPI.roamersOnline)return false;
  if(!WorldAPI.roamersConfigured||WorldAPI.roamersChecked){
    if(!featureEnabled('multiplayer'))return true; /* solo world */
    /* lobby host owns them; a guest adopts the host's broadcast.
       Still finding / offline = solo for now, so roam anyway —
       if a lobby host appears, their roamers replace these. */
    if(Presence.mode!=='guest')return true;
  }
  return false;
}
function localPickCity(fromSlug,rows){
  const cfg=roamerCfg();
  const playersIn={},cpuIn={},cpuTo={};
  for(const r of KW.roster||[])
    if(r.location&&r.location!=='world')playersIn[r.location]=(playersIn[r.location]||0)+1;
  for(const r of rows){
    if(r.state==='city')cpuIn[r.citySlug]=(cpuIn[r.citySlug]||0)+1;
    if(r.state==='travel'&&r.toSlug)cpuTo[r.toSlug]=(cpuTo[r.toSlug]||0)+1;
  }
  const eligible=CITY_KEYS.filter(key=>{
    if(key===fromSlug)return false;
    const cpu=(cpuIn[key]||0)+(cpuTo[key]||0);
    if(cpu>=cfg.maxPerCity)return false;
    if((playersIn[key]||0)+cpu>=MAX_CITY_PLAYERS)return false;
    if(cityEnterGate(key).blocked)return false;
    return true;
  });
  if(!eligible.length)return null;
  if(!fromSlug||!CITY_LATLON[fromSlug])return eligible[irnd(0,eligible.length-1)];
  const from=CITY_LATLON[fromSlug];
  const dist=key=>{const ll=CITY_LATLON[key];
    let dLon=Math.abs(ll.lon-from.lon);if(dLon>180)dLon=360-dLon;
    return Math.hypot(ll.lat-from.lat,dLon);};
  eligible.sort((a,b)=>dist(a)-dist(b));
  return eligible[irnd(0,Math.min(cfg.nearestCityChoices||3,eligible.length)-1)];
}
function localTravelMs(fromSlug,toSlug){
  const cfg=roamerCfg();
  if(!fromSlug||!toSlug||!CITY_LATLON[fromSlug]||!CITY_LATLON[toSlug])
    return cfg.travelMinutes*60000;
  const a=CITY_LATLON[fromSlug],b=CITY_LATLON[toSlug];
  let dLon=Math.abs(b.lon-a.lon);if(dLon>180)dLon=360-dLon;
  const dist=Math.hypot(b.lat-a.lat,dLon);
  return Math.round(cfg.travelMinutes*60000*clamp(dist/(cfg.travelDistanceBaseDeg||60),cfg.travelFactorMin==null?.5:cfg.travelFactorMin,cfg.travelFactorMax==null?2:cfg.travelFactorMax));
}
const localStayMs=()=>Math.round((roamerCfg().stayMinMinutes+
  Math.random()*(roamerCfg().stayMaxMinutes-roamerCfg().stayMinMinutes))*60000);
/* Birth/rebirth DP (v1.16.3 level-spread tiers, active Min):
   Min level = the birthTierMinPercentile (default 20th)
   percentile level of kaiju ACTIVE in the last
   birthTierActiveDays (default 3 days) — the roamers worker
   reads kaiju.last_active_at (presence login/heartbeat,
   backfilled from updated_at/hp_updated_at/session last_seen)
   in D1, so quitters age out of the weak tier and returning
   or new players re-aim it at once. Max level = the highest
   level of ALL player kaiju, active or not. Each slot sits
   at Min + fraction x (Max-Min) LEVELS, fractions from config
   roamers.birthTierSpreadFractions (default
   [0,.2,.2,.2,.4,.4,.6]: 1 weak, 3 medium, 2 medium-high,
   1 high; slots past the list cycle it). Levels, not raw DP:
   DP is quadratic, so a DP spread would leave no roamers
   where most players actually are. The target level converts
   back to DP on the progression curve, then rolls
   +/-roamers.birthDpSpreadPct (default 30). Roamers are
   excluded entirely and existing roamers are never rescaled;
   only a birth/rebirth rolls, in its own slot's tier.
   Locally (ALONE sandbox / roamers worker down) the phone
   has no last_active_at for other players, so the same rule
   is approximated with what it knows: Min over the kaiju it
   knows are active (online roster + my current kaiju), Max
   over every player kaiju it knows (own list + all-time
   leaderboard + roster, de-duplicated by name, freshest copy
   winning, my current local DP last). Nobody known active =
   Min falls back to all known, like the worker. Percentile
   = linear interpolation between the nearest ranks. */
function percentileLevelOf(levels,pct){
  if(!levels.length)return null;
  const s=levels.slice().sort((a,b)=>a-b);
  const rank=(s.length-1)*clamp(pct,0,100)/100;
  const lo=Math.floor(rank),hi=Math.ceil(rank);
  return s[lo]+(s[hi]-s[lo])*(rank-lo);
}
function localPlayerLevelSets(){
  const allByKey=new Map(),activeByKey=new Map();
  const addTo=(map,k,dp)=>{
    if(!k||k.cpu||isCpuId(k.id)||k.deletedAt||k.deleted)return;
    const key=k.name?'name:'+nameKeyOf(k.name):(k.id?'id:'+k.id:null);
    if(key)map.set(key,Math.max(0,dp==null?k.dp||0:dp));
  };
  for(const k of loadKaijuList())addTo(allByKey,k);
  for(const r of KW.board||[])addTo(allByKey,r);   /* all, on+off */
  for(const r of KW.roster||[]){addTo(allByKey,r);addTo(activeByKey,r);}
  if(KW.profile){addTo(allByKey,KW.profile,KW.profile.dp||0);
    addTo(activeByKey,KW.profile,KW.profile.dp||0);} /* freshest */
  const levels=map=>[...map.values()].map(dp=>levelFromDP(dp));
  return{allLevels:levels(allByKey),activeLevels:levels(activeByKey)};
}
function localAllPlayerLevels(){return localPlayerLevelSets().allLevels;}
function localActivePlayerLevels(){
  return localPlayerLevelSets().activeLevels;}
function roamerBirthTier(slot,levels){
  /* levels: {activeLevels,allLevels} (a plain array = both) */
  const allLevels=Array.isArray(levels)?levels
    :(levels&&levels.allLevels)||[];
  const activeLevels=Array.isArray(levels)?levels
    :(levels&&levels.activeLevels)||[];
  if(!allLevels.length)return null;
  const cfg=roamerCfg();
  const minLevels=activeLevels.length?activeLevels:allLevels;
  const minLevel=percentileLevelOf(minLevels,
    cfg.birthTierMinPercentile==null?20:cfg.birthTierMinPercentile);
  const maxLevel=Math.max.apply(null,allLevels);
  const fractions=(cfg.birthTierSpreadFractions&&
    cfg.birthTierSpreadFractions.length)
    ?cfg.birthTierSpreadFractions:[0,.2,.2,.2,.4,.4,.6];
  const slotIndex=Math.abs(Math.trunc(slot||0))%fractions.length;
  const fraction=clamp(fractions[slotIndex],0,1);
  const targetLevel=clamp(minLevel+fraction*(maxLevel-minLevel),
    1,LEVEL_CAP);
  const curve=WORLD_CONFIG.progression.levelCurve;
  const baseDp=curve.coefficient*
    Math.pow(Math.max(0,targetLevel-1),curve.exponent);
  return{minLevel,maxLevel,fraction,targetLevel,baseDp,
    activeCount:activeLevels.length,count:allLevels.length};
}
function localBirthDp(slot){
  const cfg=roamerCfg();
  const tier=roamerBirthTier(slot,localPlayerLevelSets());
  const base=tier?tier.baseDp:cfg.fallbackDp; /* none known */
  const spread=cfg.birthDpSpreadPct/100;
  return Math.max(0,Math.round(base*(1+(Math.random()*2-1)*spread)));
}
function localRoamerName(rows){
  const taken=new Set();
  for(const r of KW.roster||[])taken.add(nameKeyOf(r.name));
  for(const r of KW.board||[])taken.add(nameKeyOf(r.name));
  for(const k of loadKaijuList())taken.add(nameKeyOf(k.name));
  for(const r of rows)if(r.state!=='dead')taken.add(nameKeyOf(r.name));
  const pool=(roamerCfg().names||[]).slice();
  for(let i=pool.length-1;i>0;i--){const j=irnd(0,i);[pool[i],pool[j]]=[pool[j],pool[i]];}
  for(const n of pool)if(!taken.has(nameKeyOf(n)))return n;
  const cfg=roamerCfg();
  for(let n=2;n<=(cfg.nameVariantMaxSuffix||99);n++)for(const name of pool){
    const cand=(name+' '+n).slice(0,cfg.nameMaxLength||24);
    if(!taken.has(nameKeyOf(cand)))return cand;
  }
  return 'ROAMER '+irnd(10000,99999);
}
function localDepart(r,rows,now){
  clearRoamerFloor(r); /* visit over: next city re-rolls */
  const dest=localPickCity(r.citySlug||r.toSlug,rows);
  r.fromSlug=r.citySlug||r.toSlug||dest;
  r.citySlug=null;r.stayUntil=null;r.claimedBy=null;
  r.state='travel';r.toSlug=dest||r.fromSlug;
  r.departAt=now;r.arriveAt=now+(dest?localTravelMs(r.fromSlug,dest):(roamerCfg().noDestinationRetryMinutes||1)*60000);
  r.lastTickAt=now;
}
function localRoamerTick(){
  /* FAIL-CLOSED: local roamers only in sandbox, or permanent
     play with a confirmed lease (roamers worker down fallback) */
  if(KW.profile&&KW.profile.server&&!KW.profile.sandbox&&
      !leaseConfirmed())return;
  const cfg=roamerCfg();
  if(!cfg.enabled||cfg.count<=0){KW.roamers=[];return;}
  if(!localRoamerAuthority())return;
  const now=Date.now();
  if(!KW.localRoamers)KW.localRoamers=[];
  const rows=KW.localRoamers;
  const playersIn={};
  for(const r of KW.roster||[])
    if(r.location&&r.location!=='world')playersIn[r.location]=(playersIn[r.location]||0)+1;
  if(KW.profile&&KW.profile.location&&KW.profile.location!=='world'&&
     !(KW.roster||[]).some(r=>r.id===KW.profile.id))
    playersIn[KW.profile.location]=(playersIn[KW.profile.location]||0)+1;
  /* births / rebirths */
  for(let slot=0;slot<cfg.count;slot++){
    let r=rows.find(x=>x.slot===slot);
    if(r&&!(r.state==='dead'&&(r.respawnAt==null||r.respawnAt<=now)))continue;
    const dest=localPickCity(null,rows);
    const born={id:r?r.id:'cpu-local-'+slot+'-'+now.toString(36),slot,
      name:localRoamerName(rows),
      species:SPECIES_ORDER[irnd(0,SPECIES_ORDER.length-1)]||'godzilla',
      colour:COLOUR_ORDER[irnd(0,COLOUR_ORDER.length-1)]||'grey',
      dp:localBirthDp(slot),hpPct:cfg.birthHpPct==null?100:cfg.birthHpPct,hpUpdatedAt:now,
      state:dest?'city':'travel',citySlug:dest,
      fromSlug:dest,toSlug:dest?null:(CITY_KEYS[0]||null),
      departAt:dest?null:now,arriveAt:dest?null:now+(cfg.noDestinationRetryMinutes||1)*60000,
      stayUntil:dest?now+localStayMs():null,respawnAt:null,bornAt:now,
      emptyCityFloorPct:dest?rollEmptyCityFloor():null,
      floorCitySlug:dest||null,
      claimedBy:null,lastTickAt:now,cpu:true};
    if(r)Object.assign(r,born);else rows.push(born);
  }
  for(const r of rows){
    if(r.state==='dead')continue;
    const elapsedMin=Math.max(0,now-(r.lastTickAt||now))/60000;
    if(r.state==='travel'){
      r.hpPct=clamp(r.hpPct+cfg.hpRegenPctPerMin*elapsedMin,0,100);
      r.hpUpdatedAt=now;r.lastTickAt=now;
      if(r.arriveAt!=null&&r.arriveAt<=now){
        const cpuThere=rows.filter(x=>x!==r&&x.state==='city'&&x.citySlug===r.toSlug).length;
        const total=cpuThere+(playersIn[r.toSlug]||0);
        if(r.toSlug&&CITY_KEYS.includes(r.toSlug)&&cpuThere<cfg.maxPerCity&&
           total<MAX_CITY_PLAYERS&&!cityEnterGate(r.toSlug).blocked){
          r.state='city';r.citySlug=r.toSlug;r.fromSlug=null;r.toSlug=null;
          ensureRoamerFloor(r); /* roll this visit's floor on entry */
          r.departAt=null;r.arriveAt=null;
          r.stayUntil=(playersIn[r.citySlug]||0)>0?null:now+localStayMs();
        }else localDepart(r,rows,now);
      }
      continue;
    }
    /* in a city */
    ensureRoamerFloor(r); /* roll once for this visit, then keep it */
    const playersHere=playersIn[r.citySlug]||0;
    if(playersHere>0){r.stayUntil=null;r.lastTickAt=now;continue;}
    r.hpPct=clamp(r.hpPct+cfg.hpRegenPctPerMin*elapsedMin,0,100);
    r.hpUpdatedAt=now;
    if(r.stayUntil==null){r.stayUntil=now+localStayMs();r.lastTickAt=now;continue;}
    /* empty-city damage down to THIS visit's rolled floor,
       then leave. Never raise standing back up to the floor:
       another roamer (or a player) may already have pushed
       the city below this roamer's floor. */
    const floor=ensureRoamerFloor(r);
    const st=KW.cities[r.citySlug]||{recoveryBase:100,emptySince:null,occupantCount:0,attrs:{}};
    let standing=recoveryNow(st,now);
    if(elapsedMin>0&&cfg.emptyCityDamagePctPerMin>0&&standing>floor)
      standing=Math.max(floor,
        standing-cfg.emptyCityDamagePctPerMin*elapsedMin);
    const cpuHere=rows.filter(x=>x.state==='city'&&x.citySlug===r.citySlug).length;
    const newSt={recoveryBase:Math.round(standing*10)/10,emptySince:null,
      occupantCount:cpuHere,hostName:null,updatedAt:now,attrs:st.attrs||{}};
    KW.cities[r.citySlug]=newSt;
    if(!isSandbox())saveCityCache(KW.cities);
    r.lastTickAt=now;
    if(standing<=floor+.001||now>=r.stayUntil)
      localDepart(r,rows,now);
  }
  KW.roamers=rows.map(r=>normalizeRoamer(Object.assign({},r,
    {hpPct:Math.round(r.hpPct*10)/10}))).filter(Boolean);
  Presence.setRoamers(KW.roamers);
}
function applyLocalRoamerReport(msg){
  if(!localRoamerAuthority()||!KW.localRoamers)return;
  const now=Date.now();
  for(const rep of (msg.reports||[]).slice(0,roamerCfg().maxReportsPerRequest||8)){
    const r=KW.localRoamers.find(x=>x.id===rep.id);
    if(!r||r.state==='dead')continue;
    const gainCap=roamerCfg().maxDpGainPerReport;
    let delta=Math.trunc(rep.dpDelta||0);
    if(gainCap!=null&&delta>gainCap)delta=gainCap;
    r.dp=Math.max(0,r.dp+delta);
    if(rep.dead){
      r.state='dead';r.hpPct=0;r.citySlug=null;r.claimedBy=null;
      clearRoamerFloor(r);
      r.respawnAt=now+roamerCfg().respawnMinutes*60000;
    }else{
      if(rep.hpPct!=null)r.hpPct=clamp(rep.hpPct,0,100);
      r.hpUpdatedAt=now;r.claimedBy=msg.fromId||r.claimedBy;
      r.stayUntil=null;r.lastTickAt=now;
    }
  }
  localRoamerTick();
  if(KW.screen==='world'){refreshRoster();refreshPinsAndCities();}
}
function startRoamerTimer(){
  if(KW.roamerTimer)return;
  KW.roamerTimer=setInterval(()=>{
    if(WorldAPI.roamersOnline)return;
    localRoamerTick();
    if(KW.screen==='world'&&localRoamerAuthority()){
      refreshRoster();refreshPinsAndCities();
    }
  },4000);
}

/* ---- city host: claim, spawn, report ---- */
/* v1.15.6 corner entry: every kaiju entering a city — host,
   guest or CPU roamer — starts in one of the four map corners,
   never the centre. The host picks (authoritative, so guests
   and the shadow host all see the same spot): corners are
   shuffled, an occupied corner is skipped, and the entrant's
   previous corner is avoided when another corner is free, so
   entries do not repeat the same corner back-to-back. Each
   city's authored corner anchors (BATTLE_SPAWNS, on land in
   the corner districts) are nudged to the nearest safe spot:
   inset from the map edge, on dry land (v1.15.10: a land
   corner always beats a water corner), clear of standing
   buildings/landmarks. Facing is always toward the centre. */
function cityEntryAnchors(key){
  const authored=(typeof BATTLE_SPAWNS!=='undefined'&&BATTLE_SPAWNS[key])||null;
  if(authored&&authored.length===4)return authored;
  const ix=420,iy=420;
  return[{x:ix,y:iy},{x:WORLD.w-ix,y:WORLD.h-iy},
    {x:WORLD.w-ix,y:iy},{x:ix,y:WORLD.h-iy}];
}
function pickCityEntrySpawn(key,avoidCorner){
  const city=cityDef(key),inset=360,clearOfKaiju=700;
  const occupants=CS&&CS.key===key?[...CS.players.values()]:[];
  const offsets=[];for(let d=-540;d<=540;d+=90)offsets.push(d);
  const options=cityEntryAnchors(key).map((anchor,corner)=>{
    /* a corner is occupied when a kaiju entered there (even if it
       has since walked off) or is standing near its anchor */
    const anchorOccupied=occupants.some(q=>q.entryCorner===corner||
      Math.hypot(q.x-anchor.x,q.y-anchor.y)<700);
    let best=null;
    for(const dx of offsets)
      for(const dy of offsets){
        const x=clamp(anchor.x+dx,inset,WORLD.w-inset);
        const y=clamp(anchor.y+dy,inset,WORLD.h-inset);
        /* v1.15.10: dry land only counts — not sea, not a river,
           not a bridge over water (kaiju may wade in later, but
           nobody spawns swimming) */
        const land=typeof dryLandAt!=='function'||dryLandAt(city,x,y);
        const blocked=typeof blockedSpot==='function'&&blockedSpot(city,x,y,18);
        let buildingDist=320;
        if(CS&&CS.key===key&&CS.buildings&&CS.buildings.length)
          for(const b of buildingsNear(x,y,320))
            if(b.alive)buildingDist=Math.min(buildingDist,Math.hypot(b.x-x,b.y-y));
        let occupantDist=Infinity;
        for(const q of occupants)
          occupantDist=Math.min(occupantDist,Math.hypot(q.x-x,q.y-y));
        const offset=Math.hypot(x-anchor.x,y-anchor.y);
        /* dense building grids cap real clearance near ~90, so
           score clearance itself (capped) minus a small pull back
           toward the authored anchor and a park/road penalty */
        const score=Math.min(buildingDist,120)*1.3-offset*.25-(blocked?12:0);
        const cand={x,y,corner,anchorOccupied,
          name:(y<WORLD.h/2?'N':'S')+(x<WORLD.w/2?'W':'E'),
          land,blocked,score,buildingDist,occupantDist,offset,
          heading:Math.atan2(WORLD.w/2-x,WORLD.h/2-y)};
        if(!best||(cand.land&&!best.land)||
          (cand.land===best.land&&
            (cand.score>best.score+30||
              (Math.abs(cand.score-best.score)<=30&&
                ((cand.occupantDist<clearOfKaiju||best.occupantDist<clearOfKaiju)
                  ?cand.occupantDist>best.occupantDist
                  :cand.score>best.score)))))
          best=cand;
      }
    return best;
  });
  const order=[0,1,2,3];
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  let ranked=order.map(i=>options[i]);
  /* v1.15.10: land corners first — a water corner is only ever
     picked when every corner's best spot is water */
  const landRanked=ranked.filter(o=>o.land);
  if(landRanked.length)ranked=landRanked;
  let pool=ranked.filter(o=>!o.anchorOccupied&&o.occupantDist>=clearOfKaiju);
  if(pool.length>1&&avoidCorner!=null){
    const fresh=pool.filter(o=>o.corner!==avoidCorner);
    if(fresh.length)pool=fresh;
  }
  if(pool.length)return pool[0];
  /* free corner but someone is standing near it: roomiest of those,
     then every corner occupied: roomiest corner spot overall */
  pool=ranked.filter(o=>!o.anchorOccupied);
  return (pool.length?pool:ranked).slice().sort((a,b)=>
    (b.occupantDist-a.occupantDist)||
    ((a.corner===avoidCorner)-(b.corner===avoidCorner)))[0];
}
function placeAtCityEntry(p,spawn){
  p.x=spawn.x;p.y=spawn.y;p.tx=spawn.x;p.ty=spawn.y;
  p.heading=spawn.heading;p.entryCorner=spawn.corner;
  return p;
}
function welcomePlayerStates(){
  return[...CS.players.values()].map(q=>({id:q.id,
    x:Math.round(q.x),y:Math.round(q.y),
    heading:+q.heading.toFixed(3),corner:q.entryCorner}));
}
function spawnCityRoamer(roamer,arriving){
  if(!CS||CS.role!=='host'||CS.players.has(roamer.id))return null;
  if(CS.players.size>=MAX_CITY_PLAYERS)return null;
  const profile={id:roamer.id,name:roamer.name,species:roamer.species,
    colour:roamer.colour,dp:roamer.dp,level:levelFromDP(roamer.dp),
    hpPct:roamer.hpPct,hpUpdatedAt:Date.now(),cpu:true,server:false};
  CS.lastEntryCorners=CS.lastEntryCorners||{};
  const spawn=pickCityEntrySpawn(CS.key,CS.lastEntryCorners[roamer.id]);
  CS.lastEntryCorners[roamer.id]=spawn.corner;
  const p=placeAtCityEntry(makePlayerEntity(profile,spawn.x,spawn.y),spawn);
  p.isCpu=true;
  p.ai={thinkT:rnd(0,.4),atkT:rnd(.6,1.4),targetId:null,tx:spawn.x,ty:spawn.y,
    beamHoldT:0,strafe:Math.random()<.5?-1:1,strafeT:rnd(2,4),wanderT:0};
  CS.players.set(p.id,p);
  ensurePlayerModel(p);
  return p;
}
async function claimCityRoamers(session){
  session=session||CS;
  if(!session||session.role!=='host'||!roamerCfg().enabled)return;
  if(session.claimingRoamers)return;
  session.claimingRoamers=true;
  try{
  const shownBefore=cityRoamers(session.key);
  let list=null,authoritative=false;
  if(WorldAPI.roamersOnline&&leaseConfirmed()){
    /* Presence heartbeat with location=city FIRST: the roamers
       worker tick on claim counts players in the city from
       legacy presence. Claiming before our city presence lands
       let the tick depart a stay-expired roamer as if the city
       were empty — shown on the globe, gone on entry (ghost). */
    if(KW.profile)KW.profile.location=session.key;
    await PresenceLease.heartbeatNow();
    if(CS!==session||session.role!=='host')return;
    let r=await WorldAPI.claimRoamers(KW.profile.id,session.key);
    if(CS!==session||session.role!=='host')return;
    if(!r||!Array.isArray(r.roamers)){
      /* claim failed: one retry, then a fresh authoritative list.
         Materialize only roamers the fresh list still places in
         this city; anything else is a ghost and is removed. */
      await new Promise(res=>setTimeout(res,1200));
      if(CS!==session||session.role!=='host')return;
      r=await WorldAPI.claimRoamers(KW.profile.id,session.key);
      if(CS!==session||session.role!=='host')return;
    }
    if(r&&Array.isArray(r.roamers)){
      list=r.roamers.map(normalizeRoamer).filter(Boolean);
      authoritative=true;
    }else{
      const fresh=await WorldAPI.fetchRoamers();
      if(CS!==session||session.role!=='host')return;
      if(fresh&&Array.isArray(fresh.roamers)){
        KW.roamers=fresh.roamers.map(normalizeRoamer).filter(Boolean);
        KW.localRoamers=null;pruneStaleRoamers();
        list=cityRoamers(session.key);
        authoritative=true;
      }else list=shownBefore; /* roamers worker unreachable: materialize shown, report later */
    }
  }else{
    localRoamerTick();
    list=cityRoamers(session.key);
    authoritative=true;
    if(localRoamerAuthority()&&KW.localRoamers)
      for(const r of KW.localRoamers)
        if(r.state==='city'&&r.citySlug===session.key){
          ensureRoamerFloor(r); /* claim rolls if entry did not */
          r.claimedBy=KW.profile.id;r.stayUntil=null;r.lastTickAt=Date.now();
        }
  }
  if(authoritative){
    /* Roster vs spawn authoritative: merge the claim result into
       the globe list at once. Roamers shown here but absent from
       the claim have departed — remove the ghost promptly
       (entity + pins + Players), never leave it displayed. */
    const claimedIds=new Set(list.map(r=>r.id));
    const ghosts=shownBefore.filter(r=>!claimedIds.has(r.id));
    for(const g of ghosts){
      const row=(KW.roamers||[]).find(r=>r.id===g.id);
      if(row&&row.state==='city'&&row.citySlug===session.key){
        row.state='travel';row.fromSlug=session.key;row.citySlug=null;
        row.toSlug=null;row.stayUntil=null;row.claimedBy=null;
        row.location='world';
      }
      const ent=CS.players.get(g.id);
      if(ent&&ent.isCpu&&!ent.dead){
        CS.players.delete(g.id);
        CS.events.push({k:'toast',txt:'🤖 '+g.name+' already left the city'});
      }
    }
    for(const r of list){
      const row=(KW.roamers||[]).find(x=>x.id===r.id);
      if(row)Object.assign(row,r);else KW.roamers.push(r);
    }
    if(ghosts.length&&!list.length)
      showToast('🤖 '+ghosts.map(g=>g.name).join(', ')+
        ' already left — the city is empty.',4200);
    refreshRoster();refreshPinsAndCities();
  }
  let spawned=0;
  for(const roamer of list){
    if(roamer.state!=='city')continue;
    if(roamer.claimed===false)continue; /* another live host owns it */
    if(!CS.players.has(roamer.id)){
      if(spawnCityRoamer(roamer,session.welcomed&&spawned>=0&&CS.time>5))spawned++;
      else if(CS.players.size>=MAX_CITY_PLAYERS&&
          WorldAPI.roamersOnline&&leaseConfirmed()){
        /* city full of players: release the claim so the roamer
           is not held as a ghost occupant nobody can see */
        WorldAPI.releaseRoamers(KW.profile.id,session.key,[]);
        const row=(KW.roamers||[]).find(r=>r.id===roamer.id);
        if(row)row.claimedBy=null;
      }
    }
  }
  if(spawned){
    const names=list.filter(r=>CS.players.has(r.id)).map(r=>'🤖 '+r.name).join(', ');
    showToast(names+' '+(list.length>1?'are':'is')+' in this city — fight to the death!',4200);
    CS.events.push({k:'toast',txt:names+' in the city! 🤖'});
    try{SFX.roar(list[0].species,.9);}catch(e){}
  }
  refreshHudPlayers();updateHudSub();
  if(CS&&CS.role==='host')reportCityState(CS.players.size,KW.profile.name,false);
  }finally{session.claimingRoamers=false;}
}
function buildRoamerReports(session){
  const reports=[];
  session.roamerEventSeq=session.roamerEventSeq||0;
  for(const p of session.players.values()){
    if(!p.isCpu&&!(p.profile&&p.profile.cpu))continue;
    const delta=(session.dpLedger&&session.dpLedger[p.id])||0;
    reports.push({id:p.id,dpDelta:delta,
      hpPct:p.dead?0:Math.round(clamp(p.hp/p.maxhp*100,0,100)*10)/10,
      dead:!!p.dead,killerId:p.killedBy||null,
      eventId:session.key+':'+p.id+':'+(++session.roamerEventSeq)+':'+Date.now()});
  }
  return reports;
}
async function reportCityRoamers(session,release){
  session=session||CS;
  if(!session||session.role!=='host')return false;
  const hasCpu=[...session.players.values()]
    .some(p=>p.isCpu||(p.profile&&p.profile.cpu));
  if(!hasCpu&&!(session.roamerOutbox&&session.roamerOutbox.length))return true;
  if(!session.roamerOutbox||!session.roamerOutbox.length)
    session.roamerOutbox=buildRoamerReports(session);
  const reports=session.roamerOutbox;
  if(!reports.length)return true;
  let ack=false;
  if(WorldAPI.roamersOnline&&leaseConfirmed()){
    const r=release
      ?await WorldAPI.releaseRoamers(KW.profile.id,session.key,reports)
      :await WorldAPI.reportRoamers(KW.profile.id,session.key,reports);
    ack=!!r;
  }else{
    Presence.sendRoamerReport(session.key,reports);
    ack=true; /* local authority / relay applies it */
    if(release&&localRoamerAuthority()&&KW.localRoamers)
      for(const r of KW.localRoamers)
        if(r.state==='city'&&r.citySlug===session.key&&
           r.claimedBy===(KW.profile&&KW.profile.id)){
          r.claimedBy=null;r.stayUntil=null;r.lastTickAt=Date.now();
        }
  }
  if(ack){
    for(const rep of reports)
      if(session.dpLedger&&rep.dpDelta){
        session.dpLedger[rep.id]=(session.dpLedger[rep.id]||0)-rep.dpDelta;
        if(!session.dpLedger[rep.id])delete session.dpLedger[rep.id];
      }
    session.roamerOutbox=[];
  }
  return ack;
}

/* ---- roamer AI: smash buildings, fight players to the death ----
   v1.15.3 fight-back fix. The old AI strafed sideways around its
   foe at desiredRange 310 while heading followed the movement
   vector, so it faced ~90° away from the player: HIT (frontal arc,
   range 285) whiffed sideways, and 310 sat in a dead zone — too
   far to hit (<275), too close to beam (>320) — so an attacked
   roamer mostly swung at air. Now roamers FACE their foe while
   strafing (input.face, applied in hostSim), melee species hold
   inside hit range, the beam band overlaps hit range (no dead
   zone), attacks only fire when actually facing the foe, and
   getting hurt locks onto the attacker instantly (damagePlayer).
   The range caps below also repair the old seeded D1 config
   values in code, so no SQL update is needed for the fix to land
   live; D1 can still tune everything closer/faster. */
function roamerAI(p,dt){
  const cfg=roamerCfg(),ac=cfg.ai||{};
  if(!p.ai)p.ai={thinkT:0,atkT:ac.initialAttackDelaySec==null?1:ac.initialAttackDelaySec,
    targetId:null,tx:p.x,ty:p.y,beamHoldT:0,strafe:1,
    strafeT:ac.initialStrafeSec==null?3:ac.initialStrafeSec,wanderT:0};
  const ai=p.ai;
  ai.thinkT-=dt;ai.atkT-=dt;ai.strafeT-=dt;
  if(ai.strafeT<=0){ai.strafeT=rnd(ac.strafeMinSec==null?2:ac.strafeMinSec,ac.strafeMaxSec==null?4.5:ac.strafeMaxSec);ai.strafe*=-1;}
  if(ai.thinkT<=0){
    ai.thinkT=ac.thinkIntervalSec==null?.35:ac.thinkIntervalSec;
    /* target: whoever hurt me recently (locked on, any distance —
       sniping a roamer earns a chase), else nearest player close */
    let target=null,bd=1e12;
    const mem=ac.aggroMemorySec==null?20:ac.aggroMemorySec;
    const atk=p.lastAttacker?CS.players.get(p.lastAttacker):null;
    if(atk&&!atk.dead&&!atk.isCpu&&!(atk.profile&&atk.profile.cpu)&&
       CS.time-(p.lastHurt||-99)<mem)target=atk;
    else for(const q of CS.players.values()){
      if(q.id===p.id||q.dead||q.isCpu||(q.profile&&q.profile.cpu))continue;
      const d=Math.hypot(q.x-p.x,q.y-p.y);
      if(d<(cfg.aggroRange||2200)&&d<bd){bd=d;target=q;}
    }
    ai.targetId=target?target.id:null;
    if(!target){
      /* smash the city: nearest building, landmarks are tasty */
      let bb=null,bdd=1e12;
      for(const b of buildingsNear(p.x,p.y,ac.buildingSearchRange==null?1500:ac.buildingSearchRange)){
        if(!b.alive)continue;
        const d=Math.hypot(b.x-p.x,b.y-p.y)*(b.landmark?(ac.landmarkPreferenceFactor==null?.55:ac.landmarkPreferenceFactor):1);
        if(d<bdd){bdd=d;bb=b;}
      }
      if(bb){ai.tx=bb.x;ai.ty=bb.y;ai.buildingId=bb.id;}
      else{
        ai.buildingId=null;ai.wanderT-=1;
        if(ai.wanderT<=0){ai.wanderT=ac.wanderIntervalTicks==null?8:ac.wanderIntervalTicks;
          ai.tx=rnd(ac.wanderMarginX==null?500:ac.wanderMarginX,WORLD.w-(ac.wanderMarginX==null?500:ac.wanderMarginX));ai.ty=rnd(ac.wanderMarginY==null?450:ac.wanderMarginY,WORLD.h-(ac.wanderMarginY==null?450:ac.wanderMarginY));}
      }
    }
  }
  const target=ai.targetId?CS.players.get(ai.targetId):null;
  let tx,ty,dist;
  if(target&&!target.dead){tx=target.x;ty=target.y;}
  else{tx=ai.tx;ty=ai.ty;}
  dist=Math.hypot(tx-p.x,ty-p.y);
  const dx=dist>1?(tx-p.x)/dist:0,dy=dist>1?(ty-p.y)/dist:0;
  let mx=0,my=0,mag=0;
  const species=p.profile.species;
  const hitRange=(ac.hitRange==null?275:ac.hitRange)*KAIJU_BASE_SCALE; /* v1.18.3 smaller kaiju, shorter reach */
  let desired=(ac.desiredRangeBySpecies&&ac.desiredRangeBySpecies[species]!=null)
    ?ac.desiredRangeBySpecies[species]:(ac.desiredRange==null?225:ac.desiredRange);
  /* melee species hold INSIDE hit range (Mothra is ranged and keeps
     her distance); caps repair old seeded config, see header */
  if(species!=='mothra')desired=Math.min(desired,hitRange-40);
  /* beam band overlaps melee range: no dead zone to hover in */
  const beamMin=Math.min(ac.beamMinRange==null?200:ac.beamMinRange,hitRange-60);
  /* 1 = facing the foe square-on; point blank always counts */
  const facing=dist<78*KAIJU_BASE_SCALE?1:dx*Math.sin(p.heading)+dy*Math.cos(p.heading);
  if(ai.beamHoldT>0){
    ai.beamHoldT-=dt;
    mx=dx;my=dy;mag=ac.beamHoldMoveMag==null?.55:ac.beamHoldMoveMag; /* close in while charging */
  }else if(target&&!target.dead){
    if(p.spinT>0){mx=dx;my=dy;mag=1;} /* Gamera jet spin: charge the foe */
    else if(dist>desired+Math.min(ac.approachBuffer==null?45:ac.approachBuffer,50)){mx=dx;my=dy;mag=1;}
    else if(dist<desired-Math.min(ac.retreatBuffer==null?55:ac.retreatBuffer,60)){mx=-dx*.7-dy*ai.strafe*.7;my=-dy*.7+dx*ai.strafe*.7;mag=ac.retreatMoveMag==null?.8:ac.retreatMoveMag;}
    else{mx=-dy*ai.strafe;my=dx*ai.strafe;mag=ac.strafeMoveMag==null?.65:ac.strafeMoveMag;}
    if(ai.atkT<=0&&p.stunT<=0&&p.liftT<=0){
      if(facing<.45)ai.atkT=.12; /* still turning toward the foe: don't swing sideways */
      else{
        const spRange=(ac.specialRangeBySpecies&&ac.specialRangeBySpecies[species]!=null)
          ?ac.specialRangeBySpecies[species]:(ac.specialRangeFallback==null?420:ac.specialRangeFallback);
        const canBeam=dist>beamMin&&dist<(ac.beamMaxRange==null?980:ac.beamMaxRange)&&
          p.energy>=(ac.beamMinEnergy==null?28:ac.beamMinEnergy)&&!p.charging;
        const startBeam=()=>{
          ai.beamHoldT=Math.random()<(ac.beamTapChance==null?.35:ac.beamTapChance)?rnd(ac.beamTapHoldMinSec==null?.1:ac.beamTapHoldMinSec,ac.beamTapHoldMaxSec==null?.25:ac.beamTapHoldMaxSec):rnd(ac.beamHoldMinSec==null?.55:ac.beamHoldMinSec,ac.beamHoldMaxSec==null?1.3:ac.beamHoldMaxSec);
          ai.atkT=ai.beamHoldT+rnd(ac.beamCooldownMinSec==null?.7:ac.beamCooldownMinSec,ac.beamCooldownMaxSec==null?1.6:ac.beamCooldownMaxSec);
        };
        /* mix it up like Rampage CPU: beam sometimes at mid range,
           HIT up close, special when ready, stomp last (weak vs kaiju) */
        if(canBeam&&dist>hitRange-30&&Math.random()<(ac.beamChance==null?.35:ac.beamChance))startBeam();
        else if(dist<hitRange&&p.cds.hit<=0){hostAction(p.id,{k:'hit'});ai.atkT=rnd(ac.hitCooldownMinSec==null?.4:ac.hitCooldownMinSec,ac.hitCooldownMaxSec==null?.95:ac.hitCooldownMaxSec);}
        else if(dist<spRange&&p.cds.special<=0&&Math.random()<(ac.specialChance==null?.75:ac.specialChance)){
          hostAction(p.id,{k:'special'});ai.atkT=rnd(ac.specialCooldownMinSec==null?.6:ac.specialCooldownMinSec,ac.specialCooldownMaxSec==null?1.2:ac.specialCooldownMaxSec);}
        else if(dist<(ac.stompRange==null?245:ac.stompRange)&&p.cds.stomp<=0){hostAction(p.id,{k:'stomp'});ai.atkT=rnd(ac.stompCooldownMinSec==null?.5:ac.stompCooldownMinSec,ac.stompCooldownMaxSec==null?1.1:ac.stompCooldownMaxSec);}
        else if(canBeam)startBeam();
        else ai.atkT=rnd(ac.idleCooldownMinSec==null?.25:ac.idleCooldownMinSec,ac.idleCooldownMaxSec==null?.6:ac.idleCooldownMaxSec);
      }
    }
  }else{
    /* building / wander mode */
    if(dist>(ac.buildingApproachRange==null?150:ac.buildingApproachRange)){mx=dx;my=dy;mag=1;}
    else{mx=dx;my=dy;mag=ac.buildingNearMoveMag==null?.35:ac.buildingNearMoveMag;}
    if(ai.atkT<=0&&p.stunT<=0&&p.liftT<=0&&facing>=.45){
      const b=ai.buildingId!=null?CS.buildings[ai.buildingId]:null;
      if(b&&b.alive&&dist<speciesDef(species).stompR+(ac.buildingStompExtraRange==null?70:ac.buildingStompExtraRange)&&p.cds.stomp<=0){
        hostAction(p.id,{k:'stomp'});ai.atkT=rnd(ac.buildingStompCooldownMinSec==null?.5:ac.buildingStompCooldownMinSec,ac.buildingStompCooldownMaxSec==null?1:ac.buildingStompCooldownMaxSec);
      }else if(b&&b.alive&&dist>(ac.buildingBeamMinRange==null?340:ac.buildingBeamMinRange)&&dist<(ac.buildingBeamMaxRange==null?850:ac.buildingBeamMaxRange)&&p.energy>=(ac.buildingBeamMinEnergy==null?40:ac.buildingBeamMinEnergy)&&
               Math.random()<(ac.buildingBeamChance==null?.4:ac.buildingBeamChance)&&!p.charging){
        ai.beamHoldT=rnd(ac.buildingBeamHoldMinSec==null?.15:ac.buildingBeamHoldMinSec,ac.buildingBeamHoldMaxSec==null?.8:ac.buildingBeamHoldMaxSec);ai.atkT=ai.beamHoldT+rnd(ac.buildingBeamCooldownMinSec==null?.8:ac.buildingBeamCooldownMinSec,ac.buildingBeamCooldownMaxSec==null?1.6:ac.buildingBeamCooldownMaxSec);
      }else if(b&&b.alive&&dist<(ac.buildingHitRange==null?280:ac.buildingHitRange)*KAIJU_BASE_SCALE&&p.cds.hit<=0&&Math.random()<(ac.buildingHitChance==null?.5:ac.buildingHitChance)){
        hostAction(p.id,{k:'hit'});ai.atkT=rnd(ac.buildingHitCooldownMinSec==null?.5:ac.buildingHitCooldownMinSec,ac.buildingHitCooldownMaxSec==null?1:ac.buildingHitCooldownMaxSec);
      }else if(p.cds.special<=0&&Math.random()<(ac.buildingSpecialChance==null?.12:ac.buildingSpecialChance)){
        hostAction(p.id,{k:'special'});ai.atkT=rnd(ac.buildingSpecialCooldownMinSec==null?.8:ac.buildingSpecialCooldownMinSec,ac.buildingSpecialCooldownMaxSec==null?1.6:ac.buildingSpecialCooldownMaxSec);
      }else ai.atkT=rnd(ac.buildingIdleCooldownMinSec==null?.3:ac.buildingIdleCooldownMinSec,ac.buildingIdleCooldownMaxSec==null?.7:ac.buildingIdleCooldownMaxSec);
    }
  }
  const mm=Math.hypot(mx,my);
  /* face the foe (or the building being smashed) while strafing,
     Rampage-style; wandering just faces the way it walks */
  p.input={vx:mm>0?mx/mm:0,vz:mm>0?my/mm:0,mag,
    beam:ai.beamHoldT>0,
    face:dist>1&&((target&&!target.dead)||ai.buildingId!=null)
      ?Math.atan2(dx,dy):null};
}

/* v1.9.1 stale-presence fix: THIS phone knows where its own kaiju
   is better than any snapshot. Leaving HK used to keep showing
   PapaKONG inside HK (pin 1/4, city card, Players tab) until the
   next world poll landed, because backToWorld re-rendered the old
   roster while the presence POST + refetch raced behind a config
   load, and a refetch could still return the pre-leave presence.
   Force the own roster entry to profile.location on every render
   path, so the globe can never show you in a city you left. */
function forceOwnPresence(){
  if(!KW.profile)return;
  const loc=KW.profile.location||'world';
  let mine=null;
  for(const r of (KW.roster||[]))if(r&&r.id===KW.profile.id){mine=r;break;}
  if(mine){mine.location=loc;mine.status='online';}
  else if(KW.roster&&KW.roster.length){
    const me=Presence.publicProfile();
    if(me){me.location=loc;me.status='online';KW.roster.unshift(me);}
  }
}
/* who is inside a city right now: players + CPU roamers (cap 4 total) */
function cityOccupants(key){
  forceOwnPresence();
  /* inactive leases (30-90s silent) are not city occupants */
  const players=(KW.roster||[]).filter(r=>r&&r.location===key&&
    r.status!=='inactive');
  const cpu=cityRoamers(key).map(r=>({id:r.id,name:r.name,species:r.species,
    colour:r.colour,dp:r.dp,level:r.level,location:key,cpu:true}));
  return players.concat(cpu);
}
function cityState(key){return KW.cities[key]||null;}
function cityRecovery(key){return recoveryNow(cityState(key));}
/* ---- v1.3.0 city logic (config rules, 0 disables each) ----
   Destroyed-city countdown (v1.9.4): when destruction reaches
   rules.destroyedCityStartPct (default 90% destroyed = 10% or
   less standing) the host starts a timer; at zero every kaiju is
   ejected to the globe with DP/HP kept. The deadline travels to
   guests/shadow as remaining-ms, so everyone shares one countdown.
   Entry gate: a city below minEnterRecoveryPct rebuilt cannot be
   entered. */
const destroyedStartPct=()=>cfgN('rules.destroyedCityStartPct',90,0,100);
const destroyedTimerMinutes=()=>cfgN('rules.destroyedCityTimerMinutes',5,0,120);
const minEnterRecoveryPct=()=>cfgN('rules.minEnterRecoveryPct',25,0,100);
function cityEnterGate(key){
  const need=minEnterRecoveryPct(),rec=cityRecovery(key);
  return{need,rec,blocked:need>0&&rec<need};
}
const gateText=g=>'🔒 Rebuilding… '+Math.floor(g.rec)+'% (need '+Math.round(g.need)+'%)';
function fmtCountdown(ms){
  const sec=Math.max(0,Math.ceil(ms/1000));
  return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}
/* ---- v1.11.0 city cooldown UI (30s since v1.11.1) ----
   After leaving / dying / being ejected: rules.cityCooldownSeconds
   (default 30, same for leave / death / ejection) on the globe
   before ANY city can be entered again.
   Per phone + per kaiju (profile.js), so switching kaiju, reloading
   or switching apps cannot bypass it. Countdown shows on the ENTER
   button, the selected-city card, the city list and every pin. */
const cityCooldownMs=()=>KW.profile?cityCooldownMsFor(KW.profile.id):0;
const cityCooldownActive=()=>cityCooldownMs()>0;
function cityCooldownText(ms){
  const reason=cityCooldownReason();
  const why=reason==='death'?'after dying'
    :reason==='ejected'?'after being ejected':'after leaving';
  return '⏳ City cooldown '+fmtCountdown(ms)+' — wait on the globe '+why+'!';
}
/* mirror the deadline into server attrs (presence carries attrs),
   so the permanent world remembers it even if local storage goes */
function syncCooldownAttrs(){
  if(!KW.profile||KW.profile.sandbox)return;
  KW.profile.attrs=KW.profile.attrs||{};
  const until=cityCooldownUntilFor(KW.profile.id);
  if(until>Date.now()){
    KW.profile.attrs.cityCooldownUntil=until;
    KW.profile.attrs.cityCooldownReason=cityCooldownReason();
    /* v1.11.1: remember the start too, so a deadline adopted on
       another phone / after cleared storage can be capped to the
       current length measured from its start, exactly */
    const startedAt=cityCooldownStartedAt();
    if(startedAt)KW.profile.attrs.cityCooldownStartedAt=startedAt;
    else delete KW.profile.attrs.cityCooldownStartedAt;
  }else{
    delete KW.profile.attrs.cityCooldownUntil;
    delete KW.profile.attrs.cityCooldownReason;
    delete KW.profile.attrs.cityCooldownStartedAt;
  }
  saveProfile(KW.profile);
}
function beginCityCooldown(reason,cityKey){
  if(!KW.profile||KW.profile.sandbox)return 0; /* sandbox: no merge */
  const until=startCityCooldown(KW.profile.id,reason,cityKey);
  syncCooldownAttrs();
  refreshCooldownPill();
  return until;
}
/* ---- v1.11.1 big pulsing cooldown pill over the globe ----
   Centre-bottom of the map box, pointer-events:none in CSS, so
   globe spinning, pins, tabs and scrolling are never blocked.
   The pill pulses every second (CSS) and the number pops on each
   second change; at zero it flashes READY! then disappears.
   Driven by the existing 1s world tick (refreshPinsAndCities),
   plus one timer aimed at the exact deadline so the ready flash
   lands on time instead of up to a second late. */
let cdPillPrevMs=0,cdPillLastSec=-1,cdPillReadyTimer=null,
  cdPillZeroTimer=null,cdPillZeroFor=0;
function refreshCooldownPill(){
  const pill=$('cooldown-pill');if(!pill||KW.screen!=='world')return;
  const ms=cityCooldownMs();
  const timeEl=$('cooldown-pill-time'),labelEl=$('cooldown-pill-label'),
    fillEl=$('cooldown-pill-fill');
  if(ms>0){
    if(cdPillReadyTimer){clearTimeout(cdPillReadyTimer);cdPillReadyTimer=null;}
    pill.hidden=false;pill.classList.remove('ready');
    const sec=Math.ceil(ms/1000);
    if(timeEl)timeEl.textContent=fmtCountdown(ms);
    if(labelEl){
      const reason=cityCooldownReason();
      labelEl.textContent='CITY COOLDOWN · '+
        (reason==='death'?'AFTER DYING'
          :reason==='ejected'?'AFTER EJECTION':'AFTER LEAVING');
    }
    if(fillEl){
      const until=cityCooldownUntilFor(KW.profile.id);
      const startedAt=cityCooldownStartedAt();
      const total=(startedAt&&until>startedAt)?until-startedAt
        :cityCooldownSeconds()*1000;
      fillEl.style.width=(total>0
        ?clamp(100*(1-ms/total),0,100):0).toFixed(1)+'%';
    }
    if(sec!==cdPillLastSec){
      cdPillLastSec=sec;
      if(timeEl){timeEl.classList.remove('tick');
        void timeEl.offsetWidth;timeEl.classList.add('tick');}
    }
    const until=cityCooldownUntilFor(KW.profile.id);
    if(until&&until!==cdPillZeroFor){
      cdPillZeroFor=until;
      if(cdPillZeroTimer)clearTimeout(cdPillZeroTimer);
      cdPillZeroTimer=setTimeout(()=>{cdPillZeroTimer=null;
        if(KW.screen==='world'){refreshPinsAndCities();updateNetStatus();}
      },ms+40);
    }
  }else if(cdPillPrevMs>0){
    /* just hit zero while watching the globe: ready flash */
    cdPillLastSec=-1;cdPillZeroFor=0;
    pill.hidden=false;pill.classList.add('ready');
    try{SFX.cooldownReady();}catch(e){}
    if(timeEl)timeEl.textContent='READY!';
    if(labelEl)labelEl.textContent='✅ You can enter a city now';
    if(fillEl)fillEl.style.width='100%';
    if(cdPillReadyTimer)clearTimeout(cdPillReadyTimer);
    cdPillReadyTimer=setTimeout(()=>{cdPillReadyTimer=null;
      pill.hidden=true;pill.classList.remove('ready');},1800);
  }else if(!pill.classList.contains('ready')){
    pill.hidden=true;
  }
  cdPillPrevMs=ms;
}
function destroyedInMs(){
  return CS&&CS.destroyedDeadline?Math.max(0,CS.destroyedDeadline-Date.now()):null;
}
function updateDestroyedHud(){
  const el=$('destroyed-timer');if(!el)return;
  const ms=destroyedInMs();
  if(ms==null){el.hidden=true;return;}
  el.hidden=false;
  const txt='🏚️ CITY DESTROYED\nEVERYONE OUT IN '+fmtCountdown(ms);
  if(el.textContent!==txt)el.textContent=txt;
  el.classList.toggle('urgent',ms<=60000);
}
/* Deadline sync travels as remaining-ms (phone clocks disagree);
   welcome/snapshot/standby all carry it, so joiners and a migrated
   host keep the same countdown instead of restarting it. */
function applyDestroyedInMs(ms){
  if(!CS)return;
  if(ms==null){CS.destroyedDeadline=null;}
  else{
    const fresh=!CS.destroyedDeadline;
    CS.destroyedDeadline=Date.now()+Math.max(0,ms);
    if(fresh){CS.destroyedWarn60=ms<=60000;CS.destroyedWarn10=ms<=10000;}
  }
  updateDestroyedHud();
}
function maybeStartDestroyedTimer(){
  if(!CS||CS.role!=='host'||CS.destroyedDeadline||CS.ejecting)return false;
  const mins=destroyedTimerMinutes(),startPct=destroyedStartPct();
  if(mins<=0||startPct<=0||!CS.buildings.length)return false;
  /* exact fraction, not the rounded HUD %: 90% destroyed starts
     the countdown even while a few buildings still stand */
  const destroyedPct=CS.buildings.filter(b=>!b.alive).length/
    CS.buildings.length*100;
  if(destroyedPct<startPct-1e-9)return false;
  CS.destroyedDeadline=Date.now()+mins*60000;
  CS.destroyedWarn60=CS.destroyedWarn10=false;
  const txt='🏚️ CITY '+Math.round(startPct)+'% DESTROYED!\nEveryone out in '+fmtCountdown(mins*60000)+'!';
  showBanner(txt,4200);
  CS.events.push({k:'toast',txt});
  try{SFX.roar(KW.profile.species,1);}catch(e){}
  updateDestroyedHud();updateHudSub();
  return true;
}
function tickDestroyedTimer(){
  if(!CS||!CS.destroyedDeadline||CS.ejecting)return;
  const ms=destroyedInMs();
  updateDestroyedHud();
  if(ms<=60000&&!CS.destroyedWarn60){
    CS.destroyedWarn60=true;
    showToast('⏰ 1 minute left in the destroyed city — finish up!',4200);
    try{SFX.pop();}catch(e){}
  }
  if(ms<=10000&&ms>0&&!CS.destroyedWarn10){
    CS.destroyedWarn10=true;
    showBanner('⏰ 10 SECONDS!\nEveryone out!',2400);
    try{SFX.pop();}catch(e){}
  }
  if(ms<=0)ejectDestroyedCity();
}
async function ejectDestroyedCity(){
  if(!CS||CS.ejecting)return;
  CS.ejecting=true;
  const session=CS;
  showBanner('🏚️ City destroyed — everyone out!\nDP & HP kept',3400);
  try{SFX.roar(KW.profile.species,.9);}catch(e){}
  /* host tells guests first and leaves last, so the city is
     reported empty at 0% and recovery regrows from there */
  if(session.role==='host'&&session.players.size>1)
    CityLink.broadcast({t:'eject',reason:'destroyed'});
  await sleep(900);
  if(CS!==session)return;
  await leaveCity(false,{ejected:true});
}
const CITY_SHORT={sf:'SF',nyc:'NEW YORK',rio:'RIO',london:'LONDON',paris:'PARIS',rome:'ROME',cairo:'CAIRO',moscow:'MOSCOW',delhi:'DELHI',hk:'HONG KONG',beijing:'BEIJING',seoul:'SEOUL',tokyo:'TOKYO',sydney:'SYDNEY',honolulu:'HONOLULU',dubai:'DUBAI',buenosaires:'B. AIRES',capetown:'CAPE TOWN',mexicocity:'MEXICO CITY',singapore:'SINGAPORE'};
function buildPins(){
  const layer=$('pin-layer');
  /* v1.15.5 SHAKE FIX: this runs on every periodic config
     refresh. Destroying + recreating every pin made them all
     reappear at the top-left corner and slide back into place
     (the button transform transition) — every pin shaking a
     little every few seconds. If the city set is unchanged,
     keep the existing pin elements (and their projected
     transforms) exactly as they are. */
  const existing=[...layer.querySelectorAll('.city-pin')].map(b=>b.dataset.city);
  if(existing.length===CITY_KEYS.length&&
     existing.every((k,i)=>k===CITY_KEYS[i])&&
     !layer.querySelector('.pin-bar,.pin-icons,.pin-sel-icon'))return;
  layer.innerHTML='';
  for(const key of CITY_KEYS){
    const btn=document.createElement('button');
    btn.type='button';btn.className='city-pin pin-'+key;btn.dataset.city=key;
    btn.setAttribute('aria-label','Show '+cityDef(key).name+' detail');
    /* v1.15.8 declutter (option A): a pin is ONLY a dot with the
       city name in plain text above it. No % tag, no recovery bar,
       no occupant icons/names, no selected landmark picture on
       the globe — all of that lives in the detail popup. The name
       is pointer-events:none (style.css) and sits outside the
       button's hit box, so ONLY the dot can be tapped. The button
       box is centred on the projected lat/lon (projectPins uses
       translate(-50%,-50%)), so the dot centre sits exactly on
       the city — the old bottom-anchored tag stack floated the
       dot ~8px above its true spot and the sideways label
       nudges made whole cities look misplaced. */
    btn.innerHTML='<span class="pin-name" aria-hidden="true"></span>'+
      '<span class="pin-dot" aria-hidden="true"></span>';
    btn.addEventListener('click',ev=>{ev.stopPropagation();if(globePinchSuppressClick())return;selectCity(key,true);});
    btn.addEventListener('pointerdown',ev=>ev.stopPropagation());
    layer.appendChild(btn);
  }
}
function occupantSig(occ){return occ.map(r=>r.id+':'+r.species+':'+r.colour+':'+(r.cpu?1:0)).join('|');}
function fillOccupantIcons(el,occ){
  const sig=occupantSig(occ);
  if(el.dataset.sig===sig)return;
  el.dataset.sig=sig;el.innerHTML='';
  for(const r of occ.slice(0,MAX_CITY_PLAYERS))
    el.appendChild(miniKaijuIcon(r.species,r.colour,r.name,r.cpu));
}
function refreshPinsAndCities(){
  refreshCooldownPill();
  document.querySelectorAll('.city-pin').forEach(btn=>{
    const key=btn.dataset.city,rec=Math.round(cityRecovery(key));
    const occ=cityOccupants(key);
    const gate=cityEnterGate(key);
    btn.classList.toggle('sel',key===KW.selectedCity);
    btn.classList.toggle('full',occ.length>=MAX_CITY_PLAYERS);
    btn.classList.toggle('locked',gate.blocked);
    /* occupied = gold ring round the dot only; names/counts stay
       in the detail popup + Players tab, never on the globe */
    btn.classList.toggle('occupied',occ.length>0);
    const cdMs=cityCooldownMs();
    btn.classList.toggle('cooldown',cdMs>0);
    /* v1.15.8: plain city name above the dot, nothing else (a
       lock glyph only while the rebuilding gate blocks entry).
       v1.15.5: write it only when it changes — this runs every
       second + every heartbeat and rewriting reflows the pin. */
    const pinLabel=(gate.blocked?'🔒 ':'')+(CITY_SHORT[key]||cityDef(key).name);
    const nameEl=btn.querySelector('.pin-name');
    if(nameEl&&nameEl.textContent!==pinLabel)nameEl.textContent=pinLabel;
  });
  const page=$('tab-cities');page.innerHTML='';
  for(const key of CITY_KEYS){
    const rec=Math.round(cityRecovery(key)),occ=cityOccupants(key);
    const row=document.createElement('button');
    row.type='button';row.className='city-row'+(key===KW.selectedCity?' sel':'');
    const em=document.createElement('span');em.className='cr-emoji';
    em.appendChild(cityIconEl(key,'cr-city-icon'));
    const main=document.createElement('span');main.className='cr-main';
    const nm=document.createElement('span');nm.className='cr-name';nm.textContent=key==='sf'?'SAN FRAN':key==='rio'?'RIO':cityDef(key).name;
    const sub=document.createElement('div');sub.className='cr-sub';
    const gate=cityEnterGate(key);
    const cdMs=cityCooldownMs();
    row.classList.toggle('cooldown',cdMs>0);
    sub.textContent=cdMs>0?('⏳ Cooldown '+fmtCountdown(cdMs)+
        (occ.length?' · '+occ.length+'/'+MAX_CITY_PLAYERS+' inside':''))
      :gate.blocked?gateText(gate)
      :occ.length>=MAX_CITY_PLAYERS
      ?'FULL '+occ.length+'/'+MAX_CITY_PLAYERS+' kaiju inside'
      :occ.length?('👥 '+occ.length+'/'+MAX_CITY_PLAYERS+' inside: '+
          occ.map(r=>(r.cpu?'🤖 ':'')+r.name).join(', '))
      :(rec>=100?'Fully rebuilt':'Rebuilding…');
    const icons=document.createElement('span');icons.className='cr-icons';
    fillOccupantIcons(icons,occ);
    const bar=document.createElement('div');bar.className='cr-bar';
    const fill=document.createElement('div');fill.className='cr-fill';fill.style.width=rec+'%';
    bar.appendChild(fill);
    main.append(nm,(occ.length&&!cityCooldownActive())?icons:sub,bar);
    const pct=document.createElement('span');pct.className='cr-pct';pct.textContent=rec+'%';
    row.append(em,main,pct);
    row.addEventListener('click',()=>selectCity(key,true));
    page.appendChild(row);
  }
  refreshCityCard();
}
function refreshCityCard(){
  const key=KW.selectedCity;if(!key)return;
  const rec=Math.round(cityRecovery(key)),occ=cityOccupants(key);
  const full=occ.length>=MAX_CITY_PLAYERS;
  setIconBox($('city-card-emoji'),cityIconSrc(key),cityDef(key).emoji,cityDef(key).name);
  $('city-card-name').textContent=cityDef(key).name;
  $('city-card-count').textContent='👥 '+occ.length+'/'+MAX_CITY_PLAYERS;
  $('city-card-fill').style.width=rec+'%';
  const cpuN=occ.filter(r=>r.cpu).length;
  $('city-card-sub').textContent=rec+'% · '+(full
    ?'FULL ('+MAX_CITY_PLAYERS+'/'+MAX_CITY_PLAYERS+')!'
    :occ.length?occ.length+' inside'+(cpuN?' ('+cpuN+' 🤖 CPU)':'')+' — join them!'
    :'Empty — first host! 👑');
  const box=$('city-card-occupants');
  /* v1.15.5: rebuild occupant chips only when they change —
     this runs every second and rebuilding reflowed the card */
  const occSig=key+'|'+occ.map(r=>r.id+':'+(r.level||levelFromDP(r.dp||0))+':'+(r.cpu?1:0)).join('|');
  if(box.dataset.sig!==occSig){box.dataset.sig=occSig;box.innerHTML='';
  for(const r of occ.slice(0,MAX_CITY_PLAYERS)){
    const chip=document.createElement('span');chip.className='occupant-chip';
    chip.appendChild(miniKaijuIcon(r.species,r.colour,r.name,r.cpu));
    const nm=document.createElement('span');nm.className='occ-name';
    nm.textContent=(r.cpu?'🤖 ':'')+r.name+' · Lv '+(r.level||levelFromDP(r.dp||0))+(r.cpu?' · CPU':'');
    chip.appendChild(nm);box.appendChild(chip);
  }}
  const enter=$('btn-enter');
  const block=liveopsBlockReason('');
  const gate=cityEnterGate(key);
  const cdMs=cityCooldownMs();
  enter.disabled=full||!!block||gate.blocked||cdMs>0;
  enter.classList.toggle('cooldown',cdMs>0);
  enter.textContent=block?'⏸️ PAUSED':cdMs>0?'⏳ '+fmtCountdown(cdMs)
    :gate.blocked?'🔒 '+Math.floor(gate.rec)+'% · NEED '+Math.round(gate.need)+'%'
    :full?'FULL '+MAX_CITY_PLAYERS+'/'+MAX_CITY_PLAYERS:'ENTER ▶';
  enter.setAttribute('aria-label',cdMs>0
    ?'City cooldown — enter in '+fmtCountdown(cdMs):'Enter '+cityDef(key).name);
  if(block)$('city-card-sub').textContent=block;
  else if(cdMs>0)$('city-card-sub').textContent=cityCooldownText(cdMs);
  else if(gate.blocked)$('city-card-sub').textContent=gateText(gate)+' — let it rebuild!';
}
/* v1.15.8 city detail popup: tapping a city DOT (or its Cities
   list row) pops the detail up over the globe bottom; tapping
   anywhere else minimises it (document click handler in init).
   Minimised = slid down + faded + untappable, globe fully clear. */
function setCityDetail(open){
  KW.cityDetailOpen=!!open;
  const card=$('city-card');if(!card)return;
  card.classList.toggle('minimized',!open);
  card.setAttribute('aria-hidden',String(!open));
  for(const id of['btn-enter','btn-city-min']){
    const b=$(id);if(b)b.tabIndex=open?0:-1;
  }
  const box=$('map-box');
  if(box)box.classList.toggle('detail-open',!!open);
}
function minimizeCityDetail(){if(KW.cityDetailOpen)setCityDetail(false);}
function selectCity(key,face){
  KW.selectedCity=key;
  if(face)globeFaceCity(key,false); /* globe eases round to the city */
  setCityDetail(true);
  refreshPinsAndCities();
  try{SFX.tick();}catch(e){}
}
/* place pin buttons over the globe; far-side pins fade out and
   cannot be tapped through the planet */
function projectPins(){
  const box=$('map-box');if(!box||!Globe.ready)return{};
  const w=box.clientWidth,h=box.clientHeight,out={};
  /* v1.15.0 zoom declutter: zoomed out, labels shrink and lose
     their bars/icons (CSS .zoom-low); zoomed in they grow a
     little while the pins themselves spread much further apart */
  box.classList.toggle('zoom-low',Globe.zoom<.92);
  box.classList.toggle('zoom-high',Globe.zoom>1.55);
  const zoomScale=clamp(Math.sqrt(Globe.zoom),.84,1.3);
  document.querySelectorAll('.city-pin').forEach(btn=>{
    const key=btn.dataset.city;
    const p=globeProjectPin(key,w,h);
    out[key]=p;
    if(p.facing<=.06||p.x<-80||p.x>w+80||p.y<-110||p.y>h+40){
      /* round the back, or zoomed/panned out of the box */
      btn.style.opacity='0';btn.style.pointerEvents='none';
      btn.style.visibility='hidden';
      return;
    }
    btn.style.visibility='visible';
    btn.style.opacity=String(clamp((p.facing-.06)*3.2,0,1));
    btn.style.pointerEvents=p.facing>.22?'auto':'none';
    const scale=(.8+.2*clamp(p.facing,0,1))*(key===KW.selectedCity?1.14:1)*zoomScale;
    /* dot centre exactly on the projected lat/lon */
    btn.style.transform='translate('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+
      'px) translate(-50%,-50%) scale('+scale.toFixed(3)+')';
    btn.style.zIndex=String(10+Math.round(p.facing*20));
  });
  projectRoamers(box,w,h);
  return out;
}
/* v1.9.4: kaiju do not fly on planes — a travelling roamer is
   shown with the emoji most resembling its species, never ✈️ */
const TRAVEL_EMOJI={godzilla:'🦖',ghidorah:'🐉',mecha:'🤖',
  gamera:'🐢',mothra:'🦋',kong:'🦍'};
const travelEmoji=sp=>TRAVEL_EMOJI[sp]||speciesDef(sp).emoji||'🦖';
/* travelling CPU roamers glide across the globe between cities */
function projectRoamers(box,w,h){
  const layer=$('roamer-layer');if(!layer)return;
  const travelling=aliveRoamers().filter(r=>r.state==='travel'&&
    r.fromSlug&&r.toSlug&&CITY_LATLON[r.fromSlug]&&CITY_LATLON[r.toSlug]);
  const sig=travelling.map(r=>r.id+':'+r.fromSlug+'>'+r.toSlug).join('|');
  if(layer.dataset.sig!==sig){
    layer.dataset.sig=sig;layer.innerHTML='';
    for(const r of travelling){
      /* v1.15.8: travelling roamer = small icon only. No name tag
         on the globe (Players tab has the full name) and not
         tappable — only city dots open detail. */
      const btn=document.createElement('div');
      btn.className='roamer-pin';btn.dataset.roamer=r.id;
      btn.setAttribute('aria-hidden','true');
      btn.appendChild(miniKaijuIcon(r.species,r.colour,r.name,true));
      layer.appendChild(btn);
    }
  }
  const now=Date.now();
  layer.querySelectorAll('.roamer-pin').forEach(btn=>{
    const r=travelling.find(x=>x.id===btn.dataset.roamer);
    if(!r){btn.style.display='none';return;}
    const a=CITY_LATLON[r.fromSlug],b=CITY_LATLON[r.toSlug];
    let t=.5;
    if(r.departAt&&r.arriveAt&&r.arriveAt>r.departAt)
      t=clamp((now-r.departAt)/(r.arriveAt-r.departAt),0,1);
    let dLon=b.lon-a.lon;
    if(dLon>180)dLon-=360;if(dLon<-180)dLon+=360;
    const lat=a.lat+(b.lat-a.lat)*t;
    const lon=a.lon+dLon*t;
    const p=globeProjectLatLon(lat,lon,w,h);
    if(p.facing<=.06){btn.style.opacity='0';btn.style.pointerEvents='none';
      btn.style.visibility='hidden';return;}
    btn.style.visibility='visible';
    btn.style.opacity=String(clamp((p.facing-.06)*3.2,0,1));
    btn.style.pointerEvents='none';
    btn.style.transform='translate('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+
      'px) translate(-50%,-50%) scale('+clamp(Math.sqrt(Globe.zoom),.84,1.25).toFixed(3)+')';
    btn.style.zIndex=String(8+Math.round(p.facing*20));
  });
}
function locationLabel(loc){
  if(!loc||loc==='world')return'🌍 World map';
  return cityDef(loc).name;
}
function refreshRoster(){
  forceOwnPresence();
  const roster=KW.roster.length?KW.roster:[Presence.publicProfile()].filter(Boolean);
  $('player-count').textContent='('+
    roster.filter(r=>r.status!=='inactive').length+')';
  /* leaderboard: all-time from the permanent world when it answers,
     otherwise players online now (peer mode) */
  const board=$('tab-board');board.innerHTML='';
  const note=document.createElement('div');note.className='board-note';
  note.textContent=(WorldAPI.online?'🏆 All-time · permanent world 🌍':'🏆 Online now · ALONE sandbox')+
    ' · 🤖 CPU roamers never rank';
  board.appendChild(note);
  const sorted=(WorldAPI.online&&KW.board.length?KW.board:roster)
    .slice().sort((a,b)=>(b.dp||0)-(a.dp||0));
  sorted.forEach((r,i)=>{
    const row=document.createElement('div');
    row.className='board-row'+(KW.profile&&r.id===KW.profile.id?' me':'');
    const rank=document.createElement('span');rank.className='rank';
    rank.textContent=['🥇','🥈','🥉'][i]||('#'+(i+1));
    const chip=miniKaijuIcon(r.species,r.colour,r.name);chip.classList.add('row-kaiju-icon');
    const nm=document.createElement('span');nm.className='b-name';
    nm.textContent=r.name+' · Lv '+(r.level||levelFromDP(r.dp||0));
    const dp=document.createElement('span');dp.className='b-dp';
    dp.textContent=fmtDP(r.dp||0)+' DP';
    row.append(rank,chip,nm,dp);board.appendChild(row);
  });
  if(!sorted.length){const e=document.createElement('div');e.className='empty-note';
    e.textContent=WorldAPI.online?'No kaiju in the permanent world yet — be the first!':'Nobody online yet.';
    board.appendChild(e);}
  /* active players */
  const page=$('tab-players');page.innerHTML='';
  for(const r of roster){
    const row=document.createElement('div');
    row.className='player-row'+(KW.profile&&r.id===KW.profile.id?' me':'')+
      (r.status==='inactive'?' inactive':'');
    const chip=miniKaijuIcon(r.species,r.colour,r.name);chip.classList.add('row-kaiju-icon');
    const nm=document.createElement('span');nm.className='p-name';
    nm.textContent=r.name+' · Lv '+(r.level||1);
    const loc=document.createElement('span');loc.className='p-loc';
    if(r.location&&r.location!=='world'&&cityIconSrc(r.location))
      loc.appendChild(cityIconEl(r.location,'p-city-icon'));
    const loct=document.createElement('span');
    loct.textContent=locationLabel(r.location)+
      (r.status==='inactive'?' · 💤 inactive':'');
    loc.appendChild(loct);
    row.append(chip,nm,loc);page.appendChild(row);
  }
  if(!roster.length)page.innerHTML='<div class="empty-note">Nobody online yet.</div>';
  /* CPU roamers: separate list, never on the leaderboard */
  const roamers=(KW.roamers||[]).slice()
    .sort((a,b)=>(a.state==='dead')-(b.state==='dead')||b.dp-a.dp);
  if(roamers.length){
    const head=document.createElement('div');head.className='roamer-head';
    head.textContent='🤖 CPU Roamers ('+roamers.filter(r=>r.state!=='dead').length+
      ' wild) — kill one for 20% of its DP!';
    page.appendChild(head);
    for(const r of roamers){
      const row=document.createElement('div');
      row.className='player-row roamer-row'+(r.state==='dead'?' dead':'');
      const chip=miniKaijuIcon(r.species,r.colour,r.name,true);
      chip.classList.add('row-kaiju-icon');
      const nm=document.createElement('span');nm.className='p-name';
      nm.textContent='🤖 '+r.name+' · Lv '+r.level;
      const loc=document.createElement('span');loc.className='p-loc';
      if(r.state==='dead'){
        const mins=r.respawnAt?Math.max(0,Math.ceil((r.respawnAt-Date.now())/60000)):0;
        loc.textContent='💀 reborn in ~'+mins+' min';
      }else if(r.state==='travel'){
        loc.textContent=travelEmoji(r.species)+' → '+(r.toSlug?cityDef(r.toSlug).name:'…')+
          ' · '+fmtDP(r.dp)+' DP';
      }else{
        if(cityIconSrc(r.citySlug))loc.appendChild(cityIconEl(r.citySlug,'p-city-icon'));
        const t=document.createElement('span');
        t.textContent=cityDef(r.citySlug).name+' · '+fmtDP(r.dp)+' DP';
        loc.appendChild(t);
      }
      row.append(chip,nm,loc);page.appendChild(row);
    }
  }
  /* occupant mini-kaiju icons on the globe pins follow the roster live */
  if(KW.screen==='world')refreshPinsAndCities();
}

/* ================= PERMANENT WORLD SYNC  ================= */
function updateNetStatus(){
  const el=$('net-status');if(!el)return;
  const rb=$('btn-net-retry');
  refreshLiveopsBanner();
  el.classList.toggle('alone',isSandbox()||
    !!(KW.profile&&KW.profile.server&&!leaseConfirmed()));
  el.classList.toggle('join-failed',!!KW.joinFailure);
  const block=liveopsBlockReason('');
  if(block){
    el.textContent=block;
    if(rb)rb.hidden=true;
    return;
  }
  if(isSandbox()){
    el.textContent='🏝️ ALONE — offline sandbox · progress NOT saved · tap for diagnostics';
    if(rb)rb.hidden=true;
    return;
  }
  if(KW.joinFailure){
    el.textContent='😖 Join failed: '+KW.joinFailure.reason+
      (KW.joinFailure.detail?' — '+KW.joinFailure.detail:'');
    if(rb){rb.hidden=false;rb.textContent='↻ RETRY JOIN';}
    return;
  }
  if(KW.profile&&KW.profile.server&&!leaseConfirmed()){
    el.textContent='🏝️ ALONE — presence lease not confirmed · saving paused';
    if(rb){rb.hidden=false;rb.textContent='↻ RETRY LEASE';}
    return;
  }
  const cdMs=cityCooldownMs();
  if(cdMs>0&&KW.screen==='world'){
    el.textContent=cityCooldownText(cdMs);
    if(rb)rb.hidden=true;
    return;
  }
  if(leaseConfirmed()){
    el.textContent='🌍 Permanent world · 🔐 lease locked';
    if(rb)rb.hidden=true;
    return;
  }
  if(WorldAPI.online){
    el.textContent='🌍 Permanent world';
    if(rb)rb.hidden=true;
    return;
  }
  const peer=KW.peerStatus||'';
  if(peer.indexOf('⚠️')===0||peer.indexOf('😖')===0){
    el.textContent=peer; /* version mismatch / unreachable: say it plainly */
  }else if(peer.indexOf('Connected')===0){
    el.textContent=!featureEnabled('multiplayer')?'Solo world — multiplayer switched off':'🏝️ ALONE — offline sandbox · progress NOT saved';
  }else if(!WorldAPI.configured||WorldAPI.checked){
    el.textContent='🏝️ ALONE — offline sandbox · progress NOT saved';
  }else{
    el.textContent='Finding world… 🌍';
  }
  if(rb)rb.hidden=!(KW.peerOpts&&KW.peerOpts.retry);
}
function applyServerWorld(r){
  if(!r)return;
  KW.board=(r.leaderboard||[]).map(k=>({id:k.id,name:k.name,species:k.species,
    colour:k.colour,dp:k.dp,level:levelFromDP(k.dp),location:'world',attrs:k.attrs||{}}));
  const pres=(r.presence||[]).map(p=>({id:p.id,name:p.name,species:p.species,
    colour:p.colour,dp:p.dp,level:levelFromDP(p.dp),location:p.location||'world',attrs:p.attrs||{}}));
  if(KW.profile&&!pres.some(p=>p.id===KW.profile.id)){
    const me=Presence.publicProfile();if(me)pres.unshift(me);
  }
  /* v1.9.1: a snapshot taken before our leave-city presence POST
     landed must not put us back inside the city we just left */
  if(KW.profile)for(const p of pres)
    if(p.id===KW.profile.id)p.location=KW.profile.location||'world';
  KW.roster=pres;
  if(Array.isArray(r.roamers)){
    KW.roamers=r.roamers.map(normalizeRoamer).filter(Boolean);
    KW.localRoamers=null; /* permanent world owns the roamers now */
  }
  if(r.cities)for(const key of Object.keys(r.cities)){
    const c=r.cities[key];if(!c)continue;
    KW.cities[key]={recoveryBase:c.baseStandingPct,emptySince:c.emptySince,
      occupantCount:c.occupantCount,hostName:c.hostName,updatedAt:Date.now(),attrs:c.attrs||{}};
  }
  saveCityCache(KW.cities);
  /* Reconcile DP with the server snapshot, but NEVER rewind local
     DP to a stale snapshot: leaving a city before the host's next
     flush (or after a failed flush) used to reset DP to the old
     server value — 0 for a fresh kaiju (v1.2.1 fix). In a city we
     only track the server value; external changes are adopted on
     the globe. */
  if(KW.profile&&KW.profile.server){
    const mine=KW.board.find(k=>k.id===KW.profile.id);
    const myPres=(r.presence||[]).find(p=>p.id===KW.profile.id);
    const serverDp=mine?mine.dp:(myPres?myPres.dp:null);
    if(reconcileServerDP(KW.profile,serverDp,KW.screen==='world')){
      if(leaseConfirmed())saveProfile(KW.profile);
      if(KW.screen==='world')refreshMyCard();
    }
    /* v1.11.0: permanent world remembers the cooldown in attrs —
       adopt it if it outlasts our local record */
    const cdAttrs=(myPres&&myPres.attrs)||(mine&&mine.attrs)||null;
    if(cdAttrs&&cdAttrs.cityCooldownUntil&&
       adoptCityCooldown(KW.profile.id,cdAttrs.cityCooldownUntil,
         cdAttrs.cityCooldownReason,
         cdAttrs.cityCooldownStartedAt))syncCooldownAttrs();
    if(KW.screen==='world'&&myPres&&myPres.hpPct!=null){
      KW.profile.hpPct=myPres.hpPct;KW.profile.hpUpdatedAt=Date.now();
      if(leaseConfirmed())saveProfile(KW.profile);
      refreshMyHp();
    }
  }
  refreshRoster();refreshPinsAndCities();
}
async function syncWorld(){
  if(isSandbox()){localRoamerTick();updateNetStatus();return null;}
  if(!WorldAPI.configured&&!WorldAPI.roamersConfigured){
    localRoamerTick();updateNetStatus();return null;}
  const [r,roam,pres]=await Promise.all([
    WorldAPI.configured?WorldAPI.fetchWorld():null,
    /* roamer tick only counts players with a confirmed lease;
       without one, local roamers keep the sandbox separate */
    leaseConfirmed()?WorldAPI.fetchRoamers():null,
    WorldAPI.presenceRoster()]); /* D1 roster is authoritative */
  if(roam&&Array.isArray(roam.roamers)){
    if(r)r.roamers=roam.roamers;
    else{KW.roamers=roam.roamers.map(normalizeRoamer).filter(Boolean);
      KW.localRoamers=null;refreshRoster();refreshPinsAndCities();}
  }
  if(r)applyServerWorld(r);
  if(pres&&pres.ok)applyPresenceRoster(pres);
  if(!leaseConfirmed()||!WorldAPI.roamersOnline)localRoamerTick();
  pruneStaleRoamers();
  /* host: claim-reconcile every sync so a roamer arriving while
     we are inside materializes, and a departed ghost is removed */
  if(CS&&CS.role==='host'&&leaseConfirmed())claimCityRoamers(CS);
  updateNetStatus();
  return r;
}
/* Register MY presence BEFORE the world sync that ticks the
   roamers worker (v1.10.0), so the roster/city occupants the
   tick sees already include me. Roamer birth DP itself no
   longer depends on who is online: since v1.16.2 it follows
   the slot level-spread tiers (Min = kaiju active in the
   last 3 days, Max = highest of all player kaiju). */
async function presenceThenSync(){
  /* Lease heartbeat first (registers presence before the roamer
     tick, v1.10.0), then the world/roster sync. No main-worker
     presence fallback — fail-closed. */
  if(KW.profile&&KW.profile.server&&!KW.profile.sandbox&&
      PresenceLease.sessionId)
    await PresenceLease.heartbeatNow();
  return syncWorld();
}
function startWorldSync(){
  stopWorldSync();
  if(isSandbox()){updateNetStatus();return;}
  if(!WorldAPI.configured){updateNetStatus();return;}
  presenceThenSync();
  let tick=0;
  /* presence heartbeat is exactly 10s (lease timings) */
  KW.worldTimer=setInterval(()=>{
    tick++;
    if(tick%4===0&&KW.screen!=='city')loadWorldConfig();
    presenceThenSync();
  },10000);
}
function stopWorldSync(){
  if(KW.worldTimer)clearInterval(KW.worldTimer);
  KW.worldTimer=null;
}

/* FAIL-CLOSED entry: permanent kaiju must confirm the presence
   lease first. Conflict -> takeover prompt. Unavailable ->
   ALONE sandbox offer. Phone-only kaiju are sandbox-only. */
async function enterWorld(profile,opts){
  opts=opts||{};
  const block=liveopsBlockReason('');
  if(block){
    $('select-status').textContent=block;
    refreshLiveopsBanner();
    return;
  }
  if(profile.sandbox){enterSandbox(profile);return;}
  if(!profile.server){
    showSessionModal('alone',profile,
      profile.name+' is not in the permanent world.');
    return;
  }
  const st=$('select-status');
  if(st){st.textContent='🔐 Logging in — presence lease handshake…';
    st.classList.remove('offline');}
  const res=await PresenceLease.login(profile,
    {location:'world',takeover:!!opts.takeover});
  if(res.ok){
    hideSessionModal();
    KW.sandbox=false;KW.joinFailure=null;KW.leaseLostAt=0;
    enterWorldInner(profile,{});
    snapshotLeaseState();
    if(res.roster)applyPresenceRoster(res.roster);
    return;
  }
  if(res.conflict){
    showSessionModal('conflict',profile,res.existing);
    setSelectStatus();
    return;
  }
  showSessionModal('alone',profile,
    'Presence lease unavailable ('+(res.error||'unreachable')+').');
  setSelectStatus();
}
function enterWorldInner(profile,opts){
  opts=opts||{};
  const block=liveopsBlockReason('');
  if(block){
    $('select-status').textContent=block;
    refreshLiveopsBanner();
    return;
  }
  KW.profile=profile;selKaiju=profile.species;
  KW.sandbox=!!profile.sandbox;
  profile.location='world';
  if(!profile.sandbox){
    /* v1.11.0: app killed/reloaded inside a city counts as leaving */
    recoverInterruptedCity();
    if(profile.attrs&&profile.attrs.cityCooldownUntil)
      adoptCityCooldown(profile.id,profile.attrs.cityCooldownUntil,
        profile.attrs.cityCooldownReason,
        profile.attrs.cityCooldownStartedAt);
    syncCooldownAttrs();
  }
  $('screen-title').hidden=true;$('screen-start').hidden=true;
  $('screen-city').hidden=true;$('screen-world').hidden=false;
  KW.screen='world';
  initGlobeScene();
  setCityDetail(false);
  refreshMyCard();buildPins();
  globeFaceCity(KW.selectedCity,true);
  KW.roster=[];refreshRoster();refreshPinsAndCities();
  saveProfile(profile);
  KW.peerStatus='';KW.peerOpts={};
  /* v1.16.0: no peer-lobby roster any more. Permanent roster is
     D1-authoritative via the lease; sandbox is ALONE by design.
     Presence.profile still feeds publicProfile() for city joins. */
  Presence.profile=profile;
  KW.peerStatus=profile.sandbox?'ALONE — offline sandbox'
    :featureEnabled('multiplayer')?'Presence lease locked'
    :'Solo world — multiplayer switched off';
  KW.roster=[Presence.publicProfile()].filter(Boolean);
  if(KW.roster[0])KW.roster[0].status='online';
  refreshRoster();
  if(!profile.sandbox){
    PresenceLease.handlers=leaseHandlers();
    PresenceLease.start(profile,PresenceLease.handlers);
  }
  updateNetStatus();
  startWorldSync();startRoamerTimer();localRoamerTick();
  refreshRoster();refreshPinsAndCities();
  try{SFX.roar(profile.species,.9);}catch(e){}
  menuBGM();
}
/* returning from a city (leave or death) lands back on the globe
   facing that city — the title poster never replays */
function backToWorld(fromCityKey){
  KW.profile.location='world';
  if(fromCityKey&&CITY_ORDER.includes(fromCityKey))KW.selectedCity=fromCityKey;
  $('screen-title').hidden=true;$('screen-city').hidden=true;
  $('screen-world').hidden=false;
  const dtEl=$('destroyed-timer');if(dtEl)dtEl.hidden=true;
  KW.screen='world';
  initGlobeScene();
  setCityDetail(false);
  if(!$('pin-layer').children.length)buildPins();
  /* v1.9.1: clear own presence LOCALLY first (pin/card/Players show
     World map + 0/4 at once), tell the server, THEN refetch — the
     refetch no longer waits behind loadWorldConfig, and two
     catch-up refetches cover a snapshot that raced the POST. */
  forceOwnPresence();
  refreshMyCard();refreshRoster();refreshPinsAndCities();
  globeFaceCity(KW.selectedCity,false);
  Presence.update();localRoamerTick();
  const presenceDone=presenceLocationChanged();
  refreshMyHp();
  Promise.resolve(presenceDone).then(()=>syncWorld());
  setTimeout(()=>{if(KW.screen==='world')syncWorld();},1800);
  setTimeout(()=>{if(KW.screen==='world')syncWorld();},4500);
  loadWorldConfig();
  menuBGM();
}

/* ================= CITY GAME ================= */
function nameSprite(name,colourHex){
  const c=document.createElement('canvas');c.width=512;c.height=104;
  const g=c.getContext('2d');
  g.fillStyle='rgba(15,8,40,.78)';
  g.beginPath();g.roundRect(56,16,400,72,36);g.fill();
  g.font='900 42px sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#ffffff';
  let txt=String(name);while(g.measureText(txt).width>370&&txt.length>2)txt=txt.slice(0,-1);
  g.fillText(txt,256,54);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
  sp.scale.set(232,47,1);return sp;
}
/* attack multiplier: level bonus x Kong chest-beat buff */
const atkMulFor=p=>dmgMulForLevel(levelFromDP(p.dpLive))*
  ((p.buffT||0)>0?(p.buffMul||1):1);
/* Mothra hovers above the street (config special.hoverHeight) */
const hoverH=p=>p.profile.species==='mothra'&&!p.dead?
  ((speciesDef('mothra').config.special||{}).hoverHeight||64)*KAIJU_BASE_SCALE:0;
/* city geometry for the live session, cached (water depth, tank
   ground and wakes ask every frame; a config-only city's layout
   is generated, so do not rebuild it per frame) */
function sessionCity(){
  return CS._cityDef||(CS._cityDef=cityDef(CS.key));
}
function maxHpFor(profile,dp){
  /* Config baseHp is the level-1 battle HP (defaults: Godzilla 13000,
     Ghidorah 9500, Mecha 11500, Gamera 12000, Mothra 6800, Kong 8200). */
  return Math.round(speciesDef(profile.species).hp*10*hpMulForLevel(levelFromDP(dp||0)));
}
function makePlayerEntity(profile,x,y){
  const maxhp=maxHpFor(profile,profile.dp||0);
  /* persistent HP: enter at current HP%, never auto-full */
  const startHp=Math.max(1,Math.round(maxhp*hpPctNow(profile)/100));
  return{id:profile.id,profile,x,y,tx:x,ty:y,heading:0,hp:startHp,maxhp,energy:energyMax(),
    walk:0,moving:false,dead:false,deadT:0,lastHurt:-99,lastAttacker:null,stepT:0,
    cds:{stomp:0,hit:0,special:0},charge:0,charging:false,chargeT:0,chargeStartEn:energyMax(),
    blastT:0,blastPow:0,beamOn:false,beamHeld:false,enDelay:0,hintCd:0,
    spinT:0,jetHitCd:0,roarT:0,throwT:0,stompT:0,hitT:0,hitSide:1,stunT:0,kx:0,ky:0,
    slowT:0,slowPct:0,buffT:0,buffMul:1,
    liftT:0,liftH:0,input:{vx:0,vz:0,mag:0,beam:false},
    dpLive:profile.dp||0,model:null,ring:null,label:null,hpBar:null,
    isCpu:!!profile.cpu,killedBy:null};
}
function ensurePlayerModel(p){
  if(p.model&&p.model.group&&p.model.body)return;
  p.model=null;
  /* v1.18.1 fail-safe: model building must NEVER block city
     entry for any species. buildKaiju itself never throws
     (3D -> classic -> empty); this outer net also guards the
     ring/label/HP-bar decorations and the scene attach, so a
     phone-specific snag in any one piece cannot strand the
     player on the Entering screen. */
  let col={hex:'#ffd23f'};
  try{col=colourById(p.profile.colour)||col;}catch(_){}
  try{p.model=buildKaiju(p.profile.species,col.hex);}
  catch(e){
    try{disableKaiju3D(p.profile.species);}catch(_){}
    if(typeof console!=='undefined'&&console.warn)
      console.warn('Kaiju model build failed, empty model used',e);
    window.KW_LAST_MODEL_ERROR='ensure '+p.profile.species+': '+
      ((e&&e.message)||e);
    p.model=null;
  }
  if(!p.model||!p.model.group||!p.model.body){
    const group=new THREE.Group(),body=new THREE.Group();
    group.add(body);
    p.model={group,body,kind:p.profile.species,heads:[],wings:[],
      emptyModel:true};
  }
  try{
    const lvl=levelFromDP(p.dpLive);
    p.model.group.scale.setScalar(kaijuModelScale(p.profile.species,lvl));
  }catch(_){}
  try{
    p.ring=new THREE.Mesh(new THREE.TorusGeometry(86,7,10,40),
      new THREE.MeshBasicMaterial({color:new THREE.Color(col.hex),
        transparent:true,opacity:.9}));
    p.ring.rotation.x=Math.PI/2;p.ring.position.y=5;
    p.model.group.add(p.ring);
  }catch(_){p.ring=null;}
  try{
    p.label=nameSprite((p.isCpu?'🤖 ':'')+p.profile.name,col.hex);
    /* v1.18.3: name/HP labels sit lower over the smaller kaiju
       (children of the scaled group) but counter-scale so the
       text stays the same readable size as before */
    p.label.scale.multiplyScalar(1/KAIJU_BASE_SCALE);
    /* v1.18.6: hunched Kong (149) is shorter than Godzilla
       (170), so his name/HP sit lower instead of floating */
    p.label.position.y=p.profile.species==='kong'?248:292;
    p.model.group.add(p.label);
  }catch(_){p.label=null;}
  try{
    p.hpBar=makeHpBar(122,13,116,8,.78);
    p.hpBar.scale.setScalar(1/KAIJU_BASE_SCALE);
    p.hpBar.position.y=p.profile.species==='kong'?216:258;
    p.model.group.add(p.hpBar);
  }catch(_){p.hpBar=null;}
  try{if(worldGroup)worldGroup.add(p.model.group);}catch(_){}
}
function removePlayerModel(p){
  if(p.model&&p.model.group.parent)p.model.group.parent.remove(p.model.group);
  p.model=null;
}
function cityLiveRecovery(){
  if(!CS||!CS.buildings.length)return 100;
  const alive=CS.buildings.filter(b=>b.alive).length;
  return Math.round(alive/CS.buildings.length*100);
}
function reportCityState(occupantCount,hostName,empty){
  const st={recoveryBase:cityLiveRecovery(),
    emptySince:empty?Date.now():null,occupantCount,hostName:hostName||null,
    updatedAt:Date.now(),attrs:(KW.cities[CS.key]&&KW.cities[CS.key].attrs)||{}};
  KW.cities[CS.key]=st;
  /* FAIL-CLOSED: sandbox / unconfirmed-lease city damage stays
     in memory only — never cached, reported or merged. */
  if(isSandbox()||!leaseConfirmed())return st;
  saveCityCache(KW.cities);
  if(CS.role==='host'&&CS.serverHost)
    WorldAPI.cityState(KW.profile.id,CS.key,st.recoveryBase,!!empty,st.attrs);
  return st;
}

/* ---- permanent-world city duties (host only) ----
   The city host keeps the server lease alive and reports the DP
   ledger (everyone's gains/losses) + standing % every few seconds.
   Guests never report: the host simulation is the one truth.

   v1.2.1 DP-reset fix: NEVER put two entries for the same kaiju in
   one progress request. The Worker validates the whole request
   against one snapshot of each kaiju, then applies entries in
   order — so a {dpDelta:+300} entry followed by a {dpDelta:0,
   hpPct} entry for the same kaiju wrote oldDP+300 and then
   oldDP+0, wiping the gain on the server. On leaving the city the
   globe then adopted that stale server DP (0 for a fresh kaiju).
   Fix, game-side only (no Worker change): merge HP into the DP
   entry, send at most one entry per kaiju per request (extra
   chunks go in later requests), and only clear ledger amounts
   the server actually accepted. */
function ledgerDP(id,amount){
  if(!CS||!amount)return;
  CS.dpLedger=CS.dpLedger||{};
  CS.dpLedger[id]=(CS.dpLedger[id]||0)+amount;
}
/* Reconcile local DP with a server snapshot without ever rewinding
   earnings the server has not seen yet. profile.dpServer is the
   last server DP we know of; local DP may be ahead of it (unflushed
   earnings) or behind it (unflushed death loss). A snapshot between
   dpServer and local DP is that pending delta being flushed (in
   part or in full): keep local DP, just advance dpServer. A
   snapshot outside that window is an external change we missed
   (kill gain/loss applied by a host): adopt it on the globe. */
function reconcileServerDP(p,serverDp,adoptExternal){
  if(!p||serverDp==null||!isFinite(serverDp))return false;
  serverDp=Math.max(0,Math.floor(serverDp));
  if(p.dpServer==null){
    /* first sight of the server value: keep higher local DP
       (unsynced earnings), otherwise adopt the server value */
    p.dpServer=serverDp;
    if(serverDp>p.dp&&adoptExternal)p.dp=serverDp;
    return true;
  }
  const lo=Math.min(p.dpServer,p.dp),hi=Math.max(p.dpServer,p.dp);
  if(serverDp>=lo&&serverDp<=hi){
    if(serverDp===p.dpServer)return false;
    p.dpServer=serverDp;
    return true;
  }
  if(!adoptExternal)return false; /* in a city: decide on the globe */
  p.dpServer=serverDp;
  p.dp=serverDp;
  return true;
}
async function flushProgressOnce(session){
  const ledger=session.dpLedger||{};
  const ids=Object.keys(ledger).filter(id=>ledger[id]&&!isCpuId(id));
  /* host also reports everyone's current HP% (dead = revive 50%) */
  const hpById={};
  if(session.players)for(const p of session.players.values()){
    if(p.profile&&p.profile.server===false)continue;
    hpById[p.id]=p.dead?HP_REVIVE_PCT:
      Math.round(clamp(p.hp/p.maxhp*100,0,100)*10)/10;
  }
  /* Split deltas under the config DP caps (a death transfer can be
     huge at high DP). If a cap is zero, keep that ledger for later.
     One queue per kaiju; HP rides on that kaiju's first entry. */
  const gainCap=WORLD_CONFIG.progression.dpCaps.gainPerReport;
  const lossCap=WORLD_CONFIG.progression.dpCaps.lossPerReport;
  const maxEntries=Math.max(1,WORLD_CONFIG.progression.dpCaps.maxEntriesPerReport);
  const queues=new Map();
  const queueFor=id=>{
    if(!queues.has(id))queues.set(id,[]);
    return queues.get(id);
  };
  for(const id of ids){
    let left=ledger[id];
    if(left>0){
      if(gainCap<=0)continue;
      const step=Math.min(4000,gainCap);
      while(left>0){const c=Math.min(step,left);
        queueFor(id).push({kaijuId:id,dpDelta:c});left-=c;}
    }else if(left<0){
      if(lossCap<=0)continue;
      const step=Math.min(4000000,lossCap);
      while(left<0){const c=Math.max(-step,left);
        queueFor(id).push({kaijuId:id,dpDelta:c});left-=c;}
    }
  }
  for(const id of Object.keys(hpById)){
    const q=queueFor(id);
    if(q.length)q[0].hpPct=hpById[id];
    else q.push({kaijuId:id,dpDelta:0,hpPct:hpById[id]});
  }
  const cityAttrs=(KW.cities[session.key]&&KW.cities[session.key].attrs)||{};
  const batchSize=Math.min(4,maxEntries);
  let sentDp=0;
  /* Rounds: each request carries at most one entry per kaiju, so
     the server always re-reads fresh DP between a kaiju's chunks. */
  for(;;){
    const batch=[];
    for(const q of queues.values()){
      if(q.length&&batch.length<batchSize)batch.push(q[0]);
    }
    if(!batch.length)break;
    const r=await WorldAPI.progress(KW.profile.id,session.key,batch,
      cityLiveRecoveryFor(session),cityPeerId(session.key),cityAttrs);
    if(!r)return{ok:false,sentDp}; /* unsent ledger stays for retry */
    const updatedById={};
    for(const u of (r.updated||[]))updatedById[u.id]=u;
    for(const entry of batch){
      queues.get(entry.kaijuId).shift();
      if(entry.dpDelta){
        sentDp+=Math.abs(entry.dpDelta);
        ledger[entry.kaijuId]=(ledger[entry.kaijuId]||0)-entry.dpDelta;
        if(!ledger[entry.kaijuId])delete ledger[entry.kaijuId];
      }
      if(entry.kaijuId===KW.profile.id){
        const u=updatedById[entry.kaijuId];
        if(u&&u.dp!=null)KW.profile.dpServer=u.dp;
        else if(entry.dpDelta&&KW.profile.dpServer!=null)
          KW.profile.dpServer=Math.max(0,KW.profile.dpServer+entry.dpDelta);
        saveProfile(KW.profile);
      }
    }
  }
  return{ok:true,sentDp};
}
async function flushProgress(session){
  session=session||CS;
  if(!session||session.role!=='host'||!KW.profile||!KW.profile.server)return false;
  /* FAIL-CLOSED: DP only flushes with a confirmed lease AND a
     session-tied host claim. Stale hosts are rejected server-side
     too (host mirror cleared on takeover/expiry). */
  if(!leaseConfirmed()||!session.serverHost)return false;
  if(!WorldAPI.configured)return false;
  /* one flush at a time: the interval flush and the leave-city
     final flush must never send the same ledger twice */
  if(session.flushPromise)return session.flushPromise;
  const run=(async()=>{
    for(let round=0;round<5;round++){
      const res=await flushProgressOnce(session);
      if(!res.ok)return false;
      const left=Object.keys(session.dpLedger||{})
        .some(id=>session.dpLedger[id]&&!isCpuId(id));
      if(!left||!res.sentDp)return true;
      /* earnings landed while flushing: send those too */
    }
    return true;
  })();
  session.flushPromise=run;
  try{return await run;}
  finally{if(session.flushPromise===run)session.flushPromise=null;}
}
/* When I become host, push any DP the server has not seen yet
   (earnings from a city whose host vanished before flushing, or a
   final flush that failed) so the leaderboard catches up. A fresh
   world snapshot first, so already-flushed DP is never re-sent. */
async function seedPendingDP(session){
  /* FAIL-CLOSED v1.16.0: local DP ahead of the server is never
     seeded into the ledger — unconfirmed progress is discarded,
     not merged. Just refresh the authoritative snapshot. */
  if(!leaseConfirmed())return;
  await syncWorld();
}
function cityLiveRecoveryFor(session){
  if(!session||!session.buildings||!session.buildings.length)return 100;
  const alive=session.buildings.filter(b=>b.alive).length;
  return Math.round(alive/session.buildings.length*100);
}
function startHostDuties(session){
  stopHostDuties(session);
  if(isSandbox()||!KW.profile||!KW.profile.server||!WorldAPI.configured){
    /* ALONE sandbox: local roamers only, nothing reported */
    claimCityRoamers(session);
    session.flushTimer=setInterval(()=>{
      reportCityRoamers(session).then(()=>claimCityRoamers(session));
    },Math.max(1000,WORLD_CONFIG.world.progressFlushSec*1000));
    return;
  }
  if(!session.seededPendingDp){
    session.seededPendingDp=true;
    seedPendingDP(session);
  }
  /* Session-tied host claim (presence worker). Re-claim after
     migration: shadow promotion carries a higher epoch and
     steals the claim at once; a ghost claim expires in 20s.
     No main-worker claim fallback — fail-closed. */
  const claim=async()=>{
    if(CS!==session||session.role!=='host')return;
    if(!leaseConfirmed()){session.serverHost=false;return;}
    const r=await PresenceLease.claimHost(session.key,
      actualHostPeerId(),session.epoch||CityLink.epoch||1,
      session.promotedShadow?'shadow-promotion':null);
    if(r&&r.ok&&r.host){
      session.serverHost=true;
      if(r.epoch){session.epoch=r.epoch;CityLink.epoch=r.epoch;}
      snapshotLeaseState();
    }else{
      session.serverHost=false;
      if(r&&r.code==='host_taken'&&!session.hostTakenToast){
        session.hostTakenToast=true;
        showToast('👑 Host claim held by '+(r.hostName||'another kaiju')+
          ' — progress saving paused until it expires.',4600);
      }
    }
  };
  session.claimHostNow=claim;
  claim();claimCityRoamers(session);
  session.hostTimer=setInterval(async()=>{
    if(CS!==session||session.role!=='host')return;
    if(session.serverHost){
      const r=await PresenceLease.hostHeartbeat(session.key,
        actualHostPeerId(),session.epoch||CityLink.epoch||1);
      if(!r||!r.ok)session.serverHost=false;
    }
    if(!session.serverHost)claim();
  },Math.max(1000,WORLD_CONFIG.world.hostHeartbeatSec*1000));
  session.flushTimer=setInterval(()=>{
    flushProgress(session);
    reportCityRoamers(session).then(()=>claimCityRoamers(session));
  },Math.max(1000,WORLD_CONFIG.world.progressFlushSec*1000));
}
function stopHostDuties(session){
  if(!session)return;
  if(session.hostTimer)clearInterval(session.hostTimer);
  if(session.flushTimer)clearInterval(session.flushTimer);
  session.hostTimer=null;session.flushTimer=null;
}

async function enterCity(key){
  if(CS||KW.resumeGate)return;
  KW.joinFailure=null;
  if(!isSandbox()&&cityCooldownActive()){
    KW.selectedCity=key;refreshPinsAndCities();updateNetStatus();
    try{SFX.pop();}catch(e){}
    return;
  }
  /* v1.15.7: entering screen from the first tap, with progress
     text per step and a Cancel button — entry never just freezes */
  const seq=++enterSeq;
  setLoading('Entering… checking the world 🌍',key);
  await loadWorldConfig();
  if(seq!==enterSeq)return; /* cancelled */
  const block=liveopsBlockReason('');
  if(block){setLoading(null);$('net-status').textContent=block;refreshLiveopsBanner();return;}
  if(!CITY_KEYS.includes(key)){
    setLoading(null);
    $('net-status').textContent=cityDef(key).name+' is closed right now.';
    return;
  }
  if(!isSandbox()){
    /* FAIL-CLOSED: permanent city entry needs a confirmed lease.
       One heartbeat/login retry, then ALONE modal — never a
       silent offline instance in the permanent city. */
    if(!leaseConfirmed()){
      if(PresenceLease.sessionId)await PresenceLease.heartbeatNow();
      if(!leaseConfirmed()&&KW.profile&&KW.profile.server){
        const res=await PresenceLease.login(KW.profile,{location:'world'});
        if(res.conflict){
          setLoading(null);
          showSessionModal('conflict',KW.profile,res.existing);
          return;
        }
      }
    }
    if(seq!==enterSeq)return;
    if(!leaseConfirmed()){
      setLoading(null);
      showSessionModal('alone',KW.profile,
        'Presence lease not confirmed ('+
        (PresenceLease.lastError||'unreachable')+').');
      updateNetStatus();
      return;
    }
    if(WorldAPI.configured)await syncWorld(); /* D1 roster/host first */
    /* fresh roamer tick before counting occupants: a stay-expired
       roamer departs server-side now, not after we enter an
       apparently-occupied-but-empty city */
    if(WorldAPI.roamersOnline){
      const fresh=await WorldAPI.fetchRoamers();
      if(fresh&&Array.isArray(fresh.roamers)){
        KW.roamers=fresh.roamers.map(normalizeRoamer).filter(Boolean);
        KW.localRoamers=null;pruneStaleRoamers();
        refreshRoster();refreshPinsAndCities();
      }
    }
  }
  if(seq!==enterSeq)return; /* cancelled */
  if(isSandbox()||!WorldAPI.roamersOnline)localRoamerTick();
  if(CS){setLoading(null);return;}
  if(!isSandbox()&&cityCooldownActive()){ /* server attrs may have restored it */
    setLoading(null);
    KW.selectedCity=key;refreshPinsAndCities();updateNetStatus();
    try{SFX.pop();}catch(e){}
    return;
  }
  const occ=cityOccupants(key);
  if(occ.length>=MAX_CITY_PLAYERS&&!occ.some(r=>KW.profile&&r.id===KW.profile.id)){
    setLoading(null);alertCityFull(key);return;
  }
  const gate=cityEnterGate(key);
  if(gate.blocked){
    setLoading(null);
    KW.selectedCity=key;refreshPinsAndCities();
    $('net-status').textContent='🔒 '+cityDef(key).name+' is rebuilding — '+
      Math.floor(gate.rec)+'% standing (need '+Math.round(gate.need)+'%). Try another city!';
    try{SFX.pop();}catch(e){}
    return;
  }
  setLoading('Entering…',key);
  setHpPct(KW.profile,hpPctNow(KW.profile)); /* freeze regen at entry HP */
  const recoveryAtEnter=cityRecovery(key);
  const session={key,role:null,seed:citySeed(key),buildings:[],players:new Map(),army:[],
    projs:[],beams:[],events:[],patches:[],joinOrder:[],me:null,time:0,snapT:0,standbyT:0,armyT:0,
    reportT:0,shake:0,camYaw:0,camPos:null,hitStop:0,localCds:{},deadHandled:false,armySeq:0,
    recoveryAtEnter,welcomed:false,migrating:false,dpLedger:{},serverHost:false,hostTimer:null,flushTimer:null,
    destroyedDeadline:null,destroyedWarn60:false,destroyedWarn10:false,ejecting:false,
    shadowId:null,shadowReadyId:null,epoch:0,shadowLedger:null,
    promotedShadow:false,hostTakenToast:false};
  CS=session;
  const handlers={
    onStatus(txt){showToast(txt,4200);},
    onEnterProgress(txt){if(seq===enterSeq)setLoading(txt,key);},
    onJoin(profile){hostAddGuest(profile);},
    onInput(id,input){const p=CS&&CS.players.get(id);if(p)p.input=input;},
    onAction(id,action){if(CS&&CS.role==='host')hostAction(id,action);},
    onLeave(id){hostRemovePlayer(id,'left');},
    onWelcome(data){
      if(data.rejoin&&CS&&CS.welcomed)guestRejoined(data);
      else guestWelcome(data);
    },
    onMigrating(active){
      if(CS)CS.migrating=!!active;
      const pill=$('migrating-pill');if(pill)pill.hidden=!active;
      if(active){const f=$('migration-fail');if(f)f.hidden=true;}
    },
    onMigrationFailed(){
      if(CS)CS.migrating=false;
      const pill=$('migrating-pill');if(pill)pill.hidden=true;
      const f=$('migration-fail');if(f)f.hidden=false;
      try{SFX.pop();}catch(e){}
    },
    onFull(msg){
      const k=CS?CS.key:KW.selectedCity;
      setLoading(null);CS=null;
      CityLink.leave(null); /* drop the link, back to the globe, no hang */
      KW.profile.location='world';forceOwnPresence();refreshRoster();
      presenceLocationChanged();
      if(msg&&msg.reason==='cooldown'){
        KW.selectedCity=k;refreshPinsAndCities();updateNetStatus();
        try{SFX.pop();}catch(e){}
      }else if(msg&&msg.reason==='rebuilding'){
        KW.selectedCity=k;refreshPinsAndCities();
        $('net-status').textContent='🔒 '+cityDef(k).name+
          ' dropped below '+Math.round(minEnterRecoveryPct())+'% rebuilt — entry closed until it recovers!';
        try{SFX.pop();}catch(e){}
      }else alertCityFull(k);
    },
    onSnapshot(msg){guestSnapshot(msg);},
    onEvent(msg){guestEvent(msg);},
    onBecomeHost(state,opts){becomeCityHost(state,opts);},
    onShadowChange(shadowId,readyId){
      if(!CS)return;
      CS.shadowId=shadowId;CS.shadowReadyId=readyId;
      refreshHudPlayers();updateHudSub();
    },
    onShadowAssigned(shadowId){
      /* new shadow: full state at once so it is hot immediately */
      if(CS&&CS.role==='host')
        CityLink.sendTo(shadowId,Object.assign({t:'standby',
          state:standbyState(),joinOrder:CS.joinOrder.slice()},
          CityLink.hostMeta()));
    },
    onStandby(state){mergeStandbyState(state);},
    onHostAnnounce(hostId,hostName){
      if(!CS)return;
      CS.role='guest';CS.migrating=false;
      CS.joinOrder=CityLink.joinOrder.slice();
      CS.shadowId=CityLink.shadowId;CS.shadowReadyId=CityLink.shadowReadyId;
      CS.epoch=CityLink.epoch;
      const pill=$('migrating-pill');if(pill)pill.hidden=true;
      const fail=$('migration-fail');if(fail)fail.hidden=true;
      const hostP=CS.players.get(hostId);
      showToast('👑 '+((hostP&&hostP.profile.name)||hostName||'New host')+
        ' is now host!',3600);
      refreshHudPlayers();updateHudSub();
      Presence.update();
      presenceLocationChanged();
    },
    onStepDown(info){
      /* split-brain loser: I am a guest again, winner runs the city */
      if(!CS)return;
      CS.role='guest';CS.migrating=false;
      stopHostDuties(CS);
      CS.joinOrder=CityLink.joinOrder.slice();
      CS.shadowId=CityLink.shadowId;CS.epoch=CityLink.epoch;
      const pill=$('migrating-pill');if(pill)pill.hidden=true;
      showToast('👑 Host crown passed — keep stomping!',3600);
      refreshHudPlayers();updateHudSub();
      Presence.update();
      presenceLocationChanged();
    }
  };
  let res;
  if(isSandbox()||!featureEnabled('multiplayer')){
    res={role:'host',offline:true,solo:true};
  }else{
    const hostPeerId=(KW.cities[key]&&KW.cities[key].hostPeerId)||null;
    try{res=await CityLink.enter(key,KW.profile,handlers,{hostPeerId});}
    catch(e){res={role:'failed',reason:'unexpected join error',
      detail:(e&&e.message)||String(e)};}
  }
  if(!CS)return; /* full / cancelled */
  if(res.role==='cancelled'){
    CS=null;setLoading(null);
    $('net-status').textContent='Entry cancelled — back on the globe 🌍';
    return;
  }
  if(res.role==='failed'){
    CS=null;setLoading(null);
    /* Visible reason + RETRY JOIN (net-status pill / diagnostics) */
    KW.joinFailure={key,reason:res.reason||'could not reach that city',
      detail:res.detail||null,type:res.type||null,at:Date.now()};
    KW.lastJoinError=KW.joinFailure;
    KW.profile.location='world';forceOwnPresence();refreshRoster();
    presenceLocationChanged();
    updateNetStatus();
    try{SFX.pop();}catch(e){}
    return;
  }
  if(res.role==='version'){
    CS=null;setLoading(null);
    $('net-status').textContent='⚠️ The city host is on v'+res.hostVersion+
      ' — everyone must update to v'+GAME_VERSION+' to play together!';
    try{SFX.pop();}catch(e){}
    return;
  }
  if(res.role==='host'){
    session.role='host';
    /* v1.18.1: EVERY host-entry step is guarded. A snag building
       the city, spawning, modelling my kaiju or finishing entry
       must never strand the player on the Entering screen —
       entry completes, or it reports why and returns to the
       globe with the city link released. */
    try{
      startCityScene(key,session.seed,{standingFrac:recoveryAtEnter/100});
      const spawn=pickCityEntrySpawn(key,KW.lastEntryCorners[KW.profile.id]);
      KW.lastEntryCorners[KW.profile.id]=spawn.corner;
      session.me=placeAtCityEntry(
        makePlayerEntity(Presence.publicProfile(),spawn.x,spawn.y),spawn);
      session.camYaw=spawn.heading;session.camPos=null;
      session.players.set(session.me.id,session.me);
      session.joinOrder=[session.me.id];
      CityLink.joinOrder=session.joinOrder;
      ensurePlayerModel(session.me);
      finishEnterCity(isSandbox()?'🏝️ ALONE sandbox city — progress NOT saved'
        :res.solo?'Solo city — multiplayer switched off 👑'
        :res.offline?'Offline solo city — you are the host 👑'
        :'You are the city host 👑');
    }catch(e){
      if(typeof console!=='undefined'&&console.warn)
        console.warn('City entry failed',e);
      window.KW_LAST_MODEL_ERROR='enter '+key+': '+((e&&e.message)||e);
      KW.joinFailure={key,reason:'city entry hit a snag',
        detail:(e&&e.message)||String(e),at:Date.now()};
      KW.lastJoinError=KW.joinFailure;
      CS=null;setLoading(null);
      try{CityLink.leave(null);}catch(_){}
      try{backToWorld(key);}catch(_){}
      $('net-status').textContent='⚠️ '+cityDef(key).name+
        ' entry hit a snag ('+((e&&e.message)||e)+
        ') — tap ENTER to try again.';
      updateNetStatus();
      try{SFX.pop();}catch(_){}
      return;
    }
    try{reportCityState(1,KW.profile.name,false);}catch(_){}
    try{startHostDuties(session);}catch(_){}
  }
  /* guest: wait for welcome (guestWelcome finishes entry) */
}
/* v1.15.7 Cancel button on the entering screen */
function cancelEntering(){
  if(CS&&(CS.welcomed||CS.role==='host'))return; /* already in */
  enterSeq++; /* stale enterCity() steps bail out */
  if(typeof CityLink!=='undefined')CityLink.cancelEnter();
  if(CS&&!CS.welcomed){CS=null;CityLink.leave(null);}
  setLoading(null);
  $('net-status').textContent='Entry cancelled — back on the globe 🌍';
  try{SFX.pop();}catch(e){}
}
function alertCityFull(key){
  const name=key?cityDef(key).name:'That city';
  $('net-status').textContent=name+' is full ('+MAX_CITY_PLAYERS+'/'+
    MAX_CITY_PLAYERS+' kaiju). Try another city!';
  if(key&&CITY_KEYS.includes(key))KW.selectedCity=key;
  refreshPinsAndCities();
  try{SFX.tick();}catch(e){}
}
function startCityScene(key,seed,opts){
  opts=opts||{};
  const data=buildScene(key,KW.profile.species,seed,{
    colour:colourById(KW.profile.colour).hex,
    standingFrac:opts.standingFrac,deadIds:opts.deadIds,
    sizeScale:sizeScaleForLevel(myLevel()),hidePreviewKaiju:true});
  CS.buildings=data.buildings;
  for(const b of CS.buildings){b.crushCd=0;b.shakeT=b.shakeT||0;}
  buildBuildingGrid();
  /* snapshot diffs: only newly-dead buildings are broadcast  */
  CS.deadBroadcast=new Set(CS.buildings.filter(b=>!b.alive).map(b=>b.id));
  if(opts.bHp)for(const id in opts.bHp){
    const b=CS.buildings[+id];
    if(b&&b.alive)b.hp=Math.min(b.maxhp,opts.bHp[id]);
  }
  CS.camYaw=0;CS.camPos=null;CS.shake=0;
}
/* ---- spatial grid over buildings (2x city, ~4x buildings).
   Damage/collision queries only touch nearby cells instead of
   scanning every building in the city. ---- */
const BGRID_CELL=300;
function buildBuildingGrid(){
  CS.bGrid=new Map();
  for(const b of CS.buildings){
    const k=Math.floor(b.x/BGRID_CELL)+','+Math.floor(b.y/BGRID_CELL);
    let arr=CS.bGrid.get(k);
    if(!arr){arr=[];CS.bGrid.set(k,arr);}
    arr.push(b);
  }
}
function buildingsNear(x,y,r){
  if(!CS||!CS.bGrid)return CS?CS.buildings:[];
  const out=[],x0=Math.floor((x-r)/BGRID_CELL),x1=Math.floor((x+r)/BGRID_CELL),
    y0=Math.floor((y-r)/BGRID_CELL),y1=Math.floor((y+r)/BGRID_CELL);
  for(let cx=x0;cx<=x1;cx++)for(let cy=y0;cy<=y1;cy++){
    const arr=CS.bGrid.get(cx+','+cy);
    if(arr)for(const b of arr)out.push(b);
  }
  return out;
}
function refreshHudName(){
  if(!KW.profile)return;
  const el=$('hpname');if(!el)return;el.innerHTML='';
  const src=kaijuIconSrc(KW.profile.species);
  if(src){const ic=miniKaijuIcon(KW.profile.species,KW.profile.colour,KW.profile.name);
    ic.classList.add('hud-kaiju-icon');el.appendChild(ic);}
  const t=document.createElement('span');
  t.textContent=(src?'':speciesDef(KW.profile.species).emoji+' ')+KW.profile.name;
  el.appendChild(t);
}
function finishEnterCity(toast){
  if(!isSandbox())markInCity(KW.profile.id,CS.key); /* reload = leaving */
  setLoading(null);
  const pill=$('migrating-pill');if(pill)pill.hidden=true;
  const fail=$('migration-fail');if(fail)fail.hidden=true;
  $('screen-world').hidden=true;$('screen-city').hidden=false;
  KW.screen='city';
  KW.profile.location=CS.key;
  const hc=$('hud-city');hc.innerHTML='';
  if(cityIconSrc(CS.key))hc.appendChild(cityIconEl(CS.key,'hud-city-icon'));
  const hct=document.createElement('span');
  hct.textContent=(cityIconSrc(CS.key)?'':cityDef(CS.key).emoji+' ')+cityDef(CS.key).name;
  hc.appendChild(hct);
  const sp=speciesDef(KW.profile.species);
  $('btnRoar').querySelector('.btn-face').innerHTML=sp.specialIcon+'<br>'+sp.specialName;
  $('btnBeam').querySelector('.btn-face').innerHTML=
    (KW.profile.species==='gamera'?'🔥<br>FIREBALL'
      :KW.profile.species==='mothra'?'✨<br>SCALE'
      :KW.profile.species==='kong'?'🪨<br>CHUNK':'🔥<br>BEAM')+
    '<span class="hold">HOLD = CHARGE</span>';
  $('btnBeam').style.fontSize=['gamera','mothra','kong'].includes(KW.profile.species)?'10px':'12px';
  $('chargeHint').textContent=KW.profile.species==='mothra'
    ?'👉 Tap SCALE = quick puff · HOLD = charge Lv3 cloud!'
    :KW.profile.species==='kong'
    ?'👉 Tap CHUNK = quick throw · HOLD = charge Lv3 hurl!'
    :KW.profile.species==='gamera'
    ?'👉 Tap FIREBALL = quick blast · HOLD = charge Lv3!'
    :'👉 Tap BEAM = quick blast · HOLD = charge Lv3!';
  refreshHudName();
  $('chargeHint').classList.remove('gone');
  CS.hintUntil=performance.now()+7000;
  refreshHudDp();refreshHudPlayers();updateHudSub();
  Presence.update();
  presenceLocationChanged();
  if(toast)showToast(toast);
  updateDestroyedHud();
  try{SFX.enterCity();}catch(e){}
  try{menuBGM();}catch(_){} /* v1.12.0: city BGM = your kaiju's theme */
  /* fly loops (own + opponents) start from updateCityAudio */
  try{SFX.roar(KW.profile.species,1);}catch(e){}
}
function updateHudSub(){
  if(!CS)return;
  const n=CS.players.size;
  const cpuN=[...CS.players.values()].filter(q=>q.isCpu).length;
  $('hud-sub').textContent=cityLiveRecovery()+'% · 👥 '+n+'/'+MAX_CITY_PLAYERS+
    (cpuN?' ('+cpuN+' 🤖)':'')+
    (CS.role==='host'?' · 👑 host'
      :CS.shadowId===KW.profile.id?' · 🌙 shadow host':'');
}
function refreshHudPlayers(){
  const box=$('hud-players');box.innerHTML='';
  if(!CS)return;
  for(const p of CS.players.values()){
    const row=document.createElement('div');row.className='hud-player';
    const chip=miniKaijuIcon(p.profile.species,p.profile.colour,p.profile.name);
    chip.classList.add('hud-row-icon');
    const nm=document.createElement('span');nm.className='pname';
    nm.textContent=(p.isCpu?'🤖 CPU ':CS.joinOrder[0]===p.id?'👑 ':CS.shadowId===p.id?'🌙 ':'')+p.profile.name+' Lv'+levelFromDP(p.dpLive)+(levelFromDP(p.dpLive)>=LEVEL_CAP?' MAX':'');
    const mini=document.createElement('span');mini.className='hp-mini';
    const fill=document.createElement('div');
    fill.style.width=clamp(p.hp/p.maxhp*100,0,100)+'%';
    if(p.hp/p.maxhp<.3)fill.style.background='#ff5252';
    mini.appendChild(fill);
    if(CS.shadowId===p.id)row.title='Shadow host (hot standby)';
    row.append(chip,nm,mini);box.appendChild(row);
  }
}
/* ---- host side ---- */
function hostAddGuest(profile){
  if(!CS||CS.role!=='host')return;
  if(CS.players.has(profile.id)){
    /* Rejoin after a host migration (or a blip): the kaiju never left
       the city, so keep its position/HP/DP — but DO answer with a
       welcome. The old code returned silently here, so reconnected
       guests never knew the new host had accepted them . */
    const dead=CS.buildings.filter(b=>!b.alive).map(b=>b.id);
    const bHp={};for(const b of CS.buildings)if(b.alive&&b.hp<b.maxhp)bHp[b.id]=Math.round(b.hp);
    CityLink.sendTo(profile.id,Object.assign({t:'welcome',version:WIRE_VERSION,gameVersion:GAME_VERSION,rejoin:true,seed:CS.seed,dead,bHp,
      destroyedInMs:destroyedInMs(),joinOrder:CS.joinOrder.slice(),
      players:[...CS.players.values()].map(q=>q.profile),
      playerStates:welcomePlayerStates(),you:profile.id},
      CityLink.hostMeta()));
    CityLink.refreshShadow();
    refreshHudPlayers();updateHudSub();
    return;
  }
  if((profile.cooldownMs||0)>2000){CityLink.rejectGuest(profile.id,'cooldown');return;}
  if(CS.players.size>=MAX_CITY_PLAYERS){CityLink.rejectGuest(profile.id);return;}
  /* entry gate, live: a city that dropped below the rebuilt %
     while being smashed takes no new kaiju (insiders stay) */
  if(minEnterRecoveryPct()>0&&cityLiveRecovery()<minEnterRecoveryPct()){
    CityLink.rejectGuest(profile.id,'rebuilding');return;
  }
  const spawn=pickCityEntrySpawn(CS.key,profile.lastEntryCorner);
  const p=placeAtCityEntry(makePlayerEntity(profile,spawn.x,spawn.y),spawn);
  CS.players.set(p.id,p);CS.joinOrder.push(p.id);
  CityLink.joinOrder=CS.joinOrder;
  ensurePlayerModel(p);
  const dead=CS.buildings.filter(b=>!b.alive).map(b=>b.id);
  const bHp={};for(const b of CS.buildings)if(b.alive&&b.hp<b.maxhp)bHp[b.id]=Math.round(b.hp);
  CityLink.sendTo(p.id,Object.assign({t:'welcome',version:WIRE_VERSION,gameVersion:GAME_VERSION,seed:CS.seed,dead,bHp,
    destroyedInMs:destroyedInMs(),joinOrder:CS.joinOrder.slice(),
    players:[...CS.players.values()].map(q=>q.profile),
    playerStates:welcomePlayerStates(),you:p.id},
    CityLink.hostMeta()));
  showToast(profile.name+' entered the city!');
  CS.events.push({k:'toast',txt:profile.name+' entered the city!'});
  reportCityState(CS.players.size,KW.profile.name,false);
  CityLink.refreshShadow(); /* P2 becomes (or stops being) the shadow */
  refreshHudPlayers();updateHudSub();
}
function hostRemovePlayer(id,why){
  if(!CS)return;
  const p=CS.players.get(id);if(!p)return;
  removePlayerModel(p);CS.players.delete(id);
  CS.joinOrder=CS.joinOrder.filter(x=>x!==id);
  CityLink.joinOrder=CS.joinOrder;
  if(CS.role==='host'){
    reportCityState(CS.players.size,KW.profile.name,false);
    if(why==='left')showToast('👋 '+p.profile.name+' left the city');
    CityLink.refreshShadow(); /* shadow gone: next player goes hot */
  }
  refreshHudPlayers();updateHudSub();
}
function standbyState(){
  const dead=CS.buildings.filter(b=>!b.alive).map(b=>b.id);
  const bHp={};for(const b of CS.buildings)if(b.alive&&b.hp<b.maxhp)bHp[b.id]=Math.round(b.hp);
  return{dead,bHp,seed:CS.seed,destroyedInMs:destroyedInMs(),
    epoch:CityLink.epoch,dpLedger:Object.assign({},CS.dpLedger||{}),
    patches:(CS.patches||[]).map(pa=>({x:pa.x,y:pa.y,r:pa.r,t:pa.t,dur:pa.dur,
      dps:pa.dps,owner:pa.owner,slowPct:pa.slowPct})),
    players:[...CS.players.values()].map(p=>({profile:p.profile,x:p.x,y:p.y,heading:p.heading,
      corner:p.entryCorner,hp:p.hp,dpLive:p.dpLive,dead:!!p.dead,deadT:p.deadT||0,energy:p.energy})),
    army:CS.army.map(u=>({kind:u.kind,x:u.x,y:u.y,hp:u.hp,alt:u.alt,vx:u.vx||0,
      dirX:u.dirX,dirY:u.dirY,orbit:u.orbit||0,seed:u.seed||0,dropped:u.dropped||0,
      fireT:u.fireT,stunT:u.stunT||0}))};
}
function becomeCityHost(state,opts){
  if(!CS)return;
  CS.role='host';CS.migrating=false;
  CS.promotedShadow=!!(opts&&opts.viaShadow);
  CS.hostTakenToast=false;
  const pill=$('migrating-pill');if(pill)pill.hidden=true;
  const fail=$('migration-fail');if(fail)fail.hidden=true;
  opts=opts||{};
  const oldHost=opts.oldHostId||CS.joinOrder[0];
  /* I am host now: crown first, everyone else keeps join order
     (covers escalating past a successor who also vanished) */
  CS.joinOrder=(opts.joinOrder&&opts.joinOrder.length)?opts.joinOrder.slice()
    :[KW.profile.id].concat(
      CS.joinOrder.filter(id=>id!==oldHost&&id!==KW.profile.id));
  CityLink.joinOrder=CS.joinOrder;
  CS.epoch=CityLink.epoch;CS.shadowId=null;CS.shadowReadyId=null;
  /* DP ledger from the old host's last standby/snapshot: gains the
     server has not seen yet survive the takeover exactly once */
  const ledger=(state&&state.dpLedger)||CS.shadowLedger;
  if(ledger)CS.dpLedger=Object.assign({},ledger);
  if(state){
    if(state.dead)for(const id of state.dead){
      const b=CS.buildings[id];
      if(b&&b.alive){b.alive=false;b.hp=0;collapseBuildingVisual(b,true);}
    }
    if(state.bHp)for(const id in state.bHp){const b=CS.buildings[+id];if(b)b.hp=state.bHp[id];}
    if(state.patches)CS.patches=state.patches;
    if(state.players)for(const sp of state.players){
      let p=CS.players.get(sp.profile.id);
      if(!p){
        p=makePlayerEntity(sp.profile,sp.x,sp.y);
        CS.players.set(p.id,p);ensurePlayerModel(p);
        if(p.id===KW.profile.id)CS.me=p;
      }
      /* my own kaiju kept walking locally during the handover:
         keep that position instead of snapping back to the snapshot */
      if(p.id!==KW.profile.id){p.x=sp.x;p.y=sp.y;p.heading=sp.heading;p.tx=sp.x;p.ty=sp.y;}
      if(sp.corner!=null)p.entryCorner=sp.corner;
      p.hp=sp.hp;p.dpLive=sp.dpLive;
      if(sp.energy!=null)p.energy=sp.energy;
      p.dead=!!sp.dead;p.deadT=sp.deadT||0;
      /* hot inputs the shadow kept receiving: movement continues
         without a frozen frame; my own stick is read locally */
      p.input=CityLink.shadowInputs[p.id]||{vx:0,vz:0,mag:0};
    }
    if(state.army){for(const u of CS.army)removeArmyModel(u);CS.army=[];
      for(const su of state.army){const u=spawnArmyUnit(su.kind,su.x,su.y,su.hp);
        Object.assign(u,{alt:su.alt,vx:su.vx||0,dirX:su.dirX,dirY:su.dirY,
          orbit:su.orbit||0,seed:su.seed||0,dropped:su.dropped||0,
          fireT:su.fireT==null?1:su.fireT,stunT:su.stunT||0});}}
  }
  /* drop the old host's entity */
  const oh=CS.players.get(oldHost);
  if(oh&&oldHost!==KW.profile.id){removePlayerModel(oh);CS.players.delete(oldHost);}
  CS.deadBroadcast=new Set(); /* one full dead resync in the next snapshot */
  if(state&&'destroyedInMs' in state)applyDestroyedInMs(state.destroyedInMs);
  maybeStartDestroyedTimer(); /* past threshold, no deadline carried over */
  /* replay only actions sent after the last snapshot I applied —
     earlier ones the old host already executed (no double stomp) */
  if(opts.viaShadow){
    const since=CityLink.lastSnapAt||0;
    for(const rec of CityLink.shadowActions)
      if(rec.at>since&&CS.players.has(rec.id))hostAction(rec.id,rec.action);
    CityLink.shadowActions=[];
  }
  showToast('👑 You are the new city host!');
  reportCityState(CS.players.size,KW.profile.name,false);
  startHostDuties(CS);
  refreshHudPlayers();updateHudSub();
}
/* Shadow host hot copy: merge the primary's full standby state
   into my live city (patches with owner/dps, army detail, DP
   ledger, countdown) on top of the 10/sec snapshots, so promotion
   needs no reload and nothing is lost or double-counted. */
function mergeStandbyState(state){
  if(!CS||!state||CS.role==='host')return;
  if(state.dpLedger)CS.shadowLedger=state.dpLedger;
  if(state.patches)CS.patches=state.patches;
  if('destroyedInMs' in state)applyDestroyedInMs(state.destroyedInMs);
  if(state.dead)for(const id of state.dead){
    const b=CS.buildings[id];
    if(b&&b.alive){b.alive=false;b.hp=0;collapseBuildingVisual(b,true);}
  }
  if(state.bHp)for(const id in state.bHp){
    const b=CS.buildings[+id];
    if(b&&b.alive)b.hp=Math.min(b.maxhp,state.bHp[id]);
  }
  if(state.players)for(const sp of state.players){
    let p=CS.players.get(sp.profile.id);
    if(!p){
      p=makePlayerEntity(sp.profile,sp.x,sp.y);
      p.heading=sp.heading;
      CS.players.set(p.id,p);ensurePlayerModel(p);
      if(p.id===KW.profile.id)CS.me=p;
    }
    if(p.id!==KW.profile.id){p.tx=sp.x;p.ty=sp.y;p.heading=sp.heading;}
    if(sp.corner!=null)p.entryCorner=sp.corner;
    p.hp=sp.hp;p.dpLive=sp.dpLive;
    if(sp.energy!=null)p.energy=sp.energy;
    p.dead=!!sp.dead;p.deadT=sp.deadT||0;
  }
}
/* ---- guest side ---- */
function guestWelcome(data){
  if(!CS)return;
  CS.role='guest';CS.seed=data.seed;CS.joinOrder=data.joinOrder||[];
  CityLink.joinOrder=CS.joinOrder;
  try{startCityScene(CS.key,data.seed,{deadIds:data.dead||[],bHp:data.bHp});}
  catch(e){const k=CS.key;CS=null;setLoading(null);backToWorld(k);
    $('net-status').textContent='That city failed to build. Please try again.';return;}
  const states=new Map((data.playerStates||[]).map(s=>[s.id,s]));
  for(const prof of data.players||[]){
    const st=states.get(prof.id);
    const p=makePlayerEntity(prof,
      st?st.x:cityDef(CS.key).spawn.x,st?st.y:cityDef(CS.key).spawn.y);
    if(st){p.heading=st.heading;p.entryCorner=st.corner;}
    CS.players.set(p.id,p);
    try{ensurePlayerModel(p);}catch(_){}
    if(p.id===KW.profile.id)CS.me=p;
  }
  if(!CS.me){
    CS.me=makePlayerEntity(Presence.publicProfile(),cityDef(CS.key).spawn.x,cityDef(CS.key).spawn.y);
    CS.players.set(CS.me.id,CS.me);
    try{ensurePlayerModel(CS.me);}catch(_){}
  }
  if(CS.me.entryCorner!=null){
    KW.lastEntryCorners[CS.me.id]=CS.me.entryCorner;
    CS.camYaw=CS.me.heading;CS.camPos=null;
  }
  CS.welcomed=true;
  CS.shadowId=CityLink.shadowId;CS.shadowReadyId=CityLink.shadowReadyId;
  CS.epoch=CityLink.epoch;
  if('destroyedInMs' in data)applyDestroyedInMs(data.destroyedInMs);
  presenceLocationChanged();
  try{
    finishEnterCity('Entered '+cityDef(CS.key).name+' — host is '+
      ((CS.players.get(CS.joinOrder[0])||{}).profile||{}).name+' 👑');
  }catch(e){
    /* v1.18.1: never hang on Entering as a guest either */
    if(typeof console!=='undefined'&&console.warn)
      console.warn('Guest entry finish failed',e);
    window.KW_LAST_MODEL_ERROR='guest enter: '+((e&&e.message)||e);
    setLoading(null);
    $('screen-world').hidden=true;$('screen-city').hidden=false;
    KW.screen='city';
  }
  const cpuHere=[...CS.players.values()].filter(q=>q.isCpu);
  if(cpuHere.length)showToast(cpuHere.map(q=>'🤖 '+q.profile.name).join(', ')+
    ' in this city — fight to the death!',4200);
}
/* Reconnected to the new host after a migration: same city, same
   kaiju — just confirm the crown moved and keep playing. */
function guestRejoined(data){
  if(!CS)return;
  CS.role='guest';CS.migrating=false;
  CS.joinOrder=data.joinOrder||CS.joinOrder;
  CityLink.joinOrder=CS.joinOrder;
  if(data.dead){
    const deadSet=new Set(data.dead);
    for(const id of data.dead){
      const b=CS.buildings[id];
      if(b&&b.alive){b.alive=false;b.hp=0;collapseBuildingVisual(b,true);}
    }
    /* a building only my stale copy killed stands again */
    for(const b of CS.buildings)if(!b.alive&&!deadSet.has(b.id)){
      b.alive=true;b.hp=b.maxhp;restoreBuildingVisual(b);
    }
  }
  if(data.bHp)for(const id in data.bHp){
    const b=CS.buildings[+id];
    if(b&&b.alive)b.hp=Math.min(b.maxhp,data.bHp[id]);
  }
  for(const st of data.playerStates||[]){
    const p=CS.players.get(st.id);if(!p)continue;
    p.tx=st.x;p.ty=st.y;
    if(p.id!==KW.profile.id){p.x=st.x;p.y=st.y;p.heading=st.heading;}
    if(st.corner!=null)p.entryCorner=st.corner;
  }
  CS.shadowId=CityLink.shadowId;CS.shadowReadyId=CityLink.shadowReadyId;
  CS.epoch=CityLink.epoch;
  if('destroyedInMs' in data)applyDestroyedInMs(data.destroyedInMs);
  const pill=$('migrating-pill');if(pill)pill.hidden=true;
  const fail=$('migration-fail');if(fail)fail.hidden=true;
  const hostP=CS.players.get(CS.joinOrder[0]);
  showToast('👑 '+(hostP?hostP.profile.name:'New host')+' is now host!',3600);
  refreshHudPlayers();updateHudSub();
  Presence.update();
  presenceLocationChanged();
}
function guestSnapshot(msg){
  if(!CS||CS.role!=='guest')return;
  CS.joinOrder=msg.joinOrder||CS.joinOrder;
  CS.shadowId=CityLink.shadowId;CS.shadowReadyId=CityLink.shadowReadyId;
  CS.epoch=CityLink.epoch;
  if(msg.dpLedger)CS.shadowLedger=msg.dpLedger;
  if('destroyedInMs' in msg)applyDestroyedInMs(msg.destroyedInMs);
  const seen=new Set();
  for(const sp of msg.players||[]){
    seen.add(sp.id);
    let p=CS.players.get(sp.id);
    if(!p){
      p=makePlayerEntity(sp.profile,sp.x,sp.y);
      CS.players.set(p.id,p);ensurePlayerModel(p);
      if(p.id===KW.profile.id)CS.me=p;
    }
    if(p.id===KW.profile.id&&CS._snapSeen&&!sp.dead&&sp.hp<p.hp-1)
      try{SFX.hurt(p.profile.species);}catch(e){} /* own damage, guest side */
    p.tx=sp.x;p.ty=sp.y;p.heading=sp.h;p.hp=sp.hp;p.maxhp=sp.mhp;
    if(sp.corner!=null)p.entryCorner=sp.corner;
    p.energy=sp.en;p.moving=sp.mov;p.walk=sp.walk;p.dead=sp.dead;p.deadT=sp.deadT||0;
    p.charge=sp.charge||0;p.spinT=sp.spin||0;p.roarT=sp.roar||0;p.liftH=sp.lift||0;
    p.throwT=sp.throw||0;p.hitT=sp.hit||0;p.hitSide=sp.hitSide||1;p.stompT=sp.stomp||0;
    p.beamOn=!!sp.beam;p.stunT=sp.stun||0;
    p.slowT=sp.slow||0;p.slowPct=sp.slowPct||0;p.buffT=sp.buff||0;
    p.dpLive=sp.dp;
  }
  for(const[id,p]of[...CS.players])if(!seen.has(id)){removePlayerModel(p);CS.players.delete(id);}
  /* army */
  const seenArmy=new Set();
  for(const su of msg.army||[]){
    seenArmy.add(su.id);
    let u=CS.army.find(a=>a.id===su.id);
    if(!u){u=spawnArmyUnit(su.kind,su.x,su.y,su.hp);u.id=su.id;}
    u.tx=su.x;u.ty=su.y;u.heading=su.h;u.hp=su.hp;u.alt=su.alt;u.liftH=su.lift||0;
    u.dirX=su.dirX;u.dirY=su.dirY;u.vx=su.vx||0;u.stunT=su.stun||0;u.seed=su.seed||0;
  }
  for(let i=CS.army.length-1;i>=0;i--)if(!seenArmy.has(CS.army[i].id)){
    removeArmyModel(CS.army[i]);CS.army.splice(i,1);}
  CS.projs=msg.projs||[];
  CS.patches=msg.patches||[];
  CS.beams=(msg.beams||[]).map(b=>Object.assign({},b,{until:CS.time+.12}));
  if(msg.dead)for(const id of msg.dead){
    const b=CS.buildings[id];
    if(b&&b.alive){b.alive=false;b.hp=0;collapseBuildingVisual(b);}
  }
  if(msg.bHp)for(const id in msg.bHp){
    const b=CS.buildings[+id];
    if(b&&b.alive&&Math.abs(b.hp-msg.bHp[id])>1){b.hp=msg.bHp[id];b.shakeT=.25;}
  }
  for(const ev of msg.events||[])playFxEvent(ev);
  CS._snapSeen=true;
  refreshHudPlayers();updateHudSub();
}
function guestEvent(msg){
  if(!CS)return;
  if(msg.t==='dp'){addDP(msg.amt,msg.reason,msg.x,msg.y);}
  else if(msg.t==='dpLoss'){
    setHpPct(KW.profile,HP_REVIVE_PCT);
    addDP(-msg.amt,'death');
    showBanner('💀 You were killed by '+msg.killerName+'!\n-'+fmtDP(msg.amt)+' DP',3600);
    scheduleDeathExit();
  }else if(msg.t==='dpGain'){
    addDP(msg.amt,'kill',CS.me?CS.me.x:null,CS.me?CS.me.y:null);
    showToast('🏆 You killed '+msg.victimName+'! +'+fmtDP(msg.amt)+' DP',4200);
  }else if(msg.t==='toast'){showToast(msg.txt);}
  else if(msg.t==='eject'){ejectDestroyedCity();}
}
function playFxEvent(ev){
  if(!CS)return;
  const mine=KW.profile.id,pos={x:ev.x,y:ev.y,own:ev.id===mine};
  if(ev.k==='boom'){explodeAt(ev.x,ev.h||60,ev.y,ev.big?1.5:.9);
    try{if(ev.slam)SFX.slam(ev.slamSpecies||null,pos);
      SFX.boom(ev.big,pos);}catch(e){}
    shakeNear(ev.x,ev.y,ev.big?9:5);}
  else if(ev.k==='stomp'){
    /* own stomp was predicted locally (impact + sound + shake) */
    if(ev.id!==mine)
      stompImpact({x:ev.x,y:ev.y,kind:ev.species},ev.species==='gamera'?1.28:1);
  }
  else if(ev.k==='hit'){
    if(ev.id!==mine){ /* own swing already played locally */
      slashFx(ev.x,ev.y,ev.h,ev.species,ev.connected);
      try{SFX.melee(ev.species,ev.connected,pos);}catch(e){}
      if(ev.connected)shakeNear(ev.x,ev.y,5);
    }
  }
  else if(ev.k==='floater'){floater(ev.x,240,ev.y,ev.txt,ev.col||'#ffd23f',24);}
  else if(ev.k==='roar'){
    /* own death cry is covered by the death sound; opponent
       roars mix by distance, own special roars stay full */
    if(!(ev.death&&ev.id===mine)){
      try{SFX.roar(ev.species,.9,pos);
        if(ev.special==='antigrav')SFX.antigrav(pos,true);
        else if(ev.special==='jetspin')SFX.jetSpin(pos);}catch(e){}
    }
    spawnRing(ev.x,90,ev.y,420,'#ffffff',true);}
  else if(ev.k==='beamSfx'){
    try{SFX.blast(ev.species,ev.pow||0,ev.x!=null?pos:null);}catch(e){}}
  else if(ev.k==='armySfx'){ /* tank/heli/jet weapons, mixed by position */
    try{
      if(ev.s==='shoot')SFX.shoot(pos);
      else if(ev.s==='missile')SFX.missile(pos);
      else if(ev.s==='jetBomb')SFX.jetBomb(pos);
      else if(ev.s==='jet')SFX.jet(pos);
    }catch(e){}
  }
  else if(ev.k==='toast'){showToast(ev.txt);}
  else if(ev.k==='dust'){dust(ev.x,ev.y,10,true,30);}
}
/* slash arc + impact burst in front of a HIT swing */
function slashFx(x,y,heading,species,connected){
  const fx=Math.sin(heading),fy=Math.cos(heading),px=-fy,py=fx;
  const cx=x+fx*150,cy=y+fy*150,col=speciesDef(species).color||'#ffffff';
  for(let i=0;i<16;i++){
    const a=-1.05+i/15*2.1; /* arc across the front */
    const sx=x+Math.sin(heading+a)*168,sy=y+Math.cos(heading+a)*168;
    spawnP(sx,150-Math.abs(a)*46,sy,
      px*Math.cos(a)*430+fx*120,rnd(-26,26),py*Math.cos(a)*430+fy*120,
      .34,['#ffffff',col,'#ffe082'][i%3],-30,false);
  }
  if(connected){
    burst(cx,150,cy,30,['#ffffff','#ffd54f',col],360,.6,240);
    spawnRing(cx,150,cy,190,col,true);
    floater(cx,300,cy,'💥 HIT!','#a7ffeb',27);
  }
}
function scheduleDeathExit(){
  if(!CS||CS.deadHandled)return;
  CS.deadHandled=true;
  try{SFX.death();}catch(e){} /* own fly loop stops via updateCityAudio (dead) */
  setTimeout(()=>{if(CS)leaveCity(true);},3400);
}
/* kaiju can only leave a city from the edge band of the map.
   Death respawn (fromDeath) always goes back to the world map. */
function atCityEdge(x,y){
  return x<EDGE_BAND||x>WORLD.w-EDGE_BAND||y<EDGE_BAND||y>WORLD.h-EDGE_BAND;
}
function nearestEdge(x,y){
  const opts=[
    {d:x,vx:-1,vy:0,name:'west'},{d:WORLD.w-x,vx:1,vy:0,name:'east'},
    {d:y,vx:0,vy:-1,name:'north'},{d:WORLD.h-y,vx:0,vy:1,name:'south'}];
  opts.sort((a,b)=>a.d-b.d);
  return opts[0];
}
async function leaveCity(fromDeath,opts){
  if(!CS)return false;
  const ejected=!!(opts&&opts.ejected);
  if(!fromDeath&&!ejected&&CS.me&&!atCityEdge(CS.me.x,CS.me.y)){
    const e=nearestEdge(CS.me.x,CS.me.y);
    showToast('🚧 Go to the city edge to leave! Nearest edge: '+e.name+
      ' ('+Math.max(0,Math.round(e.d-EDGE_BAND))+' to go) 🌍',3600);
    try{SFX.pop();}catch(err){}
    return false;
  }
  beamHeld=false;localInput.x=localInput.y=0;
  /* HP kept exactly as it is when leaving (death revives at 50%) */
  if(CS.me)setHpPct(KW.profile,fromDeath?HP_REVIVE_PCT:
    clamp(CS.me.hp/CS.me.maxhp*100,0,100));
  const pill=$('migrating-pill');if(pill)pill.hidden=true;
  const fail=$('migration-fail');if(fail)fail.hidden=true;
  const session=CS;
  const wasHost=session.role==='host';
  const others=session.players.size-1;
  if(wasHost&&others<=0){
    reportCityState(0,null,true); /* city now empty: recovery clock starts */
  }else if(wasHost){
    const successor=session.players.get(session.joinOrder[1]);
    reportCityState(others,successor?successor.profile.name:null,false);
  }else{
    reportCityState(Math.max(0,others),null,others<=0);
  }
  const state=wasHost?standbyState():null;
  const leftKey=session.key;
  stopHostDuties(session);
  if(wasHost&&KW.profile.server&&!isSandbox()){
    /* final DP + city state to the permanent world, then release
       the host lease so the successor can claim at once */
    await Promise.race([Promise.all([flushProgress(session),
      reportCityRoamers(session,true)]),
      new Promise(r=>setTimeout(r,2500))]);
    PresenceLease.releaseHost(leftKey,cityLiveRecoveryFor(session),others<=0);
  }else if(wasHost){
    await Promise.race([reportCityRoamers(session,true),
      new Promise(r=>setTimeout(r,1200))]);
  }
  CS=null;
  try{stopAllFlyLoops();}catch(e){}
  KW.profile.location='world'; /* v1.9.1: left = on globe, immediately */
  forceOwnPresence();
  await CityLink.leave(state);
  /* v1.11.0/v1.11.1: 30s city cooldown starts on landing on the globe —
     leave, death and ejection all count; no city-hopping.
     Sandbox leaving starts no cooldown and saves nothing. */
  if(!isSandbox()){
    beginCityCooldown(fromDeath?'death':ejected?'ejected':'left',leftKey);
    snapshotLeaseState();
  }
  backToWorld(leftKey);
  if(ejected)$('net-status').textContent=
    '🏚️ City destroyed — everyone out! DP & HP kept. '+
    (cityCooldownActive()?cityCooldownText(cityCooldownMs())
      :'It regrows while empty.');
  else if(!isSandbox()&&cityCooldownActive())updateNetStatus();
  else updateNetStatus();
  if(fromDeath)showToast('💀 Revived on the globe at '+HP_REVIVE_PCT+'% HP — regenerating +'+HP_REGEN_PER_MIN+'%/min. '+
    (!isSandbox()&&cityCooldownActive()?'City cooldown '+fmtCountdown(cityCooldownMs())+' — then take revenge!':'Take revenge!'),4600);
  return true;
}

/* ---- host simulation ---- */
function awardDP(p,amount,x,y,reason){
  p.dpLive+=amount;
  ledgerDP(p.id,amount);
  if(p.id===KW.profile.id)addDP(amount,reason,x,y);
  else if(!p.isCpu)CityLink.sendTo(p.id,{t:'dp',amt:amount,x,y,reason});
  CS.events.push({k:'floater',x,y,txt:'+'+fmtDP(amount)+' DP',col:'#ffd23f'});
}
function damageBuilding(b,dmg,attackerId){
  if(!b.alive)return;
  b.hp-=dmg;b.shakeT=.3;
  if(b.hp>0)return;
  b.alive=false;b.hp=0;collapseBuildingVisual(b);
  CS.events.push({k:'boom',x:b.x,y:b.y,h:Math.min(160,b.h*.6),big:!!b.landmark});
  try{SFX.boom(!!b.landmark,{x:b.x,y:b.y});}catch(e){}
  const attacker=attackerId?CS.players.get(attackerId):null;
  if(attacker&&!attacker.dead){
    const dp=b.dpAward!=null?b.dpAward:(b.landmark?WORLD_CONFIG.progression.dpAwards.landmark:clamp(8+Math.round(b.h/10),8,34));
    awardDP(attacker,dp,b.x,b.y,b.landmark?'landmark':'building');
  }
  updateHudSub();
  maybeStartDestroyedTimer(); /* 90% destroyed: countdown starts */
}
function damageArmy(u,dmg,attackerId){
  if(u.hp<=0)return;
  u.hp-=dmg;
  if(u.hp>0)return;
  CS.events.push({k:'boom',x:u.x,y:u.y,h:u.alt||40,big:u.kind==='jet'});
  try{SFX.boom(u.kind==='jet',{x:u.x,y:u.y});}catch(e){}
  const attacker=attackerId?CS.players.get(attackerId):null;
  if(attacker&&!attacker.dead){
    const dp=WORLD_CONFIG.progression.dpAwards[u.kind]||WORLD_CONFIG.progression.dpAwards.tank;
    awardDP(attacker,dp,u.x,u.y,'army');
  }
}
function damagePlayer(p,dmg,attackerId,srcX,srcY){
  if(p.dead||CS.role!=='host')return;
  const guard=cfgN('species.'+p.profile.species+'.special.shellGuardPct',
    p.profile.species==='gamera'?15:0,0,90);
  if(guard>0&&srcX!=null){
    /* shell guard: config % less from behind */
    const fx=Math.sin(p.heading),fy=Math.cos(p.heading);
    const dx=srcX-p.x,dy=srcY-p.y,d=Math.hypot(dx,dy)||1;
    if((dx*fx+dy*fy)/d<-.25)dmg*=1-guard/100;
  }
  if(p.charging&&dmg>=WORLD_CONFIG.combat.beam.chargeBreakDamage)cancelCharge(p,true); /* a big hit breaks a charge */
  p.hp-=dmg;p.lastHurt=CS.time;
  if(attackerId&&attackerId!==p.id){
    p.lastAttacker=attackerId;
    /* v1.15.3: a hurt roamer fights back NOW — lock onto the
       attacker and swing almost immediately, instead of waiting
       for the next think tick while still smashing a building */
    if(p.isCpu&&p.ai&&!p.dead){
      const atk=CS.players.get(attackerId);
      if(atk&&!atk.isCpu&&!(atk.profile&&atk.profile.cpu)){
        p.ai.targetId=attackerId;p.ai.thinkT=0;
        p.ai.atkT=Math.min(p.ai.atkT,.15);
      }
    }
  }
  if(p.id===KW.profile.id){try{SFX.hurt(p.profile.species);}catch(e){}addShake(3);}
  if(p.hp<=0)killPlayer(p,attackerId);
}
function killPlayer(victim,attackerId){
  victim.hp=0;victim.dead=true;victim.deadT=0;victim.killedBy=attackerId||null;
  victim.beamOn=false;victim.beams=[];cancelCharge(victim,false);
  victim.blastT=0;victim.spinT=0;victim.hitT=0;
  const killer=attackerId&&attackerId!==victim.id?CS.players.get(attackerId):null;
  const loss=deathLoss(victim.dpLive);
  victim.dpLive-=loss;
  ledgerDP(victim.id,-loss);
  CS.events.push({k:'roar',id:victim.id,death:true,x:victim.x,y:victim.y,species:victim.profile.species});
  CS.events.push({k:'toast',txt:'💀 '+(victim.isCpu?'🤖 ':'')+victim.profile.name+' was killed'+
    (killer?' by '+(killer.isCpu?'🤖 ':'')+killer.profile.name:' by the army')+'! (-'+fmtDP(loss)+' DP)'});
  if(victim.id===KW.profile.id){
    setHpPct(KW.profile,HP_REVIVE_PCT);
    addDP(-loss,'death');
    showBanner('💀 You were killed'+(killer?' by '+(killer.isCpu?'🤖 ':'')+killer.profile.name:'')+'!\n-'+fmtDP(loss)+' DP',3600);
    scheduleDeathExit();
  }else if(!victim.isCpu){
    CityLink.sendTo(victim.id,{t:'dpLoss',amt:loss,killerName:killer?(killer.isCpu?'🤖 ':'')+killer.profile.name:'the army'});
  }
  if(killer&&loss>0){
    const gain=Math.floor(loss*WORLD_CONFIG.progression.dpAwards.killTransferPct/100);
    if(gain>0){
      killer.dpLive+=gain;
      ledgerDP(killer.id,gain);
      if(killer.id===KW.profile.id){
        addDP(gain,'kill',killer.x,killer.y);
        showToast('🏆 You killed '+(victim.isCpu?'🤖 ':'')+victim.profile.name+'! +'+fmtDP(gain)+' DP',4200);
      }else if(!killer.isCpu)CityLink.sendTo(killer.id,{t:'dpGain',amt:gain,victimName:(victim.isCpu?'🤖 ':'')+victim.profile.name});
    }
  }
  refreshHudPlayers();
  /* roamer death/kill: report promptly so respawn + DP land */
  if(victim.isCpu||(killer&&killer.isCpu))
    setTimeout(()=>{if(CS)reportCityRoamers(CS);},60);
}
/* Generic AoE (specials, explosions). opts:
   buildingMul / armyMul / playerMul scale each target class,
   groundOnlyArmy = tanks only (STOMP cannot reach flyers),
   knock = kaiju knockback impulse. */
function aoeDamage(cx,cy,radius,dmg,attackerId,opts){
  opts=opts||{};
  const bMul=opts.buildingMul==null?1:opts.buildingMul;
  const aMul=opts.armyMul==null?1:opts.armyMul;
  const pMul=opts.playerMul==null?1:opts.playerMul;
  if(bMul>0)for(const b of buildingsNear(cx,cy,radius+90)){
    if(!b.alive)continue;
    const d=Math.hypot(b.x-cx,b.y-cy);
    if(d<radius+Math.max(b.w,b.d)*.5)damageBuilding(b,dmg*bMul*(d<radius*.55?1:.6),attackerId);
  }
  if(aMul>0)for(const u of CS.army){
    if(u.hp<=0)continue;
    if(opts.groundOnlyArmy&&u.kind!=='tank')continue;
    if(Math.hypot(u.x-cx,u.y-cy)<radius+40)damageArmy(u,dmg*aMul,attackerId);
  }
  if(!opts.noPlayers&&pMul>0)for(const p of CS.players.values()){
    if(p.id===attackerId||p.dead)continue;
    if(Math.hypot(p.x-cx,p.y-cy)<radius+70*KAIJU_BASE_SCALE){ /* body radius, v1.18.3 */
      damagePlayer(p,dmg*pMul,attackerId,cx,cy);
      if(opts.knock){
        const dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy)||1;
        p.kx=(p.kx||0)+dx/d*opts.knock;p.ky=(p.ky||0)+dy/d*opts.knock;
      }
    }
  }
}
/* frontal-arc test for HIT: inside range and in front of the kaiju */
function inHitArc(p,tx,ty,range){
  const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);
  if(d>range)return false;
  if(d<78*KAIJU_BASE_SCALE)return true; /* point blank always connects */
  const fx=Math.sin(p.heading),fy=Math.cos(p.heading);
  return (dx*fx+dy*fy)/d>.18;
}
function hostHit(p,id){
  const cfg=speciesDef(p.profile.species);
  const dmgMul=atkMulFor(p);
  p.cds.hit=cooldownFor(p.profile.species,'hit');p.hitT=WORLD_CONFIG.combat.hit.durationSec;p.hitSide=-(p.hitSide||1);
  const fx=Math.sin(p.heading),fy=Math.cos(p.heading);
  const cx=p.x+fx*150*KAIJU_BASE_SCALE,cy=p.y+fy*150*KAIJU_BASE_SCALE;
  let connected=false;
  /* kaiju: full HIT damage + knockback */
  for(const q of CS.players.values()){
    if(q.id===id||q.dead)continue;
    if(inHitArc(p,q.x,q.y,WORLD_CONFIG.combat.hit.range*KAIJU_BASE_SCALE)){
      connected=true;
      /* Mothra is weak to HIT (+20% from config special.hitWeaknessPct) */
      const weak=q.profile.species==='mothra'?
        1+(((speciesDef('mothra').config.special||{}).hitWeaknessPct)||20)/100:1;
      damagePlayer(q,cfg.hitDmg*dmgMul*weak,id,p.x,p.y);
      q.kx=(q.kx||0)+fx*WORLD_CONFIG.combat.hit.knockback;q.ky=(q.ky||0)+fy*WORLD_CONFIG.combat.hit.knockback;
      q.stunT=Math.max(q.stunT||0,WORLD_CONFIG.combat.hit.stunSec);
    }
  }
  /* army incl. flying jets/helis: swatted out of the sky */
  for(const u of CS.army){
    if(u.hp<=0)continue;
    const range=(u.kind==='tank'?WORLD_CONFIG.combat.hit.range:WORLD_CONFIG.combat.hit.flyerRange)*KAIJU_BASE_SCALE;
    if(inHitArc(p,u.x,u.y,range)){
      connected=true;
      if(u.kind!=='tank'){u.stunT=Math.max(u.stunT||0,WORLD_CONFIG.combat.hit.flyerStunSec);u.vx=(u.vx||0)+fx*260;}
      /* Mothra's wing slap is extra nasty to flyers */
      damageArmy(u,cfg.hitDmg*dmgMul*(p.profile.species==='mothra'&&u.kind!=='tank'?1.5:1),id);
    }
  }
  /* buildings/landmarks: only a scratch (config buildingDamage) */
  for(const b of buildingsNear(p.x,p.y,390)){
    if(!b.alive)continue;
    if(inHitArc(p,b.x,b.y,WORLD_CONFIG.combat.hit.buildingRange*KAIJU_BASE_SCALE+Math.max(b.w,b.d)*.4)){
      /* Kong's fist slam cracks buildings properly (x3 scratch) */
      damageBuilding(b,WORLD_CONFIG.combat.hit.buildingDamage*dmgMul*
        (p.profile.species==='kong'?3:1),id);
      if(Math.hypot(b.x-cx,b.y-cy)<230)connected=true;
    }
  }
  CS.events.push({k:'hit',id,x:p.x,y:p.y,h:+p.heading.toFixed(3),
    species:p.profile.species,connected});
  slashFx(p.x,p.y,p.heading,p.profile.species,connected);
  try{SFX.melee(p.profile.species,connected,{x:p.x,y:p.y,own:id===KW.profile.id});}catch(e){}
  if(connected){
    shakeNear(p.x,p.y,5);
    if(id===KW.profile.id)CS.hitStop=.055; /* tiny hit-stop on connect */
  }
  return connected;
}
function startCharge(p){
  if(p.dead||p.charging||p.blastT>0||p.stunT>0||p.liftT>0||p.spinT>0)return false;
  if(p.energy<BEAM_MIN_COST){
    if(p.id===KW.profile.id&&p.hintCd<=0){p.hintCd=1.4;
      floater(p.x,320,p.y,'⚡ beam energy charging…','#9fd8ff',21);
      try{SFX.pop();}catch(e){}}
    return false;
  }
  p.charging=true;p.chargeT=0;p.chargeStartEn=p.energy;p.chargeTierShown=1;p.chargeSndT=0;
  /* charge-start sound: updateCityAudio, so guests hear it mixed too */
  return true;
}
function cancelCharge(p,interrupted){
  if(!p.charging)return;
  const pow=chargePowOf(p);
  p.charging=false;p.chargeT=0;p.charge=0;
  if(interrupted&&pow>.08){
    p.energy=Math.max(0,p.energy-pow*energyMax()*WORLD_CONFIG.combat.beam.chargeBreakEnergyLossMul);
    floater(p.x,340,p.y,'💥 CHARGE BROKEN!','#ff8a80',24);
    burst(p.x,150,p.y,26,[speciesDef(p.profile.species).beamColor,'#ffffff'],300,.7,220);
  }
}
function releaseCharge(p,id){
  if(!p.charging)return;
  let pow=Math.max(chargePowOf(p),WORLD_CONFIG.combat.beam.tapPow);
  p.charging=false;p.chargeT=0;p.charge=0;
  const cost=clamp(Math.round(pow*energyMax()),BEAM_MIN_COST,energyMax());
  p.energy=Math.max(0,p.energy-cost);
  p.enDelay=WORLD_CONFIG.combat.beam.energyDelaySec;
  const cfg=speciesDef(p.profile.species),dmgMul=atkMulFor(p);
  const fx=Math.sin(p.heading),fy=Math.cos(p.heading);
  CS.events.push({k:'beamSfx',id,species:p.profile.species,pow,x:p.x,y:p.y});
  try{SFX.blast(p.profile.species,pow,{x:p.x,y:p.y,own:id===KW.profile.id});}catch(e){}
  shakeNear(p.x,p.y,3+pow*11);
  const th=WORLD_CONFIG.combat.beam.tierThresholds;
  if(pow>=th[1])floater(p.x,350,p.y,pow>=th[2]?'🌟 FULL BLAST!':'⚡ Lv3 BLAST!',cfg.color,30);
  spawnRing(p.x,120,p.y,150+pow*230,cfg.beamColor,true);
  burst(p.x+fx*70,140,p.y+fy*70,Math.round(16+pow*40),
    [cfg.beamColor,'#ffffff','#ffb74d'],320+pow*220,.7,240);
  if(p.profile.species==='mothra'){
    /* poison scale cloud, thrown FAST and FLAT like Kong's chunk
       (v1.6.1): ~12deg tap / ~14deg full (was ~30deg, flying
       ~2,600 at full charge; now ~1,530, same as the chunk).
       Bursts into a slowing DoT patch where it lands. */
    p.roarT=Math.max(p.roarT,.35);
    const beamCfg=WORLD_CONFIG.combat.beam;
    const scaleSpeed=(beamCfg.scaleSpeedBase??beamCfg.chunkSpeedBase)+
      (beamCfg.scaleSpeedCharge??beamCfg.chunkSpeedCharge)*pow;
    CS.projs.push({kind:'scalepuff',friendly:true,owner:id,
      x:p.x+fx*62*KAIJU_BASE_SCALE,y:p.y+fy*62*KAIJU_BASE_SCALE,h:150*KAIJU_BASE_SCALE+hoverH(p)*.35,
      vx:fx*scaleSpeed,vy:fy*scaleSpeed,
      vh:(beamCfg.scaleLiftBase??beamCfg.chunkLiftBase)+
        (beamCfg.scaleLiftCharge??beamCfg.chunkLiftCharge)*pow,
      t:0,pow,dmg:(46+cfg.beamDmg*pow)*dmgMul,
      splash:190+150*pow,id:'pr'+(++CS.armySeq)});
    return;
  }
  if(p.profile.species==='kong'){
    /* rips up a building chunk and hurls it FAST and FLAT
       (v1.5.2): same launch angle as a Gamera fireball
       (lift/speed ~0.21 tap, ~0.25 full) but ~20% quicker,
       instead of the old sky-high lob. */
    p.roarT=Math.max(p.roarT,.4);p.throwT=.45;
    dust(p.x+fx*70,p.y+fy*70,16,true,20);
    const chunkSpeed=WORLD_CONFIG.combat.beam.chunkSpeedBase+
      WORLD_CONFIG.combat.beam.chunkSpeedCharge*pow;
    CS.projs.push({kind:'chunk',friendly:true,owner:id,
      x:p.x+fx*88*KAIJU_BASE_SCALE,y:p.y+fy*88*KAIJU_BASE_SCALE,h:136*KAIJU_BASE_SCALE,
      vx:fx*chunkSpeed,vy:fy*chunkSpeed,
      vh:WORLD_CONFIG.combat.beam.chunkLiftBase+
        WORLD_CONFIG.combat.beam.chunkLiftCharge*pow,
      t:0,pow,dmg:(70+cfg.beamDmg*1.15*pow)*dmgMul,
      splash:170+130*pow,id:'pr'+(++CS.armySeq)});
    return;
  }
  if(p.profile.species==='gamera'){
    p.roarT=Math.max(p.roarT,.35);
    CS.projs.push({kind:'fireball',friendly:true,owner:id,
      x:p.x+fx*62*KAIJU_BASE_SCALE,y:p.y+fy*62*KAIJU_BASE_SCALE,h:162*KAIJU_BASE_SCALE,
      vx:fx*(WORLD_CONFIG.combat.beam.fireballSpeedBase+WORLD_CONFIG.combat.beam.fireballSpeedCharge*pow),
      vy:fy*(WORLD_CONFIG.combat.beam.fireballSpeedBase+WORLD_CONFIG.combat.beam.fireballSpeedCharge*pow),
      vh:WORLD_CONFIG.combat.beam.fireballLiftBase+WORLD_CONFIG.combat.beam.fireballLiftCharge*pow,
      t:0,pow,dmg:(WORLD_CONFIG.combat.beam.fireballBaseDamage+
        WORLD_CONFIG.combat.beam.fireballChargeDamage*pow)*dmgMul,
      splash:WORLD_CONFIG.combat.beam.fireballSplashBase+
        WORLD_CONFIG.combat.beam.fireballSplashCharge*pow,
      id:'pr'+(++CS.armySeq)});
    return;
  }
  p.blastPow=pow;p.blastT=WORLD_CONFIG.combat.beam.durationBaseSec+pow*WORLD_CONFIG.combat.beam.durationChargeSec;p.beamOn=true;p.beamTick=0;
}
/* one tick of a sustained beam blast (Rampage beamHitTest, corridor form) */
function tickBeam(p,id,dt){
  const cfg=speciesDef(p.profile.species),pow=p.blastPow||0;
  const dmgMul=dmgMulForLevel(levelFromDP(p.dpLive));
  const range=WORLD_CONFIG.combat.beam.rangeBase+pow*WORLD_CONFIG.combat.beam.rangeCharge,width=(WORLD_CONFIG.combat.beam.widthBase+pow*WORLD_CONFIG.combat.beam.widthCharge)*(cfg.beamScale||1);
  const fx=Math.sin(p.heading),fy=Math.cos(p.heading);
  const dmg=cfg.beamDmg*(WORLD_CONFIG.combat.beam.baseDamageFactor+pow*WORLD_CONFIG.combat.beam.chargeDamageFactor)*dmgMul*dt;
  let endD=range;
  for(const b of buildingsNear(p.x+fx*range/2,p.y+fy*range/2,range/2+170)){
    if(!b.alive)continue;
    const dx=b.x-p.x,dy=b.y-p.y,along=dx*fx+dy*fy;
    if(along<0||along>range)continue;
    if(Math.abs(dx*fy-dy*fx)<width*.62+Math.max(b.w,b.d)*.5){
      damageBuilding(b,dmg*WORLD_CONFIG.combat.beam.buildingDamageMultiplier,id);
      endD=Math.min(endD,along+70);
    }
  }
  for(const u of CS.army){
    if(u.hp<=0)continue;
    const dx=u.x-p.x,dy=u.y-p.y,along=dx*fx+dy*fy;
    if(along>0&&along<range&&Math.abs(dx*fy-dy*fx)<width*.62+50){
      damageArmy(u,dmg*(u.kind==='tank'?WORLD_CONFIG.combat.beam.armyDamageMultiplier:WORLD_CONFIG.combat.beam.flyerDamageMultiplier),id);endD=Math.min(endD,along+60);
    }
  }
  for(const q of CS.players.values()){
    if(q.id===id||q.dead)continue;
    const dx=q.x-p.x,dy=q.y-p.y,along=dx*fx+dy*fy;
    if(along>0&&along<range&&Math.abs(dx*fy-dy*fx)<width*.62+75*KAIJU_BASE_SCALE){
      damagePlayer(q,dmg*WORLD_CONFIG.combat.beam.kaijuDamageMultiplier,id,p.x,p.y);endD=Math.min(endD,along+60);
    }
  }
  const ex=p.x+fx*endD,ey=p.y+fy*endD,px=-fy,py=fx;
  const beams=[];
  if(p.profile.species==='ghidorah'){
    for(const off of[-48,0,48])beams.push({kind:'ghidorah',main:off===0,pow,
      x1:p.x+(fx*105+px*off)*KAIJU_BASE_SCALE,h1:(off===0?190:168)*KAIJU_BASE_SCALE,z1:p.y+(fy*105+py*off)*KAIJU_BASE_SCALE,
      x2:ex+px*off*.5*KAIJU_BASE_SCALE,h2:76,z2:ey+py*off*.5*KAIJU_BASE_SCALE,until:CS.time+.12});
  }else if(p.profile.species==='mecha'){
    beams.push({kind:'mecha',main:true,pow,x1:p.x+fx*58*KAIJU_BASE_SCALE,h1:112*cfg.scale*KAIJU_BASE_SCALE,z1:p.y+fy*52*KAIJU_BASE_SCALE,
      x2:ex,h2:76,z2:ey,until:CS.time+.12});
    for(const sx of[-1,1])beams.push({kind:'mecha',main:false,pow,
      x1:p.x+(px*20*sx+fx*44)*KAIJU_BASE_SCALE,h1:168*cfg.scale*KAIJU_BASE_SCALE,z1:p.y+(py*20*sx+fy*44)*KAIJU_BASE_SCALE,
      x2:ex+px*36*sx*KAIJU_BASE_SCALE,h2:96,z2:ey+py*36*sx*KAIJU_BASE_SCALE,until:CS.time+.12});
  }else{
    const mouthH=(p.profile.species==='gamera'?162
      :p.profile.species==='kong'?175:150)*KAIJU_BASE_SCALE+
      (p.profile.species==='mothra'?hoverH(p)*.35:0);
    beams.push({kind:p.profile.species,main:true,pow,
      x1:p.x+fx*56*KAIJU_BASE_SCALE,h1:mouthH,z1:p.y+fy*56*KAIJU_BASE_SCALE,x2:ex,h2:80,z2:ey,until:CS.time+.12});
  }
  p.beams=beams;
  burst(ex,84,ey,Math.round((6+pow*13)*(cfg.beamScale||1)),
    [cfg.beamColor,'#ffffff','#ffb74d','#ff7043'],300+pow*240,.65,240);
  fireP(ex,70,ey,Math.round((3+pow*7)*(cfg.beamScale||1)));
}
function applyStompDamage(p,id){
  const cfg=speciesDef(p.profile.species);
  const dmgMul=atkMulFor(p);
  CS.events.push({k:'stomp',id,x:p.x,y:p.y,species:p.profile.species,
    big:p.profile.species==='gamera'||p.profile.species==='kong'||p.profile.species==='mothra'});
  stompImpact({x:p.x,y:p.y,kind:p.profile.species},
    p.profile.species==='gamera'?1.28:1);
    for(const b of buildingsNear(p.x,p.y,cfg.stompR+70))
      if(b.alive&&dist2(b.x,b.y,p.x,p.y)<Math.pow(cfg.stompR+b.w*.4,2))
        damageBuilding(b,cfg.stompDmg*dmgMul,id);
    for(const u of CS.army){
      if(u.hp<=0||dist2(u.x,u.y,p.x,p.y)>=cfg.stompR*cfg.stompR)continue;
      if(u.kind==='tank')
        damageArmy(u,WORLD_CONFIG.combat.stomp.tankDamage*dmgMul,id);
      else if(p.profile.species==='mothra'){ /* body-slam shockwave reaches flyers */
        u.stunT=Math.max(u.stunT||0,1.1);
        damageArmy(u,cfg.stompDmg*.62*dmgMul,id);
      }
    }
    for(const q of CS.players.values()){
      if(q.id===id||q.dead)continue;
      const d=Math.hypot(q.x-p.x,q.y-p.y);
      if(d<cfg.stompR+55*KAIJU_BASE_SCALE){
        damagePlayer(q,cfg.stompDmg*WORLD_CONFIG.combat.stomp.kaijuDamageMultiplier*dmgMul,id,p.x,p.y);
        const inv=1/Math.max(1,d);
        q.kx=(q.kx||0)+(q.x-p.x)*inv*WORLD_CONFIG.combat.stomp.knockback;q.ky=(q.ky||0)+(q.y-p.y)*inv*WORLD_CONFIG.combat.stomp.knockback;
      }
    }
}
function hostAction(id,action){
  if(!CS||CS.role!=='host'||!action)return;
  const p=CS.players.get(id);
  if(!p||p.dead||p.stunT>0||p.liftT>0)return;
  const cfg=speciesDef(p.profile.species);
  const sp=cfg.config.special||{};
  const dmgMul=atkMulFor(p);
  if(action.k==='stomp'&&p.cds.stomp<=0&&p.spinT<=0&&!p.charging){
    /* STOMP: full damage to buildings/landmarks + tanks, only ~15%
       of stomp damage to kaiju, cannot reach flying jets/helis.
       Mothra BODY-SLAMS (v1.6.1): she dives from hover and the
       damage + shockwave land on impact, ~0.30s after the press,
       at her position then. Building damage is unchanged, so a
       normal building still takes exactly 2 stomps. */
    p.cds.stomp=cooldownFor(p.profile.species,'stomp');
    p.stompT=p.profile.species==='gamera'?.45:p.profile.species==='mothra'?.72:.32;
    if(p.profile.species==='mothra')p.slamT=.30;
    else applyStompDamage(p,id);
  }else if(action.k==='hit'&&p.cds.hit<=0&&p.spinT<=0){
    hostHit(p,id);
  }else if(action.k==='special'&&p.cds.special<=0&&p.spinT<=0&&!p.charging){
    if(p.profile.species==='godzilla'){
      p.cds.special=cfg.specialCd;p.roarT=.8;
      CS.events.push({k:'roar',id,x:p.x,y:p.y,species:'godzilla'});
      try{SFX.roar('godzilla',1,{x:p.x,y:p.y,own:id===KW.profile.id});}catch(e){}
      shakeNear(p.x,p.y,11);
      spawnRing(p.x,120,p.y,365,'#7fc4ff',true,0);
      spawnRing(p.x,4,p.y,435,'#ffffff',false,.13);
      spawnRing(p.x,4,p.y,520,'#dff4ff',false,.27);
      floater(p.x,290,p.y,'ROAAAR! 📣','#8fd0ff',30);
      for(const u of CS.army)
        if(u.hp>0&&dist2(u.x,u.y,p.x,p.y)<(sp.armyRadius||360)*(sp.armyRadius||360)){u.stunT=sp.armyStunSec||2.6;damageArmy(u,(sp.armyDamage||26)*dmgMul,id);}
      for(const b of buildingsNear(p.x,p.y,(sp.buildingRadius||260)+10))
        if(b.alive&&dist2(b.x,b.y,p.x,p.y)<(sp.buildingRadius||260)*(sp.buildingRadius||260))damageBuilding(b,(sp.buildingDamage||20)*dmgMul,id);
      for(const q of CS.players.values()){
        if(q.id===id||q.dead)continue;
        const d=Math.hypot(q.x-p.x,q.y-p.y);
        if(d<(sp.kaijuRadius||sp.radius||395)){
          damagePlayer(q,(sp.kaijuDamage||55)*dmgMul,id,p.x,p.y);
          q.stunT=Math.max(q.stunT||0,sp.kaijuStunSec||.9);
          const inv=1/Math.max(1,d);
          q.kx=(q.kx||0)+(q.x-p.x)*inv*(sp.knockback||380);q.ky=(q.ky||0)+(q.y-p.y)*inv*(sp.knockback||380);
        }
      }
    }else if(p.profile.species==='ghidorah'){
      const liftR=sp.radius||500;
      const victims=CS.army.filter(u=>u.hp>0&&u.liftT<=0&&dist2(u.x,u.y,p.x,p.y)<liftR*liftR);
      let kaijuVictim=null,kd=1e12;
      for(const q of CS.players.values()){
        if(q.id===id||q.dead||q.liftT>0)continue;
        const d=dist2(q.x,q.y,p.x,p.y);
        if(d<liftR*liftR&&d<kd){kd=d;kaijuVictim=q;}
      }
      if(!victims.length&&!kaijuVictim){
        if(id===KW.profile.id){floater(p.x,300,p.y,'No enemies in range! 🌀','#ffd54f',22);
          try{SFX.pop();}catch(e){}}
        return;
      }
      p.cds.special=cfg.specialCd;p.roarT=.95;
      CS.events.push({k:'roar',id,special:'antigrav',x:p.x,y:p.y,species:'ghidorah'});
      try{SFX.roar('ghidorah',.95,{x:p.x,y:p.y,own:id===KW.profile.id});
        SFX.antigrav({x:p.x,y:p.y,own:id===KW.profile.id},true);}catch(e){}
      shakeNear(p.x,p.y,8);
      spawnRing(p.x,150,p.y,liftR,'#ffd54f',true);
      spawnRing(p.x,4,p.y,liftR,'#c88cff',false);
      floater(p.x,330,p.y,'ANTI-GRAVITY! 🌀','#ffd54f',32);
      for(const u of victims){u.liftT=sp.durationSec||1.38;u.liftBy=id;u.liftBySpecies=p.profile.species;u.stunT=Math.max(u.stunT||0,sp.armyStunSec||2.4);}
      if(kaijuVictim){kaijuVictim.liftT=sp.durationSec||1.38;kaijuVictim.liftBy=id;kaijuVictim.liftBySpecies=p.profile.species;
        cancelCharge(kaijuVictim,true);
        floater(kaijuVictim.x,360,kaijuVictim.y,'🌀 LIFTED!','#7fdcff',28);}
    }else if(p.profile.species==='mecha'){
      p.cds.special=cfg.specialCd;p.roarT=.6;
      try{SFX.roar('mecha',.85,{x:p.x,y:p.y,own:id===KW.profile.id});}catch(e){}
      shakeNear(p.x,p.y,6);
      floater(p.x,320,p.y,'MISSILE BARRAGE! 🚀','#dfe9ef',30);
      const fx=Math.sin(p.heading),fy=Math.cos(p.heading),px=-fy,py=fx;
      const kaijuT=[...CS.players.values()].filter(q=>q.id!==id&&!q.dead)
        .sort((a,b)=>dist2(a.x,a.y,p.x,p.y)-dist2(b.x,b.y,p.x,p.y));
      const armyT=CS.army.filter(u=>u.hp>0)
        .sort((a,b)=>dist2(a.x,a.y,p.x,p.y)-dist2(b.x,b.y,p.x,p.y));
      const bT=buildingsNear(p.x,p.y,1600).filter(b=>b.alive)
        .sort((a,b)=>dist2(a.x,a.y,p.x,p.y)-dist2(b.x,b.y,p.x,p.y));
      for(let i=0;i<(sp.missileCount||8);i++){
        const side=i%2?1:-1;
        CS.projs.push({kind:'missile',friendly:true,owner:id,t:0,delay:i*.09,
          x:p.x+(px*62*side+fx*18)*KAIJU_BASE_SCALE,y:p.y+(py*62*side+fy*18)*KAIJU_BASE_SCALE,h:158*KAIJU_BASE_SCALE,
          vx:px*120*side+fx*70,vy:py*120*side+fy*70,vh:360,
          dmg:(sp.missileDamage||78)*dmgMul,buildingDmg:(sp.buildingDamage||58)*dmgMul,kaijuDmg:(sp.kaijuDamage||30)*dmgMul,id:'pr'+(++CS.armySeq),
          targetId:kaijuT.length?kaijuT[i%kaijuT.length].id:null,
          targetArmyId:(!kaijuT.length&&armyT.length)?armyT[i%armyT.length].id:null,
          targetBId:(!kaijuT.length&&!armyT.length&&bT.length)?bT[i%bT.length].id:null});
      }
      CS.events.push({k:'beamSfx',id,species:'mecha',pow:.4,x:p.x,y:p.y});
    }else if(p.profile.species==='gamera'){
      p.cds.special=cfg.specialCd;p.spinT=sp.durationSec||3;p.jetHitCd=0;
      cancelCharge(p,false);
      CS.events.push({k:'roar',id,special:'jetspin',x:p.x,y:p.y,species:'gamera'});
      try{SFX.roar('gamera',.9,{x:p.x,y:p.y,own:id===KW.profile.id});
        SFX.jetSpin({x:p.x,y:p.y,own:id===KW.profile.id});}catch(e){}
      shakeNear(p.x,p.y,9);
      floater(p.x,340,p.y,'🌀 JET SPIN!','#ffb74d',32);
      spawnRing(p.x,4,p.y,240,'#ff8a3c',false);
    }else if(p.profile.species==='mothra'){
      /* CHIRP: silk song — stuns army, slows + stings rival kaiju */
      p.cds.special=cfg.specialCd;p.roarT=.85;
      CS.events.push({k:'roar',id,x:p.x,y:p.y,species:'mothra'});
      try{SFX.roar('mothra',.95,{x:p.x,y:p.y,own:id===KW.profile.id});}catch(e){}
      shakeNear(p.x,p.y,5);
      spawnRing(p.x,150,p.y,sp.armyRadius||420,'#f8bbd0',true,0);
      spawnRing(p.x,4,p.y,(sp.kaijuRadius||430)*1.1,'#ce93d8',false,.12);
      floater(p.x,330,p.y,'✨ CHIRP!','#f8bbd0',30);
      for(const u of CS.army)
        if(u.hp>0&&dist2(u.x,u.y,p.x,p.y)<(sp.armyRadius||420)*(sp.armyRadius||420)){
          u.stunT=Math.max(u.stunT||0,sp.armyStunSec||2.2);
          damageArmy(u,(sp.armyDamage||30)*dmgMul,id);}
      for(const b of buildingsNear(p.x,p.y,300))
        if(b.alive&&dist2(b.x,b.y,p.x,p.y)<290*290)
          damageBuilding(b,(sp.buildingDamage||14)*dmgMul,id);
      for(const q of CS.players.values()){
        if(q.id===id||q.dead)continue;
        if(Math.hypot(q.x-p.x,q.y-p.y)<(sp.kaijuRadius||430)){
          damagePlayer(q,(sp.damage||42)*dmgMul,id,p.x,p.y);
          q.slowT=Math.max(q.slowT||0,sp.slowSec||3.2);
          q.slowPct=Math.max(q.slowPct||0,(sp.slowPct||38)/100);
          floater(q.x,340,q.y,'🕸️ SLOWED!','#ce93d8',24);
        }
      }
    }else if(p.profile.species==='kong'){
      /* CHEST BEAT: attack buff + street-shaking display */
      p.cds.special=cfg.specialCd;p.roarT=1;
      p.buffT=sp.atkBuffSec||6;p.buffMul=sp.atkBuffMul||1.25;
      CS.events.push({k:'roar',id,x:p.x,y:p.y,species:'kong'});
      try{SFX.roar('kong',1,{x:p.x,y:p.y,own:id===KW.profile.id});}catch(e){}
      shakeNear(p.x,p.y,13);
      /* no red rings (v1.6.1) — just the soft pulsing glow on his body */
      floater(p.x,340,p.y,'💪 CHEST BEAT! ATK + SPEED UP!','#ff5252',30);
      burst(p.x,190,p.y,34,['#ff2222','#ff7043','#ffffff'],330,.7,260);
      for(const u of CS.army)
        if(u.hp>0&&dist2(u.x,u.y,p.x,p.y)<(sp.armyRadius||330)*(sp.armyRadius||330)){
          u.stunT=Math.max(u.stunT||0,sp.armyStunSec||1.6);
          damageArmy(u,(sp.armyDamage||34)*dmgMul,id);}
      for(const q of CS.players.values()){
        if(q.id===id||q.dead)continue;
        const d=Math.hypot(q.x-p.x,q.y-p.y);
        if(d<(sp.kaijuRadius||340)){
          damagePlayer(q,(sp.damage||40)*dmgMul,id,p.x,p.y);
          const inv=1/Math.max(1,d);
          q.kx=(q.kx||0)+(q.x-p.x)*inv*300;q.ky=(q.ky||0)+(q.y-p.y)*inv*300;
        }
      }
    }else{
      /* config-only species special: a clean shockwave */
      p.cds.special=cfg.specialCd;p.roarT=.8;
      CS.events.push({k:'roar',id,x:p.x,y:p.y,species:p.profile.species});
      try{SFX.roar(p.profile.species,1,{x:p.x,y:p.y,own:id===KW.profile.id});}catch(e){}
      shakeNear(p.x,p.y,10);
      const radius=sp.radius||380;
      spawnRing(p.x,120,p.y,radius,cfg.color,true,0);
      spawnRing(p.x,4,p.y,radius*1.18,'#ffffff',false,.12);
      floater(p.x,310,p.y,(sp.name||cfg.specialName||'SPECIAL')+'! '+cfg.specialIcon,cfg.color,29);
      aoeDamage(p.x,p.y,radius,(sp.damage||90)*dmgMul,id,{
        buildingMul:(sp.buildingDamage||35)/(sp.damage||90),
        armyMul:(sp.armyDamage||70)/(sp.damage||90),
        playerMul:1,knock:sp.knockback||360});
      for(const q of CS.players.values()){
        if(q.id===id||q.dead)continue;
        if(Math.hypot(q.x-p.x,q.y-p.y)<radius+70*KAIJU_BASE_SCALE)
          q.stunT=Math.max(q.stunT||0,sp.stunSec||.7);
      }
    }
  }
}
/* Army behaviour as Kaiju Rampage: tanks shell you, helis orbit and
   fire homing missiles, jets make straight bombing passes and leave.
   HP/damage/speed/spawn values come from config (defaults = Rampage). */
function armyCfg(kind){return WORLD_CONFIG.combat.army[kind]||WORLD_CONFIG.combat.army.tank;}
function armyStrength(){return cityDef(CS.key).config.armyStrengthMultiplier||1;}
function spawnArmyUnit(kind,x,y,hp){
  const ac=armyCfg(kind);
  const maxhp=Math.max(1,Math.round(ac.hp*armyStrength()));
  const u={id:'a'+(++CS.armySeq),kind,x,y,tx:x,ty:y,heading:0,dirX:1,dirY:0,vx:0,
    hp:hp==null?maxhp:hp,maxhp,alt:ac.altitude||0,
    fireT:rnd(.8,2),stunT:0,liftT:0,liftH:0,orbit:rnd(0,6.28),seed:rnd(0,9),
    dropped:0,model:null};
  u.model=buildEnemy(kind);
  u.model.group.position.set(x-WORLD.w/2,u.alt,y-WORLD.h/2);
  worldGroup.add(u.model.group);
  CS.army.push(u);
  return u;
}
function removeArmyModel(u){
  if(u.model&&u.model.group.parent)u.model.group.parent.remove(u.model.group);
}
function randomAlivePlayer(){
  const alive=[...CS.players.values()].filter(p=>!p.dead);
  return alive.length?alive[irnd(0,alive.length-1)]:CS.me;
}
function spawnTank(tgt){
  tgt=tgt||randomAlivePlayer();if(!tgt)return;
  const city=cityDef(CS.key);
  /* v1.15.10: tanks are land/road vehicles — they only ever
     spawn on dry ground (land, bridge deck or road causeway),
     never in the sea or a river. If the kaiju is far offshore,
     the search ring widens toward the shore; if no ground is
     found at all, skip this spawn and retry next army tick. */
  let x=null,y=null;
  for(let i=0;i<48&&x==null;i++){
    const ang=rnd(0,Math.PI*2),d=rnd(640,840)+Math.floor(i/16)*420;
    const cx=clamp(tgt.x+Math.cos(ang)*d,80,WORLD.w-80);
    const cy=clamp(tgt.y+Math.sin(ang)*d,120,WORLD.h-60);
    if(tankGroundAt(city,cx,cy)){x=cx;y=cy;}
  }
  if(x==null){ /* deterministic shore scan: nearest ground to target */
    let bd=1e12;
    for(let gx=140;gx<WORLD.w-80;gx+=140)
      for(let gy=140;gy<WORLD.h-80;gy+=140){
        if(!tankGroundAt(city,gx,gy))continue;
        const d=dist2(gx,gy,tgt.x,tgt.y);
        if(d<bd){bd=d;x=gx;y=gy;}
      }
  }
  if(x==null)return;
  const u=spawnArmyUnit('tank',x,y);u.fireT=rnd(armyCfg('tank').fireIntervalMinSec,armyCfg('tank').fireIntervalMaxSec);
}
function spawnHeli(tgt){
  tgt=tgt||randomAlivePlayer();if(!tgt)return;
  const ang=rnd(0,Math.PI*2);
  const u=spawnArmyUnit('heli',
    clamp(tgt.x+Math.cos(ang)*720,80,WORLD.w-80),
    clamp(tgt.y+Math.sin(ang)*520,140,WORLD.h-80));
  u.fireT=rnd(armyCfg('heli').fireIntervalMinSec,armyCfg('heli').fireIntervalMaxSec);
}
function spawnJet(tgt){
  tgt=tgt||randomAlivePlayer();if(!tgt)return;
  const fromLeft=Math.random()<.5;
  const y=clamp(tgt.y+rnd(-280,280),150,WORLD.h-120);
  const u=spawnArmyUnit('jet',fromLeft?tgt.x-980:tgt.x+980,y);
  const jetSpeed=armyCfg('jet').speed||580;
  u.vx=fromLeft?jetSpeed:-jetSpeed;u.dirX=fromLeft?1:-1;u.dirY=0;u.fireT=armyCfg('jet').fireIntervalSec;u.dropped=0;
  try{SFX.jet({x:u.x,y:u.y});}catch(e){}
  if(CS&&CS.role==='host')CS.events.push({k:'armySfx',s:'jet',x:u.x,y:u.y});
  if(tgt.id===KW.profile.id)floater(tgt.x,330,tgt.y,'✈️ Jet incoming!','#ff8a80',20);
}
/* camera-relative move vector, exactly as Rampage update.js */
function moveVector(mx,my,camYaw){
  const mm=Math.hypot(mx,my);
  if(mm<=.1)return{vx:0,vz:0,mag:0};
  mx/=Math.max(1,mm);my/=Math.max(1,mm);
  const fx=Math.sin(camYaw),fz=Math.cos(camYaw),rx=-fz,rz=fx;
  return{vx:fx*(-my)+rx*mx,vz:fz*(-my)+rz*mx,mag:Math.min(1,mm)};
}
/* v1.15.10 tank driving: land/road only, never water.
   Advance to preferred range, retreat when crowded. If the way
   ahead is sea/river, slide along the shore: candidate spots a
   tank-length away in 16 directions, dry ground only, best
   progress toward (or away from) the kaiju wins — this also
   finds bridge decks and road causeways, and escapes the
   margin pocket a diagonal shoreline makes for tiny steps.
   No candidate = water all ahead: hold at the waterline and
   let the firing code shell the kaiju from the shore. */
function moveTank(u,target,dt,ac){
  const city=sessionCity();
  const dx=target.x-u.x,dy=target.y-u.y,d=Math.hypot(dx,dy)||1;
  let mx=0,my=0;
  const advancing=d>ac.preferredRange;
  if(advancing){mx=dx/d*ac.speed;my=dy/d*ac.speed;}
  else if(d<ac.retreatRange){mx=-dx/d*ac.retreatSpeed;my=-dy/d*ac.retreatSpeed;}
  else return;
  if(!tankGroundAt(city,u.x,u.y)){
    /* somehow in water (old-version snapshot): drive straight
       for the nearest dry ground and get out */
    let gx=null,gy=null,bd=1e12;
    for(let a=0;a<16;a++)for(const rr of[90,200,360,560,800]){
      const cx=u.x+Math.cos(a/16*Math.PI*2)*rr;
      const cy=u.y+Math.sin(a/16*Math.PI*2)*rr;
      if(tankGroundAt(city,cx,cy)&&rr<bd){bd=rr;gx=cx;gy=cy;}
    }
    if(gx!=null){
      const gd=Math.hypot(gx-u.x,gy-u.y)||1;
      u.x+=(gx-u.x)/gd*ac.speed*dt;
      u.y+=(gy-u.y)/gd*ac.speed*dt;
    }
    return;
  }
  const stepX=mx*dt,stepY=my*dt,stepLen=Math.hypot(stepX,stepY);
  for(const[tx,ty]of[[stepX,stepY],[stepX,0],[0,stepY]]){
    if((tx||ty)&&tankGroundAt(city,u.x+tx,u.y+ty)){
      u.x+=tx;u.y+=ty;return;
    }
  }
  /* shore slide: best dry candidate a tank-length away */
  const wantAng=Math.atan2(my,mx),R=52;
  let best=null,bestScore=1e12;
  for(let a=0;a<16;a++){
    const ang=a/16*Math.PI*2;
    const cx=u.x+Math.cos(ang)*R,cy=u.y+Math.sin(ang)*R;
    if(!tankGroundAt(city,cx,cy))continue;
    const nd=Math.hypot(target.x-cx,target.y-cy);
    /* allow a little sideways/backward travel to follow the
       shore around a bay, but never wander off */
    if(advancing&&nd>d+34)continue;
    if(!advancing&&nd<d-34)continue;
    let diff=Math.abs(ang-wantAng)%(Math.PI*2);
    if(diff>Math.PI)diff=Math.PI*2-diff;
    const score=(advancing?nd:-nd)+(1-Math.cos(diff))*36;
    if(score<bestScore){bestScore=score;best={x:cx,y:cy};}
  }
  if(best){
    const gd=Math.hypot(best.x-u.x,best.y-u.y)||1;
    u.x+=(best.x-u.x)/gd*stepLen;
    u.y+=(best.y-u.y)/gd*stepLen;
  }
  /* no candidate: hold at the shore and keep shooting */
}
function hostSim(dtReal){
  if(CS.hitStop>0){CS.hitStop-=dtReal;dtReal*=.35;}
  const dt=dtReal;
  CS.time+=dt;
  /* players */
  const players=[...CS.players.values()];
  for(const p of players)if(p.isCpu&&!p.dead)roamerAI(p,dt);
  for(const p of players){
    for(const k in p.cds)p.cds[k]=Math.max(0,p.cds[k]-dt);
    p.roarT=Math.max(0,p.roarT-dt);p.throwT=Math.max(0,(p.throwT||0)-dt);
    p.stompT=Math.max(0,p.stompT-dt);
    if(p.slamT>0){p.slamT-=dt;
      if(p.slamT<=0&&!p.dead)applyStompDamage(p,p.id);}
    p.hitT=Math.max(0,p.hitT-dt);
    p.stunT=Math.max(0,(p.stunT||0)-dt);
    p.slowT=Math.max(0,(p.slowT||0)-dt);if(p.slowT<=0)p.slowPct=0;
    p.buffT=Math.max(0,(p.buffT||0)-dt);
    p.hintCd=Math.max(0,(p.hintCd||0)-dt);
    p.enDelay=Math.max(0,(p.enDelay||0)-dt);
    /* level changes (DP gain/loss) resize HP pool live */
    const wantHp=maxHpFor(p.profile,p.dpLive);
    if(wantHp!==p.maxhp&&!p.dead){
      p.hp=clamp(p.hp+(wantHp-p.maxhp),1,wantHp);p.maxhp=wantHp;
    }
    if(p.dead){
      p.deadT+=dt;p.moving=false;p.beamOn=false;p.beams=[];
      if(p.deadT>3.2&&p.id!==KW.profile.id)hostRemovePlayer(p.id,'dead');
      continue;
    }
    if(p.liftT>0){
      p.liftT-=dt;
      const liftTotal=cfgN('species.'+(p.liftBySpecies||'ghidorah')+'.special.durationSec',1.38,.1,10);
      const u=clamp(1-p.liftT/liftTotal,0,1);
      p.liftH=u<.72?270*(1-Math.pow(1-u/.72,3)):270*(1-(u-.72)/.28);
      p.moving=false;cancelCharge(p,false);
      if(p.liftT<=0){
        p.liftH=0;p.stunT=Math.max(p.stunT,1);
        CS.events.push({k:'boom',x:p.x,y:p.y,h:50,big:true,slam:true,slamSpecies:p.profile.species});
        explodeAt(p.x,50,p.y,1.45);dust(p.x,p.y,30,true,14);
        spawnRing(p.x,4,p.y,280,'#38bfff',false);
        shakeNear(p.x,p.y,16);
        try{SFX.slam(p.profile.species,{x:p.x,y:p.y});
          SFX.boom(false,{x:p.x,y:p.y});}catch(e){}
        floater(p.x,320,p.y,'SMASH! 💥','#7fdcff',30);
        const liftSp=cfgN('species.'+(p.liftBySpecies||'ghidorah')+'.special.buildingDamage',75,0,100000);
        for(const b of buildingsNear(p.x,p.y,215))
          if(b.alive&&dist2(b.x,b.y,p.x,p.y)<205*205)
            damageBuilding(b,liftSp,p.liftBy);
        damagePlayer(p,cfgN('species.'+(p.liftBySpecies||'ghidorah')+'.special.damage',120,0,100000)*
          dmgMulForLevel(levelFromDP((CS.players.get(p.liftBy)||p).dpLive)),
          p.liftBy,p.x,p.y);
      }
      continue;
    }
    p.liftH=0;
    /* knockback decay (HIT / STOMP / ROAR) */
    if(p.kx||p.ky){
      p.x=clamp(p.x+p.kx*dt,60,WORLD.w-60);
      p.y=clamp(p.y+p.ky*dt,80,WORLD.h-50);
      const decay=Math.exp(-dt*4.2);p.kx*=decay;p.ky*=decay;
      if(Math.abs(p.kx)<2)p.kx=0;
      if(Math.abs(p.ky)<2)p.ky=0;
    }
    /* movement input: local stick+camera, or guest's streamed vector */
    let mv;
    if(p.id===KW.profile.id)mv=moveVector(localInput.x,localInput.y,CS.camYaw);
    else mv=p.input||{vx:0,vz:0,mag:0};
    if(p.spinT>0&&mv.mag<=.1) /* jet spin keeps flying forward */
      mv={vx:Math.sin(p.heading),vz:Math.cos(p.heading),mag:1};
    p.moving=mv.mag>.1&&p.stunT<=0;
    const cfg=speciesDef(p.profile.species);
    /* heading: roamer AI sets mv.face to keep facing its foe while
       strafing (v1.15.3); everyone else faces the way they move */
    if(p.stunT<=0){
      const faceH=mv.face!=null?mv.face
        :(p.moving?Math.atan2(mv.vx,mv.vz):null);
      if(faceH!=null)
        p.heading=angLerp(p.heading,faceH,dt*(p.spinT>0?4.2:8));
    }
    if(p.moving){
      const buffSpeed=(p.buffT||0)>0?
        cfgNum((cfg.config.special||{}).speedBuffMul,1,1,3):1;
      const sp=(p.spinT>0?cfgN('species.'+p.profile.species+'.special.speed',465,0,3000):cfg.speed)*
        buffSpeed*
        (p.charging?.38:(p.blastT>0?.5:1))*(p.slowT>0?1-(p.slowPct||0):1)*Math.min(1,mv.mag);
      p.x=clamp(p.x+mv.vx*sp*dt,60,WORLD.w-60);
      p.y=clamp(p.y+mv.vz*sp*dt,80,WORLD.h-50);
      p.walk+=dt*7.4*((p.buffT||0)>0?1.25:1);
      if(p.id===KW.profile.id)
        CS.camYaw=angLerp(CS.camYaw,p.heading,dt*(REDUCED?.5:1.05));
      p.stepT-=dt;
      /* v1.15.10: no brown dust in water — renderCity's wake
         foam (both roles, from synced positions) covers it */
      const wading=p.profile.species!=='mothra'&&
        inWaterAt(sessionCity(),p.x,p.y);
      if(p.stepT<=0){
        p.stepT=.42;
        /* footstep sound: updateCityAudio, distance-mixed, both roles */
        if(!wading)dust(p.x,p.y,3,false,8);
        if(p.id===KW.profile.id)addShake(p.spinT>0?.7:1.6);
      }
      if(!wading&&Math.random()<dt*8)dust(p.x+rnd(-30,30),p.y+rnd(-30,30),1,false,8);
      /* crush buildings by walking into them (Rampage numbers);
         Mothra hovers over rooftops instead */
      if(p.profile.species!=='mothra')for(const b of buildingsNear(p.x,p.y,180)){
        if(!b.alive)continue;
        b.crushCd=(b.crushCd||0)-dt;
        if(Math.abs(b.x-p.x)<b.w*.55+38*KAIJU_BASE_SCALE&&Math.abs(b.y-p.y)<b.d*.6+34*KAIJU_BASE_SCALE&&b.crushCd<=0){
          b.crushCd=WORLD_CONFIG.combat.building.crushCooldownSec;
          damageBuilding(b,WORLD_CONFIG.combat.building.crushDamage,p.id);
          if(p.id===KW.profile.id)addShake(3.5);
          try{SFX.crumble({x:b.x,y:b.y});}catch(e){}
          dust(b.x,b.y,4,false,14);
        }
      }
    }
    /* Gamera jet spin contact damage */
    if(p.spinT>0){
      p.spinT-=dt;p.jetHitCd-=dt;
      if(p.jetHitCd<=0){
        p.jetHitCd=.2;
        const dmgMul=dmgMulForLevel(levelFromDP(p.dpLive));
        for(const b of buildingsNear(p.x,p.y,160))
          if(b.alive&&dist2(b.x,b.y,p.x,p.y)<Math.pow(150*KAIJU_BASE_SCALE,2))damageBuilding(b,cfgN('species.'+p.profile.species+'.special.buildingDamage',44,0,100000)*dmgMul,p.id);
        for(const u of CS.army)
          if(u.hp>0&&dist2(u.x,u.y,p.x,p.y)<Math.pow(145*KAIJU_BASE_SCALE,2))damageArmy(u,cfgN('species.'+p.profile.species+'.special.armyDamage',74,0,100000)*dmgMul,p.id);
        for(const q of players){
          if(q.id===p.id||q.dead)continue;
          if(dist2(q.x,q.y,p.x,p.y)<Math.pow(150*KAIJU_BASE_SCALE,2)){
            damagePlayer(q,cfgN('species.'+p.profile.species+'.special.damage',66,0,100000)*dmgMul,p.id,p.x,p.y);
            const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||1;
            q.kx=(q.kx||0)+dx/d*340;q.ky=(q.ky||0)+dy/d*340;
          }
        }
      }
      if(p.spinT<=0){p.spinT=0;p.stunT=Math.max(p.stunT,cfgN('species.'+p.profile.species+'.special.dizzyStunSec',.95,0,10));p.roarT=.5;
        floater(p.x,320,p.y,'💫 dizzy…','#ffe082',24);}
    }
    /* charged beam: hold to charge, release to fire (Rampage) */
    const held=p.id===KW.profile.id?beamHeld:!!(p.input&&p.input.beam);
    if(held&&!p.charging&&p.stunT<=0)startCharge(p);
    else if(!held&&p.charging)releaseCharge(p,p.id);
    if(p.charging){
      p.chargeT+=dt;
      const pow=chargePowOf(p);p.charge=pow;
      const tier=chargeTier(pow);
      if(tier>(p.chargeTierShown||1)){
        p.chargeTierShown=tier;
        /* tier ding (own only): updateCityAudio, so guests hear it too */
        floater(p.x,345,p.y,'⚡ '+TIER_LABEL[tier],tier===4?'#ffd23f':cfg.color,tier===4?30:24);
        spawnRing(p.x,4,p.y,150+tier*45,cfg.beamColor,false);
      }
      /* charge loop sound: updateCityAudio, distance-mixed */
      if(Math.random()<dt*(26+pow*46)){
        const ang=rnd(0,Math.PI*2),rr=rnd(105,165)*KAIJU_BASE_SCALE;
        spawnP(p.x+Math.cos(ang)*rr,rnd(50,190)*KAIJU_BASE_SCALE,p.y+Math.sin(ang)*rr,
          -Math.cos(ang)*230,rnd(-16,42),-Math.sin(ang)*230,rnd(.32,.55),
          [cfg.beamColor,'#ffffff','#ffd54f'][irnd(0,2)],-40,false);
      }
    }else p.charge=p.blastT>0?p.blastPow*.6:0;
    if(p.blastT>0){
      p.blastT-=dt;p.beamOn=true;
      tickBeam(p,p.id,dt);
      /* beam loop sound: updateCityAudio, distance-mixed */
      if(p.blastT<=0){p.blastT=0;p.beamOn=false;p.beams=[];p.blastPow=0;}
    }else{p.beamOn=false;p.beams=[];}
    if(!p.charging&&p.blastT<=0&&p.enDelay<=0)
      p.energy=Math.min(energyMax(),p.energy+WORLD_CONFIG.combat.beam.energyRegenPerSec*dt);
  }
  /* kaiju bump into each other, not through each other */
  for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){
    const A=players[i],B=players[j];
    if(A.dead||B.dead)continue;
    const dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy);
    if(d>0&&d<118){
      const push=(118-d)/2,ux=dx/d,uy=dy/d;
      A.x=clamp(A.x-ux*push,60,WORLD.w-60);A.y=clamp(A.y-uy*push,80,WORLD.h-50);
      B.x=clamp(B.x+ux*push,60,WORLD.w-60);B.y=clamp(B.y+uy*push,80,WORLD.h-50);
    }
  }
  /* army spawning: steady pressure, jets on a timer (Rampage) */
  CS.armyT-=dt;
  const acfg=WORLD_CONFIG.combat.army;
  const want={tank:acfg.tank.spawnBase+CS.players.size*acfg.tank.spawnPerPlayer,
    heli:acfg.heli.spawnBase+Math.ceil(CS.players.size/2)*acfg.heli.spawnPerTwoPlayers};
  if(CS.armyT<=0){
    CS.armyT=acfg.spawnIntervalSec;
    for(const kind of['tank','heli']){
      const n=CS.army.filter(u=>u.kind===kind&&u.hp>0).length;
      if(n<want[kind]){if(kind==='tank')spawnTank();else spawnHeli();}
    }
  }
  CS.jetT=(CS.jetT==null?acfg.jetInitialDelaySec:CS.jetT)-dt;
  if(CS.jetT<=0){
    CS.jetT=rnd(acfg.jetIntervalMinSec,acfg.jetIntervalMaxSec);
    spawnJet();
    if(CS.players.size>=acfg.extraJetPlayerThreshold&&Math.random()<acfg.extraJetChance)spawnJet();
  }
  /* army behaviour: each hunts the nearest living kaiju */
  for(let i=CS.army.length-1;i>=0;i--){
    const u=CS.army[i];
    if(u.hp<=0){removeArmyModel(u);CS.army.splice(i,1);continue;}
    if(u.liftT>0){
      u.liftT-=dt;
      const liftTotal=cfgN('species.'+(u.liftBySpecies||'ghidorah')+'.special.durationSec',1.38,.1,10);
      const t=clamp(1-u.liftT/liftTotal,0,1);
      const peak=Math.min(440,(u.kind==='tank'?0:u.alt)+320);
      u.liftH=t<.72?peak*(1-Math.pow(1-t/.72,3)):peak*(1-(t-.72)/.28);
      if(u.liftT<=0){
        u.liftH=0;u.stunT=Math.max(u.stunT||0,1.6);
        CS.events.push({k:'boom',x:u.x,y:u.y,h:42,big:true,slam:true});
        explodeAt(u.x,42,u.y,1.3);dust(u.x,u.y,22,true,14);
        spawnRing(u.x,4,u.y,230,'#ffd54f',false);
        shakeNear(u.x,u.y,13);
        try{SFX.slam(null,{x:u.x,y:u.y});SFX.boom(false,{x:u.x,y:u.y});}catch(e){}
        floater(u.x,150,u.y,'SMASH! 💥','#ffd54f',24);
        for(const b of buildingsNear(u.x,u.y,205))
          if(b.alive&&dist2(b.x,b.y,u.x,u.y)<195*195)damageBuilding(b,cfgN('species.'+(u.liftBySpecies||'ghidorah')+'.special.buildingDamage',82,0,100000),u.liftBy);
        damageArmy(u,cfgN('species.'+(u.liftBySpecies||'ghidorah')+'.special.armyDamage',92,0,100000),u.liftBy);
      }
      continue;
    }
    u.liftH=0;
    u.stunT=Math.max(0,(u.stunT||0)-dt);
    let target=null,bd=1e12;
    for(const p of players){
      if(p.dead)continue;
      const d=dist2(u.x,u.y,p.x,p.y);
      if(d<bd){bd=d;target=p;}
    }
    if(!target)continue;
    const dx=target.x-u.x,dy=target.y-u.y,d=Math.hypot(dx,dy)||1;
    if(u.kind==='tank'){
      const ac=armyCfg('tank');
      u.dirX=dx/d;u.dirY=dy/d;
      /* v1.15.10 land/road only: see moveTank — shore stop,
         shore slide, bridge/causeway crossings, never water.
         Firing below is unchanged, so a shore-stopped tank
         keeps shelling the kaiju in the sea. */
      if(u.stunT<=0)moveTank(u,target,dt,ac);
      u.fireT-=dt;
      if(u.fireT<=0&&u.stunT<=0&&d<ac.range){
        u.fireT=rnd(ac.fireIntervalMinSec,ac.fireIntervalMaxSec);
        CS.projs.push({kind:'shell',friendly:false,owner:null,targetId:target.id,
          x:u.x+dx/d*44,y:u.y+dy/d*44,h:52,vx:dx/d*ac.projectileSpeed,vy:dy/d*ac.projectileSpeed,vh:64,
          dmg:ac.damage*armyStrength(),t:0,id:'pr'+(++CS.armySeq)});
        try{SFX.shoot({x:u.x,y:u.y});}catch(e){}
        CS.events.push({k:'armySfx',s:'shoot',x:u.x,y:u.y});
        burst(u.x+dx/d*44,52,u.y+dy/d*44,4,['#ffd54f','#ffffff'],130,.3,60);
      }
    }else if(u.kind==='heli'){
      const ac=armyCfg('heli');
      u.orbit+=dt*ac.orbitSpeed;
      u.dirX=dx/d;u.dirY=dy/d;
      if(u.stunT<=0){
        const tx=target.x+Math.cos(u.orbit)*ac.orbitRadiusX,ty=target.y+Math.sin(u.orbit)*ac.orbitRadiusY;
        u.x+=(tx-u.x)*Math.min(1,dt*1.4);
        u.y+=(ty-u.y)*Math.min(1,dt*1.4);
        u.alt=ac.altitude+Math.sin(CS.time*2.4+u.seed)*14;
      }else u.alt=Math.max(120,u.alt-40*dt);
      u.fireT-=dt;
      if(u.fireT<=0&&u.stunT<=0&&d<ac.range){
        u.fireT=rnd(ac.fireIntervalMinSec,ac.fireIntervalMaxSec);
        CS.projs.push({kind:'missile',friendly:false,owner:null,home:true,
          targetId:target.id,x:u.x,y:u.y,h:u.alt-16,
          vx:dx/d*ac.projectileSpeed,vy:dy/d*ac.projectileSpeed,vh:-30,
          dmg:ac.damage*armyStrength(),t:0,id:'pr'+(++CS.armySeq)});
        try{SFX.missile({x:u.x,y:u.y});}catch(e){}
        CS.events.push({k:'armySfx',s:'missile',x:u.x,y:u.y});
      }
    }else if(u.kind==='jet'){
      /* straight bombing pass, exactly as Rampage: no orbiting, no turning */
      u.x+=u.vx*dt;
      if(u.stunT>0){u.alt-=130*dt;
        if(u.alt<26){damageArmy(u,999,null);continue;}}
      u.dirX=u.vx>0?1:-1;u.dirY=0;
      const ac=armyCfg('jet');
      u.fireT-=dt;
      if(u.fireT<=0&&Math.abs(u.x-target.x)<ac.bombRange&&u.dropped<ac.bombsPerPass&&u.stunT<=0){
        u.fireT=ac.fireIntervalSec;u.dropped++;
        try{SFX.jetBomb({x:u.x,y:u.y});}catch(e){}
        CS.events.push({k:'armySfx',s:'jetBomb',x:u.x,y:u.y});
        CS.projs.push({kind:'bomb',friendly:false,owner:null,targetId:target.id,
          x:u.x,y:u.y,h:u.alt-18,vx:u.vx*.34,vy:0,vh:-10,dmg:ac.damage*armyStrength(),t:0,
          id:'pr'+(++CS.armySeq)});
        try{SFX.missile({x:u.x,y:u.y});}catch(e){}
        CS.events.push({k:'armySfx',s:'missile',x:u.x,y:u.y});
      }
      if(u.x<target.x-1300||u.x>target.x+1300){
        removeArmyModel(u);CS.army.splice(i,1);continue;
      }
    }
    u.heading=Math.atan2(u.dirX,u.dirY);
  }
  /* projectiles */
  for(let i=CS.projs.length-1;i>=0;i--){
    const pr=CS.projs[i];
    if(pr.delay>0){pr.delay-=dt;continue;}
    pr.t+=dt;
    if(pr.kind==='fireball'||pr.kind==='scalepuff'||pr.kind==='chunk'){
      pr.vh-=(pr.kind==='fireball'?295:340)*dt; /* chunk + scale cloud share gravity */
      pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;pr.h+=pr.vh*dt;
      if(pr.kind==='fireball')fireP(pr.x,pr.h,pr.y,3);
      else if(pr.kind==='scalepuff')
        spawnP(pr.x,pr.h,pr.y,rnd(-24,24),rnd(-8,20),rnd(-24,24),.7,
          ['#b8e62e','#e6f7a8','#8bc34a'][irnd(0,2)],-12,true);
      else if(Math.random()<.6)dust(pr.x,pr.y,1,false,pr.h*.06);
      let boom=pr.h<=18||pr.t>2.6;
      if(!boom)for(const b of buildingsNear(pr.x,pr.y,140))
        if(b.alive&&Math.abs(b.x-pr.x)<b.w*.55+20&&Math.abs(b.y-pr.y)<b.d*.6+20&&pr.h<b.h+16){boom=true;break;}
      if(!boom)for(const u of CS.army)
        if(u.hp>0&&dist2(u.x,u.y,pr.x,pr.y)<66*66&&Math.abs((u.alt||30)-pr.h)<120){boom=true;break;}
      if(!boom)for(const q of players)
        if(q.id!==pr.owner&&!q.dead&&dist2(q.x,q.y,pr.x,pr.y)<70*70&&pr.h<230+(q.liftH||0)){boom=true;break;}
      if(boom){
        const R=pr.splash;
        CS.events.push({k:'boom',x:pr.x,y:pr.y,h:Math.max(30,pr.h),big:pr.pow>.6});
        explodeAt(pr.x,Math.max(30,pr.h),pr.y,.95+pr.pow*.75);
        if(pr.kind==='fireball')fireP(pr.x,36,pr.y,34);
        else if(pr.kind==='scalepuff'){
          /* lingering poison scale patch: DoT + slow for kaiju inside */
          const sp=(speciesDef('mothra').config.special||{});
          CS.patches.push({x:pr.x,y:pr.y,r:R,t:0,
            dur:3.2+2.6*pr.pow,dps:26+52*pr.pow,owner:pr.owner,
            slowPct:((sp.slowPct||38)/100)});
          spawnRing(pr.x,26,pr.y,R,'#b8e62e',false);
          floater(pr.x,300,pr.y,'✨ SCALE CLOUD!','#b8e62e',26);
          for(let j=0;j<36;j++)
            spawnP(pr.x+rnd(-R,R)*.8,rnd(24,130),pr.y+rnd(-R,R)*.8,
              rnd(-30,30),rnd(6,34),rnd(-30,30),rnd(.8,1.5),
              ['#b8e62e','#e6f7a8','#8bc34a'][irnd(0,2)],-8,true);
        }
        dust(pr.x,pr.y,14,true,12);
        try{SFX.boom(pr.pow>.55,{x:pr.x,y:pr.y});}catch(e){}
        shakeNear(pr.x,pr.y,7+pr.pow*6);
        for(const b of buildingsNear(pr.x,pr.y,R+10))
          if(b.alive&&dist2(b.x,b.y,pr.x,pr.y)<R*R)
            damageBuilding(b,pr.dmg*(pr.kind==='chunk'?1.25:1)*
              (1-Math.hypot(b.x-pr.x,b.y-pr.y)/R*.45),pr.owner);
        for(const u of CS.army)
          if(u.hp>0&&dist2(u.x,u.y,pr.x,pr.y)<R*R&&Math.abs((u.alt||30)-pr.h)<190)
            damageArmy(u,pr.dmg*WORLD_CONFIG.combat.beam.armyDamageMultiplier,pr.owner);
        for(const q of players)
          if(q.id!==pr.owner&&!q.dead&&dist2(q.x,q.y,pr.x,pr.y)<(R+18)*(R+18)){
            damagePlayer(q,pr.dmg*WORLD_CONFIG.combat.beam.kaijuDamageMultiplier,pr.owner,pr.x,pr.y);
            if(pr.kind==='chunk'){
              const dx=q.x-pr.x,dy=q.y-pr.y,d=Math.hypot(dx,dy)||1;
              q.kx=(q.kx||0)+dx/d*360;q.ky=(q.ky||0)+dy/d*360;
            }
          }
        CS.projs.splice(i,1);
      }
    }else if(pr.kind==='missile'&&pr.friendly){
      let tx,ty,th;
      const tq=pr.targetId?CS.players.get(pr.targetId):null;
      const tu=pr.targetArmyId?CS.army.find(a=>a.id===pr.targetArmyId):null;
      const tb=pr.targetBId!=null?CS.buildings[pr.targetBId]:null;
      if(tq&&!tq.dead){tx=tq.x;ty=tq.y;th=110+(tq.liftH||0);}
      else if(tu&&tu.hp>0){tx=tu.x;ty=tu.y;th=(tu.alt||36)+14;}
      else if(tb&&tb.alive){tx=tb.x;ty=tb.y;th=tb.h*.55;}
      else{tx=pr.x+pr.vx;ty=pr.y+pr.vy;th=Math.max(30,pr.h+pr.vh);}
      const dx=tx-pr.x,dy=ty-pr.y,dh=th-pr.h,d=Math.hypot(dx,dy,dh)||1;
      if(pr.t>.3){
        const blend=1-Math.exp(-dt*3.4),sp=700;
        pr.vx+=(dx/d*sp-pr.vx)*blend;
        pr.vy+=(dy/d*sp-pr.vy)*blend;
        pr.vh+=(dh/d*sp-pr.vh)*blend;
      }
      pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;pr.h+=pr.vh*dt;
      spawnP(pr.x,pr.h,pr.y,rnd(-16,16),rnd(-10,22),rnd(-16,16),.6,'#e8e8e8',-16,true);
      fireP(pr.x,pr.h,pr.y,1);
      if(pr.t>.22&&d<68){
        CS.events.push({k:'boom',x:pr.x,y:pr.y,h:pr.h,big:false});
        explodeAt(pr.x,pr.h,pr.y,1.15);
        try{SFX.boom(false,{x:pr.x,y:pr.y});}catch(e){}
        shakeNear(pr.x,pr.y,5);
        for(const u of CS.army)
          if(u.hp>0&&dist2(u.x,u.y,pr.x,pr.y)<128*128&&Math.abs((u.alt||36)-pr.h)<150)
            damageArmy(u,pr.dmg,pr.owner);
        for(const b of buildingsNear(pr.x,pr.y,148))
          if(b.alive&&dist2(b.x,b.y,pr.x,pr.y)<138*138)damageBuilding(b,pr.buildingDmg==null?58:pr.buildingDmg,pr.owner);
        for(const q of players)
          if(q.id!==pr.owner&&!q.dead&&dist2(q.x,q.y,pr.x,pr.y)<142*142)
            damagePlayer(q,pr.kaijuDmg==null?30:pr.kaijuDmg,pr.owner,pr.x,pr.y);
        CS.projs.splice(i,1);
      }else if(pr.t>4.5)CS.projs.splice(i,1);
    }else if(pr.kind==='missile'&&pr.home){
      const tgt=pr.targetId?CS.players.get(pr.targetId):null;
      if(tgt&&!tgt.dead){
        const dx=tgt.x-pr.x,dy=tgt.y-pr.y,dh=(104*KAIJU_BASE_SCALE+(tgt.liftH||0)+hoverH(tgt))-pr.h;
        const d=Math.hypot(dx,dy,dh)||1;
        pr.vx+=dx/d*560*dt;pr.vy+=dy/d*560*dt;pr.vh+=dh/d*560*dt;
        const sp=Math.hypot(pr.vx,pr.vy,pr.vh),max=430;
        if(sp>max){pr.vx*=max/sp;pr.vy*=max/sp;pr.vh*=max/sp;}
      }
      pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;pr.h+=pr.vh*dt;
      if(Math.random()<.75)spawnP(pr.x,pr.h,pr.y,0,6,0,.45,'#ffc8b4',-10,true);
      let done=pr.h<=3||pr.t>5;
      for(const q of players){
        if(q.dead)continue;
        if(dist2(pr.x,pr.y,q.x,q.y)<Math.pow(56*KAIJU_BASE_SCALE,2)&&Math.abs(pr.h-(104*KAIJU_BASE_SCALE+(q.liftH||0)+hoverH(q)))<80*KAIJU_BASE_SCALE){
          damagePlayer(q,pr.dmg,null,pr.x-pr.vx*.1,pr.y-pr.vy*.1);
          burst(pr.x,pr.h,pr.y,18,['#ff7043','#ffd54f'],270,.7,200);
          CS.events.push({k:'boom',x:pr.x,y:pr.y,h:pr.h,big:false});
          try{SFX.boom(false,{x:pr.x,y:pr.y});}catch(e){}
          shakeNear(pr.x,pr.y,6);done=true;break;
        }
      }
      if(done)CS.projs.splice(i,1);
    }else{ /* shell / bomb */
      if(pr.kind==='bomb')pr.vh-=560*dt;
      else if(pr.kind==='shell')pr.vh-=120*dt;
      pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;pr.h+=pr.vh*dt;
      let done=pr.t>5;
      for(const q of players){
        if(q.dead)continue;
        if(dist2(pr.x,pr.y,q.x,q.y)<Math.pow(56*KAIJU_BASE_SCALE,2)&&Math.abs(pr.h-(104*KAIJU_BASE_SCALE+(q.liftH||0)+hoverH(q)))<88*KAIJU_BASE_SCALE){
          /* tank shells mostly pass under hovering Mothra */
          const tankMul=pr.kind==='shell'&&q.profile.species==='mothra'?
            (((speciesDef('mothra').config.special||{}).tankDamageMul)||.45):1;
          damagePlayer(q,pr.dmg*tankMul,null,pr.x-pr.vx*.1,pr.y-pr.vy*.1);
          burst(pr.x,pr.h,pr.y,18,['#ff7043','#ffd54f'],270,.7,200);
          CS.events.push({k:'boom',x:pr.x,y:pr.y,h:pr.h,big:false});
          try{SFX.boom(false,{x:pr.x,y:pr.y});}catch(e){}
          shakeNear(pr.x,pr.y,pr.kind==='bomb'?7:4);done=true;break;
        }
      }
      if(!done&&pr.h<=3){
        if(pr.kind==='bomb'){
          CS.events.push({k:'boom',x:pr.x,y:pr.y,h:30,big:false});
          explodeAt(pr.x,30,pr.y,.85);dust(pr.x,pr.y,12,true,12);
          try{SFX.boom(false,{x:pr.x,y:pr.y});}catch(e){}
          shakeNear(pr.x,pr.y,6);
          for(const q of players)
            if(!q.dead&&dist2(q.x,q.y,pr.x,pr.y)<110*110)
              damagePlayer(q,pr.dmg*.7,null,pr.x,pr.y);
        }
        done=true;
      }
      if(done)CS.projs.splice(i,1);
    }
  }
  /* Mothra scale patches: damage over time + slow, host-owned */
  for(let i=(CS.patches||[]).length-1;i>=0;i--){
    const pa=CS.patches[i];pa.t+=dt;
    if(pa.t>=pa.dur){CS.patches.splice(i,1);continue;}
    const owner=CS.players.get(pa.owner);
    const mul=owner?atkMulFor(owner):1;
    for(const b of buildingsNear(pa.x,pa.y,pa.r+10))
      if(b.alive&&dist2(b.x,b.y,pa.x,pa.y)<pa.r*pa.r)
        damageBuilding(b,pa.dps*.55*mul*dt,pa.owner);
    for(const u of CS.army)
      if(u.hp>0&&dist2(u.x,u.y,pa.x,pa.y)<pa.r*pa.r)
        damageArmy(u,pa.dps*mul*dt,pa.owner);
    for(const q of players){
      if(q.id===pa.owner||q.dead)continue;
      if(dist2(q.x,q.y,pa.x,pa.y)<(pa.r+30)*(pa.r+30)){
        damagePlayer(q,pa.dps*mul*dt,pa.owner,pa.x,pa.y);
        q.slowT=Math.max(q.slowT||0,.45);
        q.slowPct=Math.max(q.slowPct||0,pa.slowPct||.38);
      }
    }
    if(Math.random()<dt*22)
      spawnP(pa.x+rnd(-pa.r,pa.r)*.85,rnd(20,120),pa.y+rnd(-pa.r,pa.r)*.85,
        rnd(-18,18),rnd(10,36),rnd(-18,18),rnd(.7,1.3),
        ['#b8e62e','#e6f7a8','#8bc34a'][irnd(0,2)],-8,true);
  }
  /* collect beams for render + snapshot */
  CS.beams=[];
  for(const p of players)for(const bm of p.beams||[])CS.beams.push(bm);
  /* broadcast snapshot + standby */
  CS.snapT-=dt;
  if(CS.snapT<=0){
    CS.snapT=.1;
    const bHp={};for(const b of CS.buildings)if(b.alive&&b.hp<b.maxhp)bHp[b.id]=Math.round(b.hp);
    /* dead diff only: guests already applied earlier deaths  */
    const deadDiff=[];
    for(const b of CS.buildings)if(!b.alive&&!CS.deadBroadcast.has(b.id)){
      CS.deadBroadcast.add(b.id);deadDiff.push(b.id);}
    CityLink.broadcast(Object.assign({t:'snap',joinOrder:CS.joinOrder.slice(),
      destroyedInMs:destroyedInMs(),
      dpLedger:Object.assign({},CS.dpLedger||{}),
      players:players.map(p=>({id:p.id,profile:p.profile,
        x:Math.round(p.x),y:Math.round(p.y),h:+p.heading.toFixed(3),
        corner:p.entryCorner,
        hp:Math.round(p.hp),mhp:p.maxhp,en:Math.round(p.energy),
        mov:p.moving,walk:+p.walk.toFixed(2),dead:p.dead,deadT:+p.deadT.toFixed(2),
        charge:+(p.charge||0).toFixed(2),spin:+p.spinT.toFixed(2),roar:+p.roarT.toFixed(2),throw:+((p.throwT||0)).toFixed(2),
        hit:+p.hitT.toFixed(2),hitSide:p.hitSide,stomp:+p.stompT.toFixed(2),
        beam:p.beamOn?1:0,stun:+(p.stunT||0).toFixed(2),
        slow:+(p.slowT||0).toFixed(2),slowPct:p.slowPct||0,buff:+(p.buffT||0).toFixed(2),
        lift:Math.round(p.liftH||0),dp:p.dpLive})),
      army:CS.army.map(u=>({id:u.id,kind:u.kind,x:Math.round(u.x),y:Math.round(u.y),
        h:+u.heading.toFixed(3),hp:Math.round(u.hp),alt:Math.round(u.alt),
        dirX:+u.dirX.toFixed(3),dirY:+u.dirY.toFixed(3),vx:Math.round(u.vx||0),
        stun:+(u.stunT||0).toFixed(2),seed:u.seed||0,lift:Math.round(u.liftH||0)})),
      projs:CS.projs.filter(pr=>!(pr.delay>0)).map(pr=>({kind:pr.kind,friendly:!!pr.friendly,
        x:Math.round(pr.x),y:Math.round(pr.y),h:Math.round(pr.h)})),
      beams:CS.beams,dead:deadDiff,
      patches:(CS.patches||[]).map(pa=>({x:Math.round(pa.x),y:Math.round(pa.y),
        r:Math.round(pa.r),t:+pa.t.toFixed(2),dur:pa.dur})),
      bHp,events:CS.events},CityLink.hostMeta()));
    CS.events=[];
    refreshHudPlayers();
  }
  CS.standbyT-=dt;
  if(CS.standbyT<=0){
    CS.standbyT=3;
    /* standby state to EVERY guest : whoever ends up next in
       line — even if the successor also vanishes — can take over */
    if(CS.players.size>1)CityLink.broadcast(Object.assign(
      {t:'standby',state:standbyState(),joinOrder:CS.joinOrder.slice()},
      CityLink.hostMeta()));
  }
  CS.reportT-=dt;
  if(CS.reportT<=0){
    CS.reportT=6;
    reportCityState(CS.players.size,KW.profile.name,false);
    updateHudSub();
    /* sweep kaiju whose player vanished without a connection
       (crashed before/during a migration) so they do not haunt
       the city or hold a slot forever */
    CS.noConnSince=CS.noConnSince||{};
    for(const p of[...CS.players.values()]){
      if(p.isCpu||p.id===KW.profile.id||CityLink.conns.has(p.id)){
        delete CS.noConnSince[p.id];continue;
      }
      if(!CS.noConnSince[p.id])CS.noConnSince[p.id]=Date.now();
      else if(Date.now()-CS.noConnSince[p.id]>20000){
        delete CS.noConnSince[p.id];
        hostRemovePlayer(p.id,'gone');
      }
    }
  }
}

/* ---- v1.14.0 city audio updater (host + guest share this) ----
   Continuous / repeated sounds that used to be host-only with a
   hard on/off distance gate (or missing for guests entirely):
   footsteps, fly loops, charge start/loop, beam loop, own charge
   tier ding. Runs off the same player state both roles render
   from (host sim / guest snapshots), mixed by distance + pan.
   Your own kaiju is always full + centred. */
function updateCityAudio(dt){
  if(!CS||!CS.me)return;
  CS._audioT=(CS._audioT||0)+dt;
  if(CS._audioT<.05)return;
  const step=CS._audioT;CS._audioT=0;
  const flying=new Set();
  for(const p of CS.players.values()){
    const species=p.profile.species;
    const pos={x:p.x,y:p.y,own:p.id===KW.profile.id};
    /* footsteps on walk-cycle phase change (host walk increments
       locally, guest walk arrives in snapshots; ~0.42s per step).
       Flying species hover instead — their fly loop covers them. */
    const phase=Math.floor((p.walk||0)/Math.PI);
    if(p._stepPhase==null)p._stepPhase=phase;
    else if(phase!==p._stepPhase){
      p._stepPhase=phase;
      if(p.moving&&!p.dead&&p.spinT<=0&&species!=='mothra'&&species!=='ghidorah'
        &&spatialMix(pos,'small').gain>.02)
        try{SFX.walk(pos);}catch(e){}
    }
    if((species==='mothra'||species==='ghidorah')&&!p.dead){
      flying.add(p.id);
      setFlyLoop(p.id,.14*spatialMix(pos,'small').gain,spatialMix(pos,'small').pan);
    }
    const charging=!p.dead&&!p.beamOn&&
      (CS.role==='host'?!!p.charging:(p.charge||0)>.001);
    if(charging&&!p._wasCharging&&spatialMix(pos,'small').gain>.02)
      try{SFX.beamStart(species,pos);}catch(e){}
    p._wasCharging=charging;
    if(charging){
      p._chargeSndT=(p._chargeSndT||0)-step;
      if(p._chargeSndT<=0){
        p._chargeSndT=.13;
        if(spatialMix(pos,'small').gain>.02)
          try{SFX.chargeLoop(species,p.charge||0,pos);}catch(e){}
      }
      if(pos.own){ /* tier ding is your own HUD feedback */
        const tier=chargeTier(p.charge||0);
        if(tier>(p._tierShown||1)){p._tierShown=tier;
          try{SFX.chargeTier(tier);}catch(e){}}
      }
    }else p._tierShown=1;
    if(p.beamOn&&!p.dead){
      p._beamSndT=(p._beamSndT||0)-step;
      if(p._beamSndT<=0){
        p._beamSndT=.09;
        if(spatialMix(pos,'medium').gain>.02)
          try{SFX.beamLoop(species,pos);}catch(e){}
      }
    }
  }
  pruneFlyLoops(flying);
}
/* ---- city rendering (host + guest share this) ---- */
const projMeshes=[];const patchMeshes=[];
function renderCity(dt,t){
  if(!CS||!CS.me)return;
  resetViewport();
  const me=CS.me;
  if(CS.role==='host')hostSim(dt);
  else{
    CS.time+=dt;
    CS.beams=CS.beams.filter(b=>b.until>CS.time);
    /* guest: smooth toward snapshot positions; jets extrapolate straight
       so their pass stays smooth between snapshots */
    for(const p of CS.players.values()){
      p.x=lerp(p.x,p.tx,Math.min(1,dt*10));
      p.y=lerp(p.y,p.ty,Math.min(1,dt*10));
      p.hitT=Math.max(0,(p.hitT||0)-dt);
      p.stompT=Math.max(0,(p.stompT||0)-dt);
      p.roarT=Math.max(0,(p.roarT||0)-dt);p.throwT=Math.max(0,(p.throwT||0)-dt);
      p.buffT=Math.max(0,(p.buffT||0)-dt); /* aura fade between snapshots */
      if(p.dead)p.deadT+=dt;
    }
    for(const u of CS.army){
      if(u.kind==='jet'&&u.vx){
        u.x+=u.vx*dt;
        u.x=lerp(u.x,u.tx,Math.min(1,dt*3));
        u.y=lerp(u.y,u.ty,Math.min(1,dt*6));
      }else{
        u.x=lerp(u.x,u.tx,Math.min(1,dt*8));
        u.y=lerp(u.y,u.ty,Math.min(1,dt*8));
      }
    }
    /* During a host handover my kaiju keeps walking locally (and the
       camera still drags) instead of freezing; the new host's first
       snapshot gently pulls me to the authoritative position. */
    if((CS.migrating||CityLink.awaitingShadowSince)&&!me.dead){
      const mv=moveVector(localInput.x,localInput.y,CS.camYaw);
      me.moving=mv.mag>.1;
      if(me.moving){
        me.heading=angLerp(me.heading,Math.atan2(mv.vx,mv.vz),dt*8);
        const sp=speciesDef(me.profile.species).speed*Math.min(1,mv.mag)*
          ((me.buffT||0)>0?cfgNum((speciesDef(me.profile.species).config.special||{}).speedBuffMul,1,1,3):1);
        me.x=clamp(me.x+mv.vx*sp*dt,60,WORLD.w-60);
        me.y=clamp(me.y+mv.vz*sp*dt,80,WORLD.h-50);
        me.tx=me.x;me.ty=me.y;me.walk+=dt*7.4;
      }
    }
    /* camera yaw follows my heading, as on the host */
    if(me.moving&&!me.dead)CS.camYaw=angLerp(CS.camYaw,me.heading,dt*(REDUCED?.5:1.05));
    /* stream my input vector + beam-held to the host (~15x/sec, Rampage) */
    CS.inputT=(CS.inputT||0)-dt;
    const mv=moveVector(localInput.x,localInput.y,CS.camYaw);
    if(CS.inputT<=0||beamHeld!==CS.lastBeamSent){
      CS.inputT=1/15;CS.lastBeamSent=beamHeld;
      CityLink.sendInput({vx:+mv.vx.toFixed(3),vz:+mv.vz.toFixed(3),
        mag:+mv.mag.toFixed(3),beam:beamHeld});
    }
    /* local charge prediction for HUD + glow (host owns the damage) */
    if(beamHeld&&!me.dead&&me.energy>=BEAM_MIN_COST){
      if(!CS.guestCharging){CS.guestCharging=true;CS.guestChargeT=0;
        CS.guestChargeEn=me.energy;}
      CS.guestChargeT+=dt;
      me.charge=clamp(Math.min(CS.guestChargeT/CHARGE_TIME,CS.guestChargeEn/energyMax()),0,1);
      if(Math.random()<dt*30){
        const ang=rnd(0,Math.PI*2),rr=rnd(105,165)*KAIJU_BASE_SCALE;
        spawnP(me.x+Math.cos(ang)*rr,rnd(50,190)*KAIJU_BASE_SCALE,me.y+Math.sin(ang)*rr,
          -Math.cos(ang)*230,rnd(-16,42),-Math.sin(ang)*230,rnd(.32,.55),
          [speciesDef(me.profile.species).beamColor,'#ffffff','#ffd54f'][irnd(0,2)],-40,false);
      }
    }else{CS.guestCharging=false;if(!me.beamOn)me.charge=0;}
  }
  /* player models */
  /* v1.15.10 wading: nominal body height per species (model
     units) so depth is a true fraction of the body — the sink
     is depthFrac (max 25%, from shore distance) x body height
     x model scale. Computed locally from the synced x/y on
     host AND guest, so no wire change: both phones sink and
     wake every kaiju identically. Mothra never submerges —
     she flies above the water, wing ripples only. */
  const BODY_H={godzilla:202,ghidorah:200,mecha:215,gamera:185,
    mothra:190,kong:174}; /* v1.18.6: Godzilla 170 / Kong 149
    world units at Lv1 (BODY_H x model scale), restored sheets */
  const waterCity=sessionCity();
  for(const p of CS.players.values()){
    ensurePlayerModel(p);
    const g=p.model.group;
    const lvl=levelFromDP(p.dpLive);
    const modelScale=kaijuModelScale(p.profile.species,lvl);
    g.scale.setScalar(modelScale);
    const hover=hoverH(p)+(p.profile.species==='mothra'&&!p.dead?
      Math.sin(t*3.1)*9:0);
    const wi=waterInfoAt(waterCity,p.x,p.y);
    const airborne=(p.liftH||0)>4;
    const sinkTarget=(p.profile.species==='mothra'||airborne)?0
      :wi.depthFrac*(BODY_H[p.profile.species]||200)*modelScale;
    p._sink=(p._sink||0)+(sinkTarget-(p._sink||0))*Math.min(1,dt*3.2);
    if(Math.abs(sinkTarget-p._sink)<.04)p._sink=sinkTarget;
    /* visual speed from frame-to-frame movement (both roles) */
    let visSpeed=0;
    if(p._visX!=null&&dt>0){
      const jump=Math.hypot(p.x-p._visX,p.y-p._visY);
      visSpeed=jump>320?0:clamp(jump/dt,0,620);
    }
    p._visX=p.x;p._visY=p.y;
    p._visSpeed=lerp(p._visSpeed||0,visSpeed,Math.min(1,dt*7));
    if(wi.inWater&&!p.dead&&!airborne){
      const fxMul=REDUCED?.45:1;
      const speed=p._visSpeed;
      const strength=clamp(speed/240,0,1)*clamp(wi.depthFrac/.18,.25,1);
      if(!p._wasInWater&&speed>55&&p.profile.species!=='mothra'){
        splashFoam(p.x,p.y,Math.round(16*fxMul),.85,72);
        wakeRing(p.x,p.y,230,.9);
      }
      p._wakeT=(p._wakeT||0)-dt;
      if(p._wakeT<=0){
        if(p.profile.species==='mothra'){
          /* wing-wake ripple only, no foam, no sinking */
          p._wakeT=(speed>45?.5:1.15)/fxMul;
          wakeRing(p.x,p.y,150+speed*.3,speed>45?.5:.34);
        }else{
          p._wakeT=(speed>50?clamp(.42-speed/900,.2,.42):.95)/fxMul;
          wakeRing(p.x,p.y,150+speed*.45+wi.depthFrac*260,
            .55+.4*Math.max(strength,.2));
        }
      }
      if(p.profile.species!=='mothra'){
        p._foamT=(p._foamT||0)-dt;
        if(p._foamT<=0){
          if(speed>45){
            p._foamT=.16/fxMul;
            p._stepSide=-(p._stepSide||1);
            const fx2=Math.sin(p.heading),fy2=Math.cos(p.heading);
            /* alternating footstep splash + bow-wave foam */
            splashFoam(p.x+fx2*12+fy2*34*p._stepSide,
              p.y+fy2*12-fx2*34*p._stepSide,
              Math.max(2,Math.round((3+strength*7)*fxMul)),
              .35+strength*.65,34+strength*30);
            splashFoam(p.x+fx2*58,p.y+fy2*58,
              Math.max(1,Math.round((2+strength*4)*fxMul)),
              .3+strength*.6,30);
          }else{
            p._foamT=.8/fxMul; /* gentle foam collar while standing */
            splashFoam(p.x,p.y,Math.max(1,Math.round(3*fxMul)),.22,80);
          }
        }
      }
    }
    p._wasInWater=wi.inWater&&!airborne;
    const groupY=(p.liftH||0)+hover-p._sink;
    g.position.set(p.x-WORLD.w/2,groupY,p.y-WORLD.h/2);
    if(p.ring)p.ring.position.y=(6-groupY)/modelScale; /* ring stays on street/water surface */
    g.rotation.y=p.heading+((p.liftT>0||(p.liftH||0)>4)?t*6.5:0);
    if(p.dead){
      const c=clamp(p.deadT/1.6,0,1);
      g.rotation.x=-c*1.25;g.rotation.z=c*.5;
      animateKaiju(p.model,t,false,p.walk,{collapse:c,down:c>=1});
    }else{
      g.rotation.x=(p.liftH||0)>4?Math.sin(t*9)*.22:0;g.rotation.z=0;
      if(p.profile.species==='kong'&&(p.buffT||0)>0&&Math.random()<dt*22){
        const ang=rnd(0,Math.PI*2),rr=rnd(62,96)*KAIJU_BASE_SCALE;
        spawnP(p.x+Math.cos(ang)*rr,rnd(16,150)*KAIJU_BASE_SCALE,p.y+Math.sin(ang)*rr,
          rnd(-24,24),rnd(120,230),rnd(-24,24),rnd(.4,.75),
          Math.random()<.6?'#ff2222':'#ff7043',60,true);
      }
      animateKaiju(p.model,t,p.moving,p.walk,{
        charge:p.charge||0,roarT:p.roarT||0,throwT:p.throwT||0,stompT:p.stompT||0,
        buffT:p.profile.species==='kong'?(p.buffT||0):0,
        hitT:p.hitT||0,hitDur:WORLD_CONFIG.combat.hit.durationSec,hitSide:p.hitSide||1,
        beamOn:!!p.beamOn||(p.charge||0)>0,
        tuck:p.spinT>0?clamp(p.spinT/.35,0,1)*clamp(((cfgN('species.'+p.profile.species+'.special.durationSec',3,.1,30))-p.spinT)/.35,0,1):0,
        spinAngle:t*11,dizzy:(p.stunT||0)>.4});
    }
    /* fail-safe: a 3D model broke mid-city — rebuild this kaiju
       with its classic model (that species is already disabled
       for the session) instead of freezing entry/play. */
    if(p.model&&p.model.protoBroken){
      /* v1.18.1: rebuild classic once; if that model also
         breaks, use an empty model so the loop can never
         spin rebuilding (or freeze) on this kaiju. */
      p._modelFallbacks=(p._modelFallbacks||0)+1;
      const wasEmpty=!!p.model.emptyModel;
      removePlayerModel(p);
      if(p._modelFallbacks>1||wasEmpty){
        const group=new THREE.Group(),body=new THREE.Group();
        group.add(body);
        p.model={group,body,kind:p.profile.species,heads:[],
          wings:[],emptyModel:true};
        try{if(worldGroup)worldGroup.add(group);}catch(_){}
      }else ensurePlayerModel(p);
      if(p._modelFallbacks===1)
        showToast('🦖 3D '+speciesDef(p.profile.species).name+
          ' hit a snag — classic model used',3200);
      continue;
    }
    if(p.hpBar){
      const fg=p.hpBar.userData.fg;
      fg.scale.x=p.hpBar.userData.fillW*clamp(p.hp/p.maxhp,0,1);
      fg.material.color.set(p.hp/p.maxhp<.3?0xff5252:0x69f0ae);
      billboardHpBar(p.hpBar);
    }
    if(p.ring)p.ring.rotation.z=t*1.4;
  }
  /* army models (Rampage sync: heading from dir, heli bob, jet flame) */
  for(const u of CS.army){
    if(!u.model)continue;
    const g=u.model.group;
    const bob=u.kind==='heli'?Math.sin(t*3.4+(u.seed||0))*6:0;
    g.position.set(u.x-WORLD.w/2,(u.alt||0)+bob+(u.liftH||0),u.y-WORLD.h/2);
    g.rotation.y=Math.atan2(u.dirX,u.dirY)+((u.liftH||0)>4?t*7:0);
    g.rotation.z=(u.liftH||0)>4?Math.sin(t*11+(u.seed||0))*.35
      :((u.stunT||0)>0?Math.sin(t*9+(u.seed||0))*.16:0);
    if(u.model.rotor)u.model.rotor.rotation.y=t*34+(u.seed||0);
    if(u.model.tailRotor)u.model.tailRotor.rotation.x=t*40;
    if(u.model.flame){const s=.85+Math.sin(t*30+(u.seed||0))*.3;
      u.model.flame.scale.set(s,1.15,s);}
    if(u.model.aura)u.model.aura.visible=(u.liftT>0||(u.liftH||0)>4);
    if(u.model.hpFg){
      const bar=u.model.hpFg.userData.barGroup;
      u.model.hpFg.scale.x=bar.userData.fillW*clamp(u.hp/u.maxhp,0,1);
      u.model.hpFg.material.color.set(u.hp/u.maxhp>.4?0x69f0ae:0xff5252);
      billboardHpBar(bar);
    }
    if(u.model.stunSp){
      u.model.stunSp.visible=(u.stunT||0)>0;
      if(u.model.stunSp.visible)
        u.model.stunSp.position.y=u.model.hpY+26+Math.sin(t*7)*4;
    }
  }
  /* projectiles: real Rampage meshes, oriented along velocity */
  while(projMeshes.length<CS.projs.length){
    const holder={kind:'missile',friendly:true};
    buildProjectileMesh(holder);
    scene.remove(holder.mesh);
    projMeshes.push(holder);
  }
  projMeshes.forEach((holder,i)=>{
    const pr=CS.projs[i];
    if(!pr||pr.delay>0){if(holder.mesh)holder.mesh.visible=false;return;}
    const wantKind=pr.kind==='missile'?(pr.friendly?'missileF':'missileE'):pr.kind;
    if(holder._kind!==wantKind){
      if(holder.mesh)scene.remove(holder.mesh);
      holder.kind=pr.kind;holder.friendly=!!pr.friendly;holder.size=1+(pr.pow||0);
      buildProjectileMesh(holder);
      holder._kind=wantKind;
    }
    holder.mesh.visible=true;
    holder.mesh.position.set(pr.x-WORLD.w/2,pr.h,pr.y-WORLD.h/2);
    if(pr.vx!=null&&(pr.vx||pr.vy))
      holder.mesh.rotation.y=Math.atan2(pr.vx,pr.vy);
    if(pr.kind==='fireball')fireP(pr.x,pr.h,pr.y,2);
    else if(pr.kind==='scalepuff'&&Math.random()<.8)
      spawnP(pr.x,pr.h,pr.y,rnd(-20,20),rnd(-6,18),rnd(-20,20),.6,'#b8e62e',-10,true);
  });
  /* Mothra scale patches: translucent purple discs (host + guest) */
  while(patchMeshes.length<(CS.patches||[]).length){
    const disc=new THREE.Mesh(new THREE.CircleGeometry(1,36),
      new THREE.MeshBasicMaterial({color:0xba68c8,transparent:true,opacity:.34,
        depthWrite:false,side:THREE.DoubleSide}));
    disc.rotation.x=-Math.PI/2;disc.position.y=7;disc.renderOrder=6; /* v1.16.4: above wave (2) + exit band (4) */
    scene.add(disc);patchMeshes.push(disc);
  }
  patchMeshes.forEach((disc,i)=>{
    const pa=(CS.patches||[])[i];
    if(!pa){disc.visible=false;return;}
    disc.visible=true;
    const fade=clamp(1-(pa.t||0)/(pa.dur||4),0,1);
    disc.material.opacity=.1+.3*fade;
    const rr=pa.r*(0.94+Math.sin(t*3.4+i)*.05);
    disc.scale.set(rr,rr,1);
    disc.position.x=pa.x-WORLD.w/2;disc.position.z=pa.y-WORLD.h/2;
  });
  /* buildings: distance culling (2x city) + shake + landmark labels.
     Far building groups are hidden so the renderer skips them whole;
     landmarks always stay visible. Radius sits inside the fog. */
  const CULL2=2500*2500;
  for(const b of CS.buildings){
    if(b.group&&!b.landmark){
      const dx=b.x-me.x,dy=b.y-me.y;
      b.group.visible=dx*dx+dy*dy<CULL2;
    }
    if(b.shakeT>0&&b.group){
      b.shakeT-=dt;
      const wob=Math.sin(t*46+(b.seed||0))*.014*clamp(b.shakeT/.3,0,1);
      b.group.rotation.z=(b.tilt||0)+wob;
      b.group.rotation.x=wob*.7;
      if(b.shakeT<=0){b.group.rotation.z=b.tilt||0;b.group.rotation.x=0;}
      if(!b.group.matrixAutoUpdate)b.group.updateMatrix(); /* frozen static matrix */
    }
    if(b.landmark&&b.label){
      const near=b.alive&&Math.hypot(b.x-me.x,b.y-me.y)<1150; /* landmark labels read from further */
      b.label.visible=near;
      if(b.hpBar){
        b.hpBar.visible=near&&b.hp<b.maxhp;
        if(b.hpBar.visible){
          b.hpBarFg.scale.x=b.hpBar.userData.fillW*clamp(b.hp/b.maxhp,0,1);
          billboardHpBar(b.hpBar);
        }
      }
    }
  }
  /* camera follow, exactly as Rampage, scaled by the v1.15.9
     pinch/wheel zoom and tilted by the swipe pitch. Zoom and
     pitch ease toward their targets so pinch, wheel and swipe
     all glide instead of jumping; the camPos lerp below adds
     the final smoothing. */
  const portrait=camera.aspect<.85;
  const camEase=Math.min(1,dt*(REDUCED?20:12));
  cityCamZoom+=(cityCamZoomTarget-cityCamZoom)*camEase;
  if(Math.abs(cityCamZoomTarget-cityCamZoom)<.0005)
    cityCamZoom=cityCamZoomTarget;
  cityCamPitch+=(cityCamPitchTarget-cityCamPitch)*camEase;
  if(Math.abs(cityCamPitchTarget-cityCamPitch)<.0005)
    cityCamPitch=cityCamPitchTarget;
  const camLen=Math.hypot(portrait?820:640,portrait?600:452)*.9/cityCamZoom; /* v1.18.3 closer for smaller kaiju */
  const dist=camLen*Math.cos(cityCamPitch);
  const height=camLen*Math.sin(cityCamPitch);
  /* fog rides with the camera distance, so zooming out does not
     fog the kaiju itself and zooming in keeps the same depth */
  if(scene.fog){scene.fog.near=camLen+1080;scene.fog.far=camLen+4580;}
  const fx=Math.sin(CS.camYaw),fz=Math.cos(CS.camYaw);
  if(!CS.camPos)CS.camPos=new THREE.Vector3(
    me.x-WORLD.w/2-fx*dist,height,me.y-WORLD.h/2-fz*dist);
  _v1.set(me.x-WORLD.w/2-fx*dist,height+(me.liftH||0)*.45,me.y-WORLD.h/2-fz*dist);
  CS.camPos.lerp(_v1,Math.min(1,dt*5.2));
  camera.position.copy(CS.camPos);
  CS.shake=Math.max(0,(CS.shake||0)-dt*48);
  if(CS.shake>0){
    camera.position.x+=rnd(-CS.shake,CS.shake)*.55;
    camera.position.y+=rnd(-CS.shake,CS.shake)*.4;
    camera.position.z+=rnd(-CS.shake,CS.shake)*.55;
  }
  const lookAhead=96*KAIJU_BASE_SCALE/Math.sqrt(cityCamZoom);
  camera.lookAt(me.x-WORLD.w/2+fx*lookAhead,86*KAIJU_BASE_SCALE+(me.liftH||0)*.6,
    me.y-WORLD.h/2+fz*lookAhead);
  sun.position.set(me.x-WORLD.w/2+820,1250,me.y-WORLD.h/2+430);
  sun.target.position.set(me.x-WORLD.w/2,0,me.y-WORLD.h/2);
  for(const fn of sceneAnims)fn(t,dt);
  updateParticles(dt);updateFloaters(dt);updateRings(dt);
  renderBeams(CS.beams,t);
  updateCityHud(t);
  try{updateCityAudio(dt);}catch(e){}
  renderer.render(scene,camera);
  /* FPS EMA kept for tap-only diagnostics (no HUD clutter) */
  if(dt>0)perfFps=perfFps?perfFps*.92+(1/dt)*.08:1/dt;
}
let perfFps=0;
function updateCityHud(t){
  const me=CS.me;if(!me)return;
  const frac=clamp(me.hp/me.maxhp,0,1);
  $('hpfill').style.width=(frac*100)+'%';
  $('hpfill').style.background=frac<.28
    ?'linear-gradient(90deg,#ff5252,#d50000)'
    :'linear-gradient(90deg,#69f0ae,#00c853)';
  $('hptext').textContent=Math.max(0,Math.ceil(me.hp)).toLocaleString()+
    ' / '+me.maxhp.toLocaleString();
  /* beam energy: blue = ready, striped gold = reserved by charge */
  const charging=CS.role==='host'?me.charging:!!CS.guestCharging;
  const pow=charging?(me.charge||0):0,reserved=pow*energyMax();
  const energyPct=clamp(me.energy/energyMax()*100,0,100);
  const reservedPct=clamp(reserved/energyMax()*100,0,100);
  const enfill=$('enfill');
  enfill.style.width=Math.max(0,energyPct-reservedPct)+'%';
  enfill.classList.toggle('full',me.energy>=energyMax()-.5&&!charging);
  const cf=$('chargefill');
  cf.style.left=Math.max(0,energyPct-reservedPct)+'%';
  cf.style.width=reservedPct+'%';
  $('chargeLabel').textContent=charging
    ?('⚡ '+TIER_LABEL[chargeTier(pow)])
    :(me.energy<BEAM_MIN_COST?'charging…':me.energy>=energyMax()-.5?'FULL!':'');
  const bb=$('btnBeam');
  bb.classList.toggle('charging',charging);
  bb.classList.toggle('empty',!charging&&me.energy<BEAM_MIN_COST);
  /* cooldown sweeps (host authoritative, guest predicted) */
  const now=performance.now()/1000;
  const cdOf=(key,total)=>{
    if(CS.role==='host')return clamp((me.cds[key]||0)/total*100,0,100);
    return clamp(((CS.localCds[key]||0)-now)/total*100,0,100);
  };
  document.querySelector('#btnStomp .cd').style.height=cdOf('stomp',cooldownFor(KW.profile.species,'stomp'))+'%';
  document.querySelector('#btnHit .cd').style.height=cdOf('hit',cooldownFor(KW.profile.species,'hit'))+'%';
  document.querySelector('#btnRoar .cd').style.height=
    cdOf('special',speciesDef(KW.profile.species).specialCd)+'%';
  document.querySelector('#btnBeam .cd').style.height=
    (100-Math.max(0,energyPct-reservedPct))+'%';
  if(CS.hintUntil&&performance.now()>CS.hintUntil){
    $('chargeHint').classList.add('gone');CS.hintUntil=0;
  }
  /* edge-leave state only (v1.15.7: the edge-distance banner is
     gone — it blocked other kaiju HP bars and the view. The
     glowing green edge + Leave button state still show the way;
     tapping Leave away from the edge explains in a toast.) */
  CS.hudTick=(CS.hudTick||0)+1;
  if(CS.hudTick%5===0){
    const atEdge=atCityEdge(me.x,me.y);
    const lb=$('btn-leave');
    lb.classList.toggle('locked',!atEdge);
    lb.classList.toggle('ready',atEdge);
    lb.title=atEdge?'Leave city':'Go to the city edge to leave';
    lb.innerHTML=(atEdge?'🌍':'🔒')+'<span>Leave</span>';
    if(atEdge){
      if(!CS.edgeToastShown){CS.edgeToastShown=true;
        showToast('🌍 You reached the city edge — tap Leave to go!',3200);}
    }else CS.edgeToastShown=false;
  }
}

/* ================= INPUT (Kaiju Rampage input.js, adapted) ================= */
const localInput={x:0,y:0};
const keys={};
let beamHeld=false;
function bindHold(id,down,up){
  const el=$(id);if(!el)return;
  const start=e=>{e.preventDefault();initAudio();
    try{el.setPointerCapture(e.pointerId);}catch(err){}
    down();};
  const end=e=>{e.preventDefault();if(up)up();};
  el.addEventListener('pointerdown',start);
  el.addEventListener('pointerup',end);
  el.addEventListener('pointerleave',end);
  el.addEventListener('pointercancel',end);
  el.addEventListener('contextmenu',e=>e.preventDefault());
}
function doAction(action){
  if(KW.resumeGate)return;
  if(!CS||!CS.me||CS.me.dead||KW.screen!=='city')return;
  initAudio();
  /* guest-side prediction: animate + sound now, host confirms damage */
  if(CS.role!=='host'){
    const now=performance.now()/1000,me=CS.me;
    if(action.k==='hit'&&(CS.localCds.hit||0)<=now){
      CS.localCds.hit=now+cooldownFor(me.profile.species,'hit');
      me.hitT=WORLD_CONFIG.combat.hit.durationSec;me.hitSide=-(me.hitSide||1);
      slashFx(me.x,me.y,me.heading,me.profile.species,false);
      try{SFX.melee(me.profile.species,false);}catch(e){}
    }else if(action.k==='stomp'&&(CS.localCds.stomp||0)<=now){
      CS.localCds.stomp=now+cooldownFor(me.profile.species,'stomp');
      me.stompT=me.profile.species==='gamera'?.45:me.profile.species==='mothra'?.72:.32;
      if(me.profile.species==='mothra'){ /* impact FX when she lands */
        const sx=me.x,sy=me.y;
        setTimeout(()=>{if(CS)stompImpact({x:sx,y:sy,kind:'mothra'},1);},300);
      }else stompImpact({x:me.x,y:me.y,kind:me.profile.species},
        me.profile.species==='gamera'?1.28:1);
    }else if(action.k==='special'){
      CS.localCds.special=now+speciesDef(KW.profile.species).specialCd;
      me.roarT=.85;
    }
  }
  if(CS.role==='host')hostAction(KW.profile.id,action);
  else CityLink.sendAction(action);
}
/* explanation popup: ? button top-right of title + selection.
   Opening it must never trigger the title tap-to-continue. */
function openHelp(){
  const m=$('help-modal');if(!m)return;
  m.hidden=false;
  const body=m.querySelector('.help-body');if(body)body.scrollTop=0;
  try{SFX.tick();}catch(e){}
  const close=$('btn-help-close');if(close)close.focus();
}
function closeHelp(){
  const m=$('help-modal');if(m)m.hidden=true;
}
/* ================= v1.16.0 DIAGNOSTICS =================
   Tap the globe status pill: version, origin, every API status,
   presence lease, peer mode, last error, retry. No secrets and
   no full session id are ever shown. */
function diagRow(k,v,cls){
  const row=document.createElement('div');row.className='diag-row';
  const kk=document.createElement('span');kk.className='diag-k';
  kk.textContent=k;
  const vv=document.createElement('span');
  vv.className='diag-v'+(cls?' '+cls:'');vv.textContent=v;
  row.append(kk,vv);return row;
}
function apiDiagText(api,base,configured){
  const st=WorldAPI.apiState[api]||{};
  if(!configured)return['not configured','bad'];
  const host=base.replace(/^https:\/\//,'');
  if(!st.checked)return[host+' · not checked yet','warn'];
  if(st.online)return[host+' · ✅ online'+
    (st.version?' v'+st.version:'')+
    (st.error?' · last answer: '+st.error:''),'ok'];
  return[host+' · 😖 '+(st.error||'unreachable'),'bad'];
}
async function renderDiagnostics(checkHealth){
  const body=$('diagnostics-body');if(!body)return;
  if(checkHealth){
    await Promise.all([
      WorldAPI.health('main'),WorldAPI.health('names'),
      WorldAPI.health('roamers'),WorldAPI.health('presence')]);
  }
  body.innerHTML='';
  body.appendChild(diagRow('Game version','v'+KW_VERSION));
  body.appendChild(diagRow('3D models',
    (typeof kaiju3dDiagnostics==='function'?kaiju3dDiagnostics():'—')+
    (perfFps?' · '+Math.round(perfFps)+' FPS':'')));
  body.appendChild(diagRow('Origin',
    (typeof location!=='undefined'&&location.origin)||'unknown'));
  const apis=[
    ['World API','main',WorldAPI.base,WorldAPI.configured],
    ['Names API','names',WorldAPI.namesBase,WorldAPI.namesConfigured],
    ['Roamers API','roamers',WorldAPI.roamersBase,WorldAPI.roamersConfigured],
    ['Presence API','presence',WorldAPI.presenceBase,WorldAPI.presenceConfigured]];
  for(const[label,api,base,configured]of apis){
    const[text,cls]=apiDiagText(api,base,configured);
    body.appendChild(diagRow(label,text,cls));
  }
  const lease=isSandbox()?'🏝️ ALONE sandbox — no lease, progress NOT saved'
    :leaseConfirmed()
      ?'🔐 confirmed · heartbeat 10s · inactive 30s · offline 90s'+
       ' · session …'+String(PresenceLease.sessionId||'').slice(-4)+
       ' · location '+PresenceLease.location
      :'😖 NOT confirmed — permanent saving paused'+
       (PresenceLease.lastError?' ('+PresenceLease.lastError+')':'');
  body.appendChild(diagRow('Presence lease',lease,
    leaseConfirmed()?'ok':isSandbox()?'warn':'bad'));
  const peerMode=isSandbox()?'ALONE sandbox (solo city, local roamers)'
    :CS?(CS.role==='host'?'city host 👑':'city guest')+
        (CS.shadowId===KW.profile.id?' · shadow host 🌙':'')+
        ' · ICE '+(CityLink.iceMode||NET_ICE_MODE)
    :'globe · D1 roster · ICE '+(NET_ICE_MODE||'direct');
  body.appendChild(diagRow('Peer mode',peerMode));
  const lastErr=KW.joinFailure
    ?'join '+cityDef(KW.joinFailure.key).name+': '+
      KW.joinFailure.reason+
      (KW.joinFailure.detail?' — '+KW.joinFailure.detail:'')
    :PresenceLease.lastError||WorldAPI.lastPresenceError||
      WorldAPI.lastError||'none';
  body.appendChild(diagRow('Last error',lastErr,
    lastErr==='none'?'ok':'warn'));
  if(window.KW_LAST_MODEL_ERROR)
    body.appendChild(diagRow('Model/entry snag',
      window.KW_LAST_MODEL_ERROR,'warn'));
  body.appendChild(diagRow('Kaiju',
    KW.profile?KW.profile.name+' · '+
      (isSandbox()?'sandbox clone':KW.profile.server?'permanent':'phone only')
      :'none selected'));
}
async function openDiagnostics(){
  const modal=$('diagnostics-modal');if(!modal)return;
  modal.hidden=false;
  await renderDiagnostics(true);
}
function closeDiagnostics(){
  const modal=$('diagnostics-modal');if(modal)modal.hidden=true;
}
async function retryConnection(){
  initAudio();
  if(KW.joinFailure&&!CS){
    const key=KW.joinFailure.key;KW.joinFailure=null;
    closeDiagnostics();updateNetStatus();
    enterCity(key);
    return;
  }
  if(KW.profile&&KW.profile.server&&!KW.profile.sandbox&&
      !leaseConfirmed()){
    if(PresenceLease.sessionId)await PresenceLease.heartbeatNow();
    if(!leaseConfirmed()){
      const res=await PresenceLease.login(KW.profile,
        {location:KW.profile.location||'world'});
      if(res.ok){
        KW.leaseLostAt=0;snapshotLeaseState();
        PresenceLease.handlers=leaseHandlers();
        PresenceLease.start(KW.profile,PresenceLease.handlers);
        if(res.roster)applyPresenceRoster(res.roster);
      }else if(res.conflict){
        closeDiagnostics();
        showSessionModal('conflict',KW.profile,res.existing);
        return;
      }
    }
  }
  await Promise.all([WorldAPI.health('main'),WorldAPI.health('names'),
    WorldAPI.health('roamers'),WorldAPI.health('presence')]);
  await syncWorld();
  updateNetStatus();
  await renderDiagnostics(false);
  try{SFX.tick();}catch(e){}
}

function bindInput(){
  for(const id of['btn-help-title','btn-help-select']){
    const b=$(id);if(!b)continue;
    b.addEventListener('pointerdown',e=>{e.stopPropagation();});
    b.addEventListener('click',e=>{
      e.stopPropagation();e.preventDefault();initAudio();openHelp();
    });
  }
  const helpModal=$('help-modal');
  if(helpModal){
    helpModal.addEventListener('pointerdown',e=>e.stopPropagation());
    helpModal.addEventListener('click',e=>{
      if(e.target===helpModal)closeHelp(); /* backdrop tap closes */
    });
    for(const id of['btn-help-close','btn-help-done']){
      const b=$(id);if(b)b.addEventListener('click',e=>{
        e.stopPropagation();closeHelp();try{SFX.tick();}catch(err){}
      });
    }
  }
  /* title poster: tap anywhere to continue (unlocks audio) */
  $('screen-title').addEventListener('pointerdown',e=>{
    if(e.target.closest('.help-btn'))return;
    e.preventDefault();continueFromTitle();
  });
  /* city joystick: Rampage stick/nub, 0.16 dead zone, nub travels 36px */
  const stick=$('stick'),nub=$('nub');
  const joy={active:false,id:null};
  const setNub=(dx,dy)=>{
    nub.style.transform='translate(calc(-50% + '+(dx*36)+'px),calc(-50% + '+(dy*36)+'px))';
  };
  const stickMove=e=>{
    const r=stick.getBoundingClientRect();
    let dx=(e.clientX-(r.left+r.width/2))/(r.width/2);
    let dy=(e.clientY-(r.top+r.height/2))/(r.height/2);
    const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m;}
    if(m<.16){dx=0;dy=0;}
    localInput.x=dx;localInput.y=dy;setNub(dx,dy);
  };
  stick.addEventListener('pointerdown',e=>{
    joy.active=true;joy.id=e.pointerId;
    try{stick.setPointerCapture(e.pointerId);}catch(err){}
    stickMove(e);initAudio();e.preventDefault();
  });
  stick.addEventListener('pointermove',e=>{
    if(joy.active&&e.pointerId===joy.id)stickMove(e);
  });
  const stickEnd=e=>{
    if(e.pointerId===joy.id){joy.active=false;localInput.x=localInput.y=0;setNub(0,0);}
  };
  stick.addEventListener('pointerup',stickEnd);
  stick.addEventListener('pointercancel',stickEnd);
  stick.addEventListener('contextmenu',e=>e.preventDefault());
  /* City camera gestures (v1.15.9), on the canvas only — the
     empty city view. The joystick and every button sit above the
     canvas and capture their own pointers, so a finger on a
     control never joins the pinch and never tilts the camera;
     you can even pinch-zoom with two spare fingers while the
     joystick thumb keeps moving. One finger: drag sideways to
     orbit (Rampage), swipe up/down to tilt the viewing angle
     (drag down = camera rises, more top-down; drag up = camera
     lowers, flatter view — same direction as the globe drag).
     Two fingers: pinch/spread to zoom, 1:1 with finger distance.
     Lifting one pinch finger hands over to orbit/tilt from where
     the remaining finger is, with no jump. */
  const el=renderer.domElement;
  const cityPointers=new Map(); /* pointerId -> {x,y}, canvas only */
  let cityDrag=null,cityPinch=null;
  const cityPinchDist=()=>{
    const pts=[...cityPointers.values()];
    if(pts.length<2)return 1;
    return Math.max(1,Math.hypot(pts[1].x-pts[0].x,pts[1].y-pts[0].y));};
  el.addEventListener('pointerdown',e=>{
    if(KW.screen!=='city'||!CS)return;
    if(cityPointers.size>=2)return; /* third finger: leave it alone */
    cityPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    initAudio();
    if(cityPointers.size===2){
      cityPinch={dist:cityPinchDist(),zoom:cityCamZoomTarget};
      cityDrag=null; /* orbit/tilt pauses while pinching */
    }else{
      cityDrag={id:e.pointerId,x:e.clientX,y:e.clientY};
    }
    try{el.setPointerCapture(e.pointerId);}catch(err){}
    e.preventDefault();
  });
  el.addEventListener('pointermove',e=>{
    if(!cityPointers.has(e.pointerId))return;
    cityPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(cityPinch&&cityPointers.size>=2){
      cityCamZoomTo(cityPinch.zoom*cityPinchDist()/cityPinch.dist);
      e.preventDefault();return;
    }
    if(!cityDrag||e.pointerId!==cityDrag.id||!CS)return;
    const dx=e.clientX-cityDrag.x,dy=e.clientY-cityDrag.y;
    CS.camYaw-=dx*.0052;
    cityCamPitchTo(cityCamPitchTarget+
      dy*.0032/Math.sqrt(cityCamZoomTarget));
    cityDrag.x=e.clientX;cityDrag.y=e.clientY;
    e.preventDefault();
  });
  const cityPointerEnd=e=>{
    if(!cityPointers.has(e.pointerId))return;
    cityPointers.delete(e.pointerId);
    if(cityPinch&&cityPointers.size<2){
      cityPinch=null;
      const rest=[...cityPointers.entries()][0];
      cityDrag=rest?{id:rest[0],x:rest[1].x,y:rest[1].y}:null;
    }else if(cityDrag&&e.pointerId===cityDrag.id){
      cityDrag=null;
    }
    if(!cityPointers.size){cityDrag=null;cityPinch=null;}
  };
  el.addEventListener('pointerup',cityPointerEnd);
  el.addEventListener('pointercancel',cityPointerEnd);
  /* desktop / trackpad: wheel zooms the city camera
     (ctrl+wheel is the trackpad pinch gesture) */
  el.addEventListener('wheel',e=>{
    if(KW.screen!=='city')return;
    e.preventDefault();
    const step=e.ctrlKey?.01:.0016;
    const dy=e.deltaMode===1?e.deltaY*33:e.deltaY;
    cityCamZoomTo(cityCamZoomTarget*Math.exp(-dy*step));
  },{passive:false});
  el.addEventListener('contextmenu',e=>{
    if(KW.screen==='city')e.preventDefault();});
  /* Globe touch (v1.15.0): one finger drags to spin (yaw +
     inertia, slight tilt, unchanged), two fingers pinch/spread
     to zoom in/out around the point between them, mouse wheel
     zooms on desktop. Pointers are tracked in the capture phase
     so a pinch can start on a city pin too; a plain tap on a
     pin still selects it (pin click is only suppressed for a
     moment after an actual pinch). Idle spin pauses while any
     finger is down and for a brief pause after (world.js). */
  const mapBox=$('map-box');
  const globePointers=new Map(); /* pointerId -> {x,y} */
  let globeDrag=null,globePinch=null;
  const hideSpinHint=()=>{const hint=$('spin-hint');
    if(hint)hint.style.opacity='0';};
  const pinchGeom=()=>{
    const pts=[...globePointers.values()];
    if(pts.length<2)return null;
    const[a,b]=pts;
    return{dist:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),
      mx:(a.x+b.x)/2,my:(a.y+b.y)/2};
  };
  mapBox.addEventListener('pointerdown',e=>{
    if(KW.screen!=='world')return;
    globePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    Globe.idle=0;
    if(globePointers.size>=2){
      /* second finger: drag becomes pinch, no spin inertia */
      const g=pinchGeom();
      globePinch={dist:g.dist,zoom:Globe.zoom};
      globeDrag=null;Globe.dragging=false;Globe.pinching=true;
      Globe.targetYaw=null;Globe.targetPitch=null;Globe.vel=0;
      for(const id of globePointers.keys())
        try{mapBox.setPointerCapture(id);}catch(err){}
      hideSpinHint();initAudio();e.preventDefault();
      return;
    }
    if(e.target.closest&&e.target.closest('.city-pin,#city-card,#btn-net-retry,#net-status'))
      return; /* tap target: let its click work */
    globeDrag={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()};
    Globe.dragging=true;Globe.targetYaw=null;Globe.targetPitch=null;
    Globe.vel=0;Globe.idle=0;
    try{mapBox.setPointerCapture(e.pointerId);}catch(err){}
    initAudio();e.preventDefault();
  },true);
  mapBox.addEventListener('pointermove',e=>{
    if(!globePointers.has(e.pointerId))return;
    globePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    Globe.idle=0;
    if(globePinch&&globePointers.size>=2){
      const g=pinchGeom(),r=mapBox.getBoundingClientRect();
      /* spread = zoom in, pinch together = zoom out, 1:1 with
         the finger distance, clamped in globeZoomTo */
      globeZoomTo(globePinch.zoom*g.dist/globePinch.dist,
        g.mx-(r.left+r.width/2),g.my-(r.top+r.height/2),
        r.width,r.height,true);
      hideSpinHint();e.preventDefault();
      return;
    }
    if(!globeDrag||e.pointerId!==globeDrag.id)return;
    const now=performance.now(),dt=Math.max(1,now-globeDrag.t)/1000;
    const dx=e.clientX-globeDrag.x,dy=e.clientY-globeDrag.y;
    /* drag sensitivity eases off as you zoom in, so a zoomed
       region does not fly away under one swipe */
    const sens=.0052/Math.sqrt(Globe.zoom);
    Globe.yaw+=dx*sens;
    Globe.pitch=clamp(Globe.pitch+dy*.0032/Math.sqrt(Globe.zoom),-.35,.78);
    Globe.vel=Globe.vel*.55+(dx*sens/dt)*.45; /* spin inertia on release */
    globeDrag.x=e.clientX;globeDrag.y=e.clientY;globeDrag.t=now;
    hideSpinHint();
    e.preventDefault();
  },true);
  const globePointerEnd=e=>{
    const wasPinching=!!globePinch;
    globePointers.delete(e.pointerId);
    if(globePinch&&globePointers.size<2){
      globePinch=null;Globe.pinching=false;Globe.idle=0;Globe.vel=0;
      globePinchEndedAt=performance.now();
      /* one finger left: hand over to drag from where it is,
         so lifting one finger does not jump the globe */
      const rest=[...globePointers.entries()][0];
      if(rest){
        globeDrag={id:rest[0],x:rest[1].x,y:rest[1].y,t:performance.now()};
        Globe.dragging=true;
      }
    }
    if(!wasPinching&&globeDrag&&e.pointerId===globeDrag.id){
      globeDrag=null;Globe.dragging=false;Globe.idle=0;
      if(Math.abs(Globe.vel)<.12)Globe.vel=0;
      Globe.vel=clamp(Globe.vel,-3.2,3.2);
    }
    if(!globePointers.size){Globe.dragging=false;Globe.pinching=false;}
  };
  mapBox.addEventListener('pointerup',globePointerEnd,true);
  mapBox.addEventListener('pointercancel',globePointerEnd,true);
  /* desktop / trackpad: wheel zooms around the cursor
     (ctrl+wheel is the trackpad pinch gesture) */
  mapBox.addEventListener('wheel',e=>{
    if(KW.screen!=='world')return;
    e.preventDefault();Globe.idle=0;
    const r=mapBox.getBoundingClientRect();
    const step=e.ctrlKey?.01:.0016;
    const dy=e.deltaMode===1?e.deltaY*33:e.deltaY;
    globeZoomTo(Globe.targetZoom*Math.exp(-dy*step),
      e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2),
      r.width,r.height,false);
    hideSpinHint();
  },{passive:false});
  mapBox.addEventListener('contextmenu',e=>e.preventDefault());
  const netRetry=$('btn-net-retry');
  if(netRetry){
    netRetry.addEventListener('pointerdown',e=>e.stopPropagation());
    netRetry.addEventListener('click',e=>{
      e.stopPropagation();retryConnection();
    });
  }
  const netStatus=$('net-status');
  if(netStatus){
    netStatus.addEventListener('pointerdown',e=>e.stopPropagation());
    netStatus.addEventListener('click',e=>{
      e.stopPropagation();initAudio();openDiagnostics();
      try{SFX.tick();}catch(err){}
    });
  }
  const diagClose=$('btn-diagnostics-close');
  if(diagClose)diagClose.addEventListener('click',closeDiagnostics);
  const diagDone=$('btn-diagnostics-done');
  if(diagDone)diagDone.addEventListener('click',closeDiagnostics);
  const diagRetry=$('btn-diagnostics-retry');
  if(diagRetry)diagRetry.addEventListener('click',retryConnection);
  const sessionPrimary=$('btn-session-primary');
  if(sessionPrimary)sessionPrimary.addEventListener('click',async()=>{
    const profile=KW.pendingSessionProfile;
    const mode=KW.sessionModalMode;
    if(!profile){hideSessionModal();return;}
    initAudio();
    if(mode==='conflict'){
      hideSessionModal();
      enterWorld(profile,{takeover:true});
    }else{
      hideSessionModal();
      enterWorld(profile,{});
    }
  });
  const sessionSandbox=$('btn-session-sandbox');
  if(sessionSandbox)sessionSandbox.addEventListener('click',()=>{
    const profile=KW.pendingSessionProfile;
    if(profile){initAudio();enterSandbox(profile);}
    else hideSessionModal();
  });
  const sessionCancel=$('btn-session-cancel');
  if(sessionCancel)sessionCancel.addEventListener('click',()=>{
    hideSessionModal();setSelectStatus();renderKaijuList();
  });
  const lc=$('btn-loading-cancel');
  if(lc)lc.addEventListener('click',cancelEntering);
  $('btn-enter').addEventListener('click',()=>{
    initAudio();
    if(KW.selectedCity)enterCity(KW.selectedCity);
  });
  const cityMin=$('btn-city-min');
  if(cityMin)cityMin.addEventListener('click',ev=>{
    ev.stopPropagation();minimizeCityDetail();try{SFX.tick();}catch(e){}
  });
  /* v1.15.8: while the city detail popup is showing, a tap/click
     ANYWHERE else minimises it — globe, tabs, my-kaiju card, list
     background, anywhere. The tap still does its normal job
     (tab switch, mute, …); only the popup folds away. Exceptions:
     the popup itself (ENTER / ⌄), a city dot and a Cities row
     (those OPEN detail). A globe drag/pinch is not a tap, so
     spinning/zooming with the popup up keeps it up: movement
     from pointerdown to click over 12px, or a just-ended pinch,
     does not minimise. */
  let detailTapStart=null;
  document.addEventListener('pointerdown',e=>{
    detailTapStart={x:e.clientX,y:e.clientY};
  },true);
  document.addEventListener('click',e=>{
    if(KW.screen!=='world'||!KW.cityDetailOpen)return;
    if(e.target.closest&&e.target.closest('#city-card,.city-pin,.city-row,#net-status,#btn-net-retry,#diagnostics-modal,#session-modal'))return;
    if(globePinchSuppressClick())return;
    if(detailTapStart&&Math.hypot(e.clientX-detailTapStart.x,
        e.clientY-detailTapStart.y)>12)return;
    minimizeCityDetail();
  });
  $('btn-leave').addEventListener('click',()=>leaveCity(false));
  const migHome=$('btn-migration-home');
  if(migHome)migHome.addEventListener('click',()=>{
    const f=$('migration-fail');if(f)f.hidden=true;
    leaveCity(true); /* bypass the edge rule: the city is unreachable */
  });
  bindHold('btnStomp',()=>doAction({k:'stomp'}));
  bindHold('btnHit',()=>doAction({k:'hit'}));
  bindHold('btnRoar',()=>doAction({k:'special'}));
  bindHold('btnBeam',()=>{
    beamHeld=true;
    if(CS){CS.hintUntil=0;$('chargeHint').classList.add('gone');}
  },()=>{beamHeld=false;});
  addEventListener('keydown',e=>{
    if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
    /* explanation popup: Escape closes; keys never continue the title */
    const helpOpen=helpModal&&!helpModal.hidden;
    if(helpOpen&&e.key==='Escape'){closeHelp();return;}
    /* let arrow/space keys scroll the explanation popup */
    if(e.target&&e.target.closest&&e.target.closest('.about-body'))return;
    if(helpOpen)return;
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))
      e.preventDefault();
    keys[e.key.toLowerCase()]=true;
    if(KW.screen==='title'&&(e.key==='Enter'||e.key===' ')){continueFromTitle();return;}
    if(KW.screen==='world'&&e.key==='Escape'){minimizeCityDetail();return;}
    if(KW.screen!=='city'||e.repeat)return;
    if(e.key===' ')doAction({k:'stomp'});
    if(e.key==='h'||e.key==='H'||e.key==='f'||e.key==='F')doAction({k:'hit'});
    if(e.key==='k'||e.key==='K'||e.key==='l'||e.key==='L')doAction({k:'special'});
  });
  addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
  document.querySelectorAll('.tab').forEach(tab=>{
    tab.addEventListener('click',()=>{
      document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===tab));
      for(const name of['cities','board','players'])
        $('tab-'+name).hidden=name!==tab.dataset.tab;
      initAudio();try{SFX.tick();}catch(e){}
    });
  });
  /* v1.9.4 globe + city mute, always in sync; v1.9.5 the city
     button is a small round icon-only button below the top bar */
  const syncSoundButtons=()=>{
    const icon=KW.muted?'🔇':'🔊';
    const globe=$('btn-sound');if(globe)globe.textContent=icon;
    const city=$('btn-sound-city');
    if(city){city.textContent=icon;
      city.setAttribute('aria-pressed',String(KW.muted));
      city.setAttribute('aria-label',KW.muted?'Unmute sound':'Mute sound');}
  };
  const toggleSound=()=>{
    KW.muted=!KW.muted;
    setMuted(KW.muted); /* v1.9.3: gain + resume/suspend live in audio.js */
    syncSoundButtons();
  };
  $('btn-sound').addEventListener('click',toggleSound);
  const citySound=$('btn-sound-city');
  if(citySound)citySound.addEventListener('click',toggleSound);
  syncSoundButtons();
  document.addEventListener('pointerdown',()=>initAudio(),{once:true});
}
function keyboardVec(){
  let x=0,y=0;
  if(keys['a']||keys['arrowleft'])x-=1;
  if(keys['d']||keys['arrowright'])x+=1;
  if(keys['w']||keys['arrowup'])y-=1;
  if(keys['s']||keys['arrowdown'])y+=1;
  return{x,y};
}

/* v1.9.3: switching apps must not leave a stuck joystick/beam/key
   held down on return (the pointerup/keyup happens in the other app).
   Audio silence itself is handled in audio.js. Host/shadow/presence
   timers deliberately keep running in the background so a host who
   switches apps does not drop the city for the other players. */
function resetInputsOnBackground(){
  for(const k in keys)keys[k]=false;
  beamHeld=false;localInput.x=localInput.y=0;
  if(CS){CS.kbMove=false;if(!isSandbox())markInCity(KW.profile.id,CS.key);}
  /* remember when/where we went background: resume must
     re-handshake before play (inactive 30s / offline 90s) */
  if(KW.profile&&KW.profile.server&&!KW.profile.sandbox){
    if(!KW.bgAt)KW.bgAt=Date.now();
    if(CS)KW.bgCityKey=CS.key;
  }
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)resetInputsOnBackground();
  else resumePresence('visible');
});
addEventListener('blur',resetInputsOnBackground);
addEventListener('focus',()=>{if(KW.bgAt)resumePresence('focus');});
addEventListener('pageshow',e=>{if(e.persisted)resumePresence('pageshow');});
addEventListener('pagehide',()=>{
  resetInputsOnBackground();
  /* Logout offline at once on close (keepalive fetch). A crash
     or kill is covered by inactive 30s / offline 90s expiry. */
  if(KW.profile&&KW.profile.server&&!KW.profile.sandbox&&
      PresenceLease.sessionId)
    PresenceLease.logout(true);
});

/* ================= MAIN LOOP / INIT ================= */
let lastT=performance.now(),worldTickT=0,presencePosT=0;
function loop(now){
  requestAnimationFrame(loop);
  if(document.hidden){lastT=now;return;} /* no render/sim catch-up burst on return */
  const dt=Math.min(.05,(now-lastT)/1000);lastT=now;
  const t=now/1000;
  const kv=keyboardVec();
  if(KW.screen==='city'&&CS){
    if(kv.x||kv.y){localInput.x=kv.x;localInput.y=kv.y;CS.kbMove=true;}
    else if(CS.kbMove){localInput.x=localInput.y=0;CS.kbMove=false;}
    if(keys['q'])CS.camYaw+=dt*1.9;
    if(keys['e'])CS.camYaw-=dt*1.9;
    if(keys['+']||keys['=']||keys['-']||keys['_']) /* +/- city zoom */
      cityCamZoomTo(cityCamZoomTarget*
        Math.exp(dt*((keys['+']||keys['='])?.9:-.9)));
    if(keys['0']){cityCamZoomTo(1);cityCamPitchTo(CITY_CAM_PITCH_DEF);}
    if(keys['j'])beamHeld=true;
    else if(CS.kbBeam){beamHeld=false;CS.kbBeam=false;}
    if(keys['j'])CS.kbBeam=true;
  }
  if(KW.screen==='title'){
    /* painted poster (title-poster.jpg) + CSS zoom/twinkle — no GL
       render on the title screen; tap unlocks audio (continueFromTitle) */
  }else if(KW.screen==='world'){
    if(kv.x||kv.y){ /* arrow keys / WASD spin the globe too */
      Globe.yaw+=kv.x*dt*1.7;
      Globe.pitch=clamp(Globe.pitch+kv.y*dt*1.1,-.35,.78);
      Globe.targetYaw=null;Globe.targetPitch=null;Globe.vel=0;Globe.idle=0;
    }
    if(keys['+']||keys['=']||keys['-']||keys['_']){ /* +/- zoom */
      const box=$('map-box');
      globeZoomTo(Globe.targetZoom*Math.exp(dt*((keys['+']||keys['='])?.9:-.9)),
        0,0,box?box.clientWidth:0,box?box.clientHeight:0,false);
    }
    renderWorldGlobe($('map-box'),dt,t);
    projectPins();
    worldTickT-=dt;
    if(worldTickT<=0){worldTickT=1;refreshPinsAndCities();refreshMyHp();updateNetStatus();}
    presencePosT-=dt;
    if(presencePosT<=0){presencePosT=4;Presence.update();}
  }else if(KW.screen==='city'&&CS&&KW.resumeGate){
    /* reconnecting: frozen city, banner up, no sim/input until
       the presence re-handshake + authoritative reload finish */
  }else if(KW.screen==='city'&&CS){
    /* v1.18.1: a render/sim snag must never freeze the game —
       report it once in the error bar and keep the loop alive. */
    try{renderCity(dt,t);}
    catch(e){
      const msg='⚠️ '+(e&&e.message||e);
      if(window.KW_LAST_LOOP_ERROR!==msg){
        window.KW_LAST_LOOP_ERROR=msg;
        window.KW_LAST_MODEL_ERROR='city loop: '+((e&&e.message)||e);
        if(typeof console!=='undefined'&&console.warn)
          console.warn('City loop snag',e);
        const errEl=document.getElementById('err');
        if(errEl){errEl.style.display='block';errEl.textContent=msg;}
      }
    }
    tickDestroyedTimer();
    worldTickT-=dt;
    if(worldTickT<=0){worldTickT=1;if(!isSandbox())markInCity(KW.profile.id,CS.key);}
  }else if(KW.screen==='start'){
    worldTickT-=dt;
    if(worldTickT<=0){worldTickT=5;renderKaijuList();} /* HP regen tick */
  }
}
buildStartup();
bindInput();
loadWorldConfig();
requestAnimationFrame(loop);
/* service worker: only in the flat GitHub package layout (sw.js beside index) */
if('serviceWorker' in navigator&&document.querySelector('link[href^="style.css"]')){
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    reg.update().catch(()=>{});
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)reg.update().catch(()=>{});
    });
  }).catch(()=>{});
  let reloaded=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(reloaded||KW.screen==='city')return;
    reloaded=true;location.reload();
  });
}
/* QA hooks (maths + state, used by automated checks) */
window.KW_TEST={levelFromDP,dpStep,dpForLevel,levelProgress,deathLoss,recoveryNow,
  sizeScaleForLevel,kaijuModelScale,KAIJU_BASE_SCALE,hpMulForLevel,dmgMulForLevel,LEVEL_CAP,COLOURS,CITY_KEYS,KW,Presence,CityLink,
  getCS:()=>CS,enterCity,leaveCity,addDP,hostAction,hostHit,moveVector,
  cityEnterGate,cityCooldownMs,cityCooldownActive,cityCooldownText,beginCityCooldown,startCityCooldown,cityCooldownMsFor,cityCooldownUntilFor,adoptCityCooldown,recoverInterruptedCity,markInCity,cityCooldownSeconds,cityCooldownStartedAt,refreshCooldownPill,maybeStartDestroyedTimer,destroyedStartPct,travelEmoji,TRAVEL_EMOJI,destroyedInMs,tickDestroyedTimer,ejectDestroyedCity,fmtCountdown,
  spawnTank,spawnHeli,spawnJet,maxHpFor,localInput,atCityEdge,nearestEdge,
  waterInfoAt,inWaterAt,dryLandAt,tankGroundAt,WATER_MAX_DEPTH_FRAC,moveTank,
  buildingsNear,WORLD,EDGE_BAND,KAIJU,CITIES,buildWorldData,citySeed,
  setBeamHeld:v=>{beamHeld=!!v;},
  audioState:()=>({ctx:AC?AC.state:'none',muted,unlocked:audioUnlocked,
    backgrounded:audioBackgrounded,bgmPlaying:!!bgmTimer||!!fileBgm.src,bgmFile:fileBgm.kind,
    flyLoops:flyLoops.size,
    masterGain:master?master.gain.value:null}),
  spatialMix,spatialGain,SFX,updateCityAudio,
  suspendAudioForBackground,resumeAudioFromBackground,setMuted,initAudio,
  get HIT_DMG(){return WORLD_CONFIG.combat.hit.damage;},
  get HIT_CD(){return WORLD_CONFIG.combat.hit.cooldownSec;},
  get HIT_BUILD_DMG(){return WORLD_CONFIG.combat.hit.buildingDamage;},
  KW_VERSION,
  get MAX_CITY_PLAYERS(){return MAX_CITY_PLAYERS;},
  Globe,globeFaceCity,globeZoomTo,GLOBE_ZOOM_MIN,GLOBE_ZOOM_MAX,GLOBE_IDLE_SPEED,GLOBE_IDLE_DELAY,
  cityCamZoomTo,cityCamPitchTo,CITY_CAM_ZOOM_MIN,CITY_CAM_ZOOM_MAX,
  CITY_CAM_PITCH_MIN,CITY_CAM_PITCH_MAX,
  get cityCamZoom(){return cityCamZoom;},
  get cityCamZoomTarget(){return cityCamZoomTarget;},
  get cityCamPitch(){return cityCamPitch;},
  get cityCamPitchTarget(){return cityCamPitchTarget;},cityOccupants,projectPins,selectCity,setCityDetail,minimizeCityDetail,
  continueFromTitle,miniKaijuIcon,refreshPinsAndCities,refreshRoster,hostAddGuest,
  alertCityFull,CITY_LATLON,CITY_SCALE,standbyState,becomeCityHost,guestRejoined,hostRemovePlayer,mergeStandbyState,
  setRosterForTest:r=>{KW.roster=r;refreshRoster();refreshPinsAndCities();},
  WorldAPI,PresenceLease,leaseConfirmed,isSandbox,enterSandbox,showSessionModal,hideSessionModal,openDiagnostics,renderDiagnostics,retryConnection,applyPresenceRoster,forceSessionExit,loadKaijuList,renderKaijuList,syncSelection,retryPendingKaiju,backToSelection,createKaijuFlow,enterWorld,enterWorldInner,hpPctNow,setHpPct,hpHintText,refreshMyHp,
  mergeServerKaiju,reconcileKaijuList,confirmDeleteKaiju,openDeleteModal,
  applyServerWorld,updateNetStatus,ledgerDP,flushProgress,reconcileServerDP,loadDevice,
  get MAX_KAIJU(){return MAX_KAIJU;},
  applyWorldConfig,loadWorldConfig,refreshConfigUI,refreshLiveopsBanner,
  localRoamerTick,claimCityRoamers,reportCityRoamers,roamerAI,aliveRoamers,cityRoamers,normalizeRoamer,spawnCityRoamer,rollEmptyCityFloor,ensureRoamerFloor,pruneStaleRoamers,resumePresence,reloadAuthoritativeState,setReconnectBanner,
  pickCityEntrySpawn,cityEntryAnchors,welcomePlayerStates,guestWelcome,
  localAllPlayerLevels,localActivePlayerLevels,localPlayerLevelSets,percentileLevelOf,roamerBirthTier,localBirthDp,presenceThenSync,
  speciesDef,cityDef,colourById,getConfig:()=>WORLD_CONFIG,
  buildKaiju,animateKaiju,godzilla3dEnabled,setGodzilla3d,
  kaiju3dEnabled,disableKaiju3D,kaiju3dDiagnostics,buildKaiju3D,animateKaiju3D,k3Palette,
  getConfigMeta:()=>CONFIG_META,featureEnabled,liveopsBlockReason,
  get SPECIES_ORDER(){return SPECIES_ORDER;},
  get CITY_KEYS_LIVE(){return CITY_KEYS;},
  get COLOUR_ORDER(){return COLOUR_ORDER;}};
