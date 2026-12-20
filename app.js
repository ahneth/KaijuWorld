/* Kaiju World v1.0.3 — app.js: title, globe, city game (host-authoritative) */
"use strict";
const $=id=>document.getElementById(id);
const KW={profile:null,screen:'title',cities:loadCityCache(),roster:[],selectedCity:'hk',
  muted:false,createArmed:false,selSpecies:'godzilla',selColour:'grey'};
let CS=null; /* city session */
/* Max kaiju per city (v1.0.3: 4 for now — tune here as stress tests grow) */
const MAX_CITY_PLAYERS=4;
/* Rampage battle tuning: HP is 10x the city-mode base (see makePlayerEntity),
   army damage stays at Rampage values. HIT is the anti-kaiju/anti-air move,
   STOMP is the anti-building move. */
const HIT_DMG=350,HIT_CD=.55,HIT_DUR=.48,STOMP_CD=.85;
const HIT_BUILD_DMG=18; /* v1.0.3: HIT barely scratches buildings/landmarks */
const CHARGE_TIME=1.25,BEAM_MIN_COST=12;
const chargePowOf=p=>p.charging?clamp(Math.min(p.chargeT/CHARGE_TIME,(p.chargeStartEn||0)/100),0,1):0;
const chargeTier=pow=>pow>=.99?4:pow>=.67?3:pow>=.34?2:1;
const TIER_LABEL=['','Lv1','Lv2','Lv3','FULL!'];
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
  saveProfile(KW.profile);
  const after=myLevel();
  if(x!=null)floater(x,240,y,(amount>0?'+':'')+amount+' DP',amount>0?'#ffd23f':'#ff8a80',26);
  if(after>before){
    showBanner('⭐ LEVEL '+after+'! ⭐\nYou grew bigger!');
    try{SFX.level();SFX.roar(KW.profile.species,1);}catch(e){}
    if(CS&&CS.me){burst(CS.me.x,180,CS.me.y,70,['#ffd23f','#ffffff','#69f0ae'],420,1.4,380);
      spawnRing(CS.me.x,6,CS.me.y,340,'#ffd23f',false);}
  }else if(after<before){
    showBanner('💔 Level dropped to '+after);
  }
  refreshMyCard();refreshHudDp();
  if(CS&&KW.profile)$('hpname').textContent=
    KAIJU[KW.profile.species].emoji+' '+KW.profile.name;
  Presence.update();
}
function refreshMyCard(){
  if(!KW.profile)return;
  const p=KW.profile,prog=levelProgress(p.dp),col=colourById(p.colour);
  document.documentElement.style.setProperty('--my-colour',col.hex);
  $('my-emoji').textContent=KAIJU[p.species].emoji;
  $('my-name').textContent=p.name;
  $('my-level').textContent=prog.max?'Lv 200 MAX':'Lv '+prog.level;
  $('my-dp-fill').style.width=(prog.frac*100)+'%';
  $('my-dp-text').textContent=p.dp.toLocaleString()+' DP · '+(prog.max?'MAX LEVEL! ⭐':(prog.need-prog.into).toLocaleString()+' to Lv '+(prog.level+1));
}
function refreshHudDp(){
  if(!KW.profile)return;
  const lv=myLevel();
  $('hud-level').textContent=lv>=LEVEL_CAP?'Lv 200 MAX':'Lv '+lv;
  $('hud-dp').textContent=KW.profile.dp.toLocaleString()+' DP';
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
function setLoading(txt){
  $('loading').hidden=!txt;
  if(txt)$('loading-text').textContent=txt;
}

/* ================= STARTUP ================= */
function buildStartup(){
  const saved=loadProfile();
  if(saved){
    $('continue-box').hidden=false;
    $('continue-emoji').textContent=KAIJU[saved.species].emoji;
    $('continue-emoji').style.borderColor=colourById(saved.colour).hex;
    $('continue-name').textContent=saved.name;
    $('continue-meta').textContent=KAIJU[saved.species].name+' · '+colourById(saved.colour).name+
      ' · Level '+levelFromDP(saved.dp)+(levelFromDP(saved.dp)>=LEVEL_CAP?' MAX':'')+' · '+saved.dp.toLocaleString()+' DP';
    $('create-title').textContent='✨ Or create a new kaiju';
    KW.selSpecies=saved.species;KW.selColour=saved.colour;
  }
  const row=$('species-row');row.innerHTML='';
  for(const key of Object.keys(KAIJU)){
    const k=KAIJU[key],btn=document.createElement('button');
    btn.type='button';btn.className='species-card'+(key===KW.selSpecies?' sel':'');
    btn.dataset.species=key;btn.setAttribute('role','radio');
    btn.setAttribute('aria-checked',key===KW.selSpecies?'true':'false');
    const em=document.createElement('span');em.className='sp-emoji';em.textContent=k.emoji;
    const nm=document.createElement('span');nm.className='sp-name';nm.textContent=k.name;
    const tg=document.createElement('span');tg.className='sp-tag';tg.textContent=k.trait;
    btn.append(em,nm,tg);
    btn.addEventListener('click',()=>{
      KW.selSpecies=key;selKaiju=key;initAudio();
      row.querySelectorAll('.species-card').forEach(c=>{
        c.classList.toggle('sel',c.dataset.species===key);
        c.setAttribute('aria-checked',c.dataset.species===key?'true':'false');});
      try{SFX.roar(key,.8);}catch(e){}
    });
    row.appendChild(btn);
  }
  const grid=$('colour-grid');grid.innerHTML='';
  for(const c of COLOURS){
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
      try{SFX.tick();}catch(e){}
    });
    grid.appendChild(btn);
  }
  $('colour-name').textContent='— '+colourById(KW.selColour).name;
  $('btn-continue').addEventListener('click',()=>{initAudio();enterWorld(loadProfile());});
  $('btn-create').addEventListener('click',()=>{
    initAudio();
    const existing=loadProfile();
    if(existing&&!KW.createArmed){
      KW.createArmed=true;$('create-warn').hidden=false;
      $('btn-create').textContent='⚠️ YES — REPLACE & CREATE';
      return;
    }
    const name=($('input-name').value||'').trim()||'Kaiju';
    const p=newProfile(name,KW.selSpecies,KW.selColour);
    saveProfile(p);enterWorld(p);
  });
}

/* ================= TITLE + WORLD GLOBE (v1.0.3) ================= */
function continueFromTitle(){
  if(KW.screen!=='title')return;
  initAudio(); /* tap unlocks audio: roar + theme, audible on phone */
  const saved=loadProfile();
  selKaiju=saved?saved.species:'godzilla';
  try{SFX.roar(selKaiju,.95);}catch(e){}
  menuBGM();
  $('screen-title').hidden=true;
  $('screen-start').hidden=false;
  KW.screen='start';
}
/* mini kaiju occupant icons: species silhouette in the player's colour */
const MINI_KAIJU_PATHS={
  godzilla:'M7 41 L13 31 L12 21 L16 12 L19 17 L22 9 L25 16 L29 10 L31 17 L37 15 L43 20 L38 25 L34 24 L35 33 L38 41 L31 41 L29 35 L24 35 L22 41 L15 41 L13 36 Z',
  ghidorah:'M9 42 L12 27 L7 14 L13 10 L15 21 L20 27 L22 12 L26 8 L28 21 L33 27 L35 14 L41 12 L38 27 L40 42 L33 42 L31 35 L17 35 L15 42 Z',
  mecha:'M10 42 L12 29 L10 19 L16 15 L16 8 L20 12 L26 8 L28 14 L36 14 L43 19 L38 25 L33 24 L34 33 L37 42 L30 42 L28 35 L22 35 L20 42 Z',
  gamera:'M5 37 Q7 18 23 15 Q39 17 41 35 L37 40 L9 40 Z M11 40 L7 46 L18 46 L20 40 Z M29 40 L27 46 L38 46 L36 40 Z'
};
function miniKaijuIcon(species,colourId,name){
  const hex=colourById(colourId).hex;
  const span=document.createElement('span');
  span.className='mini-kaiju';
  span.title=name||'';
  const extra=species==='gamera'
    ?'<circle cx="42" cy="25" r="5" fill="'+hex+'" stroke="'+shadeHex(hex,.55)+'" stroke-width="1.6"/>'+
     '<path d="M13 24 L23 20 L33 24 L31 34 L15 34 Z" fill="none" stroke="'+shadeHex(hex,.55)+'" stroke-width="1.6"/>'
    :species==='mecha'
    ?'<rect x="19" y="26" width="11" height="8" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="1.8"/>'+
     '<circle cx="37" cy="20" r="1.8" fill="#fff"/>'
    :species==='ghidorah'
    ?'<path d="M11 31 L2 20 L13 23 Z M37 31 L46 20 L35 23 Z" fill="'+hex+'" opacity=".72"/>'+
     '<circle cx="11" cy="13" r="1.7" fill="#fff"/><circle cx="24" cy="11" r="1.7" fill="#fff"/><circle cx="37" cy="13" r="1.7" fill="#fff"/>'
    :'<circle cx="37" cy="20" r="1.9" fill="#fff"/>';
  span.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="'+
    (MINI_KAIJU_PATHS[species]||MINI_KAIJU_PATHS.godzilla)+'" fill="'+hex+
    '" stroke="'+shadeHex(hex,.55)+'" stroke-width="1.8" stroke-linejoin="round"/>'+extra+'</svg>';
  return span;
}
/* who is inside a city right now, live from the world presence roster */
function cityOccupants(key){
  return (KW.roster||[]).filter(r=>r&&r.location===key);
}
function cityState(key){return KW.cities[key]||null;}
function cityRecovery(key){return recoveryNow(cityState(key));}
const CITY_SHORT={sf:'SF',nyc:'NEW YORK',london:'LONDON',paris:'PARIS',hk:'HONG KONG',tokyo:'TOKYO'};
function buildPins(){
  const layer=$('pin-layer');layer.innerHTML='';
  for(const key of CITY_KEYS){
    const btn=document.createElement('button');
    btn.type='button';btn.className='city-pin pin-'+key;btn.dataset.city=key;
    btn.setAttribute('aria-label','Select '+CITIES[key].name);
    btn.innerHTML='<span class="pin-icons"></span><span class="pin-name"></span>'+
      '<span class="pin-bar"><span class="pin-fill"></span></span>'+
      '<span class="pin-dot">📍</span>';
    btn.addEventListener('click',ev=>{ev.stopPropagation();selectCity(key,true);});
    btn.addEventListener('pointerdown',ev=>ev.stopPropagation());
    layer.appendChild(btn);
  }
}
function occupantSig(occ){return occ.map(r=>r.id+':'+r.species+':'+r.colour).join('|');}
function fillOccupantIcons(el,occ){
  const sig=occupantSig(occ);
  if(el.dataset.sig===sig)return;
  el.dataset.sig=sig;el.innerHTML='';
  for(const r of occ.slice(0,MAX_CITY_PLAYERS))
    el.appendChild(miniKaijuIcon(r.species,r.colour,r.name));
}
function refreshPinsAndCities(){
  document.querySelectorAll('.city-pin').forEach(btn=>{
    const key=btn.dataset.city,rec=Math.round(cityRecovery(key));
    const occ=cityOccupants(key);
    btn.classList.toggle('sel',key===KW.selectedCity);
    btn.classList.toggle('full',occ.length>=MAX_CITY_PLAYERS);
    btn.querySelector('.pin-fill').style.width=rec+'%';
    btn.querySelector('.pin-name').textContent=CITY_SHORT[key]+' '+rec+'%'+
      (occ.length?' · '+occ.length+'/'+MAX_CITY_PLAYERS:'');
    fillOccupantIcons(btn.querySelector('.pin-icons'),occ);
  });
  const page=$('tab-cities');page.innerHTML='';
  for(const key of CITY_KEYS){
    const rec=Math.round(cityRecovery(key)),occ=cityOccupants(key);
    const row=document.createElement('button');
    row.type='button';row.className='city-row'+(key===KW.selectedCity?' sel':'');
    const em=document.createElement('span');em.className='cr-emoji';em.textContent=CITIES[key].emoji;
    const main=document.createElement('span');main.className='cr-main';
    const nm=document.createElement('span');nm.className='cr-name';nm.textContent=key==='sf'?'SAN FRAN':CITIES[key].name;
    const sub=document.createElement('div');sub.className='cr-sub';
    sub.textContent=occ.length>=MAX_CITY_PLAYERS
      ?'🏙️ FULL '+occ.length+'/'+MAX_CITY_PLAYERS+' kaiju inside'
      :occ.length?('👥 '+occ.length+'/'+MAX_CITY_PLAYERS+' inside: '+
          occ.map(r=>r.name).join(', '))
      :(rec>=100?'Fully rebuilt — fresh city to smash!':'Rebuilding while empty…');
    const icons=document.createElement('span');icons.className='cr-icons';
    fillOccupantIcons(icons,occ);
    const bar=document.createElement('div');bar.className='cr-bar';
    const fill=document.createElement('div');fill.className='cr-fill';fill.style.width=rec+'%';
    bar.appendChild(fill);
    main.append(nm,occ.length?icons:sub,bar);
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
  $('city-card-emoji').textContent=CITIES[key].emoji;
  $('city-card-name').textContent=CITIES[key].name;
  $('city-card-count').textContent='👥 '+occ.length+'/'+MAX_CITY_PLAYERS;
  $('city-card-fill').style.width=rec+'%';
  $('city-card-sub').textContent=rec+'% · '+(full
    ?'FULL ('+MAX_CITY_PLAYERS+'/'+MAX_CITY_PLAYERS+')!'
    :occ.length?occ.length+' inside — join them!'
    :'Empty — first host! 👑');
  const box=$('city-card-occupants');box.innerHTML='';
  for(const r of occ.slice(0,MAX_CITY_PLAYERS)){
    const chip=document.createElement('span');chip.className='occupant-chip';
    chip.appendChild(miniKaijuIcon(r.species,r.colour,r.name));
    const nm=document.createElement('span');nm.className='occ-name';
    nm.textContent=r.name+' · Lv '+(r.level||levelFromDP(r.dp||0));
    chip.appendChild(nm);box.appendChild(chip);
  }
  const enter=$('btn-enter');
  enter.disabled=full;
  enter.textContent=full?'FULL '+MAX_CITY_PLAYERS+'/'+MAX_CITY_PLAYERS:'ENTER ▶';
}
function selectCity(key,face){
  KW.selectedCity=key;
  if(face)globeFaceCity(key,false); /* globe eases round to the city */
  refreshPinsAndCities();
  try{SFX.tick();}catch(e){}
}
/* place pin buttons over the globe; far-side pins fade out and
   cannot be tapped through the planet */
function projectPins(){
  const box=$('map-box');if(!box||!Globe.ready)return{};
  const w=box.clientWidth,h=box.clientHeight,out={};
  document.querySelectorAll('.city-pin').forEach(btn=>{
    const key=btn.dataset.city;
    const p=globeProjectPin(key,w,h);
    out[key]=p;
    if(p.facing<=.06){
      btn.style.opacity='0';btn.style.pointerEvents='none';
      btn.style.visibility='hidden';
      return;
    }
    btn.style.visibility='visible';
    btn.style.opacity=String(clamp((p.facing-.06)*3.2,0,1));
    btn.style.pointerEvents=p.facing>.22?'auto':'none';
    const scale=(.8+.2*clamp(p.facing,0,1))*(key===KW.selectedCity?1.14:1);
    btn.style.transform='translate('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+
      'px) translate(-50%,-100%) scale('+scale.toFixed(3)+')';
    btn.style.zIndex=String(10+Math.round(p.facing*20));
  });
  return out;
}
function locationLabel(loc){
  if(!loc||loc==='world')return'🌍 World map';
  return CITIES[loc]?(CITIES[loc].emoji+' '+CITIES[loc].name):loc;
}
function refreshRoster(){
  const roster=KW.roster.length?KW.roster:[Presence.publicProfile()].filter(Boolean);
  $('player-count').textContent='('+roster.length+')';
  /* leaderboard by DP */
  const board=$('tab-board');board.innerHTML='';
  const sorted=roster.slice().sort((a,b)=>(b.dp||0)-(a.dp||0));
  sorted.forEach((r,i)=>{
    const row=document.createElement('div');
    row.className='board-row'+(KW.profile&&r.id===KW.profile.id?' me':'');
    const rank=document.createElement('span');rank.className='rank';
    rank.textContent=['🥇','🥈','🥉'][i]||('#'+(i+1));
    const chip=document.createElement('span');chip.className='colour-chip';
    chip.style.background=colourById(r.colour).hex;
    const nm=document.createElement('span');nm.className='b-name';
    nm.textContent=(KAIJU[r.species]?KAIJU[r.species].emoji:'🦖')+' '+r.name+' · Lv '+(r.level||levelFromDP(r.dp||0));
    const dp=document.createElement('span');dp.className='b-dp';
    dp.textContent=(r.dp||0).toLocaleString()+' DP';
    row.append(rank,chip,nm,dp);board.appendChild(row);
  });
  if(!sorted.length)board.innerHTML='<div class="empty-note">Nobody online yet.</div>';
  /* active players */
  const page=$('tab-players');page.innerHTML='';
  for(const r of roster){
    const row=document.createElement('div');
    row.className='player-row'+(KW.profile&&r.id===KW.profile.id?' me':'');
    const chip=document.createElement('span');chip.className='colour-chip';
    chip.style.background=colourById(r.colour).hex;
    const nm=document.createElement('span');nm.className='p-name';
    nm.textContent=(KAIJU[r.species]?KAIJU[r.species].emoji:'🦖')+' '+r.name+' · Lv '+(r.level||1);
    const loc=document.createElement('span');loc.className='p-loc';
    loc.textContent=locationLabel(r.location);
    row.append(chip,nm,loc);page.appendChild(row);
  }
  if(!roster.length)page.innerHTML='<div class="empty-note">Nobody online yet.</div>';
  /* occupant mini-kaiju icons on the globe pins follow the roster live */
  if(KW.screen==='world')refreshPinsAndCities();
}
async function enterWorld(profile){
  KW.profile=profile;selKaiju=profile.species;
  profile.location='world';
  $('screen-title').hidden=true;$('screen-start').hidden=true;
  $('screen-city').hidden=true;$('screen-world').hidden=false;
  KW.screen='world';
  initGlobeScene();
  refreshMyCard();buildPins();
  globeFaceCity(KW.selectedCity,true);
  KW.roster=[];refreshRoster();refreshPinsAndCities();
  Presence.start(profile,{
    onRoster(roster){KW.roster=roster;refreshRoster();},
    onCities(cities){KW.cities=cities;refreshPinsAndCities();},
    onStatus(txt){$('net-status').textContent=txt;}
  });
  try{SFX.roar(profile.species,.9);}catch(e){}
  menuBGM();
}
/* returning from a city (leave or death) lands back on the globe
   facing that city — the title poster never replays */
function backToWorld(fromCityKey){
  KW.profile.location='world';
  if(fromCityKey&&CITIES[fromCityKey])KW.selectedCity=fromCityKey;
  $('screen-title').hidden=true;$('screen-city').hidden=true;
  $('screen-world').hidden=false;
  KW.screen='world';
  initGlobeScene();
  if(!$('pin-layer').children.length)buildPins();
  refreshMyCard();refreshRoster();refreshPinsAndCities();
  globeFaceCity(KW.selectedCity,false);
  Presence.update();
  menuBGM();
}

/* ================= CITY GAME ================= */
function nameSprite(name,colourHex){
  const c=document.createElement('canvas');c.width=512;c.height=104;
  const g=c.getContext('2d');
  g.fillStyle='rgba(15,8,40,.78)';
  g.beginPath();g.roundRect(56,16,400,72,36);g.fill();
  g.strokeStyle=colourHex;g.lineWidth=6;g.beginPath();g.roundRect(56,16,400,72,36);g.stroke();
  g.font='900 42px sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#ffffff';
  let txt=String(name);while(g.measureText(txt).width>370&&txt.length>2)txt=txt.slice(0,-1);
  g.fillText(txt,256,54);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
  sp.scale.set(232,47,1);return sp;
}
function maxHpFor(profile,dp){
  /* Rampage battle HP (10x city base): Godzilla 13000, Ghidorah 9500,
     Mecha 11500, Gamera 12000 at level 1, level multiplier on top. */
  return Math.round(KAIJU[profile.species].hp*10*hpMulForLevel(levelFromDP(dp||0)));
}
function makePlayerEntity(profile,x,y){
  const maxhp=maxHpFor(profile,profile.dp||0);
  return{id:profile.id,profile,x,y,tx:x,ty:y,heading:0,hp:maxhp,maxhp,energy:100,
    walk:0,moving:false,dead:false,deadT:0,lastHurt:-99,lastAttacker:null,stepT:0,
    cds:{stomp:0,hit:0,special:0},charge:0,charging:false,chargeT:0,chargeStartEn:100,
    blastT:0,blastPow:0,beamOn:false,beamHeld:false,enDelay:0,hintCd:0,
    spinT:0,jetHitCd:0,roarT:0,stompT:0,hitT:0,hitSide:1,stunT:0,kx:0,ky:0,
    liftT:0,liftH:0,input:{vx:0,vz:0,mag:0,beam:false},
    dpLive:profile.dp||0,model:null,ring:null,label:null,hpBar:null};
}
function ensurePlayerModel(p){
  if(p.model)return;
  const col=colourById(p.profile.colour);
  p.model=buildKaiju(p.profile.species,col.hex);
  const lvl=levelFromDP(p.dpLive);
  p.model.group.scale.setScalar(KAIJU[p.profile.species].scale*sizeScaleForLevel(lvl));
  p.ring=new THREE.Mesh(new THREE.TorusGeometry(86,7,10,40),
    new THREE.MeshBasicMaterial({color:new THREE.Color(col.hex),transparent:true,opacity:.9}));
  p.ring.rotation.x=Math.PI/2;p.ring.position.y=5;
  p.model.group.add(p.ring);
  p.label=nameSprite(p.profile.name,col.hex);
  p.label.position.y=292;p.model.group.add(p.label);
  p.hpBar=makeHpBar(122,13,116,8,.78);
  p.hpBar.position.y=258;p.model.group.add(p.hpBar);
  worldGroup.add(p.model.group);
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
    updatedAt:Date.now()};
  KW.cities[CS.key]=st;saveCityCache(KW.cities);
  Presence.reportCity(CS.key,st);
  return st;
}
async function enterCity(key){
  if(CS)return;
  const occ=cityOccupants(key);
  if(occ.length>=MAX_CITY_PLAYERS&&!occ.some(r=>KW.profile&&r.id===KW.profile.id)){
    alertCityFull(key);return;
  }
  setLoading('Entering '+CITIES[key].name+'…');
  const recoveryAtEnter=cityRecovery(key);
  const session={key,role:null,seed:citySeed(key),buildings:[],players:new Map(),army:[],
    projs:[],beams:[],events:[],joinOrder:[],me:null,time:0,snapT:0,standbyT:0,armyT:0,
    reportT:0,shake:0,camYaw:0,camPos:null,hitStop:0,localCds:{},deadHandled:false,armySeq:0,
    recoveryAtEnter,welcomed:false};
  CS=session;
  const handlers={
    onStatus(txt){showToast(txt,4200);},
    onJoin(profile){hostAddGuest(profile);},
    onInput(id,input){const p=CS&&CS.players.get(id);if(p)p.input=input;},
    onAction(id,action){if(CS&&CS.role==='host')hostAction(id,action);},
    onLeave(id){hostRemovePlayer(id,'left');},
    onWelcome(data){guestWelcome(data);},
    onFull(){
      const k=CS?CS.key:KW.selectedCity;
      setLoading(null);CS=null;
      CityLink.leave(null); /* drop the link, back to the globe, no hang */
      alertCityFull(k);
    },
    onSnapshot(msg){guestSnapshot(msg);},
    onEvent(msg){guestEvent(msg);},
    onBecomeHost(state){becomeCityHost(state);}
  };
  let res;
  try{res=await CityLink.enter(key,KW.profile,handlers);}
  catch(e){res={role:'failed'};}
  if(!CS)return; /* full */
  if(res.role==='failed'){
    CS=null;setLoading(null);
    $('net-status').textContent='Could not reach that city. Check your connection and try again.';
    return;
  }
  if(res.role==='host'){
    session.role='host';
    try{startCityScene(key,session.seed,{standingFrac:recoveryAtEnter/100});}
    catch(e){CS=null;setLoading(null);
      $('net-status').textContent='That city failed to build. Please try again.';
      return;}
    const spawn=CITIES[key].spawn;
    session.me=makePlayerEntity(Presence.publicProfile(),spawn.x,spawn.y);
    session.players.set(session.me.id,session.me);
    session.joinOrder=[session.me.id];
    CityLink.joinOrder=session.joinOrder;
    ensurePlayerModel(session.me);
    finishEnterCity(res.offline?'Offline solo city — you are the host 👑':'You are the city host 👑');
    reportCityState(1,KW.profile.name,false);
  }
  /* guest: wait for welcome (guestWelcome finishes entry) */
}
function alertCityFull(key){
  const name=key&&CITIES[key]?CITIES[key].name:'That city';
  $('net-status').textContent='🏙️ '+name+' is full ('+MAX_CITY_PLAYERS+'/'+
    MAX_CITY_PLAYERS+' kaiju). Try another city!';
  if(key&&CITIES[key])KW.selectedCity=key;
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
  /* snapshot diffs: only newly-dead buildings are broadcast (v1.0.3) */
  CS.deadBroadcast=new Set(CS.buildings.filter(b=>!b.alive).map(b=>b.id));
  if(opts.bHp)for(const id in opts.bHp){
    const b=CS.buildings[+id];
    if(b&&b.alive)b.hp=Math.min(b.maxhp,opts.bHp[id]);
  }
  CS.camYaw=0;CS.camPos=null;CS.shake=0;
}
/* ---- spatial grid over buildings (v1.0.3: 3x city, ~9x buildings).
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
function finishEnterCity(toast){
  setLoading(null);
  $('screen-world').hidden=true;$('screen-city').hidden=false;
  KW.screen='city';
  KW.profile.location=CS.key;
  $('hud-city').textContent=CITIES[CS.key].emoji+' '+CITIES[CS.key].name;
  const sp=KAIJU[KW.profile.species];
  $('btnRoar').querySelector('.btn-face').innerHTML=sp.specialIcon+'<br>'+sp.specialName;
  $('btnBeam').querySelector('.btn-face').innerHTML=
    (KW.profile.species==='gamera'?'🔥<br>FIREBALL':'🔥<br>BEAM')+
    '<span class="hold">HOLD = CHARGE</span>';
  $('btnBeam').style.fontSize=KW.profile.species==='gamera'?'10px':'12px';
  $('hpname').textContent=sp.emoji+' '+KW.profile.name;
  $('chargeHint').classList.remove('gone');
  CS.hintUntil=performance.now()+7000;
  refreshHudDp();refreshHudPlayers();updateHudSub();
  Presence.update();
  if(toast)showToast(toast);
  try{SFX.roar(KW.profile.species,1);}catch(e){}
}
function updateHudSub(){
  if(!CS)return;
  const n=CS.players.size;
  $('hud-sub').textContent='🏙️ '+cityLiveRecovery()+'% · 👥 '+n+'/'+MAX_CITY_PLAYERS+
    (CS.role==='host'?' · 👑 host':'');
}
function refreshHudPlayers(){
  const box=$('hud-players');box.innerHTML='';
  if(!CS)return;
  for(const p of CS.players.values()){
    const row=document.createElement('div');row.className='hud-player';
    const chip=document.createElement('span');chip.className='colour-chip';
    chip.style.background=colourById(p.profile.colour).hex;
    const nm=document.createElement('span');nm.className='pname';
    nm.textContent=(CS.joinOrder[0]===p.id?'👑 ':'')+p.profile.name+' Lv'+levelFromDP(p.dpLive)+(levelFromDP(p.dpLive)>=LEVEL_CAP?' MAX':'');
    const mini=document.createElement('span');mini.className='hp-mini';
    const fill=document.createElement('div');
    fill.style.width=clamp(p.hp/p.maxhp*100,0,100)+'%';
    if(p.hp/p.maxhp<.3)fill.style.background='#ff5252';
    mini.appendChild(fill);
    row.append(chip,nm,mini);box.appendChild(row);
  }
}
/* ---- host side ---- */
function hostAddGuest(profile){
  if(!CS||CS.role!=='host')return;
  if(CS.players.has(profile.id))return;
  if(CS.players.size>=MAX_CITY_PLAYERS){CityLink.rejectGuest(profile.id);return;}
  const spawn=CITIES[CS.key].spawn,idx=CS.players.size;
  const a=idx/MAX_CITY_PLAYERS*Math.PI*2;
  const p=makePlayerEntity(profile,spawn.x+Math.sin(a)*260,spawn.y+Math.cos(a)*260);
  p.heading=Math.atan2(spawn.x-p.x,spawn.y-p.y); /* face the city centre */
  CS.players.set(p.id,p);CS.joinOrder.push(p.id);
  CityLink.joinOrder=CS.joinOrder;
  ensurePlayerModel(p);
  const dead=CS.buildings.filter(b=>!b.alive).map(b=>b.id);
  const bHp={};for(const b of CS.buildings)if(b.alive&&b.hp<b.maxhp)bHp[b.id]=Math.round(b.hp);
  CityLink.sendTo(p.id,{t:'welcome',seed:CS.seed,dead,bHp,joinOrder:CS.joinOrder.slice(),
    players:[...CS.players.values()].map(q=>q.profile),you:p.id});
  showToast('🦖 '+profile.name+' entered the city!');
  CS.events.push({k:'toast',txt:'🦖 '+profile.name+' entered the city!'});
  reportCityState(CS.players.size,KW.profile.name,false);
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
  }
  refreshHudPlayers();updateHudSub();
}
function standbyState(){
  const dead=CS.buildings.filter(b=>!b.alive).map(b=>b.id);
  const bHp={};for(const b of CS.buildings)if(b.alive&&b.hp<b.maxhp)bHp[b.id]=Math.round(b.hp);
  return{dead,bHp,seed:CS.seed,
    players:[...CS.players.values()].map(p=>({profile:p.profile,x:p.x,y:p.y,heading:p.heading,
      hp:p.hp,dpLive:p.dpLive})),
    army:CS.army.map(u=>({kind:u.kind,x:u.x,y:u.y,hp:u.hp,alt:u.alt,vx:u.vx||0,
      dirX:u.dirX,dirY:u.dirY,orbit:u.orbit||0,seed:u.seed||0,dropped:u.dropped||0,
      fireT:u.fireT,stunT:u.stunT||0}))};
}
function becomeCityHost(state){
  if(!CS)return;
  CS.role='host';
  const oldHost=CS.joinOrder[0];
  CS.joinOrder=CS.joinOrder.filter(id=>id!==oldHost);
  if(!CS.joinOrder.includes(KW.profile.id))CS.joinOrder.unshift(KW.profile.id);
  CityLink.joinOrder=CS.joinOrder;
  if(state){
    if(state.dead)for(const id of state.dead){
      const b=CS.buildings[id];
      if(b&&b.alive){b.alive=false;b.hp=0;collapseBuildingVisual(b,true);}
    }
    if(state.bHp)for(const id in state.bHp){const b=CS.buildings[+id];if(b)b.hp=state.bHp[id];}
    if(state.players)for(const sp of state.players){
      const p=CS.players.get(sp.profile.id);
      if(p){p.x=sp.x;p.y=sp.y;p.hp=sp.hp;p.dpLive=sp.dpLive;p.dead=false;}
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
  showToast('👑 You are the new city host!');
  reportCityState(CS.players.size,KW.profile.name,false);
  refreshHudPlayers();updateHudSub();
}
/* ---- guest side ---- */
function guestWelcome(data){
  if(!CS)return;
  CS.role='guest';CS.seed=data.seed;CS.joinOrder=data.joinOrder||[];
  CityLink.joinOrder=CS.joinOrder;
  try{startCityScene(CS.key,data.seed,{deadIds:data.dead||[],bHp:data.bHp});}
  catch(e){const k=CS.key;CS=null;setLoading(null);backToWorld(k);
    $('net-status').textContent='That city failed to build. Please try again.';return;}
  for(const prof of data.players||[]){
    const p=makePlayerEntity(prof,CITIES[CS.key].spawn.x,CITIES[CS.key].spawn.y);
    CS.players.set(p.id,p);ensurePlayerModel(p);
    if(p.id===KW.profile.id)CS.me=p;
  }
  if(!CS.me){
    CS.me=makePlayerEntity(Presence.publicProfile(),CITIES[CS.key].spawn.x,CITIES[CS.key].spawn.y);
    CS.players.set(CS.me.id,CS.me);ensurePlayerModel(CS.me);
  }
  CS.welcomed=true;
  finishEnterCity('Entered '+CITIES[CS.key].name+' — host is '+
    ((CS.players.get(CS.joinOrder[0])||{}).profile||{}).name+' 👑');
}
function guestSnapshot(msg){
  if(!CS||CS.role!=='guest')return;
  CS.joinOrder=msg.joinOrder||CS.joinOrder;
  const seen=new Set();
  for(const sp of msg.players||[]){
    seen.add(sp.id);
    let p=CS.players.get(sp.id);
    if(!p){
      p=makePlayerEntity(sp.profile,sp.x,sp.y);
      CS.players.set(p.id,p);ensurePlayerModel(p);
      if(p.id===KW.profile.id)CS.me=p;
    }
    p.tx=sp.x;p.ty=sp.y;p.heading=sp.h;p.hp=sp.hp;p.maxhp=sp.mhp;
    p.energy=sp.en;p.moving=sp.mov;p.walk=sp.walk;p.dead=sp.dead;p.deadT=sp.deadT||0;
    p.charge=sp.charge||0;p.spinT=sp.spin||0;p.roarT=sp.roar||0;p.liftH=sp.lift||0;
    p.hitT=sp.hit||0;p.hitSide=sp.hitSide||1;p.stompT=sp.stomp||0;
    p.beamOn=!!sp.beam;p.stunT=sp.stun||0;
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
  refreshHudPlayers();updateHudSub();
}
function guestEvent(msg){
  if(!CS)return;
  if(msg.t==='dp'){addDP(msg.amt,msg.reason,msg.x,msg.y);}
  else if(msg.t==='dpLoss'){
    addDP(-msg.amt,'death');
    showBanner('💀 You were killed by '+msg.killerName+'!\n-'+msg.amt+' DP',3600);
    scheduleDeathExit();
  }else if(msg.t==='dpGain'){
    addDP(msg.amt,'kill',CS.me?CS.me.x:null,CS.me?CS.me.y:null);
    showToast('🏆 You killed '+msg.victimName+'! +'+msg.amt+' DP',4200);
  }else if(msg.t==='toast'){showToast(msg.txt);}
}
function playFxEvent(ev){
  if(!CS)return;
  if(ev.k==='boom'){explodeAt(ev.x,ev.h||60,ev.y,ev.big?1.5:.9);
    try{SFX.boom(ev.big);}catch(e){}shakeNear(ev.x,ev.y,ev.big?9:5);}
  else if(ev.k==='stomp'){stompImpact({x:ev.x,y:ev.y},ev.big?1.4:1);
    try{SFX.stomp(ev.big?1:.7);}catch(e){}}
  else if(ev.k==='hit'){
    if(ev.id!==KW.profile.id){ /* own swing already played locally */
      slashFx(ev.x,ev.y,ev.h,ev.species,ev.connected);
      try{SFX.melee(ev.species,ev.connected);}catch(e){}
      if(ev.connected)shakeNear(ev.x,ev.y,5);
    }
  }
  else if(ev.k==='floater'){floater(ev.x,240,ev.y,ev.txt,ev.col||'#ffd23f',24);}
  else if(ev.k==='roar'){try{SFX.roar(ev.species,.9);}catch(e){}
    spawnRing(ev.x,90,ev.y,420,'#ffffff',true);}
  else if(ev.k==='beamSfx'){try{SFX.blast(ev.species,ev.pow||0);}catch(e){}}
  else if(ev.k==='toast'){showToast(ev.txt);}
  else if(ev.k==='dust'){dust(ev.x,ev.y,10,true,30);}
}
/* slash arc + impact burst in front of a HIT swing */
function slashFx(x,y,heading,species,connected){
  const fx=Math.sin(heading),fy=Math.cos(heading),px=-fy,py=fx;
  const cx=x+fx*150,cy=y+fy*150,col=(KAIJU[species]||{}).color||'#ffffff';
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
  setTimeout(()=>{if(CS)leaveCity(true);},3400);
}
/* v1.0.3: kaiju can only leave a city from the edge band of the map.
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
async function leaveCity(fromDeath){
  if(!CS)return false;
  if(!fromDeath&&CS.me&&!atCityEdge(CS.me.x,CS.me.y)){
    const e=nearestEdge(CS.me.x,CS.me.y);
    showToast('🚧 Go to the city edge to leave! Nearest edge: '+e.name+
      ' ('+Math.max(0,Math.round(e.d-EDGE_BAND))+' to go) 🌍',3600);
    try{SFX.pop();}catch(err){}
    return false;
  }
  beamHeld=false;localInput.x=localInput.y=0;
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
  CS=null;
  await CityLink.leave(state);
  backToWorld(leftKey);
  if(fromDeath)showToast('💀 You respawned on the globe. Grow strong, take revenge!',4200);
  return true;
}

/* ---- host simulation ---- */
function awardDP(p,amount,x,y,reason){
  p.dpLive+=amount;
  if(p.id===KW.profile.id)addDP(amount,reason,x,y);
  else CityLink.sendTo(p.id,{t:'dp',amt:amount,x,y,reason});
  CS.events.push({k:'floater',x,y,txt:'+'+amount+' DP',col:'#ffd23f'});
}
function damageBuilding(b,dmg,attackerId){
  if(!b.alive)return;
  b.hp-=dmg;b.shakeT=.3;
  if(b.hp>0)return;
  b.alive=false;b.hp=0;collapseBuildingVisual(b);
  CS.events.push({k:'boom',x:b.x,y:b.y,h:Math.min(160,b.h*.6),big:!!b.landmark});
  const attacker=attackerId?CS.players.get(attackerId):null;
  if(attacker&&!attacker.dead){
    const dp=b.landmark?300:clamp(8+Math.round(b.h/10),8,34); /* v1.0.3: tougher = more DP */
    awardDP(attacker,dp,b.x,b.y,b.landmark?'landmark':'building');
  }
  updateHudSub();
}
function damageArmy(u,dmg,attackerId){
  if(u.hp<=0)return;
  u.hp-=dmg;
  if(u.hp>0)return;
  CS.events.push({k:'boom',x:u.x,y:u.y,h:u.alt||40,big:u.kind==='jet'});
  const attacker=attackerId?CS.players.get(attackerId):null;
  if(attacker&&!attacker.dead){
    const dp=u.kind==='jet'?10:u.kind==='heli'?6:4;
    awardDP(attacker,dp,u.x,u.y,'army');
  }
}
function damagePlayer(p,dmg,attackerId,srcX,srcY){
  if(p.dead||CS.role!=='host')return;
  if(p.profile.species==='gamera'&&srcX!=null){
    /* shell guard: 15% less from behind */
    const fx=Math.sin(p.heading),fy=Math.cos(p.heading);
    const dx=srcX-p.x,dy=srcY-p.y,d=Math.hypot(dx,dy)||1;
    if((dx*fx+dy*fy)/d<-.25)dmg*=.85;
  }
  if(p.charging&&dmg>=38)cancelCharge(p,true); /* a big hit breaks a charge */
  p.hp-=dmg;p.lastHurt=CS.time;
  if(attackerId&&attackerId!==p.id)p.lastAttacker=attackerId;
  if(p.id===KW.profile.id){try{SFX.hurt(p.profile.species);}catch(e){}addShake(3);}
  if(p.hp<=0)killPlayer(p,attackerId);
}
function killPlayer(victim,attackerId){
  victim.hp=0;victim.dead=true;victim.deadT=0;
  victim.beamOn=false;victim.beams=[];cancelCharge(victim,false);
  victim.blastT=0;victim.spinT=0;victim.hitT=0;
  const killer=attackerId&&attackerId!==victim.id?CS.players.get(attackerId):null;
  const loss=deathLoss(victim.dpLive);
  victim.dpLive-=loss;
  CS.events.push({k:'roar',x:victim.x,y:victim.y,species:victim.profile.species});
  CS.events.push({k:'toast',txt:'💀 '+victim.profile.name+' was killed'+
    (killer?' by '+killer.profile.name:' by the army')+'! (-'+loss+' DP)'});
  if(victim.id===KW.profile.id){
    addDP(-loss,'death');
    showBanner('💀 You were killed'+(killer?' by '+killer.profile.name:'')+'!\n-'+loss+' DP',3600);
    scheduleDeathExit();
  }else{
    CityLink.sendTo(victim.id,{t:'dpLoss',amt:loss,killerName:killer?killer.profile.name:'the army'});
  }
  if(killer&&loss>0){
    killer.dpLive+=loss;
    if(killer.id===KW.profile.id){
      addDP(loss,'kill',killer.x,killer.y);
      showToast('🏆 You killed '+victim.profile.name+'! +'+loss+' DP',4200);
    }else CityLink.sendTo(killer.id,{t:'dpGain',amt:loss,victimName:victim.profile.name});
  }
  refreshHudPlayers();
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
    if(Math.hypot(p.x-cx,p.y-cy)<radius+70){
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
  if(d<78)return true; /* point blank always connects */
  const fx=Math.sin(p.heading),fy=Math.cos(p.heading);
  return (dx*fx+dy*fy)/d>.18;
}
function hostHit(p,id){
  const cfg=KAIJU[p.profile.species];
  const dmgMul=dmgMulForLevel(levelFromDP(p.dpLive));
  p.cds.hit=HIT_CD;p.hitT=HIT_DUR;p.hitSide=-(p.hitSide||1);
  const fx=Math.sin(p.heading),fy=Math.cos(p.heading);
  const cx=p.x+fx*150,cy=p.y+fy*150;
  let connected=false;
  /* kaiju: full HIT damage + knockback */
  for(const q of CS.players.values()){
    if(q.id===id||q.dead)continue;
    if(inHitArc(p,q.x,q.y,285)){
      connected=true;
      damagePlayer(q,HIT_DMG*dmgMul,id,p.x,p.y);
      q.kx=(q.kx||0)+fx*430;q.ky=(q.ky||0)+fy*430;
      q.stunT=Math.max(q.stunT||0,.32);
    }
  }
  /* army incl. flying jets/helis: swatted out of the sky */
  for(const u of CS.army){
    if(u.hp<=0)continue;
    const range=u.kind==='tank'?285:330; /* long reach up at flyers */
    if(inHitArc(p,u.x,u.y,range)){
      connected=true;
      if(u.kind!=='tank'){u.stunT=Math.max(u.stunT||0,2.2);u.vx=(u.vx||0)+fx*260;}
      damageArmy(u,HIT_DMG*dmgMul,id);
    }
  }
  /* buildings/landmarks: only a scratch (HIT_BUILD_DMG) */
  for(const b of buildingsNear(p.x,p.y,390)){
    if(!b.alive)continue;
    if(inHitArc(p,b.x,b.y,275+Math.max(b.w,b.d)*.4)){
      damageBuilding(b,HIT_BUILD_DMG*dmgMul,id);
      if(Math.hypot(b.x-cx,b.y-cy)<230)connected=true;
    }
  }
  CS.events.push({k:'hit',id,x:p.x,y:p.y,h:+p.heading.toFixed(3),
    species:p.profile.species,connected});
  slashFx(p.x,p.y,p.heading,p.profile.species,connected);
  try{SFX.melee(p.profile.species,connected);}catch(e){}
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
  try{SFX.beamStart(p.profile.species);}catch(e){}
  return true;
}
function cancelCharge(p,interrupted){
  if(!p.charging)return;
  const pow=chargePowOf(p);
  p.charging=false;p.chargeT=0;p.charge=0;
  if(interrupted&&pow>.08){
    p.energy=Math.max(0,p.energy-pow*100*.3);
    floater(p.x,340,p.y,'💥 CHARGE BROKEN!','#ff8a80',24);
    burst(p.x,150,p.y,26,[KAIJU[p.profile.species].beamColor,'#ffffff'],300,.7,220);
  }
}
function releaseCharge(p,id){
  if(!p.charging)return;
  let pow=Math.max(chargePowOf(p),.12); /* even a tap is a real blast */
  p.charging=false;p.chargeT=0;p.charge=0;
  const cost=clamp(Math.round(pow*100),BEAM_MIN_COST,100);
  p.energy=Math.max(0,p.energy-cost);
  p.enDelay=.55;
  const cfg=KAIJU[p.profile.species],dmgMul=dmgMulForLevel(levelFromDP(p.dpLive));
  const fx=Math.sin(p.heading),fy=Math.cos(p.heading);
  CS.events.push({k:'beamSfx',species:p.profile.species,pow});
  try{SFX.blast(p.profile.species,pow);}catch(e){}
  shakeNear(p.x,p.y,3+pow*11);
  if(pow>=.67)floater(p.x,350,p.y,pow>=.99?'🌟 FULL BLAST!':'⚡ Lv3 BLAST!',cfg.color,30);
  spawnRing(p.x,120,p.y,150+pow*230,cfg.beamColor,true);
  burst(p.x+fx*70,140,p.y+fy*70,Math.round(16+pow*40),
    [cfg.beamColor,'#ffffff','#ffb74d'],320+pow*220,.7,240);
  if(p.profile.species==='gamera'){
    p.roarT=Math.max(p.roarT,.35);
    CS.projs.push({kind:'fireball',friendly:true,owner:id,
      x:p.x+fx*62,y:p.y+fy*62,h:150,vx:fx*(505+175*pow),vy:fy*(505+175*pow),
      vh:100+70*pow,t:0,pow,dmg:(95+335*pow)*dmgMul,splash:122+155*pow,
      id:'pr'+(++CS.armySeq)});
    return;
  }
  p.blastPow=pow;p.blastT=.30+pow*.78;p.beamOn=true;p.beamTick=0;
}
/* one tick of a sustained beam blast (Rampage beamHitTest, corridor form) */
function tickBeam(p,id,dt){
  const cfg=KAIJU[p.profile.species],pow=p.blastPow||0;
  const dmgMul=dmgMulForLevel(levelFromDP(p.dpLive));
  const range=520+pow*350,width=(52+pow*95)*(cfg.beamScale||1);
  const fx=Math.sin(p.heading),fy=Math.cos(p.heading);
  const dmg=cfg.beamDmg*(.92+pow*2.55)*dmgMul*dt;
  let endD=range;
  for(const b of buildingsNear(p.x+fx*range/2,p.y+fy*range/2,range/2+170)){
    if(!b.alive)continue;
    const dx=b.x-p.x,dy=b.y-p.y,along=dx*fx+dy*fy;
    if(along<0||along>range)continue;
    if(Math.abs(dx*fy-dy*fx)<width*.62+Math.max(b.w,b.d)*.5){
      damageBuilding(b,dmg,id);
      endD=Math.min(endD,along+70);
    }
  }
  for(const u of CS.army){
    if(u.hp<=0)continue;
    const dx=u.x-p.x,dy=u.y-p.y,along=dx*fx+dy*fy;
    if(along>0&&along<range&&Math.abs(dx*fy-dy*fx)<width*.62+50){
      damageArmy(u,dmg*1.15,id);endD=Math.min(endD,along+60);
    }
  }
  for(const q of CS.players.values()){
    if(q.id===id||q.dead)continue;
    const dx=q.x-p.x,dy=q.y-p.y,along=dx*fx+dy*fy;
    if(along>0&&along<range&&Math.abs(dx*fy-dy*fx)<width*.62+75){
      damagePlayer(q,dmg,id,p.x,p.y);endD=Math.min(endD,along+60);
    }
  }
  const ex=p.x+fx*endD,ey=p.y+fy*endD,px=-fy,py=fx;
  const beams=[];
  if(p.profile.species==='ghidorah'){
    for(const off of[-52,0,52])beams.push({kind:'ghidorah',main:off===0,pow,
      x1:p.x+fx*56+px*off,h1:off===0?228:196,z1:p.y+fy*56+py*off,
      x2:ex+px*off*.5,h2:76,z2:ey+py*off*.5,until:CS.time+.12});
  }else if(p.profile.species==='mecha'){
    beams.push({kind:'mecha',main:true,pow,x1:p.x+fx*52,h1:104*cfg.scale,z1:p.y+fy*52,
      x2:ex,h2:76,z2:ey,until:CS.time+.12});
    for(const sx of[-1,1])beams.push({kind:'mecha',main:false,pow,
      x1:p.x+px*20*sx+fx*44,h1:184*cfg.scale,z1:p.y+py*20*sx+fy*44,
      x2:ex+px*36*sx,h2:96,z2:ey+py*36*sx,until:CS.time+.12});
  }else{
    beams.push({kind:p.profile.species,main:true,pow,
      x1:p.x+fx*56,h1:150,z1:p.y+fy*56,x2:ex,h2:80,z2:ey,until:CS.time+.12});
  }
  p.beams=beams;
  burst(ex,84,ey,Math.round((6+pow*13)*(cfg.beamScale||1)),
    [cfg.beamColor,'#ffffff','#ffb74d','#ff7043'],300+pow*240,.65,240);
  fireP(ex,70,ey,Math.round((3+pow*7)*(cfg.beamScale||1)));
}
function hostAction(id,action){
  if(!CS||CS.role!=='host'||!action)return;
  const p=CS.players.get(id);
  if(!p||p.dead||p.stunT>0||p.liftT>0)return;
  const cfg=KAIJU[p.profile.species];
  const dmgMul=dmgMulForLevel(levelFromDP(p.dpLive));
  if(action.k==='stomp'&&p.cds.stomp<=0&&p.spinT<=0&&!p.charging){
    /* STOMP: full damage to buildings/landmarks + tanks, only ~15%
       of stomp damage to kaiju, cannot reach flying jets/helis. */
    p.cds.stomp=STOMP_CD;p.stompT=p.profile.species==='gamera'?.45:.32;
    CS.events.push({k:'stomp',x:p.x,y:p.y,big:p.profile.species==='gamera'});
    stompImpact({x:p.x,y:p.y,kind:p.profile.species},p.profile.species==='gamera'?1.28:1);
    shakeNear(p.x,p.y,9);
    for(const b of buildingsNear(p.x,p.y,cfg.stompR+70))
      if(b.alive&&dist2(b.x,b.y,p.x,p.y)<Math.pow(cfg.stompR+b.w*.4,2))
        damageBuilding(b,cfg.stompDmg*dmgMul,id);
    for(const u of CS.army)
      if(u.hp>0&&u.kind==='tank'&&dist2(u.x,u.y,p.x,p.y)<cfg.stompR*cfg.stompR)
        damageArmy(u,90*dmgMul,id);
    for(const q of CS.players.values()){
      if(q.id===id||q.dead)continue;
      const d=Math.hypot(q.x-p.x,q.y-p.y);
      if(d<cfg.stompR+55){
        damagePlayer(q,cfg.stompDmg*.15*dmgMul,id,p.x,p.y);
        const inv=1/Math.max(1,d);
        q.kx=(q.kx||0)+(q.x-p.x)*inv*300;q.ky=(q.ky||0)+(q.y-p.y)*inv*300;
      }
    }
  }else if(action.k==='hit'&&p.cds.hit<=0&&p.spinT<=0){
    hostHit(p,id);
  }else if(action.k==='special'&&p.cds.special<=0&&p.spinT<=0&&!p.charging){
    if(p.profile.species==='godzilla'){
      p.cds.special=cfg.specialCd;p.roarT=.8;
      CS.events.push({k:'roar',x:p.x,y:p.y,species:'godzilla'});
      try{SFX.roar('godzilla',1);}catch(e){}
      shakeNear(p.x,p.y,11);
      spawnRing(p.x,120,p.y,365,'#7fc4ff',true,0);
      spawnRing(p.x,4,p.y,435,'#ffffff',false,.13);
      spawnRing(p.x,4,p.y,520,'#dff4ff',false,.27);
      floater(p.x,290,p.y,'ROAAAR! 📣','#8fd0ff',30);
      for(const u of CS.army)
        if(u.hp>0&&dist2(u.x,u.y,p.x,p.y)<360*360){u.stunT=2.6;damageArmy(u,26*dmgMul,id);}
      for(const b of buildingsNear(p.x,p.y,270))
        if(b.alive&&dist2(b.x,b.y,p.x,p.y)<260*260)damageBuilding(b,20*dmgMul,id);
      for(const q of CS.players.values()){
        if(q.id===id||q.dead)continue;
        const d=Math.hypot(q.x-p.x,q.y-p.y);
        if(d<395){
          damagePlayer(q,55*dmgMul,id,p.x,p.y);
          q.stunT=Math.max(q.stunT||0,.9);
          const inv=1/Math.max(1,d);
          q.kx=(q.kx||0)+(q.x-p.x)*inv*380;q.ky=(q.ky||0)+(q.y-p.y)*inv*380;
        }
      }
    }else if(p.profile.species==='ghidorah'){
      const victims=CS.army.filter(u=>u.hp>0&&u.liftT<=0&&dist2(u.x,u.y,p.x,p.y)<500*500);
      let kaijuVictim=null,kd=1e12;
      for(const q of CS.players.values()){
        if(q.id===id||q.dead||q.liftT>0)continue;
        const d=dist2(q.x,q.y,p.x,p.y);
        if(d<500*500&&d<kd){kd=d;kaijuVictim=q;}
      }
      if(!victims.length&&!kaijuVictim){
        if(id===KW.profile.id){floater(p.x,300,p.y,'No enemies in range! 🌀','#ffd54f',22);
          try{SFX.pop();}catch(e){}}
        return;
      }
      p.cds.special=cfg.specialCd;p.roarT=.95;
      CS.events.push({k:'roar',x:p.x,y:p.y,species:'ghidorah'});
      try{SFX.antigrav();}catch(e){}
      shakeNear(p.x,p.y,8);
      spawnRing(p.x,150,p.y,500,'#ffd54f',true);
      spawnRing(p.x,4,p.y,500,'#c88cff',false);
      floater(p.x,330,p.y,'ANTI-GRAVITY! 🌀','#ffd54f',32);
      for(const u of victims){u.liftT=1.38;u.liftBy=id;u.stunT=Math.max(u.stunT||0,2.4);}
      if(kaijuVictim){kaijuVictim.liftT=1.38;kaijuVictim.liftBy=id;
        cancelCharge(kaijuVictim,true);
        floater(kaijuVictim.x,360,kaijuVictim.y,'🌀 LIFTED!','#7fdcff',28);}
    }else if(p.profile.species==='mecha'){
      p.cds.special=cfg.specialCd;p.roarT=.6;
      try{SFX.roar('mecha',.85);}catch(e){}
      shakeNear(p.x,p.y,6);
      floater(p.x,320,p.y,'MISSILE BARRAGE! 🚀','#dfe9ef',30);
      const fx=Math.sin(p.heading),fy=Math.cos(p.heading),px=-fy,py=fx;
      const kaijuT=[...CS.players.values()].filter(q=>q.id!==id&&!q.dead)
        .sort((a,b)=>dist2(a.x,a.y,p.x,p.y)-dist2(b.x,b.y,p.x,p.y));
      const armyT=CS.army.filter(u=>u.hp>0)
        .sort((a,b)=>dist2(a.x,a.y,p.x,p.y)-dist2(b.x,b.y,p.x,p.y));
      const bT=buildingsNear(p.x,p.y,1600).filter(b=>b.alive)
        .sort((a,b)=>dist2(a.x,a.y,p.x,p.y)-dist2(b.x,b.y,p.x,p.y));
      for(let i=0;i<8;i++){
        const side=i%2?1:-1;
        CS.projs.push({kind:'missile',friendly:true,owner:id,t:0,delay:i*.09,
          x:p.x+px*62*side+fx*18,y:p.y+py*62*side+fy*18,h:158,
          vx:px*120*side+fx*70,vy:py*120*side+fy*70,vh:360,
          dmg:78*dmgMul,id:'pr'+(++CS.armySeq),
          targetId:kaijuT.length?kaijuT[i%kaijuT.length].id:null,
          targetArmyId:(!kaijuT.length&&armyT.length)?armyT[i%armyT.length].id:null,
          targetBId:(!kaijuT.length&&!armyT.length&&bT.length)?bT[i%bT.length].id:null});
      }
      CS.events.push({k:'beamSfx',species:'mecha',pow:.4});
    }else if(p.profile.species==='gamera'){
      p.cds.special=cfg.specialCd;p.spinT=3;p.jetHitCd=0;
      cancelCharge(p,false);
      CS.events.push({k:'roar',x:p.x,y:p.y,species:'gamera'});
      try{SFX.roar('gamera',.9);SFX.jetSpin();}catch(e){}
      shakeNear(p.x,p.y,9);
      floater(p.x,340,p.y,'🌀 JET SPIN!','#ffb74d',32);
      spawnRing(p.x,4,p.y,240,'#ff8a3c',false);
    }
  }
}
/* Army exactly as Kaiju Rampage: tanks keep their distance and shell you,
   helis orbit and fire homing missiles, jets make straight bombing passes
   at 580 u/s and leave. Enemy HP/damage are Rampage values. */
function spawnArmyUnit(kind,x,y,hp){
  const maxhp=kind==='jet'?45:kind==='heli'?60:70;
  const u={id:'a'+(++CS.armySeq),kind,x,y,tx:x,ty:y,heading:0,dirX:1,dirY:0,vx:0,
    hp:hp==null?maxhp:hp,maxhp,alt:kind==='tank'?0:kind==='heli'?205:285,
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
  const city=CITIES[CS.key];
  let x=tgt.x+700,y=tgt.y;
  for(let i=0;i<14;i++){
    const ang=rnd(0,Math.PI*2),d=rnd(640,840);
    x=clamp(tgt.x+Math.cos(ang)*d,80,WORLD.w-80);
    y=clamp(tgt.y+Math.sin(ang)*d,120,WORLD.h-60);
    if(typeof inLand!=='function'||inLand(city,x,y))break;
  }
  const u=spawnArmyUnit('tank',x,y);u.fireT=rnd(.8,2);
}
function spawnHeli(tgt){
  tgt=tgt||randomAlivePlayer();if(!tgt)return;
  const ang=rnd(0,Math.PI*2);
  const u=spawnArmyUnit('heli',
    clamp(tgt.x+Math.cos(ang)*720,80,WORLD.w-80),
    clamp(tgt.y+Math.sin(ang)*520,140,WORLD.h-80));
  u.fireT=rnd(1,2.4);
}
function spawnJet(tgt){
  tgt=tgt||randomAlivePlayer();if(!tgt)return;
  const fromLeft=Math.random()<.5;
  const y=clamp(tgt.y+rnd(-280,280),150,WORLD.h-120);
  const u=spawnArmyUnit('jet',fromLeft?tgt.x-980:tgt.x+980,y);
  u.vx=fromLeft?580:-580;u.dirX=fromLeft?1:-1;u.dirY=0;u.fireT=.5;u.dropped=0;
  try{SFX.jet();}catch(e){}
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
function hostSim(dtReal){
  if(CS.hitStop>0){CS.hitStop-=dtReal;dtReal*=.35;}
  const dt=dtReal;
  CS.time+=dt;
  /* players */
  const players=[...CS.players.values()];
  for(const p of players){
    for(const k in p.cds)p.cds[k]=Math.max(0,p.cds[k]-dt);
    p.roarT=Math.max(0,p.roarT-dt);
    p.stompT=Math.max(0,p.stompT-dt);
    p.hitT=Math.max(0,p.hitT-dt);
    p.stunT=Math.max(0,(p.stunT||0)-dt);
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
      const u=clamp(1-p.liftT/1.38,0,1);
      p.liftH=u<.72?270*(1-Math.pow(1-u/.72,3)):270*(1-(u-.72)/.28);
      p.moving=false;cancelCharge(p,false);
      if(p.liftT<=0){
        p.liftH=0;p.stunT=Math.max(p.stunT,1);
        CS.events.push({k:'boom',x:p.x,y:p.y,h:50,big:true});
        explodeAt(p.x,50,p.y,1.45);dust(p.x,p.y,30,true,14);
        spawnRing(p.x,4,p.y,280,'#38bfff',false);
        shakeNear(p.x,p.y,16);
        try{SFX.slam();SFX.boom(false);}catch(e){}
        floater(p.x,320,p.y,'SMASH! 💥','#7fdcff',30);
        for(const b of buildingsNear(p.x,p.y,215))
          if(b.alive&&dist2(b.x,b.y,p.x,p.y)<205*205)
            damageBuilding(b,75,p.liftBy);
        damagePlayer(p,120*dmgMulForLevel(levelFromDP((CS.players.get(p.liftBy)||p).dpLive)),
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
    const cfg=KAIJU[p.profile.species];
    if(p.moving){
      const targetHeading=Math.atan2(mv.vx,mv.vz);
      p.heading=angLerp(p.heading,targetHeading,dt*(p.spinT>0?4.2:8));
      const sp=(p.spinT>0?465:cfg.speed)*(p.charging?.38:(p.blastT>0?.5:1))*Math.min(1,mv.mag);
      p.x=clamp(p.x+mv.vx*sp*dt,60,WORLD.w-60);
      p.y=clamp(p.y+mv.vz*sp*dt,80,WORLD.h-50);
      p.walk+=dt*7.4;
      if(p.id===KW.profile.id)
        CS.camYaw=angLerp(CS.camYaw,p.heading,dt*(REDUCED?.5:1.05));
      p.stepT-=dt;
      if(p.stepT<=0){
        p.stepT=.42;
        if(p.spinT<=0&&Math.hypot(p.x-CS.me.x,p.y-CS.me.y)<760)
          try{SFX.stomp(.5);}catch(e){}
        dust(p.x,p.y,3,false,8);
        if(p.id===KW.profile.id)addShake(p.spinT>0?.7:1.6);
      }
      if(Math.random()<dt*8)dust(p.x+rnd(-30,30),p.y+rnd(-30,30),1,false,8);
      /* crush buildings by walking into them (Rampage numbers) */
      for(const b of buildingsNear(p.x,p.y,180)){
        if(!b.alive)continue;
        b.crushCd=(b.crushCd||0)-dt;
        if(Math.abs(b.x-p.x)<b.w*.55+38&&Math.abs(b.y-p.y)<b.d*.6+34&&b.crushCd<=0){
          b.crushCd=.28;
          damageBuilding(b,36,p.id);
          if(p.id===KW.profile.id){addShake(3.5);try{SFX.crumble();}catch(e){}}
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
          if(b.alive&&dist2(b.x,b.y,p.x,p.y)<150*150)damageBuilding(b,44*dmgMul,p.id);
        for(const u of CS.army)
          if(u.hp>0&&dist2(u.x,u.y,p.x,p.y)<145*145)damageArmy(u,74*dmgMul,p.id);
        for(const q of players){
          if(q.id===p.id||q.dead)continue;
          if(dist2(q.x,q.y,p.x,p.y)<150*150){
            damagePlayer(q,66*dmgMul,p.id,p.x,p.y);
            const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||1;
            q.kx=(q.kx||0)+dx/d*340;q.ky=(q.ky||0)+dy/d*340;
          }
        }
      }
      if(p.spinT<=0){p.spinT=0;p.stunT=Math.max(p.stunT,.95);p.roarT=.5;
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
        try{SFX.chargeTier(tier);}catch(e){}
        floater(p.x,345,p.y,'⚡ '+TIER_LABEL[tier],tier===4?'#ffd23f':cfg.color,tier===4?30:24);
        spawnRing(p.x,4,p.y,150+tier*45,cfg.beamColor,false);
      }
      p.chargeSndT=(p.chargeSndT||0)-dt;
      if(p.chargeSndT<=0){p.chargeSndT=.13;
        if(Math.hypot(p.x-CS.me.x,p.y-CS.me.y)<860)
          try{SFX.chargeLoop(p.profile.species,pow);}catch(e){}}
      if(Math.random()<dt*(26+pow*46)){
        const ang=rnd(0,Math.PI*2),rr=rnd(105,165);
        spawnP(p.x+Math.cos(ang)*rr,rnd(50,190),p.y+Math.sin(ang)*rr,
          -Math.cos(ang)*230,rnd(-16,42),-Math.sin(ang)*230,rnd(.32,.55),
          [cfg.beamColor,'#ffffff','#ffd54f'][irnd(0,2)],-40,false);
      }
    }else p.charge=p.blastT>0?p.blastPow*.6:0;
    if(p.blastT>0){
      p.blastT-=dt;p.beamOn=true;
      tickBeam(p,p.id,dt);
      p.beamTick=(p.beamTick||0)-dt;
      if(p.beamTick<=0){p.beamTick=.09;
        if(Math.hypot(p.x-CS.me.x,p.y-CS.me.y)<860)
          try{SFX.beamLoop(p.profile.species);}catch(e){}}
      if(p.blastT<=0){p.blastT=0;p.beamOn=false;p.beams=[];p.blastPow=0;}
    }else{p.beamOn=false;p.beams=[];}
    if(!p.charging&&p.blastT<=0&&p.enDelay<=0)
      p.energy=Math.min(100,p.energy+15*dt); /* ~7s refill, as Rampage */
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
  const want={tank:3+CS.players.size,heli:2+Math.ceil(CS.players.size/2)};
  if(CS.armyT<=0){
    CS.armyT=2.2;
    for(const kind of['tank','heli']){
      const n=CS.army.filter(u=>u.kind===kind&&u.hp>0).length;
      if(n<want[kind]){if(kind==='tank')spawnTank();else spawnHeli();}
    }
  }
  CS.jetT=(CS.jetT==null?5:CS.jetT)-dt;
  if(CS.jetT<=0){
    CS.jetT=rnd(8,13);
    spawnJet();
    if(CS.players.size>=3&&Math.random()<.5)spawnJet();
  }
  /* army behaviour: each hunts the nearest living kaiju */
  for(let i=CS.army.length-1;i>=0;i--){
    const u=CS.army[i];
    if(u.hp<=0){removeArmyModel(u);CS.army.splice(i,1);continue;}
    if(u.liftT>0){
      u.liftT-=dt;
      const t=clamp(1-u.liftT/1.38,0,1);
      const peak=Math.min(440,(u.kind==='tank'?0:u.alt)+320);
      u.liftH=t<.72?peak*(1-Math.pow(1-t/.72,3)):peak*(1-(t-.72)/.28);
      if(u.liftT<=0){
        u.liftH=0;u.stunT=Math.max(u.stunT||0,1.6);
        CS.events.push({k:'boom',x:u.x,y:u.y,h:42,big:true});
        explodeAt(u.x,42,u.y,1.3);dust(u.x,u.y,22,true,14);
        spawnRing(u.x,4,u.y,230,'#ffd54f',false);
        shakeNear(u.x,u.y,13);
        try{SFX.slam();SFX.boom(false);}catch(e){}
        floater(u.x,150,u.y,'SMASH! 💥','#ffd54f',24);
        for(const b of buildingsNear(u.x,u.y,205))
          if(b.alive&&dist2(b.x,b.y,u.x,u.y)<195*195)damageBuilding(b,82,u.liftBy);
        damageArmy(u,92,u.liftBy);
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
      u.dirX=dx/d;u.dirY=dy/d;
      if(u.stunT<=0&&d>310){u.x+=dx/d*76*dt;u.y+=dy/d*76*dt;}
      else if(u.stunT<=0&&d<215){u.x-=dx/d*42*dt;u.y-=dy/d*42*dt;}
      u.fireT-=dt;
      if(u.fireT<=0&&u.stunT<=0&&d<580){
        u.fireT=rnd(1.7,2.7);
        CS.projs.push({kind:'shell',friendly:false,owner:null,targetId:target.id,
          x:u.x+dx/d*44,y:u.y+dy/d*44,h:52,vx:dx/d*460,vy:dy/d*460,vh:64,
          dmg:11,t:0,id:'pr'+(++CS.armySeq)});
        try{SFX.shoot();}catch(e){}
        burst(u.x+dx/d*44,52,u.y+dy/d*44,4,['#ffd54f','#ffffff'],130,.3,60);
      }
    }else if(u.kind==='heli'){
      u.orbit+=dt*.55;
      u.dirX=dx/d;u.dirY=dy/d;
      if(u.stunT<=0){
        const tx=target.x+Math.cos(u.orbit)*340,ty=target.y+Math.sin(u.orbit)*250;
        u.x+=(tx-u.x)*Math.min(1,dt*1.4);
        u.y+=(ty-u.y)*Math.min(1,dt*1.4);
        u.alt=205+Math.sin(CS.time*2.4+u.seed)*14;
      }else u.alt=Math.max(120,u.alt-40*dt);
      u.fireT-=dt;
      if(u.fireT<=0&&u.stunT<=0&&d<640){
        u.fireT=rnd(2.2,3.4);
        CS.projs.push({kind:'missile',friendly:false,owner:null,home:true,
          targetId:target.id,x:u.x,y:u.y,h:u.alt-16,
          vx:dx/d*260,vy:dy/d*260,vh:-30,dmg:15,t:0,id:'pr'+(++CS.armySeq)});
        try{SFX.missile();}catch(e){}
      }
    }else if(u.kind==='jet'){
      /* straight bombing pass, exactly as Rampage: no orbiting, no turning */
      u.x+=u.vx*dt;
      if(u.stunT>0){u.alt-=130*dt;
        if(u.alt<26){damageArmy(u,999,null);continue;}}
      u.dirX=u.vx>0?1:-1;u.dirY=0;
      u.fireT-=dt;
      if(u.fireT<=0&&Math.abs(u.x-target.x)<310&&u.dropped<2&&u.stunT<=0){
        u.fireT=.45;u.dropped++;
        CS.projs.push({kind:'bomb',friendly:false,owner:null,targetId:target.id,
          x:u.x,y:u.y,h:u.alt-18,vx:u.vx*.34,vy:0,vh:-10,dmg:20,t:0,
          id:'pr'+(++CS.armySeq)});
        try{SFX.missile();}catch(e){}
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
    if(pr.kind==='fireball'){
      pr.vh-=295*dt;
      pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;pr.h+=pr.vh*dt;
      fireP(pr.x,pr.h,pr.y,3);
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
        fireP(pr.x,36,pr.y,34);dust(pr.x,pr.y,14,true,12);
        try{SFX.boom(pr.pow>.55);}catch(e){}
        shakeNear(pr.x,pr.y,7+pr.pow*6);
        for(const b of buildingsNear(pr.x,pr.y,R+10))
          if(b.alive&&dist2(b.x,b.y,pr.x,pr.y)<R*R)
            damageBuilding(b,pr.dmg*(1-Math.hypot(b.x-pr.x,b.y-pr.y)/R*.45),pr.owner);
        for(const u of CS.army)
          if(u.hp>0&&dist2(u.x,u.y,pr.x,pr.y)<R*R&&Math.abs((u.alt||30)-pr.h)<190)
            damageArmy(u,pr.dmg*.9,pr.owner);
        for(const q of players)
          if(q.id!==pr.owner&&!q.dead&&dist2(q.x,q.y,pr.x,pr.y)<(R+18)*(R+18))
            damagePlayer(q,pr.dmg*.62,pr.owner,pr.x,pr.y);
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
        try{SFX.boom(false);}catch(e){}
        shakeNear(pr.x,pr.y,5);
        for(const u of CS.army)
          if(u.hp>0&&dist2(u.x,u.y,pr.x,pr.y)<128*128&&Math.abs((u.alt||36)-pr.h)<150)
            damageArmy(u,pr.dmg,pr.owner);
        for(const b of buildingsNear(pr.x,pr.y,148))
          if(b.alive&&dist2(b.x,b.y,pr.x,pr.y)<138*138)damageBuilding(b,58,pr.owner);
        for(const q of players)
          if(q.id!==pr.owner&&!q.dead&&dist2(q.x,q.y,pr.x,pr.y)<142*142)
            damagePlayer(q,30,pr.owner,pr.x,pr.y);
        CS.projs.splice(i,1);
      }else if(pr.t>4.5)CS.projs.splice(i,1);
    }else if(pr.kind==='missile'&&pr.home){
      const tgt=pr.targetId?CS.players.get(pr.targetId):null;
      if(tgt&&!tgt.dead){
        const dx=tgt.x-pr.x,dy=tgt.y-pr.y,dh=(104+(tgt.liftH||0))-pr.h;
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
        if(dist2(pr.x,pr.y,q.x,q.y)<56*56&&Math.abs(pr.h-(104+(q.liftH||0)))<80){
          damagePlayer(q,pr.dmg,null,pr.x-pr.vx*.1,pr.y-pr.vy*.1);
          burst(pr.x,pr.h,pr.y,18,['#ff7043','#ffd54f'],270,.7,200);
          try{SFX.boom(false);}catch(e){}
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
        if(dist2(pr.x,pr.y,q.x,q.y)<56*56&&Math.abs(pr.h-(104+(q.liftH||0)))<88){
          damagePlayer(q,pr.dmg,null,pr.x-pr.vx*.1,pr.y-pr.vy*.1);
          burst(pr.x,pr.h,pr.y,18,['#ff7043','#ffd54f'],270,.7,200);
          try{SFX.boom(false);}catch(e){}
          shakeNear(pr.x,pr.y,pr.kind==='bomb'?7:4);done=true;break;
        }
      }
      if(!done&&pr.h<=3){
        if(pr.kind==='bomb'){
          CS.events.push({k:'boom',x:pr.x,y:pr.y,h:30,big:false});
          explodeAt(pr.x,30,pr.y,.85);dust(pr.x,pr.y,12,true,12);
          try{SFX.boom(false);}catch(e){}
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
  /* collect beams for render + snapshot */
  CS.beams=[];
  for(const p of players)for(const bm of p.beams||[])CS.beams.push(bm);
  /* broadcast snapshot + standby */
  CS.snapT-=dt;
  if(CS.snapT<=0){
    CS.snapT=.1;
    const bHp={};for(const b of CS.buildings)if(b.alive&&b.hp<b.maxhp)bHp[b.id]=Math.round(b.hp);
    /* dead diff only: guests already applied earlier deaths (v1.0.3) */
    const deadDiff=[];
    for(const b of CS.buildings)if(!b.alive&&!CS.deadBroadcast.has(b.id)){
      CS.deadBroadcast.add(b.id);deadDiff.push(b.id);}
    CityLink.broadcast({t:'snap',joinOrder:CS.joinOrder.slice(),
      players:players.map(p=>({id:p.id,profile:p.profile,
        x:Math.round(p.x),y:Math.round(p.y),h:+p.heading.toFixed(3),
        hp:Math.round(p.hp),mhp:p.maxhp,en:Math.round(p.energy),
        mov:p.moving,walk:+p.walk.toFixed(2),dead:p.dead,deadT:+p.deadT.toFixed(2),
        charge:+(p.charge||0).toFixed(2),spin:+p.spinT.toFixed(2),roar:+p.roarT.toFixed(2),
        hit:+p.hitT.toFixed(2),hitSide:p.hitSide,stomp:+p.stompT.toFixed(2),
        beam:p.beamOn?1:0,stun:+(p.stunT||0).toFixed(2),
        lift:Math.round(p.liftH||0),dp:p.dpLive})),
      army:CS.army.map(u=>({id:u.id,kind:u.kind,x:Math.round(u.x),y:Math.round(u.y),
        h:+u.heading.toFixed(3),hp:Math.round(u.hp),alt:Math.round(u.alt),
        dirX:+u.dirX.toFixed(3),dirY:+u.dirY.toFixed(3),vx:Math.round(u.vx||0),
        stun:+(u.stunT||0).toFixed(2),seed:u.seed||0,lift:Math.round(u.liftH||0)})),
      projs:CS.projs.filter(pr=>!(pr.delay>0)).map(pr=>({kind:pr.kind,friendly:!!pr.friendly,
        x:Math.round(pr.x),y:Math.round(pr.y),h:Math.round(pr.h)})),
      beams:CS.beams,dead:deadDiff,
      bHp,events:CS.events});
    CS.events=[];
    refreshHudPlayers();
  }
  CS.standbyT-=dt;
  if(CS.standbyT<=0){
    CS.standbyT=3;
    const successor=CS.joinOrder[1];
    if(successor)CityLink.sendTo(successor,{t:'standby',state:standbyState(),
      joinOrder:CS.joinOrder.slice()});
  }
  CS.reportT-=dt;
  if(CS.reportT<=0){
    CS.reportT=6;
    reportCityState(CS.players.size,KW.profile.name,false);
    updateHudSub();
  }
}

/* ---- city rendering (host + guest share this) ---- */
const projMeshes=[];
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
      p.roarT=Math.max(0,(p.roarT||0)-dt);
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
      me.charge=clamp(Math.min(CS.guestChargeT/CHARGE_TIME,CS.guestChargeEn/100),0,1);
      if(Math.random()<dt*30){
        const ang=rnd(0,Math.PI*2),rr=rnd(105,165);
        spawnP(me.x+Math.cos(ang)*rr,rnd(50,190),me.y+Math.sin(ang)*rr,
          -Math.cos(ang)*230,rnd(-16,42),-Math.sin(ang)*230,rnd(.32,.55),
          [KAIJU[me.profile.species].beamColor,'#ffffff','#ffd54f'][irnd(0,2)],-40,false);
      }
    }else{CS.guestCharging=false;if(!me.beamOn)me.charge=0;}
  }
  /* player models */
  for(const p of CS.players.values()){
    ensurePlayerModel(p);
    const g=p.model.group;
    const lvl=levelFromDP(p.dpLive);
    g.scale.setScalar(KAIJU[p.profile.species].scale*sizeScaleForLevel(lvl));
    g.position.set(p.x-WORLD.w/2,(p.liftH||0),p.y-WORLD.h/2);
    g.rotation.y=p.heading+((p.liftT>0||(p.liftH||0)>4)?t*6.5:0);
    if(p.dead){
      const c=clamp(p.deadT/1.6,0,1);
      g.rotation.x=-c*1.25;g.rotation.z=c*.5;
      animateKaiju(p.model,t,false,p.walk,{collapse:c,down:c>=1});
    }else{
      g.rotation.x=(p.liftH||0)>4?Math.sin(t*9)*.22:0;g.rotation.z=0;
      animateKaiju(p.model,t,p.moving,p.walk,{
        charge:p.charge||0,roarT:p.roarT||0,stompT:p.stompT||0,
        hitT:p.hitT||0,hitDur:HIT_DUR,hitSide:p.hitSide||1,
        beamOn:!!p.beamOn||(p.charge||0)>0,
        tuck:p.spinT>0?clamp(p.spinT/.35,0,1)*clamp((3-p.spinT)/.35,0,1):0,
        spinAngle:t*11,dizzy:(p.stunT||0)>.4});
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
  });
  /* buildings: distance culling (3x city) + shake + landmark labels.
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
      const near=b.alive&&Math.hypot(b.x-me.x,b.y-me.y)<900;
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
  /* camera follow, exactly as Rampage */
  const portrait=camera.aspect<.85;
  const dist=portrait?820:640,height=portrait?600:452;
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
  camera.lookAt(me.x-WORLD.w/2+fx*96,86+(me.liftH||0)*.6,me.y-WORLD.h/2+fz*96);
  sun.position.set(me.x-WORLD.w/2+820,1250,me.y-WORLD.h/2+430);
  sun.target.position.set(me.x-WORLD.w/2,0,me.y-WORLD.h/2);
  for(const fn of sceneAnims)fn(t,dt);
  updateParticles(dt);updateFloaters(dt);updateRings(dt);
  renderBeams(CS.beams,t);
  updateCityHud(t);
  renderer.render(scene,camera);
}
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
  const pow=charging?(me.charge||0):0,reserved=pow*100;
  const enfill=$('enfill');
  enfill.style.width=Math.max(0,me.energy-reserved)+'%';
  enfill.classList.toggle('full',me.energy>=99.5&&!charging);
  const cf=$('chargefill');
  cf.style.left=Math.max(0,me.energy-reserved)+'%';
  cf.style.width=reserved+'%';
  $('chargeLabel').textContent=charging
    ?('⚡ '+TIER_LABEL[chargeTier(pow)])
    :(me.energy<BEAM_MIN_COST?'charging…':me.energy>=99.5?'FULL!':'');
  const bb=$('btnBeam');
  bb.classList.toggle('charging',charging);
  bb.classList.toggle('empty',!charging&&me.energy<BEAM_MIN_COST);
  /* cooldown sweeps (host authoritative, guest predicted) */
  const now=performance.now()/1000;
  const cdOf=(key,total)=>{
    if(CS.role==='host')return clamp((me.cds[key]||0)/total*100,0,100);
    return clamp(((CS.localCds[key]||0)-now)/total*100,0,100);
  };
  document.querySelector('#btnStomp .cd').style.height=cdOf('stomp',STOMP_CD)+'%';
  document.querySelector('#btnHit .cd').style.height=cdOf('hit',HIT_CD)+'%';
  document.querySelector('#btnRoar .cd').style.height=
    cdOf('special',KAIJU[KW.profile.species].specialCd)+'%';
  document.querySelector('#btnBeam .cd').style.height=
    (100-Math.max(0,me.energy-reserved))+'%';
  if(CS.hintUntil&&performance.now()>CS.hintUntil){
    $('chargeHint').classList.add('gone');CS.hintUntil=0;
  }
  /* edge-leave state + compass to nearest edge (v1.0.3) */
  CS.hudTick=(CS.hudTick||0)+1;
  if(CS.hudTick%5===0){
    const atEdge=atCityEdge(me.x,me.y);
    const lb=$('btn-leave');
    lb.classList.toggle('locked',!atEdge);
    lb.classList.toggle('ready',atEdge);
    lb.title=atEdge?'Leave city':'Go to the city edge to leave';
    lb.innerHTML=(atEdge?'🌍':'🔒')+'<span>Leave</span>';
    const compass=$('edge-compass');
    if(atEdge){
      compass.hidden=false;
      compass.innerHTML='🌍 City edge — you can leave now!';
      if(!CS.edgeToastShown){CS.edgeToastShown=true;
        showToast('🌍 You reached the city edge — tap Leave to go!',3200);}
    }else{
      CS.edgeToastShown=false;
      const e=nearestEdge(me.x,me.y);
      const theta=Math.atan2(e.vx,e.vy);
      const rot=Math.round((CS.camYaw-theta)*180/Math.PI);
      compass.hidden=false;
      compass.innerHTML='<span class="edge-arrow" style="transform:rotate('+rot+'deg)">⬆️</span>'+
        ' Edge '+Math.max(0,Math.round(e.d-EDGE_BAND))+' · leave at the glowing border';
    }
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
  if(!CS||!CS.me||CS.me.dead||KW.screen!=='city')return;
  initAudio();
  /* guest-side prediction: animate + sound now, host confirms damage */
  if(CS.role!=='host'){
    const now=performance.now()/1000,me=CS.me;
    if(action.k==='hit'&&(CS.localCds.hit||0)<=now){
      CS.localCds.hit=now+HIT_CD;
      me.hitT=HIT_DUR;me.hitSide=-(me.hitSide||1);
      slashFx(me.x,me.y,me.heading,me.profile.species,false);
      try{SFX.melee(me.profile.species,false);}catch(e){}
    }else if(action.k==='stomp'&&(CS.localCds.stomp||0)<=now){
      CS.localCds.stomp=now+STOMP_CD;
      me.stompT=me.profile.species==='gamera'?.45:.32;
      stompImpact({x:me.x,y:me.y,kind:me.profile.species},
        me.profile.species==='gamera'?1.28:1);
    }else if(action.k==='special'){
      CS.localCds.special=now+KAIJU[KW.profile.species].specialCd;
      me.roarT=.85;
    }
  }
  if(CS.role==='host')hostAction(KW.profile.id,action);
  else CityLink.sendAction(action);
}
function bindInput(){
  /* title poster: tap anywhere to continue (unlocks audio) */
  $('screen-title').addEventListener('pointerdown',e=>{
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
  /* drag to orbit camera (Rampage) */
  const el=renderer.domElement;
  let dragId=null,lastX=0;
  el.addEventListener('pointerdown',e=>{
    if(KW.screen!=='city')return;
    dragId=e.pointerId;lastX=e.clientX;initAudio();
  });
  el.addEventListener('pointermove',e=>{
    if(e.pointerId!==dragId||!CS)return;
    CS.camYaw-=(e.clientX-lastX)*.0052;
    lastX=e.clientX;
  });
  const dragEnd=e=>{if(e.pointerId===dragId)dragId=null;};
  el.addEventListener('pointerup',dragEnd);
  el.addEventListener('pointercancel',dragEnd);
  /* drag to spin the globe side to side (yaw + inertia, slight tilt) */
  const mapBox=$('map-box');
  let globeDrag=null;
  mapBox.addEventListener('pointerdown',e=>{
    if(KW.screen!=='world')return;
    if(e.target.closest('.city-pin'))return;
    globeDrag={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()};
    Globe.dragging=true;Globe.targetYaw=null;Globe.targetPitch=null;
    Globe.vel=0;Globe.idle=0;
    try{mapBox.setPointerCapture(e.pointerId);}catch(err){}
    initAudio();e.preventDefault();
  });
  mapBox.addEventListener('pointermove',e=>{
    if(!globeDrag||e.pointerId!==globeDrag.id)return;
    const now=performance.now(),dt=Math.max(1,now-globeDrag.t)/1000;
    const dx=e.clientX-globeDrag.x,dy=e.clientY-globeDrag.y;
    Globe.yaw+=dx*.0052;
    Globe.pitch=clamp(Globe.pitch+dy*.0032,-.35,.78);
    Globe.vel=Globe.vel*.55+(dx*.0052/dt)*.45; /* spin inertia on release */
    globeDrag.x=e.clientX;globeDrag.y=e.clientY;globeDrag.t=now;
    Globe.idle=0;
    const hint=$('spin-hint');if(hint)hint.style.opacity='0';
    e.preventDefault();
  });
  const globeDragEnd=e=>{
    if(globeDrag&&e.pointerId===globeDrag.id){
      globeDrag=null;Globe.dragging=false;Globe.idle=0;
      if(Math.abs(Globe.vel)<.12)Globe.vel=0;
      Globe.vel=clamp(Globe.vel,-3.2,3.2);
    }
  };
  mapBox.addEventListener('pointerup',globeDragEnd);
  mapBox.addEventListener('pointercancel',globeDragEnd);
  mapBox.addEventListener('contextmenu',e=>e.preventDefault());
  $('btn-enter').addEventListener('click',()=>{
    initAudio();
    if(KW.selectedCity)enterCity(KW.selectedCity);
  });
  $('btn-leave').addEventListener('click',()=>leaveCity(false));
  bindHold('btnStomp',()=>doAction({k:'stomp'}));
  bindHold('btnHit',()=>doAction({k:'hit'}));
  bindHold('btnRoar',()=>doAction({k:'special'}));
  bindHold('btnBeam',()=>{
    beamHeld=true;
    if(CS){CS.hintUntil=0;$('chargeHint').classList.add('gone');}
  },()=>{beamHeld=false;});
  addEventListener('keydown',e=>{
    if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))
      e.preventDefault();
    keys[e.key.toLowerCase()]=true;
    if(KW.screen==='title'&&(e.key==='Enter'||e.key===' ')){continueFromTitle();return;}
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
  $('btn-sound').addEventListener('click',()=>{
    KW.muted=!KW.muted;muted=KW.muted;
    if(master)master.gain.value=KW.muted?0:.9;
    $('btn-sound').textContent=KW.muted?'🔇':'🔊';
  });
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

/* ================= MAIN LOOP / INIT ================= */
let lastT=performance.now(),worldTickT=0,presencePosT=0;
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-lastT)/1000);lastT=now;
  const t=now/1000;
  const kv=keyboardVec();
  if(KW.screen==='city'&&CS){
    if(kv.x||kv.y){localInput.x=kv.x;localInput.y=kv.y;CS.kbMove=true;}
    else if(CS.kbMove){localInput.x=localInput.y=0;CS.kbMove=false;}
    if(keys['q'])CS.camYaw+=dt*1.9;
    if(keys['e'])CS.camYaw-=dt*1.9;
    if(keys['j'])beamHeld=true;
    else if(CS.kbBeam){beamHeld=false;CS.kbBeam=false;}
    if(keys['j'])CS.kbBeam=true;
  }
  if(KW.screen==='title'){
    renderTitle(dt,t);
  }else if(KW.screen==='world'){
    if(kv.x||kv.y){ /* arrow keys / WASD spin the globe too */
      Globe.yaw+=kv.x*dt*1.7;
      Globe.pitch=clamp(Globe.pitch+kv.y*dt*1.1,-.35,.78);
      Globe.targetYaw=null;Globe.targetPitch=null;Globe.vel=0;Globe.idle=0;
    }
    renderWorldGlobe($('map-box'),dt,t);
    projectPins();
    worldTickT-=dt;
    if(worldTickT<=0){worldTickT=1;refreshPinsAndCities();}
    presencePosT-=dt;
    if(presencePosT<=0){presencePosT=4;Presence.update();}
  }else if(KW.screen==='city'&&CS){
    renderCity(dt,t);
  }
}
buildStartup();
bindInput();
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
  sizeScaleForLevel,hpMulForLevel,dmgMulForLevel,LEVEL_CAP,COLOURS,CITY_KEYS,KW,Presence,CityLink,
  getCS:()=>CS,enterCity,leaveCity,addDP,hostAction,hostHit,moveVector,
  spawnTank,spawnHeli,spawnJet,maxHpFor,localInput,atCityEdge,nearestEdge,
  buildingsNear,WORLD,EDGE_BAND,KAIJU,CITIES,buildWorldData,citySeed,
  setBeamHeld:v=>{beamHeld=!!v;},HIT_DMG,HIT_CD,HIT_BUILD_DMG,KW_VERSION,
  MAX_CITY_PLAYERS,Globe,globeFaceCity,cityOccupants,projectPins,selectCity,
  continueFromTitle,miniKaijuIcon,refreshPinsAndCities,refreshRoster,hostAddGuest,
  alertCityFull,CITY_LATLON,
  setRosterForTest:r=>{KW.roster=r;refreshRoster();refreshPinsAndCities();}};
