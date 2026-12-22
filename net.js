/* Kaiju World v1.16.0 — net.js: presence lease (kaiju-presence-api)
   + PeerJS world lobby (offline fallback) + city host links.
   v1.16.0: login handshake session lease (heartbeat 10s, inactive
   30s, offline 90s), one-instance lock with takeover/kick,
   D1-authoritative roster, session-tied city host claim, robust
   ICE/TURN with relay-only retry, visible join-failure reasons.
   FAIL-CLOSED: a permanent kaiju only plays/saves with a
   confirmed lease; otherwise the game offers an ALONE offline
   sandbox whose progress is never saved or merged.
   GitHub static hosting, no own server: PeerJS Cloud is only the phone book
   (signaling); all game data travels peer-to-peer over WebRTC.
   The shared meeting point is a deterministic PeerJS ID: the first player
   claims kaiju-world-v2-lobby and hosts the world; everyone else CONNECTS
   to that ID. (A JSON file on GitHub cannot hold a live "host key":
   GitHub Pages files are read-only for players, and writing to the repo
   would need a GitHub token embedded in the public game files, which
   anyone could steal. So the lobby ID itself is the meeting point.)

   WORLD JOIN FIXED. Before, players could end up in separate
   worlds without knowing why:
   - the lobby claim timed out after 4.5s on slow phone networks and the
     game silently fell back to "offline solo" (a separate world);
   - a guest whose connection to the host failed (NAT/ICE) also fell
     back to solo after one try, retrying only every 25s;
   - a guest said "Connected" before the host had actually registered
     it, with no acknowledgement and no heartbeat, so a lost register
     or a dead host left it alone in a stale world forever;
   - worst: if the host's phone briefly lost its signaling connection
     (backgrounded tab, network blip), the lobby ID was freed, the next
     player claimed it and became host of a SECOND world, while the old
     host still believed it was hosting the first — split worlds.
   Now: joining is a claim-or-connect loop with backoff that never
   quietly gives up; a guest only counts as connected once the host
   answers with the roster (ack); both sides heartbeat; a host that
   loses signaling and finds its lobby ID taken steps down and rejoins
   the real world as a guest; a vanished host is replaced by the next
   player in join order; the status pill always tells the truth
   ("Finding world…", "Connected — world host", "Connected — joined
   <name>", or a clear error with a RETRY button); and a version
   handshake tells players on different game versions to update
   instead of silently failing to meet. */
"use strict";
const LOBBY_ID='kaiju-world-v2-lobby'; /* permanent-world meeting point */
const cityPeerId=key=>'kaiju-world-v2-city-'+key;
const GAME_VERSION=(typeof KW_VERSION!=='undefined')?KW_VERSION:'dev';
/* Wire protocol: v1.5.0 still meets v1.1.x/v1.2.x players in the
   lobby and the original 6 cities, so handshakes keep sending
   WIRE_VERSION 1.1.0 (a strict old host accepts it) while this
   build accepts 1.1.x-1.3.x. The 8 new cities additionally check
   the real gameVersion on city join/welcome: an old client has no
   blueprint for them and would build a generic layout, so it is
   told to update instead of desyncing. Sydney (swapped in for
   Melbourne) and the six other v1.5.0 cities need v1.5.0 — a
   v1.3.0 client has Melbourne's blueprint instead of Sydney's and
   none of the other six, so it would desync in all seven. */
const WIRE_VERSION='1.1.0';
function versionCompatible(v){return /^1\.[123]\.\d+$/.test(String(v||''));}
const CITY_MIN_VERSION={cairo:'1.3.0',rio:'1.3.0',delhi:'1.3.0',
  seoul:'1.3.0',beijing:'1.3.0',moscow:'1.3.0',rome:'1.3.0',
  sydney:'1.5.0',honolulu:'1.5.0',dubai:'1.5.0',buenosaires:'1.5.0',
  capetown:'1.5.0',mexicocity:'1.5.0',singapore:'1.5.0'};
const cityVersionOk=(key,v)=>!CITY_MIN_VERSION[key]||
  gameVersionAtLeast(v,CITY_MIN_VERSION[key]);
const gameVersionAtLeast=(v,min)=>
  typeof compareVersions==='function'&&compareVersions(v||'0.0.0',min)>=0;
/* Species an older game cannot draw/fight properly (Mothra's scale
   cloud, Kong's chunk). Host refuses a join either side cannot render;
   guest refuses a welcome listing species it cannot render. */
const SPECIES_MIN_VERSION={mothra:'1.5.0',kong:'1.5.0'};
const speciesVersionOk=(list,v)=>(list||[]).every(sp=>
  !SPECIES_MIN_VERSION[sp]||gameVersionAtLeast(v,SPECIES_MIN_VERSION[sp]));
const NET_DEBUG=false;
function netLog(){if(NET_DEBUG)console.log.apply(console,arguments);}
/* ICE servers: STUN finds a direct path; TURN relays when both phones
   sit behind strict NAT (common on mobile carriers), which is one way
   "cannot join" happened. PeerJS's own TURN is listed first, with a
   public demo TURN (openrelayproject — published demo credentials,
   not a secret) as extra fallback paths on ports 80/443. */
const NET_ICE_SERVERS=[
  {urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302',
         'stun:stun2.l.google.com:19302','stun:stun3.l.google.com:19302',
         'stun:stun4.l.google.com:19302']},
  {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478',
         'turn:eu-0.turn.peerjs.com:3478?transport=tcp',
         'turn:us-0.turn.peerjs.com:3478?transport=tcp'],
   username:'peerjs',credential:'peerjsp'},
  {urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443',
         'turn:openrelay.metered.ca:443?transport=tcp',
         'turns:openrelay.metered.ca:443?transport=tcp'],
   username:'openrelayproject',credential:'openrelayproject'}];
/* relay=true forces TURN-only candidates: the retry path when a
   direct/UDP route is blocked (strict NAT, carrier, Samsung
   Internet tracking protection / Private DNS / VPN). */
const peerOpts=relay=>({debug:0,config:{iceServers:NET_ICE_SERVERS,
  iceTransportPolicy:relay?'relay':'all',iceCandidatePoolSize:4,
  bundlePolicy:'max-bundle',rtcpMuxPolicy:'require'}});
let NET_ICE_MODE='direct'; /* direct | relay (diagnostics) */
const peerErrorText=e=>{
  const t=(e&&e.type)||'error';
  return {'peer-unavailable':'host not found (ghost or already left)',
    'unavailable-id':'that id is already held by another instance',
    timeout:'timed out waiting for an answer',
    'ice-failed':'WebRTC connection blocked (NAT/firewall) — TURN relay retry',
    'no-peerjs':'PeerJS library did not load',
    network:'signaling network unreachable',
    server:'signaling server error',
    'socket-error':'signaling socket error',
    'socket-closed':'signaling socket closed',
    'browser-incompatible':'browser does not support WebRTC',
    'invalid-id':'invalid peer id',
    'invalid-key':'invalid PeerJS key',
    disconnected:'signaling disconnected'}[t]||t;
};
/* Create a Peer claiming a fixed id. Resolves {peer} or rejects {type}.
   'unavailable-id' means somebody alive holds the id — the caller must
   then CONNECT to them, never host a second copy. */
function claimPeer(id,timeoutMs,onPeer,relay){
  return new Promise((resolve,reject)=>{
    if(typeof Peer==='undefined'){reject({type:'no-peerjs'});return;}
    let done=false;const peer=new Peer(id,peerOpts(relay));
    if(onPeer)onPeer(peer); /* caller can destroy it on cancel */
    const to=setTimeout(()=>{if(!done){done=true;try{peer.destroy();}catch(e){}reject({type:'timeout'});}},timeoutMs||9000);
    peer.on('open',()=>{if(!done){done=true;clearTimeout(to);resolve(peer);}});
    peer.on('error',err=>{if(!done){done=true;clearTimeout(to);try{peer.destroy();}catch(e){}
      reject({type:(err&&err.type)||'error'});}});
  });
}
function randomPeer(timeoutMs,onPeer,relay){
  return new Promise((resolve,reject)=>{
    if(typeof Peer==='undefined'){reject({type:'no-peerjs'});return;}
    let done=false;const peer=new Peer(undefined,peerOpts(relay));
    if(onPeer)onPeer(peer);
    const to=setTimeout(()=>{if(!done){done=true;try{peer.destroy();}catch(e){}reject({type:'timeout'});}},timeoutMs||9000);
    peer.on('open',()=>{if(!done){done=true;clearTimeout(to);resolve(peer);}});
    peer.on('error',err=>{if(!done){done=true;clearTimeout(to);try{peer.destroy();}catch(e){}
      reject({type:(err&&err.type)||'error'});}});
  });
}
function connectTo(peer,id,timeoutMs){
  return new Promise((resolve,reject)=>{
    let done=false;
    const conn=peer.connect(id,{reliable:true});
    const to=setTimeout(()=>{if(!done){done=true;try{conn.close();}catch(e){}reject({type:'timeout'});}},timeoutMs||9000);
    conn.on('open',()=>{if(!done){done=true;clearTimeout(to);resolve(conn);}});
    conn.on('error',err=>{if(!done){done=true;clearTimeout(to);reject({type:(err&&err.type)||'error'});}});
    /* ICE failure (blocked UDP/NAT) fails fast with a real reason
       instead of hanging to the timeout */
    try{
      const pc=conn.peerConnection;
      if(pc)pc.addEventListener('iceconnectionstatechange',()=>{
        if(!done&&(pc.iceConnectionState==='failed'||
           pc.iceConnectionState==='closed')){
          done=true;clearTimeout(to);try{conn.close();}catch(e){}
          reject({type:'ice-failed'});
        }
      });
    }catch(e){}
    /* PeerJS reports a missing peer on the Peer, not the connection:
       fail fast instead of hanging until the timeout */
    peer.on('error',err=>{
      if(!done&&err&&err.type==='peer-unavailable'){
        done=true;clearTimeout(to);try{conn.close();}catch(e){}
        reject({type:'peer-unavailable'});
      }
    });
  });
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ================= WORLD PRESENCE =================
   Handlers: onRoster(rosterArray, joinOrderIds), onCities(citiesObj),
   onStatus(text, onlineBool, {retry, mode}). Roster entries: public
   profile + location. Modes: finding | host | guest | offline |
   version | duplicate. Exactly one host exists: hosting is only ever
   entered by successfully CLAIMING the lobby id, so two players can
   never both host while the first is alive. */
const Presence={
  peer:null,conn:null,isHost:false,online:false,profile:null,handlers:{},
  roster:[],joinOrder:[],cities:{},roamers:[],hostConns:new Map(),seq:0,stopped:false,
  networkDown:false,mode:'idle',gen:0,hostName:null,mismatch:null,
  lastHostMsgAt:0,heartbeat:null,retryTimer:null,ackWaiter:null,
  disconnectSince:0,lastReconnectTry:0,lastError:null,iceMode:'direct',
  publicProfile(){
    const p=this.profile;if(!p)return null;
    return{id:p.id,name:p.name,species:p.species,colour:p.colour,dp:p.dp,
      level:levelFromDP(p.dp),location:p.location||'world',
      hpPct:Math.round(hpPctNow(p)*10)/10,hpUpdatedAt:Date.now(),
      cooldownMs:(typeof cityCooldownMsFor==='function')?cityCooldownMsFor(p.id):0,
      lastEntryCorner:(typeof KW!=='undefined'&&KW.lastEntryCorners&&
        KW.lastEntryCorners[p.id]!=null)?KW.lastEntryCorners[p.id]:null,
      server:!!p.server,worldPos:p.worldPos||null,v:GAME_VERSION};
  },
  async start(profile,handlers){
    this.profile=profile;this.handlers=handlers||{};this.stopped=false;
    this.cities=loadCityCache();
    this.startHeartbeat();
    this.joinLoop(++this.gen,0,false);
  },
  status(txt,online,opts){
    this.online=!!online;
    if(this.handlers.onStatus)this.handlers.onStatus(txt,this.online,opts||{});
  },
  /* RETRY button: restart the join loop right now */
  retryNow(){
    if(this.stopped||this.mode==='host'||this.mode==='guest')return;
    clearTimeout(this.retryTimer);
    this.destroyLink();
    this.joinLoop(++this.gen,0,false);
  },
  destroyLink(){
    try{if(this.peer)this.peer.destroy();}catch(e){}
    this.peer=null;this.conn=null;this.isHost=false;this.hostConns=new Map();
  },
  /* The join loop. quiet=true for background retries after an error
     has already been shown: the error stays on screen until a join
     actually succeeds, instead of flickering. */
  async joinLoop(gen,initialDelay,quiet){
    if(initialDelay)await sleep(initialDelay);
    const backoff=[0,1600,3200,5500];
    for(let attempt=0;attempt<backoff.length;attempt++){
      if(this.stopped||gen!==this.gen)return;
      if(attempt)await sleep(backoff[attempt]);
      if(this.stopped||gen!==this.gen)return;
      this.mode='finding';this.networkDown=false;
      if(!quiet)this.status(attempt
        ?'Finding world… (try '+(attempt+1)+') 🌍'
        :'Finding world… 🌍',false,{mode:'finding'});
      const res=await this.tryJoinOnce(gen,attempt>=2);
      if(this.stopped||gen!==this.gen)return;
      if(res==='host'||res==='guest')return;
      if(res==='version'||res==='duplicate'){
        this.mode=res;this.networkDown=false;
        this.status(res==='version'
          ?'⚠️ Version mismatch: the world host is on v'+
           (this.mismatch&&this.mismatch.hostVersion||'?')+', you are on v'+
           GAME_VERSION+' — everyone must update to the newest version to play together!'
          :'⚠️ This kaiju is already in the world on another tab/device.',
          false,{retry:true,mode:res});
        this.scheduleBackgroundRetry(gen);
        return;
      }
      /* 'retry': signaling trouble, host unreachable, or no ack —
         loop round: claim again (host may have died) or reconnect. */
    }
    if(this.stopped||gen!==this.gen)return;
    this.mode='offline';this.networkDown=true;
    if(this.roster.length<=1){this.roster=[this.publicProfile()];this.emitRoster();}
    this.status('😖 Could not reach the world. Check your connection, then RETRY. Solo play still works.',
      false,{retry:true,mode:'offline'});
    this.scheduleBackgroundRetry(gen);
  },
  scheduleBackgroundRetry(gen){
    clearTimeout(this.retryTimer);
    this.retryTimer=setTimeout(()=>{
      if(!this.stopped&&gen===this.gen&&this.mode!=='host'&&this.mode!=='guest'){
        this.destroyLink();
        this.joinLoop(++this.gen,0,true);
      }
    },20000);
  },
  async tryJoinOnce(gen,relay){
    this.iceMode=relay?'relay':'direct';NET_ICE_MODE=this.iceMode;
    let peer;
    try{
      peer=await claimPeer(LOBBY_ID,9000,null,relay);
    }catch(e){
      this.lastError=e;
      if(e.type!=='unavailable-id')return'retry'; /* signaling unreachable/slow */
      return this.tryGuest(gen,relay); /* a host is alive: join them */
    }
    if(this.stopped||gen!==this.gen){try{peer.destroy();}catch(e){}return'retry';}
    this.becomeHost(peer);
    return'host';
  },
  async tryGuest(gen,relay){
    let peer;
    try{peer=await randomPeer(9000,null,relay);}
    catch(e){this.lastError=e;return'retry';}
    if(this.stopped||gen!==this.gen){try{peer.destroy();}catch(e){}return'retry';}
    this.peer=peer;this.isHost=false;
    peer.on('error',()=>{});
    let conn;
    try{conn=await connectTo(peer,LOBBY_ID,10000);}
    catch(e){this.lastError=e;this.destroyLink();return'retry';}
    if(this.stopped||gen!==this.gen){this.destroyLink();return'retry';}
    this.conn=conn;this.lastHostMsgAt=Date.now();
    conn.on('data',msg=>this.onHostMsg(msg));
    conn.on('close',()=>this.onGuestLinkLost(gen));
    conn.on('error',()=>this.onGuestLinkLost(gen));
    const register=()=>{try{conn.send({t:'register',version:WIRE_VERSION,
      profile:this.publicProfile(),cities:this.cities});}catch(e){}};
    register();
    /* Connected only counts once the host answers with the roster.
       Resend once in case the first register was lost, then give up
       this attempt (never silently sit in a world of one). */
    const ackP=new Promise(resolve=>{this.ackWaiter=resolve;});
    const resend=setTimeout(()=>{if(this.ackWaiter)register();},2600);
    const ack=await Promise.race([ackP,sleep(7000).then(()=>'timeout')]);
    clearTimeout(resend);this.ackWaiter=null;
    if(this.stopped||gen!==this.gen)return'retry';
    if(ack==='world'){
      this.mode='guest';this.networkDown=false;
      this.status('Connected — joined '+(this.hostName||'the world host')+' 🌍',
        true,{mode:'guest'});
      return'guest';
    }
    this.destroyLink();
    return ack==='version'||ack==='duplicate'?ack:'retry';
  },
  resolveAck(kind){
    if(this.ackWaiter){const w=this.ackWaiter;this.ackWaiter=null;w(kind);}
  },
  onGuestLinkLost(gen){
    if(this.stopped||gen!==this.gen||this.isHost)return;
    if(this.ackWaiter){this.resolveAck('retry');return;}
    if(this.mode!=='guest')return;
    this.hostGone();
  },
  /* Host vanished (closed, crashed, or stepped down): next player in
     join order claims the lobby first, everyone else rejoins them.
     The claim-or-connect loop guarantees exactly one new host. */
  hostGone(){
    const order=this.joinOrder.filter(id=>id!==this.joinOrder[0]);
    const rank=Math.max(0,order.indexOf(this.profile.id));
    this.destroyLink();
    this.mode='finding';
    this.status('World host left — finding world… 🌍',false,{mode:'finding'});
    this.joinLoop(++this.gen,400+Math.min(rank,4)*1800,false);
  },
  becomeHost(peer){
    this.peer=peer;this.isHost=true;this.conn=null;this.hostConns=new Map();
    this.seq=0;this.mode='host';this.networkDown=false;this.disconnectSince=0;
    this.hostName=this.profile.name;
    const me=this.publicProfile();me.seq=this.seq++;
    this.roster=[me];this.joinOrder=[me.id];
    peer.on('connection',conn=>{
      conn.on('data',msg=>this.onGuestMsg(conn,msg));
      conn.on('close',()=>this.dropGuest(conn));
      conn.on('error',()=>this.dropGuest(conn));
    });
    peer.on('disconnected',()=>{
      /* Signaling dropped (backgrounded tab / network blip). The data
         links to guests may still work, but our lobby id is freed —
         reclaim it fast, before a new player claims it and splits
         the world. If reclaiming fails because somebody else took
         it, the error handler below steps us down. */
      this.disconnectSince=Date.now();
      try{peer.reconnect();}catch(e){}
    });
    peer.on('error',err=>{
      if(this.mode==='host'&&err&&err.type==='unavailable-id')this.stepDown();
    });
    this.status('Connected — world host 🌍',true,{mode:'host'});
    this.emitRoster();this.broadcast();
  },
  /* We are a zombie host: somebody else holds the lobby id now.
     Tell our guests, then rejoin the real world as a guest so
     everyone ends up in ONE world again. */
  stepDown(){
    if(this.mode!=='host')return;
    for(const rec of this.hostConns.values()){
      try{rec.conn.send({t:'hostSteppingDown'});}catch(e){}
    }
    this.destroyLink();
    this.mode='finding';
    this.status('Finding world… 🌍',false,{mode:'finding'});
    this.joinLoop(++this.gen,700,false);
  },
  onGuestMsg(conn,msg){
    if(!msg||!msg.t)return;
    if(msg.t==='register'&&msg.profile){
      if(!versionCompatible(msg.version)){
        try{conn.send({t:'versionMismatch',hostVersion:GAME_VERSION,
          hostName:this.profile.name});}catch(e){}
        setTimeout(()=>{try{conn.close();}catch(e){}},450);
        return;
      }
      if(msg.profile.id===this.profile.id){
        try{conn.send({t:'duplicate'});}catch(e){}
        setTimeout(()=>{try{conn.close();}catch(e){}},450);
        return;
      }
      /* same kaiju reconnecting: replace its old link */
      for(const[pid,rec]of this.hostConns)
        if(rec.profile.id===msg.profile.id&&pid!==conn.peer){
          try{rec.conn.close();}catch(e){}this.hostConns.delete(pid);
        }
      const prof=msg.profile;prof.seq=this.seq++;
      this.hostConns.set(conn.peer,{conn,profile:prof,lastSeen:Date.now()});
      if(msg.cities)for(const k of CITY_KEYS)mergeCityState(this.cities,k,msg.cities[k]);
      saveCityCache(this.cities);
      this.rebuildRoster();this.broadcast();
    }else if(msg.t==='roamerReport'){
      /* offline peer mode: a city host reports its CPU roamers
         to the lobby host, who owns the local roamer world */
      if(this.handlers.onRoamerReport)this.handlers.onRoamerReport(msg);
    }else if(msg.t==='update'||msg.t==='alive'){
      const rec=this.hostConns.get(conn.peer);
      if(!rec)return;
      rec.lastSeen=Date.now();
      if(msg.profile){const seq=rec.profile.seq;rec.profile=msg.profile;rec.profile.seq=seq;}
      if(msg.cities){let ch=false;
        for(const k of CITY_KEYS)if(mergeCityState(this.cities,k,msg.cities[k]))ch=true;
        if(ch)saveCityCache(this.cities);}
      this.rebuildRoster();
      if(msg.t==='update')this.broadcast();
    }
  },
  dropGuest(conn){
    if(this.hostConns.delete(conn.peer)){this.rebuildRoster();this.broadcast();}
  },
  rebuildRoster(){
    const me=this.publicProfile();me.seq=0;
    const guests=[...this.hostConns.values()].map(r=>r.profile).sort((a,b)=>a.seq-b.seq);
    this.roster=[me].concat(guests);
    this.joinOrder=this.roster.map(r=>r.id);
  },
  broadcast(){
    if(!this.isHost)return;
    const msg={t:'world',version:WIRE_VERSION,hostName:this.profile.name,
      roster:this.roster,joinOrder:this.joinOrder,cities:this.cities,
      roamers:this.roamers};
    for(const rec of this.hostConns.values()){try{rec.conn.send(msg);}catch(e){}}
    this.emitRoster();
    if(this.handlers.onCities)this.handlers.onCities(this.cities);
  },
  onHostMsg(msg){
    if(!msg||!msg.t)return;
    this.lastHostMsgAt=Date.now();
    if(msg.t==='world'){
      if(!versionCompatible(msg.version)){
        /* old-version host (or a future one): say so, don't half-join */
        this.mismatch={hostVersion:msg.version||'older',hostName:msg.hostName};
        this.resolveAck('version');
        return;
      }
      this.roster=msg.roster||[];this.joinOrder=msg.joinOrder||[];
      this.hostName=msg.hostName||this.hostName;
      if(msg.cities){for(const k of CITY_KEYS)mergeCityState(this.cities,k,msg.cities[k]);
        saveCityCache(this.cities);
        if(this.handlers.onCities)this.handlers.onCities(this.cities);}
      if(Array.isArray(msg.roamers)){this.roamers=msg.roamers;
        if(this.handlers.onRoamers)this.handlers.onRoamers(msg.roamers);}
      this.emitRoster();
      this.resolveAck('world');
    }else if(msg.t==='versionMismatch'){
      this.mismatch={hostVersion:msg.hostVersion,hostName:msg.hostName};
      this.resolveAck('version');
    }else if(msg.t==='duplicate'){
      this.resolveAck('duplicate');
    }else if(msg.t==='hostSteppingDown'){
      if(this.mode==='guest')this.hostGone();
      else this.resolveAck('retry');
    }
  },
  /* Heartbeats both ways: host rebroadcasts the roster every 3.5s
     (guest watchdog + late joiners stay in sync), guests send 'alive'
     so the host can drop vanished players. A guest that hears
     nothing for 12s treats the host as gone and rejoins/migrates. */
  startHeartbeat(){
    clearInterval(this.heartbeat);
    this.heartbeat=setInterval(()=>{
      if(this.stopped)return;
      const now=Date.now();
      if(this.mode==='host'&&this.peer){
        if(this.peer.disconnected){
          if(!this.disconnectSince)this.disconnectSince=now;
          if(now-this.lastReconnectTry>3000){
            this.lastReconnectTry=now;
            try{this.peer.reconnect();}catch(e){}
          }
          if(now-this.disconnectSince>15000)this.stepDown();
        }else this.disconnectSince=0;
        for(const rec of[...this.hostConns.values()])
          if(now-(rec.lastSeen||0)>20000){
            try{rec.conn.close();}catch(e){}
            this.dropGuest(rec.conn);
          }
        this.rebuildRoster();this.broadcast();
      }else if(this.mode==='guest'&&this.conn){
        try{this.conn.send({t:'alive',profile:this.publicProfile()});}catch(e){}
        const hidden=typeof document!=='undefined'&&document.hidden;
        if(hidden)this.lastHostMsgAt=now; /* our tab was asleep, not the host */
        else if(now-this.lastHostMsgAt>12000)this.hostGone();
      }
    },3500);
  },
  emitRoster(){if(this.handlers.onRoster)this.handlers.onRoster(this.roster,this.joinOrder);},
  /* call whenever profile/location/dp or a city state changes */
  update(){
    if(this.isHost){this.rebuildRoster();this.broadcast();}
    else if(this.conn&&this.conn.open){
      try{this.conn.send({t:'update',version:WIRE_VERSION,
        profile:this.publicProfile(),cities:this.cities});}catch(e){}
    }else if(this.roster.length<=1){
      this.roster=[this.publicProfile()];this.emitRoster();
    }
  },
  /* offline local roamers: lobby host publishes, guests adopt */
  setRoamers(list){
    this.roamers=list||[];
    if(this.isHost)this.broadcast();
  },
  sendRoamerReport(citySlug,reports){
    if(this.isHost){
      if(this.handlers.onRoamerReport)
        this.handlers.onRoamerReport({citySlug,reports,fromId:this.profile&&this.profile.id});
    }else if(this.conn&&this.conn.open){
      try{this.conn.send({t:'roamerReport',citySlug,reports,
        fromId:this.profile&&this.profile.id});}catch(e){}
    }
  },
  reportCity(key,state){
    mergeCityState(this.cities,key,state);saveCityCache(this.cities);
    if(this.handlers.onCities)this.handlers.onCities(this.cities);
    this.update();
  },
  stop(){
    this.stopped=true;this.gen++;clearTimeout(this.retryTimer);
    clearInterval(this.heartbeat);this.heartbeat=null;
    this.destroyLink();this.mode='idle';
  }
};

/* ================= CITY LINK =================
   One link per city visit. Handlers supplied by the city game:
   onWelcome(data) guest accepted (data.rejoin = reconnected after a
   host migration); onFull(); onSnapshot(msg); onEvent(msg);
   onJoin(profile) host side; onInput(id,input); onAction(id,action);
   onLeave(id); onBecomeHost(state,opts) migration/promotion;
   onStatus(text); onMigrating(active); onMigrationFailed();
   onShadowChange(shadowId,readyId); onShadowAssigned(shadowId) host
   side (send the new shadow a full standby state at once);
   onStandby(state) shadow side (merge into the hot copy);
   onHostAnnounce(hostId,hostName) guest switched primary in place;
   onStepDown(info) split-brain loser reverts to guest.

   SHADOW HOST (hot standby, v1.7.0). Join order decides: P1 is the
   primary host, P2 the shadow host, P3/P4 guests. Guests hold TWO
   links — one to the primary, one to the shadow — and send every
   input/action to both. The primary broadcasts authoritative
   snapshots (~10/sec) to everyone including the shadow, and a full
   standby state every 3s; the shadow applies both to its own live
   copy of the city (buildings, HP, DP, countdown, army, positions)
   and keeps the latest guest inputs, so it is always ready.
   Primary<->shadow heartbeat ping/pong every 500ms on top of the
   snapshot stream. Graceful leave/death: the primary sends one
   'handover' message and the shadow promotes instantly; guests just
   switch which link they listen to — no reconnect, no reload, no
   migrating pill. Crash/drop: silence >~1.4s promotes the shadow.
   After promotion the next player in join order becomes the new
   shadow, is sent a full standby state, answers 'shadowReady' and
   is hot. The promoted shadow also claims the deterministic city
   peer id in the background so NEW joiners still find the city;
   existing players never wait for that claim.
   Split-brain: every host message carries an epoch (incremented on
   each promotion) and snapshots a sequence number; guests ignore
   stale-epoch/stale-seq snapshots and dedupe DP/toast/eject events
   by event id, so nothing is ever counted twice. If two primaries
   ever meet, the higher epoch wins (equal epoch: earlier join
   order wins) and the loser steps down to guest and rejoins the
   winner. Old-version players (pre-1.7.0) have no shadow support:
   if anyone in the city is old, no shadow is assigned and the
   classic claim-the-city-id migration below is used unchanged. */
const SHADOW_MIN_VERSION='1.7.0';
const shadowVersionOk=v=>gameVersionAtLeast(v,SHADOW_MIN_VERSION);
const CityLink={
  peer:null,cityPeer:null,conn:null,shadowConn:null,conns:new Map(),
  shadowConns:new Map(),isHost:false,offline:false,cityKey:null,
  profile:null,handlers:{},joinOrder:[],leaving:false,standby:null,
  gen:0,migrating:false,migGen:0,migSuccessor:false,oldHostId:null,
  migOldPeer:null,migOldConn:null,hostResumed:false,guestLive:false,
  lastHostMsgAt:0,watchdog:null,proofWaiters:[],
  /* shadow-host state */
  peerIds:{},versions:{},shadowId:null,shadowReadyId:null,hostId:null,
  epoch:0,snapSeq:0,lastSnapSeq:-1,seenEids:new Set(),eidSeq:0,
  shadowInputs:{},shadowActions:[],actionSeq:0,seenActions:new Set(),
  lastShadowMsgAt:0,pingTimer:null,claimTimer:null,awaitingShadowSince:0,
  shadowStandbyAt:0,lastSnapAt:0,promotedAt:0,mismatchVersion:null,
  lastJoinError:null,hostPeerTarget:null,iceMode:'direct',
  get isShadow(){return !this.isHost&&!!this.profile&&
    this.shadowId===this.profile.id;},
  shadowActive(){return !!this.shadowId;},
  allShadowCapable(){
    if(this.joinOrder.length<2)return false;
    return this.joinOrder.every(id=>id===(this.profile&&this.profile.id)
      ?shadowVersionOk(GAME_VERSION)
      :shadowVersionOk(this.versions[id]));
  },
  hostMeta(){
    return{epoch:this.epoch,shadowId:this.shadowId,
      shadowReadyId:this.shadowReadyId,peerIds:Object.assign({},this.peerIds),
      versions:Object.assign({},this.versions),hostId:this.hostId};
  },
  resetShadow(){
    this.shadowConn=null;this.shadowConns=new Map();
    this.peerIds={};this.versions={};this.shadowId=null;
    this.shadowReadyId=null;this.hostId=null;this.epoch=0;
    this.snapSeq=0;this.lastSnapSeq=-1;this.seenEids=new Set();
    this.eidSeq=0;this.shadowInputs={};this.shadowActions=[];
    this.seenActions=new Set();this.awaitingShadowSince=0;
    this.shadowStandbyAt=0;this.lastSnapAt=0;this.promotedAt=0;
    clearInterval(this.pingTimer);this.pingTimer=null;
    clearTimeout(this.claimTimer);this.claimTimer=null;
  },
  async enter(cityKey,profile,handlers,opts){
    opts=opts||{};
    this.hostPeerTarget=opts.hostPeerId||null;
    this.lastJoinError=null;this.iceMode='direct';
    this.gen++;this.migGen++;
    this.cityKey=cityKey;this.profile=profile;this.handlers=handlers||{};
    this.conns=new Map();this.leaving=false;this.offline=false;this.standby=null;
    this.migrating=false;this.guestLive=false;this.joinOrder=[];
    this.cityPeer=null;this.resetShadow();
    this.versions[profile.id]=GAME_VERSION;
    this.startWatchdog();this.startPing();
    this.entering=true;this.pendingPeer=null;
    this._enterCancelP=new Promise(r=>{this.enterCancelResolve=r;});
    try{return await this.enterInner(cityKey,profile);}
    finally{this.entering=false;this.pendingPeer=null;}
  },
  raceCancel(p){
    return Promise.race([p,this._enterCancelP.then(()=>'__cancelled__')]);
  },
  /* v1.15.7: the entering screen has a Cancel button — stop the
     entry now instead of freezing until every timeout expires.
     Pending peers are destroyed so a cancelled claim can never
     leave a ghost host holding the city id. */
  cancelEnter(){
    if(!this.entering)return false;
    this.leaving=true;
    if(this.pendingPeer){try{this.pendingPeer.destroy();}catch(e){}
      this.pendingPeer=null;}
    this.destroyGuestPeer();
    this.resolveProof(null);
    if(this.enterCancelResolve)this.enterCancelResolve();
    return true;
  },
  enterProgress(txt){
    if(this.handlers.onEnterProgress)this.handlers.onEnterProgress(txt);
  },
  /* host this city on this phone right now (no city peer id yet);
     claimCityIdLoop grabs the id in the background when it frees
     up, so later joiners still find me. */
  hostLocally(msg){
    this.isHost=true;this.offline=true;this.peer=null;this.conn=null;
    this.epoch=Math.max(1,this.epoch);this.hostId=this.profile.id;
    this.versions[this.profile.id]=GAME_VERSION;
    if(msg&&this.handlers.onStatus)this.handlers.onStatus(msg);
    this.claimCityIdLoop();
    return{role:'host',offline:true,local:true};
  },
  async enterInner(cityKey,profile){
    if(Presence.networkDown){
      /* signaling already proven unreachable: solo-host at once, no long wait */
      this.isHost=true;this.offline=true;this.peer=null;
      this.epoch=1;this.hostId=profile.id;
      if(this.handlers.onStatus)this.handlers.onStatus('Offline — solo city. Your DP still saves on this device.');
      return{role:'host',offline:true};
    }
    /* v1.15.7 roamer-only entry fix. cityOccupants() includes CPU
       roamers, so a city with only roamers (no player, nobody
       hosting) used to look "occupied": entry tried to CONNECT to
       a host that does not exist, and when a stale/ghost peer
       still held the city id it retried 3x (5s connect + 1.6s
       sleep) — the 15-20s entering freeze, then back to the
       globe. Now only real PLAYERS count as a host to join.
       Roamer-only (or empty): claim the city straight away and
       become host; the host then claims the roamers at once
       (startHostDuties). If a ghost still holds the city id, one
       quick 2.5s probe, then host locally — never freeze. */
    const occupants=(typeof cityOccupants==='function')
      ?cityOccupants(cityKey).filter(r=>r.id!==profile.id):[];
    const humans=occupants.filter(r=>!r.cpu);
    const roamerOnly=occupants.length>0&&!humans.length;
    if(humans.length){
      /* kaiju players are already inside: somebody hosts this city
         (maybe a promoted shadow still claiming the city id), so
         CONNECT first instead of claiming the id and splitting
         the city in two. Presence gives the host's real peer id;
         try it direct, then TURN-relay-only (blocked UDP/NAT),
         then the deterministic city id if that differs. */
      const targets=[];
      if(this.hostPeerTarget)targets.push(this.hostPeerTarget);
      if(!targets.includes(cityPeerId(cityKey)))
        targets.push(cityPeerId(cityKey));
      for(const relay of[false,true]){
        for(const target of targets){
          this.enterProgress(relay
            ?'Joining via TURN relay…':'Joining the kaiju inside…');
          const ok=await this.raceCancel(
            this.connectAsGuest(5000,target,relay));
          if(ok==='__cancelled__'||this.leaving)return{role:'cancelled'};
          if(!ok)continue;
          const proof=await this.raceCancel(this.waitProof(6000));
          if(proof==='__cancelled__'||this.leaving)return{role:'cancelled'};
          if(proof==='version'){this.destroyGuestPeer();
            return{role:'version',hostVersion:this.mismatchVersion};}
          if(proof)return{role:'guest'};
          this.lastJoinError={type:'no-welcome',stage:'welcome',
            detail:'host found but never answered (old version, '+
              'backgrounded, or WebRTC blocked)'};
          this.destroyGuestPeer();
        }
      }
      /* A live host is confirmed inside: never split the city by
         hosting a second copy. Fail visibly with the reason. */
      if(this.hostPeerTarget||humans.length){
        const e=this.lastJoinError||{type:'timeout'};
        return{role:'failed',reason:peerErrorText(e),
          detail:e.detail||null,type:e.type};
      }
    }
    const attempts=humans.length?3:1;
    for(let attempt=0;attempt<attempts&&!this.leaving;attempt++){
      this.enterProgress(roamerOnly
        ?'🤖 Roamer city — taking charge…':'Claiming the city…');
      try{
        const peer=await this.raceCancel(claimPeer(cityPeerId(cityKey),4500,
          p=>{this.pendingPeer=p;}));
        if(peer==='__cancelled__'||this.leaving){
          if(peer&&peer!=='__cancelled__'){try{peer.destroy();}catch(e){}}
          return{role:'cancelled'};
        }
        this.pendingPeer=null;
        this.setupHost(peer,true);
        return{role:'host'};
      }catch(e){
        this.pendingPeer=null;
        this.lastJoinError={type:(e&&e.type)||'error',stage:'claim'};
        if(this.leaving)return{role:'cancelled'};
        if(e.type!=='unavailable-id'){
          /* no network: host a solo city so the game still plays */
          this.isHost=true;this.offline=true;this.peer=null;
          this.epoch=1;this.hostId=profile.id;
          if(this.handlers.onStatus)this.handlers.onStatus('Offline — solo city. Your DP still saves on this device.');
          return{role:'host',offline:true};
        }
      }
      /* city id held by somebody. */
      if(!humans.length){
        /* No player inside per the fresh roster, so the id holder
           is a ghost (left/backgrounded phone) or a host who just
           arrived. One quick probe: a real host answers fast. No
           answer = host locally now and claim the roamers; the
           city id is grabbed in the background when it frees. */
        this.enterProgress('Checking for a host…');
        const ok=await this.raceCancel(this.connectAsGuest(2500));
        if(ok==='__cancelled__'||this.leaving)return{role:'cancelled'};
        if(ok){
          const proof=await this.raceCancel(this.waitProof(2500));
          if(proof==='__cancelled__'||this.leaving)return{role:'cancelled'};
          if(proof==='version'){this.destroyGuestPeer();
            return{role:'version',hostVersion:this.mismatchVersion};}
          if(proof)return{role:'guest'};
          this.destroyGuestPeer();
        }
        return this.hostLocally('👑 You are the city host!');
      }
      /* join as guest, but only count it once the host actually
         answers (welcome/full). A host mid-migration may hold
         the id briefly and never answer — then retry the claim. */
      this.enterProgress(attempt?'Joining via TURN relay…':'Joining the host…');
      const ok=await this.raceCancel(this.connectAsGuest(5000,
        this.hostPeerTarget||cityPeerId(cityKey),attempt>0));
      if(ok==='__cancelled__'||this.leaving)return{role:'cancelled'};
      if(ok){
        const proof=await this.raceCancel(this.waitProof(6000));
        if(proof==='__cancelled__'||this.leaving)return{role:'cancelled'};
        if(proof==='version'){this.destroyGuestPeer();
          return{role:'version',hostVersion:this.mismatchVersion};}
        if(proof)return{role:'guest'};
        this.lastJoinError={type:'no-welcome',stage:'welcome',
          detail:'host found but never answered'};
        this.destroyGuestPeer();
      }
      const slept=await this.raceCancel(sleep(1600));
      if(slept==='__cancelled__'||this.leaving)return{role:'cancelled'};
    }
    if(this.leaving)return{role:'cancelled'};
    const e=this.lastJoinError||{type:'timeout'};
    return{role:'failed',reason:peerErrorText(e),
      detail:e.detail||null,type:e.type};
  },
  /* peer = the peer guests connect to. isCityPeer: it holds the
     deterministic city id (fresh host). A promoted shadow keeps its
     own random peer for the mesh and claims the city id separately
     into this.cityPeer for future joiners. */
  setupHost(peer,isCityPeer){
    this.peer=peer;this.isHost=true;this.conn=null;
    if(isCityPeer)this.cityPeer=peer;
    this.epoch=Math.max(1,this.epoch);
    this.hostId=this.profile.id;
    this.peerIds[this.profile.id]=peer.id;
    this.versions[this.profile.id]=GAME_VERSION;
    this.acceptConnections(peer);
  },
  acceptConnections(peer){
    peer.on('connection',conn=>{
      conn.on('data',msg=>this.onGuestData(conn,msg));
      conn.on('close',()=>this.dropGuest(conn));
      conn.on('error',()=>this.dropGuest(conn));
    });
    peer.on('error',()=>{});
    peer.on('disconnected',()=>{try{peer.reconnect();}catch(e){}});
  },
  destroyGuestPeer(){
    try{if(this.peer)this.peer.destroy();}catch(e){}
    this.peer=null;this.conn=null;this.shadowConn=null;
  },
  async connectAsGuest(timeoutMs,targetId,relay){
    if(this.leaving)return false;
    const gen=this.gen;
    this.iceMode=relay?'relay':'direct';NET_ICE_MODE=this.iceMode;
    try{
      const peer=await randomPeer(6000,p=>{this.pendingPeer=p;},relay);
      if(gen!==this.gen){try{peer.destroy();}catch(e){}return false;}
      this.pendingPeer=peer;
      peer.on('error',()=>{});
      /* a guest peer must also ACCEPT links: if I become the shadow,
         the other guests connect to me on this same peer */
      this.acceptConnections(peer);
      const conn=await connectTo(peer,targetId||cityPeerId(this.cityKey),timeoutMs||4000);
      if(this.leaving||gen!==this.gen){try{peer.destroy();}catch(e){}return false;}
      this.pendingPeer=null;
      this.peer=peer;this.conn=conn;this.isHost=false;
      this.peerIds[this.profile.id]=peer.id;
      this.lastHostMsgAt=Date.now(); /* grace while the host answers */
      conn.on('data',msg=>this.onHostData(msg,conn));
      conn.on('close',()=>{if(this.conn===conn)this.onHostGone();});
      conn.on('error',()=>{if(this.conn===conn)this.onHostGone();});
      conn.send({t:'join',version:WIRE_VERSION,gameVersion:GAME_VERSION,profile:Presence.publicProfile()});
      return true;
    }catch(e){
      this.lastJoinError={type:(e&&e.type)||'error',stage:'connect',
        relay:!!relay};
      return false;
    }
  },
  /* connect (or reconnect) my second link to the shadow host */
  async ensureShadowConn(){
    if(this.leaving||this.isHost||!this.peer||!this.shadowId||
       this.shadowId===this.profile.id)return;
    if(this.shadowConn&&this.shadowConn.open)return;
    const target=this.peerIds[this.shadowId];
    if(!target)return;
    try{
      const conn=await connectTo(this.peer,target,5000);
      if(this.leaving||this.isHost||this.shadowId===this.profile.id){
        try{conn.close();}catch(e){}return;
      }
      this.shadowConn=conn;this.lastShadowMsgAt=Date.now();
      conn.on('data',msg=>this.onShadowData(msg,conn));
      conn.on('close',()=>{if(this.shadowConn===conn)this.shadowConn=null;});
      conn.on('error',()=>{if(this.shadowConn===conn)this.shadowConn=null;});
      conn.send({t:'shadowHello',id:this.profile.id,
        gameVersion:GAME_VERSION,profile:Presence.publicProfile()});
    }catch(e){/* shadow unreachable: primary link still works;
      the ping loop retries while a shadow is assigned */}
  },
  waitProof(ms){
    return new Promise(resolve=>{
      const waiter={resolve,timer:null};
      waiter.timer=setTimeout(()=>{
        this.proofWaiters=this.proofWaiters.filter(w=>w!==waiter);
        resolve(null);
      },ms);
      this.proofWaiters.push(waiter);
    });
  },
  resolveProof(kind){
    const waiters=this.proofWaiters;this.proofWaiters=[];
    for(const w of waiters){clearTimeout(w.timer);w.resolve(kind);}
  },
  /* stamp authoritative host messages: epoch on everything, a
     sequence number on snapshots, an event id on one-shot events
     (DP, toasts, eject) so a shadow takeover can never replay them */
  stamp(msg){
    if(msg.epoch==null)msg.epoch=this.epoch;
    if(msg.t==='snap')msg.seq=++this.snapSeq;
    if(['dp','dpLoss','dpGain','toast','eject'].includes(msg.t)&&!msg.eid)
      msg.eid=this.profile.id+':'+this.epoch+':'+(++this.eidSeq);
    return msg;
  },
  seenEvent(msg){
    if(!msg.eid)return false;
    if(this.seenEids.has(msg.eid))return true;
    this.seenEids.add(msg.eid);
    if(this.seenEids.size>600){
      const it=this.seenEids.values();
      for(let i=0;i<200;i++)this.seenEids.delete(it.next().value);
    }
    return false;
  },
  /* host side: recompute the shadow from join order. Only when
     EVERY player supports it — one old-version kaiju and the city
     falls back to classic migration, no half-shadow. */
  refreshShadow(){
    if(!this.isHost)return;
    const next=this.allShadowCapable()?(this.joinOrder[1]||null):null;
    const changed=next!==this.shadowId;
    this.shadowId=next;
    if(changed)this.shadowReadyId=null;
    if(next&&this.shadowReadyId!==next&&this.handlers.onShadowAssigned)
      this.handlers.onShadowAssigned(next);
    this.broadcast(Object.assign({t:'shadowAssign',
      joinOrder:this.joinOrder.slice()},this.hostMeta()));
    if(this.handlers.onShadowChange)
      this.handlers.onShadowChange(this.shadowId,this.shadowReadyId);
  },
  adoptMeta(msg){
    if(!msg)return;
    if(msg.peerIds)Object.assign(this.peerIds,msg.peerIds);
    if(msg.versions)Object.assign(this.versions,msg.versions);
    if(msg.hostId)this.hostId=msg.hostId;
    if('shadowId' in msg){
      const changed=msg.shadowId!==this.shadowId;
      this.shadowId=msg.shadowId||null;
      if('shadowReadyId' in msg)this.shadowReadyId=msg.shadowReadyId||null;
      if(changed){
        if(this.shadowConn&&this.shadowId!==this.profile.id){
          /* old shadow link is useless now unless it IS the new one */
          const wantPeer=this.peerIds[this.shadowId];
          if(!wantPeer||this.shadowConn.peer!==wantPeer){
            try{this.shadowConn.close();}catch(e){}
            this.shadowConn=null;
          }
        }
        this.ensureShadowConn();
        if(this.handlers.onShadowChange)
          this.handlers.onShadowChange(this.shadowId,this.shadowReadyId);
      }
    }
  },
  onGuestData(conn,msg){
    if(!msg||!msg.t)return;
    /* a promoted shadow announcing itself to a still-standing old
       primary (split-brain): higher epoch wins, loser steps down */
    if(msg.t==='hostAnnounce'||msg.t==='stepDown'){
      this.maybeStepDown(msg,conn);return;
    }
    if(msg.t==='snap'){
      /* authoritative snapshots only ever flow host -> guest; one
         arriving here means another primary exists */
      this.maybeStepDown(msg,conn);return;
    }
    if(msg.t==='join'&&msg.profile){
      if(!this.isHost){
        /* I am the shadow (or a plain guest): a joiner reached my
           peer id by mistake — point them at the primary. The real
           entry path is the deterministic city id. */
        try{conn.send({t:'redirect',hostPeerId:this.peerIds[this.hostId]||null});}catch(e){}
        return;
      }
      const inside=[this.profile&&this.profile.species,
        ...[...this.conns.values()].map(r=>r.profile&&r.profile.species)];
      if(!versionCompatible(msg.version)||
        !cityVersionOk(this.cityKey,msg.gameVersion)||
        !speciesVersionOk(inside,msg.gameVersion)||
        !speciesVersionOk([msg.profile.species],GAME_VERSION)){
        try{conn.send({t:'versionMismatch',hostVersion:GAME_VERSION});}catch(e){}
        setTimeout(()=>{try{conn.close();}catch(e){}},450);
        return;
      }
      this.conns.set(msg.profile.id,{conn,profile:msg.profile,lastSeen:Date.now()});
      this.peerIds[msg.profile.id]=conn.peer;
      this.versions[msg.profile.id]=msg.gameVersion||'0.0.0';
      if(this.handlers.onJoin)this.handlers.onJoin(msg.profile,conn);
      return;
    }
    if(msg.t==='shadowHello'&&msg.id){
      /* a guest's second link, to me as shadow (or, after promotion,
         a guest re-helloing the new primary) */
      this.shadowConns.set(msg.id,{conn,profile:msg.profile||null,lastSeen:Date.now()});
      this.peerIds[msg.id]=conn.peer;
      if(msg.gameVersion)this.versions[msg.id]=msg.gameVersion;
      if(this.isHost&&!this.conns.has(msg.id)&&msg.profile){
        /* promoted before this guest's join reached me: adopt the
           link as a host link so snapshots reach them */
        this.conns.set(msg.id,{conn,profile:msg.profile,lastSeen:Date.now()});
        if(this.handlers.onJoin)this.handlers.onJoin(msg.profile,conn);
      }
      return;
    }
    for(const rec of this.conns.values())if(rec.conn===conn)rec.lastSeen=Date.now();
    for(const rec of this.shadowConns.values())if(rec.conn===conn)rec.lastSeen=Date.now();
    if(msg.t==='input'){
      if(this.isHost){if(this.handlers.onInput)this.handlers.onInput(msg.id,msg.input);}
      else this.shadowInputs[msg.id]=msg.input; /* hot copy: latest input */
    }else if(msg.t==='action'){
      if(this.isHost){if(this.handlers.onAction)this.handlers.onAction(msg.id,msg.action);}
      else if(msg.aid&&!this.seenActions.has(msg.aid)){
        this.seenActions.add(msg.aid);
        this.shadowActions.push({id:msg.id,action:msg.action,at:msg.at||Date.now()});
        if(this.shadowActions.length>40)this.shadowActions.shift();
      }
    }else if(msg.t==='shadowPing'){
      try{conn.send({t:'shadowPong',epoch:this.epoch});}catch(e){}
    }else if(msg.t==='shadowReady'&&this.isHost){
      if(msg.id===this.shadowId&&this.shadowReadyId!==msg.id){
        this.shadowReadyId=msg.id;
        this.broadcast(Object.assign({t:'shadowAssign',
          joinOrder:this.joinOrder.slice()},this.hostMeta()));
        if(this.handlers.onShadowChange)
          this.handlers.onShadowChange(this.shadowId,this.shadowReadyId);
      }
    }else if(msg.t==='bye'){
      this.dropGuest(conn,true);
    }
  },
  dropGuest(conn,immediate){
    for(const[id,rec]of this.shadowConns)if(rec.conn===conn){
      this.shadowConns.delete(id);delete this.shadowInputs[id];
    }
    for(const[id,rec]of this.conns)if(rec.conn===conn){
      if(immediate||!this.isHost){
        this.conns.delete(id);
        if(this.handlers.onLeave)this.handlers.onLeave(id);
      }else{
        /* grace period: a blip reconnect resumes the same kaiju */
        setTimeout(()=>{
          const cur=this.conns.get(id);
          if(cur&&cur.conn===conn){
            this.conns.delete(id);
            if(this.handlers.onLeave)this.handlers.onLeave(id);
          }
        },5000);
      }
    }
  },
  /* messages from the shadow link (guest side). Normally just
     pongs; on promotion the shadow announces itself here and the
     guest switches primary WITHOUT reconnecting. */
  onShadowData(msg,conn){
    if(!msg||!msg.t)return;
    this.lastShadowMsgAt=Date.now();
    if(msg.t==='shadowPong')return;
    if(msg.t==='hostAnnounce'){this.acceptNewHost(msg,conn);return;}
    if(msg.t==='snap'||msg.t==='welcome'||msg.t==='standby'){
      /* the shadow already promoted and is broadcasting: switch */
      if((msg.epoch||0)>this.epoch)this.acceptNewHost(
        Object.assign({},msg,{hostId:msg.hostId||this.shadowId}),conn);
      if(this.conn===conn)this.onHostData(msg,conn);
      return;
    }
    if(this.conn===conn)this.onHostData(msg,conn);
  },
  acceptNewHost(msg,conn){
    if(this.isHost){this.maybeStepDown(msg,conn);return;}
    if((msg.epoch||0)<this.epoch)return; /* stale announcement */
    if((msg.epoch||0)===this.epoch&&this.hostId&&msg.hostId&&
       msg.hostId!==this.hostId){
      /* equal epoch: earlier join order wins */
      const mine=this.joinOrder.indexOf(this.hostId);
      const theirs=this.joinOrder.indexOf(msg.hostId);
      if(mine>=0&&theirs>=0&&mine<theirs){
        try{conn.send({t:'stepDown',epoch:this.epoch,hostId:this.hostId,
          joinOrder:this.joinOrder.slice(),peerIds:this.peerIds});}catch(e){}
        return;
      }
    }
    const oldConn=this.conn;
    this.epoch=msg.epoch||this.epoch+1;
    this.lastSnapSeq=-1;
    this.hostId=msg.hostId||this.shadowId;
    if(msg.joinOrder&&msg.joinOrder.length)this.joinOrder=msg.joinOrder.slice();
    this.conn=conn;
    if(this.shadowConn===conn)this.shadowConn=null;
    this.lastHostMsgAt=Date.now();
    this.awaitingShadowSince=0;
    this.migrating=false;this.migGen++;
    if(this.migOldPeer&&this.migOldPeer!==this.peer){
      try{this.migOldPeer.destroy();}catch(e){}
    }
    this.migOldPeer=null;this.migOldConn=null;
    if(oldConn&&oldConn!==conn){try{oldConn.close();}catch(e){}}
    this.adoptMeta(msg);
    this.resolveProof('welcome');
    if(this.handlers.onMigrating)this.handlers.onMigrating(false);
    if(this.handlers.onHostAnnounce)
      this.handlers.onHostAnnounce(this.hostId,msg.hostName||null);
    this.ensureShadowConn();
  },
  /* I thought I was primary, but a newer epoch exists: step down,
     rejoin the winner as a guest, keep playing. */
  maybeStepDown(msg,conn){
    if(!this.isHost)return;
    const theirEpoch=msg.epoch||0;
    if(theirEpoch<this.epoch||
       (theirEpoch===this.epoch&&msg.hostId&&
        this.joinOrder.indexOf(this.profile.id)>=0&&
        this.joinOrder.indexOf(msg.hostId)>this.joinOrder.indexOf(this.profile.id))){
      try{conn.send({t:'stepDown',epoch:this.epoch,hostId:this.profile.id,
        joinOrder:this.joinOrder.slice(),peerIds:this.peerIds,
        versions:this.versions,shadowId:this.shadowId});}catch(e){}
      return;
    }
    if(theirEpoch===this.epoch&&msg.hostId===this.profile.id)return;
    const winnerId=msg.hostId||null;
    this.isHost=false;
    this.epoch=Math.max(this.epoch,theirEpoch);
    this.lastSnapSeq=-1;
    this.hostId=winnerId;
    if(msg.joinOrder&&msg.joinOrder.length)this.joinOrder=msg.joinOrder.slice();
    this.adoptMeta(msg);
    /* release the deterministic city id so the winner can claim it;
       my own peer (mesh links) stays alive */
    if(this.cityPeer&&this.cityPeer!==this.peer){
      try{this.cityPeer.destroy();}catch(e){}
    }else if(this.cityPeer===this.peer){
      /* I held the city id on my only peer: I must let it go and
         take a fresh random peer to rejoin as a guest */
      const old=this.peer;
      this.peer=null;this.conn=null;
      try{old.destroy();}catch(e){}
      this.rejoinAsGuest(winnerId);
      if(this.handlers.onStepDown)this.handlers.onStepDown(msg);
      return;
    }
    this.cityPeer=null;
    this.conns=new Map();
    if(this.handlers.onStepDown)this.handlers.onStepDown(msg);
    /* rejoin the winner over the link they announced on, if it is
       a direct guest->host link; otherwise connect to their peer */
    if(conn&&conn.open){
      this.conn=conn;this.lastHostMsgAt=Date.now();
      conn.on('data',m=>this.onHostData(m,conn));
      try{conn.send({t:'join',version:WIRE_VERSION,gameVersion:GAME_VERSION,
        profile:Presence.publicProfile()});}catch(e){}
    }else this.rejoinAsGuest(winnerId);
    this.ensureShadowConn();
  },
  async rejoinAsGuest(winnerId){
    try{
      if(!this.peer){
        this.peer=await randomPeer(6000);
        this.peer.on('error',()=>{});
        this.acceptConnections(this.peer);
        this.peerIds[this.profile.id]=this.peer.id;
      }
      const target=(winnerId&&this.peerIds[winnerId])||cityPeerId(this.cityKey);
      const conn=await connectTo(this.peer,target,6000);
      if(this.leaving)return;
      this.conn=conn;this.lastHostMsgAt=Date.now();
      conn.on('data',m=>this.onHostData(m,conn));
      conn.on('close',()=>{if(this.conn===conn)this.onHostGone();});
      conn.on('error',()=>{if(this.conn===conn)this.onHostGone();});
      conn.send({t:'join',version:WIRE_VERSION,gameVersion:GAME_VERSION,
        profile:Presence.publicProfile()});
      this.ensureShadowConn();
    }catch(e){
      /* winner unreachable: classic migration will sort it out */
      this.guestLive=true;this.onHostGone();
    }
  },
  onHostData(msg,conn){
    if(!msg||!msg.t)return;
    if(msg.t==='shadowPong'){this.lastHostMsgAt=Date.now();return;}
    if(msg.t==='hostAnnounce'){this.acceptNewHost(msg,conn);return;}
    if(msg.t==='stepDown'){this.maybeStepDown(msg,conn);return;}
    if(msg.t==='redirect')return;
    /* stale primary still talking after a promotion: ignore its
       state and tell it to step down (split-brain resolution) */
    if((msg.epoch||0)<this.epoch&&
       ['snap','welcome','standby','shadowAssign'].includes(msg.t)){
      try{conn.send({t:'stepDown',epoch:this.epoch,hostId:this.hostId,
        joinOrder:this.joinOrder.slice(),peerIds:this.peerIds,
        versions:this.versions,shadowId:this.shadowId});}catch(e){}
      return;
    }
    this.lastHostMsgAt=Date.now();
    const fromOldHost=this.migrating&&msg.joinOrder&&
      msg.joinOrder[0]===this.oldHostId;
    if(this.migrating&&conn&&conn===this.migOldConn&&
       (msg.t==='snap'||msg.t==='welcome'))this.hostResumed=true;
    if(msg.t==='versionMismatch'||(msg.t==='welcome'&&(!versionCompatible(msg.version)||
      !cityVersionOk(this.cityKey,msg.gameVersion)||
      !speciesVersionOk((msg.players||[]).map(p=>p&&p.species),GAME_VERSION)))){
      this.mismatchVersion=msg.hostVersion||msg.version||'older';
      this.resolveProof('version');
      return;
    }
    if(this.seenEvent(msg))return; /* DP/toast/eject: never twice */
    if(msg.t==='welcome'){
      this.joinOrder=msg.joinOrder||this.joinOrder;
      if(msg.epoch)this.epoch=Math.max(this.epoch,msg.epoch);
      this.adoptMeta(msg);
      this.guestLive=true;this.resolveProof('welcome');
      if(fromOldHost)return;
      if(this.migrating)this.completeMigration();
      if(this.handlers.onWelcome)this.handlers.onWelcome(msg);
      this.ensureShadowConn();
    }else if(msg.t==='full'){
      this.resolveProof('full');
      if(this.handlers.onFull)this.handlers.onFull(msg);
    }else if(msg.t==='snap'){
      /* sequence dedupe within an epoch */
      if(msg.epoch===this.epoch&&msg.seq!=null&&msg.seq<=this.lastSnapSeq)return;
      if(msg.epoch&&msg.epoch>this.epoch){this.epoch=msg.epoch;this.lastSnapSeq=-1;}
      if(msg.seq!=null)this.lastSnapSeq=msg.seq;
      this.lastSnapAt=Date.now();
      this.joinOrder=msg.joinOrder||this.joinOrder;
      this.adoptMeta(msg);
      this.guestLive=true;this.resolveProof('snap');
      if(this.migrating&&!fromOldHost&&msg.joinOrder&&
         msg.joinOrder[0]!==this.oldHostId)this.completeMigration();
      if(this.handlers.onSnapshot)this.handlers.onSnapshot(msg);
    }else if(msg.t==='standby'){
      this.standby=msg.state;this.joinOrder=msg.joinOrder||this.joinOrder;
      this.shadowStandbyAt=Date.now();
      this.adoptMeta(msg);
      if(this.isShadow){
        /* hot copy: merge the full state, then tell the primary
           this shadow is ready to take over instantly */
        if(this.handlers.onStandby)this.handlers.onStandby(msg.state);
        if(this.conn&&this.conn.open){
          try{this.conn.send({t:'shadowReady',id:this.profile.id,
            epoch:this.epoch});}catch(e){}
        }
      }
    }else if(msg.t==='shadowAssign'){
      this.joinOrder=msg.joinOrder||this.joinOrder;
      this.adoptMeta(msg);
      if(this.isShadow&&this.shadowStandbyAt&&this.conn&&this.conn.open){
        try{this.conn.send({t:'shadowReady',id:this.profile.id,
          epoch:this.epoch});}catch(e){}
      }
      if(this.handlers.onShadowChange)
        this.handlers.onShadowChange(this.shadowId,this.shadowReadyId);
    }else if(msg.t==='handover'){
      /* graceful handover: I am the shadow, promote NOW */
      this.standby=msg.state;this.joinOrder=msg.joinOrder||this.joinOrder;
      this.promoteShadow('handover',msg);
    }else if(msg.t==='hostLeaving'){
      if(msg.state)this.standby=msg.state;
      this.joinOrder=msg.joinOrder||this.joinOrder;
      this.adoptMeta(msg);
      if(msg.shadowId&&msg.shadowId!==this.profile.id){
        /* shadow is promoting: just wait for its announcement on
           the link I already hold — no reconnect, no pill */
        this.awaitingShadowSince=Date.now();
        this.ensureShadowConn();
      }else this.startMigration('graceful',false);
    }else if(msg.t==='migrate'){
      this.standby=msg.state;this.joinOrder=msg.joinOrder||this.joinOrder;
      this.startMigration('graceful',true);
    }else if(this.handlers.onEvent)this.handlers.onEvent(msg);
  },
  /* SHADOW PROMOTION: become primary over the links I already hold.
     Guests keep their connections; I announce, assign the next
     shadow, and claim the city id in the background for joiners. */
  promoteShadow(reason,msg){
    if(this.leaving||this.isHost)return false;
    const oldHostId=(msg&&msg.fromId)||this.hostId||this.joinOrder[0];
    this.epoch=Math.max(this.epoch,(msg&&msg.epoch)||0)+1;
    this.lastSnapSeq=-1;this.snapSeq=0;
    const order=[this.profile.id].concat(
      this.joinOrder.filter(id=>id!==oldHostId&&id!==this.profile.id));
    this.joinOrder=order;
    this.hostId=this.profile.id;
    this.isHost=true;this.migrating=false;this.migGen++;
    this.awaitingShadowSince=0;this.promotedAt=Date.now();
    /* guest links I held as shadow become my host links */
    this.conns=new Map();
    for(const[id,rec]of this.shadowConns){
      if(id===oldHostId)continue;
      this.conns.set(id,rec);
    }
    const oldConn=this.conn;this.conn=null;
    this.peerIds[this.profile.id]=this.peer?this.peer.id:this.peerIds[this.profile.id];
    this.versions[this.profile.id]=GAME_VERSION;
    if(this.handlers.onMigrating)this.handlers.onMigrating(false);
    if(this.handlers.onBecomeHost)
      this.handlers.onBecomeHost(this.standby,
        {joinOrder:order.slice(),oldHostId,epoch:this.epoch,viaShadow:true,reason});
    /* next in join order becomes the new shadow (full state first,
       then it answers shadowReady and is hot) */
    this.refreshShadow();
    this.broadcast(Object.assign({t:'hostAnnounce',
      hostName:this.profile.name,joinOrder:order.slice()},this.hostMeta()));
    /* tell the old primary (if it is somehow still there) to step
       down, then drop that link */
    if(oldConn&&oldConn.open){
      try{oldConn.send({t:'stepDown',epoch:this.epoch,hostId:this.profile.id,
        joinOrder:order.slice(),peerIds:this.peerIds,
        versions:this.versions,shadowId:this.shadowId});}catch(e){}
      setTimeout(()=>{try{oldConn.close();}catch(e){}},600);
    }
    this.claimCityIdLoop();
    return true;
  },
  /* background: claim the deterministic city id so new joiners find
     me. Existing players never wait for this. */
  claimCityIdLoop(){
    clearTimeout(this.claimTimer);
    let tries=0;
    const attempt=async()=>{
      if(this.leaving||!this.isHost||this.cityPeer)return;
      tries++;
      try{
        const peer=await claimPeer(cityPeerId(this.cityKey),3500);
        if(this.leaving||!this.isHost){try{peer.destroy();}catch(e){}return;}
        this.cityPeer=peer;
        if(!this.peer)this.peer=peer;
        this.peerIds[this.profile.id]=peer.id;
        this.acceptConnections(peer);
        this.refreshShadow(); /* tell guests where the host lives */
        netLog('shadow host claimed city id after',tries,'tries');
      }catch(e){
        if(tries<40&&!this.leaving&&this.isHost)
          this.claimTimer=setTimeout(attempt,900);
      }
    };
    this.claimTimer=setTimeout(attempt,250);
  },
  completeMigration(){
    this.migrating=false;this.migGen++;
    if(this.migOldPeer&&this.migOldPeer!==this.peer){
      try{this.migOldPeer.destroy();}catch(e){}
    }
    this.migOldPeer=null;this.migOldConn=null;
    if(this.handlers.onMigrating)this.handlers.onMigrating(false);
  },
  startMigration(reason,amSuccessor){
    if(this.leaving||this.isHost)return;
    if(this.migrating&&!(amSuccessor&&!this.migSuccessor))return;
    this.migrating=true;this.migSuccessor=!!amSuccessor;
    this.oldHostId=this.joinOrder[0]||null;
    this.migOldPeer=this.peer;this.migOldConn=this.conn;
    this.hostResumed=false;
    const migGen=++this.migGen;
    if(this.handlers.onMigrating)this.handlers.onMigrating(true);
    if(this.handlers.onStatus)this.handlers.onStatus(
      amSuccessor?'👑 Host left — you are taking over…'
                 :'👑 Host left — reconnecting…');
    if(amSuccessor)this.claimHostAfterMigration(migGen,reason);
    else this.reconnectGuestLoop(migGen,reason);
  },
  onHostGone(){
    if(this.leaving||this.isHost||this.migrating||!this.guestLive)return;
    if(this.isShadow){
      /* primary link dropped: I am hot, promote immediately */
      this.promoteShadow('lost',null);return;
    }
    if(this.shadowId&&this.shadowConn&&this.shadowConn.open){
      /* shadow should announce within a blink; watchdog escalates
         to classic migration if it never does */
      if(!this.awaitingShadowSince)this.awaitingShadowSince=Date.now();
      return;
    }
    const remaining=this.joinOrder.filter(id=>id!==this.joinOrder[0]);
    this.startMigration('lost',remaining[0]===this.profile.id);
  },
  migCancelled(migGen){
    return this.leaving||migGen!==this.migGen||!this.migrating;
  },
  cancelMigration(){
    this.migrating=false;this.migGen++;
    if(this.migOldPeer&&this.migOldPeer!==this.peer){
      this.destroyGuestPeer();
      this.peer=this.migOldPeer;this.conn=this.migOldConn;this.isHost=false;
    }
    this.migOldPeer=null;this.migOldConn=null;
    this.lastHostMsgAt=Date.now();
    if(this.handlers.onMigrating)this.handlers.onMigrating(false);
    if(this.handlers.onStatus)this.handlers.onStatus('👑 Host is back!');
  },
  async claimHostAfterMigration(migGen,reason){
    const deadline=Date.now()+25000;
    const backoff=[350,500,700,1000,1400,2000,2500];
    let attempt=0;
    while(Date.now()<deadline&&!this.migCancelled(migGen)){
      if(reason==='lost'&&this.hostResumed){this.cancelMigration();return;}
      try{
        const peer=await claimPeer(cityPeerId(this.cityKey),4000);
        if(this.migCancelled(migGen)){try{peer.destroy();}catch(e){}return;}
        const oldPeer=this.migOldPeer;
        const oldHostId=this.oldHostId;
        this.migrating=false;this.migGen++;
        this.epoch=this.epoch+1;this.snapSeq=0;
        this.setupHost(peer,true);
        this.conns=new Map();
        for(const[id,rec]of this.shadowConns)
          if(id!==oldHostId)this.conns.set(id,rec);
        if(oldPeer&&oldPeer!==peer&&oldPeer!==this.peer){
          /* keep my mesh peer if it differs from the claimed peer:
             guests may already hold shadow links to it */
          if(!this.shadowConns.size){try{oldPeer.destroy();}catch(e){}}
          else this.meshPeer=oldPeer;
        }
        this.migOldPeer=null;this.migOldConn=null;
        if(this.handlers.onMigrating)this.handlers.onMigrating(false);
        if(this.handlers.onBecomeHost)this.handlers.onBecomeHost(this.standby,
          {oldHostId,epoch:this.epoch,viaShadow:false,reason});
        this.refreshShadow();
        this.broadcast(Object.assign({t:'hostAnnounce',
          hostName:this.profile.name,joinOrder:this.joinOrder.slice()},
          this.hostMeta()));
        return;
      }catch(e){
        attempt++;
        if(e.type==='unavailable-id'&&attempt>=3&&!this.migCancelled(migGen)){
          if(await this.probeExistingHost(migGen))return;
        }
        await sleep(backoff[Math.min(attempt-1,backoff.length-1)]);
      }
    }
    if(!this.migCancelled(migGen))this.migrationFailed();
  },
  async probeExistingHost(migGen){
    const ok=await this.connectAsGuest(3000);
    if(!ok||this.migCancelled(migGen))return false;
    const proof=await this.waitProof(2500);
    if(!this.migrating)return true;
    if(proof&&this.joinOrder[0]!==this.oldHostId){
      this.completeMigration();return true;
    }
    this.destroyGuestPeer();
    return false;
  },
  async reconnectGuestLoop(migGen,reason){
    const remaining=this.joinOrder.filter(id=>id!==this.oldHostId);
    const rank=Math.max(0,remaining.indexOf(this.profile.id));
    const started=Date.now(),deadline=started+25000;
    await sleep(600+rank*400);
    while(Date.now()<deadline&&!this.migCancelled(migGen)){
      if(reason==='lost'&&this.hostResumed){this.cancelMigration();return;}
      const ok=await this.connectAsGuest(3500);
      if(this.migCancelled(migGen))return;
      if(ok){
        const proof=await this.waitProof(2500);
        if(!this.migrating)return;
        if(proof&&this.joinOrder[0]!==this.oldHostId){
          this.completeMigration();return;
        }
        this.destroyGuestPeer();
      }
      if(Date.now()-started>7000+rank*7000&&rank<=2){
        this.migSuccessor=true;
        this.claimHostAfterMigration(migGen,reason);
        return;
      }
      await sleep(700);
    }
    if(!this.migCancelled(migGen))this.migrationFailed();
  },
  migrationFailed(){
    this.migrating=false;this.migGen++;
    if(this.handlers.onMigrating)this.handlers.onMigrating(false);
    if(this.handlers.onMigrationFailed)this.handlers.onMigrationFailed();
    else if(this.handlers.onStatus)
      this.handlers.onStatus('😖 Lost the city host. Leave and enter again, please.');
  },
  /* heartbeat ping/pong every 500ms: shadow<->primary, and each
     guest pings the shadow so a dead shadow link is noticed and
     re-established before it is ever needed */
  startPing(){
    clearInterval(this.pingTimer);
    this.pingTimer=setInterval(()=>{
      if(this.leaving)return;
      if(!this.isHost&&this.conn&&this.conn.open&&this.isShadow){
        try{this.conn.send({t:'shadowPing',id:this.profile.id});}catch(e){}
      }
      if(!this.isHost&&this.shadowId&&this.shadowId!==this.profile.id){
        if(this.shadowConn&&this.shadowConn.open){
          try{this.shadowConn.send({t:'shadowPing',id:this.profile.id});}catch(e){}
          if(Date.now()-this.lastShadowMsgAt>4000){
            try{this.shadowConn.close();}catch(e){}
            this.shadowConn=null;this.ensureShadowConn();
          }
        }else this.ensureShadowConn();
      }
    },500);
  },
  /* Watchdog. Snapshots arrive ~10/sec, so silence is meaningful:
     shadow promotes after ~1.4s of primary silence; guests wait
     briefly for the shadow's announcement, then fall back to
     classic migration. Hidden tabs are excused (their own timers
     were asleep, not the host). */
  startWatchdog(){
    clearInterval(this.watchdog);
    this.watchdog=setInterval(()=>{
      if(this.leaving)return;
      const now=Date.now();
      const hidden=typeof document!=='undefined'&&document.hidden;
      if(this.isHost){
        for(const rec of[...this.conns.values()])
          if(now-(rec.lastSeen||0)>20000){
            try{rec.conn.close();}catch(e){}
            this.dropGuest(rec.conn);
          }
      }else if(this.guestLive&&!this.migrating){
        if(hidden){this.lastHostMsgAt=now;return;}
        const silent=now-this.lastHostMsgAt;
        if(this.isShadow){
          if(silent>1400)this.promoteShadow('silent',null);
        }else if(this.shadowId&&this.shadowConn&&this.shadowConn.open){
          if(silent>1400&&!this.awaitingShadowSince)
            this.awaitingShadowSince=now;
          if(this.awaitingShadowSince&&now-this.awaitingShadowSince>3500){
            /* shadow never announced (it died too): classic path */
            this.awaitingShadowSince=0;
            const remaining=this.joinOrder.filter(id=>id!==this.joinOrder[0]);
            this.startMigration('lost',remaining[0]===this.profile.id);
          }
        }else if(silent>4000){
          this.onHostGone();
        }
      }
    },250);
  },
  broadcast(msg){
    if(!this.isHost)return;
    this.stamp(msg);
    for(const rec of this.conns.values()){try{rec.conn.send(msg);}catch(e){}}
  },
  sendTo(id,msg){
    const rec=this.conns.get(id);
    if(rec){this.stamp(msg);try{rec.conn.send(msg);}catch(e){}}
  },
  rejectGuest(id,reason){
    const rec=this.conns.get(id);
    if(!rec)return;
    try{rec.conn.send({t:'full',reason:reason||null});}catch(e){}
    this.conns.delete(id);
    setTimeout(()=>{try{rec.conn.close();}catch(e){}},350);
  },
  /* guest -> BOTH hosts: primary decides, shadow keeps the input
     hot so movement continues the instant it promotes */
  sendInput(input){
    const msg={t:'input',id:this.profile.id,input};
    if(this.conn&&this.conn.open){try{this.conn.send(msg);}catch(e){}}
    if(this.shadowConn&&this.shadowConn.open){
      try{this.shadowConn.send(msg);}catch(e){}}
  },
  sendAction(action){
    const msg={t:'action',id:this.profile.id,action,
      aid:this.profile.id+':'+(++this.actionSeq),at:Date.now()};
    if(this.conn&&this.conn.open){try{this.conn.send(msg);}catch(e){}}
    if(this.shadowConn&&this.shadowConn.open){
      try{this.shadowConn.send(msg);}catch(e){}}
  },
  /* Graceful leave. Host with a shadow: one handover message, the
     shadow promotes instantly and guests switch links in place.
     Host without a shadow (solo/old-version city): classic migrate
     messages. Guest: bye to primary AND shadow. */
  async leave(stateForSuccessor){
    this.leaving=true;this.gen++;this.migGen++;this.migrating=false;
    clearInterval(this.watchdog);this.watchdog=null;
    clearInterval(this.pingTimer);this.pingTimer=null;
    clearTimeout(this.claimTimer);this.claimTimer=null;
    if(this.handlers.onMigrating)this.handlers.onMigrating(false);
    if(this.isHost&&this.conns.size){
      const aliveOrder=[this.profile.id].concat(
        this.joinOrder.slice(1).filter(id=>this.conns.has(id)));
      const shadowId=(this.shadowId&&this.conns.has(this.shadowId))
        ?this.shadowId:null;
      if(shadowId){
        for(const[id,rec]of this.conns){
          try{
            if(id===shadowId)rec.conn.send({t:'handover',
              state:stateForSuccessor,joinOrder:aliveOrder,
              epoch:this.epoch,fromId:this.profile.id,
              peerIds:this.peerIds,versions:this.versions});
            else rec.conn.send({t:'hostLeaving',state:stateForSuccessor,
              joinOrder:aliveOrder,epoch:this.epoch,shadowId,
              peerIds:this.peerIds,versions:this.versions});
          }catch(e){}
        }
        await sleep(300);
      }else{
        const successorId=aliveOrder[1];
        for(const[id,rec]of this.conns){
          try{
            if(id===successorId)rec.conn.send({t:'migrate',state:stateForSuccessor,joinOrder:aliveOrder});
            else rec.conn.send({t:'hostLeaving',state:stateForSuccessor,joinOrder:aliveOrder});
          }catch(e){}
        }
        await sleep(450);
      }
    }else if(!this.isHost){
      if(this.conn&&this.conn.open){
        try{this.conn.send({t:'bye',id:this.profile.id});}catch(e){}
      }
      if(this.shadowConn&&this.shadowConn.open){
        try{this.shadowConn.send({t:'bye',id:this.profile.id});}catch(e){}
      }
      await sleep(150);
    }
    try{if(this.peer)this.peer.destroy();}catch(e){}
    if(this.cityPeer&&this.cityPeer!==this.peer){
      try{this.cityPeer.destroy();}catch(e){}
    }
    if(this.meshPeer){try{this.meshPeer.destroy();}catch(e){}this.meshPeer=null;}
    if(this.migOldPeer&&this.migOldPeer!==this.peer){
      try{this.migOldPeer.destroy();}catch(e){}
    }
    this.peer=null;this.cityPeer=null;this.conn=null;this.shadowConn=null;
    this.conns=new Map();this.shadowConns=new Map();this.isHost=false;
    this.guestLive=false;this.migOldPeer=null;this.migOldConn=null;
  }
};


/* ================= PERMANENT WORLD API (v1.2.0 flexible config) =================
   A tiny Cloudflare Worker + D1 database remembers the world:
   kaiju/DP, city damage + recovery, who is online, city hosts and
   the all-time leaderboard. The address lives in world-config.js.
   The live Worker address is set in world-config.js. If it
   is unreachable, every call here fails soft and the game runs
   in peer mode exactly as the previous version did — status pill says so.
   Gameplay in cities stays peer-to-peer either way. */
const WorldAPI={
  base:'',configured:false,online:false,checked:false,device:null,
  /* v1.9.0: two NEW workers beside the untouched main one,
     same D1: kaiju-names-api (name check) and
     kaiju-roamers-api (CPU roamers). Independent fallbacks. */
  namesBase:'',namesConfigured:false,namesOnline:false,namesChecked:false,
  roamersBase:'',roamersConfigured:false,roamersOnline:false,
  roamersChecked:false,lastRoamersError:null,
  /* v1.16.0 presence lease worker (kaiju-presence-api) */
  presenceBase:'',presenceConfigured:false,presenceOnline:false,
  presenceChecked:false,lastPresenceError:null,
  apiState:{}, /* per-api {online,checked,version,error,status,at} */
  lastWorld:null,lastError:null,lastConfig:null,configChecked:false,
  /* v1.5.4: deviceEnsured caches the /api/device round trip (it was
     repeated before EVERY list/create/delete call, doubling the
     requests on slow connections); lastStatus/lastMyKaijuOk let the
     selection screen tell "list loaded" apart from "list failed"
     instead of guessing. */
  deviceEnsured:false,lastStatus:null,
  lastMyKaijuOk:null,lastMyKaijuError:null,
  init(){
    const raw=(typeof window!=='undefined'&&window.KAIJU_WORLD_API)||'';
    this.base=String(raw).replace(/\/+$/,'');
    this.configured=/^https:\/\//.test(this.base);
    const nraw=(typeof window!=='undefined'&&window.KAIJU_NAMES_API)||'';
    this.namesBase=String(nraw).replace(/\/+$/,'');
    this.namesConfigured=/^https:\/\//.test(this.namesBase);
    const rraw=(typeof window!=='undefined'&&window.KAIJU_ROAMERS_API)||'';
    this.roamersBase=String(rraw).replace(/\/+$/,'');
    this.roamersConfigured=/^https:\/\//.test(this.roamersBase);
    const praw=(typeof window!=='undefined'&&window.KAIJU_PRESENCE_API)||'';
    this.presenceBase=String(praw).replace(/\/+$/,'');
    this.presenceConfigured=/^https:\/\//.test(this.presenceBase);
    this.device=loadDevice();
    return this.configured;
  },
  async request(path,opts){
    opts=opts||{};
    const api=opts.api||'main';
    const base=api==='names'?this.namesBase
      :api==='roamers'?this.roamersBase
      :api==='presence'?this.presenceBase:this.base;
    const configured=api==='names'?this.namesConfigured
      :api==='roamers'?this.roamersConfigured
      :api==='presence'?this.presenceConfigured:this.configured;
    if(!configured)return null;
    const ctrl=(typeof AbortController!=='undefined')?new AbortController():null;
    /* v1.5.4: 15s, not 7s — a slow route to the Worker must not
       abort the kaiju list while quicker calls still get through,
       or selection silently keeps its old local list. */
    const to=ctrl?setTimeout(()=>ctrl.abort(),opts.timeout||15000):null;
    try{
      const headers={'Content-Type':'application/json','X-Game-Version':GAME_VERSION};
      if(opts.auth!==false&&this.device){
        headers['X-Device-Id']=this.device.id;
        headers['X-Device-Secret']=this.device.secret;
      }
      /* v1.5.3: NEVER let any cache replay an API answer. The
         my-kaiju GET carried no cache-busting and the Worker sends
         no Cache-Control, so a stale first response (only the
         first kaiju) could be replayed forever: new kaiju were
         created on the server but the selection merge kept
         trusting the old list, until the server said "already
         has 6 kaiju" while the phone showed 1/6. no-store plus a
         unique query on every GET makes each answer fresh. */
      const method=opts.method||'GET';
      const url=base+path+(method==='GET'
        ?(path.includes('?')?'&':'?')+'_kw='+Date.now().toString(36)+
          Math.random().toString(36).slice(2,8):'');
      const res=await fetch(url,{
        method,headers,cache:'no-store',keepalive:!!opts.keepalive,
        body:opts.body!=null?JSON.stringify(opts.body):undefined,
        signal:ctrl?ctrl.signal:undefined});
      let data=null;
      try{data=await res.json();}catch(e){}
      this.lastStatus=res.status;
      if(res.ok&&data&&data.ok){
        this.apiState[api]={online:true,checked:true,
          version:data.version||null,error:null,status:res.status,
          at:Date.now()};
        if(api==='names'){this.namesOnline=true;this.namesChecked=true;}
        else if(api==='roamers'){this.roamersOnline=true;
          this.roamersChecked=true;this.lastRoamersError=null;}
        else if(api==='presence'){this.presenceOnline=true;
          this.presenceChecked=true;this.lastPresenceError=null;}
        else{this.online=true;this.checked=true;this.lastError=null;}
        return data;}
      this.lastError=(data&&data.error)||('HTTP '+res.status);
      this.lastErrorCode=(data&&data.code)||null;
      this.lastErrorData=data||null;
      this.apiState[api]={online:!!data,checked:true,
        version:(data&&data.version)||
          (this.apiState[api]&&this.apiState[api].version)||null,
        error:this.lastError,code:this.lastErrorCode,
        status:res.status,at:Date.now()};
      /* auth rejected: forget the cached device registration so
         the next call re-registers before retrying */
      if(res.status===401&&opts.auth!==false)this.deviceEnsured=false;
      /* a reachable server that says no is still "online" */
      if(api==='names'){if(data)this.namesOnline=true;this.namesChecked=true;}
      else if(api==='roamers'){if(data)this.roamersOnline=true;
        this.roamersChecked=true;this.lastRoamersError=this.lastError;}
      else if(api==='presence'){if(data)this.presenceOnline=true;
        else this.presenceOnline=false;
        this.presenceChecked=true;this.lastPresenceError=this.lastError;}
      else{if(data)this.online=true;this.checked=true;}
      if(opts.returnErrorData&&data){
        data._httpStatus=res.status;return data;}
      return null;
    }catch(e){
      this.lastErrorData=null;
      this.apiState[api]={online:false,checked:true,
        version:(this.apiState[api]&&this.apiState[api].version)||null,
        error:'unreachable',code:'unreachable',status:null,at:Date.now()};
      if(api==='names'){this.namesOnline=false;this.namesChecked=true;}
      else if(api==='roamers'){this.roamersOnline=false;
        this.roamersChecked=true;this.lastRoamersError='unreachable';}
      else if(api==='presence'){this.presenceOnline=false;
        this.presenceChecked=true;this.lastPresenceError='unreachable';}
      else{this.online=false;this.checked=true;this.lastError='unreachable';}
      this.lastStatus=null;
      return null;
    }finally{if(to)clearTimeout(to);}
  },
  async fetchConfig(){
    if(!this.configured)return null;
    const r=await this.request('/api/config',{auth:false,timeout:10000});
    this.configChecked=true;
    if(r&&r.config)this.lastConfig=r;
    return r;
  },
  async ensureDevice(force){
    if(!this.configured)return false;
    if(!this.device)this.device=loadDevice();
    /* v1.5.4: register once per session. Auth headers carry the
       device id+secret on every call anyway; repeating this POST
       before each list/create only added a failure point. A 401
       clears deviceEnsured (see request) and the next call
       re-registers. */
    if(this.deviceEnsured&&!force)return true;
    const r=await this.request('/api/device',{method:'POST',auth:false,
      body:{deviceId:this.device.id,secret:this.device.secret}});
    this.deviceEnsured=!!r;
    return !!r;
  },
  lastMyKaijuCount:null,lastMyKaijuMax:null,
  async fetchMyKaiju(){
    /* v1.5.4: retry the list up to 3 times and REMEMBER whether
       it actually loaded. The old single attempt returned null
       on any hiccup, selection kept its stale local list, and
       the create flow then claimed "Found all 1 kaiju — delete
       one" while the world held 6 active kaiju. A failed list
       load must never masquerade as a short list. */
    let r=null;
    for(let attempt=0;attempt<3&&!r;attempt++){
      if(attempt)await sleep(attempt*900);
      if(!await this.ensureDevice())continue;
      r=await this.request('/api/my-kaiju');
      if(!r&&this.lastStatus===401){
        /* device registration was lost server-side: re-register
           and try the list once more right away */
        if(await this.ensureDevice(true))
          r=await this.request('/api/my-kaiju');
      }
    }
    if(!r){
      this.lastMyKaijuOk=false;
      this.lastMyKaijuError=this.lastError||'unreachable';
      return null;
    }
    /* Accept the documented shape plus harmless variants, and
       normalise every record so no server kaiju can be silently
       filtered out downstream (missing/odd species or colour,
       string numbers, duplicate ids). Only a record with no id
       at all is unusable. */
    const raw=Array.isArray(r.kaiju)?r.kaiju
      :Array.isArray(r.myKaiju)?r.myKaiju
      :Array.isArray(r.items)?r.items
      :Array.isArray(r.data)?r.data:null;
    if(!raw){
      this.lastMyKaijuOk=false;
      this.lastMyKaijuError='unexpected list answer';
      return null;
    }
    const seen=new Set(),out=[];
    for(const k of raw){
      if(!k||k.id==null||String(k.id)==='')continue;
      const id=String(k.id);
      if(seen.has(id))continue;
      seen.add(id);
      out.push({id,
        name:typeof k.name==='string'&&k.name.trim()?k.name.trim():'Kaiju',
        species:typeof k.species==='string'&&k.species?k.species:'godzilla',
        colour:typeof k.colour==='string'&&k.colour?k.colour:'grey',
        dp:Math.max(0,Math.floor(Number(k.dp)||0)),
        hpPct:k.hpPct==null?100:Math.max(0,Math.min(100,Number(k.hpPct)||0)),
        hpUpdatedAt:k.hpUpdatedAt||Date.now(),
        createdAt:k.createdAt||Date.now(),
        attrs:(k.attrs&&typeof k.attrs==='object'&&!Array.isArray(k.attrs))?k.attrs:{}});
    }
    this.lastMyKaijuCount=out.length;
    this.lastMyKaijuMax=(typeof r.maxKaiju==='number')?r.maxKaiju:null;
    this.lastMyKaijuOk=true;
    this.lastMyKaijuError=null;
    return out;
  },
  /* v1.9.0 unique names live in the kaiju-names-api worker (the main
     kaiju-world-api worker is untouched): GET /api/name-check
     reads the shared kaiju table + living roamers. If it is
     unreachable this returns null and the caller says the check
     is unavailable instead of faking it from the leaderboard.
     Note: create itself still goes to the main worker, which
     does not validate names, so two phones creating the same
     name in the same second could both succeed (tiny race,
     accepted). Returns {valid,available,taken} or null. */
  async checkName(name){
    if(!this.namesConfigured)return null;
    const r=await this.request('/api/name-check?name='+
      encodeURIComponent(name),{api:'names',auth:false,timeout:8000});
    if(!r||typeof r.available!=='boolean')return null;
    return r;
  },
  async createKaiju(name,species,colour){
    if(!await this.ensureDevice())return null;
    let r=await this.request('/api/kaiju',{method:'POST',
      body:{name,species,colour,attrs:{}}});
    if(!r&&this.lastStatus===401&&await this.ensureDevice(true))
      r=await this.request('/api/kaiju',{method:'POST',
        body:{name,species,colour,attrs:{}}});
    return r?r.kaiju:null;
  },
  async deleteKaiju(id){
    if(!await this.ensureDevice())return false;
    let r=await this.request('/api/kaiju/'+encodeURIComponent(id),{method:'DELETE'});
    if(!r&&this.lastStatus===401&&await this.ensureDevice(true))
      r=await this.request('/api/kaiju/'+encodeURIComponent(id),{method:'DELETE'});
    return !!r;
  },
  async fetchWorld(){
    const r=await this.request('/api/world',{auth:false});
    if(r)this.lastWorld=r;
    return r;
  },
  async presence(kaijuId,citySlug,peerId,hpPct,attrs){
    if(!this.configured||!this.online)return null;
    return this.request('/api/presence',{method:'POST',
      body:{kaijuId:kaijuId||null,citySlug:citySlug||null,peerId:peerId||null,
        hpPct:hpPct==null?undefined:hpPct,attrs:attrs||undefined}});
  },
  async claimHost(kaijuId,citySlug,peerId,cityAttrs){
    if(!this.configured)return null;
    return this.request('/api/city/claim-host',{method:'POST',
      body:{kaijuId,citySlug,peerId:peerId||null,cityAttrs:cityAttrs||undefined}});
  },
  async hostHeartbeat(kaijuId,citySlug,peerId){
    if(!this.configured||!this.online)return null;
    return this.request('/api/city/host-heartbeat',{method:'POST',
      body:{kaijuId,citySlug,peerId:peerId||null}});
  },
  async releaseHost(kaijuId,citySlug,standingPct,empty,cityAttrs){
    if(!this.configured)return null;
    return this.request('/api/city/release-host',{method:'POST',
      body:{kaijuId,citySlug,standingPct,empty:!!empty,cityAttrs:cityAttrs||undefined}});
  },
  async cityState(kaijuId,citySlug,standingPct,empty,cityAttrs){
    if(!this.configured)return null;
    return this.request('/api/city/state',{method:'POST',
      body:{kaijuId,citySlug,standingPct,empty:!!empty,cityAttrs:cityAttrs||undefined}});
  },
  /* v1.9.0 CPU roamers live in kaiju-roamers-api. fetchRoamers
     also ticks the roamer world (movement, empty-city damage,
     respawn, regen are timestamp maths there). Any failure =>
     null and the game falls back to local roamers. */
  async fetchRoamers(){
    if(!this.roamersConfigured)return null;
    return this.request('/api/roamers',{api:'roamers',auth:false,timeout:10000});
  },
  async claimRoamers(kaijuId,citySlug){
    if(!this.roamersConfigured)return null;
    return this.request('/api/roamers/claim',{api:'roamers',method:'POST',
      body:{kaijuId,citySlug}});
  },
  async reportRoamers(kaijuId,citySlug,reports){
    if(!this.roamersConfigured)return null;
    return this.request('/api/roamers/report',{api:'roamers',method:'POST',
      body:{kaijuId,citySlug,reports}});
  },
  async releaseRoamers(kaijuId,citySlug,reports){
    if(!this.roamersConfigured)return null;
    return this.request('/api/roamers/release',{api:'roamers',method:'POST',
      body:{kaijuId,citySlug,reports:reports||[]}});
  },
  /* v1.16.0 presence lease (kaiju-presence-api). Login/heartbeat
     return the authoritative roster; conflict/kicked answers are
     returned as data (returnErrorData) so the game can show the
     takeover prompt / kick screen instead of guessing. */
  async health(api){
    return this.request('/api/health',
      {api:api||'main',auth:false,timeout:6000});
  },
  async presenceLogin(kaijuId,instanceId,location,peerId,takeover){
    if(!this.presenceConfigured)return null;
    if(!await this.ensureDevice())return null;
    return this.request('/api/presence/login',{api:'presence',
      method:'POST',timeout:10000,returnErrorData:true,
      body:{kaijuId,instanceId,location:location||'world',
        peerId:peerId||null,gameVersion:GAME_VERSION,
        takeover:!!takeover}});
  },
  async presenceHeartbeat(kaijuId,sessionId,location,peerId,hpPct,attrs,host){
    if(!this.presenceConfigured)return null;
    return this.request('/api/presence/heartbeat',{api:'presence',
      method:'POST',timeout:10000,returnErrorData:true,
      body:{kaijuId,sessionId,location:location||'world',
        peerId:peerId||null,gameVersion:GAME_VERSION,
        hpPct:hpPct==null?undefined:hpPct,attrs:attrs||undefined,
        host:host||undefined}});
  },
  async presenceLogout(kaijuId,sessionId,keepalive){
    if(!this.presenceConfigured||!sessionId)return null;
    return this.request('/api/presence/logout',{api:'presence',
      method:'POST',timeout:6000,keepalive:!!keepalive,
      body:{kaijuId,sessionId}});
  },
  async presenceRoster(){
    if(!this.presenceConfigured)return null;
    return this.request('/api/presence/roster',
      {api:'presence',timeout:10000});
  },
  async presenceClaimHost(kaijuId,sessionId,citySlug,peerId,epoch,reason){
    if(!this.presenceConfigured)return null;
    return this.request('/api/presence/host/claim',{api:'presence',
      method:'POST',timeout:10000,returnErrorData:true,
      body:{kaijuId,sessionId,citySlug,peerId:peerId||null,
        epoch:epoch||1,reason:reason||undefined}});
  },
  async presenceHostHeartbeat(kaijuId,sessionId,citySlug,peerId,epoch){
    if(!this.presenceConfigured)return null;
    return this.request('/api/presence/host/heartbeat',{api:'presence',
      method:'POST',timeout:10000,returnErrorData:true,
      body:{kaijuId,sessionId,citySlug,peerId:peerId||null,
        epoch:epoch||1}});
  },
  async presenceReleaseHost(kaijuId,sessionId,citySlug,standingPct,empty){
    if(!this.presenceConfigured)return null;
    return this.request('/api/presence/host/release',{api:'presence',
      method:'POST',timeout:8000,
      body:{kaijuId,sessionId,citySlug,
        standingPct:standingPct==null?undefined:standingPct,
        empty:!!empty}});
  },
  async progress(kaijuId,citySlug,entries,standingPct,peerId,cityAttrs){
    if(!this.configured)return null;
    return this.request('/api/progress',{method:'POST',
      body:{kaijuId,citySlug,entries,standingPct,peerId:peerId||null,cityAttrs:cityAttrs||undefined}});
  }
};

/* ================= PRESENCE LEASE (v1.16.0) =================
   Login handshake with kaiju-presence-api: the server creates a
   session lease for this kaiju+device. Heartbeat every 10s;
   30s silent = inactive, 90s = offline. One live instance only:
   a second login gets session_conflict (takeover prompt), and a
   takeover kicks the old session (its next heartbeat/report is
   rejected with session_kicked).
   FAIL-CLOSED: `confirmed` is true only while a heartbeat/login
   answer is fresh. Permanent progress/DP/city saving is gated
   on it in app.js; without it the game is an ALONE sandbox. */
const PresenceLease={
  sessionId:null,kaijuId:null,instanceId:null,handlers:{},
  timer:null,confirmed:false,lastConfirmedAt:0,leaseExpiresAt:0,
  status:'offline',location:'world',lastError:null,conflict:null,
  kicked:false,loginPromise:null,heartbeatPromise:null,
  instanceReady:null,duplicateTab:false,
  /* One instance id per tab: sessionStorage survives a reload of
     THIS tab (lease resumes) but a new tab gets its own. A
     duplicated tab can copy sessionStorage, so a Web Lock held
     for the page's life detects that and forces a fresh id —
     the server lock then shows the takeover prompt. */
  ensureInstance(){
    if(this.instanceReady)return this.instanceReady;
    this.instanceReady=(async()=>{
      let id=null;
      try{id=sessionStorage.getItem('kaiju-world-instance-v1');}catch(e){}
      if(!id||!/^[A-Za-z0-9_-]{8,64}$/.test(id)){
        id='inst-'+((typeof randomHex==='function')
          ?randomHex(10)
          :Math.random().toString(36).slice(2,14));
        try{sessionStorage.setItem('kaiju-world-instance-v1',id);}catch(e){}
      }
      this.instanceId=id;
      try{
        if(navigator.locks&&navigator.locks.request){
          const held=await new Promise(resolve=>{
            let settled=false;
            navigator.locks.request('kaiju-world-instance',
              {ifAvailable:true},lock=>{
                if(!settled){settled=true;resolve(!!lock);}
                if(lock)return new Promise(()=>{}); /* hold for life */
                return undefined;
              }).catch(()=>{if(!settled){settled=true;resolve(true);}});
            setTimeout(()=>{if(!settled){settled=true;resolve(true);}},600);
          });
          if(!held){
            this.duplicateTab=true;
            this.instanceId='inst-'+((typeof randomHex==='function')
              ?randomHex(10)
              :Math.random().toString(36).slice(2,14));
            try{sessionStorage.setItem('kaiju-world-instance-v1',
              this.instanceId);}catch(e){}
          }
        }
      }catch(e){}
      return this.instanceId;
    })();
    return this.instanceReady;
  },
  setConfirmed(session){
    this.sessionId=session.sessionId;
    this.kaijuId=session.kaijuId;
    this.status=session.status||'online';
    this.location=session.location||this.location;
    this.leaseExpiresAt=session.leaseExpiresAt||0;
    this.lastConfirmedAt=Date.now();
    this.confirmed=true;this.kicked=false;this.conflict=null;
    this.lastError=null;
  },
  /* true only while the lease answer is fresh enough that the
     server still counts us online (heartbeat 10s, inactive 30s;
     saving pauses well before the lease lapses) */
  isConfirmed(){
    return !!(this.confirmed&&this.sessionId&&!this.kicked&&
      Date.now()-this.lastConfirmedAt<20000);
  },
  async login(profile,opts){
    opts=opts||{};
    if(!profile||!profile.server||profile.sandbox)
      return{ok:false,unavailable:true,error:'not a permanent kaiju'};
    await this.ensureInstance();
    if(this.loginPromise)return this.loginPromise;
    const run=(async()=>{
      const r=await WorldAPI.presenceLogin(profile.id,this.instanceId,
        opts.location||profile.location||'world',
        opts.peerId||null,opts.takeover);
      if(r&&r.ok&&r.session){
        this.setConfirmed(r.session);
        this.kaijuId=profile.id;
        if(this.handlers.onRoster)this.handlers.onRoster(r);
        return{ok:true,session:r.session,roster:r,
          tookOver:!!r.tookOver,resumed:!!r.resumed};
      }
      this.confirmed=false;
      if(r&&r.code==='session_conflict'){
        this.conflict=r.existing||null;
        this.lastError=r.error||'already online';
        return{ok:false,conflict:true,existing:r.existing||null,
          error:this.lastError};
      }
      this.lastError=(r&&r.error)||WorldAPI.lastPresenceError||
        'presence API unreachable';
      return{ok:false,unavailable:true,error:this.lastError,
        code:(r&&r.code)||'unreachable'};
    })();
    this.loginPromise=run;
    try{return await run;}
    finally{if(this.loginPromise===run)this.loginPromise=null;}
  },
  start(profile,handlers){
    this.handlers=handlers||this.handlers||{};
    this.kaijuId=profile?profile.id:this.kaijuId;
    this.stopTimer();
    this.timer=setInterval(()=>{this.heartbeatNow();},10000);
  },
  stopTimer(){
    if(this.timer)clearInterval(this.timer);
    this.timer=null;
  },
  /* Immediate heartbeat (location/host changed, retry button).
     getState() from app.js supplies location/peer/hp/attrs/host. */
  async heartbeatNow(){
    if(!this.sessionId||!this.kaijuId||this.kicked)return null;
    if(this.heartbeatPromise)return this.heartbeatPromise;
    const run=(async()=>{
      const st=(this.handlers.getState&&this.handlers.getState())||{};
      const r=await WorldAPI.presenceHeartbeat(this.kaijuId,
        this.sessionId,st.location||this.location,st.peerId||null,
        st.hpPct,st.attrs,st.host||null);
      if(r&&r.ok&&r.session){
        this.setConfirmed(r.session);
        if(this.handlers.onRoster)this.handlers.onRoster(r);
        if(r.host&&r.host.replaced&&this.handlers.onHostReplaced)
          this.handlers.onHostReplaced(r.host);
        return r;
      }
      const code=r&&r.code;
      this.lastError=(r&&r.error)||WorldAPI.lastPresenceError||
        'presence heartbeat failed';
      if(code==='session_kicked'){
        this.kicked=true;this.confirmed=false;this.status='offline';
        this.stopTimer();
        if(this.handlers.onKicked)this.handlers.onKicked(r);
        return r;
      }
      if(code==='session_expired'||code==='session_ejected'){
        this.confirmed=false;this.sessionId=null;this.status='offline';
        if(this.handlers.onExpired)this.handlers.onExpired(r);
        return r;
      }
      /* Transient failure: lease may still be live server-side,
         but saving pauses (isConfirmed goes stale) and the next
         10s heartbeat retries. Expiry is handled by app.js. */
      if(this.handlers.onHeartbeatFailed)
        this.handlers.onHeartbeatFailed(r);
      return r;
    })();
    this.heartbeatPromise=run;
    try{return await run;}
    finally{if(this.heartbeatPromise===run)this.heartbeatPromise=null;}
  },
  async claimHost(citySlug,peerId,epoch,reason){
    if(!this.isConfirmed())return null;
    const r=await WorldAPI.presenceClaimHost(this.kaijuId,
      this.sessionId,citySlug,peerId,epoch,reason);
    if(r&&r.ok&&r.host){
      this.lastConfirmedAt=Date.now();this.confirmed=true;
      if(this.handlers.onRoster&&r.roster)this.handlers.onRoster(r);
    }else if(r&&(r.code==='session_kicked'||r.code==='session_expired')){
      this.confirmed=false;
      if(r.code==='session_kicked'){
        this.kicked=true;this.stopTimer();
        if(this.handlers.onKicked)this.handlers.onKicked(r);
      }else if(this.handlers.onExpired)this.handlers.onExpired(r);
    }
    return r;
  },
  async hostHeartbeat(citySlug,peerId,epoch){
    if(!this.sessionId)return null;
    const r=await WorldAPI.presenceHostHeartbeat(this.kaijuId,
      this.sessionId,citySlug,peerId,epoch);
    if(r&&r.ok){this.lastConfirmedAt=Date.now();this.confirmed=true;}
    else if(r&&(r.code==='session_kicked'||r.code==='session_expired')){
      this.confirmed=false;
      if(r.code==='session_kicked'){
        this.kicked=true;this.stopTimer();
        if(this.handlers.onKicked)this.handlers.onKicked(r);
      }else if(this.handlers.onExpired)this.handlers.onExpired(r);
    }
    return r;
  },
  async releaseHost(citySlug,standingPct,empty){
    if(!this.sessionId)return null;
    return WorldAPI.presenceReleaseHost(this.kaijuId,this.sessionId,
      citySlug,standingPct,empty);
  },
  async logout(keepalive){
    const kaijuId=this.kaijuId,sessionId=this.sessionId;
    this.stopTimer();
    this.sessionId=null;this.confirmed=false;this.status='offline';
    if(kaijuId&&sessionId)
      return WorldAPI.presenceLogout(kaijuId,sessionId,keepalive);
    return null;
  },
  reset(){
    this.stopTimer();
    this.sessionId=null;this.kaijuId=null;this.confirmed=false;
    this.status='offline';this.conflict=null;this.kicked=false;
    this.lastError=null;this.leaseExpiresAt=0;this.lastConfirmedAt=0;
  }
};

WorldAPI.init();
