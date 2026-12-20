/* Kaiju World v1.6.0 — net.js: PeerJS presence (world lobby) + city host links.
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
  {urls:'stun:stun.l.google.com:19302'},
  {urls:'stun:stun1.l.google.com:19302'},
  {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],
   username:'peerjs',credential:'peerjsp'},
  {urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443',
         'turn:openrelay.metered.ca:443?transport=tcp'],
   username:'openrelayproject',credential:'openrelayproject'}];
const peerOpts=()=>({debug:0,config:{iceServers:NET_ICE_SERVERS}});
/* Create a Peer claiming a fixed id. Resolves {peer} or rejects {type}.
   'unavailable-id' means somebody alive holds the id — the caller must
   then CONNECT to them, never host a second copy. */
function claimPeer(id,timeoutMs){
  return new Promise((resolve,reject)=>{
    if(typeof Peer==='undefined'){reject({type:'no-peerjs'});return;}
    let done=false;const peer=new Peer(id,peerOpts());
    const to=setTimeout(()=>{if(!done){done=true;try{peer.destroy();}catch(e){}reject({type:'timeout'});}},timeoutMs||9000);
    peer.on('open',()=>{if(!done){done=true;clearTimeout(to);resolve(peer);}});
    peer.on('error',err=>{if(!done){done=true;clearTimeout(to);try{peer.destroy();}catch(e){}
      reject({type:(err&&err.type)||'error'});}});
  });
}
function randomPeer(timeoutMs){
  return new Promise((resolve,reject)=>{
    if(typeof Peer==='undefined'){reject({type:'no-peerjs'});return;}
    let done=false;const peer=new Peer(undefined,peerOpts());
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
  roster:[],joinOrder:[],cities:{},hostConns:new Map(),seq:0,stopped:false,
  networkDown:false,mode:'idle',gen:0,hostName:null,mismatch:null,
  lastHostMsgAt:0,heartbeat:null,retryTimer:null,ackWaiter:null,
  disconnectSince:0,lastReconnectTry:0,
  publicProfile(){
    const p=this.profile;if(!p)return null;
    return{id:p.id,name:p.name,species:p.species,colour:p.colour,dp:p.dp,
      level:levelFromDP(p.dp),location:p.location||'world',
      hpPct:Math.round(hpPctNow(p)*10)/10,hpUpdatedAt:Date.now(),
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
      const res=await this.tryJoinOnce(gen);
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
  async tryJoinOnce(gen){
    let peer;
    try{
      peer=await claimPeer(LOBBY_ID,9000);
    }catch(e){
      if(e.type!=='unavailable-id')return'retry'; /* signaling unreachable/slow */
      return this.tryGuest(gen); /* a host is alive: join them */
    }
    if(this.stopped||gen!==this.gen){try{peer.destroy();}catch(e){}return'retry';}
    this.becomeHost(peer);
    return'host';
  },
  async tryGuest(gen){
    let peer;
    try{peer=await randomPeer(9000);}catch(e){return'retry';}
    if(this.stopped||gen!==this.gen){try{peer.destroy();}catch(e){}return'retry';}
    this.peer=peer;this.isHost=false;
    peer.on('error',()=>{});
    let conn;
    try{conn=await connectTo(peer,LOBBY_ID,10000);}
    catch(e){this.destroyLink();return'retry';}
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
      roster:this.roster,joinOrder:this.joinOrder,cities:this.cities};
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
   onLeave(id); onBecomeHost(state) migration; onStatus(text);
   onMigrating(active) host handover in progress; onMigrationFailed().

   HOST MIGRATION. The old code froze every remaining
   player when the host left or died:
   - the successor tried to claim the city peer id while the old host
     still held it, got 'unavailable-id', and wrongly assumed somebody
     else had taken over — it joined the DYING host as a guest, then
     hung on 9s connect timeouts;
   - other guests waited a fixed ~5s, then also hung on 9s timeouts
     connecting to an id nobody held yet;
   - a crashed/disconnected host was only noticed when WebRTC felt
     like firing 'close', which can take half a minute.
   Now: the successor retries the claim with backoff until the old
   host releases the id (never joining the dying host), guests retry
   short connects until the new host answers, every guest receives
   standby snapshots (not just the successor), a heartbeat watchdog
   spots a silent host in ~4s, and a failed handover shows a clear
   message with a return-to-globe button instead of a silent freeze. */
const CityLink={
  peer:null,conn:null,conns:new Map(),isHost:false,offline:false,cityKey:null,
  profile:null,handlers:{},joinOrder:[],leaving:false,standby:null,
  gen:0,migrating:false,migGen:0,migSuccessor:false,oldHostId:null,
  migOldPeer:null,migOldConn:null,hostResumed:false,guestLive:false,
  lastHostMsgAt:0,watchdog:null,proofWaiters:[],
  async enter(cityKey,profile,handlers){
    this.gen++;this.migGen++;
    this.cityKey=cityKey;this.profile=profile;this.handlers=handlers||{};
    this.conns=new Map();this.leaving=false;this.offline=false;this.standby=null;
    this.migrating=false;this.guestLive=false;this.joinOrder=[];
    this.startWatchdog();
    if(Presence.networkDown){
      /* signaling already proven unreachable: solo-host at once, no long wait */
      this.isHost=true;this.offline=true;this.peer=null;
      if(this.handlers.onStatus)this.handlers.onStatus('Offline — solo city. Your DP still saves on this device.');
      return{role:'host',offline:true};
    }
    for(let attempt=0;attempt<3&&!this.leaving;attempt++){
      try{
        const peer=await claimPeer(cityPeerId(cityKey),4500);
        this.setupHost(peer);
        return{role:'host'};
      }catch(e){
        if(e.type!=='unavailable-id'){
          /* no network: host a solo city so the game still plays */
          this.isHost=true;this.offline=true;this.peer=null;
          if(this.handlers.onStatus)this.handlers.onStatus('Offline — solo city. Your DP still saves on this device.');
          return{role:'host',offline:true};
        }
      }
      /* city id held: join as guest, but only count it once the host
         actually answers (welcome/full). A host mid-migration may hold
         the id briefly and never answer — then retry the claim. */
      const ok=await this.connectAsGuest(5000);
      if(ok){
        const proof=await this.waitProof(6000);
        if(proof==='version'){this.destroyGuestPeer();
          return{role:'version',hostVersion:this.mismatchVersion};}
        if(proof)return{role:'guest'};
        this.destroyGuestPeer();
      }
      await sleep(1600); /* let a migrating successor claim first */
    }
    return{role:'failed'};
  },
  setupHost(peer){
    this.peer=peer;this.isHost=true;this.conn=null;this.conns=new Map();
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
    this.peer=null;this.conn=null;
  },
  async connectAsGuest(timeoutMs){
    if(this.leaving)return false;
    try{
      const peer=await randomPeer(6000);
      peer.on('error',()=>{});
      const conn=await connectTo(peer,cityPeerId(this.cityKey),timeoutMs||4000);
      if(this.leaving){try{peer.destroy();}catch(e){}return false;}
      this.peer=peer;this.conn=conn;this.isHost=false;
      this.lastHostMsgAt=Date.now(); /* grace while the host answers */
      conn.on('data',msg=>this.onHostData(msg,conn));
      conn.on('close',()=>{if(this.conn===conn)this.onHostGone();});
      conn.on('error',()=>{if(this.conn===conn)this.onHostGone();});
      conn.send({t:'join',version:WIRE_VERSION,gameVersion:GAME_VERSION,profile:Presence.publicProfile()});
      return true;
    }catch(e){return false;}
  },
  /* resolves with the first welcome/full/snap from the current host
     connection, or null on timeout */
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
  onGuestData(conn,msg){
    if(!msg||!msg.t)return;
    if(msg.t==='join'&&msg.profile){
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
      if(this.handlers.onJoin)this.handlers.onJoin(msg.profile,conn);
      return;
    }
    for(const rec of this.conns.values())if(rec.conn===conn)rec.lastSeen=Date.now();
    if(msg.t==='input'){
      if(this.handlers.onInput)this.handlers.onInput(msg.id,msg.input);
    }else if(msg.t==='action'){
      if(this.handlers.onAction)this.handlers.onAction(msg.id,msg.action);
    }else if(msg.t==='bye'){
      this.dropGuest(conn,true);
    }
  },
  /* A guest whose connection drops without a 'bye' (crash, blip, or a
     migration probe) keeps their kaiju for a grace period, so a quick
     reconnect resumes with the same position/HP instead of respawning. */
  dropGuest(conn,immediate){
    for(const[id,rec]of this.conns)if(rec.conn===conn){
      if(immediate||!this.isHost){
        this.conns.delete(id);
        if(this.handlers.onLeave)this.handlers.onLeave(id);
      }else{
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
  onHostData(msg,conn){
    if(!msg||!msg.t)return;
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
    if(msg.t==='welcome'){
      this.joinOrder=msg.joinOrder||this.joinOrder;
      this.guestLive=true;this.resolveProof('welcome');
      if(fromOldHost)return; /* dying/zombie host: not our new host */
      if(this.migrating)this.completeMigration();
      if(this.handlers.onWelcome)this.handlers.onWelcome(msg);
    }else if(msg.t==='full'){
      this.resolveProof('full');
      if(this.handlers.onFull)this.handlers.onFull(msg);
    }else if(msg.t==='snap'){
      this.joinOrder=msg.joinOrder||this.joinOrder;
      this.guestLive=true;this.resolveProof('snap');
      if(this.migrating&&!fromOldHost&&msg.joinOrder&&
         msg.joinOrder[0]!==this.oldHostId)this.completeMigration();
      if(this.handlers.onSnapshot)this.handlers.onSnapshot(msg);
    }else if(msg.t==='standby'){
      this.standby=msg.state;this.joinOrder=msg.joinOrder||this.joinOrder;
    }else if(msg.t==='migrate'){
      this.standby=msg.state;this.joinOrder=msg.joinOrder||this.joinOrder;
      this.startMigration('graceful',true);
    }else if(msg.t==='hostLeaving'){
      if(msg.state)this.standby=msg.state;
      this.joinOrder=msg.joinOrder||this.joinOrder;
      this.startMigration('graceful',false);
    }else if(this.handlers.onEvent)this.handlers.onEvent(msg);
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
    const remaining=this.joinOrder.filter(id=>id!==this.joinOrder[0]);
    this.startMigration('lost',remaining[0]===this.profile.id);
  },
  migCancelled(migGen){
    return this.leaving||migGen!==this.migGen||!this.migrating;
  },
  cancelMigration(){
    /* the old host came back (e.g. its tab was hidden): stay its guest */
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
        this.migrating=false;this.migGen++;
        this.setupHost(peer);
        if(oldPeer&&oldPeer!==peer){try{oldPeer.destroy();}catch(e){}}
        this.migOldPeer=null;this.migOldConn=null;
        if(this.handlers.onMigrating)this.handlers.onMigrating(false);
        if(this.handlers.onBecomeHost)this.handlers.onBecomeHost(this.standby);
        return;
      }catch(e){
        attempt++;
        if(e.type==='unavailable-id'&&attempt>=3&&!this.migCancelled(migGen)){
          /* Somebody holds the id. If it is a legitimate new host
             (we were too slow), join them; if it is the old host
             still releasing it, keep claiming. Never just join the
             dying host and call it done — that was the freeze. */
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
    if(!this.migrating)return true; /* welcome/snap completed it */
    if(proof&&this.joinOrder[0]!==this.oldHostId){
      this.completeMigration();return true;
    }
    this.destroyGuestPeer(); /* old host still holding the id */
    return false;
  },
  async reconnectGuestLoop(migGen,reason){
    const remaining=this.joinOrder.filter(id=>id!==this.oldHostId);
    const rank=Math.max(0,remaining.indexOf(this.profile.id));
    const started=Date.now(),deadline=started+25000;
    await sleep(600+rank*400); /* give the successor a head start */
    while(Date.now()<deadline&&!this.migCancelled(migGen)){
      if(reason==='lost'&&this.hostResumed){this.cancelMigration();return;}
      const ok=await this.connectAsGuest(3500);
      if(this.migCancelled(migGen))return;
      if(ok){
        const proof=await this.waitProof(2500);
        if(!this.migrating)return; /* welcome/snap completed it */
        if(proof&&this.joinOrder[0]!==this.oldHostId){
          this.completeMigration();return;
        }
        this.destroyGuestPeer(); /* old host, or nobody answered */
      }
      /* If the successor never claims (they crashed too), the next
         player in line escalates and claims the city themselves. */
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
  /* Heartbeat watchdog: host snapshots arrive ~10x/sec and guest input
     ~15x/sec, so silence means trouble long before WebRTC notices. */
  startWatchdog(){
    clearInterval(this.watchdog);
    this.watchdog=setInterval(()=>{
      if(this.leaving)return;
      const now=Date.now();
      if(this.isHost){
        for(const rec of[...this.conns.values()])
          if(now-(rec.lastSeen||0)>20000){
            try{rec.conn.close();}catch(e){}
            this.dropGuest(rec.conn);
          }
      }else if(this.guestLive&&!this.migrating&&this.conn){
        if(typeof document!=='undefined'&&document.hidden){
          this.lastHostMsgAt=now; /* our own tab was asleep, not the host */
        }else if(now-this.lastHostMsgAt>4000){
          this.onHostGone();
        }
      }
    },500);
  },
  /* host -> all guests */
  broadcast(msg){
    if(!this.isHost)return;
    for(const rec of this.conns.values()){try{rec.conn.send(msg);}catch(e){}}
  },
  sendTo(id,msg){
    const rec=this.conns.get(id);
    if(rec){try{rec.conn.send(msg);}catch(e){}}
  },
  /* host: turn a joiner away (city full) and drop their link cleanly */
  rejectGuest(id,reason){
    const rec=this.conns.get(id);
    if(!rec)return;
    try{rec.conn.send({t:'full',reason:reason||null});}catch(e){}
    this.conns.delete(id);
    setTimeout(()=>{try{rec.conn.close();}catch(e){}},350);
  },
  /* guest -> host */
  sendInput(input){
    if(this.conn&&this.conn.open){try{this.conn.send({t:'input',id:this.profile.id,input});}catch(e){}}
  },
  sendAction(action){
    if(this.conn&&this.conn.open){try{this.conn.send({t:'action',id:this.profile.id,action});}catch(e){}}
  },
  /* Graceful leave. Host: hand the final state to the next connected
     player (successor), tell everyone else who is taking over. The
     same path serves leave-at-edge and host death respawn. */
  async leave(stateForSuccessor){
    this.leaving=true;this.gen++;this.migGen++;this.migrating=false;
    clearInterval(this.watchdog);this.watchdog=null;
    if(this.handlers.onMigrating)this.handlers.onMigrating(false);
    if(this.isHost&&this.conns.size){
      const aliveOrder=[this.profile.id].concat(
        this.joinOrder.slice(1).filter(id=>this.conns.has(id)));
      const successorId=aliveOrder[1];
      for(const[id,rec]of this.conns){
        try{
          if(id===successorId)rec.conn.send({t:'migrate',state:stateForSuccessor,joinOrder:aliveOrder});
          else rec.conn.send({t:'hostLeaving',state:stateForSuccessor,joinOrder:aliveOrder});
        }catch(e){}
      }
      await sleep(450);
    }else if(this.conn&&this.conn.open){
      try{this.conn.send({t:'bye',id:this.profile.id});}catch(e){}
      await sleep(150);
    }
    try{if(this.peer)this.peer.destroy();}catch(e){}
    if(this.migOldPeer&&this.migOldPeer!==this.peer){
      try{this.migOldPeer.destroy();}catch(e){}
    }
    this.peer=null;this.conn=null;this.conns=new Map();this.isHost=false;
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
    this.device=loadDevice();
    return this.configured;
  },
  async request(path,opts){
    if(!this.configured)return null;
    opts=opts||{};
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
      const url=this.base+path+(method==='GET'
        ?(path.includes('?')?'&':'?')+'_kw='+Date.now().toString(36)+
          Math.random().toString(36).slice(2,8):'');
      const res=await fetch(url,{
        method,headers,cache:'no-store',
        body:opts.body!=null?JSON.stringify(opts.body):undefined,
        signal:ctrl?ctrl.signal:undefined});
      let data=null;
      try{data=await res.json();}catch(e){}
      this.lastStatus=res.status;
      if(res.ok&&data&&data.ok){this.online=true;this.checked=true;this.lastError=null;return data;}
      this.lastError=(data&&data.error)||('HTTP '+res.status);
      /* auth rejected: forget the cached device registration so
         the next call re-registers before retrying */
      if(res.status===401&&opts.auth!==false)this.deviceEnsured=false;
      /* a reachable server that says no is still "online" */
      if(data)this.online=true;
      this.checked=true;
      return null;
    }catch(e){
      this.online=false;this.checked=true;this.lastError='unreachable';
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
  async progress(kaijuId,citySlug,entries,standingPct,peerId,cityAttrs){
    if(!this.configured)return null;
    return this.request('/api/progress',{method:'POST',
      body:{kaijuId,citySlug,entries,standingPct,peerId:peerId||null,cityAttrs:cityAttrs||undefined}});
  }
};
WorldAPI.init();
