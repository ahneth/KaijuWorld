/* Kaiju World v1.0.3 — net.js: PeerJS presence (world lobby) + city host links.
   GitHub static hosting, no own server: PeerJS Cloud is only the phone book
   (signaling); all game data travels peer-to-peer over WebRTC.
   Deterministic IDs: first player claims kaiju-world-v1-lobby (world host)
   and kaiju-world-v1-city-<city> (city host). Join-order migration passes
   hosting to the next player when a host leaves or crashes. */
"use strict";
const LOBBY_ID='kaiju-world-v1-lobby';
const cityPeerId=key=>'kaiju-world-v1-city-'+key;
const NET_DEBUG=false;
function netLog(){if(NET_DEBUG)console.log.apply(console,arguments);}
/* Create a Peer claiming a fixed id. Resolves {peer} or rejects {type}. */
function claimPeer(id,timeoutMs){
  return new Promise((resolve,reject)=>{
    if(typeof Peer==='undefined'){reject({type:'no-peerjs'});return;}
    let done=false;const peer=new Peer(id,{debug:0});
    const to=setTimeout(()=>{if(!done){done=true;try{peer.destroy();}catch(e){}reject({type:'timeout'});}},timeoutMs||7000);
    peer.on('open',()=>{if(!done){done=true;clearTimeout(to);resolve(peer);}});
    peer.on('error',err=>{if(!done){done=true;clearTimeout(to);try{peer.destroy();}catch(e){}
      reject({type:(err&&err.type)||'error'});}});
  });
}
function randomPeer(timeoutMs){
  return new Promise((resolve,reject)=>{
    if(typeof Peer==='undefined'){reject({type:'no-peerjs'});return;}
    let done=false;const peer=new Peer(undefined,{debug:0});
    const to=setTimeout(()=>{if(!done){done=true;try{peer.destroy();}catch(e){}reject({type:'timeout'});}},timeoutMs||7000);
    peer.on('open',()=>{if(!done){done=true;clearTimeout(to);resolve(peer);}});
    peer.on('error',err=>{if(!done){done=true;clearTimeout(to);try{peer.destroy();}catch(e){}
      reject({type:(err&&err.type)||'error'});}});
  });
}
function connectTo(peer,id,timeoutMs){
  return new Promise((resolve,reject)=>{
    let done=false;
    const conn=peer.connect(id,{reliable:true});
    const to=setTimeout(()=>{if(!done){done=true;try{conn.close();}catch(e){}reject({type:'timeout'});}},timeoutMs||8000);
    conn.on('open',()=>{if(!done){done=true;clearTimeout(to);resolve(conn);}});
    conn.on('error',err=>{if(!done){done=true;clearTimeout(to);reject({type:(err&&err.type)||'error'});}});
  });
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ================= WORLD PRESENCE =================
   Handlers: onRoster(rosterArray, joinOrderIds), onCities(citiesObj),
   onStatus(text, onlineBool). Roster entries: public profile + location. */
const Presence={
  peer:null,conn:null,isHost:false,online:false,profile:null,handlers:{},
  roster:[],joinOrder:[],cities:{},hostConns:new Map(),seq:0,retryTimer:null,stopped:false,networkDown:false,
  publicProfile(){
    const p=this.profile;if(!p)return null;
    return{id:p.id,name:p.name,species:p.species,colour:p.colour,dp:p.dp,
      level:levelFromDP(p.dp),location:p.location||'world',
      worldPos:p.worldPos||null};
  },
  async start(profile,handlers){
    this.profile=profile;this.handlers=handlers||{};this.stopped=false;
    this.cities=loadCityCache();
    await this.join(0);
  },
  status(txt,online){this.online=!!online;if(this.handlers.onStatus)this.handlers.onStatus(txt,this.online);},
  async join(rankDelay){
    if(this.stopped)return;
    if(rankDelay)await sleep(rankDelay);
    if(this.stopped)return;
    this.status('Connecting to Kaiju World…',false);
    try{
      const peer=await claimPeer(LOBBY_ID,4500);
      this.becomeHost(peer);
      return;
    }catch(e){
      if(e.type!=='unavailable-id'){
        this.networkDown=true;
        this.status('Offline — solo play 🌍',false);
        this.roster=[this.publicProfile()];this.joinOrder=[this.profile.id];
        this.emitRoster();this.scheduleRetry();return;
      }
    }
    /* lobby taken: join as guest */
    try{
      const peer=await randomPeer(6000);this.peer=peer;this.isHost=false;
      peer.on('error',()=>{});
      const conn=await connectTo(peer,LOBBY_ID,8000);
      this.conn=conn;
      conn.on('data',msg=>this.onHostMsg(msg));
      conn.on('close',()=>this.onHostGone());
      conn.on('error',()=>this.onHostGone());
      conn.send({t:'register',profile:this.publicProfile(),cities:this.cities});
      this.networkDown=false;this.status('Connected 🌍',true);
    }catch(e){
      this.networkDown=true;
      this.status('Offline — solo play 🌍',false);
      this.roster=[this.publicProfile()];this.joinOrder=[this.profile.id];
      this.emitRoster();this.scheduleRetry();
    }
  },
  scheduleRetry(){
    clearTimeout(this.retryTimer);
    this.retryTimer=setTimeout(()=>{if(!this.online&&!this.stopped)this.join(0);},25000);
  },
  becomeHost(peer){
    this.peer=peer;this.isHost=true;this.conn=null;this.hostConns=new Map();this.seq=0;
    const me=this.publicProfile();me.seq=this.seq++;
    this.roster=[me];this.joinOrder=[me.id];
    peer.on('connection',conn=>{
      conn.on('open',()=>{});
      conn.on('data',msg=>this.onGuestMsg(conn,msg));
      conn.on('close',()=>this.dropGuest(conn));
      conn.on('error',()=>this.dropGuest(conn));
    });
    peer.on('error',()=>{});
    peer.on('disconnected',()=>{try{peer.reconnect();}catch(e){}});
    this.networkDown=false;this.status('Connected — world host 🌍',true);
    this.emitRoster();this.broadcast();
  },
  onGuestMsg(conn,msg){
    if(!msg||!msg.t)return;
    if(msg.t==='register'&&msg.profile){
      const prof=msg.profile;prof.seq=this.seq++;
      this.hostConns.set(conn.peer,{conn,profile:prof});
      if(msg.cities)for(const k of CITY_KEYS)mergeCityState(this.cities,k,msg.cities[k]);
      saveCityCache(this.cities);
      this.rebuildRoster();this.broadcast();
    }else if(msg.t==='update'){
      const rec=this.hostConns.get(conn.peer);
      if(rec&&msg.profile){const seq=rec.profile.seq;rec.profile=msg.profile;rec.profile.seq=seq;}
      if(msg.cities){let ch=false;
        for(const k of CITY_KEYS)if(mergeCityState(this.cities,k,msg.cities[k]))ch=true;
        if(ch)saveCityCache(this.cities);}
      this.rebuildRoster();this.broadcast();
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
    const msg={t:'world',roster:this.roster,joinOrder:this.joinOrder,cities:this.cities};
    for(const rec of this.hostConns.values()){try{rec.conn.send(msg);}catch(e){}}
    this.emitRoster();
    if(this.handlers.onCities)this.handlers.onCities(this.cities);
  },
  onHostMsg(msg){
    if(!msg)return;
    if(msg.t==='world'){
      this.roster=msg.roster||[];this.joinOrder=msg.joinOrder||[];
      if(msg.cities){for(const k of CITY_KEYS)mergeCityState(this.cities,k,msg.cities[k]);
        saveCityCache(this.cities);
        if(this.handlers.onCities)this.handlers.onCities(this.cities);}
      this.emitRoster();
    }
  },
  onHostGone(){
    if(this.stopped||this.isHost)return;
    this.conn=null;this.online=false;
    this.status('World host left — reconnecting…',false);
    const order=this.joinOrder.filter(id=>id!==this.rosterHostId());
    const rank=Math.max(0,order.indexOf(this.profile.id));
    try{if(this.peer)this.peer.destroy();}catch(e){}
    this.peer=null;
    /* next in join order claims the lobby id first; others wait their turn */
    this.join(1200+rank*4500);
  },
  rosterHostId(){return this.joinOrder.length?this.joinOrder[0]:null;},
  emitRoster(){if(this.handlers.onRoster)this.handlers.onRoster(this.roster,this.joinOrder);},
  /* call whenever profile/location/dp or a city state changes */
  update(){
    if(this.isHost){this.rebuildRoster();this.broadcast();}
    else if(this.conn&&this.conn.open){
      try{this.conn.send({t:'update',profile:this.publicProfile(),cities:this.cities});}catch(e){}
    }else{
      this.roster=[this.publicProfile()];this.emitRoster();
    }
  },
  reportCity(key,state){
    mergeCityState(this.cities,key,state);saveCityCache(this.cities);
    if(this.handlers.onCities)this.handlers.onCities(this.cities);
    this.update();
  },
  stop(){this.stopped=true;clearTimeout(this.retryTimer);
    try{if(this.peer)this.peer.destroy();}catch(e){}this.peer=null;this.conn=null;}
};

/* ================= CITY LINK =================
   One link per city visit. Handlers supplied by the city game:
   onWelcome(data) guest accepted; onFull(); onSnapshot(msg); onEvent(msg);
   onJoin(profile) host side; onInput(id,input); onAction(id,action);
   onLeave(id); onBecomeHost(state) migration; onStatus(text). */
const CityLink={
  peer:null,conn:null,conns:new Map(),isHost:false,offline:false,cityKey:null,
  profile:null,handlers:{},joinOrder:[],leaving:false,standby:null,
  async enter(cityKey,profile,handlers){
    this.cityKey=cityKey;this.profile=profile;this.handlers=handlers||{};
    this.conns=new Map();this.leaving=false;this.offline=false;this.standby=null;
    if(Presence.networkDown){
      /* signaling already proven unreachable: solo-host at once, no long wait */
      this.isHost=true;this.offline=true;this.peer=null;
      if(this.handlers.onStatus)this.handlers.onStatus('Offline — solo city. Your DP still saves on this device.');
      return{role:'host',offline:true};
    }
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
    const ok=await this.connectAsGuest(0);
    return{role:ok?'guest':'failed'};
  },
  setupHost(peer){
    this.peer=peer;this.isHost=true;this.conn=null;
    peer.on('connection',conn=>{
      conn.on('data',msg=>this.onGuestData(conn,msg));
      conn.on('close',()=>this.dropGuest(conn));
      conn.on('error',()=>this.dropGuest(conn));
    });
    peer.on('error',()=>{});
    peer.on('disconnected',()=>{try{peer.reconnect();}catch(e){}});
  },
  async connectAsGuest(delayMs){
    if(delayMs)await sleep(delayMs);
    if(this.leaving)return false;
    try{
      const peer=await randomPeer(6000);this.peer=peer;this.isHost=false;
      peer.on('error',()=>{});
      const conn=await connectTo(peer,cityPeerId(this.cityKey),9000);
      this.conn=conn;
      conn.on('data',msg=>this.onHostData(msg));
      conn.on('close',()=>this.onHostGone());
      conn.on('error',()=>this.onHostGone());
      conn.send({t:'join',profile:Presence.publicProfile()});
      return true;
    }catch(e){return false;}
  },
  onGuestData(conn,msg){
    if(!msg||!msg.t)return;
    if(msg.t==='join'&&msg.profile){
      this.conns.set(msg.profile.id,{conn,profile:msg.profile});
      if(this.handlers.onJoin)this.handlers.onJoin(msg.profile,conn);
    }else if(msg.t==='input'){
      if(this.handlers.onInput)this.handlers.onInput(msg.id,msg.input);
    }else if(msg.t==='action'){
      if(this.handlers.onAction)this.handlers.onAction(msg.id,msg.action);
    }else if(msg.t==='bye'){
      this.dropGuest(conn);
    }
  },
  dropGuest(conn){
    for(const[id,rec]of this.conns)if(rec.conn===conn){
      this.conns.delete(id);
      if(this.handlers.onLeave)this.handlers.onLeave(id);
    }
  },
  onHostData(msg){
    if(!msg||!msg.t)return;
    if(msg.t==='welcome'){this.joinOrder=msg.joinOrder||[];
      if(this.handlers.onWelcome)this.handlers.onWelcome(msg);}
    else if(msg.t==='full'){if(this.handlers.onFull)this.handlers.onFull();}
    else if(msg.t==='snap'){this.joinOrder=msg.joinOrder||this.joinOrder;
      if(this.handlers.onSnapshot)this.handlers.onSnapshot(msg);}
    else if(msg.t==='standby'){this.standby=msg.state;this.joinOrder=msg.joinOrder||this.joinOrder;}
    else if(msg.t==='migrate'){
      this.standby=msg.state;this.joinOrder=msg.joinOrder||this.joinOrder;
      this.claimHostAfterMigration();
    }
    else if(msg.t==='hostLeaving'){
      if(this.handlers.onStatus)this.handlers.onStatus('City host is leaving — new host taking over…');
      const rank=Math.max(0,this.joinOrder.indexOf(this.profile.id));
      try{if(this.peer)this.peer.destroy();}catch(e){}
      this.peer=null;this.conn=null;
      this.reconnectGuest(2500+rank*1200);
    }
    else if(this.handlers.onEvent)this.handlers.onEvent(msg);
  },
  async reconnectGuest(delayMs){
    for(let i=0;i<6&&!this.leaving;i++){
      const ok=await this.connectAsGuest(i===0?delayMs:2500);
      if(ok)return;
    }
    if(!this.leaving&&this.handlers.onStatus)
      this.handlers.onStatus('Lost the city connection. Leave and enter again, please.');
  },
  onHostGone(){
    if(this.leaving||this.isHost)return;
    this.conn=null;
    const order=this.joinOrder.slice(1); /* drop old host */
    const rank=order.indexOf(this.profile.id);
    try{if(this.peer)this.peer.destroy();}catch(e){}
    this.peer=null;
    if(rank===0){
      if(this.handlers.onStatus)this.handlers.onStatus('City host vanished — you are the new host!');
      this.claimHostAfterMigration();
    }else{
      if(this.handlers.onStatus)this.handlers.onStatus('City host vanished — reconnecting to the new host…');
      this.reconnectGuest(3000+Math.max(0,rank)*1500);
    }
  },
  async claimHostAfterMigration(){
    for(let i=0;i<8&&!this.leaving;i++){
      try{
        const peer=await claimPeer(cityPeerId(this.cityKey),5000);
        this.setupHost(peer);
        if(this.handlers.onBecomeHost)this.handlers.onBecomeHost(this.standby);
        return;
      }catch(e){
        if(e.type==='unavailable-id'){
          /* somebody else claimed it first: join them as guest */
          const ok=await this.connectAsGuest(600);
          if(ok)return;
        }
        await sleep(1500);
      }
    }
    if(!this.leaving&&this.handlers.onStatus)
      this.handlers.onStatus('Could not take over the city. Leave and enter again, please.');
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
  rejectGuest(id){
    const rec=this.conns.get(id);
    if(!rec)return;
    try{rec.conn.send({t:'full'});}catch(e){}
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
  /* graceful leave. Host: hand final state to successor, tell guests. */
  async leave(stateForSuccessor){
    this.leaving=true;
    if(this.isHost&&this.conns.size){
      const order=this.joinOrder.slice();
      const successorId=order[1];
      for(const[id,rec]of this.conns){
        try{
          if(id===successorId)rec.conn.send({t:'migrate',state:stateForSuccessor,joinOrder:order});
          else rec.conn.send({t:'hostLeaving',joinOrder:order});
        }catch(e){}
      }
      await sleep(450);
    }else if(this.conn&&this.conn.open){
      try{this.conn.send({t:'bye',id:this.profile.id});}catch(e){}
      await sleep(150);
    }
    try{if(this.peer)this.peer.destroy();}catch(e){}
    this.peer=null;this.conn=null;this.conns=new Map();this.isHost=false;
  }
};
