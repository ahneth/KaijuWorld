/* Kaiju World v1.11.2 — kaiju.js: SD kaiju models */
"use strict";
/* ============ SD KAIJU MODELS ============ */
function addEyes(p,y,z,spread,s,eyeCol,glow){
  const refs={};
  const xEyes=new THREE.Group();xEyes.visible=false;p.add(xEyes);
  for(const sx of[-1,1]){
    const e=sph(p,eyeCol||'#1c2430',sx*spread,y,z,6.6*s,8.8*s,4*s,.3);
    if(glow){e.material=mat(eyeCol,.3,0,{emissive:new THREE.Color(eyeCol),emissiveIntensity:1.5});}
    sph(p,'#ffffff',sx*spread+2.4*s,y+3.2*s,z+3.4*s,2.5*s,2.5*s,1.6*s,.3);
    sph(p,'#ff8fab',sx*(spread+13*s),y-11*s,z-2*s,8.6*s,5.2*s,3.4*s,.7);
    for(const rz of[-.72,.72]){ /* dizzy X over each eye, shown when down */
      const bar=box(xEyes,'#263238',sx*spread,y,z+5.2*s,17*s,3.6*s,2.4*s,0,0,rz,.5);
      bar.castShadow=false;
    }
  }
  p.userData.eyeXs=xEyes;
  return refs;
}
function addMouth(p,x,y,z,s){
  const smile=add(p,new THREE.TorusGeometry(13*s,2.6*s,8,20,Math.PI*.8),mat('#40262a',.6),
    x,y,z,0,0,Math.PI*1.1);
  smile.castShadow=false;
  const open=new THREE.Group();open.position.set(x,y-3*s,z);
  sph(open,'#7b1f2a',0,0,0,17*s,13*s,7*s,.5);
  sph(open,'#ff8fa3',0,-6*s,3*s,10*s,5*s,4*s,.5);
  for(const dx of[-11,-4,3,10])cone(open,'#ffffff',dx*s,8*s,3*s,3*s,9*s,Math.PI,0,0,8,.4);
  open.visible=false;p.add(open);
  return{smile,open};
}
function limb(p,color,x,y,z,len,rad,footCol){
  const g=new THREE.Group();g.position.set(x,y,z);p.add(g);
  sph(g,color,0,-len*.42,0,rad,len*.55,rad,.62);
  sph(g,footCol||color,0,-len+4,rad*.55,rad*1.12,rad*.52,rad*1.45,.62);
  for(const dx of[-.62,0,.62])sph(g,'#fff8e1',dx*rad*1.3,-len+3,rad*1.85,rad*.26,rad*.2,rad*.3,.5);
  return g;
}
function tailChain(p,color,segs,rad,len,rise){
  const g=new THREE.Group();p.add(g);
  let x=0,y=0,z=0;
  for(let i=0;i<segs;i++){
    const r=rad*(1-i/(segs+1.6));
    sph(g,color,x,y,z-len*(i+.5)/segs,r,r*.88,r*1.25,.62);
    y+=rise/segs;
  }
  return g;
}
function addChargeGlow(parent,x,y,z,color){
  const g=sph(parent,color,x,y,z,8,8,8,.35);
  g.material=mat(color,.35,0,{emissive:new THREE.Color(color),emissiveIntensity:2.6,transparent:true,opacity:.95});
  g.visible=false;g.castShadow=false;return g;
}
function buildKaijuInner(kind,colourHex){
  /* v1.18.0: ALL SIX kaiju use the approved true-3D models
     (kaiju3d.js). The classic SD models below remain as the
     fail-safe and for any generic/config species.
     FAIL-SAFE: if a species' 3D build throws on any phone, that
     species alone is disabled for the session and falls through
     to its classic model — entering a city must never hang.
     v1.18.1: the 3D result is also VALIDATED (group/body/kind)
     so a half-built model can never reach the city loop. */
  if(typeof buildKaiju3D==='function'&&
     typeof kaiju3dEnabled==='function'&&kaiju3dEnabled(kind)){
    try{
      const R3=buildKaiju3D(kind,colourHex);
      if(!R3||!R3.group||!R3.body||R3.kind!==kind)
        throw new Error('3D '+kind+' model incomplete');
      return R3;
    }catch(e){
      try{disableKaiju3D(kind);}catch(_){}
      if(typeof console!=='undefined'&&console.warn)
        console.warn('3D '+kind+' build failed, classic model used',e);
      if(typeof window!=='undefined')
        window.KW_LAST_MODEL_ERROR='3D '+kind+' build: '+
          ((e&&e.message)||e);
    }
  }
  const C=colourHex||null;
  const sh=(hex,f)=>C?shadeHex(C,f):hex;
  const group=new THREE.Group(),body=new THREE.Group();group.add(body);
  const R={group,body,kind,heads:[],wings:[]};
  if(kind==='godzilla'){
    /* v1.18.5: same palette as the 3D model — chosen colour is
       the skin, Godzilla deeper, base grey near-black */
    const pal=(C&&typeof k3Palette==='function')?k3Palette(C,'godzilla'):null;
    const skin=pal?pal.main:sh('#2e3238',1),dark=pal?pal.dark:sh('#1e2126',.72),
      light=pal?pal.light:sh('#454b53',1.25);
    R.tail=tailChain(body,dark,5,25,150,26);R.tail.position.set(0,52,-38);
    R.legL=limb(body,dark,-27,54,4,54,21,'#2b2f34');
    R.legR=limb(body,dark,27,54,4,54,21,'#2b2f34');
    sph(body,skin,0,86,0,54,60,50,.58);
    sph(body,'#c9c2b2',0,72,30,34,44,26,.65); /* cream belly, as 3D */
    for(let i=0;i<3;i++){
      const ring=add(body,new THREE.TorusGeometry(25-i*2,2.2,8,24,Math.PI*.85),mat('#6e757c',.7),
        0,92-i*19,52,0,0,Math.PI*1.08);
      ring.castShadow=false;
    }
    R.armL=limb(body,dark,-48,112,10,44,14);
    R.armR=limb(body,dark,48,112,10,44,14);
    R.armL.rotation.z=.5;R.armR.rotation.z=-.5;
    // bluish spikes all down the back spine
    R.finMat=new THREE.MeshStandardMaterial({color:new THREE.Color('#6db3e8'),roughness:.38,
      emissive:new THREE.Color('#2f8fe8'),emissiveIntensity:.45});
    [[0,168,-22,27],[0,158,-42,33],[0,140,-58,36],[0,116,-68,31],[0,90,-74,26],[0,64,-76,21]].forEach(f=>{
      const fin=add(body,new THREE.ConeGeometry(f[3]*.62,f[3]*1.55,4),R.finMat,f[0],f[1],f[2],-.32,Math.PI/4,0);
      fin.scale.z=.42;
    });
    for(let i=0;i<4;i++){ // spikes continue down the tail
      const fin=add(R.tail,new THREE.ConeGeometry(11-i*1.8,26-i*3.4,4),R.finMat,0,24-i*1.5,-34-i*30,-.5,Math.PI/4,0);
      fin.scale.z=.42;
    }
    const head=new THREE.Group();head.position.set(0,158,8);body.add(head);R.heads.push(head);
    sph(head,skin,0,0,0,50,45,46,.58);
    sph(head,light,0,-13,32,35,27,30,.58);
    sph(head,'#22262b',-13,2,58,4.6,3.6,3);sph(head,'#22262b',13,2,58,4.6,3.6,3);
    sph(head,dark,-19,22,34,16,9,12);sph(head,dark,19,22,34,16,9,12);
    for(let i=0;i<3;i++){const fin=add(head,new THREE.ConeGeometry(8-i,19-i*2.5,4),R.finMat,0,42-i*3,-14-i*13,-.4,Math.PI/4,0);fin.scale.z=.42;}
    addEyes(head,6,42,19,1.05);
    R.mouth=addMouth(head,0,-24,54,1.05);
    R.chargeGlow=addChargeGlow(head,0,-22,62,'#7fe3ff');
    R.mouthY=134;
  }
  else if(kind==='ghidorah'){
    const skin=sh('#f2b63c',1),dark=sh('#d99a26',.78),light=sh('#ffd166',1.22);
    R.tail=tailChain(body,dark,4,17,128,20);R.tail.position.set(-15,50,-36);
    const tail2=tailChain(body,dark,4,17,128,20);tail2.position.set(15,50,-36);R.tail2=tail2;
    sph(body,dark,-52,26,-150,17,11,20);sph(body,dark,52,26,-150,17,11,20);
    R.legL=limb(body,dark,-26,54,4,54,20,'#b97e14');
    R.legR=limb(body,dark,26,54,4,54,20,'#b97e14');
    sph(body,light,0,86,0,52,59,49,.55);
    sph(body,'#fff3d6',0,72,29,33,43,25,.65);
    for(let i=0;i<3;i++){
      const ring=add(body,new THREE.TorusGeometry(24-i*2,2.2,8,24,Math.PI*.85),mat('#d9a84e',.7),
        0,92-i*19,50,0,0,Math.PI*1.08);
      ring.castShadow=false;
    }
    // wings — ALL yellow, lighter than the body (v1.18.4,
    // matching the 3D model; both wings the same, no dark side)
    const wingCol='#ffe08a'; /* always yellow, even if tinted */
    for(const sx of[-1,1]){
      const wing=new THREE.Group();wing.position.set(sx*34,124,-16);body.add(wing);
      const shape=new THREE.Shape();
      shape.moveTo(0,0);shape.quadraticCurveTo(sx*88,64,sx*140,34);
      shape.quadraticCurveTo(sx*104,8,sx*112,-24);
      shape.quadraticCurveTo(sx*66,-8,sx*60,-40);
      shape.quadraticCurveTo(sx*28,-18,0,-30);shape.closePath();
      const mem=add(wing,new THREE.ExtrudeGeometry(shape,{depth:4,bevelEnabled:false}),
        mat(wingCol,.6,0,{side:THREE.DoubleSide}),0,0,-2);
      cyl(wing,wingCol,sx*56,26,0,5,7,124,0,0,sx*1.12,10);
      wing.rotation.z=sx*.18;
      R.wings.push({g:wing,sx});
    }
    // three necks + heads
    const headPos=[[-52,196,6],[0,228,14],[52,196,6]];
    headPos.forEach((hp,i)=>{
      const curve=new THREE.CatmullRomCurve3([
        new THREE.Vector3(hp[0]*.32,118,4),
        new THREE.Vector3(hp[0]*.78,152,2),
        new THREE.Vector3(hp[0],hp[1]-24,hp[2]-2)]);
      add(body,new THREE.TubeGeometry(curve,12,16.5,12),mat(dark,.58),0,0,0);
      const head=new THREE.Group();head.position.set(hp[0],hp[1],hp[2]);body.add(head);
      head.userData.base={x:hp[0],y:hp[1],z:hp[2],ph:i*2.1};
      sph(head,skin,0,0,0,32,28,30,.55);
      sph(head,light,0,-9,22,21,16,20,.55);
      sph(head,'#8a5f10',-8,1,40,3.6,2.8,2.4);sph(head,'#8a5f10',8,1,40,3.6,2.8,2.4);
      for(const sx of[-1,1])
        cone(head,'#fff3d6',sx*17,30,-6,5,42,.5,0,-sx*.55,10,.45);
      for(const dx of[-13,0,13])cone(head,dark,dx,27,-13,6,24,-.35,0,0,8);
      addEyes(head,4,27,13,.78);
      head.userData.chargeGlow=addChargeGlow(head,0,-15,44,'#ffe14d');
      const m=addMouth(head,0,-17,38,.78);
      head.userData.mouth=m;
      R.heads.push(head);
    });
    R.mouth=R.heads[1].userData.mouth;
    R.mouthY=212;
  }
  else if(kind==='gamera'){
    /* SD Gamera: chubby green body, cream belly, huge domed shell with
       hexagon plates readable from behind, lower-jaw tusks. */
    const skin=sh('#5da85a',1),dark=sh('#3f7d43',.7),light=sh('#8fce7e',1.28),shellCol=sh('#4e5d3a',.62);
    R.tail=tailChain(body,dark,3,15,78,10);R.tail.position.set(0,42,-46);
    R.legL=limb(body,dark,-30,54,8,54,22,'#356b39');
    R.legR=limb(body,dark,30,54,8,54,22,'#356b39');
    sph(body,skin,0,84,4,56,58,50,.58);
    sph(body,'#f3e5c3',0,70,34,37,47,26,.66); /* cream belly / plastron */
    for(let i=0;i<3;i++){
      const ring=add(body,new THREE.TorusGeometry(26-i*2,2.4,8,24,Math.PI*.85),mat('#d9c69a',.72),
        0,92-i*20,56,0,0,Math.PI*1.08);
      ring.castShadow=false;
    }
    box(body,'#e7d7ae',0,70,58,5,74,4,0,0,0,.7);
    /* domed shell */
    const shell=new THREE.Group();shell.position.set(0,96,-24);body.add(shell);R.shell=shell;
    sph(shell,shellCol,0,-4,-10,63,57,42,.72);
    const rim=add(shell,new THREE.TorusGeometry(57,8.5,12,40),mat(sh('#8a9a5b',.95),.68),0,-4,6,0,0,0);
    rim.scale.set(1.06,.98,1);
    const plateCols=C?[shadeHex(C,.7),shadeHex(C,.82),shadeHex(C,.64),shadeHex(C,.9)]:['#5c6e42','#687a4a','#54663c','#71834f'];
    const plates=[[0,28],[0,0],[0,-30],[-27,18],[27,18],[-31,-12],[31,-12],[-21,-40],[21,-40],[-47,-2],[47,-2]];
    plates.forEach((pp,i)=>{
      const px=pp[0],py=pp[1];
      const pz=-10-Math.sqrt(Math.max(60,42*42*(1-(px/63)*(px/63)-((py+4)/57)*((py+4)/57))))*.92;
      const plate=cyl(shell,plateCols[i%4],px,py,pz,17,19,8,Math.PI/2,0,0,6,.78);
      plate.rotation.y=px*.006;plate.rotation.x=Math.PI/2-py*.005;
      const dot=sph(shell,'#93a86b',px,py,pz-5,4.4,4.4,2.6,.7);dot.castShadow=false;
    });
    for(let i=0;i<9;i++){ /* shell-edge spikes */
      const a=(i/8-.5)*Math.PI*1.5;
      cone(shell,'#d9c69a',Math.sin(a)*63,Math.cos(a)*55-4,-2,6,20,0,0,-a,8,.6);
    }
    /* jet holes + fire jets for JET SPIN (hidden until spinning) */
    R.jets=[];
    [[-60,2,1],[60,2,-1],[-40,-48,1],[40,-48,-1]].forEach(jp=>{
      sph(shell,'#26331f',jp[0],jp[1],10,11,11,6,.8);
      const jet=cone(shell,'#ff9a3c',jp[0]-jp[2]*26,jp[1],10,13,52,0,0,jp[2]*Math.PI/2,14,.4);
      jet.material=mat('#ff9a3c',.4,0,{emissive:new THREE.Color('#ff7a00'),emissiveIntensity:2,transparent:true,opacity:.94});
      jet.castShadow=false;jet.visible=false;R.jets.push(jet);
      const core=cone(shell,'#ffe082',jp[0]-jp[2]*18,jp[1],10,6.5,34,0,0,jp[2]*Math.PI/2,12,.4);
      core.material=mat('#ffe082',.4,0,{emissive:new THREE.Color('#ffb300'),emissiveIntensity:2.2,transparent:true,opacity:.95});
      core.castShadow=false;core.visible=false;R.jets.push(core);
    });
    R.armL=limb(body,skin,-54,112,16,44,15,dark);
    R.armR=limb(body,skin,54,112,16,44,15,dark);
    R.armL.rotation.z=.5;R.armR.rotation.z=-.5;
    const head=new THREE.Group();head.position.set(0,166,16);body.add(head);R.heads.push(head);
    sph(head,skin,0,0,0,47,43,43,.58);
    sph(head,light,0,-14,30,34,26,29,.58);
    sph(head,'#2e4d2a',-12,0,56,4.4,3.4,3);sph(head,'#2e4d2a',12,0,56,4.4,3.4,3);
    sph(head,dark,-20,20,32,16,9,12);sph(head,dark,20,20,32,16,9,12);
    for(const sx of[-1,1]) /* white tusks up from the lower jaw */
      cone(head,'#fff8e1',sx*24,-22,48,7,30,0,0,-sx*.16,10,.42);
    for(let i=0;i<3;i++)cone(head,dark,(i-1)*16,42,-8-Math.abs(i-1)*4,6,20,-.35,0,(1-i)*.3,8,.6);
    addEyes(head,7,40,19,1.05);
    R.mouth=addMouth(head,0,-26,52,1.02);
    R.chargeGlow=addChargeGlow(head,0,-24,62,'#ffb74d');
    R.mouthY=142;
    /* base transforms so JET SPIN can tuck limbs/head into the shell */
    R.base={head:head.position.clone(),armL:R.armL.position.clone(),armR:R.armR.position.clone(),
      legL:R.legL.position.clone(),legR:R.legR.position.clone(),tail:R.tail.position.clone()};
  }
  else if(kind==='mecha'){ // MECHA
    const steel=sh('#d3dbe0',1.05),darkSteel=sh('#a7b4bc',.8),darker=sh('#7e8d96',.58);
    R.tail=tailChain(body,darkSteel,5,22,140,22);R.tail.position.set(0,54,-40);
    for(let i=0;i<4;i++)add(R.tail,new THREE.TorusGeometry(19-i*2.6,2.6,8,20),mat(darker,.45,.6),
      0,4+i*5,-30-i*27,0,0,0);
    // rocket pack + fins
    box(body,darkSteel,0,116,-52,44,74,26,0,0,0,.42,.55);
    box(body,'#e8eef2',0,146,-52,44,16,27,0,0,0,.5,.3);
    R.finMat=new THREE.MeshStandardMaterial({color:new THREE.Color('#e2e9ed'),roughness:.28,metalness:.65,
      emissive:new THREE.Color('#a9cfe8'),emissiveIntensity:.18});
    [[0,176,-44,26],[0,164,-60,30],[0,140,-70,26]].forEach(f=>{
      const fin=add(body,new THREE.ConeGeometry(f[3]*.6,f[3]*1.5,4),R.finMat,f[0],f[1],f[2],-.3,Math.PI/4,0);
      fin.scale.z=.4;
    });
    R.flame=cone(body,'#cfe6f5',0,62,-58,15,46,Math.PI,0,0,16,.4);
    R.flame.material=mat('#cfe6f5',.4,0,{emissive:new THREE.Color('#7fc4ff'),emissiveIntensity:1.7,transparent:true,opacity:.92});
    R.flame.visible=false;
    R.legL=new THREE.Group();R.legL.position.set(-27,56,2);body.add(R.legL);
    R.legR=new THREE.Group();R.legR.position.set(27,56,2);body.add(R.legR);
    for(const leg of[R.legL,R.legR]){
      box(leg,darkSteel,0,-26,0,36,54,40,0,0,0,.42,.55);
      box(leg,darker,0,-52,8,44,15,58,0,0,0,.45,.55);
      for(const dx of[-14,0,14])box(leg,'#e2e9ed',dx,-54,40,10,8,14,0,0,0,.4,.5);
    }
    box(body,steel,0,96,0,104,98,88,0,0,0,.38,.55);
    box(body,'#f2f6f8',0,104,40,74,64,16,0,0,0,.35,.5);
    cyl(body,'#8b99a3',0,104,52,23,23,16,Math.PI/2,0,0,24,.4,.6);
    R.chest=sph(body,'#f4f9fb',0,104,60,15,15,9,.3);
    R.chestMat=new THREE.MeshStandardMaterial({color:new THREE.Color('#f4f9fb'),roughness:.25,metalness:.4,
      emissive:new THREE.Color('#bfe0ff'),emissiveIntensity:1.1});
    R.chest.material=R.chestMat;
    sph(body,'#ffffff',-5,110,67,4.6,4.6,3,.3);
    for(let i=0;i<3;i++)box(body,darkSteel,0,58-i*13,44,52,6,6,0,0,0,.45,.5);
    // arms with missile pods
    for(const sx of[-1,1]){
      const arm=new THREE.Group();arm.position.set(sx*56,126,4);body.add(arm);
      box(arm,steel,sx*8,-16,0,40,44,44,0,0,0,.4,.55);
      box(arm,'#e8eef2',sx*8,2,0,41,13,45,0,0,0,.5,.3);
      for(const dy of[-6,-20,-34])cyl(arm,'#5d6b74',sx*8,dy,23,6.4,6.4,6,Math.PI/2,0,0,14,.5,.4);
      box(arm,darkSteel,sx*10,-58,4,32,34,36,0,0,0,.42,.55);
      for(const dx of[-10,0,10])cone(arm,'#e2e9ed',sx*10+dx,-82,10,4.6,15,Math.PI,0,0,8,.4);
      arm.rotation.z=sx*.22;
      if(sx<0)R.armL=arm;else R.armR=arm;
    }
    const head=new THREE.Group();head.position.set(0,172,6);body.add(head);R.heads.push(head);
    box(head,steel,0,0,0,88,68,76,0,0,0,.36,.55);
    box(head,darkSteel,0,-18,38,58,34,30,0,0,0,.4,.55);
    for(const dx of[-16,0,16])box(head,'#5d6b74',dx,-16,54,6,17,3);
    for(const dx of[-16,0,16])cone(head,'#ffffff',dx,-40,48,4.4,13,Math.PI,0,0,8,.4);
    cone(head,'#e8eef2',-52,14,-8,13,44,0,0,1.25,4,.5);
    cone(head,'#e8eef2',52,14,-8,13,44,0,0,-1.25,4,.5);
    cyl(head,darkSteel,-8,52,-6,3,4,46,0,0,.22,10,.4,.6);
    R.beacon=sph(head,'#eef4f8',-14,76,-6,8);
    R.beaconMat=new THREE.MeshStandardMaterial({color:new THREE.Color('#eef4f8'),roughness:.25,metalness:.4,
      emissive:new THREE.Color('#cfe8ff'),emissiveIntensity:1.6});
    R.beacon.material=R.beaconMat;
    addEyes(head,12,39,20,1.02,'#eaf6ff',true);
    R.mouth=addMouth(head,0,-30,52,.9);
    R.chargeGlow=addChargeGlow(body,0,104,72,'#cfe8ff');
    R.mouthY=142;
  }

  else if(kind==='mothra'){
    /* SD Mothra: fuzzy cream body (recolours), huge patterned wings
       with signature orange/black/white eye-spots, feathery antennae,
       big blue eyes. Hovers — app.js lifts the whole group. */
    const skin=sh('#f3e5c3',1),dark=sh('#d9c69a',.78),light=sh('#fff8e1',1.18);
    R.abdomen=tailChain(body,dark,4,20,104,16);R.abdomen.position.set(0,66,-34);
    for(let i=0;i<3;i++){ /* abdomen stripes */
      const ring=add(R.abdomen,new THREE.TorusGeometry(17-i*2.4,3,8,20),
        mat('#8d6e63',.7),0,4+i*5,-34-i*26,0,0,0);
      ring.castShadow=false;
    }
    R.legL=limb(body,dark,-22,58,10,40,11,'#8d6e63');
    R.legR=limb(body,dark,22,58,10,40,11,'#8d6e63');
    R.legL.rotation.x=.35;R.legR.rotation.x=.35; /* dangling while hovering */
    sph(body,skin,0,92,2,50,56,47,.85); /* fuzzy thorax */
    sph(body,light,0,78,32,32,42,24,.85);
    for(let i=0;i<14;i++){ /* fuzz tufts */
      const a=i/14*Math.PI*2;
      sph(body,i%2?skin:light,Math.cos(a)*46,92+Math.sin(a)*42,10,13,13,13,.95);
    }
    R.armL=limb(body,dark,-42,108,16,38,11,'#8d6e63');
    R.armR=limb(body,dark,42,108,16,38,11,'#8d6e63');
    R.armL.rotation.z=.65;R.armR.rotation.z=-.65;
    /* wings: big upper + smaller lower, eye-spots keep signature colours */
    for(const sx of[-1,1]){
      const wing=new THREE.Group();wing.position.set(sx*30,126,-14);body.add(wing);
      const upper=new THREE.Shape();
      upper.moveTo(0,0);upper.quadraticCurveTo(sx*96,92,sx*168,66);
      upper.quadraticCurveTo(sx*176,18,sx*128,-16);
      upper.quadraticCurveTo(sx*70,-30,0,-22);upper.closePath();
      const mem=add(wing,new THREE.ExtrudeGeometry(upper,{depth:3.5,bevelEnabled:false}),
        mat('#f6c453',.6,0,{side:THREE.DoubleSide,transparent:true,opacity:.96}),0,0,-2); /* wings fixed orange/yellow (v1.18.5, as 3D) */
      const lower=new THREE.Shape();
      lower.moveTo(0,-14);lower.quadraticCurveTo(sx*84,-6,sx*116,-52);
      lower.quadraticCurveTo(sx*92,-102,sx*40,-88);
      lower.quadraticCurveTo(sx*8,-60,0,-14);lower.closePath();
      add(wing,new THREE.ExtrudeGeometry(lower,{depth:3.5,bevelEnabled:false}),
        mat('#fb8c00',.6,0,{side:THREE.DoubleSide,transparent:true,opacity:.96}),0,0,-4);
      /* signature eye-spots + bands (stay orange/black/white in any colour) */
      const spot=(x,y,r)=>{
        sph(wing,'#263238',x,y,3,r,r*.82,3,.6);
        sph(wing,'#ffffff',x,y,5,r*.62,r*.5,3,.6);
        sph(wing,'#e64a19',x,y,7,r*.34,r*.28,3,.6);
      };
      spot(sx*128,42,25);spot(sx*76,-52,19);spot(sx*52,30,13);
      /* same eye-spots on the back so she reads from behind too */
      const spotB=(x,y,r)=>{
        sph(wing,'#263238',x,y,-5,r,r*.82,3,.6);
        sph(wing,'#ffffff',x,y,-7,r*.62,r*.5,3,.6);
        sph(wing,'#e64a19',x,y,-9,r*.34,r*.28,3,.6);
      };
      spotB(sx*128,42,25);spotB(sx*76,-52,19);spotB(sx*52,30,13);
      for(const bx of[44,86,132])
        sph(wing,'#263238',sx*bx,58-bx*.28,3,9,20,3,.65);
      cyl(wing,dark,sx*66,34,0,4.6,6.4,150,0,0,sx*1.18,10);
      wing.rotation.z=sx*.22;
      R.wings.push({g:wing,sx});
    }
    const head=new THREE.Group();head.position.set(0,162,14);body.add(head);R.heads.push(head);
    sph(head,skin,0,0,0,46,43,43,.85);
    sph(head,light,0,-15,29,33,26,28,.85);
    for(const sx of[-1,1]){ /* feathery antennae */
      cyl(head,dark,sx*20,46,-4,3,4,58,0,0,-sx*.5,8,.7);
      for(let i=0;i<4;i++)
        sph(head,'#d9c69a',sx*(30+i*7),58+i*9,-4,9-i,5,4,.85);
      const eye=sph(head,'#1565c0',sx*20,8,36,12,15,9,.3); /* big blue eyes */
      eye.material=mat('#1565c0',.3,0,{emissive:new THREE.Color('#42a5f5'),emissiveIntensity:.85});
      sph(head,'#ffffff',sx*20+4,14,44,4,4,2.4,.3);
      sph(head,'#ff8fab',sx*36,-8,34,9,6,4,.7);
    }
    R.mouth=addMouth(head,0,-24,50,.95);
    R.chargeGlow=addChargeGlow(head,0,-22,60,'#b8e62e'); /* yellowish-green */
    R.mouthY=140;
  }
  else if(kind==='kong'){
    /* SD King Kong: dark fur (recolours), tan chest + face, huge long
       arms with knuckle fists, heavy brow, fangs, battle scars. */
    const fur=sh('#4e342e',1),dark=sh('#33231f',.7),tan='#d7a679',tanDark='#b97e4e';
    R.legL=limb(body,dark,-30,56,4,56,23,'#241816');
    R.legR=limb(body,dark,30,56,4,56,23,'#241816');
    sph(body,fur,0,92,0,58,62,52,.82);
    sph(body,tan,0,88,34,40,50,28,.72); /* bare chest */
    sph(body,tanDark,-19,108,54,17,15,10,.7);
    sph(body,tanDark,19,108,54,17,15,10,.7);
    for(let i=0;i<3;i++){ /* chest scars */
      const scar=box(body,'#f3e0c8',-14+i*13,84-i*9,60,4,26,3,0,0,.5,.7);
      scar.castShadow=false;
    }
    /* smooth ape back/shoulders (v1.6.1): one flattened fur shell,
       no bumps/tufts sticking out of his back */
    sph(body,fur,0,112,-24,54,48,34,.86);
    sph(body,dark,0,128,-30,44,30,26,.88);
    /* long grappler arms ending in big knuckle fists */
    for(const sx of[-1,1]){
      const arm=new THREE.Group();arm.position.set(sx*54,124,8);body.add(arm);
      sph(arm,fur,sx*10,-34,2,21,44,21,.82);
      sph(arm,dark,sx*16,-82,8,18,36,18,.82);
      sph(arm,tanDark,sx*18,-122,16,24,20,26,.72); /* fist */
      for(const dx of[-14,-5,5,14])
        sph(arm,tan,sx*18+dx,-132,34,7.5,7,8,.65); /* knuckles */
      arm.rotation.z=sx*.34;
      if(sx<0)R.armL=arm;else R.armR=arm;
    }
    const head=new THREE.Group();head.position.set(0,168,12);body.add(head);R.heads.push(head);
    sph(head,fur,0,4,-4,50,48,46,.82);
    sph(head,tan,0,-10,30,38,34,30,.72); /* face */
    sph(head,tanDark,0,18,42,40,15,20,.72); /* heavy brow ridge */
    sph(head,'#5d4037',-12,-2,58,5,4,3.4);sph(head,'#5d4037',12,-2,58,5,4,3.4);
    for(const sx of[-1,1]){
      sph(head,fur,sx*48,10,2,13,16,8,.85); /* ears */
      sph(head,tan,sx*50,10,7,7,9,4,.75);
      cone(head,'#fff8e1',sx*21,-30,50,6.5,27,0,0,-sx*.14,10,.42); /* fangs */
    }
    addEyes(head,6,50,18,1.0,'#2b1a12');
    R.mouth=addMouth(head,0,-28,56,1.05);
    R.chargeGlow=addChargeGlow(head,0,-26,66,'#ffb74d');
    R.mouthY=140;
    /* CHEST-BEAT RED GLOW (v1.6.1): no rings — just a soft
       pulsing red glow hugging the body plus a flat ground glow.
       Fresnel-style shell (brightest at silhouette edge) + inner
       halo; pulsed/faded in animateKaiju from opts.buffT. */
    const aura=new THREE.Group();aura.position.y=104;aura.visible=false;
    const glowMat=(color,opacity)=>new THREE.MeshBasicMaterial({color,
      transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide});
    const shell=new THREE.Mesh(new THREE.SphereGeometry(88,28,20),
      glowMat(0xe60000,.2));
    shell.scale.set(.94,1.16,.94);shell.renderOrder=8;aura.add(shell);
    const core=new THREE.Mesh(new THREE.SphereGeometry(72,24,18),
      glowMat(0xff2a00,.15));
    core.scale.set(.92,1.2,.92);core.renderOrder=8;aura.add(core);
    const ground=new THREE.Mesh(new THREE.CircleGeometry(104,40),
      glowMat(0xff2222,.3));
    ground.position.y=-100;ground.rotation.x=-Math.PI/2;
    ground.renderOrder=7;aura.add(ground);
    aura.traverse(o=>{o.castShadow=false;o.receiveShadow=false;});
    body.add(aura);
    R.buffAura={group:aura,shell,core,ground};
  }
  else{ // GENERIC config species: cute winged kaiju, tinted by colour
    const skin=sh('#8e6cc8',1),dark=sh('#684a9e',.72),light=sh('#b79ae0',1.25);
    const accent=(typeof speciesDef==='function'?speciesDef(kind).color:'#ffd23f');
    R.tail=tailChain(body,dark,4,20,132,34);R.tail.position.set(0,50,-40);
    R.legL=limb(body,dark,-27,54,4,54,20,'#4c3575');
    R.legR=limb(body,dark,27,54,4,54,20,'#4c3575');
    sph(body,skin,0,88,0,53,60,49,.58);
    sph(body,'#fff3d6',0,72,30,34,45,26,.66);
    for(let i=0;i<3;i++){
      const ring=add(body,new THREE.TorusGeometry(25-i*2,2.2,8,24,Math.PI*.85),
        mat('#d9c69a',.7),0,94-i*19,52,0,0,Math.PI*1.08);
      ring.castShadow=false;
    }
    for(const sx of[-1,1]){ /* big friendly wings */
      const wing=new THREE.Group();wing.position.set(sx*36,122,-18);body.add(wing);
      const shape=new THREE.Shape();
      shape.moveTo(0,0);shape.quadraticCurveTo(sx*92,78,sx*148,42);
      shape.quadraticCurveTo(sx*112,12,sx*122,-28);
      shape.quadraticCurveTo(sx*72,-8,sx*64,-48);
      shape.quadraticCurveTo(sx*30,-20,0,-34);shape.closePath();
      const mem=add(wing,new THREE.ExtrudeGeometry(shape,{depth:4,bevelEnabled:false}),
        mat(accent,.55,0,{side:THREE.DoubleSide,transparent:true,opacity:.92}),0,0,-2);
      mem.castShadow=false;
      cyl(wing,dark,sx*58,30,0,5,7,132,0,0,sx*1.08,10);
      sph(wing,'#ffffff',sx*96,34,4,13,9,3,.5);
      sph(wing,'#ffffff',sx*70,2,4,9,7,3,.5);
      wing.rotation.z=sx*.16;
      R.wings.push({g:wing,sx});
    }
    R.armL=limb(body,skin,-50,112,12,44,14,dark);
    R.armR=limb(body,skin,50,112,12,44,14,dark);
    R.armL.rotation.z=.5;R.armR.rotation.z=-.5;
    for(let i=0;i<4;i++){
      const fin=cone(body,accent,0,150-i*27,-48-i*8,13-i*1.5,34-i*4,-.35,0,0,8,.5);
      fin.scale.z=.45;
    }
    const head=new THREE.Group();head.position.set(0,164,10);body.add(head);R.heads.push(head);
    sph(head,skin,0,0,0,49,45,45,.58);
    sph(head,light,0,-14,31,35,27,30,.58);
    sph(head,'#2b2140',-13,1,57,4.6,3.6,3);sph(head,'#2b2140',13,1,57,4.6,3.6,3);
    for(const sx of[-1,1]){ /* antennae with glowing tips */
      cyl(head,dark,sx*22,48,-4,3.2,4.2,54,0,0,-sx*.42,8,.55);
      const tip=sph(head,accent,sx*34,76,-4,9,9,9,.35);
      tip.material=mat(accent,.35,0,{emissive:new THREE.Color(accent),
        emissiveIntensity:1.5});
      cone(head,'#fff8e1',sx*28,34,-16,7,30,.35,0,-sx*.5,8,.5);
    }
    addEyes(head,7,42,19,1.08);
    R.mouth=addMouth(head,0,-25,53,1.05);
    R.chargeGlow=addChargeGlow(head,0,-23,62,accent);
    R.mouthY=140;
  }
  return R;
}
/* v1.18.1 NEVER-THROW build: 3D -> classic -> empty model.
   City entry must complete for EVERY species on EVERY phone,
   even if a model builder hits a phone-specific snag. */
function emptyKaijuModel(kind){
  const group=new THREE.Group(),body=new THREE.Group();
  group.add(body);
  return{group,body,kind,heads:[],wings:[],emptyModel:true};
}
function buildKaiju(kind,colourHex){
  try{return buildKaijuInner(kind,colourHex);}
  catch(e){
    try{disableKaiju3D(kind);}catch(_){}
    if(typeof console!=='undefined'&&console.warn)
      console.warn('Kaiju '+kind+' build failed, retrying classic',e);
    if(typeof window!=='undefined')
      window.KW_LAST_MODEL_ERROR='build '+kind+': '+
        ((e&&e.message)||e);
    try{
      const R=buildKaijuInner(kind,colourHex);
      if(R&&R.group&&R.body)return R;
    }catch(e2){
      if(typeof console!=='undefined'&&console.warn)
        console.warn('Classic '+kind+' build failed, empty model',e2);
    }
    return emptyKaijuModel(kind);
  }
}
function animateKaijuInner(R,t,moving,walk,opts){
  opts=opts||{};
  if(R.model3d&&typeof animateKaiju3D==='function'){
    /* FAIL-SAFE: a throwing 3D animation must not freeze the
       city loop. Flag the model; app.js rebuilds it classic on
       the next frame and that species stays classic. */
    try{return animateKaiju3D(R,t,moving,walk,opts);}
    catch(e){
      R.protoBroken=true;
      try{disableKaiju3D(R.kind);}catch(_){}
      if(typeof console!=='undefined'&&console.warn)
        console.warn('3D '+R.kind+' animation failed, classic used',e);
      return;
    }
  }
  const tuck=R.kind==='gamera'?(opts.tuck||0):0;
  /* HIT pose value: -1 = wound up, +1 = strike landed, 0 = rest.
     Wind-up is slow, the strike snaps (Mecha snaps hardest). */
  const hitDur=opts.hitDur||.48;
  const hitU=opts.hitT>0?clamp(1-opts.hitT/hitDur,0,1):-1;
  const hitPose=u=>{
    if(u<0)return 0;
    if(u<.32){const w=u/.32;return -(w*w*(3-2*w));}
    if(u<.52){const w=(u-.32)/.2,e=R.kind==='mecha'?1-Math.pow(1-w,5):1-Math.pow(1-w,3);
      return -1+2*e;}
    const w=(u-.52)/.48;return 1-(w*w*(3-2*w));
  };
  const hitA=hitPose(hitU);
  const hitEnv=hitU<0?0:Math.pow(Math.sin(Math.PI*clamp(hitU,0,1)),.65);
  if(R.kind!=='gamera'){R.body.rotation.y=0;R.body.rotation.x=0;}
  if(R.shell)R.shell.rotation.x=0;
  let bob=moving?Math.abs(Math.sin(walk))*8:Math.sin(t*2.2)*2.6;
  if(R.kind==='gamera'&&opts.stompT>0) /* shell-bounce hop, belly-first landing */
    bob+=Math.sin(clamp((.45-opts.stompT)/.45,0,1)*Math.PI)*40;
  /* MOTHRA BODY SLAM (v1.6.1): rise, dive right down to the street,
     squash on impact, climb back to hover. stompT runs .72s;
     impact at u=.42 (host damage lands then, see app.js). */
  let slamU=-1,slamY=0;
  if(R.kind==='mothra'&&opts.stompT>0){
    slamU=clamp(1-opts.stompT/.72,0,1);
    if(slamU<.18)slamY=34*(slamU/.18); /* wind-up rise */
    else if(slamU<.42){const w=(slamU-.18)/.24;slamY=34-118*w*w;} /* dive to ground */
    else if(slamU<.58)slamY=-84+Math.sin((slamU-.42)/.16*Math.PI)*7; /* impact settle */
    else{const w=(slamU-.58)/.42,e=1-Math.pow(1-w,3);slamY=-84*(1-e);} /* recover hover */
    bob+=slamY;
  }
  if(tuck>0)bob+=tuck*30; /* jet spin hovers */
  const stompDur=R.kind==='gamera'?.45:R.kind==='mothra'?.72:.32;
  const squash=opts.stompT>0?(R.kind==='mothra'&&slamU>=.38&&slamU<.62
    ?1-Math.sin((slamU-.38)/.24*Math.PI)*.24
    :1-Math.sin(clamp((stompDur-opts.stompT)/stompDur,0,1)*Math.PI)*.15):1;
  const happy=opts.happy?Math.abs(Math.sin(t*6))*16:0;
  const collapse=opts.collapse||0;
  if(collapse>0&&collapse<1)bob-=Math.sin(collapse*Math.PI)*13; /* knees buckle */
  if(opts.down)bob+=Math.sin(t*1.55)*2.4; /* weak breathing while down */
  R.body.position.y=bob+happy;
  if(R.kind==='gamera'){
    R.body.rotation.y=(opts.spinAngle||0)*tuck;
    R.body.rotation.z=opts.dizzy?Math.sin(t*9)*.13:Math.sin(t*2.2)*.015;
    if(R.base){
      const tuckPart=(obj,base,tx,ty,tz,shrink)=>{
        if(!obj)return;
        obj.position.set(lerp(base.x,tx,tuck),lerp(base.y,ty,tuck),lerp(base.z,tz,tuck));
        const sc=1-tuck*shrink;obj.scale.set(sc,sc,sc);obj.visible=tuck<.96;
      };
      tuckPart(R.heads[0],R.base.head,0,118,-8,.88);
      tuckPart(R.armL,R.base.armL,-30,96,-6,.9);
      tuckPart(R.armR,R.base.armR,30,96,-6,.9);
      tuckPart(R.legL,R.base.legL,-18,58,-8,.9);
      tuckPart(R.legR,R.base.legR,18,58,-8,.9);
      tuckPart(R.tail,R.base.tail,0,52,-40,.9);
      if(R.heads[0]&&opts.dizzy)R.heads[0].rotation.z=Math.sin(t*10)*.34;
      else if(R.heads[0])R.heads[0].rotation.z=0;
    }
    if(R.jets)for(const jet of R.jets){
      jet.visible=tuck>.45;
      if(jet.visible){const fs=(.8+Math.sin(t*34+jet.position.x)*.35)*tuck;jet.scale.set(fs,fs,fs);}
    }
  }
  { /* charge glow: mouth / chest / all three heads, grows with power */
    const ch=opts.charge||0;
    const glows=R.kind==='ghidorah'?R.heads.map(h=>h.userData.chargeGlow):[R.chargeGlow];
    for(const gl of glows){if(!gl)continue;
      gl.visible=ch>0;
      if(ch>0){const cs=(5+ch*30+Math.sin(t*26)*2.2)*(R.kind==='ghidorah'?.72:1);
        gl.scale.set(cs,cs,cs);}
    }
  }
  const breathe=opts.down?1+Math.sin(t*1.55)*.028:1;
  R.body.scale.set(2-squash>1.12?1.12:1+(1-squash)*.7,squash*breathe,1+(1-squash)*.7);
  const swing=moving?Math.sin(walk)*.62:Math.sin(t*2.2)*.05;
  if(R.legL){
    if(collapse>0){ /* legs fold, then sprawl */
      R.legL.rotation.x=lerp(swing,-.85,collapse);
      R.legR.rotation.x=lerp(-swing,.55,collapse);
    }else{R.legL.rotation.x=swing;R.legR.rotation.x=-swing;}
  }
  /* KONG KNUCKLE-WALK HUNCH (v1.6.1): torso pitched forward,
     long arms down/forward with fists planted in front near the
     ground, head counter-pitched up looking forward. Chest beat
     rises upright; chunk throw / fist slam keep the hunch. */
  const kongChest=R.kind==='kong'&&opts.roarT>0&&!(opts.throwT>0)&&collapse<=0;
  const kongHunch=R.kind==='kong'&&collapse<=0&&!kongChest;
  if(R.kind==='kong'&&collapse<=0){
    R.body.rotation.x=kongChest?-.08:.30;
    R.body.rotation.z=moving&&kongHunch?Math.sin(walk)*.045:0;
    if(moving&&kongHunch)R.body.position.y+=Math.abs(Math.sin(walk))*5;
  }
  if(R.armL){const base=R.kind==='mecha'?.22:R.kind==='kong'?.18:.5;
    if(collapse>0){ /* arms flail for balance, then droop */
      const flail=Math.sin(t*7.5)*.55*(1-collapse);
      R.armL.rotation.x=lerp(-swing*.8,-.5+flail,collapse);
      R.armR.rotation.x=lerp(swing*.8,.45-flail,collapse);
      R.armL.rotation.z=base+collapse*.85+flail*.4;
      R.armR.rotation.z=-base-collapse*.85+flail*.4;
    }else if(kongHunch){
      /* knuckle-walking: fists in front, alternating steps
         opposite the legs; idle fists stay planted */
      const step=moving?swing*.5:Math.sin(t*2.2)*.04;
      R.armL.rotation.x=-.58+step;R.armR.rotation.x=-.58-step;
      R.armL.rotation.z=base;R.armR.rotation.z=-base;
    }else{
      R.armL.rotation.x=-swing*.8;R.armR.rotation.x=swing*.8;
      R.armL.rotation.z=base+(opts.roarT>0?.55:0);
      R.armR.rotation.z=-base-(opts.roarT>0?.55:0);
    }}
  if(kongChest&&R.armL){ /* chest beat: rises upright to pump */
    const beat=Math.abs(Math.sin(t*13));
    R.armL.rotation.x=-1.15+beat*.55;R.armR.rotation.x=-1.15+(1-beat)*.55;
    R.armL.rotation.z=.18;R.armR.rotation.z=-.18;
    R.body.rotation.x=-.08;
  }
  if(R.kind==='kong'&&opts.throwT>0&&R.armR&&collapse<=0){
    /* chunk throw from the hunch: right arm winds back overhead,
       hurls forward; left fist stays planted */
    const u=clamp(1-opts.throwT/.45,0,1);
    R.armR.rotation.x=u<.35?lerp(-.58,1.7,u/.35):lerp(1.7,-1.45,(u-.35)/.65);
    R.armR.rotation.z=-.3;
    R.body.rotation.x=lerp(.18,.4,u);
  }
  if(opts.roarT>0&&R.kind==='mothra') /* chirp: wings flare wide */
    for(const w of R.wings)w.g.rotation.z=w.sx*(.85+Math.sin(t*15)*.18);
  if(R.tail)R.tail.rotation.y=Math.sin(t*(moving?4.4:2.6))*.24;
  if(R.tail2)R.tail2.rotation.y=Math.sin(t*(moving?4.4:2.6)+1.6)*.24;
  for(const w of R.wings)w.g.rotation.z=w.sx*((R.kind==='mothra'?.3:.18)+
    Math.sin(t*(R.kind==='mothra'?(moving?17:11):(moving?10:4.6)))*(R.kind==='mothra'?.5:.38));
  if(slamU>=0){ /* wings fold in the dive, flare wide on impact */
    const fold=slamU<.18?slamU/.18*.7:slamU<.42?.7:slamU<.58?-.45*(1-(slamU-.42)/.16):0;
    for(const w of R.wings)w.g.rotation.z-=w.sx*fold;
    R.body.rotation.x=slamU<.42?.5*Math.min(1,slamU/.42):.5*(1-Math.min(1,(slamU-.42)/.3));
    if(R.legL){R.legL.rotation.x=.9;R.legR.rotation.x=.9;}
  }
  R.heads.forEach((h,i)=>{
    if(h.userData.base){
      const b=h.userData.base;
      h.position.x=b.x+Math.sin(t*2.6+b.ph)*6;
      h.position.y=b.y+Math.cos(t*3.1+b.ph)*5;
      h.rotation.y=Math.sin(t*1.8+b.ph)*.22;
    }else{
      h.rotation.x=(opts.roarT>0?-.34:0)+(opts.beamOn?.1:0)+Math.sin(t*2.2)*.03
        +collapse*.38 /* head droops as it goes down */
        -(kongHunch?.30:0); /* Kong head up, looking forward */
      h.rotation.y=Math.sin(t*1.4)*.07;
      h.rotation.z=collapse*Math.sin(t*3.2)*.1*(1-collapse)+collapse*.22;
    }
    if(h.userData.eyeXs)h.userData.eyeXs.visible=!!opts.down;
  });
  /* ===== HIT animation (opts.hitT counts down from hitDur) ===== */
  if(hitU>=0&&collapse<=0){
    const a=hitA,env=hitEnv,side=opts.hitSide||1;
    if(R.kind==='mothra'){
      /* wing slap: both wings sweep forward, body twists */
      for(const w of R.wings)
        w.g.rotation.z=w.sx*lerp(.3,a<0?1.05:-.55,env);
      for(const w of R.wings)w.g.rotation.y=-a*.7*env;
      R.body.rotation.y=-side*.5*a*env;
      R.body.rotation.x=.16*Math.max(a,0)*env;
      if(R.armL){R.armL.rotation.x=lerp(R.armL.rotation.x,-1.4*a,env);
        R.armR.rotation.x=lerp(R.armR.rotation.x,-1.4*a,env);}
    }else if(R.kind==='kong'){
      /* double fist slam from the hunch: arms wind up overhead,
         slam down together, fists landing in front on the ground */
      for(const arm of[R.armL,R.armR])if(arm){
        arm.rotation.x=lerp(arm.rotation.x,a<0?lerp(-.58,2.35,-a):lerp(2.35,-.62,a),env);
        arm.rotation.z=lerp(arm.rotation.z,(arm===R.armL?1:-1)*(a<0?.12:.24),env);
      }
      R.body.rotation.x=.30+(a<0?-.2*a:.2*a)*env;
      R.body.position.y+=(a<0?16*(-a):-12*a)*env;
    }else if(R.kind==='godzilla'||R.kind==='mecha'||!['ghidorah','gamera'].includes(R.kind)){
      /* big arm swipe across the body with a torso twist */
      const arm=side>0?R.armR:R.armL,other=side>0?R.armL:R.armR;
      const base=R.kind==='mecha'?.22:.5,baseOut=-side*base;
      if(arm){
        const tx=a<0?0.95*(-a):-1.9*a;
        const tz=a<0?lerp(baseOut,-side*1.2,-a):lerp(baseOut,side*.8,a);
        arm.rotation.x=lerp(arm.rotation.x,tx,env);
        arm.rotation.z=lerp(arm.rotation.z,tz,env);
      }
      if(other){
        other.rotation.x=lerp(other.rotation.x,.85*a,env);
        other.rotation.z=lerp(other.rotation.z,side*base+(a>0?side*.35*a:0),env);
      }
      R.body.rotation.y=-side*.6*a*env;
      R.body.rotation.x=.13*Math.max(a,0)*env;
    }else if(R.kind==='ghidorah'){
      /* three heads whip forward one after another */
      R.heads.forEach((h,i)=>{
        if(!h.userData.base)return;
        const b=h.userData.base;
        const ui=clamp(hitU*1.45-i*.17,0,1);
        const ai=hitPose(ui),ei=Math.pow(Math.sin(Math.PI*ui),.65);
        if(ei<=0)return;
        h.position.z=b.z+(ai<0?20*ai:64*ai);
        h.position.x=b.x*(1-.38*Math.max(ai,0))+(i-1)*-34*ai;
        h.position.y=b.y+(ai<0?-15*ai:-30*ai);
        h.rotation.x=lerp(h.rotation.x,ai<0?.32*ai:.58*ai,ei);
        h.rotation.y=lerp(h.rotation.y,(i-1)*.55*ai,ei);
      });
      R.body.rotation.x=.1*Math.max(a,0)*env;
    }else if(R.kind==='gamera'&&tuck<=0){
      /* headbutt lunge: head thrusts, body pitches, shell stays put */
      const head=R.heads[0];
      if(head&&R.base){
        head.position.z=R.base.head.z+(a<0?24*a:68*a);
        head.position.y=R.base.head.y+(a<0?-12*a:-22*a);
        head.rotation.x=lerp(head.rotation.x,a<0?.3*a:.52*a,env);
      }
      R.body.rotation.x=(a<0?.09*a:.26*a)*env;
      if(R.shell)R.shell.rotation.x=-R.body.rotation.x*.92;
      if(R.armL){R.armL.rotation.x=lerp(R.armL.rotation.x,.9*a,env);
        R.armR.rotation.x=lerp(R.armR.rotation.x,.9*a,env);}
    }
  }
  const mouthOpen=opts.roarT>0||opts.beamOn||(opts.charge||0)>0||opts.dizzy||opts.down||hitU>=0;
  const mouths=R.kind==='ghidorah'?R.heads.map(h=>h.userData.mouth):[R.mouth];
  for(const m of mouths){if(!m)continue;
    m.open.visible=!!mouthOpen;m.smile.visible=!mouthOpen;
    if(mouthOpen){const s=opts.roarT>0?1.3:1;m.open.scale.set(s,s,s);}}
  /* Kong chest-beat aura: pulse for the whole boost, fade out
     over the last 0.6s so it never just pops off. */
  if(R.buffAura){
    const buffT=opts.buffT||0,aura=R.buffAura;
    aura.group.visible=buffT>0&&!opts.down;
    if(aura.group.visible){
      const fade=clamp(buffT/.6,0,1);
      const pulse=.5+.5*Math.sin(t*7.5);
      const s=1+pulse*.09;
      aura.group.scale.set(s,1+pulse*.05,s);
      aura.shell.material.opacity=(.13+pulse*.15)*fade;
      aura.core.material.opacity=(.09+pulse*.13)*fade;
      const gs=1+pulse*.16;
      aura.ground.scale.set(gs,gs,1);
      aura.ground.material.opacity=(.22+pulse*.26)*fade;
    }
  }
  const chg=opts.charge||0;
  if(R.finMat)R.finMat.emissiveIntensity=(opts.beamOn?2.2+Math.sin(t*26)*.7:(R.kind==='mecha'?.18:.45+Math.sin(t*3)*.14))+chg*2.6;
  if(R.chestMat)R.chestMat.emissiveIntensity=(opts.beamOn?3:1+Math.sin(t*4)*.45)+chg*3.2;
  if(R.beaconMat)R.beaconMat.emissiveIntensity=chg>0?(Math.sin(t*22)>0?3.4:.6):(Math.sin(t*6)>0?2.2:.4);
  if(R.flame){R.flame.visible=!!moving;
    if(moving){const s=.85+Math.sin(t*27)*.3;R.flame.scale.set(s,1.1+Math.sin(t*31)*.35,s);}}
}

/* v1.18.1 NEVER-THROW animation: a throwing pose (3D or classic)
   flags the model broken; app.js rebuilds it classic once, then
   empty if that also fails — the city loop never freezes. */
function animateKaiju(R,t,moving,walk,opts){
  if(!R||!R.body)return;
  try{return animateKaijuInner(R,t,moving,walk,opts);}
  catch(e){
    R.protoBroken=true;
    try{disableKaiju3D(R.kind);}catch(_){}
    if(typeof console!=='undefined'&&console.warn)
      console.warn('Kaiju '+R.kind+' animation failed, rebuilding',e);
    if(typeof window!=='undefined')
      window.KW_LAST_MODEL_ERROR='animate '+R.kind+': '+
        ((e&&e.message)||e);
  }
}
