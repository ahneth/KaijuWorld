/* Kaiju World v1.0.0 — app.js: startup, world map, city game (host-authoritative) */
"use strict";
const $=id=>document.getElementById(id);
const KW={profile:null,screen:'start',cities:loadCityCache(),roster:[],selectedCity:'hk',
  worldTarget:null,worldJoy:{x:0,y:0},muted:false,createArmed:false,
  selSpecies:'godzilla',selColour:'grey'};
let CS=null; /* city session */
const CITY_MAX_PLAYERS=8;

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
  Presence.update();
}
function refreshMyCard(){
  if(!KW.profile)return;
  const p=KW.profile,prog=levelProgress(p.dp),col=colourById(p.colour);
  document.documentElement.style.setProperty('--my-colour',col.hex);
  $('my-emoji').textContent=KAIJU[p.species].emoji;
  $('my-marker-emoji').textContent=KAIJU[p.species].emoji;
  $('my-name').textContent=p.name;
  $('my-level').textContent='Lv '+prog.level;
  $('my-dp-fill').style.width=(prog.frac*100)+'%';
  $('my-dp-text').textContent=p.dp.toLocaleString()+' DP · '+(prog.need-prog.into).toLocaleString()+' to Lv '+(prog.level+1);
}
function refreshHudDp(){
  if(!KW.profile)return;
  $('hud-level').textContent='Lv '+myLevel();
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
      ' · Level '+levelFromDP(saved.dp)+' · '+saved.dp.toLocaleString()+' DP';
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

/* ================= WORLD MAP ================= */
/* stylised continents, normalised [x,y] polygons */
const CONTINENTS=[
 [[.02,.30],[.06,.20],[.13,.14],[.20,.13],[.25,.17],[.27,.22],[.255,.27],[.27,.32],[.24,.36],[.225,.40],[.20,.44],[.185,.47],[.165,.44],[.145,.42],[.12,.40],[.09,.38],[.05,.36],[.02,.34]], /* N America */
 [[.185,.50],[.225,.48],[.26,.52],[.265,.58],[.24,.66],[.225,.76],[.205,.84],[.19,.78],[.18,.66],[.175,.56]], /* S America */
 [[.30,.16],[.345,.13],[.375,.17],[.36,.24],[.325,.25],[.30,.21]], /* Greenland */
 [[.44,.24],[.455,.19],[.485,.155],[.52,.15],[.545,.19],[.53,.235],[.505,.25],[.49,.285],[.475,.27],[.46,.29],[.45,.27]], /* Europe */
 [[.455,.33],[.50,.31],[.545,.335],[.565,.40],[.55,.50],[.53,.62],[.505,.70],[.485,.66],[.47,.54],[.455,.44]], /* Africa */
 [[.545,.20],[.60,.13],[.70,.10],[.80,.12],[.875,.17],[.885,.23],[.845,.27],[.83,.33],[.80,.36],[.775,.42],[.745,.40],[.72,.46],[.70,.40],[.665,.42],[.64,.36],[.60,.34],[.575,.28],[.555,.25]], /* Asia */
 [[.685,.44],[.715,.44],[.725,.52],[.705,.56],[.69,.50]], /* SE Asia */
 [[.76,.56],[.80,.545],[.845,.57],[.86,.63],[.83,.69],[.785,.685],[.76,.63]], /* Australia */
 [[.845,.30],[.865,.28],[.88,.32],[.865,.37],[.85,.35]], /* Japan */
 [[.452,.225],[.462,.205],[.472,.23],[.46,.25]], /* Britain */
 [[.735,.565],[.775,.555],[.80,.585],[.76,.60]], /* Indonesia */
 [[.885,.72],[.905,.70],[.915,.76],[.895,.79]] /* NZ */
];
function drawWorldMap(){
  const cv=$('world-canvas'),box=$('map-box');
  const w=box.clientWidth,h=box.clientHeight;
  if(!w||!h)return;
  const dpr=Math.min(devicePixelRatio||1,2);
  if(cv.width!==Math.round(w*dpr)){cv.width=w*dpr;cv.height=h*dpr;}
  const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  /* letterbox the 2:1 world inside the box so continents never stretch */
  const mw=Math.min(w,h*2),mh=mw/2,mx=(w-mw)/2,my=(h-mh)/2;
  KW.mapRect={x:mx,y:my,w:mw,h:mh};
  for(const id of['pin-layer','marker-layer']){
    const el=$(id);el.style.left=mx+'px';el.style.top=my+'px';
    el.style.width=mw+'px';el.style.height=mh+'px';el.style.right='auto';el.style.bottom='auto';
  }
  g.save();g.translate(mx,my);
  const ocean=g.createLinearGradient(0,0,0,h);
  ocean.addColorStop(0,'#1e88c7');ocean.addColorStop(1,'#0d4d8f');
  g.fillStyle='#0d3a6e';g.fillRect(-mx,-my,w,h);
  g.fillStyle=ocean;g.fillRect(0,0,mw,mh);
  g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1;
  for(let i=1;i<12;i++){g.beginPath();g.moveTo(mw*i/12,0);g.lineTo(mw*i/12,mh);g.stroke();}
  for(let i=1;i<7;i++){g.beginPath();g.moveTo(0,mh*i/7);g.lineTo(mw,mh*i/7);g.stroke();}
  for(const poly of CONTINENTS){
    g.beginPath();
    poly.forEach((q,i)=>i?g.lineTo(q[0]*mw,q[1]*mh):g.moveTo(q[0]*mw,q[1]*mh));
    g.closePath();
    g.fillStyle='#4caf50';g.fill();
    g.strokeStyle='#f7e3a1';g.lineWidth=2.4;g.stroke();
    g.fillStyle='rgba(255,255,255,.10)';g.fill();
  }
  g.font='900 13px sans-serif';g.fillStyle='rgba(255,255,255,.75)';g.textAlign='center';
  g.fillText('🌍 KAIJU WORLD',mw/2,18);
  g.restore();
}
function cityState(key){return KW.cities[key]||null;}
function cityRecovery(key){return recoveryNow(cityState(key));}
function buildPins(){
  const layer=$('pin-layer');layer.innerHTML='';
  for(const key of CITY_KEYS){
    const pin=CITY_PINS[key],btn=document.createElement('button');
    btn.type='button';btn.className='city-pin pin-'+key;btn.dataset.city=key;
    btn.style.left=(pin.x*100)+'%';btn.style.top=(pin.y*100)+'%';
    btn.setAttribute('aria-label','Select '+CITIES[key].name);
    btn.innerHTML='<span class="pin-name"></span>'+
      '<span class="pin-bar"><span class="pin-fill" style="display:block"></span></span>'+
      '<span class="pin-dot">📍</span>';
    const SHORT={sf:'SF',nyc:'NEW YORK',london:'LONDON',paris:'PARIS',hk:'HONG KONG',tokyo:'TOKYO'};
    btn.querySelector('.pin-name').textContent=SHORT[key];
    btn.addEventListener('click',ev=>{ev.stopPropagation();selectCity(key,true);});
    layer.appendChild(btn);
  }
}
function refreshPinsAndCities(){
  document.querySelectorAll('.city-pin').forEach(btn=>{
    const key=btn.dataset.city,st=cityState(key),rec=Math.round(cityRecovery(key));
    btn.classList.toggle('sel',key===KW.selectedCity);
    btn.querySelector('.pin-fill').style.width=rec+'%';
    const occ=st?st.occupantCount||0:0;
    const SHORT={sf:'SF',nyc:'NEW YORK',london:'LONDON',paris:'PARIS',hk:'HONG KONG',tokyo:'TOKYO'};
    btn.querySelector('.pin-name').textContent=SHORT[key]+' '+rec+'%'+(occ?' 👥'+occ:'');
  });
  const page=$('tab-cities');page.innerHTML='';
  for(const key of CITY_KEYS){
    const st=cityState(key),rec=Math.round(cityRecovery(key)),occ=st?st.occupantCount||0:0;
    const row=document.createElement('button');
    row.type='button';row.className='city-row'+(key===KW.selectedCity?' sel':'');
    const em=document.createElement('span');em.className='cr-emoji';em.textContent=CITIES[key].emoji;
    const main=document.createElement('span');main.className='cr-main';
    const nm=document.createElement('span');nm.className='cr-name';nm.textContent=CITIES[key].name;
    const sub=document.createElement('div');sub.className='cr-sub';
    sub.textContent=occ?('👥 '+occ+' kaiju inside · host '+(st.hostName||'?'))
      :(rec>=100?'Fully rebuilt — fresh city to smash!':'Rebuilding while empty… tap to enter anyway');
    const bar=document.createElement('div');bar.className='cr-bar';
    const fill=document.createElement('div');fill.className='cr-fill';fill.style.width=rec+'%';
    bar.appendChild(fill);main.append(nm,sub,bar);
    const pct=document.createElement('span');pct.className='cr-pct';pct.textContent=rec+'%';
    row.append(em,main,pct);
    row.addEventListener('click',()=>selectCity(key,true));
    page.appendChild(row);
  }
  const enter=$('btn-enter');
  if(KW.selectedCity){
    enter.disabled=false;
    enter.textContent='ENTER '+CITIES[KW.selectedCity].name+' ▶';
  }else enter.disabled=true;
}
function selectCity(key,moveMarker){
  KW.selectedCity=key;
  if(moveMarker)KW.worldTarget={x:CITY_PINS[key].x,y:CITY_PINS[key].y+.035};
  refreshPinsAndCities();
  try{SFX.tick();}catch(e){}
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
  /* other players' markers */
  const layer=$('marker-layer');layer.innerHTML='';
  for(const r of roster){
    if(KW.profile&&r.id===KW.profile.id)continue;
    let pos=null;
    if(r.location&&r.location!=='world'&&CITY_PINS[r.location])pos=CITY_PINS[r.location];
    else if(r.worldPos)pos=r.worldPos;
    if(!pos)continue;
    const m=document.createElement('div');m.className='other-marker';
    m.style.left=(pos.x*100)+'%';m.style.top=(pos.y*100)+'%';
    const em=document.createElement('span');
    em.textContent=KAIJU[r.species]?KAIJU[r.species].emoji:'🦖';
    em.style.textShadow='0 0 8px '+colourById(r.colour).hex;
    const nm=document.createElement('span');nm.className='om-name';nm.textContent=r.name;
    m.append(em,nm);layer.appendChild(m);
  }
}
function updateWorldMarker(dt){
  if(!KW.profile)return;
  const pos=KW.profile.worldPos||{x:.5,y:.52};KW.profile.worldPos=pos;
  const joy=KW.worldJoy;
  if(Math.abs(joy.x)>.08||Math.abs(joy.y)>.08){
    pos.x=clamp(pos.x+joy.x*dt*.16,.015,.985);
    pos.y=clamp(pos.y+joy.y*dt*.16,.03,.97);
    KW.worldTarget=null;
  }else if(KW.worldTarget){
    const dx=KW.worldTarget.x-pos.x,dy=KW.worldTarget.y-pos.y,d=Math.hypot(dx,dy);
    if(d<.004)KW.worldTarget=null;
    else{const step=Math.min(d,dt*.22);pos.x+=dx/d*step;pos.y+=dy/d*step;}
  }
  const mk=$('my-marker'),r=KW.mapRect;
  if(r){mk.style.left=(r.x+pos.x*r.w)+'px';mk.style.top=(r.y+pos.y*r.h)+'px';}
  /* walking near a pin selects it */
  let best=null,bd=1e9;
  for(const key of CITY_KEYS){
    const d=Math.hypot(CITY_PINS[key].x-pos.x,CITY_PINS[key].y-pos.y);
    if(d<bd){bd=d;best=key;}
  }
  if(bd<.055&&best!==KW.selectedCity){KW.selectedCity=best;refreshPinsAndCities();}
}
async function enterWorld(profile){
  KW.profile=profile;selKaiju=profile.species;
  profile.location='world';
  if(!profile.worldPos)profile.worldPos={x:.74,y:.52};
  $('screen-start').hidden=true;$('screen-city').hidden=true;$('screen-world').hidden=false;
  KW.screen='world';
  refreshMyCard();buildPins();drawWorldMap();refreshPinsAndCities();
  KW.roster=[];refreshRoster();
  Presence.start(profile,{
    onRoster(roster){KW.roster=roster;refreshRoster();},
    onCities(cities){KW.cities=cities;refreshPinsAndCities();},
    onStatus(txt){$('net-status').textContent=txt;}
  });
  try{SFX.roar(profile.species,.9);}catch(e){}
}
function backToWorld(){
  KW.profile.location='world';
  $('screen-city').hidden=true;$('screen-world').hidden=false;
  KW.screen='world';
  refreshMyCard();drawWorldMap();refreshPinsAndCities();refreshRoster();
  Presence.update();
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
function makePlayerEntity(profile,x,y){
  const lvl=levelFromDP(profile.dp||0);
  const maxhp=Math.round(KAIJU[profile.species].hp*hpMulForLevel(lvl));
  return{id:profile.id,profile,x,y,tx:x,ty:y,heading:0,hp:maxhp,maxhp,energy:100,
    walk:0,moving:false,dead:false,deadT:0,lastHurt:-99,lastAttacker:null,
    cds:{stomp:0,beam:0,special:0},charge:0,charging:false,spinT:0,roarT:0,stunT:0,
    liftT:0,liftH:0,input:{x:0,y:0},dpLive:profile.dp||0,model:null,ring:null,label:null,hpBar:null};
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
  setLoading('Entering '+CITIES[key].name+'…');
  const recoveryAtEnter=cityRecovery(key);
  const session={key,role:null,seed:citySeed(key),buildings:[],players:new Map(),army:[],
    projs:[],beams:[],events:[],joinOrder:[],me:null,time:0,snapT:0,standbyT:0,armyT:0,
    reportT:0,shake:0,camYaw:0,chargeStart:0,charging:false,deadHandled:false,armySeq:0,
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
      setLoading(null);CS=null;
      alertCityFull();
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
    startCityScene(key,session.seed,{standingFrac:recoveryAtEnter/100});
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
function alertCityFull(){
  $('net-status').textContent='🏙️ That city is full (8 kaiju max). Try another city!';
  try{SFX.tick();}catch(e){}
}
function startCityScene(key,seed,opts){
  opts=opts||{};
  const data=buildScene(key,KW.profile.species,seed,{
    colour:colourById(KW.profile.colour).hex,
    standingFrac:opts.standingFrac,deadIds:opts.deadIds,
    sizeScale:sizeScaleForLevel(myLevel()),hidePreviewKaiju:true});
  CS.buildings=data.buildings;
  if(opts.bHp)for(const id in opts.bHp){
    const b=CS.buildings[+id];
    if(b&&b.alive)b.hp=Math.min(b.maxhp,opts.bHp[id]);
  }
  CS.camYaw=0;
}
function finishEnterCity(toast){
  setLoading(null);
  $('screen-world').hidden=true;$('screen-city').hidden=false;
  KW.screen='city';
  KW.profile.location=CS.key;
  $('hud-city').textContent=CITIES[CS.key].emoji+' '+CITIES[CS.key].name;
  $('btn-special').querySelector('.act-icon').textContent=KAIJU[KW.profile.species].specialIcon;
  $('btn-special').querySelector('.act-label').textContent=KAIJU[KW.profile.species].specialName;
  $('btn-beam').querySelector('.act-label').textContent=KW.profile.species==='gamera'?'FIREBALL':'BEAM';
  refreshHudDp();refreshHudPlayers();updateHudSub();
  Presence.update();
  if(toast)showToast(toast);
  try{SFX.roar(KW.profile.species,1);}catch(e){}
}
function updateHudSub(){
  if(!CS)return;
  const n=CS.players.size;
  $('hud-sub').textContent='🏙️ '+cityLiveRecovery()+'% standing · 👥 '+n+' kaiju'+
    (CS.role==='host'?' · 👑 you host':'');
}
function refreshHudPlayers(){
  const box=$('hud-players');box.innerHTML='';
  if(!CS)return;
  for(const p of CS.players.values()){
    const row=document.createElement('div');row.className='hud-player';
    const chip=document.createElement('span');chip.className='colour-chip';
    chip.style.background=colourById(p.profile.colour).hex;
    const nm=document.createElement('span');nm.className='pname';
    nm.textContent=(CS.joinOrder[0]===p.id?'👑 ':'')+p.profile.name+' Lv'+levelFromDP(p.dpLive);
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
  if(CS.players.size>=CITY_MAX_PLAYERS){CityLink.sendTo(profile.id,{t:'full'});return;}
  if(CS.players.has(profile.id))return;
  const spawn=CITIES[CS.key].spawn,idx=CS.players.size;
  const a=idx/8*Math.PI*2;
  const p=makePlayerEntity(profile,spawn.x+Math.sin(a)*260,spawn.y+Math.cos(a)*260);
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
    army:CS.army.map(u=>({kind:u.kind,x:u.x,y:u.y,hp:u.hp}))};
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
      for(const su of state.army)spawnArmyUnit(su.kind,su.x,su.y,su.hp);}
  }
  /* drop the old host's entity */
  const oh=CS.players.get(oldHost);
  if(oh&&oldHost!==KW.profile.id){removePlayerModel(oh);CS.players.delete(oldHost);}
  showToast('👑 You are the new city host!');
  reportCityState(CS.players.size,KW.profile.name,false);
  refreshHudPlayers();updateHudSub();
}
/* ---- guest side ---- */
function guestWelcome(data){
  if(!CS)return;
  CS.role='guest';CS.seed=data.seed;CS.joinOrder=data.joinOrder||[];
  CityLink.joinOrder=CS.joinOrder;
  startCityScene(CS.key,data.seed,{deadIds:data.dead||[],bHp:data.bHp});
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
    try{SFX.boom(ev.big);}catch(e){}CS.shake=Math.max(CS.shake,ev.big?.7:.35);}
  else if(ev.k==='stomp'){stompImpact({x:ev.x,y:ev.y},ev.big?1.4:1);
    try{SFX.stomp(ev.big?1:.7);}catch(e){}CS.shake=Math.max(CS.shake,.5);}
  else if(ev.k==='floater'){floater(ev.x,240,ev.y,ev.txt,ev.col||'#ffd23f',24);}
  else if(ev.k==='roar'){try{SFX.roar(ev.species,.9);}catch(e){}
    spawnRing(ev.x,90,ev.y,420,'#ffffff',true);}
  else if(ev.k==='beamSfx'){try{SFX.blast(ev.species,ev.pow||0);}catch(e){}}
  else if(ev.k==='toast'){showToast(ev.txt);}
  else if(ev.k==='dust'){dust(ev.x,ev.y,10,true,30);}
}
function scheduleDeathExit(){
  if(!CS||CS.deadHandled)return;
  CS.deadHandled=true;
  setTimeout(()=>{if(CS)leaveCity(true);},3400);
}
async function leaveCity(fromDeath){
  if(!CS)return;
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
  CS=null;
  await CityLink.leave(state);
  backToWorld();
  if(fromDeath)showToast('💀 You respawned on the world map. Grow strong, take revenge!',4200);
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
    const dp=b.landmark?150:clamp(5+Math.round(b.h/12),5,25);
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
  p.hp-=dmg;p.lastHurt=CS.time;
  if(attackerId&&attackerId!==p.id)p.lastAttacker=attackerId;
  if(p.id===KW.profile.id){try{SFX.hurt(p.profile.species);}catch(e){}CS.shake=Math.max(CS.shake,.35);}
  if(p.hp<=0)killPlayer(p,attackerId);
}
function killPlayer(victim,attackerId){
  victim.hp=0;victim.dead=true;victim.deadT=0;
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
function aoeDamage(cx,cy,radius,dmg,attackerId,opts){
  opts=opts||{};
  for(const b of CS.buildings){
    if(!b.alive)continue;
    const d=Math.hypot(b.x-cx,b.y-cy);
    if(d<radius+Math.max(b.w,b.d)*.5)damageBuilding(b,dmg*(d<radius*.55?1:.6),attackerId);
  }
  for(const u of CS.army){
    if(Math.hypot(u.x-cx,u.y-cy)<radius+40)damageArmy(u,dmg,attackerId);
  }
  if(!opts.noPlayers)for(const p of CS.players.values()){
    if(p.id===attackerId||p.dead)continue;
    if(Math.hypot(p.x-cx,p.y-cy)<radius+70){
      damagePlayer(p,dmg,attackerId,cx,cy);
      if(opts.knock){
        const dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy)||1;
        p.x=clamp(p.x+dx/d*opts.knock,70,WORLD.w-70);
        p.y=clamp(p.y+dy/d*opts.knock,70,WORLD.h-70);
      }
    }
  }
}
function hostAction(id,action){
  if(!CS||CS.role!=='host'||!action)return;
  const p=CS.players.get(id);
  if(!p||p.dead)return;
  const cfg=KAIJU[p.profile.species];
  const dmgMul=dmgMulForLevel(levelFromDP(p.dpLive));
  const fx=Math.sin(p.heading),fy=Math.cos(p.heading);
  if(action.k==='stomp'&&p.cds.stomp<=0){
    p.cds.stomp=.9;
    CS.events.push({k:'stomp',x:p.x,y:p.y,big:p.profile.species==='gamera'});
    aoeDamage(p.x,p.y,cfg.stompR,cfg.stompDmg*dmgMul,id,{knock:60});
  }else if(action.k==='beam'&&p.cds.beam<=0){
    const pow=clamp(action.pow||0,0,1);
    const cost=pow>=.98?100:16+pow*54;
    if(p.energy<Math.min(cost,16))return;
    p.energy=Math.max(0,p.energy-cost);
    p.cds.beam=.55;p.charge=0;p.charging=false;
    const dmg=cfg.beamDmg*(1+pow*2.3)*dmgMul;
    CS.events.push({k:'beamSfx',species:p.profile.species,pow});
    if(p.profile.species==='gamera'){
      CS.projs.push({kind:'fireball',x:p.x+fx*70,y:p.y+fy*70,h:150,
        vx:fx*(520+pow*260),vy:fy*(520+pow*260),vh:190+pow*130,t:0,
        dmg,pow,owner:id,id:'pr'+(++CS.armySeq)});
    }else{
      const range=800,width=52+pow*95;
      let endD=range;
      for(const b of CS.buildings){
        if(!b.alive)continue;
        const dx=b.x-p.x,dy=b.y-p.y,along=dx*fx+dy*fy;
        if(along<0||along>range)continue;
        const perp=Math.abs(dx*fy-dy*fx);
        if(perp<width+Math.max(b.w,b.d)*.5){
          damageBuilding(b,dmg,id);
          endD=Math.min(endD,along+60);
        }
      }
      for(const u of CS.army){
        const dx=u.x-p.x,dy=u.y-p.y,along=dx*fx+dy*fy;
        if(along>0&&along<range&&Math.abs(dx*fy-dy*fx)<width+50)damageArmy(u,dmg,id);
      }
      for(const q of CS.players.values()){
        if(q.id===id||q.dead)continue;
        const dx=q.x-p.x,dy=q.y-p.y,along=dx*fx+dy*fy;
        if(along>0&&along<range&&Math.abs(dx*fy-dy*fx)<width+75)
          damagePlayer(q,dmg,id,p.x,p.y);
      }
      const heads=p.profile.species==='ghidorah'?[[-52,196],[0,228],[52,196]]:[[0,cfg===KAIJU.mecha?104:140]];
      for(const hd of heads){
        CS.beams.push({kind:p.profile.species,main:hd[0]===0,pow,
          x1:p.x+fx*60+fy*hd[0],h1:hd[1],z1:p.y+fy*60-fx*hd[0],
          x2:p.x+fx*endD,h2:70,z2:p.y+fy*endD,until:CS.time+.38});
      }
      CS.events.push({k:'dust',x:p.x+fx*endD,y:p.y+fy*endD});
    }
  }else if(action.k==='special'&&p.cds.special<=0){
    p.cds.special=cfg.specialCd;
    if(p.profile.species==='godzilla'){
      p.roarT=.9;
      CS.events.push({k:'roar',x:p.x,y:p.y,species:'godzilla'});
      aoeDamage(p.x,p.y,330,55*dmgMul,id,{knock:230});
      for(const u of CS.army)if(Math.hypot(u.x-p.x,u.y-p.y)<420)u.stunT=2.6;
    }else if(p.profile.species==='ghidorah'){
      CS.events.push({k:'roar',x:p.x,y:p.y,species:'ghidorah'});
      for(const u of CS.army)if(Math.hypot(u.x-p.x,u.y-p.y)<430){u.liftT=1.15;u.liftBy=id;}
      for(const q of CS.players.values()){
        if(q.id===id||q.dead)continue;
        if(Math.hypot(q.x-p.x,q.y-p.y)<430){q.liftT=1.15;q.liftBy=id;}
      }
      aoeDamage(p.x,p.y,240,35*dmgMul,id,{noPlayers:true});
    }else if(p.profile.species==='mecha'){
      for(let i=0;i<6;i++){
        const a=p.heading+(i-2.5)*.22;
        CS.projs.push({kind:'missile',x:p.x,y:p.y,h:190,t:0,
          vx:Math.sin(a)*330,vy:Math.cos(a)*330,vh:260,
          dmg:62*dmgMul,owner:id,id:'pr'+(++CS.armySeq),target:null});
      }
      CS.events.push({k:'beamSfx',species:'mecha',pow:.4});
    }else if(p.profile.species==='gamera'){
      p.spinT=3;
      CS.events.push({k:'roar',x:p.x,y:p.y,species:'gamera'});
    }
  }
}
function spawnArmyUnit(kind,x,y,hp){
  const maxhp=kind==='jet'?150:kind==='heli'?190:260;
  const u={id:'a'+(++CS.armySeq),kind,x,y,tx:x,ty:y,heading:0,
    hp:hp==null?maxhp:hp,maxhp,alt:kind==='tank'?0:kind==='heli'?215:330,
    shootCd:rnd(.8,2),stunT:0,liftT:0,liftH:0,model:null};
  u.model=buildEnemy(kind);
  u.model.group.position.set(x-WORLD.w/2,u.alt,y-WORLD.h/2);
  worldGroup.add(u.model.group);
  CS.army.push(u);
  return u;
}
function removeArmyModel(u){
  if(u.model&&u.model.group.parent)u.model.group.parent.remove(u.model.group);
}
function hostSim(dt){
  CS.time+=dt;
  /* players */
  for(const p of CS.players.values()){
    for(const k in p.cds)p.cds[k]=Math.max(0,p.cds[k]-dt);
    p.roarT=Math.max(0,p.roarT-dt);
    if(p.dead){
      p.deadT+=dt;p.moving=false;
      if(p.deadT>3.2&&p.id!==KW.profile.id)hostRemovePlayer(p.id,'dead');
      continue;
    }
    if(p.liftT>0){
      p.liftT-=dt;p.liftH=Math.sin(clamp(1-p.liftT/1.15,0,1)*Math.PI)*230;p.moving=false;
      if(p.liftT<=0){p.liftH=0;damagePlayer(p,85,p.liftBy,p.x,p.y);
        CS.events.push({k:'stomp',x:p.x,y:p.y,big:false});}
    }else p.liftH=0;
    const inp=p.id===KW.profile.id?localInput:p.input;
    const mag=Math.hypot(inp.x,inp.y);
    p.moving=mag>.14&&p.liftT<=0;
    if(p.moving){
      const targetHeading=Math.atan2(inp.x,-inp.y)+(p.id===KW.profile.id?CS.camYaw:(inp.cam||0));
      p.heading=angLerp(p.heading,targetHeading,dt*7);
      const speed=KAIJU[p.profile.species].speed*(p.spinT>0?1.3:1)*clamp(mag,0,1);
      p.x=clamp(p.x+Math.sin(p.heading)*speed*dt,70,WORLD.w-70);
      p.y=clamp(p.y+Math.cos(p.heading)*speed*dt,70,WORLD.h-70);
      p.walk+=dt*speed*.045;
      /* crush buildings by walking through them */
      for(const b of CS.buildings){
        if(!b.alive)continue;
        if(Math.abs(b.x-p.x)<105&&Math.abs(b.y-p.y)<105&&
           Math.hypot(b.x-p.x,b.y-p.y)<Math.max(b.w,b.d)*.62+52){
          damageBuilding(b,95*dt*dmgMulForLevel(levelFromDP(p.dpLive)),p.id);
        }
      }
    }
    if(p.spinT>0){
      p.spinT-=dt;
      aoeDamage(p.x,p.y,215,120*dt*dmgMulForLevel(levelFromDP(p.dpLive)),p.id,{knock:26*dt*8});
    }
    if(!p.charging)p.energy=clamp(p.energy+dt*100/7,0,100);
    if(CS.time-p.lastHurt>10&&p.hp<p.maxhp)
      p.hp=Math.min(p.maxhp,p.hp+p.maxhp*.012*dt);
  }
  /* army */
  CS.armyT-=dt;
  const want={tank:3+CS.players.size,heli:2+Math.ceil(CS.players.size/2),jet:2};
  if(CS.armyT<=0){
    CS.armyT=2.2;
    for(const kind of['tank','heli','jet']){
      const n=CS.army.filter(u=>u.kind===kind&&u.hp>0).length;
      if(n<want[kind]){
        const a=rnd(0,Math.PI*2),d=rnd(850,1150);
        const me=CS.me||[...CS.players.values()][0];
        if(me)spawnArmyUnit(kind,clamp(me.x+Math.sin(a)*d,90,WORLD.w-90),
          clamp(me.y+Math.cos(a)*d,90,WORLD.h-90));
      }
    }
  }
  for(let i=CS.army.length-1;i>=0;i--){
    const u=CS.army[i];
    if(u.hp<=0){removeArmyModel(u);CS.army.splice(i,1);continue;}
    if(u.liftT>0){
      u.liftT-=dt;u.liftH=Math.sin(clamp(1-u.liftT/1.15,0,1)*Math.PI)*260;
      if(u.liftT<=0){u.liftH=0;damageArmy(u,130,u.liftBy);
        CS.events.push({k:'stomp',x:u.x,y:u.y,big:false});}
      continue;
    }
    u.liftH=0;
    if(u.stunT>0){u.stunT-=dt;continue;}
    let target=null,bd=1e12;
    for(const p of CS.players.values()){
      if(p.dead)continue;
      const d=dist2(u.x,u.y,p.x,p.y);
      if(d<bd){bd=d;target=p;}
    }
    if(!target)continue;
    const d=Math.sqrt(bd),range=u.kind==='tank'?430:560;
    u.heading=Math.atan2(target.x-u.x,target.y-u.y);
    if(d>range){
      const sp=u.kind==='jet'?330:u.kind==='heli'?215:118;
      u.x+=Math.sin(u.heading)*sp*dt;u.y+=Math.cos(u.heading)*sp*dt;
    }else if(u.kind==='jet'){
      u.x+=Math.sin(u.heading+1.35)*300*dt;u.y+=Math.cos(u.heading+1.35)*300*dt;
    }
    u.x=clamp(u.x,60,WORLD.w-60);u.y=clamp(u.y,60,WORLD.h-60);
    u.shootCd-=dt;
    if(u.shootCd<=0&&d<680){
      u.shootCd=u.kind==='jet'?2.3:u.kind==='heli'?1.7:1.9;
      const dmg=u.kind==='jet'?26:u.kind==='heli'?15:19;
      damagePlayer(target,dmg,null,u.x,u.y);
      CS.beams.push({kind:'mecha',main:false,pow:-.72,
        x1:u.x,h1:(u.alt||30)+30,z1:u.y,x2:target.x,h2:110,z2:target.y,until:CS.time+.13});
      if(target.id===KW.profile.id)try{SFX.shoot();}catch(e){}
    }
  }
  /* projectiles */
  for(let i=CS.projs.length-1;i>=0;i--){
    const pr=CS.projs[i];pr.t+=dt;
    if(pr.kind==='missile'){
      if(!pr.target||pr.target.hp<=0){
        let bd=1e12;pr.target=null;
        for(const q of CS.players.values()){
          if(q.id===pr.owner||q.dead)continue;
          const d=dist2(pr.x,pr.y,q.x,q.y);if(d<bd){bd=d;pr.target=q;}
        }
        for(const u of CS.army){const d=dist2(pr.x,pr.y,u.x,u.y);
          if(d<bd){bd=d;pr.target=u;}}
        for(const b of CS.buildings){if(!b.alive)continue;
          const d=dist2(pr.x,pr.y,b.x,b.y);if(d<bd){bd=d;pr.target=b;}}
      }
      if(pr.target){
        const dx=pr.target.x-pr.x,dy=pr.target.y-pr.y,d=Math.hypot(dx,dy)||1;
        pr.vx=lerp(pr.vx,dx/d*560,dt*3.2);pr.vy=lerp(pr.vy,dy/d*560,dt*3.2);
        pr.h=lerp(pr.h,pr.target.alt||80,dt*2.4);
        if(d<78){aoeDamage(pr.x,pr.y,150,pr.dmg,pr.owner,{});
          CS.events.push({k:'boom',x:pr.x,y:pr.y,h:pr.h,big:false});
          CS.projs.splice(i,1);continue;}
      }
      pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;
      if(pr.t>4.5)CS.projs.splice(i,1);
    }else{ /* fireball */
      pr.vh-=430*dt;pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;pr.h+=pr.vh*dt;
      if(pr.h<=26||pr.t>3){
        aoeDamage(pr.x,pr.y,190+pr.pow*150,pr.dmg,pr.owner,{});
        CS.events.push({k:'boom',x:pr.x,y:pr.y,h:60,big:pr.pow>.6});
        CS.projs.splice(i,1);
      }
    }
  }
  CS.beams=CS.beams.filter(b=>b.until>CS.time);
  /* broadcast snapshot + standby */
  CS.snapT-=dt;
  if(CS.snapT<=0){
    CS.snapT=.1;
    const bHp={};for(const b of CS.buildings)if(b.alive&&b.hp<b.maxhp)bHp[b.id]=Math.round(b.hp);
    CityLink.broadcast({t:'snap',joinOrder:CS.joinOrder.slice(),
      players:[...CS.players.values()].map(p=>({id:p.id,profile:p.profile,
        x:Math.round(p.x),y:Math.round(p.y),h:+p.heading.toFixed(3),
        hp:Math.round(p.hp),mhp:p.maxhp,en:Math.round(p.energy),
        mov:p.moving,walk:+p.walk.toFixed(2),dead:p.dead,deadT:+p.deadT.toFixed(2),
        charge:+p.charge.toFixed(2),spin:+p.spinT.toFixed(2),roar:+p.roarT.toFixed(2),
        lift:Math.round(p.liftH||0),dp:p.dpLive})),
      army:CS.army.map(u=>({id:u.id,kind:u.kind,x:Math.round(u.x),y:Math.round(u.y),
        h:+u.heading.toFixed(3),hp:Math.round(u.hp),alt:u.alt,lift:Math.round(u.liftH||0)})),
      projs:CS.projs.map(pr=>({kind:pr.kind,x:Math.round(pr.x),y:Math.round(pr.y),h:Math.round(pr.h)})),
      beams:CS.beams,dead:CS.buildings.filter(b=>!b.alive).map(b=>b.id),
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
  if(CS.role==='host')hostSim(dt);
  else{
    CS.time+=dt;
    CS.beams=CS.beams.filter(b=>b.until>CS.time);
    /* guest: smooth toward snapshot positions */
    for(const p of CS.players.values()){
      p.x=lerp(p.x,p.tx,Math.min(1,dt*10));
      p.y=lerp(p.y,p.ty,Math.min(1,dt*10));
      if(p.dead)p.deadT+=dt;
    }
    for(const u of CS.army){
      u.x=lerp(u.x,u.tx,Math.min(1,dt*8));
      u.y=lerp(u.y,u.ty,Math.min(1,dt*8));
    }
    CS.inputT=(CS.inputT||0)-dt;
    if(CS.inputT<=0){
      CS.inputT=.08;
      CityLink.sendInput({x:+localInput.x.toFixed(3),y:+localInput.y.toFixed(3),
        cam:+CS.camYaw.toFixed(3)});
    }
  }
  /* local charge visual */
  if(CS.charging&&CS.me){
    CS.me.charge=clamp((performance.now()-CS.chargeStart)/1600,0,1);
    if(CS.role==='host')CS.me.charging=true;
    const ring=$('btn-beam').querySelector('.charge-ring');
    ring.style.boxShadow='inset 0 0 0 '+Math.round(4+CS.me.charge*16)+'px rgba(255,210,63,.95)';
    try{SFX.chargeLoop(KW.profile.species,CS.me.charge);}catch(e){}
  }
  /* player models */
  for(const p of CS.players.values()){
    ensurePlayerModel(p);
    const g=p.model.group;
    g.position.set(p.x-WORLD.w/2,(p.liftH||0),p.y-WORLD.h/2);
    g.rotation.y=p.heading;
    if(p.dead){
      const c=clamp(p.deadT/1.6,0,1);
      g.rotation.x=-c*1.25;
      animateKaiju(p.model,t,false,p.walk,{collapse:c,down:c>=1});
    }else{
      g.rotation.x=0;
      animateKaiju(p.model,t,p.moving,p.walk,{
        charge:p.charge||0,roarT:p.roarT||0,beamOn:(p.charge||0)>0,
        tuck:p.spinT>0?clamp(p.spinT/.35,0,1)*clamp((3-p.spinT)/.35,0,1):0,
        spinAngle:t*11,stompT:0});
    }
    if(p.hpBar){
      const fg=p.hpBar.userData.fg;
      fg.scale.x=p.hpBar.userData.fillW*clamp(p.hp/p.maxhp,0,1);
      fg.material.color.set(p.hp/p.maxhp<.3?0xff5252:0x69f0ae);
      billboardHpBar(p.hpBar);
    }
    if(p.ring)p.ring.rotation.z=t*1.4;
  }
  /* army models */
  for(const u of CS.army){
    if(!u.model)continue;
    u.model.group.position.set(u.x-WORLD.w/2,(u.alt||0)+(u.liftH||0),u.y-WORLD.h/2);
    u.model.group.rotation.y=u.heading;
    if(u.model.rotor)u.model.rotor.rotation.y=t*38;
    if(u.model.tailRotor)u.model.tailRotor.rotation.x=t*42;
    if(u.model.aura)u.model.aura.visible=u.liftT>0||(u.liftH||0)>4;
    if(u.model.hpFg){
      const bar=u.model.hpFg.userData.barGroup;
      u.model.hpFg.scale.x=bar.userData.fillW*clamp(u.hp/u.maxhp,0,1);
      billboardHpBar(bar);
    }
    if(u.model.stunSp)u.model.stunSp.visible=u.stunT>0;
  }
  /* projectiles */
  while(projMeshes.length<CS.projs.length){
    const m=new THREE.Mesh(SPH,new THREE.MeshBasicMaterial({color:0xffb74d}));
    m.scale.set(17,17,17);scene.add(m);projMeshes.push(m);
  }
  projMeshes.forEach((m,i)=>{
    const pr=CS.projs[i];
    if(!pr){m.visible=false;return;}
    m.visible=true;
    m.material.color.set(pr.kind==='missile'?0xeceff1:0xff7043);
    m.position.set(pr.x-WORLD.w/2,pr.h,pr.y-WORLD.h/2);
    if(pr.kind==='fireball')fireP(pr.x,pr.h,pr.y,2);
  });
  /* buildings: shake + landmark labels near me */
  const me=CS.me;
  for(const b of CS.buildings){
    if(b.shakeT>0&&b.group){
      b.shakeT-=dt;
      b.group.position.x=b.x-WORLD.w/2+rnd(-3.4,3.4);
      b.group.position.z=b.y-WORLD.h/2+rnd(-3.4,3.4);
      if(b.shakeT<=0)b.group.position.set(b.x-WORLD.w/2,2.4,b.y-WORLD.h/2);
    }
    if(b.landmark&&b.label){
      const near=b.alive&&Math.hypot(b.x-me.x,b.y-me.y)<640;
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
  /* camera follow */
  if(me.moving&&!me.dead)CS.camYaw=angLerp(CS.camYaw,me.heading,dt*1.7);
  const aspect=innerWidth/Math.max(1,innerHeight);
  const dist=aspect<.8?980:820,height=aspect<.8?760:640;
  CS.shake=Math.max(0,CS.shake-dt*1.8);
  const shx=rnd(-1,1)*CS.shake*16,shy=rnd(-1,1)*CS.shake*11;
  camera.position.set(
    me.x-WORLD.w/2-Math.sin(CS.camYaw)*dist+shx,
    height+shy,
    me.y-WORLD.h/2-Math.cos(CS.camYaw)*dist);
  camera.lookAt(me.x-WORLD.w/2+Math.sin(CS.camYaw)*130,90,
    me.y-WORLD.h/2+Math.cos(CS.camYaw)*130);
  sun.position.set(me.x-WORLD.w/2+900,1500,me.y-WORLD.h/2-700);
  sun.target.position.set(me.x-WORLD.w/2,0,me.y-WORLD.h/2);
  for(const fn of sceneAnims)fn(t,dt);
  updateParticles(dt);updateFloaters(dt);updateRings(dt);
  renderBeams(CS.beams,t);
  /* HUD bars */
  $('hp-fill').style.width=clamp(me.hp/me.maxhp*100,0,100)+'%';
  $('hp-fill').style.background=me.hp/me.maxhp<.3?'linear-gradient(90deg,#c62828,#ff5252)':'';
  $('hp-text').textContent='❤️ '+Math.max(0,Math.round(me.hp))+' / '+me.maxhp;
  $('en-fill').style.width=clamp(me.energy,0,100)+'%';
  const cdS=CS.role==='host'?me.cds.special:Math.max(0,(CS.localSpecialCd||0)-t);
  $('btn-special').querySelector('.cd-fill').style.height=
    clamp(cdS/KAIJU[KW.profile.species].specialCd*100,0,100)+'%';
  renderer.render(scene,camera);
}

/* ================= INPUT ================= */
const localInput={x:0,y:0};
const keys={};
function makeJoystick(el,onVec){
  const knob=el.querySelector('.joy-knob');
  let pid=null;
  const setVec=(dx,dy)=>{
    const max=el.clientWidth/2-8,d=Math.hypot(dx,dy);
    const cl=d>max?max/d:1;
    knob.style.transform='translate(calc(-50% + '+(dx*cl)+'px),calc(-50% + '+(dy*cl)+'px))';
    onVec(clamp(dx/max,-1,1),clamp(dy/max,-1,1));
  };
  el.addEventListener('pointerdown',e=>{
    pid=e.pointerId;el.setPointerCapture(pid);initAudio();
    const r=el.getBoundingClientRect();
    setVec(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2));
    e.preventDefault();
  });
  el.addEventListener('pointermove',e=>{
    if(e.pointerId!==pid)return;
    const r=el.getBoundingClientRect();
    setVec(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2));
  });
  const end=e=>{
    if(e.pointerId!==pid)return;pid=null;
    knob.style.transform='translate(-50%,-50%)';onVec(0,0);
  };
  el.addEventListener('pointerup',end);
  el.addEventListener('pointercancel',end);
}
function doAction(action){
  if(!CS||!CS.me||CS.me.dead)return;
  initAudio();
  if(CS.role==='host')hostAction(KW.profile.id,action);
  else CityLink.sendAction(action);
}
function bindInput(){
  makeJoystick($('city-joy'),(x,y)=>{localInput.x=x;localInput.y=y;});
  makeJoystick($('world-joy'),(x,y)=>{KW.worldJoy.x=x;KW.worldJoy.y=y;});
  $('map-box').addEventListener('pointerdown',e=>{
    if(e.target.closest('.city-pin'))return;
    const r=$('map-box').getBoundingClientRect();
    KW.worldTarget={x:clamp((e.clientX-r.left)/r.width,0,1),
      y:clamp((e.clientY-r.top)/r.height,0,1)};
  });
  $('btn-enter').addEventListener('click',()=>{
    initAudio();
    if(KW.selectedCity)enterCity(KW.selectedCity);
  });
  $('btn-leave').addEventListener('click',()=>leaveCity(false));
  $('btn-stomp').addEventListener('pointerdown',e=>{e.preventDefault();doAction({k:'stomp'});});
  $('btn-special').addEventListener('pointerdown',e=>{
    e.preventDefault();
    CS&&(CS.localSpecialCd=performance.now()/1000+KAIJU[KW.profile.species].specialCd);
    doAction({k:'special'});
  });
  const beamBtn=$('btn-beam');
  beamBtn.addEventListener('pointerdown',e=>{
    e.preventDefault();initAudio();
    if(!CS||!CS.me||CS.me.dead)return;
    CS.charging=true;CS.chargeStart=performance.now();
    try{SFX.chargeLoop(KW.profile.species,0);}catch(err){}
  });
  const releaseBeam=()=>{
    if(!CS||!CS.charging)return;
    CS.charging=false;
    const pow=clamp((performance.now()-CS.chargeStart)/1600,0,1);
    if(CS.me){CS.me.charge=0;CS.me.charging=false;}
    beamBtn.querySelector('.charge-ring').style.boxShadow='inset 0 0 0 0 rgba(255,210,63,.95)';
    doAction({k:'beam',pow:+pow.toFixed(3)});
  };
  beamBtn.addEventListener('pointerup',releaseBeam);
  beamBtn.addEventListener('pointercancel',releaseBeam);
  beamBtn.addEventListener('pointerleave',releaseBeam);
  addEventListener('keydown',e=>{
    keys[e.key.toLowerCase()]=true;
    if(KW.screen==='city'){
      if(e.key===' ')doAction({k:'stomp'});
      if(e.key.toLowerCase()==='v')doAction({k:'special'});
      if(e.key.toLowerCase()==='b'&&CS&&!CS.charging){
        CS.charging=true;CS.chargeStart=performance.now();}
    }
  });
  addEventListener('keyup',e=>{
    keys[e.key.toLowerCase()]=false;
    if(e.key.toLowerCase()==='b')releaseBeam();
  });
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
  addEventListener('resize',()=>{drawWorldMap();});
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
  if(kv.x||kv.y){
    if(KW.screen==='city'){localInput.x=kv.x;localInput.y=kv.y;}
    if(KW.screen==='world'){KW.worldJoy.x=kv.x;KW.worldJoy.y=kv.y;KW.worldTarget=null;}
  }else if(KW.screen==='world'&&!$('world-joy').matches(':active')){
    /* joystick owns worldJoy while touched; keyboard release clears it */
    if(KW.worldJoy.x&&!keys._joy)KW.worldJoy.x=KW.worldJoy.x;
  }
  if(KW.screen==='world'){
    updateWorldMarker(dt);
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
  sizeScaleForLevel,COLOURS,CITY_KEYS,KW,Presence,CityLink,
  getCS:()=>CS,enterCity,leaveCity,addDP};
