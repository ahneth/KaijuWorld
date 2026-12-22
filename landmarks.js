/* Kaiju World v1.11.2 — landmarks.js: landmark models */
"use strict";
function beacon(parent,x,y,z,color){
  const m=sph(parent,color,x,y,z,7);
  m.material=mat(color,.4,0,{emissive:new THREE.Color(color),emissiveIntensity:1.4});
  sceneAnims.push(t=>{m.material.emissiveIntensity=.6+Math.abs(Math.sin(t*2.6))*1.8;const s=6+Math.sin(t*5)*1.4;m.scale.set(s,s,s);});
  return m;
}
/* straight beam between two points (lattice legs, spokes, cables) */
function beam(p,color,x1,y1,z1,x2,y2,z2,r,rough,metal){
  const a=new THREE.Vector3(x1,y1,z1),c=new THREE.Vector3(x2,y2,z2);
  const d=c.clone().sub(a),len=d.length();
  const m=add(p,new THREE.CylinderGeometry(r,r,len,8),
    mat(color,rough==null?.55:rough,metal||0),
    (x1+x2)/2,(y1+y2)/2,(z1+z2)/2);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
  return m;
}
function dome(p,color,x,y,z,r,h,rough){
  const d=sph(p,color,x,y,z,r,h==null?r*.92:h,r,rough==null?.6:rough);
  return d;
}
function clockFace(p,x,y,z,r,ry){
  const f=cyl(p,'#ffffff',x,y,z,r,r,5,Math.PI/2,0,0,26,.4);
  if(ry)f.rotation.set(0,ry,Math.PI/2);
  const rim2=add(p,new THREE.TorusGeometry(r,2.6,8,30),mat('#37474f',.45,.3),x,y,z,0,ry||0,0);
  const hz=ry?0:4,hx=ry?4:0;
  box(p,'#263238',x+hx,y+r*.3,z+hz,3.4,r*.62,2.4,0,ry||0,0);
  box(p,'#263238',x+hx+(ry?0:r*.26),y,z+hz+(ry?r*.26:0),r*.55,3.4,2.4,0,ry||0,0);
  return f;
}
/* Russian onion dome: squashed sphere tapering to a point + gold ball */
function onionDome(p,color,x,y,z,r,h){
  sph(p,color,x,y,z,r,h*.62,r,.5);
  cone(p,color,x,y+h*.62,z,r*.52,h*.62,0,0,0,16,.5);
  sph(p,'#ffd54f',x,y+h*1.02,z,r*.2,.35);
}
function buildLandmarkTop(g,b){
  const top=b.baseH;
  switch(b.type){
    case 'liberty':{
      box(g,'#8d9e8b',0,16,0,86,32,86);
      cyl(g,'#7fc8a9',0,top*.52,0,17,34,top*.95,0,0,0,20,.55);
      sph(g,'#8fd4b5',0,top+16,0,21,23,21,.55);
      for(let i=0;i<7;i++){const a=(i/6-.5)*2.1;
        cone(g,'#7fc8a9',Math.sin(a)*19,top+40+Math.cos(a)*6,0,4.5,30,0,0,-a*1.15);}
      cyl(g,'#7fc8a9',30,top-6,10,7,9,64,0,0,-.65);
      const flame=sph(g,'#ffb74d',52,top+30,10,11,16,11);
      flame.material=mat('#ffb74d',.4,0,{emissive:new THREE.Color('#ff9800'),emissiveIntensity:1.6});
      sceneAnims.push(t=>{const s=1+Math.sin(t*9)*.13;flame.scale.set(11*s,16*(2-s)*.9+4,11*s);});
      sph(g,'#263238',-8,top+18,19,3,4,2);sph(g,'#263238',8,top+18,19,3,4,2);
      break;}
    case 'empire':{
      box(g,'#d7ccc8',0,top+26,0,64,52,64);
      box(g,'#e6ddd6',0,top+72,0,42,44,42);
      cyl(g,'#bcaaa4',0,top+128,0,3,9,72);
      beacon(g,0,top+168,0,'#ff5252');
      break;}
    case 'chrysler':{
      cyl(g,'#cfd8dc',0,top+38,0,10,34,78,0,0,0,24,.35,.55);
      for(let i=0;i<4;i++){const r=30-i*6.4;
        add(g,new THREE.TorusGeometry(r,2.6,8,28),mat('#90a4ae',.35,.6),0,top+8+i*19,0,Math.PI/2,0,0);}
      cyl(g,'#78909c',0,top+102,0,1.6,4,58,0,0,0,10,.35,.6);
      beacon(g,0,top+134,0,'#ffd54f');
      break;}
    case 'wtc':case 'icc':case 'ifc':{
      const col=b.type==='ifc'?'#b0bec5':'#7fb6e8';
      const tw=cyl(g,col,0,top*.5+40,0,26,46,top+80,0,Math.PI/4,0,4,.22,.35);
      tw.scale.z=.78;
      for(let i=0;i<7;i++)box(g,'rgba(255,255,255,.85)',0,26+i*(top+52)/7,0,58-i*2.6,3,45-i*2,0,0,0,.3);
      if(b.type==='wtc'){cyl(g,'#eceff1',0,top+118,0,2.4,5,84);beacon(g,0,top+164,0,'#ff5252');}
      break;}
    case 'boc':{
      const bh=top+60,bw=66,braceAng=Math.atan2(bw,bh),braceLen=Math.hypot(bw,bh);
      box(g,'#eceff1',0,bh/2,0,bw,bh,66,0,0,0,.4);
      for(const zz of[-34,34]){
        for(const s of[-1,1])
          box(g,'#546e7a',0,bh/2,zz,7,braceLen,4,0,0,s*braceAng,.4);
        for(const fy of[1/3,2/3])box(g,'#546e7a',0,bh*fy,zz,68,6,4);
      }
      cone(g,'#546e7a',0,top+84,0,20,52,0,Math.PI/4,0,4);
      break;}
    case 'tower':{
      for(const sx of[-1,1])for(const sz of[-1,1])
        cyl(g,'#e53935',sx*24,top*.5,sz*24,4.5,6,top+26,sz*.19,0,-sx*.19,10,.5);
      for(let i=0;i<4;i++){const y=22+i*top/4,w=72-i*15;
        box(g,'#e53935',0,y,0,w,5,5);box(g,'#e53935',0,y,0,5,5,w);}
      box(g,'#ffffff',0,top*.68,0,52,26,52);
      box(g,'#81d4fa',0,top*.68+2,0,54,12,54,0,0,0,.25);
      cyl(g,'#e53935',0,top+34,0,3,5,76);
      beacon(g,0,top+76,0,'#ffd54f');
      break;}
    case 'skytree':{
      cyl(g,'#b0bec5',0,top*.5,0,11,34,top,0,0,0,14,.4,.4);
      const wire=add(g,new THREE.CylinderGeometry(13,37,top,10,7,true),
        new THREE.MeshBasicMaterial({color:0x78909c,wireframe:true,transparent:true,opacity:.5}),0,top*.5,0);
      wire.castShadow=false;
      cyl(g,'#eceff1',0,top*.72,0,34,34,20,0,0,0,26,.4);
      cyl(g,'#81d4fa',0,top*.72+3,0,35,35,9,0,0,0,26,.25);
      cyl(g,'#eceff1',0,top*.9,0,24,24,17,0,0,0,24,.4);
      cyl(g,'#78909c',0,top+38,0,2.2,5,86);
      beacon(g,0,top+84,0,'#ff8a65');
      break;}
    case 'torii':{
      for(const sx of[-1,1])cyl(g,'#d84315',sx*52,62,0,11,13,124,0,0,0,16,.55);
      box(g,'#e64a19',0,132,0,168,17,20);
      box(g,'#d84315',0,104,0,132,13,15);
      box(g,'#bf360c',0,118,0,15,34,13);
      break;}
    case 'castle':{
      const tiers=[[112,44],[86,40],[60,36]];
      let y=0;
      tiers.forEach((tr,i)=>{
        box(g,'#eceff1',0,y+tr[1]/2,0,tr[0],tr[1],tr[0]*.82);
        const roof=cone(g,'#37474f',0,y+tr[1]+17,0,tr[0]*.78,36,0,Math.PI/4,0,4,.7);
        roof.scale.z=.82;
        y+=tr[1]+22;
      });
      sph(g,'#ffd54f',-16,y+8,0,6,9,6,.35);sph(g,'#ffd54f',16,y+8,0,6,9,6,.35);
      break;}
    case 'fuji':case 'peak':{
      const col=b.type==='fuji'?'#8fa3d9':'#4e9a6b';
      cone(g,col,0,95,0,158,196,0,0,0,28,.85);
      if(b.type==='fuji')cone(g,'#ffffff',0,168,0,52,64,0,0,0,28,.7);
      else{
        box(g,'#ffffff',0,196,0,58,30,44);
        box(g,'#e53935',0,216,0,68,11,52);
        cyl(g,'#6d4c41',52,96,30,2.6,2.6,215,.62,0,-.48,8);
        const tram=box(g,'#ffd54f',86,42,52,26,20,26);
        sceneAnims.push(t=>{const u=(Math.sin(t*.35)+1)/2;
          tram.position.set(lerp(96,26,u),lerp(30,168,u),lerp(58,12,u));});
      }
      sph(g,'#263238',-17,74,104,5,6.6,4);sph(g,'#263238',17,74,104,5,6.6,4);
      break;}
    case 'buddha':{
      cyl(g,'#a1887f',0,16,0,72,84,32,0,0,0,26,.8);
      sph(g,'#8d9e8b',0,58,14,58,30,44,.75);
      sph(g,'#93a892',0,112,0,42,50,38,.75);
      sph(g,'#93a892',0,178,0,29,31,28,.75);
      for(let i=0;i<5;i++)sph(g,'#7c8f7a',-18+i*9,204-Math.abs(i-2)*4,0,7.4);
      sph(g,'#8d9e8b',-34,166,0,9,19,8,.75);sph(g,'#8d9e8b',34,166,0,9,19,8,.75);
      sph(g,'#263238',-11,182,26,3.2,2,2);sph(g,'#263238',11,182,26,3.2,2,2);
      break;}
    case 'bridge':{
      box(g,'#78909c',0,58,0,330,13,54,0,0,0,.5,.3);
      for(const sx of[-1,1]){
        box(g,'#90a4ae',sx*96,86,-19,17,176,15);box(g,'#90a4ae',sx*96,86,19,17,176,15);
        box(g,'#90a4ae',sx*96,150,0,17,14,54);
      }
      for(const zz of[-24,24]){
        const curve=new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-168,64,zz),new THREE.Vector3(0,196,zz),new THREE.Vector3(168,64,zz));
        add(g,new THREE.TubeGeometry(curve,24,2.6,6),mat('#cfd8dc',.4,.5),0,0,0);
        for(let i=-6;i<=6;i++){
          const p=curve.getPoint((i+6)/12);
          cyl(g,'#b0bec5',p.x,(p.y+64)/2,zz,1.3,1.3,Math.max(4,p.y-64),0,0,0,6);
        }
      }
      break;}
    case 'ferry':case 'times':case 'shibuya':{
      if(b.type==='ferry'){ /* pier deck so the signs stand on something, not in the harbour */
        box(g,'#8d6e63',0,7,0,216,14,88,0,0,0,.85);
        box(g,'#a1887f',0,16,0,200,5,74,0,0,0,.85);
        for(const px of[-96,-32,32,96])for(const pz of[-34,34])
          cyl(g,'#6d4c41',px,-8,pz,5,5,34,0,0,0,10,.85);
      }
      const signs=b.type==='times'?['#ff4081','#00e5ff','#ffea00','#69f0ae']
        :b.type==='shibuya'?['#ff5252','#448aff','#ffd740','#e040fb']
        :['#2e7d32','#00838f','#ffd54f','#ffffff'];
      signs.forEach((col,i)=>{
        const x=-66+i*44,y=86+(i%2)*52;
        cyl(g,'#546e7a',x,y-52,0,4,5,104,0,0,0,10,.5,.4);
        const board=add(g,BOX,new THREE.MeshStandardMaterial({
          map:signTexture(b.type==='ferry'?'⛴':'★',col),roughness:.5,
          emissive:new THREE.Color(col),emissiveIntensity:.34}),x,y,0,0,(i-1.5)*.16,0,42,54,7);
        sceneAnims.push(t=>{board.material.emissiveIntensity=.26+Math.abs(Math.sin(t*2.2+i*1.7))*.4;});
      });
      break;}
    /* ===== PARIS ===== */
    case 'eiffel':{
      const iron='#7a5c3e',iron2='#93765a';
      /* four splayed lattice legs curving into the shaft */
      for(const sx of[-1,1])for(const sz of[-1,1]){
        beam(g,iron,sx*74,0,sz*74,sx*40,96,sz*40,8.5,.6,.25);
        beam(g,iron,sx*40,96,sz*40,sx*22,178,sz*22,6.5,.6,.25);
        box(g,iron2,sx*74,7,sz*74,30,14,30);
      }
      for(const lvl of[[52,60],[96,44],[140,32],[178,25]]){
        const y=lvl[0],w=lvl[1];
        box(g,iron2,0,y,w,7,7);box(g,iron2,0,y,-w,7,7);
        box(g,iron2,w,y,0,7,7,2*w);box(g,iron2,-w,y,0,7,7,2*w);
        box(g,iron,0,y,w,2*w,5,5);box(g,iron,0,y,-w,2*w,5,5);
      }
      /* the great arch between the legs */
      const arch=add(g,new THREE.TorusGeometry(56,6,8,26,Math.PI),mat(iron,.6,.25),0,26,62);
      const arch2=add(g,new THREE.TorusGeometry(56,6,8,26,Math.PI),mat(iron,.6,.25),0,26,-62);
      box(g,iron2,0,100,0,104,13,104);           /* first floor */
      box(g,iron2,0,182,0,62,11,62);             /* second floor */
      for(const sx of[-1,1])for(const sz of[-1,1])
        beam(g,iron,sx*22,178,sz*22,sx*9,262,sz*9,5,.6,.25);
      box(g,iron2,0,266,0,34,10,34);             /* summit deck */
      cyl(g,iron,0,292,0,2.2,6,46,0,0,0,10,.6,.25);
      beacon(g,0,320,0,'#ffd54f');
      const spark=sph(g,'#fff59d',0,182,34,7);
      spark.material=mat('#fff59d',.35,0,{emissive:new THREE.Color('#ffd54f'),emissiveIntensity:1.5});
      sceneAnims.push(t=>{spark.material.emissiveIntensity=.7+Math.abs(Math.sin(t*3.4))*1.7;});
      break;}
    case 'arc':{
      const stone='#e8dcc0',stone2='#d8c8a4';
      for(const sx of[-1,1])box(g,stone,sx*58,62,0,52,124,58);
      box(g,stone,0,140,0,172,38,62);
      box(g,stone2,0,164,0,184,12,70);
      box(g,stone2,0,8,0,196,16,84);
      /* dark vaulted opening + inner arch */
      box(g,'#4a4038',0,58,0,62,116,64);
      const vault=add(g,new THREE.TorusGeometry(31,7,8,22,Math.PI),mat(stone2,.7),0,86,33);
      const vault2=add(g,new THREE.TorusGeometry(31,7,8,22,Math.PI),mat(stone2,.7),0,86,-33);
      for(const sx of[-1,1]){ /* sculptural relief panels */
        box(g,'#f2e8ce',sx*58,74,31,36,66,4);
        sph(g,'#c9b384',sx*58,88,34,11,15,4,.7);
        box(g,'#f2e8ce',sx*58,140,33,40,24,4);
      }
      for(let i=-3;i<=3;i++)box(g,stone2,i*24,176,0,10,14,54);
      break;}
    case 'notredame':{
      const stone='#e6d7b8',roof='#6b7a8d';
      box(g,stone,0,44,-24,150,88,120);                       /* nave */
      const naveRoof=cone(g,roof,0,112,-24,86,52,0,Math.PI/4,0,4,.75);
      naveRoof.scale.z=1.35;
      for(const sx of[-1,1]){                                  /* twin flat towers */
        box(g,stone,sx*46,86,42,58,172,44);
        box(g,'#d8c8a4',sx*46,176,42,66,10,52);
        for(const ax of[-13,13]){
          box(g,'#3e4a5a',sx*46+ax,128,65,15,52,4);
          cone(g,'#3e4a5a',sx*46+ax,158,65,9,14,0,Math.PI/4,0,4);
        }
        sph(g,'#9a8a72',sx*72,182,60,6,8,6,.8);               /* gargoyle-ish */
      }
      box(g,stone,0,52,42,40,104,44);
      const rose=cyl(g,'#7e57c2',0,92,65,19,19,5,Math.PI/2,0,0,26,.35);
      rose.material=mat('#7e57c2',.35,0,{emissive:new THREE.Color('#5e35b1'),emissiveIntensity:.55});
      add(g,new THREE.TorusGeometry(19,3,8,28),mat('#d8c8a4',.7),0,92,66);
      for(const dx of[-46,0,46]){                              /* three doors */
        box(g,'#4a3428',dx,26,65,24,52,4);
        cone(g,'#d8c8a4',dx,58,65,17,16,0,Math.PI/4,0,4);
      }
      cone(g,roof,0,168,-30,13,74,0,0,0,12,.6);                /* flèche spire */
      beacon(g,0,208,-30,'#ffd54f');
      for(const sx of[-1,1])for(let i=0;i<3;i++)               /* flying buttresses */
        beam(g,stone,sx*82,10,-64+i*42,sx*66,74,-64+i*42,5,.75);
      break;}
    case 'louvre':{
      const stone='#e8dcc0',roof='#5d6d7e';
      box(g,stone,0,42,-64,300,84,52);
      const r1=box(g,roof,0,94,-64,308,22,58);
      for(const sx of[-1,1]){
        box(g,stone,sx*128,42,6,52,84,150);
        box(g,roof,sx*128,94,6,58,22,158);
        for(let i=0;i<4;i++)box(g,'#3e4a5a',sx*128,46,-46+i*36,54,40,16);
      }
      for(let i=-6;i<=6;i++)if(i)box(g,'#3e4a5a',i*21,46,-36,13,44,5);
      dome(g,roof,0,108,-64,34,40,.65);
      cyl(g,stone,0,146,-64,3,5,26,0,0,0,10);
      /* the glass pyramid in the courtyard */
      const pyr=cone(g,'#9fd8ef',0,44,42,62,88,0,Math.PI/4,0,4,.18);
      pyr.material=mat('#9fd8ef',.18,.25,{transparent:true,opacity:.78,
        emissive:new THREE.Color('#4fc3f7'),emissiveIntensity:.32});
      for(const a of[Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4])
        beam(g,'#546e7a',Math.cos(a)*62,2,42+Math.sin(a)*62,0,88,42,2.6,.4,.5);
      box(g,'#546e7a',0,4,42,96,7,96,0,Math.PI/4,0);
      break;}
    case 'sacre':{
      const white='#f5f0e6',white2='#e6ddcb';
      cone(g,'#7fae7a',0,16,0,150,34,0,0,0,26,.9);            /* Montmartre mound */
      for(let i=0;i<3;i++)box(g,white2,0,10+i*9,86-i*13,150-i*26,9,26);
      box(g,white,0,74,0,150,92,96);
      for(const dx of[-48,0,48]){
        box(g,'#4a4238',dx,58,49,26,62,5);
        cone(g,white2,dx,96,49,18,18,0,Math.PI/4,0,4);
      }
      cyl(g,white,0,140,0,42,46,42,0,0,0,24,.65);             /* drum */
      for(let i=0;i<10;i++){const a=i/10*Math.PI*2;
        box(g,'#5a6a7a',Math.cos(a)*44,140,Math.sin(a)*44,9,26,5,0,-a,0);}
      dome(g,white,0,182,0,44,58,.6);                          /* great dome */
      cyl(g,white2,0,238,0,9,13,26,0,0,0,14);
      cone(g,'#8a9a8d',0,262,0,11,26,0,0,0,14,.6);
      for(const sx of[-1,1]){
        cyl(g,white,sx*62,118,18,22,25,52,0,0,0,18,.65);
        dome(g,white,sx*62,150,18,23,30,.6);
        cone(g,'#8a9a8d',sx*62,182,18,6,22,0,0,0,10,.6);
      }
      break;}
    case 'pantheon':{
      const stone='#e2d4b8',roof='#6b7a8d';
      box(g,stone,0,36,-14,170,72,120);
      box(g,'#d2c2a0',0,8,52,196,16,44);
      for(let i=0;i<8;i++)cyl(g,'#f2e8ce',-77+i*22,52,58,6.5,7.5,78,0,0,0,12,.65);
      box(g,stone,0,96,58,186,14,30);
      const ped=cone(g,stone,0,118,58,96,34,0,Math.PI/4,0,4,.7);
      ped.scale.set(1,1,.2);
      cyl(g,stone,0,118,-14,46,50,44,0,0,0,26,.65);
      for(let i=0;i<12;i++){const a=i/12*Math.PI*2;
        cyl(g,'#f2e8ce',Math.cos(a)*48,118,-14+Math.sin(a)*48,4,4.6,44,0,0,0,8,.65);}
      dome(g,roof,0,162,-14,48,56,.6);
      cyl(g,stone,0,216,-14,8,12,24,0,0,0,12);
      cone(g,roof,0,240,-14,10,26,0,0,0,12,.6);
      break;}
    /* ===== LONDON ===== */
    case 'bigben':{
      const stone='#d9c49a',stone2='#c4ab7c',roof='#4a5a68';
      box(g,stone,52,44,0,210,88,58);                          /* Houses of Parliament */
      box(g,roof,52,94,0,216,16,64);
      for(let i=0;i<7;i++){
        box(g,'#3e4a5a',-28+i*27,48,30,14,52,4);
        cone(g,stone2,-28+i*27,112,0,8,26,0,0,0,8,.7);
      }
      box(g,stone,-86,118,0,56,236,56);                        /* Elizabeth Tower */
      box(g,stone2,-86,196,0,64,14,64);
      clockFace(g,-86,168,29,21);
      clockFace(g,-86,168,-29,21);
      for(const sx of[-1,1])for(const sz of[-1,1])
        cone(g,roof,-86+sx*26,222,sz*26,8,34,0,0,0,8,.65);
      cone(g,roof,-86,248,0,34,76,0,Math.PI/4,0,4,.65);
      cyl(g,'#8a6d3b',-86,292,0,1.8,3,26,0,0,0,8,.5,.4);
      beacon(g,-86,308,0,'#ffd54f');
      break;}
    case 'towerbridge':{
      const stone='#d8cfb8',blue='#4a90c9',roof='#3d6a8d';
      box(g,'#546e7a',0,34,0,360,12,52,.5,.3);                 /* deck over the Thames */
      box(g,blue,0,44,-25,360,9,5);box(g,blue,0,44,25,360,9,5);
      for(const sx of[-1,1]){
        box(g,stone,sx*104,86,0,54,172,58);
        box(g,'#c9bda0',sx*104,150,0,62,13,66);
        for(const tx of[-19,19])for(const tz of[-19,19]){
          cyl(g,stone,sx*104+tx,178,tz,9,11,44,0,0,0,12,.7);
          cone(g,roof,sx*104+tx,216,tz,12,36,0,0,0,12,.6);
        }
        cone(g,roof,sx*104,196,0,30,52,0,Math.PI/4,0,4,.6);
        box(g,'#3e4a5a',sx*104,96,30,20,44,4);
        box(g,'#3e4a5a',sx*104,40,30,24,52,4);                 /* arch opening */
        /* suspension cables to the banks */
        for(const zz of[-24,24]){
          beam(g,blue,sx*104,168,zz,sx*182,44,zz,3.2,.45,.4);
          beam(g,blue,sx*104,168,zz,0,58,zz,3.2,.45,.4);
        }
      }
      box(g,blue,0,158,-17,160,17,14);                         /* high walkways */
      box(g,blue,0,158,17,160,17,14);
      box(g,'#bfe3f5',0,158,-25,160,10,3,.25);
      box(g,'#bfe3f5',0,158,25,160,10,3,.25);
      break;}
    case 'londoneye':{
      const white='#eceff1';
      for(const sx of[-1,1])beam(g,'#90a4ae',sx*66,0,0,0,148,0,7,.5,.4);
      beam(g,'#90a4ae',0,148,0,0,148,44,6,.5,.4);
      box(g,'#b0bec5',0,7,26,120,14,72);
      const wheel=new THREE.Group();wheel.position.set(0,148,0);g.add(wheel);
      const rimM=add(wheel,new THREE.TorusGeometry(122,4.6,10,56),mat(white,.4,.35),0,0,0);
      const rim2=add(wheel,new THREE.TorusGeometry(122,2.6,8,56),mat('#b0bec5',.45,.35),0,0,13);
      const caps=[];
      for(let i=0;i<12;i++){
        const a=i/12*Math.PI*2,cx=Math.cos(a)*122,cy=Math.sin(a)*122;
        beam(wheel,'#cfd8dc',0,0,0,cx,cy,0,2,.45,.35);
        const cap=new THREE.Group();cap.position.set(cx,cy,0);wheel.add(cap);
        const pod=sph(cap,'#bfe3f5',0,-13,0,17,13,15,.25);
        pod.material=mat('#bfe3f5',.25,.15,{transparent:true,opacity:.92});
        box(cap,'#e53935',0,-24,0,26,6,22);
        caps.push(cap);
      }
      sph(wheel,'#e53935',0,0,4,15,15,12,.45);
      sceneAnims.push(t=>{ /* slow rotation, pods stay upright */
        wheel.rotation.z=t*.055;
        for(const c of caps)c.rotation.z=-t*.055;
      });
      break;}
    case 'stpauls':{
      const stone='#e8e0cc',stone2='#d5c9ac',lead='#5d6d7e';
      box(g,stone,0,40,0,220,80,104);
      const naveRoof=box(g,lead,0,88,0,226,17,110);
      for(let i=-4;i<=4;i++)if(i)box(g,'#3e4a5a',i*23,44,53,13,48,4);
      for(const sx of[-1,1]){                                  /* west towers */
        box(g,stone,sx*92,66,38,40,132,40);
        cyl(g,stone2,sx*92,142,38,17,19,22,0,0,0,16,.65);
        dome(g,lead,sx*92,162,38,18,24,.6);
        cone(g,lead,sx*92,190,38,5,24,0,0,0,10,.6);
      }
      cyl(g,stone,0,116,0,54,58,48,0,0,0,28,.65);              /* drum */
      for(let i=0;i<14;i++){const a=i/14*Math.PI*2;
        cyl(g,'#f5efdd',Math.cos(a)*56,116,Math.sin(a)*56,4.4,5,48,0,0,0,8,.65);}
      dome(g,lead,0,168,0,56,66,.55);                          /* the great dome */
      cyl(g,stone2,0,230,0,13,17,26,0,0,0,16,.65);
      dome(g,lead,0,250,0,14,17,.55);
      sph(g,'#ffd54f',0,272,0,6,.35);
      break;}
    case 'buckingham':{
      const stone='#e6dcc4',stone2='#d2c4a4',roof='#6b7a8d';
      box(g,stone,0,46,-16,300,92,66);
      box(g,roof,0,99,-16,308,15,72);
      for(const sx of[-1,1]){
        box(g,stone,sx*138,42,34,58,84,110);
        box(g,roof,sx*138,90,34,64,14,116);
      }
      box(g,stone2,0,58,24,96,116,34);                         /* centre block */
      const ped=cone(g,stone2,0,126,24,58,28,0,Math.PI/4,0,4,.7);
      ped.scale.set(1,1,.34);
      for(let i=0;i<6;i++)cyl(g,'#f5efdd',-38+i*15.2,52,43,4.6,5.2,72,0,0,0,10,.65);
      for(let i=-6;i<=6;i++)if(Math.abs(i)>2)
        box(g,'#3e4a5a',i*22,50,18,12,46,4);
      cyl(g,'#8a6d3b',0,148,-8,2,2.6,52,0,0,0,8,.5,.4);
      const flag=box(g,'#c62828',17,166,-8,34,19,2.6);
      box(g,'#ffffff',17,166,-6.4,34,6,1);
      sceneAnims.push(t=>{flag.rotation.y=Math.sin(t*2.6)*.22;});
      for(let i=-7;i<=7;i++)cyl(g,'#263238',i*21,17,96,2,2,34,0,0,0,6,.6);
      box(g,'#ffd54f',0,36,96,320,5,5,.4,.5);
      cyl(g,'#eceff1',0,20,128,13,17,40,0,0,0,16,.6);          /* Victoria Memorial */
      sph(g,'#ffd54f',0,52,128,9,13,9,.35);
      break;}
    case 'shard':{
      const glass='#7fb6e8';
      const body=cone(g,glass,0,142,0,66,284,0,Math.PI/4,0,4,.2);
      body.scale.z=.82;
      body.material=mat(glass,.2,.3,{transparent:true,opacity:.94,
        emissive:new THREE.Color('#3d7ab8'),emissiveIntensity:.22});
      for(let i=0;i<6;i++){
        const y=34+i*42,w=58-i*7.4;
        box(g,'rgba(255,255,255,.85)',0,y,0,w*1.32,3.4,w*1.08,0,0,0,.3);
      }
      for(const sx of[-1,1])cone(g,glass,sx*13,292,0,13,44,0,Math.PI/4,0,4,.2);
      beacon(g,0,318,0,'#ff5252');
      box(g,'#b0bec5',0,9,0,118,18,96);
      break;}
    case 'towerlondon':{
      const stone='#d8cfb8',roof='#4a5a68';
      box(g,'#8fae7a',0,6,0,240,12,190);
      for(const sx of[-1,1])box(g,stone,sx*108,30,0,20,60,190);
      for(const sz of[-1,1])box(g,stone,0,30,sz*86,236,60,20);
      for(const sx of[-1,1])for(const sz of[-1,1]){
        cyl(g,stone,sx*108,44,sz*86,17,19,88,0,0,0,16,.7);
        cone(g,roof,sx*108,102,sz*86,21,30,0,0,0,16,.65);
      }
      box(g,'#f2ecd9',0,66,0,104,132,88);                      /* the White Tower */
      box(g,roof,0,138,0,112,13,96);
      for(const sx of[-1,1])for(const sz of[-1,1]){
        cyl(g,'#f2ecd9',sx*50,150,sz*42,13,15,62,0,0,0,14,.65);
        dome(g,roof,sx*50,188,sz*42,14,17,.6);
        sph(g,'#ffd54f',sx*50,208,sz*42,4.4,.35);
      }
      for(let i=-2;i<=2;i++)box(g,'#3e4a5a',i*19,76,45,11,42,4);
      cyl(g,'#8a6d3b',0,168,0,1.8,2.4,44,0,0,0,8,.5,.4);
      box(g,'#c62828',15,184,0,30,17,2.6);
      break;}
    /* ===== SAN FRANCISCO ===== */
    case 'goldengate':{
      const orange='#e64a19',orange2='#f26a2e';
      box(g,'#546e7a',0,42,0,430,11,46,.5,.3);                 /* deck across the strait */
      box(g,orange,0,52,-22,430,10,5);box(g,orange,0,52,22,430,10,5);
      for(const sx of[-1,1]){                                  /* the two great towers */
        for(const zz of[-19,19])box(g,orange,sx*118,104,zz,17,208,13);
        for(const y of[66,116,166,202])box(g,orange2,sx*118,y,0,15,13,52);
      }
      for(const zz of[-22,22]){
        const curve=new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-215,52,zz),new THREE.Vector3(0,-34,zz),
          new THREE.Vector3(215,52,zz));
        /* main cable draped tower to tower (drawn as two spans + side spans) */
        const mid=new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-118,208,zz),new THREE.Vector3(0,66,zz),
          new THREE.Vector3(118,208,zz));
        add(g,new THREE.TubeGeometry(mid,26,3.4,6),mat(orange,.5,.35),0,0,0);
        beam(g,orange,-215,52,zz,-118,208,zz,3.4,.5,.35);
        beam(g,orange,215,52,zz,118,208,zz,3.4,.5,.35);
        for(let i=-5;i<=5;i++){
          const p=mid.getPoint((i+5)/10);
          if(p.y>58)cyl(g,orange2,p.x,(p.y+48)/2,zz,1.5,1.5,p.y-48,0,0,0,6);
        }
      }
      beacon(g,-118,220,0,'#ff5252');beacon(g,118,220,0,'#ff5252');
      break;}
    case 'transamerica':{
      const stone='#ece5d8';
      const body=cone(g,stone,0,138,0,58,276,0,Math.PI/4,0,4,.55);
      body.scale.z=.8;
      for(let i=0;i<7;i++){
        const y=30+i*34,w=54-i*6.4;
        box(g,'rgba(120,140,160,.75)',0,y,0,w*1.3,3,w*1.04,0,0,0,.4);
      }
      box(g,stone,-52,150,0,17,150,34);                        /* the two wings */
      box(g,stone,52,150,0,17,150,34);
      cyl(g,'#b8ab90',0,292,0,2,5,44,0,0,0,10,.55);
      beacon(g,0,318,0,'#ff5252');
      box(g,'#cfc4ae',0,10,0,128,20,104);
      break;}
    case 'coit':{
      cone(g,'#8fae7a',0,15,0,128,32,0,0,0,24,.9);             /* Telegraph Hill */
      cyl(g,'#e8e0cc',0,104,0,25,34,176,0,0,0,22,.65);         /* fluted column */
      for(let i=0;i<12;i++){const a=i/12*Math.PI*2;
        box(g,'#d5c9ac',Math.cos(a)*30,104,Math.sin(a)*30,5,168,5,0,-a,0);}
      cyl(g,'#d5c9ac',0,196,0,31,28,18,0,0,0,22,.65);
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2;
        box(g,'#4a4238',Math.cos(a)*29,196,Math.sin(a)*29,11,15,5,0,-a+Math.PI/2,0);}
      cyl(g,'#e8e0cc',0,212,0,27,30,14,0,0,0,22,.65);
      box(g,'#c9bda0',0,8,0,96,16,96);
      break;}
    case 'painted':{
      cone(g,'#8fae7a',0,10,-6,190,22,0,0,0,24,.9);
      const cols=['#f4a7b9','#a7d7c5','#f9d976','#b8a9e8','#8ecae6'];
      cols.forEach((col,i)=>{
        const x=-104+i*52;
        box(g,col,x,52,0,46,104,58);
        box(g,'#ffffff',x,30,30,34,58,7);                      /* bay window */
        box(g,'#5a7a8d',x,38,34,26,40,3,.3);
        box(g,'#ffffff',x,86,30,30,26,6);
        const roof=cone(g,'#6b5a6e',x,126,0,38,46,0,Math.PI/4,0,4,.7);
        roof.scale.z=1.15;
        box(g,'#ffffff',x,104,30,48,7,6);
        cyl(g,'#ffffff',x-15,16,34,3,3,32,0,0,0,8,.65);
        cyl(g,'#ffffff',x+15,16,34,3,3,32,0,0,0,8,.65);
        sph(g,'#66bb6a',x+20,16,44,11,13,11,.85);
      });
      break;}
    case 'lombard':{
      cone(g,'#8fae7a',0,52,0,150,106,0,0,0,24,.9);            /* Russian Hill */
      const cols=['#f4a7b9','#a7d7c5','#f9d976','#b8a9e8'];
      cols.forEach((col,i)=>{
        const x=i%2?96:-96,y=34+i*26;
        box(g,col,x,y,-34,44,62,48);
        const roof=cone(g,'#6b5a6e',x,y+42,-34,36,34,0,Math.PI/4,0,4,.7);
      });
      /* the famous zigzag switchbacks down the front */
      for(let i=0;i<6;i++){
        const y=104-i*16,dir=i%2?1:-1;
        const slab=box(g,'#8d6e63',dir*8,y,58,116,7,30,0,dir*.42,0,.85);
        box(g,'#e57373',dir*8,y+5,58,110,3.4,7,0,dir*.42,0,.8);
        for(let j=0;j<5;j++)
          sph(g,j%2?'#f48fb1':'#90caf9',-44+j*22+dir*8,y+8,72,6.5,5.5,6.5,.85);
      }
      const car=box(g,'#e53935',-30,116,58,20,12,30,0,.42,0,.45);
      box(g,'#caf0f8',-30,125,58,17,9,17,0,.42,0,.3);
      break;}
    case 'ferrybldg':{
      const stone='#e8dcc0',roof='#b5654d';
      box(g,stone,0,36,0,250,72,62);
      box(g,roof,0,79,0,258,15,70);
      for(let i=-5;i<=5;i++)if(i){
        box(g,'#3e4a5a',i*21,34,32,13,46,4);
        cone(g,'#d8c8a4',i*21,62,32,10,13,0,Math.PI/4,0,4);
      }
      box(g,stone,0,96,0,54,128,54);                           /* clock tower */
      box(g,'#d8c8a4',0,164,0,62,12,62);
      clockFace(g,0,138,28,19);
      clockFace(g,0,138,-28,19);
      cone(g,roof,0,196,0,40,56,0,Math.PI/4,0,4,.65);
      cyl(g,'#8a6d3b',0,232,0,1.8,3,24,0,0,0,8,.5,.4);
      box(g,'#c62828',14,240,0,28,15,2.6);
      box(g,'#8d6e63',0,6,58,220,12,44,0,0,0,.85);             /* pier */
      break;}
    case 'salesforce':{
      const glass='#8fb8d8';
      const body=cyl(g,glass,0,146,0,33,50,292,0,0,0,26,.22,.3);
      body.scale.z=.78;
      body.material=mat(glass,.22,.3,{transparent:true,opacity:.96,
        emissive:new THREE.Color('#4a7ab0'),emissiveIntensity:.2});
      for(let i=0;i<8;i++){
        const y=30+i*34,r=48-i*2.1;
        const ring=add(g,new THREE.TorusGeometry(r,1.7,6,30),
          mat('rgba(255,255,255,.85)',.35),0,y,0,Math.PI/2,0,0);
        ring.scale.y=.78;
      }
      cyl(g,'#bfe3f5',0,298,0,26,32,16,0,0,0,26,.3,.2);
      beacon(g,0,312,0,'#4dd8ff');
      box(g,'#b0bec5',0,9,0,116,18,92);
      break;}
    case 'alcatraz':{
      const rock=cone(g,'#a89a86',0,26,0,118,54,0,0,0,20,.95); /* the Rock */
      rock.scale.z=.72;
      cone(g,'#8fae7a',0,44,0,84,30,0,0,0,20,.9);
      box(g,'#e8ddc8',-8,74,-6,150,36,52);                     /* cellhouse */
      box(g,'#8d6e63',-8,97,-6,156,12,58);
      for(let i=-3;i<=3;i++)box(g,'#3e4a5a',-8+i*19,76,21,11,22,4);
      cyl(g,'#ffffff',64,96,18,11,14,92,0,0,0,16,.6);          /* lighthouse */
      cyl(g,'#263238',64,118,18,12.4,12.4,17,0,0,0,16,.6);
      cyl(g,'#263238',64,146,18,10,11,14,0,0,0,16,.6);
      const lamp=sph(g,'#fff59d',64,146,18,7);
      lamp.material=mat('#fff59d',.35,0,{emissive:new THREE.Color('#ffd54f'),emissiveIntensity:1.7});
      sceneAnims.push(t=>{lamp.material.emissiveIntensity=.8+Math.abs(Math.sin(t*1.7))*1.6;});
      cone(g,'#263238',64,160,18,12,16,0,0,0,16,.6);
      for(const sx of[-1,1])beam(g,'#78909c',-72+sx*16,52,34,-72+sx*9,104,34,3,.6,.3);
      cyl(g,'#b0bec5',-72,112,34,17,17,20,0,0,0,16,.55,.3);    /* water tower */
      cone(g,'#78909c',-72,128,34,19,14,0,0,0,16,.6);
      break;}
    /* ===== SYDNEY ===== */
    case 'operahouse':{
      /* podium steps on Bennelong Point, then the white sails: two
         rows of flattened, leaning shell cones, tallest at the back */
      box(g,'#d8c8a4',0,14,0,250,28,170);
      box(g,'#e8dcc0',0,36,0,226,18,150);
      box(g,'#cbbfa5',0,52,0,200,16,128);
      const sail=(x,z,h,r,lean)=>{
        const sh=cone(g,'#f7f2e4',x,58+h/2,z,r,h,lean,0,0,20,.5);
        sh.scale.z=.3;
        const glass=cone(g,'#5d7a8a',x,58+h*.34,z+r*.16,r*.62,h*.68,lean,0,0,16,.3);
        glass.scale.z=.22;
      };
      sail(-58,-34,132,52,-.16);sail(-58,2,104,44,-.2);sail(-58,34,76,36,-.24);
      sail(52,-34,118,48,-.16);sail(52,2,92,40,-.2);sail(52,34,66,32,-.24);
      sail(-4,52,52,28,-.26);                              /* Bennelong restaurant sail */
      for(let i=0;i<5;i++)sph(g,'#66bb6a',-104+i*52,20,86,13,16,13,.85);
      break;}
    case 'harbourbridge':{
      /* the big steel arch ('coat hanger'): deck, twin arch ribs with
         hangers, granite pylons at both ends, flags on top */
      const steel='#607d8b';
      box(g,'#546e7a',0,52,0,300,13,58);                   /* deck */
      box(g,'#37474f',0,60,0,300,4,44);
      for(const sx of[-1,1]){                              /* pylons */
        box(g,'#d8c8a4',sx*138,52,0,42,104,66);
        box(g,'#cbbfa5',sx*138,110,0,48,14,72);
        sph(g,'#ffd54f',sx*138,124,0,7,.35);
      }
      for(const zz of[-27,27]){
        let px=-128,py=58;
        for(let i=1;i<=16;i++){
          const x=-128+i*16,u=x/128,y=58+128*(1-u*u);
          beam(g,steel,px,py,zz,x,y,zz,4.6,.45,.4);
          if(i%2===0)beam(g,steel,x,58,zz,x,y,zz,2.2,.5,.35); /* hangers */
          px=x;py=y;
        }
        beam(g,steel,-128,58,zz,128,58,zz,3.4,.5,.35);     /* lower chord */
      }
      for(let i=0;i<=8;i++){const x=-128+i*32,u=x/128,y=58+128*(1-u*u);
        beam(g,steel,x,y,-27,x,y,27,2.6,.5,.35);}          /* cross braces */
      cyl(g,'#eceff1',-14,196,0,2,2,26,0,0,0,8,.4,.4);
      box(g,'#1565c0',2,202,0,30,16,2.6);                  /* flag */
      box(g,'#e53935',2,202,2,12,8,1);
      cyl(g,'#eceff1',16,196,0,2,2,26,0,0,0,8,.4,.4);
      box(g,'#263238',31,202,0,28,15,2.6);
      box(g,'#ffd54f',31,202,2,28,5,1);
      break;}
    case 'sydneytower':{
      /* Sydney Tower Eye (Centrepoint): slim shaft, golden turret */
      box(g,'#8d99ae',0,12,0,120,24,104);
      cyl(g,'#d8c8a4',0,150,0,15,24,252,0,0,0,18,.55);
      for(let i=0;i<6;i++){const a=i/6*Math.PI*2;          /* cable stays */
        beam(g,'#b0bec5',Math.cos(a)*46,24,Math.sin(a)*40,0,238,0,2.2,.5,.35);}
      cyl(g,'#f6c453',0,292,0,44,34,52,0,0,0,24,.4,.3);    /* golden pod */
      cyl(g,'#81d4fa',0,296,0,45,45,17,0,0,0,24,.22);
      cyl(g,'#e8a33d',0,326,0,30,42,18,0,0,0,24,.45,.3);
      cyl(g,'#eceff1',0,356,0,2.4,5,46,0,0,0,10,.4,.4);
      beacon(g,0,384,0,'#ffd54f');
      break;}
    case 'crownbarangaroo':{
      /* Crown Sydney: twisting glass petals over Barangaroo */
      box(g,'#8d99ae',0,10,0,140,20,118);
      for(let i=0;i<7;i++){
        const w=88-i*6.5,y=44+i*42;
        box(g,i%2?'#7fb6e8':'#a8c8e8',0,y,0,w,44,w*.82,0,i*.09,0,.24,.3);
        box(g,'rgba(255,255,255,.8)',0,y+20,0,w+3,3,w*.82+3,0,i*.09,0,.3);
      }
      const crown=cone(g,'#cfe8f5',0,330,0,34,52,0,Math.PI/4,0,4,.3);
      crown.scale.z=.8;
      beacon(g,0,362,0,'#4dd8ff');
      break;}
    case 'lunapark':{
      /* Luna Park face entrance + ferris wheel, Milsons Point */
      box(g,'#f2c14e',-86,74,0,44,148,52);
      box(g,'#f2c14e',86,74,0,44,148,52);
      cone(g,'#e64a19',-86,166,0,34,40,0,Math.PI/4,0,4,.6);
      cone(g,'#e64a19',86,166,0,34,40,0,Math.PI/4,0,4,.6);
      sph(g,'#ffd54f',-86,192,0,8,.35);sph(g,'#ffd54f',86,192,0,8,.35);
      const arch=add(g,new THREE.TorusGeometry(86,13,10,36,Math.PI),
        mat('#f6e3c5',.55),0,96,0);
      arch.scale.y=1.12;
      const face=cyl(g,'#ffe0b2',0,104,6,54,54,14,Math.PI/2,0,0,28,.55);
      sph(g,'#263238',-20,122,15,6,8,4);sph(g,'#263238',20,122,15,6,8,4);
      sph(g,'#ffffff',-18,125,18,2.2,2.8,1.6);sph(g,'#ffffff',22,125,18,2.2,2.8,1.6);
      sph(g,'#f48fb1',-36,102,15,9,7,4);sph(g,'#f48fb1',36,102,15,9,7,4);
      const grin=add(g,new THREE.TorusGeometry(27,5,8,24,Math.PI),
        mat('#c62828',.5),0,96,15,0,0,Math.PI);
      const wheel=new THREE.Group();wheel.position.set(0,118,-72);g.add(wheel);
      add(wheel,new THREE.TorusGeometry(84,5,10,44),mat('#eceff1',.4,.35),0,0,0);
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2;
        beam(wheel,'#cfd8dc',0,0,0,Math.cos(a)*80,Math.sin(a)*80,0,2.4,.45,.3);
        sph(wheel,i%2?'#ff8fab':'#4dd8ff',Math.cos(a)*84,Math.sin(a)*84,6,13,11,11,.4);}
      beam(g,'#78909c',-44,10,-72,0,118,-72,6,.5,.3);
      beam(g,'#78909c',44,10,-72,0,118,-72,6,.5,.3);
      sceneAnims.push(t=>{wheel.rotation.z=t*.16;});
      break;}
    case 'bondipavilion':{
      /* Bondi Pavilion: sandstone arches, red tile roof, lifeguard tower */
      box(g,'#e3c88f',0,38,0,240,76,92);
      const roof=cone(g,'#b5654d',0,94,0,138,38,0,Math.PI/4,0,4,.7);
      roof.scale.z=.42;
      for(let i=-4;i<=4;i++){
        box(g,'#8d6e63',i*26,36,47,15,56,4);
        cyl(g,'#f3e5c3',i*26,68,47,8,8,5,Math.PI/2,0,0,14,.6);
      }
      box(g,'#e8dcc0',0,88,0,64,30,64);
      dome(g,'#7fae7a',0,112,0,30,34,.55);
      sph(g,'#ffd54f',0,150,0,6,.35);
      for(const sx of[-1,1]){                              /* surf flags */
        cyl(g,'#eceff1',sx*128,58,58,2.4,2.4,116,0,0,0,8,.4,.4);
        box(g,sx<0?'#e53935':'#fdd835',sx*128+15,104,58,28,17,2.6);
      }
      box(g,'#ffffff',104,66,72,44,34,40);                 /* lifeguard tower */
      box(g,'#e53935',104,88,72,52,10,48);
      for(const sx of[-1,1])for(const sz of[-1,1])
        beam(g,'#8d6e63',104+sx*22,0,72+sz*20,104+sx*15,52,72+sz*14,3.4,.65);
      break;}

    /* ===== HONOLULU ===== */
    case 'diamondhead':{
      const crater=cone(g,'#8fae7a',0,92,0,150,188,0,0,0,26,.92);
      crater.scale.z=.82;
      const rim2=add(g,new THREE.TorusGeometry(72,15,10,36),mat('#7fa06a',.9),0,182,0,Math.PI/2,0,0);
      rim2.scale.y=.82;
      const bowl=cyl(g,'#a8bf8a',0,176,0,66,66,12,0,0,0,26,.92);
      bowl.scale.z=.82;
      cyl(g,'#ffffff',112,58,64,13,16,116,0,0,0,16,.6);    /* lighthouse */
      cyl(g,'#e53935',112,92,64,14.4,14.4,20,0,0,0,16,.6);
      cone(g,'#263238',112,124,64,15,18,0,0,0,16,.6);
      const lamp=sph(g,'#fff59d',112,116,64,7);
      lamp.material=mat('#fff59d',.35,0,{emissive:new THREE.Color('#ffd54f'),emissiveIntensity:1.6});
      sceneAnims.push(t=>{lamp.material.emissiveIntensity=.8+Math.abs(Math.sin(t*1.8))*1.5;});
      break;}
    case 'alohatower':{
      box(g,'#e8dcc0',0,16,0,150,32,110);
      box(g,'#f5f0e6',0,96,0,62,132,62);
      for(let i=0;i<4;i++)box(g,'#8d99ae',0,48+i*32,32,46,5,4,.4);
      clockFace(g,0,142,32,19);
      box(g,'#ec407a',0,116,33,58,17,4);                   /* ALOHA sign */
      box(g,'#ffffff',0,116,36,44,6,2);
      cone(g,'#7a8a6a',0,188,0,52,54,0,Math.PI/4,0,4,.65);
      cyl(g,'#eceff1',0,226,0,2.2,4,34,0,0,0,8,.4,.4);
      box(g,'#e53935',14,236,0,26,14,2.6);
      break;}
    case 'iolani':{
      box(g,'#e8c8a8',0,42,0,240,84,104);
      const roof=cone(g,'#6b7a8a',0,102,0,136,38,0,Math.PI/4,0,4,.7);
      roof.scale.z=.46;
      for(let i=-5;i<=5;i++)cyl(g,'#f5f0e6',i*21,44,56,5.5,6.5,76,0,0,0,10,.6);
      box(g,'#d8b48f',0,86,56,232,12,14);
      for(const sx of[-1,1]){
        box(g,'#e8c8a8',sx*104,66,0,46,132,92);
        cone(g,'#6b7a8a',sx*104,150,0,36,40,0,Math.PI/4,0,4,.65);
        sph(g,'#ffd54f',sx*104,176,0,6,.35);
      }
      cyl(g,'#eceff1',0,140,0,2.2,2.2,52,0,0,0,8,.4,.4);
      box(g,'#e53935',15,158,0,28,15,2.6);
      box(g,'#1565c0',15,150,2,28,6,1);
      for(let i=0;i<6;i++)sph(g,'#66bb6a',-118+i*47,18,72,15,19,15,.85);
      break;}
    case 'arizona':{
      box(g,'#37474f',0,8,0,230,16,44);                    /* sunken hull */
      box(g,'#eceff1',-72,52,0,92,34,52,0,0,.1,.5);        /* memorial: sagging roof */
      box(g,'#eceff1',72,52,0,92,34,52,0,0,-.1,.5);
      box(g,'#f5f0e6',0,44,0,66,26,52,.5);
      for(let i=-4;i<=4;i++)if(i)box(g,'#5d7a8a',i*24,50,27,13,24,4,.3);
      cyl(g,'#eceff1',0,92,0,2.2,2.2,64,0,0,0,8,.4,.4);
      box(g,'#1565c0',15,114,0,28,15,2.6);
      box(g,'#e53935',15,106,2,28,6,1);
      break;}
    case 'dukestatue':{
      box(g,'#8d99ae',0,18,0,110,36,84);
      const board=box(g,'#f6bd60',-38,96,-14,17,150,7,0,0,.1,.5);
      cyl(g,'#8d6e63',0,74,0,15,19,78,0,0,0,14,.55);       /* bronze Duke */
      sph(g,'#a1887f',0,128,2,16,18,15,.55);
      beam(g,'#8d6e63',-12,104,0,-58,138,6,7,.55);
      beam(g,'#8d6e63',12,104,0,58,138,6,7,.55);
      const lei=add(g,new THREE.TorusGeometry(17,5,8,22),mat('#ff8fab',.6),0,112,10,.5,0,0);
      const lei2=add(g,new THREE.TorusGeometry(14,4.4,8,22),mat('#ffd54f',.6),0,104,12,.5,0,0);
      for(let i=0;i<5;i++)sph(g,'#ec407a',-64+i*32,14,52,11,13,11,.8);
      break;}
    case 'hanauma':{
      const hill=cone(g,'#4f9e57',0,74,-42,148,152,0,0,0,26,.92);
      hill.scale.z=.78;
      const cres=add(g,new THREE.TorusGeometry(96,26,10,36,Math.PI*1.25),
        mat('#f2d492',.9),0,16,38,Math.PI/2,0,Math.PI*.87);
      cres.scale.y=.8;
      const reef=cyl(g,'#4dd0e1',0,10,44,82,82,10,0,0,0,28,.35);
      reef.scale.z=.72;
      for(let i=0;i<7;i++){const a=i/7*Math.PI*2;
        sph(g,'#66bb6a',Math.cos(a)*104,26,-42+Math.sin(a)*62,15,19,15,.85);}
      break;}
    /* ===== DUBAI ===== */
    case 'burjkhalifa':{
      /* tallest landmark in the game: stepped needle, spiral setbacks */
      box(g,'#8d99ae',0,10,0,150,20,128);
      const tiers=[[46,120],[38,110],[30,100],[22,88],[15,72]];
      let y=20;
      tiers.forEach((tr,i)=>{
        const seg=cyl(g,i%2?'#a8c8e8':'#cfe8f5',i*3,y+tr[1]/2,0,tr[0]*.72,tr[0],tr[1],0,i*.32,0,6,.22,.35);
        y+=tr[1]-6;
      });
      cyl(g,'#eceff1',14,y+34,0,1.8,6,84,0,0,0,10,.35,.45);
      beacon(g,14,y+82,0,'#4dd8ff');
      const lake=cyl(g,'#4dd0e1',0,6,96,86,86,8,0,0,0,28,.3);
      lake.scale.z=.5;
      break;}
    case 'burjalarab':{
      box(g,'#d8c8a4',0,10,0,170,20,130);
      const sail=cone(g,'#f7f2e4',-16,150,0,86,272,0,0,.13,24,.45);
      sail.scale.z=.34;
      beam(g,'#90a4ae',44,16,0,30,292,0,6,.45,.4);         /* mast */
      beam(g,'#90a4ae',44,16,-34,30,292,0,3.4,.5,.35);
      beam(g,'#90a4ae',44,16,34,30,292,0,3.4,.5,.35);
      for(let i=0;i<6;i++)box(g,'rgba(93,122,138,.75)',6-i*4,58+i*40,30-i*2,64-i*7,5,4,.3);
      cyl(g,'#37474f',52,238,0,30,30,9,0,0,0,24,.55);      /* helipad */
      cyl(g,'#ffd54f',52,244,0,12,12,3,0,0,0,20,.5);
      break;}
    case 'atlantispalm':{
      box(g,'#f2d492',0,10,0,250,20,120);
      for(const sx of[-1,1]){
        box(g,'#f4a7b9',sx*72,102,0,72,186,76);
        cone(g,'#d98a9e',sx*72,214,0,48,42,0,Math.PI/4,0,4,.6);
        sph(g,'#ffd54f',sx*72,242,0,7,.35);
        for(let i=0;i<5;i++)box(g,'rgba(255,255,255,.8)',sx*72,42+i*36,39,58,4,3,.3);
      }
      box(g,'#f4a7b9',0,178,0,92,44,70);                   /* arch bridge */
      box(g,'#5d7a8a',0,182,36,52,30,4,.3);
      for(let i=0;i<6;i++)sph(g,'#66bb6a',-118+i*47,18,66,13,17,13,.85);
      break;}
    case 'dubaiframe':{
      for(const sx of[-1,1]){
        box(g,'#f6c453',sx*78,128,0,44,256,52,.4,.35);
        for(let i=0;i<6;i++)box(g,'#c98a2d',sx*78,34+i*42,27,36,6,4,.45);
      }
      box(g,'#f6c453',0,268,0,202,42,56,.4,.35);
      box(g,'#81d4fa',0,268,29,150,22,4,.22);
      box(g,'#f6c453',0,16,0,202,32,56,.4,.35);
      const lift=box(g,'#37474f',0,120,30,30,42,8,.35);
      sceneAnims.push(t=>{lift.position.y=120+Math.sin(t*.7)*78;});
      break;}
    case 'cayantower':{
      box(g,'#8d99ae',0,10,0,128,20,112);
      for(let i=0;i<8;i++){
        box(g,i%2?'#7fb6e8':'#a8c8e8',0,42+i*40,0,76,42,66,0,i*.16,0,.24,.3);
      }
      cone(g,'#cfe8f5',0,348,0,40,36,0,Math.PI/4,0,4,.3);
      beacon(g,0,372,0,'#4dd8ff');
      break;}
    case 'museumfuture':{
      box(g,'#8d99ae',0,12,0,170,24,130);
      const egg=add(g,new THREE.TorusGeometry(76,42,16,36),mat('#eceff1',.32,.35),0,132,0,0,.5,.28);
      egg.scale.set(1,1.22,.72);
      for(let i=0;i<9;i++){const a=i/9*Math.PI*2;          /* calligraphy windows */
        box(g,'#37474f',Math.cos(a)*76,132+Math.sin(a)*92,40,17,9,5,0,0,a,.4);}
      sph(g,'#66bb6a',-84,22,58,16,20,16,.85);
      sph(g,'#66bb6a',84,22,58,16,20,16,.85);
      break;}
    /* ===== BUENOS AIRES ===== */
    case 'obelisco':{
      box(g,'#d8c8a4',0,14,0,120,28,120);
      const shaft=cyl(g,'#f7f2e4',0,164,0,17,30,276,0,Math.PI/4,0,4,.55);
      cone(g,'#eceff1',0,322,0,24,44,0,Math.PI/4,0,4,.55);
      box(g,'#4fc3f7',0,60,26,34,44,5);
      box(g,'#ffffff',0,60,29,34,9,2);
      break;}
    case 'casarosada':{
      box(g,'#f4a7b9',0,46,0,270,92,96);
      const roof=cone(g,'#7a8a6a',0,108,0,150,36,0,Math.PI/4,0,4,.7);
      roof.scale.z=.4;
      for(let i=-5;i<=5;i++)box(g,'#8d5a6a',i*24,44,49,14,58,4);
      box(g,'#f8c8d8',0,66,0,58,132,104);                  /* central arch block */
      box(g,'#5d4037',0,40,53,26,64,5);
      dome(g,'#7fae8a',0,146,0,30,36,.55);
      sph(g,'#ffd54f',0,186,0,6,.35);
      cyl(g,'#eceff1',0,168,0,2,2,40,0,0,0,8,.4,.4);
      box(g,'#4fc3f7',14,182,0,26,13,2.6);
      break;}
    case 'caminito':{
      const cols=['#e53935','#fdd835','#1e88e5','#43a047','#fb8c00','#8e24aa'];
      cols.forEach((c,i)=>{
        const x=-112+i*45,h=74+((i*37)%52);
        box(g,c,x,h/2,(i%2)*14-7,44,h,72);
        box(g,'#5d4037',x,h+7,(i%2)*14-7,50,13,78);
        box(g,'#ffffff',x,h*.62,(i%2)*14+30,24,26,4);
        box(g,'#37474f',x,26,(i%2)*14+30,18,40,4);
      });
      box(g,'#8d6e63',0,8,64,270,16,34);
      break;}
    case 'puentedelamujer':{
      box(g,'#546e7a',0,34,0,290,12,52);
      beam(g,'#eceff1',-96,10,0,66,196,0,8,.45,.35);       /* inclined pylon */
      for(let i=0;i<6;i++){
        const x=-120+i*44;
        beam(g,'#cfd8dc',44,168,0,x,40,0,2.2,.5,.3);
      }
      box(g,'#37474f',0,42,0,290,4,38);
      sph(g,'#ffd54f',70,202,0,7,.35);
      break;}
    case 'floralis':{
      cyl(g,'#b0bec5',0,62,0,7,11,124,0,0,.08,14,.4,.4);   /* stem */
      const pool=cyl(g,'#4dd0e1',0,8,0,92,92,12,0,0,0,28,.35);
      pool.scale.z=.78;
      for(let i=0;i<6;i++){const a=i/6*Math.PI*2;
        const petal=sph(g,i%2?'#eceff1':'#f8c8d8',
          Math.cos(a)*46,158+Math.abs(Math.sin(a))*14,Math.sin(a)*34,
          30,58,13,.4);
        petal.rotation.z=-Math.cos(a)*.72;petal.rotation.x=Math.sin(a)*.5;
      }
      sph(g,'#ffd54f',0,150,0,17,20,17,.45);
      break;}
    case 'kavanagh':{
      box(g,'#d8c8a4',0,10,0,130,20,112);
      const tiers=[[88,120],[74,96],[58,78],[42,58]];
      let y=20;
      tiers.forEach((tr,i)=>{
        box(g,i%2?'#e8dcc0':'#f0e6cc',0,y+tr[1]/2,0,tr[0],tr[1],tr[0]*.84);
        y+=tr[1]-4;
      });
      box(g,'#d8c8a4',0,y+16,0,30,36,26);
      cyl(g,'#eceff1',0,y+52,0,2,4,42,0,0,0,8,.4,.4);
      beacon(g,0,y+78,0,'#ffd54f');
      break;}
    /* ===== CAPE TOWN ===== */
    case 'tablemountain':{
      const mesa=cyl(g,'#8fae7a',0,104,0,138,168,208,0,0,0,7,.92);
      mesa.scale.z=.68;
      const top=cyl(g,'#a8bf8a',0,212,0,140,140,14,0,0,0,7,.92);
      top.scale.z=.68;
      const cloth=sph(g,'#ffffff',-40,226,0,104,20,62,.85); /* tablecloth cloud */
      cloth.material=mat('#ffffff',.85,0,{transparent:true,opacity:.88});
      sceneAnims.push(t=>{cloth.position.x=-40+Math.sin(t*.4)*26;});
      box(g,'#eceff1',86,196,34,34,22,30);                  /* cable car station */
      beam(g,'#546e7a',86,196,34,150,66,86,2.4,.5,.35);
      const cab=box(g,'#e53935',118,132,60,28,24,28,.45);
      sceneAnims.push(t=>{const u=(Math.sin(t*.3)+1)/2;
        cab.position.set(lerp(92,144,u),lerp(186,76,u),lerp(40,82,u));});
      break;}
    case 'lionshead':{
      const peak=cone(g,'#7fae7a',0,104,0,112,212,0,0,0,22,.92);
      peak.scale.z=.85;
      cone(g,'#a8bf8a',0,196,0,44,72,0,0,0,18,.9);
      sph(g,'#ffd54f',0,240,0,8,.35);
      for(let i=0;i<6;i++){const a=i/6*Math.PI*2;
        sph(g,'#66bb6a',Math.cos(a)*92,22,Math.sin(a)*76,16,20,16,.85);}
      break;}
    case 'waterfrontwheel':{
      box(g,'#e8dcc0',0,30,0,230,60,96);                   /* waterfront sheds */
      const roof=cone(g,'#b5654d',0,72,0,128,30,0,Math.PI/4,0,4,.7);
      roof.scale.z=.44;
      for(let i=-4;i<=4;i++)box(g,'#5d7a8a',i*25,32,49,15,38,4);
      const wheel=new THREE.Group();wheel.position.set(88,138,-56);g.add(wheel);
      add(wheel,new THREE.TorusGeometry(82,5.5,10,44),mat('#eceff1',.4,.35),0,0,0);
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2;
        beam(wheel,'#cfd8dc',0,0,0,Math.cos(a)*78,Math.sin(a)*78,0,2.4,.45,.3);
        sph(wheel,i%2?'#4dd8ff':'#ffd23f',Math.cos(a)*82,Math.sin(a)*82,6,13,11,11,.4);}
      beam(g,'#78909c',48,8,-56,88,138,-56,6,.5,.3);
      beam(g,'#78909c',128,8,-56,88,138,-56,6,.5,.3);
      sceneAnims.push(t=>{wheel.rotation.z=t*.15;});
      cyl(g,'#e53935',-96,74,30,12,15,88,0,0,0,16,.55);    /* clock tower */
      clockFace(g,-96,102,46,13);
      cone(g,'#37474f',-96,128,30,17,24,0,0,0,16,.6);
      break;}
    case 'capestadium':{
      const bowl=cyl(g,'#eceff1',0,52,0,122,100,104,0,0,0,32,.5);
      bowl.scale.z=.82;
      const rim2=add(g,new THREE.TorusGeometry(116,10,10,46),mat('#ffffff',.45),0,108,0,Math.PI/2,0,0);
      rim2.scale.y=.82;
      const field=cyl(g,'#43a047',0,100,0,90,90,8,0,0,0,32,.85);
      field.scale.z=.78;
      for(let i=0;i<10;i++){const a=i/10*Math.PI*2;
        box(g,'#cfd8dc',Math.cos(a)*118,56,Math.sin(a)*97,13,92,13,0,-a,0,.5);}
      break;}
    case 'robbenisland':{
      const isle=cyl(g,'#8fae7a',0,16,0,118,132,32,0,0,0,24,.92);
      isle.scale.z=.72;
      box(g,'#e8dcc0',-30,52,0,120,42,66);                 /* prison blocks */
      box(g,'#b5654d',-30,78,0,128,12,72);
      for(let i=-2;i<=2;i++)box(g,'#37474f',-30+i*24,52,34,12,26,4);
      cyl(g,'#ffffff',82,72,26,11,14,92,0,0,0,16,.6);      /* lighthouse */
      cyl(g,'#263238',82,98,26,12.4,12.4,18,0,0,0,16,.6);
      cone(g,'#263238',82,126,26,13,18,0,0,0,16,.6);
      for(let i=0;i<5;i++)sph(g,'#66bb6a',-96+i*40,24,58,13,16,13,.85);
      break;}
    case 'castlegoodhope':{
      const fort=cyl(g,'#f6c453',0,44,0,118,128,88,0,Math.PI/5,0,5,.75);
      fort.scale.z=.85;
      for(let i=0;i<5;i++){const a=i/5*Math.PI*2+Math.PI/5;
        cyl(g,'#e8a33d',Math.cos(a)*112,58,Math.sin(a)*94,24,27,116,0,0,0,14,.7);
        cone(g,'#8d6e63',Math.cos(a)*112,128,Math.sin(a)*94,28,28,0,0,0,14,.7);}
      box(g,'#ffffff',0,66,52,84,64,62);
      dome(g,'#7a8a6a',0,108,52,26,30,.6);
      box(g,'#5d4037',0,34,84,26,56,5);
      cyl(g,'#eceff1',0,138,52,2,2,42,0,0,0,8,.4,.4);
      box(g,'#43a047',14,152,52,26,13,2.6);
      box(g,'#fdd835',14,145,54,26,5,1);
      break;}
    /* ===== MEXICO CITY ===== */
    case 'angelindependencia':{
      cyl(g,'#d8c8a4',0,18,0,62,76,36,0,0,0,24,.7);
      cyl(g,'#e8dcc0',0,128,0,17,26,188,0,0,0,18,.6);
      box(g,'#cbbfa5',0,226,0,52,16,52);
      cyl(g,'#f6c453',0,252,0,11,15,40,0,0,0,14,.4,.35);   /* golden Angel */
      sph(g,'#f6c453',0,282,2,11,13,11,.4);
      for(const sx of[-1,1]){
        const wing=cone(g,'#ffd54f',sx*34,266,-6,20,74,0,0,sx*.95,14,.45);
        wing.scale.z=.32;
      }
      beam(g,'#f6c453',10,258,4,34,232,10,4.4,.45,.3);
      sph(g,'#66bb6a',38,226,12,9,.6);
      break;}
    case 'zocalo':{
      box(g,'#d8c8a4',0,48,0,250,96,110);
      const roof=cone(g,'#8d6e63',0,112,0,142,38,0,Math.PI/4,0,4,.72);
      roof.scale.z=.44;
      for(let i=-5;i<=5;i++)box(g,'#6b5a44',i*22,46,56,13,62,4);
      for(const sx of[-1,1]){                              /* bell towers */
        box(g,'#d8c8a4',sx*104,92,34,46,184,46);
        box(g,'#5d4037',sx*104,150,58,22,40,4);
        dome(g,'#7a8a6a',sx*104,196,34,27,34,.6);
        sph(g,'#ffd54f',sx*104,234,34,6,.35);
      }
      dome(g,'#a1887f',0,140,0,36,44,.62);
      cyl(g,'#eceff1',0,196,0,2,2,46,0,0,0,8,.4,.4);
      box(g,'#43a047',14,212,0,26,13,2.6);
      box(g,'#e53935',14,205,2,26,5,1);
      break;}
    case 'bellasartes':{
      box(g,'#f5f0e6',0,46,0,240,92,104);
      for(let i=-5;i<=5;i++)cyl(g,'#ffffff',i*21,48,56,5.5,6.5,80,0,0,0,10,.55);
      box(g,'#e8dcc0',0,94,56,232,12,14);
      dome(g,'#fb8c00',0,122,0,52,58,.5);                  /* orange tile dome */
      cyl(g,'#f5f0e6',0,168,0,14,18,26,0,0,0,16,.55);
      sph(g,'#ffd54f',0,192,0,9,.35);
      for(const sx of[-1,1])dome(g,'#fb8c00',sx*92,104,0,28,34,.55);
      break;}
    case 'chapultepeccastle':{
      const hill=cone(g,'#4f9e57',0,62,0,138,128,0,0,0,26,.92);
      hill.scale.z=.85;
      box(g,'#e8dcc0',0,142,0,170,56,96);
      const roof=cone(g,'#8d6e63',0,184,0,102,34,0,Math.PI/4,0,4,.7);
      roof.scale.z=.58;
      for(let i=-3;i<=3;i++)box(g,'#5d7a8a',i*23,142,49,14,34,4);
      for(const sx of[-1,1]){
        cyl(g,'#e8dcc0',sx*76,158,30,19,22,88,0,0,0,16,.6);
        cone(g,'#8d6e63',sx*76,216,30,24,32,0,0,0,16,.65);
      }
      cyl(g,'#eceff1',0,216,0,2,2,44,0,0,0,8,.4,.4);
      box(g,'#43a047',14,230,0,26,13,2.6);
      break;}
    case 'torrelatino':{
      box(g,'#8d99ae',0,10,0,126,20,110);
      const tiers=[[78,130],[68,104],[56,84]];
      let y=20;
      tiers.forEach((tr,i)=>{
        box(g,i%2?'#a8c8e8':'#90a4ae',0,y+tr[1]/2,0,tr[0],tr[1],tr[0]*.85,0,0,0,.3,.3);
        for(let j=0;j<4;j++)box(g,'rgba(255,255,255,.8)',0,y+22+j*(tr[1]/4),tr[0]*.44,tr[0]-12,3.4,3,.3);
        y+=tr[1]-4;
      });
      cyl(g,'#eceff1',0,y+30,0,2.4,6,72,0,0,0,10,.4,.4);
      beacon(g,0,y+72,0,'#ff5252');
      break;}
    case 'xochimilco':{
      const canal=cyl(g,'#2e8a9e',0,8,0,128,128,12,0,0,0,28,.35);
      canal.scale.z=.72;
      const cols=['#e53935','#fdd835','#ec407a','#43a047','#fb8c00'];
      cols.forEach((c,i)=>{
        const x=-96+i*48,z=(i%2)*44-22;
        box(g,'#8d6e63',x,24,z,42,16,62);
        box(g,c,x,42,z,40,22,54);
        const arch=add(g,new THREE.TorusGeometry(21,4.4,8,22,Math.PI),
          mat(c,.6),x,52,z+27);
        sph(g,'#ff8fab',x,78,z+27,8,.6);
      });
      for(let i=0;i<6;i++)sph(g,'#66bb6a',-118+i*47,20,74,14,18,14,.85);
      break;}
    /* ===== SINGAPORE ===== */
    case 'marinabaysands':{
      box(g,'#8d99ae',0,10,0,210,20,120);
      for(let i=-1;i<=1;i++){
        const tw=box(g,'#a8c8e8',i*62,158,0,46,300,62,0,0,i*.045,.22,.3);
        for(let j=0;j<7;j++)box(g,'rgba(255,255,255,.8)',i*62,44+j*42,32,40,3.4,3,.3);
      }
      const boat=box(g,'#7fb6e8',-8,322,0,252,26,74,0,0,.035,.3,.3);
      const prow=cone(g,'#7fb6e8',132,326,0,36,64,0,0,-Math.PI/2,4,.35);
      prow.scale.z=1.9;
      for(let i=0;i<7;i++)sph(g,'#66bb6a',-104+i*34,342,0,13,15,13,.85);
      beacon(g,-128,346,0,'#4dd8ff');
      break;}
    case 'supertrees':{
      const cols=['#7e57c2','#ec407a','#26a69a','#fb8c00','#5e35b1'];
      [[-84,20,150],[-28,-26,196],[34,24,168],[88,-18,138],[4,58,118]].forEach((t,i)=>{
        cyl(g,'#5d7a6a',t[0],t[2]/2,t[1],9,17,t[2],0,0,0,14,.65);
        const canopy=cyl(g,cols[i],t[0],t[2]+16,t[1],54,26,30,0,0,0,20,.55);
        const glow=sph(g,cols[i],t[0],t[2]+38,t[1],15,11,15,.4);
        glow.material=mat(cols[i],.4,0,{emissive:new THREE.Color(cols[i]),emissiveIntensity:.9});
        sceneAnims.push(tt=>{glow.material.emissiveIntensity=.6+Math.abs(Math.sin(tt*2+i))*.9;});
      });
      beam(g,'#b0bec5',-84,158,20,-28,204,-26,3,.5,.3);    /* skyway */
      beam(g,'#b0bec5',-28,204,-26,34,176,24,3,.5,.3);
      break;}
    case 'merlion':{
      box(g,'#b0bec5',0,16,0,130,32,104);
      cyl(g,'#eceff1',0,58,0,30,42,56,0,0,0,20,.55);       /* fish body */
      const tail=cone(g,'#eceff1',0,96,-30,34,72,-.7,0,0,18,.55);
      tail.scale.z=.5;
      sph(g,'#f5f0e6',0,122,8,34,36,32,.55);               /* lion head */
      const mane=add(g,new THREE.TorusGeometry(36,13,10,26),mat('#d8c8a4',.65),0,122,2);
      sph(g,'#263238',-13,130,38,4.4,5.4,3);sph(g,'#263238',13,130,38,4.4,5.4,3);
      sph(g,'#f8c8d8',0,112,40,10,7,5,.6);
      const spray=cone(g,'#81d4fa',0,96,86,15,92,1.15,0,0,16,.3);
      spray.material=mat('#81d4fa',.3,0,{transparent:true,opacity:.75});
      sceneAnims.push(t=>{spray.scale.set(1+Math.sin(t*6)*.14,1,1+Math.cos(t*6)*.14);});
      const pool=cyl(g,'#4dd0e1',0,10,88,62,62,12,0,0,0,26,.35);
      pool.scale.z=.7;
      break;}
    case 'singaporeflyer':{
      box(g,'#8d99ae',0,10,0,150,20,104);
      const wheel=new THREE.Group();wheel.position.set(0,152,0);g.add(wheel);
      add(wheel,new THREE.TorusGeometry(122,6,10,52),mat('#eceff1',.4,.35),0,0,0);
      for(let i=0;i<10;i++){const a=i/10*Math.PI*2;
        beam(wheel,'#cfd8dc',0,0,0,Math.cos(a)*116,Math.sin(a)*116,0,2.6,.45,.3);
        sph(wheel,i%2?'#4dd8ff':'#ff8fab',Math.cos(a)*122,Math.sin(a)*122,8,16,14,14,.4);}
      sph(wheel,'#37474f',0,0,8,18,18,14,.45);
      beam(g,'#78909c',-62,16,0,0,152,0,7,.5,.3);
      beam(g,'#78909c',62,16,0,0,152,0,7,.5,.3);
      sceneAnims.push(t=>{wheel.rotation.z=t*.11;});
      break;}
    case 'jewelchangi':{
      box(g,'#8d99ae',0,12,0,220,24,150);
      const domeGlass=dome(g,'#a8dadc',0,92,0,104,96,.28);
      domeGlass.material=mat('#a8dadc',.28,.2,{transparent:true,opacity:.82});
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2;
        beam(g,'#eceff1',Math.cos(a)*100,30,Math.sin(a)*76,0,178,0,3,.45,.35);}
      const falls=cyl(g,'#81d4fa',0,104,0,15,22,128,0,0,0,18,.3);
      falls.material=mat('#81d4fa',.3,0,{transparent:true,opacity:.8});
      sceneAnims.push(t=>{falls.scale.set(1+Math.sin(t*5)*.1,1,1+Math.cos(t*5)*.1);});
      for(let i=0;i<7;i++){const a=i/7*Math.PI*2;
        sph(g,'#66bb6a',Math.cos(a)*76,30,Math.sin(a)*54,16,21,16,.85);}
      break;}
    case 'esplanade':{
      box(g,'#b0bec5',0,26,0,240,52,116);
      for(const sx of[-1,1]){
        const shell=dome(g,'#90a4ae',sx*60,78,0,58,62,.5);
        shell.scale.z=.92;
        for(let i=0;i<7;i++){const a=i/7*Math.PI*2;
          cone(g,'#78909c',sx*60+Math.cos(a)*42,104,Math.sin(a)*38,7,26,Math.sin(a)*.5,0,-Math.cos(a)*.5,8,.55);}
      }
      for(let i=-4;i<=4;i++)box(g,'#37474f',i*25,30,59,15,36,4);
      break;}
    /* ===== CAIRO ===== */
    case 'pyramids':{
      const sand='#e3c88f',sand2='#d9b878';
      const big=cone(g,sand,-46,86,-16,118,172,0,Math.PI/4,0,4,.9);
      const mid=cone(g,sand2,78,64,26,92,128,0,Math.PI/4,0,4,.9);
      const small=cone(g,sand,8,40,84,58,80,0,Math.PI/4,0,4,.9);
      for(const q of[[-46,176,-16],[78,132,26],[8,84,84]])
        sph(g,'#ffd54f',q[0],q[1],q[2],7,9,7,.4);
      for(let i=0;i<5;i++)sph(g,'#66bb6a',-120+i*58,12,104,13,16,13,.85);
      break;}
    case 'sphinx':{
      box(g,'#d9b878',0,34,-14,150,68,66);                  /* lion body */
      box(g,'#e3c88f',-52,16,44,64,32,26);                   /* paws */
      box(g,'#e3c88f',52,16,44,64,32,26);
      sph(g,'#e8d3a2',0,104,34,34,40,32,.8);                 /* head */
      box(g,'#c9a86a',0,128,18,84,58,40);                    /* nemes headdress */
      box(g,'#2e5aa8',0,146,40,70,13,5);
      box(g,'#f6c453',0,124,40,70,10,5);
      sph(g,'#263238',-13,108,64,4,5,3);sph(g,'#263238',13,108,64,4,5,3);
      box(g,'#c9a86a',0,78,58,12,30,8);                      /* beard */
      break;}
    case 'cairotower':{
      cyl(g,'#c9a86a',0,14,0,44,56,28,0,0,0,20,.7);
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2;           /* lotus lattice */
        beam(g,'#d8b878',Math.cos(a)*30,24,Math.sin(a)*30,Math.cos(a+1.1)*17,238,Math.sin(a+1.1)*17,4.4,.6,.2);}
      cyl(g,'#e8d3a2',0,150,0,19,23,220,0,0,0,16,.65);
      cyl(g,'#f3e5c3',0,262,0,42,30,44,0,0,0,22,.6);         /* observation disc */
      cyl(g,'#81d4fa',0,266,0,43,43,15,0,0,0,22,.25);
      cone(g,'#c9a86a',0,302,0,30,40,0,0,0,20,.6);
      beacon(g,0,330,0,'#ffd54f');
      break;}
    case 'citadel':{
      cone(g,'#c9b183',0,22,0,150,46,0,0,0,24,.92);          /* Mokattam hill */
      box(g,'#d8c8a4',0,72,0,190,62,140);
      for(const sx of[-1,1])for(const sz of[-1,1]){
        cyl(g,'#cbbfa5',sx*88,92,sz*62,20,23,104,0,0,0,14,.75);
        cone(g,'#a1887f',sx*88,156,sz*62,25,30,0,0,0,14,.7);
      }
      box(g,'#e8dcc0',0,128,-8,96,54,80);                    /* Muhammad Ali Mosque */
      dome(g,'#8fa8a0',0,168,-8,42,48,.55);
      for(const sx of[-1,1]){                                /* pencil minarets */
        cyl(g,'#e8dcc0',sx*58,168,-8,7,10,150,0,0,0,12,.6);
        cone(g,'#5d7a6a',sx*58,256,-8,11,34,0,0,0,12,.6);
      }
      break;}
    case 'azhar':{
      box(g,'#e8dcc0',0,40,0,210,80,120);
      for(let i=-3;i<=3;i++)box(g,'#8d6e63',i*27,42,61,16,54,4);
      dome(g,'#d8c8a4',-52,96,0,36,42,.6);
      dome(g,'#d8c8a4',44,96,0,30,36,.6);
      const mins=[[-92,190],[0,215],[92,175]];
      for(const m of mins){
        cyl(g,'#e8dcc0',m[0],m[1]/2+30,34,10,14,m[1],0,0,0,14,.65);
        cyl(g,'#c9a86a',m[0],m[1]*.62+30,34,17,17,12,0,0,0,14,.6);
        cone(g,'#5d7a6a',m[0],m[1]+52,34,14,44,0,0,0,14,.6);
        sph(g,'#ffd54f',m[0],m[1]+78,34,5,.35);
      }
      break;}
    case 'cairomuseum':{
      box(g,'#e6b88a',0,42,0,240,84,96);
      const roof=cone(g,'#b5654d',0,100,0,132,36,0,Math.PI/4,0,4,.7);
      roof.scale.z=.45;
      dome(g,'#c98a5a',0,122,0,40,44,.6);
      sph(g,'#ffd54f',0,170,0,7,.35);
      for(let i=0;i<8;i++)cyl(g,'#f3e5c3',-98+i*28,44,54,6,7,76,0,0,0,10,.65);
      box(g,'#d9a066',0,88,54,226,13,16);
      sph(g,'#37474f',-132,30,44,16,24,14,.7);               /* guardian statues */
      sph(g,'#37474f',132,30,44,16,24,14,.7);
      break;}
    /* ===== RIO ===== */
    case 'christ':{
      cone(g,'#4f9e57',0,78,0,150,160,0,0,0,24,.92);         /* Corcovado */
      cone(g,'#66bb6a',0,128,0,96,90,0,0,0,24,.92);
      box(g,'#cfd8dc',0,176,0,54,20,44);
      cyl(g,'#eceff1',0,222,0,17,24,76,0,0,0,16,.55);        /* robe */
      box(g,'#eceff1',0,248,0,150,17,20);                    /* open arms */
      sph(g,'#f5e6d0',0,272,4,16,18,15,.6);
      sph(g,'#263238',-6,274,18,2.6,3.4,2);sph(g,'#263238',6,274,18,2.6,3.4,2);
      const halo=add(g,new THREE.TorusGeometry(24,2.6,8,28),
        mat('#ffd54f',.4,0,{emissive:new THREE.Color('#ffb300'),emissiveIntensity:.9}),0,274,-8);
      sceneAnims.push(t=>{halo.material.emissiveIntensity=.7+Math.abs(Math.sin(t*2))*.7;});
      break;}
    case 'sugarloaf':{
      const peak=cone(g,'#7fae7a',30,108,0,104,218,0,0,0,22,.92);
      peak.scale.z=.82;
      cone(g,'#66bb6a',-96,52,30,76,106,0,0,0,20,.92);       /* Urca hill */
      cyl(g,'#eceff1',30,222,0,24,28,16,0,0,0,18,.55);
      beam(g,'#546e7a',-96,108,30,30,226,0,2.2,.5,.4);       /* cable car line */
      const cab=box(g,'#e64a19',-34,168,16,30,24,30,0,0,0,.45);
      box(g,'#caf0f8',-34,174,16,32,10,32,.25);
      sceneAnims.push(t=>{const u=(Math.sin(t*.32)+1)/2;
        cab.position.set(lerp(-86,20,u),lerp(118,214,u),lerp(28,3,u));});
      break;}
    case 'maracana':{
      const bowl=cyl(g,'#eceff1',0,50,0,122,100,100,0,0,0,32,.55);
      bowl.scale.z=.82;
      const rim2=add(g,new THREE.TorusGeometry(116,10,10,46),mat('#ffffff',.5),0,104,0,Math.PI/2,0,0);
      rim2.scale.y=.82;
      const field=cyl(g,'#43a047',0,98,0,90,90,8,0,0,0,32,.85);
      field.scale.z=.78;
      box(g,'#ffffff',0,104,0,4,4,128);
      for(let i=0;i<12;i++){const a=i/12*Math.PI*2;
        box(g,i%2?'#ffd23f':'#00bfa5',Math.cos(a)*118,56,Math.sin(a)*97,13,78,13,0,-a,0);}
      break;}
    case 'copa':{
      box(g,'#f2d492',0,7,26,300,14,110,0,0,0,.95);          /* sand */
      for(let i=0;i<7;i++){                                  /* wave promenade */
        const x=-126+i*42;
        box(g,i%2?'#263238':'#ffffff',x,16,58,42,5,30,0,(i%2?.34:-.34),0,.8);
      }
      const cols=['#ffffff','#ffd6a5','#a8dadc','#ffc8dd','#f6bd60'];
      cols.forEach((col,i)=>{                                /* beachfront hotels */
        const x=-104+i*52,h=86+((i*37)%44);
        box(g,col,x,h/2,-44,44,h,48);
        box(g,'#81d4fa',x,h*.55,-19,36,h*.6,4,.25);
        box(g,'#e64a19',x,18,-16,40,7,16,-.4,0,0,.8);
      });
      for(let i=0;i<5;i++){                                  /* umbrellas */
        const x=-110+i*54;
        cyl(g,'#8d6e63',x,22,44,2,2,34,0,0,.18,8,.8);
        cone(g,['#ef476f','#ffd23f','#06d6a0','#118ab2','#ff8fab'][i],x+6,42,44,24,15,0,0,.18,14,.75);
      }
      break;}
    case 'riocathedral':{
      const coneBody=cone(g,'#b8c4c9',0,104,0,92,208,0,0,0,4,.6);
      coneBody.rotation.y=Math.PI/4;coneBody.scale.z=.92;
      for(let i=0;i<4;i++){const a=i/4*Math.PI*2+Math.PI/4;
        box(g,'#7e57c2',Math.cos(a)*52,96,Math.sin(a)*52,15,150,6,0,-a+Math.PI/2,0,.35);}
      cyl(g,'#eceff1',0,216,0,16,22,20,0,0,0,16,.55);
      box(g,'#546e7a',0,240,0,7,34,7);
      box(g,'#546e7a',0,246,0,24,7,7);
      break;}
    case 'niteroi':{
      cyl(g,'#90a4ae',0,44,0,15,24,88,0,0,0,16,.55);         /* stem */
      const saucer=cyl(g,'#e64a19',0,112,0,96,58,44,0,0,0,30,.45,.15);
      cyl(g,'#263238',0,104,0,74,66,17,0,0,0,30,.3);
      cyl(g,'#f26a2e',0,140,0,70,92,15,0,0,0,30,.45);
      const ramp=box(g,'#e64a19',86,42,40,150,10,30,0,-.62,-.42,.5);
      box(g,'#8d6e63',0,6,0,190,12,150,0,0,0,.9);
      break;}
    /* ===== DELHI ===== */
    case 'indiagate':{
      box(g,'#cbbfa5',0,10,0,220,20,150);
      for(const sx of[-1,1])box(g,'#e3c88f',sx*62,86,0,52,152,58);
      box(g,'#e3c88f',0,178,0,182,38,62);
      const arch=add(g,new THREE.TorusGeometry(38,9,10,26,Math.PI),mat('#d9b878',.7),0,112,32);
      const arch2=add(g,new THREE.TorusGeometry(38,9,10,26,Math.PI),mat('#d9b878',.7),0,112,-32);
      box(g,'#4a4238',0,66,0,72,112,64);
      dome(g,'#d9b878',0,206,0,30,30,.65);
      sph(g,'#ffd54f',0,240,0,7,.35);
      const flame=sph(g,'#ffb74d',0,34,44,10,16,10);
      flame.material=mat('#ffb74d',.4,0,{emissive:new THREE.Color('#ff9800'),emissiveIntensity:1.7});
      sceneAnims.push(t=>{flame.material.emissiveIntensity=1.3+Math.abs(Math.sin(t*8))*.8;});
      break;}
    case 'redfort':{
      box(g,'#a85a44',0,52,0,250,104,160);
      for(let i=-4;i<=4;i++)box(g,'#8d4a38',i*27,112,72,16,18,14);
      for(const sx of[-1,1]){
        cyl(g,'#b5654d',sx*118,78,68,24,28,156,0,0,0,16,.75);
        dome(g,'#f5f0e6',sx*118,164,68,26,30,.6);
        sph(g,'#ffd54f',sx*118,198,68,6,.35);
      }
      box(g,'#b5654d',0,72,76,84,124,26);                    /* Lahore Gate */
      box(g,'#4a3428',0,42,90,40,72,6);
      for(const sx of[-1,1])cyl(g,'#e8dcc0',sx*34,150,82,8,10,52,0,0,0,12,.65);
      box(g,'#f5f0e6',0,128,-30,120,48,80);
      dome(g,'#f5f0e6',0,162,-30,34,36,.6);
      cyl(g,'#8a6d3b',0,196,-30,2,2.6,40,0,0,0,8,.5,.4);
      box(g,'#ef6c00',16,210,-30,32,17,2.6);
      box(g,'#2e7d32',16,196,-30,32,9,2.6);
      break;}
    case 'lotus':{
      cyl(g,'#8fd0e8',0,7,0,118,126,14,0,0,0,30,.35);        /* pools */
      for(let i=0;i<9;i++){const a=i/9*Math.PI*2;
        const petal=sph(g,'#f5f0e6',Math.cos(a)*52,74,Math.sin(a)*52,30,82,17,.55);
        petal.rotation.set(Math.sin(a)*.52,0,-Math.cos(a)*.52);
      }
      for(let i=0;i<9;i++){const a=(i+.5)/9*Math.PI*2;
        const petal=sph(g,'#ffffff',Math.cos(a)*30,96,Math.sin(a)*30,22,72,14,.5);
        petal.rotation.set(Math.sin(a)*.3,0,-Math.cos(a)*.3);
      }
      sph(g,'#ffd54f',0,168,0,13,20,13,.4);
      break;}
    case 'qutub':{
      cyl(g,'#c08552',0,16,0,62,76,32,0,0,0,22,.8);
      const tiers=[[44,86],[38,72],[32,62],[26,52],[20,44]];
      let y=30;
      tiers.forEach((tr,i)=>{
        cyl(g,i%2?'#e3c88f':'#c08552',0,y+tr[1]/2,0,tr[0]-6,tr[0],tr[1],0,0,0,22,.78);
        const bal=add(g,new THREE.TorusGeometry(tr[0]+3,4.4,8,28),mat('#a9714b',.75),0,y+tr[1],0,Math.PI/2,0,0);
        y+=tr[1];
      });
      cone(g,'#8d5a3b',0,y+22,0,19,46,0,0,0,18,.7);
      sph(g,'#ffd54f',0,y+50,0,6,.35);
      box(g,'#a9714b',86,44,-30,90,88,70);                   /* ruined arches */
      box(g,'#4a3428',86,40,7,36,64,6);
      break;}
    case 'humayun':{
      box(g,'#c9b183',0,14,0,230,28,190);
      box(g,'#e8dcc0',0,62,0,150,72,124);
      for(const sx of[-1,1])for(const sz of[-1,1])
        cyl(g,'#d8c8a4',sx*70,72,sz*56,15,17,96,0,0,0,14,.7);
      for(let i=-2;i<=2;i++)box(g,'#8d6e63',i*28,62,63,16,50,4);
      cyl(g,'#e8dcc0',0,112,0,44,48,30,0,0,0,22,.65);
      dome(g,'#f5f0e6',0,152,0,47,58,.55);
      cyl(g,'#c9a86a',0,210,0,3,5,26,0,0,0,10,.5,.4);
      sph(g,'#ffd54f',0,228,0,7,.35);
      for(const sx of[-1,1]){dome(g,'#e8dcc0',sx*58,112,44,19,24,.6);}
      break;}
    case 'rashtrapati':{
      box(g,'#e3c88f',0,44,0,280,88,110);
      const roof=cone(g,'#b5654d',0,102,0,152,32,0,Math.PI/4,0,4,.7);
      roof.scale.z=.42;
      for(let i=-6;i<=6;i++)if(i)box(g,'#8d6e63',i*20,46,56,12,54,4);
      box(g,'#e8d3a2',0,84,0,96,104,96);
      cyl(g,'#e3c88f',0,150,0,42,46,32,0,0,0,24,.65);
      dome(g,'#a85a44',0,190,0,45,54,.6);
      cyl(g,'#8a6d3b',0,244,0,2.2,3,34,0,0,0,8,.5,.4);
      box(g,'#ef6c00',16,254,0,32,16,2.6);
      box(g,'#2e7d32',16,241,0,32,9,2.6);
      for(const sx of[-1,1]){box(g,'#d9b878',sx*128,66,30,44,92,70);
        dome(g,'#a85a44',sx*128,122,30,25,28,.6);}
      break;}
    /* ===== SEOUL ===== */
    case 'nseoultower':{
      cone(g,'#4f9e57',0,62,0,150,126,0,0,0,24,.92);         /* Namsan */
      box(g,'#d8cfb8',0,128,0,110,22,86);
      cyl(g,'#b0bec5',0,218,0,9,17,164,0,0,0,16,.45,.35);
      cyl(g,'#eceff1',0,252,0,34,34,30,0,0,0,22,.45);
      cyl(g,'#81d4fa',0,256,0,35,35,13,0,0,0,22,.25);
      cyl(g,'#78909c',0,306,0,2.2,5,62,0,0,0,10,.45,.4);
      beacon(g,0,342,0,'#ff8fab');
      for(let i=0;i<6;i++)sph(g,'#f48fb1',-90+i*36,26,86,12,14,12,.85);
      break;}
    case 'gyeongbok':{
      box(g,'#d8cfb8',0,12,0,270,24,190);
      box(g,'#a85a44',0,44,58,190,44,44);                    /* Gwanghwamun gate */
      box(g,'#4a3428',0,34,81,44,52,5);
      const gateRoof=cone(g,'#2e4a3e',0,82,58,118,34,0,Math.PI/4,0,4,.7);
      gateRoof.scale.z=.34;
      box(g,'#e8dcc0',0,58,-38,170,68,84);                   /* throne hall */
      const roof1=cone(g,'#2e4a3e',0,112,-38,116,44,0,Math.PI/4,0,4,.7);
      roof1.scale.z=.58;
      const roof2=cone(g,'#2e4a3e',0,138,-38,78,34,0,Math.PI/4,0,4,.7);
      roof2.scale.z=.58;
      for(let i=-3;i<=3;i++)box(g,'#a85a44',i*23,58,5,13,50,4);
      for(const sx of[-1,1]){box(g,'#e8dcc0',sx*104,44,-20,52,56,90);
        const r=cone(g,'#2e4a3e',sx*104,88,-20,42,30,0,Math.PI/4,0,4,.7);r.scale.z=1.5;}
      break;}
    case 'lotte':{
      box(g,'#8d99ae',0,10,0,136,20,114);
      const body=cyl(g,'#a8c8e8',0,176,0,24,52,332,0,0,0,24,.22,.3);
      body.scale.z=.8;
      body.material=mat('#a8c8e8',.22,.3,{transparent:true,opacity:.96,
        emissive:new THREE.Color('#4a7ab0'),emissiveIntensity:.2});
      for(let i=0;i<8;i++){
        const y=38+i*40,r=50-i*3.4;
        const ring=add(g,new THREE.TorusGeometry(r,1.8,6,30),
          mat('rgba(255,255,255,.85)',.35),0,y,0,Math.PI/2,0,0);
        ring.scale.y=.8;
      }
      cone(g,'#cfe8ff',0,356,0,24,34,0,0,0,20,.3);
      beacon(g,0,378,0,'#4dd8ff');
      break;}
    case 'building63':{
      box(g,'#8d99ae',0,10,0,126,20,104);
      const body=box(g,'#f2c14e',0,152,0,78,284,62,0,0,0,.28,.45);
      for(let i=0;i<7;i++)box(g,'rgba(120,80,10,.55)',0,38+i*38,32,70,3,3,.4);
      box(g,'#e8a33d',0,300,0,84,18,68,.35,.4);
      cyl(g,'#eceff1',0,326,0,2.2,4.6,36,0,0,0,10,.4,.4);
      beacon(g,0,348,0,'#ffd54f');
      break;}
    case 'ddp':{
      const blob=sph(g,'#cfd8dc',0,62,0,118,66,84,.35);
      blob.material=mat('#cfd8dc',.35,.35);
      const blob2=sph(g,'#b0bec5',58,44,36,72,48,58,.4);
      for(let i=0;i<6;i++)box(g,'#546e7a',-84+i*34,52,76-Math.abs(i-2.5)*9,22,34,5,0,(i-2.5)*.16,0,.3);
      const glow=sph(g,'#fff59d',0,124,0,17,10,17,.35);
      glow.material=mat('#fff59d',.35,0,{emissive:new THREE.Color('#ffd54f'),emissiveIntensity:1.2});
      sceneAnims.push(t=>{glow.material.emissiveIntensity=.9+Math.abs(Math.sin(t*2.4))*.8;});
      break;}
    case 'bukhansan':{
      cone(g,'#7fae8a',-40,88,-10,128,178,0,0,0,9,.95);
      cone(g,'#8fae9a',72,66,26,96,134,0,0,0,9,.95);
      cone(g,'#a8b8a8',-40,168,-10,52,54,0,0,0,9,.9);        /* granite peak */
      box(g,'#d8cfb8',-40,196,-10,44,14,36);
      cyl(g,'#8a6d3b',-40,216,-10,2,2.6,30,0,0,0,8,.5,.4);
      box(g,'#5e35b1',-24,224,-10,32,16,2.6);
      for(let i=0;i<7;i++)sph(g,'#43a047',-130+i*42,20,88,15,19,15,.88);
      break;}
    /* ===== BEIJING ===== */
    case 'forbidden':{
      box(g,'#a85a44',0,34,0,280,68,200);                    /* red palace walls */
      for(const sx of[-1,1])for(const sz of[-1,1]){
        box(g,'#c62828',sx*132,62,sz*92,34,96,34);
        const r=cone(g,'#f2c14e',sx*132,126,sz*92,32,34,0,Math.PI/4,0,4,.6);
      }
      box(g,'#e8dcc0',0,86,-26,190,56,110);                  /* Hall of Supreme Harmony */
      const roof1=cone(g,'#f2c14e',0,134,-26,132,46,0,Math.PI/4,0,4,.55);
      roof1.scale.z=.62;
      const roof2=cone(g,'#f6c453',0,162,-26,88,36,0,Math.PI/4,0,4,.55);
      roof2.scale.z=.62;
      for(let i=-4;i<=4;i++)box(g,'#c62828',i*21,84,30,12,48,4);
      box(g,'#f5f0e6',0,72,62,150,14,44);                    /* marble terrace */
      box(g,'#4a3428',0,34,101,52,56,5);
      break;}
    case 'tiananmen':{
      box(g,'#c62828',0,52,0,260,104,66);
      for(let i=-2;i<=2;i++){box(g,'#4a2018',i*46,34,34,30,62,5);
        const a=add(g,new THREE.TorusGeometry(15,4,8,18,Math.PI),mat('#8d2a20',.7),i*46,62,34);}
      box(g,'#e8dcc0',0,122,0,190,38,58);
      for(let i=-4;i<=4;i++)box(g,'#c62828',i*21,122,30,12,32,4);
      const roof=cone(g,'#f2c14e',0,162,0,128,44,0,Math.PI/4,0,4,.55);
      roof.scale.z=.36;
      const roof2=cone(g,'#f6c453',0,188,0,86,32,0,Math.PI/4,0,4,.55);
      roof2.scale.z=.36;
      sph(g,'#f5e6d0',0,88,36,17,20,5,.6);                   /* portrait medallion */
      box(g,'#263238',0,96,39,20,9,3);
      break;}
    case 'templeheaven':{
      cyl(g,'#f5f0e6',0,16,0,104,116,32,0,0,0,28,.7);
      cyl(g,'#c62828',0,58,0,62,68,54,0,0,0,28,.65);
      for(let i=0;i<12;i++){const a=i/12*Math.PI*2;
        cyl(g,'#c62828',Math.cos(a)*62,58,Math.sin(a)*62,5,5.6,54,0,0,0,8,.65);}
      cone(g,'#2e5aa8',0,104,0,84,40,0,0,0,28,.55);          /* triple blue roofs */
      cyl(g,'#e8dcc0',0,124,0,46,50,24,0,0,0,26,.65);
      cone(g,'#2e5aa8',0,152,0,62,38,0,0,0,26,.55);
      cyl(g,'#e8dcc0',0,170,0,30,34,20,0,0,0,24,.65);
      cone(g,'#3565b8',0,198,0,42,40,0,0,0,24,.55);
      sph(g,'#ffd54f',0,224,0,10,13,10,.35);
      break;}
    case 'cctv':{
      box(g,'#8d99ae',0,10,0,170,20,130);
      const legL=box(g,'#90a4ae',-58,150,0,52,282,58,0,0,.1,.35,.4);
      const legR=box(g,'#90a4ae',58,150,0,52,282,58,0,0,-.1,.35,.4);
      box(g,'#a8bcc8',0,296,0,196,54,62,0,0,0,.35,.4);       /* the loop top */
      box(g,'#7e97a8',0,262,0,150,20,58,0,0,0,.35,.4);
      for(let i=0;i<6;i++){
        box(g,'rgba(255,255,255,.75)',-72,44+i*42,31,38,3,3,.3);
        box(g,'rgba(255,255,255,.75)',72,44+i*42,31,38,3,3,.3);
      }
      beacon(g,0,330,0,'#ff5252');
      break;}
    case 'birdsnest':{
      const bowl=cyl(g,'#b0bec5',0,58,0,124,102,116,0,0,0,30,.5,.35);
      bowl.scale.z=.8;
      const rim2=add(g,new THREE.TorusGeometry(118,11,10,46),mat('#90a4ae',.5,.35),0,120,0,Math.PI/2,0,0);
      rim2.scale.y=.8;
      const field=cyl(g,'#57a773',0,112,0,88,88,8,0,0,0,30,.85);
      field.scale.z=.76;
      for(let i=0;i<16;i++){const a=i/16*Math.PI*2;          /* nest lattice */
        beam(g,'#78909c',Math.cos(a)*104,8,Math.sin(a)*84,
          Math.cos(a+1.2)*118,118,Math.sin(a+1.2)*95,4.2,.5,.4);}
      const flame=sph(g,'#ffb74d',104,150,-60,12,19,12);
      flame.material=mat('#ffb74d',.4,0,{emissive:new THREE.Color('#ff9800'),emissiveIntensity:1.6});
      cyl(g,'#546e7a',104,92,-60,5,7,96,0,0,-.16,10,.5,.4);
      sceneAnims.push(t=>{flame.material.emissiveIntensity=1.3+Math.abs(Math.sin(t*7))*.8;});
      break;}
    case 'beihai':{
      cone(g,'#7fae7a',0,48,0,128,98,0,0,0,24,.92);          /* Jade Flower Island */
      cyl(g,'#f5f0e6',0,118,0,30,40,52,0,0,0,20,.6);         /* white dagoba */
      sph(g,'#ffffff',0,158,0,34,40,34,.55);
      cone(g,'#f5f0e6',0,202,0,15,36,0,0,0,16,.6);
      sph(g,'#ffd54f',0,226,0,7,.35);
      for(const sx of[-1,1]){box(g,'#c62828',sx*78,44,52,54,44,44);
        const r=cone(g,'#f2c14e',sx*78,80,52,42,30,0,Math.PI/4,0,4,.6);}
      break;}
    /* ===== MOSCOW ===== */
    case 'kremlin':{
      box(g,'#b03a30',0,46,0,270,92,170);                    /* red walls */
      for(let i=-5;i<=5;i++)box(g,'#8d2a20',i*25,98,80,15,16,13);
      const towers=[[-128,76],[128,76],[-128,-76],[128,-76],[0,80]];
      for(const tw of towers){
        cyl(g,'#c62828',tw[0],78,tw[1],22,26,156,0,0,0,16,.7);
        cone(g,'#2e7d5b',tw[0],182,tw[1],28,58,0,0,0,16,.6);
        sph(g,'#ffd54f',tw[0],216,tw[1],6,.35);
      }
      box(g,'#f5f0e6',-36,92,-24,110,76,84);                 /* cathedrals inside */
      for(const dx of[-72,-36,0]){dome(g,'#f2c14e',dx,146,-24,21,30,.4);
        sph(g,'#ffd54f',dx,180,-24,5,.35);}
      box(g,'#e8dcc0',72,104,-30,44,128,44);                 /* Ivan the Great bell tower */
      cone(g,'#f2c14e',72,188,-30,30,44,0,Math.PI/4,0,4,.5);
      box(g,'#4a2018',0,36,86,48,62,5);
      break;}
    case 'stbasil':{
      box(g,'#f3e5c3',0,42,0,190,84,150);
      const domes=[[-62,40,'#43a047',128],[62,40,'#1e88e5',128],[-62,-44,'#e53935',118],
        [62,-44,'#8e24aa',118],[0,58,'#fb8c00',142],[0,-58,'#00acc1',132]];
      for(const d of domes){
        cyl(g,'#f3e5c3',d[0],d[3]/2+34,d[1],19,23,d[3]-30,0,0,0,16,.65);
        onionDome(g,d[2],d[0],d[3]+42,d[1],25,44);
      }
      cyl(g,'#e8dcc0',0,118,0,30,38,150,0,0,0,18,.65);       /* central tent */
      cone(g,'#43a047',0,216,0,36,62,0,0,0,18,.6);
      onionDome(g,'#f2c14e',0,252,0,13,26);
      box(g,'#8d6e63',0,30,76,40,54,5);
      break;}
    case 'ostankino':{
      cyl(g,'#b0bec5',0,16,0,52,68,32,0,0,0,20,.6);
      cyl(g,'#cfd8dc',0,168,0,10,34,288,0,0,0,18,.45,.35);
      cyl(g,'#eceff1',0,268,0,27,27,26,0,0,0,20,.45);
      cyl(g,'#81d4fa',0,272,0,28,28,11,0,0,0,20,.25);
      cyl(g,'#90a4ae',0,330,0,1.8,6,104,0,0,0,10,.45,.4);
      beacon(g,0,388,0,'#ff5252');
      for(let i=0;i<5;i++)box(g,'rgba(255,255,255,.7)',0,60+i*44,20-i*2.4,30-i*3,3,3,.4);
      break;}
    case 'moscowcity':{
      box(g,'#8d99ae',0,10,0,230,20,150);
      const twist=box(g,'#7fb6e8',-72,148,0,58,276,54,0,.5,0,.25,.35);
      box(g,'#a8c8e8',-72,230,0,52,120,48,0,1.05,0,.25,.35);
      box(g,'#8fb8d8',8,128,-24,56,236,52,0,0,0,.25,.35);
      cone(g,'#cfe8ff',8,268,-24,34,48,0,Math.PI/4,0,4,.3);
      const fed=box(g,'#b8d4ec',82,162,18,54,304,50,0,.24,0,.25,.35);
      box(g,'#eceff1',82,322,18,58,16,54,.4);
      for(let i=0;i<6;i++)box(g,'rgba(255,255,255,.8)',82,52+i*46,45,44,3,3,.3);
      beacon(g,82,338,18,'#ff5252');beacon(g,-72,296,0,'#4dd8ff');
      break;}
    case 'bolshoi':{
      box(g,'#e8dcc0',0,46,-18,240,92,100);
      const roof=cone(g,'#7a8a7a',0,108,-18,132,38,0,Math.PI/4,0,4,.65);
      roof.scale.z=.45;
      for(let i=0;i<8;i++)cyl(g,'#f5efdd',-84+i*24,56,44,7,8,96,0,0,0,12,.6);
      box(g,'#e8dcc0',0,110,44,208,15,30);
      const ped=cone(g,'#e8dcc0',0,134,44,108,36,0,Math.PI/4,0,4,.65);
      ped.scale.set(1,1,.18);
      /* Apollo quadriga: chariot + horses on the pediment */
      box(g,'#c9a86a',0,158,44,44,14,20,.45,.4);
      for(const dx of[-34,0,34]){sph(g,'#d8b878',dx,166,58,13,11,20,.5);
        sph(g,'#d8b878',dx,178,74,7,9,12,.5);}
      sph(g,'#f2c14e',0,180,38,10,15,9,.4);
      break;}
    case 'christsaviour':{
      box(g,'#f5f0e6',0,52,0,190,104,150);
      for(let i=-3;i<=3;i++)box(g,'#8d6e63',i*26,54,76,15,64,4);
      cyl(g,'#f5f0e6',0,122,0,52,58,38,0,0,0,24,.6);
      onionDome(g,'#f2c14e',0,196,0,54,84);
      for(const sx of[-1,1])for(const sz of[-1,1]){
        cyl(g,'#f5f0e6',sx*76,112,sz*56,17,20,52,0,0,0,16,.6);
        onionDome(g,'#f6c453',sx*76,156,sz*56,21,38);
      }
      break;}
    /* ===== ROME ===== */
    case 'colosseum':{
      const body=cyl(g,'#e3c88f',0,66,0,126,132,132,0,0,0,36,.8);
      body.scale.z=.78;
      for(let lvl=0;lvl<3;lvl++){
        const y=30+lvl*40;
        const ring=add(g,new THREE.TorusGeometry(128-lvl*3,5,8,44),mat('#c9a86a',.8),0,y+18,0,Math.PI/2,0,0);
        ring.scale.y=.78;
        for(let i=0;i<14;i++){const a=i/14*Math.PI*2;
          if(lvl===2&&i>9)continue;                          /* broken outer wall */
          box(g,'#6b543a',Math.cos(a)*127,y,Math.sin(a)*99,17,28,6,0,-a+Math.PI/2,0,.85);}
      }
      const field=cyl(g,'#d9b878',0,124,0,92,92,9,0,0,0,32,.9);
      field.scale.z=.74;
      box(g,'#b5654d',0,130,0,120,5,16);
      break;}
    case 'stpeters':{
      box(g,'#e8dcc0',0,52,-30,230,104,130);
      const roof=cone(g,'#8a9a8d',0,120,-30,128,38,0,Math.PI/4,0,4,.65);
      roof.scale.z=.58;
      box(g,'#e8dcc0',0,72,52,210,128,40);                   /* facade */
      for(let i=0;i<8;i++)cyl(g,'#f5efdd',-88+i*25,66,76,7.5,8.5,112,0,0,0,12,.6);
      box(g,'#d8c8a4',0,142,52,222,16,46);
      for(let i=0;i<7;i++)sph(g,'#f5efdd',-84+i*28,162,52,9,15,9,.6);
      cyl(g,'#e8dcc0',0,150,-30,54,60,52,0,0,0,26,.6);       /* drum */
      for(let i=0;i<14;i++){const a=i/14*Math.PI*2;
        cyl(g,'#f5efdd',Math.cos(a)*57,150,-30+Math.sin(a)*57,4.4,5,52,0,0,0,8,.6);}
      dome(g,'#7a9a8d',0,208,-30,58,72,.55);                 /* Michelangelo dome */
      cyl(g,'#e8dcc0',0,274,-30,13,17,28,0,0,0,16,.6);
      cone(g,'#7a9a8d',0,300,-30,15,28,0,0,0,16,.55);
      sph(g,'#ffd54f',0,320,-30,7,.35);
      cyl(g,'#c9a86a',0,44,128,7,11,88,0,0,0,12,.6);         /* obelisk */
      cone(g,'#c9a86a',0,98,128,10,24,0,0,0,4,.6);
      break;}
    case 'pantheonrome':{
      cyl(g,'#d8c8a4',0,58,-26,84,90,116,0,0,0,28,.75);      /* rotunda */
      dome(g,'#a89a86',0,132,-26,86,62,.7);
      cyl(g,'#6b543a',0,190,-26,17,17,10,0,0,0,20,.7);       /* oculus */
      box(g,'#e3d5b8',0,12,58,190,24,66);
      for(let i=0;i<8;i++)cyl(g,'#e8dcc0',-77+i*22,62,76,7,8,92,0,0,0,12,.65);
      box(g,'#e3d5b8',0,114,66,196,15,52);
      const ped=cone(g,'#e3d5b8',0,138,66,102,36,0,Math.PI/4,0,4,.7);
      ped.scale.set(1,1,.3);
      box(g,'#4a3428',0,48,44,42,82,6);
      break;}
    case 'forum':{
      box(g,'#cbbfa5',0,9,0,280,18,190,0,0,0,.9);
      const cols=[[-110,40,120],[-78,40,96],[-46,40,120],[30,-30,88],[62,-30,110],[94,-30,76]];
      for(const c of cols){
        cyl(g,'#e8dcc0',c[0],c[2]/2+16,c[1],10,12,c[2],0,0,0,14,.7);
        box(g,'#d8c8a4',c[0],c[2]+22,c[1],28,12,28);
      }
      box(g,'#d8c8a4',-78,148,40,108,16,34);                 /* entablature */
      box(g,'#e3d5b8',96,52,-62,92,76,64);                   /* Curia */
      const roof=cone(g,'#b5654d',96,104,-62,58,32,0,Math.PI/4,0,4,.7);
      roof.scale.z=.8;
      for(const sx of[-1,1])box(g,'#e3c88f',-118+sx*30,58,-64,26,100,30);
      box(g,'#e3c88f',-118,120,-64,92,26,34);                /* Arch of Septimius */
      box(g,'#4a4238',-118,48,-46,34,76,5);
      for(let i=0;i<6;i++)sph(g,'#bcaaa4',-90+i*38,16,86,14,11,14,.92);
      break;}
    case 'castel':{
      cyl(g,'#c9a86a',0,74,0,84,94,148,0,0,0,26,.8);         /* great drum */
      const rim2=add(g,new THREE.TorusGeometry(86,7,8,36),mat('#a9714b',.8),0,150,0,Math.PI/2,0,0);
      for(let i=0;i<12;i++){const a=i/12*Math.PI*2;
        box(g,'#6b543a',Math.cos(a)*88,92,Math.sin(a)*88,15,34,6,0,-a+Math.PI/2,0,.85);}
      box(g,'#d8c8a4',0,176,0,86,44,86);
      const roof=cone(g,'#b5654d',0,214,0,64,36,0,Math.PI/4,0,4,.7);
      sph(g,'#f5e6d0',0,242,0,11,16,10,.55);                 /* angel */
      for(const sx of[-1,1]){const wing=box(g,'#eceff1',sx*24,248,-6,40,26,4,0,0,sx*.55,.55);}
      cyl(g,'#8a6d3b',16,236,8,2,2,44,0,0,-.5,8,.5,.4);
      box(g,'#8d6e63',0,8,104,150,16,60,0,0,0,.88);          /* bridge deck */
      for(let i=0;i<4;i++)sph(g,'#f5efdd',-56+i*37,30,126,8,14,8,.6);
      break;}
    case 'vittoriano':{
      for(let i=0;i<3;i++)box(g,'#f0e9da',0,14+i*26,44-i*24,270-i*36,28,96-i*18);
      box(g,'#f5f0e6',0,108,-26,240,58,66);
      for(let i=0;i<12;i++)cyl(g,'#ffffff',-110+i*20,112,10,6,7,72,0,0,0,10,.55);
      box(g,'#f0e9da',0,152,-10,252,16,76);
      for(const sx of[-1,1]){                                /* quadrigas */
        box(g,'#e8dcc0',sx*104,178,-10,52,36,52);
        sph(g,'#c9a86a',sx*104,208,8,16,13,26,.45);
        sph(g,'#f2c14e',sx*104,222,-16,10,16,9,.4);
      }
      sph(g,'#8a9a8d',0,86,58,20,26,16,.55);                 /* equestrian statue */
      box(g,'#6b7a6a',0,64,58,54,16,30);
      const flame=sph(g,'#ffb74d',0,52,86,9,15,9);
      flame.material=mat('#ffb74d',.4,0,{emissive:new THREE.Color('#ff9800'),emissiveIntensity:1.6});
      sceneAnims.push(t=>{flame.material.emissiveIntensity=1.2+Math.abs(Math.sin(t*7.4))*.8;});
      break;}
    default:{ /* generic landmark for config-created cities */
      const accent=b.color||'#ffd23f';
      box(g,'#8d99ae',0,10,0,124,20,104);
      if(b.type==='genericWheel'){
        const wheel=new THREE.Group();wheel.position.set(0,168,0);g.add(wheel);
        const rim=add(wheel,new THREE.TorusGeometry(118,7,10,44),mat(accent,.45,.25),0,0,0);
        rim.castShadow=false;
        for(let i=0;i<8;i++){
          const a=i/8*Math.PI*2;
          beam(wheel,'#eceff1',0,0,0,Math.cos(a)*112,Math.sin(a)*112,0,3.4,.45,.3);
          const cab=sph(wheel,i%2?'#ffffff':accent,Math.cos(a)*118,Math.sin(a)*118,8,17,14,14,.4);
          cab.castShadow=false;
        }
        sph(wheel,'#37474f',0,0,8,18,18,14,.45);
        beam(g,'#78909c',-58,18,0,0,168,0,7,.5,.3);
        beam(g,'#78909c',58,18,0,0,168,0,7,.5,.3);
        sceneAnims.push(t=>{wheel.rotation.z=t*.16;});
      }else if(b.type==='genericCastle'){
        box(g,'#d8cfb8',0,82,0,118,144,92);
        for(const sx of[-1,1])for(const sz of[-1,1]){
          cyl(g,'#cbbfa5',sx*52,112,sz*40,24,28,204,0,0,0,14,.65);
          cone(g,accent,sx*52,242,sz*40,34,62,0,0,0,14,.55);
        }
        box(g,'#5d4037',0,48,48,38,76,6);
        for(const dx of[-34,0,34])box(g,'#fff59d',dx,112,48,17,24,5);
        cone(g,accent,0,196,0,58,82,0,Math.PI/4,0,4,.55);
        beacon(g,0,246,0,'#ffd54f');
      }else if(b.type==='genericPyramid'){
        const pyr=cone(g,'#e8dcc0',0,132,0,128,244,0,Math.PI/4,0,4,.72);
        pyr.scale.z=.82;
        box(g,accent,0,18,58,52,36,18);
        beacon(g,0,266,0,'#ffd54f');
      }else if(b.type==='genericStadium'){
        const bowl=cyl(g,'#eceff1',0,62,0,104,82,104,0,0,0,28,.55);
        bowl.scale.z=.76;
        const roof=add(g,new THREE.TorusGeometry(98,10,10,40),mat(accent,.5),0,118,0,Math.PI/2,0,0);
        roof.scale.y=.76;
        const field=cyl(g,'#57a773',0,112,0,78,78,8,0,0,0,28,.8);
        field.scale.z=.72;
        for(const sx of[-1,1]){
          cyl(g,'#78909c',sx*92,150,-42,5,7,150,0,0,0,10,.5,.3);
          box(g,'#fff59d',sx*92,232,-42,42,24,8);
        }
      }else if(b.type==='genericMonument'){
        cyl(g,'#ece5d8',0,18,0,58,72,36,0,0,0,20,.65);
        cyl(g,accent,0,154,0,17,34,238,0,0,0,18,.5);
        const orb=sph(g,'#fff59d',0,292,0,30,30,30,.35);
        orb.material=mat('#fff59d',.35,0,{emissive:new THREE.Color('#ffd54f'),
          emissiveIntensity:1.4});
        sceneAnims.push(t=>{orb.material.emissiveIntensity=1+Math.abs(Math.sin(t*2.2))*.9;});
      }else{ /* genericTower and any future landmark type */
        const tower=add(g,BOX,facadeMaterial(accent),0,150,0,0,0,0,92,280,78);
        tower.castShadow=true;
        box(g,shadeHex(accent,1.2),0,296,0,104,14,90);
        cyl(g,'#eceff1',0,330,0,3,7,62,0,0,0,10,.4,.4);
        beacon(g,0,366,0,'#ff5252');
        sph(g,'#ffffff',-24,238,42,10,10,5,.4);
        sph(g,'#ffffff',24,238,42,10,10,5,.4);
      }
      break;}
  }
}
/* Landmark heights: baseH is the reference height each landmark model is
   built around in buildLandmarkTop. Only Empire State and Chrysler sit on a
   plain facade tower (their models are just the crown) — every other
   landmark model is a full body from the ground up, so putting a base tower
   under it swallows the model and leaves it looking stuck in the ground.
   Skytree's model is built around its full height, so baseH must not be 0. */
/* Skyscraper landmarks raised so every one towers over the
   tallest normal building (capped at 248): Empire 358, Chrysler 339,
   WTC 369, Tokyo Tower 326, Skytree 369, IFC 315, BOC 325, ICC 335. */
const LM_TOP={liberty:112,empire:190,chrysler:205,wtc:205,icc:255,ifc:235,boc:215,tower:250,skytree:285};
/* new-city models are full bodies from the ground: baseH stays 0 for them */
const LM_LABEL_Y={liberty:212,empire:390,chrysler:371,wtc:401,icc:367,ifc:347,boc:357,tower:358,
  skytree:401,torii:176,castle:224,fuji:224,peak:248,buddha:242,bridge:206,ferry:198,times:198,shibuya:198,
  eiffel:352,arc:208,notredame:244,louvre:196,sacre:306,pantheon:286,
  bigben:342,towerbridge:262,londoneye:312,stpauls:308,buckingham:222,shard:352,towerlondon:246,
  goldengate:258,transamerica:352,coit:252,painted:184,lombard:176,ferrybldg:282,salesforce:346,alcatraz:206,
  operahouse:242,harbourbridge:262,sydneytower:408,crownbarangaroo:384,lunapark:232,bondipavilion:202,
  diamondhead:322,alohatower:242,iolani:222,arizona:187,dukestatue:202,hanauma:227,
  burjkhalifa:472,burjalarab:359,atlantispalm:282,dubaiframe:322,cayantower:382,museumfuture:252,
  obelisco:359,casarosada:222,caminito:202,puentedelamujer:262,floralis:242,kavanagh:375,
  tablemountain:339,lionshead:299,waterfrontwheel:282,capestadium:242,robbenisland:202,castlegoodhope:222,
  angelindependencia:322,zocalo:252,bellasartes:262,chapultepeccastle:282,torrelatino:385,xochimilco:202,
  marinabaysands:389,supertrees:282,merlion:222,singaporeflyer:342,jewelchangi:262,esplanade:232,
  pyramids:276,sphinx:212,cairotower:378,citadel:272,azhar:292,cairomuseum:222,
  christ:342,sugarloaf:322,maracana:238,copa:202,riocathedral:282,niteroi:228,
  indiagate:272,redfort:248,lotus:242,qutub:358,humayun:262,rashtrapati:278,
  nseoultower:382,gyeongbok:232,lotte:412,building63:368,ddp:222,bukhansan:302,
  forbidden:242,tiananmen:232,templeheaven:272,cctv:384,birdsnest:252,beihai:278,
  kremlin:282,stbasil:312,ostankino:414,moscowcity:398,bolshoi:242,christsaviour:312,
  colosseum:262,stpeters:352,pantheonrome:262,forum:218,castel:278,vittoriano:268};
const RUBBLE_GEO=new THREE.DodecahedronGeometry(1,0);
const ROOF_GEO=new THREE.ConeGeometry(1,1,4);
function buildBuildingMesh(b){
  const g=new THREE.Group();
  g.position.set(b.x-WORLD.w/2,2.4,b.y-WORLD.h/2); /* sit on the raised land mesh, not sunk into it */
  if(b.rot)g.rotation.y=b.rot;
  if(b.scale&&b.scale!==1)g.scale.setScalar(b.scale);
  if(b.landmark){
    b.baseH=LM_TOP[b.type]||0;
    if(b.type==='empire'||b.type==='chrysler'){
      const m=add(g,BOX,facadeMaterial(b.color),
        0,b.baseH/2,0,0,0,0,b.w,b.baseH,b.d);
      b.mat=m.material;
      box(g,shadeHex(b.color,1.25),0,b.baseH+4,0,b.w+10,9,b.d+10);
    }
    buildLandmarkTop(g,b);
  }else{
    const side=facadeMaterial(b.color);
    const m=add(g,BOX,side,0,b.h/2,0,0,0,0,b.w,b.h,b.d);
    b.mat=side;
    /* per-city roofs: Paris grey mansard, London slate, SF colourful */
    const roofCol=sceneCityKey==='paris'?'#6b7280':sceneCityKey==='london'?'#5d6d7e'
      :sceneCityKey==='rome'?'#b5654d':sceneCityKey==='beijing'?'#6b5a4a'
      :sceneCityKey==='cairo'||sceneCityKey==='delhi'?'#c9a86a'
      :sceneCityKey==='moscow'?'#7a8a7a'
      :sceneCityKey==='sf'?shadeHex(b.color,.72):shadeHex(b.color,1.22);
    if(sceneCityKey==='paris'||sceneCityKey==='sf'||sceneCityKey==='rome'
      ||sceneCityKey==='beijing'||sceneCityKey==='moscow'){
      add(g,ROOF_GEO,mat(roofCol,.8),0,b.h+11,0,0,Math.PI/4,0,b.w*.72,23,b.d*.72);
    }else box(g,roofCol,0,b.h+3.5,0,b.w+7,7,b.d+7);
    if(b.h>150)box(g,'#b0bec5',rnd(-16,16),b.h+15,rnd(-12,12),26,17,22);
    if(sceneCityKey==='paris'&&b.seed%3<1){ /* café awning */
      const awn=['#c62828','#2e7d32','#1565c0','#ef6c00'][Math.floor(b.seed)%4];
      box(g,awn,0,26,b.d/2+9,b.w*.72,4,20,-.42,0,0,.8);
      box(g,'#fff8e1',0,13,b.d/2+3,b.w*.6,20,4);
    }
  }
  // rubble (shown on collapse)
  const rubble=new THREE.Group();rubble.visible=false;
  const cols=['#9e9e9e','#757575',shadeHex(b.color,.72),'#bcaaa4'];
  for(let i=0;i<6;i++){ /* Fewer rubble rocks, ~600-1000 buildings */
    const a=b.seed+i*2.4;
    const rs=rnd(11,22);
    const rock=add(rubble,RUBBLE_GEO,mat(cols[i%4],.9),
      Math.cos(a)*b.w*.36,rnd(4,13),Math.sin(a)*b.d*.38,rnd(0,3),rnd(0,3),0,rs,rs*.62,rs);
    rock.castShadow=true;
  }
  g.add(rubble);b.rubble=rubble;b.group=g;
  if(b.landmark){
    /* Pulsing golden ring at the base — landmarks read as
       special targets from far away (hidden with the model on collapse) */
    const ring=new THREE.Mesh(new THREE.TorusGeometry(98,4.5,8,44),
      new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.75,depthWrite:false}));
    ring.rotation.x=Math.PI/2;ring.position.y=7;ring.renderOrder=4;g.add(ring);
    const glowDisc=new THREE.Mesh(new THREE.CircleGeometry(98,36),
      new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.10,depthWrite:false}));
    /* v1.16.4: renderOrder above the wave sheet (2) so a coastal
       landmark glow never flickers under the sea tint */
    glowDisc.rotation.x=-Math.PI/2;glowDisc.position.y=5;glowDisc.renderOrder=3;g.add(glowDisc);
    sceneAnims.push(t=>{
      const u=.62+Math.sin(t*2.8+(b.seed||0))*.22;
      ring.material.opacity=u;glowDisc.material.opacity=.07+Math.sin(t*2.8+(b.seed||0))*.035;
      const rs=1+Math.sin(t*2.8+(b.seed||0))*.035;ring.scale.set(rs,rs,1);
    });
    const sp=labelSprite(b.name);
    const ly=LM_LABEL_Y[b.type]||b.h+86;
    sp.position.set(0,ly,0);sp.visible=false;g.add(sp);b.label=sp;
    /* floating HP bar (battle modes) under the name label: one
       billboarded group, fill coplanar with the black backing */
    const barG=makeHpBar(196,19,189,12,.82);
    barG.position.y=ly-46;barG.visible=false;
    const starC=document.createElement('canvas');starC.width=starC.height=96;
    const sg2=starC.getContext('2d');sg2.font='72px sans-serif';sg2.textAlign='center';sg2.fillText('⭐',48,74);
    const starTex=new THREE.CanvasTexture(starC);starTex.colorSpace=THREE.SRGBColorSpace;
    const star=new THREE.Mesh(new THREE.PlaneGeometry(34,34),
      new THREE.MeshBasicMaterial({map:starTex,transparent:true,depthWrite:false}));
    star.position.set(-120,0,.7);star.renderOrder=21;barG.add(star);
    g.add(barG);b.hpBar=barG;b.hpBarFg=barG.userData.fg;
    /* respawn countdown shown over the rubble in battle modes */
    const tc=document.createElement('canvas');tc.width=320;tc.height=96;
    const tsp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(tc),transparent:true,depthWrite:false}));
    tsp.scale.set(215,64,1);tsp.position.y=118;tsp.visible=false;g.add(tsp);
    b.timerSp=tsp;b.timerCanvas=tc;b.timerShown=-1;
  }
  return g;
}
