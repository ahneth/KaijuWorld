/* Kaiju World v1.15.8 — world.js: 3D globe (pinch zoom, idle turn 1 rev/min) + city scene */
"use strict";
function buildBoat(x,y,s,hull,sail){
  const g=new THREE.Group();
  g.position.set(x-WORLD.w/2,0,y-WORLD.h/2);g.scale.setScalar(s);
  const hullM=cyl(g,hull,0,8,0,17,26,88,Math.PI/2,0,0,4,.6);hullM.scale.x=1.7;
  box(g,'#ffffff',0,24,0,44,22,52);
  box(g,'#37474f',0,28,27,36,11,3);
  if(sail){
    cyl(g,'#6d4c41',0,62,0,2.6,3.2,92,0,0,0,8);
    const shape=new THREE.Shape();
    shape.moveTo(0,0);shape.lineTo(46,10);shape.lineTo(4,52);shape.closePath();
    const sailM=add(g,new THREE.ExtrudeGeometry(shape,{depth:2.4,bevelEnabled:false}),
      mat('#c62828',.7,0,{side:THREE.DoubleSide}),2,34,0);
    sailM.rotation.y=Math.PI/2;
  }
  const baseY=.9,ph=rnd(0,9); /* v1.16.4: wave sheet lowered to y=0.1, boats ride it */
  sceneAnims.push(t=>{g.position.y=baseY+Math.sin(t*1.5+ph)*2.6;g.rotation.z=Math.sin(t*1.1+ph)*.035;});
  return g;
}
function buildScene(cityKey,kaijuKey,seed,opts){
  opts=opts||{};
  if(worldGroup){
    scene.remove(worldGroup);
    worldGroup.traverse(o=>{
      if(o.geometry&&o.geometry!==SPH&&o.geometry!==BOX
        &&typeof o.geometry.dispose==='function')o.geometry.dispose();
      /* v1.18.2: material may be an array (land plate) — its
         .map is Array.prototype.map, not a texture */
      disposeMapSafe(o.material,SOFT);
    });
  }
  facadeCache={};facadeMatCache={};sceneAnims=[];sceneCityKey=cityKey;
  const city=cityDef(cityKey);
  scene.background=new THREE.Color(city.sky);
  scene.fog=new THREE.Fog(city.fog,2100,5600); /* v1.1.1: 2x city, fog hides pop-in */
  sun.color.set(city.sun);rim.color.set(city.sun);
  worldGroup=new THREE.Group();scene.add(worldGroup);
  worldGroup.matrixAutoUpdate=false; /* static root: no per-frame matrix cascade */
  if(seed!=null)seededRng=mulberry32(seed);
  const data=buildWorldData(cityKey);
  data.buildings.forEach((b,i)=>b.id=i); /* stable building ids for multiplayer sync */
  /* Ocean + diorama base + landscape plates.
     v1.16.4 sea/land flicker fix: the plates used to sit almost on
     top of each other (base top y=0.5, painted map y=0.6, wave
     sheet y=1.2, land y=2.4), so at city camera distances the
     depth buffer could not tell them apart and the sea/land
     flashed through each other while moving. The stack is now
     spread over real height gaps, each plate also gets a
     polygonOffset nudge and a fixed renderOrder, and the land is
     extruded down through the waterline so the shoreline is a
     solid wall the wave sheet meets, not a floating paper edge:
       land top        y =  2.4 (+0.3 per overlapping island shape)
       wave sheet      y =  0.1   (transparent, depthWrite off)
       painted map     y = -3.4   (sea floor / under-land painting)
       upper base top  y = -8.6
       lower base top  y = -15.4
       ocean disc      y = -58
     Land top stays 2.4: buildings, trees and kaiju feet already
     sit on that height, so nothing gameplay-visible moves. */
  const ocean=add(worldGroup,new THREE.CircleGeometry(9800,40),
    mat(shadeHex(city.water,.82),.32,.05),0,-58,0,-Math.PI/2,0,0);
  ocean.castShadow=false;ocean.receiveShadow=false;
  const baseLo=box(worldGroup,'#7a6248',0,-47.4,0,WORLD.w+110,64,WORLD.h+110,0,0,0,.95);
  baseLo.castShadow=false;
  const baseHi=box(worldGroup,shadeHex(city.ground,.92),0,-13.1,0,WORLD.w+46,9,WORLD.h+46,0,0,0,.9);
  baseHi.castShadow=false;
  const gtex=groundTexture(cityKey);
  const ground=add(worldGroup,new THREE.PlaneGeometry(WORLD.w,WORLD.h),
    new THREE.MeshStandardMaterial({map:gtex,roughness:.92,
      polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2}),
    0,-3.4,0,-Math.PI/2,0,0);
  ground.castShadow=false;ground.renderOrder=0;
  /* raised land shapes in the true coastline outline, same map
     texture, extruded down to y=-4.6 (below the painted map) so
     the coast is a solid shore wall crossing the wave sheet.
     ExtrudeGeometry groups: 0 = top/bottom caps, 1 = side walls.
     Shapes are staggered +0.3 each: a few cities (Sydney, Dubai)
     overlap island shapes on the mainland, and coplanar tops
     there would z-fight even with the wider stack. */
  const landMat=new THREE.MeshStandardMaterial({map:gtex,roughness:.92,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const shoreMat=new THREE.MeshStandardMaterial({
    color:new THREE.Color(city.ground).lerp(new THREE.Color('#e8d3a2'),.55),
    roughness:.95,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  city.land.forEach((poly,polyIdx)=>{
    const shape=new THREE.Shape();
    poly.forEach((q,i)=>{
      const sx=q[0]-WORLD.w/2,sy=WORLD.h/2-q[1];
      if(i)shape.lineTo(sx,sy);else shape.moveTo(sx,sy);
    });
    shape.closePath();
    const geo=new THREE.ExtrudeGeometry(shape,
      {depth:7+polyIdx*.3,bevelEnabled:false});
    const pos=geo.attributes.position,uv=geo.attributes.uv;
    for(let i=0;i<pos.count;i++)
      uv.setXY(i,(pos.getX(i)+WORLD.w/2)/WORLD.w,(pos.getY(i)+WORLD.h/2)/WORLD.h);
    const landMesh=new THREE.Mesh(geo,[landMat,shoreMat]);
    landMesh.rotation.x=-Math.PI/2;landMesh.position.y=-4.6;
    landMesh.castShadow=false;landMesh.receiveShadow=true;
    landMesh.renderOrder=1;
    worldGroup.add(landMesh);
  });
  // animated water
  const waveC=document.createElement('canvas');waveC.width=waveC.height=128;
  const wg=waveC.getContext('2d');wg.clearRect(0,0,128,128);
  wg.strokeStyle='rgba(255,255,255,.75)';wg.lineWidth=4;wg.lineCap='round';
  for(let i=0;i<5;i++){wg.beginPath();wg.arc(14+i*26,26+(i%2)*52,13,Math.PI*1.08,Math.PI*1.72);wg.stroke();
    wg.beginPath();wg.arc(26+i*26,78-(i%2)*40,11,Math.PI*1.08,Math.PI*1.72);wg.stroke();}
  const waveTex=new THREE.CanvasTexture(waveC);
  waveTex.wrapS=waveTex.wrapT=THREE.RepeatWrapping;
  waveTex.repeat.set(48,33);
  waveTex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  /* wave sheet floats on the sea at y=0.1: 3.5 above the painted
     map, 2.3 below the land top, meeting the extruded shore wall
     at the waterline. Transparent + depthWrite off + renderOrder
     after the opaque plates, so it can never flash over land:
     the land's depth already sits in the buffer when it draws. */
  const wp=add(worldGroup,new THREE.PlaneGeometry(WORLD.w,WORLD.h),
    new THREE.MeshBasicMaterial({color:new THREE.Color(city.water),transparent:true,opacity:.42,
      map:waveTex,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),
    0,.1,0,-Math.PI/2,0,0);
  wp.castShadow=false;wp.receiveShadow=false;wp.renderOrder=2;
  sceneAnims.push((t,dt)=>{waveTex.offset.x+=dt*.012;waveTex.offset.y+=dt*.005;});
  /* real bridges where the real crossings are */
  for(const br of city.bridges){
    const ax=br.a[0],ay=br.a[1],bx=br.b[0],by=br.b[1];
    const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy),ang=Math.atan2(dx,dy);
    const px=dy/len,pz=-dx/len,mx=(ax+bx)/2,my=(ay+by)/2;
    const railCol=cityKey==='paris'?'#d8c8a4':cityKey==='london'?'#4a90c9':cityKey==='sf'?'#90a4ae':'#e53935';
    box(worldGroup,'#90a4ae',mx-WORLD.w/2,11,my-WORLD.h/2,44,10,len+70,0,ang,0,.6,.2);
    box(worldGroup,railCol,mx+px*21-WORLD.w/2,21,my+pz*21-WORLD.h/2,4,13,len+70,0,ang,0);
    box(worldGroup,railCol,mx-px*21-WORLD.w/2,21,my-pz*21-WORLD.h/2,4,13,len+70,0,ang,0);
    if(br.towers){
      for(const u of[.3,.7]){
        const tx=ax+dx*u,ty=ay+dy*u;
        box(worldGroup,'#b0bec5',tx+px*24-WORLD.w/2,78,ty+pz*24-WORLD.h/2,13,156,13,0,ang,0,.5,.3);
        box(worldGroup,'#b0bec5',tx-px*24-WORLD.w/2,78,ty-pz*24-WORLD.h/2,13,156,13,0,ang,0,.5,.3);
        box(worldGroup,'#b0bec5',tx-WORLD.w/2,140,ty-WORLD.h/2,58,11,11,0,ang,0,.5,.3);
      }
      for(const side of[-1,1]){
        const curve=new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(ax+px*22*side-WORLD.w/2,20,ay+pz*22*side-WORLD.h/2),
          new THREE.Vector3(mx+px*22*side-WORLD.w/2,205,my+pz*22*side-WORLD.h/2),
          new THREE.Vector3(bx+px*22*side-WORLD.w/2,20,by+pz*22*side-WORLD.h/2));
        add(worldGroup,new THREE.TubeGeometry(curve,24,2.6,6),mat('#eceff1',.4,.5),0,0,0);
      }
    }
  }
  // buildings (Kaiju World: recovery% = deterministic standing subset, rest rubble)
  if(opts.deadIds){const ds=new Set(opts.deadIds);for(const b of data.buildings)if(ds.has(b.id)){b.alive=false;b.hp=0;}}
  else if(opts.standingFrac!=null&&opts.standingFrac<1){
    const order=data.buildings.map((b,i)=>i);
    const r2=mulberry32((seed||7)^0x9e3779b9);
    for(let i=order.length-1;i>0;i--){const j=Math.floor(r2()*(i+1));const t=order[i];order[i]=order[j];order[j]=t;}
    const keep=Math.round(order.length*opts.standingFrac);
    const dead=new Set(order.slice(keep));
    for(const b of data.buildings)if(dead.has(b.id)){b.alive=false;b.hp=0;}
  }
  for(const b of data.buildings){worldGroup.add(buildBuildingMesh(b));if(!b.alive)collapseBuildingVisual(b,true);}
  /* Perf: the 2x city has ~4x buildings. Freeze static building
     matrices (shake re-updates its own group) and let renderCity hide
     far-away building groups so the renderer only walks nearby ones.
     Landmarks keep live matrices (animated parts). */
  for(const b of data.buildings){
    if(b.landmark||!b.group)continue;
    b.group.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix();});
  }
  /* glowing EXIT band around the city edge: kaiju can only leave here */
  const bandMat=new THREE.MeshBasicMaterial({color:0x69f0ae,transparent:true,opacity:.16,depthWrite:false});
  const edgeMat=new THREE.MeshBasicMaterial({color:0x69f0ae,transparent:true,opacity:.55,depthWrite:false});
  const BW=EDGE_BAND,HW=WORLD.w/2,HH=WORLD.h/2;
  const band=(x,z,w,d)=>{
    const m=add(worldGroup,new THREE.PlaneGeometry(w,d),bandMat,x,4.5,z,-Math.PI/2,0,0);
    m.castShadow=false;m.receiveShadow=false;m.renderOrder=4; /* above wave sheet (2) and wake rings (3) */
  };
  band(0,-HH+BW/2,WORLD.w,BW);band(0,HH-BW/2,WORLD.w,BW);
  band(-HW+BW/2,0,BW,WORLD.h-2*BW);band(HW-BW/2,0,BW,WORLD.h-2*BW);
  const edgeRim=(x,z,w,d)=>{
    const m=box(worldGroup,'#69f0ae',x,16,z,w,32,d);
    m.material=edgeMat;m.castShadow=false;m.receiveShadow=false;m.renderOrder=4;
  };
  edgeRim(0,-HH+8,WORLD.w,16);edgeRim(0,HH-8,WORLD.w,16);
  edgeRim(-HW+8,0,16,WORLD.h);edgeRim(HW-8,0,16,WORLD.h);
  sceneAnims.push(t=>{bandMat.opacity=.13+Math.sin(t*2.6)*.06;});
  for(const sx of[-.5,0,.5])for(const sz of[-1,1]){
    const sp=exitSprite();
    sp.position.set(sx*WORLD.w*.92,190,sz*(HH-BW/2));
    worldGroup.add(sp);
  }
  for(const sz of[-.5,0,.5])for(const sx of[-1,1]){
    const sp=exitSprite();
    sp.position.set(sx*(HW-BW/2),190,sz*WORLD.h*.92);
    worldGroup.add(sp);
  }
  // trees (instanced)
  const trunkIM=new THREE.InstancedMesh(new THREE.CylinderGeometry(3.4,4.6,22,7),mat('#795548',.9),data.trees.length);
  const folIM=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(19,1),
    new THREE.MeshStandardMaterial({roughness:.85,flatShading:true}),data.trees.length);
  const dummy=new THREE.Object3D(),col=new THREE.Color();
  data.trees.forEach((tr,i)=>{
    dummy.position.set(tr.x-WORLD.w/2,11*tr.s,tr.y-WORLD.h/2);
    dummy.scale.setScalar(tr.s);dummy.rotation.y=tr.x;dummy.updateMatrix();
    trunkIM.setMatrixAt(i,dummy.matrix);
    dummy.position.y=36*tr.s;dummy.updateMatrix();
    folIM.setMatrixAt(i,dummy.matrix);
    folIM.setColorAt(i,col.set(tr.pink?'#f4a7c3':(i%3?'#43a047':'#66bb6a')));
  });
  trunkIM.castShadow=true;folIM.castShadow=true;
  worldGroup.add(trunkIM);worldGroup.add(folIM);
  // cars drive along the real named roads
  const carCols=['#ef476f','#06d6a0','#118ab2','#f78c6b','#ffd23f','#9b5de5'];
  const routes=city.roads.map(r=>{
    const segs=[];let total=0;
    for(let i=0;i<r.pts.length-1;i++){
      const a=r.pts[i],b=r.pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      segs.push({a,b,l,start:total});total+=l;
    }
    return{segs,total};
  }).filter(r=>r.total>420);
  for(let i=0;i<30&&routes.length;i++){
    const route=routes[i%routes.length];
    const car=new THREE.Group();
    const cCol=cityKey==='nyc'&&i%3?'#ffd23f':carCols[i%carCols.length];
    if(cityKey==='london'&&i%3===0){ /* red double-decker bus */
      box(car,'#c62828',0,21,0,28,34,52,0,0,0,.45,.1);
      box(car,'#e1f5fe',0,30,0,29,9,46,0,0,0,.25);
      box(car,'#e1f5fe',0,15,0,29,8,46,0,0,0,.25);
      box(car,'#ffffff',0,40,0,29,5,48,0,0,0,.5);
    }else if(cityKey==='sf'&&i%4===0){ /* cable car */
      box(car,'#7a3b2e',0,15,0,26,22,48,0,0,0,.6);
      box(car,'#f5e6c8',0,20,0,27,10,44,0,0,0,.55);
      box(car,'#5d4037',0,29,0,30,5,52,0,0,0,.7);
      box(car,'#ffd54f',0,35,0,8,7,8,.4,.4);
    }else{
      box(car,cCol,0,11,0,26,15,46,0,0,0,.42,.15);
      box(car,'#caf0f8',0,22,-2,22,11,24,0,0,0,.25);
    }
    box(car,'#263238',0,5,-15,29,10,11,0,0,0,.85);
    box(car,'#263238',0,5,15,29,10,11,0,0,0,.85);
    worldGroup.add(car);
    let dist=(i*397)%route.total,dir=i%2?1:-1;
    const speed=rnd(88,132);
    sceneAnims.push((t,dt)=>{
      dist+=dir*speed*dt;
      if(dist>route.total){dist=route.total;dir=-1;}
      if(dist<0){dist=0;dir=1;}
      let seg=route.segs[route.segs.length-1];
      for(const sg of route.segs)if(dist<=sg.start+sg.l){seg=sg;break;}
      const u=seg.l?clamp((dist-seg.start)/seg.l,0,1):0;
      const hx=(seg.b[0]-seg.a[0])/(seg.l||1)*dir,hy=(seg.b[1]-seg.a[1])/(seg.l||1)*dir;
      const cx=lerp(seg.a[0],seg.b[0],u)+hy*10;
      const cy=lerp(seg.a[1],seg.b[1],u)-hx*10;
      car.position.set(cx-WORLD.w/2,6,cy-WORLD.h/2);
      car.rotation.y=Math.atan2(hx,hy);
    });
  }
  // boats
  if(cityKey==='nyc'){worldGroup.add(buildBoat(2175,2280,1.15,'#1565c0'));worldGroup.add(buildBoat(2190,960,.9,'#ef6c00'));worldGroup.add(buildBoat(4440,3240,.85,'#00897b'));}
  if(cityKey==='tokyo'){worldGroup.add(buildBoat(4545,3030,.8,'#00897b'));worldGroup.add(buildBoat(2700,4950,1.05,'#5e35b1'));worldGroup.add(buildBoat(5850,4980,.95,'#ef6c00'));}
  if(cityKey==='hk'){worldGroup.add(buildBoat(2280,2640,1.1,'#2e7d32',true));worldGroup.add(buildBoat(5340,2685,1,'#00838f'));worldGroup.add(buildBoat(4200,2475,.85,'#ad1457'));}
  if(cityKey==='paris'){worldGroup.add(buildBoat(1860,3045,.85,'#5e35b1'));worldGroup.add(buildBoat(5280,2865,.8,'#00897b'));worldGroup.add(buildBoat(6960,2670,.85,'#ef6c00'));}
  if(cityKey==='london'){worldGroup.add(buildBoat(1860,2820,.9,'#1565c0'));worldGroup.add(buildBoat(4500,3165,.85,'#c62828'));worldGroup.add(buildBoat(7200,3630,.9,'#00838f'));}
  if(cityKey==='sf'){worldGroup.add(buildBoat(6240,1920,1,'#1565c0'));worldGroup.add(buildBoat(5160,1410,.85,'#ef6c00'));worldGroup.add(buildBoat(6450,3450,.95,'#2e7d32',true));}
  if(cityKey==='sydney'){worldGroup.add(buildBoat(1750,1180,1,'#2e7d32',true));worldGroup.add(buildBoat(3450,1120,.9,'#ef6c00'));worldGroup.add(buildBoat(4300,1350,.85,'#1565c0'));}
  if(cityKey==='honolulu'){worldGroup.add(buildBoat(2050,2380,1,'#ef6c00',true));worldGroup.add(buildBoat(3300,2420,.9,'#1565c0'));worldGroup.add(buildBoat(4450,2250,.85,'#00897b'));}
  if(cityKey==='dubai'){worldGroup.add(buildBoat(1050,900,1,'#8d6e63',true));worldGroup.add(buildBoat(3550,1120,.85,'#1565c0'));worldGroup.add(buildBoat(700,1500,.9,'#ef6c00'));}
  if(cityKey==='buenosaires'){worldGroup.add(buildBoat(4350,1500,1,'#1565c0'));worldGroup.add(buildBoat(4500,2300,.9,'#ef6c00',true));}
  if(cityKey==='capetown'){worldGroup.add(buildBoat(2100,760,1,'#ef6c00',true));worldGroup.add(buildBoat(3000,820,.85,'#1565c0'));}
  if(cityKey==='singapore'){worldGroup.add(buildBoat(2500,2550,1,'#c62828',true));worldGroup.add(buildBoat(3400,2620,.9,'#1565c0'));worldGroup.add(buildBoat(1700,2620,.85,'#00897b')); }
  if(cityKey==='cairo'){worldGroup.add(buildBoat(2030,1500,.9,'#8d6e63',true));worldGroup.add(buildBoat(2070,2600,.85,'#00838f',true));}
  if(cityKey==='rio'){worldGroup.add(buildBoat(4050,1400,1,'#1565c0'));worldGroup.add(buildBoat(2600,3180,.95,'#ef6c00',true));}
  if(cityKey==='delhi'){worldGroup.add(buildBoat(4060,1700,.8,'#00897b',true));}
  if(cityKey==='seoul'){worldGroup.add(buildBoat(2600,2210,.95,'#5e35b1'));worldGroup.add(buildBoat(3850,2190,.85,'#ef6c00'));}
  if(cityKey==='beijing'){worldGroup.add(buildBoat(880,780,.7,'#c62828',true));}
  if(cityKey==='moscow'){worldGroup.add(buildBoat(2450,1990,.9,'#1565c0'));worldGroup.add(buildBoat(3650,1970,.8,'#c62828'));}
  if(cityKey==='rome'){worldGroup.add(buildBoat(1680,1850,.75,'#00897b'));}
  /* in-city hills the landmarks sit on */
  const hillSpots=cityKey==='paris'?[[5280,885,620,'#7fae7a']]
    :cityKey==='sf'?[[4560,1680,560,'#8fae7a'],[3540,1680,520,'#97b584'],[2460,3090,620,'#8fae7a']]
    :cityKey==='london'?[[6735,4425,680,'#6fae6a']]
    :cityKey==='seoul'?[[2620,1520,780,'#6fae6a']]
    :cityKey==='rio'?[[1840,1760,720,'#5da864']]
    :cityKey==='cairo'?[[3640,2240,580,'#c9b183']]
    :cityKey==='moscow'?[[1460,2540,640,'#7fae7a']]:[];
  for(const hs of hillSpots){
    const hill=cone(worldGroup,hs[3],hs[0]-WORLD.w/2,13,hs[1]-WORLD.h/2,hs[2],30,0,0,0,26,.92);
    hill.castShadow=false;
  }
  if(cityKey==='sf'){ /* Karl the Fog drifts through the Golden Gate */
    for(let i=0;i<9;i++){
      const fog=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color:0xffffff,
        transparent:true,opacity:.16,depthWrite:false}));
      fog.scale.set(rnd(420,720),rnd(110,180),1);
      fog.position.set(rnd(-3750,1500),rnd(90,240),rnd(-2280,-960));
      worldGroup.add(fog);
      const fsp=rnd(14,30);
      sceneAnims.push((t,dt)=>{fog.position.x+=fsp*dt;
        if(fog.position.x>2700)fog.position.x=-4200;});
    }
  }
  // backdrop mountains + clouds + sun ball
  const hillCol={hk:'#4e8a68',tokyo:'#8fa3d9',paris:'#8aa87e',london:'#7d9b76',sf:'#7e97a8',
    sydney:'#6fae7a',honolulu:'#4f9e57',dubai:'#d8b878',buenosaires:'#7fae7a',capetown:'#7fae8a',mexicocity:'#8aa87e',singapore:'#4f9e57',cairo:'#c9a86a',rio:'#4f9e57',delhi:'#a8a583',seoul:'#6a9a7a',
    beijing:'#8aa87e',moscow:'#7d9b76',rome:'#a89a7e'}[cityKey]||'#7e97b8';
  for(let i=0;i<14;i++){
    const a=i/14*Math.PI*2,d=rnd(5800,7400);
    const h=cone(worldGroup,hillCol,Math.cos(a)*d,rnd(220,420),Math.sin(a)*d*.78,rnd(950,1600),rnd(620,1150),0,rnd(0,3),0,7,.95);
    h.castShadow=false;h.receiveShadow=false;
  }
  if(cityKey==='tokyo'){
    const fuji=cone(worldGroup,'#7e8fc9',-6450,660,-3750,1520,1360,0,0,0,26,.9);
    fuji.castShadow=false;
    const cap=cone(worldGroup,'#ffffff',-6450,1170,-3750,470,430,0,0,0,26,.8);cap.castShadow=false;
  }
  const sunBall=sph(worldGroup,'#fff3c4',6150,1900,-5700,230);
  sunBall.material=new THREE.MeshBasicMaterial({color:0xfff3c4,fog:false});
  sunBall.castShadow=false;
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color:0xffe9a8,transparent:true,opacity:.85,depthWrite:false,fog:false}));
  glow.scale.set(1450,1450,1);glow.position.copy(sunBall.position);worldGroup.add(glow);
  for(let i=0;i<18;i++){
    const cloud=new THREE.Group();
    const cm=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.88});
    for(let j=0;j<4;j++){
      const puff=add(cloud,SPH,cm,j*44-66,rnd(-8,10),rnd(-16,16),0,0,0,rnd(38,62),rnd(20,30),rnd(30,44));
      puff.castShadow=false;puff.receiveShadow=false;
    }
    cloud.position.set(rnd(-6900,6900),rnd(620,980),rnd(-4500,4500));
    worldGroup.add(cloud);
    const sp=rnd(9,20);
    sceneAnims.push((t,dt)=>{cloud.position.x+=sp*dt;if(cloud.position.x>7800)cloud.position.x=-7800;});
  }
  // kaiju
  /* v1.18.1: preview model build never blocks city entry
     (buildKaiju falls back 3D -> classic -> empty) */
  kaijuModel=buildKaiju(kaijuKey,opts.colour);
  try{kaijuModel.group.scale.setScalar(
    speciesDef(kaijuKey).scale*KAIJU_BASE_SCALE*(opts.sizeScale||1));}catch(_){}
  if(opts.hidePreviewKaiju)kaijuModel.group.visible=false;
  worldGroup.add(kaijuModel.group);
  previewPos={x:city.spawn.x,y:city.spawn.y};
  kaijuModel.group.position.set(previewPos.x-WORLD.w/2,0,previewPos.y-WORLD.h/2);
  seededRng=null;
  return data;
}

/* ================================================================
   3D GLOBE world map. The globe lives in one extra scene (globeScene)
   rendered with the main renderer, scissored into the map pane for
   the world screen. Continents are
   a procedural equirectangular canvas texture (no external tiles),
   city pins are HTML projected from true lat/lon each frame.
   ================================================================ */
const GLOBE_R=100;
/* v1.15.8 placement check: all 20 city lat/lon in profile.js
   DEFAULT_WORLD_CONFIG were verified against the real city
   centres — every one matches to within 0.01° (Tokyo lon within
   0.04°) — and latLonVec below matches THREE SphereGeometry UVs,
   so the dots were never mis-projected. What looked "off" (e.g.
   London) was the old bottom-anchored tag stack floating the dot
   above its spot, sideways label nudges, and coarse coastlines
   here that put coastal cities in the painted sea (SF, NYC, Rio,
   Buenos Aires, Cape Town, Cairo, Dubai, Hong Kong, Singapore,
   Tokyo, Sydney, Honolulu). The outlines below were refined
   around those coasts; a point-in-polygon check now puts all 20
   dots on painted land. NOTE: the live D1 config can override
   city lat/lon — if a dot ever moves, check the config first. */
/* simplified continent outlines as [lon,lat] polygons */
const CONTINENT_LL=[
 /* North America */
 [[-168,66],[-161,70],[-148,70],[-140,70],[-128,70],[-118,69],[-108,68],[-96,69],[-88,69],[-82,67],[-78,62],[-72,58],[-65,52],[-60,47],[-66,45],[-69,44],[-70.5,42],[-71.8,41.3],[-72,40.6],[-73.9,39.6],[-75,38.4],[-75.9,37],[-76,35],[-79,33],[-81,30],[-80,26],[-82,28],[-84,30],[-87,30],[-90,29],[-94,29],[-97,26],[-97,21],[-95,18],[-92,15],[-88,13],[-84,11],[-79,9],[-82,14],[-86,16],[-88,18],[-90,20],[-87,21],[-91,19],[-97,20],[-102,18],[-105,20],[-108,23],[-110,24],[-113,29],[-117,33],[-120.6,34.6],[-122,36.8],[-122.55,37.8],[-123.1,38.9],[-124.2,40.4],[-124,44],[-123,48],[-128,51],[-133,56],[-140,60],[-148,61],[-154,59],[-158,56],[-162,59],[-166,61]],
 [[-112,72],[-100,73],[-92,72],[-95,69],[-108,69]], /* arctic islands */
 [[-58,64],[-52,60],[-44,60],[-40,63],[-32,68],[-22,70],[-20,76],[-28,82],[-45,83],[-58,79],[-62,72]], /* Greenland */
 /* South America */
 [[-78,8],[-72,12],[-64,10],[-55,6],[-50,0],[-44,-3],[-35,-8],[-39,-14],[-39.3,-17.5],[-40.3,-21.3],[-41.8,-22.9],[-43.3,-23.05],[-45.5,-23.8],[-48.7,-26],[-52,-28],[-53.5,-33],[-57,-34.6],[-58.6,-34.9],[-57.5,-38],[-62,-39],[-65,-41],[-65,-45],[-67,-50],[-69,-54],[-71,-54],[-74,-50],[-74,-44],[-73,-37],[-72,-30],[-70,-20],[-70,-18],[-75,-15],[-79,-8],[-81,-4],[-80,1],[-77,4]],
 /* Africa + Madagascar */
 [[-6,35],[3,37],[10,37],[11,34],[20,32],[25,31.8],[29.9,31.25],[32.3,31.26],[34,28.5],[35,24],[38,21],[40,15],[43,12],[48,11],[51,12],[51,10],[47,5],[42,-2],[40,-8],[39,-15],[37,-20],[35,-24],[32,-29],[28.2,-33],[25,-34],[20,-34.8],[18.45,-34.35],[18.25,-33.6],[17.9,-32.5],[16.5,-28.5],[14.5,-22],[13,-18],[12,-12],[13,-6],[9,-1],[9,4],[4,6],[-2,5],[-8,5],[-13,8],[-17,15],[-17,21],[-16,24],[-13,28],[-10,31]],
 [[44,-16],[49,-14],[50,-18],[47,-24],[45,-25],[44,-20]],
 /* Europe, Scandinavia, Britain, Ireland, Iceland */
 [[-9,43],[-9,37],[-6,36],[-2,37],[0,39],[3,42],[7,43.6],[8.9,44.4],[10.3,43.5],[11,42.4],[12.2,41.7],[13.5,41.2],[14.3,40.6],[15.6,40],[16,38.9],[15.7,37.9],[16.6,38.9],[17.1,40.4],[18.5,40.1],[17,41.1],[16,41.9],[14,42.4],[13.6,45.6],[14.5,45.3],[18,42.6],[19.4,42],[21,40],[23,36.5],[24,38],[26,40],[28,41],[28,44],[31,46.5],[36,47],[40,52],[50,55],[60,58],[60,66],[50,68],[42,67],[33,69],[25,71],[18,69],[14,67],[11,65],[8,63],[5,61],[5,59],[8,58],[12,56],[18,56],[20,54],[14,54],[8,54],[5,53],[2,51],[0,49.5],[-2,48.7],[-4.8,48.4],[-2,47],[-1.2,43.5]],
 [[5,59],[8,58],[12,56],[18,56],[21,59],[23,61],[25,65],[24,68],[20,70],[14,67],[11,65],[8,63],[5,61]],
 [[21,61],[25,60],[29,62],[30,66],[25,68],[23,65]],
 [[-5.7,50.1],[-3.5,50.7],[-1.8,50.8],[0.9,50.8],[1.4,51.2],[1.3,51.5],[0.5,52],[1.7,52.6],[1.3,52.9],[0.5,53.5],[-0.2,54.5],[-1.3,55],[-2,55.8],[-2.2,57.6],[-4,58.6],[-5.1,58.3],[-5.7,57],[-5.1,55.3],[-4.7,54.4],[-3,53.3],[-4.6,53.4],[-5.3,51.9],[-3.2,51.4]],
 [[-10.4,51.8],[-6.2,52.2],[-5.6,54.4],[-8.2,55.2],[-10.1,54.2]],
 [[-22,64],[-14,64],[-14,66],[-22,66]],
 /* Asia (with Arabia, India, SE Asia) */
 [[30,70],[45,68],[60,69],[75,72],[90,75],[105,77],[120,73],[135,72],[150,70],[162,69],[175,66],[178,65],[170,60],[162,58],[156,51],[150,45],[142,42],[140,38],[129,38],[126,35],[122,31],[121,28],[118,25],[116,23.3],[115,22.8],[114.45,22.55],[114.45,22.1],[113.95,22.05],[113.9,22.3],[112.5,21.8],[108.5,21.5],[108,18],[109,12],[107,9],[104.8,8.7],[103,10.5],[101,13],[100.9,13.5],[101.5,9],[102,6],[103.5,1.8],[104,1.4],[103.6,1.2],[102.2,2.2],[100.4,5.6],[98.6,9.5],[97.6,15],[94,17],[92,21],[89,22],[86,20],[80,15],[77,8],[72,20],[66,25],[61,25],[57,27],[51,28],[48,30],[50,26.5],[51.5,24.6],[54.5,24.3],[55.35,25.35],[56.3,26.3],[57.8,24.5],[59.8,22.5],[55,17],[48,14],[43,12],[40,15],[38,21],[35,28],[34,31],[36,36],[30,36],[27,37],[30,41],[36,47],[40,52],[50,55],[60,58],[60,66],[45,68]],
 [[130,31],[132,33],[135,34.6],[137,35],[138.9,34.6],[139.8,35.4],[140.4,35.9],[141,39],[141.5,41],[142,44],[140,45],[139,40],[136,35],[132,33],[130,32]], /* Japan */
 [[140,42],[143,42],[145,44],[142,45],[140,44]], /* Hokkaido */
 [[95,5],[100,0],[104,-3],[106,-6],[102,-4],[97,2]], /* Sumatra */
 [[109,1],[113,4],[117,6],[119,1],[117,-3],[110,-3]], /* Borneo */
 [[106,-6],[114,-7],[114,-9],[106,-8]], /* Java */
 [[131,-1],[138,-2],[146,-6],[150,-9],[147,-9],[140,-8],[133,-4]], /* New Guinea */
 [[120,18],[122,16],[121,13],[122,10],[120,13],[119,16]], /* Philippines */
 [[122,8],[126,8],[126,6],[122,6]],
 [[119,0],[121,1],[120,-3],[119,-2]], /* Sulawesi */
 /* Australia, Tasmania, New Zealand */
 [[113,-22],[114,-28],[115,-34],[118,-35],[124,-33],[130,-32],[136,-35],[140,-38],[145,-38],[149.9,-37.5],[151.35,-33.6],[153.6,-27.5],[153,-26],[151,-24],[149,-20],[146,-19],[142,-11],[142,-14],[141,-17],[136,-15],[136,-12],[132,-11],[130,-13],[126,-14],[122,-17],[118,-20]],
 [[145,-41],[148,-41],[147,-43],[145,-43]],
 [[173,-35],[178,-37],[176,-40],[174,-41],[173,-38]],
 [[167,-46],[171,-42],[174,-42],[172,-44],[168,-47]],
 [[-160.2,22.2],[-159.8,22.05],[-158.3,21.7],[-157.65,21.3],[-157.9,21.15],[-158.3,21.35],[-159.5,21.9],[-160.2,22]], /* Hawaii */
 /* Antarctica */
 [[-180,-72],[-120,-74],[-60,-70],[0,-72],[60,-69],[120,-71],[180,-73],[180,-90],[-180,-90]]
];
function globeTexture(){
  const W=2048,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d');
  const ocean=g.createLinearGradient(0,0,0,H);
  ocean.addColorStop(0,'#2b7fc9');ocean.addColorStop(.5,'#1663ac');
  ocean.addColorStop(1,'#0a4176');
  g.fillStyle=ocean;g.fillRect(0,0,W,H);
  /* soft ocean shading blobs so the sea is not flat */
  for(let i=0;i<260;i++){
    const x=Math.random()*W,y=Math.random()*H,r=30+Math.random()*130;
    const rg=g.createRadialGradient(x,y,0,x,y,r);
    const light=Math.random()<.5;
    rg.addColorStop(0,light?'rgba(120,200,255,.10)':'rgba(4,40,90,.12)');
    rg.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=rg;g.beginPath();g.arc(x,y,r,0,7);g.fill();
  }
  const px=lon=>(lon+180)/360*W,py=lat=>(90-lat)/180*H;
  for(const poly of CONTINENT_LL){
    g.beginPath();
    poly.forEach((q,i)=>i?g.lineTo(px(q[0]),py(q[1])):g.moveTo(px(q[0]),py(q[1])));
    g.closePath();
    const land=g.createLinearGradient(0,py(75),0,py(-60));
    land.addColorStop(0,'#7fae6a');land.addColorStop(.35,'#4caf50');
    land.addColorStop(.62,'#58a84e');land.addColorStop(.85,'#8fae5f');
    land.addColorStop(1,'#c9d6c5');
    g.fillStyle=land;g.fill();
    g.strokeStyle='#f2d492';g.lineWidth=3;g.lineJoin='round';g.stroke();
    g.strokeStyle='rgba(27,94,32,.55)';g.lineWidth=1.2;g.stroke();
  }
  /* polar ice */
  g.fillStyle='rgba(245,250,255,.92)';
  g.fillRect(0,0,W,py(80));
  g.beginPath();g.moveTo(0,py(-70));
  for(let lon=-180;lon<=180;lon+=15)g.lineTo(px(lon),py(-70-Math.abs(Math.sin(lon*.7))*4));
  g.lineTo(W,H);g.lineTo(0,H);g.closePath();g.fill();
  /* graticule */
  g.strokeStyle='rgba(255,255,255,.13)';g.lineWidth=1;
  for(let lon=-150;lon<180;lon+=30){g.beginPath();g.moveTo(px(lon),0);g.lineTo(px(lon),H);g.stroke();}
  for(let lat=-60;lat<90;lat+=30){g.beginPath();g.moveTo(0,py(lat));g.lineTo(W,py(lat));g.stroke();}
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
function cloudTexture(){
  const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d');g.clearRect(0,0,W,H);
  for(let i=0;i<150;i++){
    const x=Math.random()*W,y=H*.12+Math.random()*H*.76;
    const rx=26+Math.random()*86,ry=rx*(.22+Math.random()*.2);
    for(const ox of[-W,0,W]){
      const rg=g.createRadialGradient(x+ox,y,0,x+ox,y,rx);
      rg.addColorStop(0,'rgba(255,255,255,.34)');
      rg.addColorStop(.7,'rgba(255,255,255,.14)');
      rg.addColorStop(1,'rgba(255,255,255,0)');
      g.save();g.translate(x+ox,y);g.scale(1,ry/rx);g.translate(-(x+ox),-y);
      g.fillStyle=rg;g.beginPath();g.arc(x+ox,y,rx,0,7);g.fill();g.restore();
    }
  }
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}
/* lat/lon -> point on the globe, matching THREE SphereGeometry UVs
   so HTML pins sit exactly on the painted continents. */
function latLonVec(lat,lon,r){
  const phi=(lon+180)*Math.PI/180,theta=(90-lat)*Math.PI/180;
  return new THREE.Vector3(
    -r*Math.cos(phi)*Math.sin(theta),
    r*Math.cos(theta),
    r*Math.sin(phi)*Math.sin(theta));
}
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
function yawToFaceLon(lon){
  const p=latLonVec(0,lon,1);
  return -Math.atan2(p.x,p.z);
}
const pitchForLat=lat=>clamp(.16+lat*.006,.2,.48);

let globeScene=null,globeCamera=null,globeGroup=null,globeClouds=null;
let globeStars=null;
/* v1.15.0 globe zoom + idle spin: pinch/spread (touch), wheel
   (desktop) zoom between ZOOM_MIN (whole planet, room to breathe)
   and ZOOM_MAX (one region fills the box, pins spread apart).
   Untouched, the earth turns by itself: after a short pause it
   eases in to GLOBE_IDLE_SPEED rad/s = 6 deg/s, one full turn
   in 1 minute (v1.15.2; was ~0.8 deg/s / 7.5 min), pausing
   while touched/pinched. v1.15.5: shorter delay + ramp so the
   turn is clearly moving ~2s after hands-off (was 2.5s delay +
   3s ramp = full speed only after 5.5s, easy to miss). */
const GLOBE_ZOOM_MIN=.72,GLOBE_ZOOM_MAX=2.8;
const GLOBE_IDLE_DELAY=1.2,GLOBE_IDLE_SPEED=Math.PI/30; /* 6 deg/s = 360deg/60s */
/* Direction (v1.15.4, verified): idle adds +yaw. yawToFaceLon(lon)
   = -90deg-lon, so +yaw walks the centred longitude WESTWARD and
   a fixed city drifts RIGHT across the face — surface moving
   west-to-east, counterclockwise from the north pole, like Earth. */
const Globe={yaw:yawToFaceLon(114.17),pitch:pitchForLat(22.32),vel:0,
  targetYaw:null,targetPitch:null,idle:0,dragging:false,pinching:false,
  zoom:1,targetZoom:1,ready:false};
const clampGlobeZoom=z=>clamp(z,GLOBE_ZOOM_MIN,GLOBE_ZOOM_MAX);
/* zoom to z, keeping the surface point under (ox,oy) — pixel offset
   from the box centre — roughly under the fingers/cursor: zooming
   scales that point's offset by new/old, so shift yaw/pitch back
   by the difference (globe radius on screen is ~0.4*min(w,h)*zoom).
   instant=true for pinch (1:1 with fingers); wheel eases via
   targetZoom in globeUpdate. */
function globeZoomTo(z,ox,oy,w,h,instant){
  const old=instant?Globe.zoom:Globe.targetZoom;
  const nz=clampGlobeZoom(z);
  if(w>0&&h>0&&Math.abs(nz-old)>.0001){
    const rpx=.4*Math.min(w,h)*nz;
    if(rpx>1){
      Globe.yaw+=ox*(1-nz/old)/rpx;
      Globe.pitch=clamp(Globe.pitch+oy*(1-nz/old)/rpx,-.35,.78);
    }
  }
  Globe.targetZoom=nz;
  if(instant)Globe.zoom=nz;
  Globe.targetYaw=null;Globe.targetPitch=null;Globe.vel=0;Globe.idle=0;
  return nz;
}
function makeGlobeBall(radius){
  const grp=new THREE.Group();
  const ball=new THREE.Mesh(new THREE.SphereGeometry(radius,64,48),
    new THREE.MeshStandardMaterial({map:globeTexture(),roughness:.82,metalness:0}));
  grp.add(ball);
  const clouds=new THREE.Mesh(new THREE.SphereGeometry(radius*1.014,48,36),
    new THREE.MeshBasicMaterial({map:cloudTexture(),transparent:true,
      depthWrite:false,opacity:.85}));
  grp.add(clouds);
  const atmo=new THREE.Mesh(new THREE.SphereGeometry(radius*1.24,48,36),
    new THREE.MeshBasicMaterial({color:0x4db8ff,transparent:true,opacity:.15,
      side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false}));
  grp.add(atmo);
  grp.userData={ball,clouds,atmo};
  return grp;
}
function initGlobeScene(){
  if(globeScene)return;
  globeScene=new THREE.Scene();
  globeScene.background=new THREE.Color(0x0b0630);
  /* v1.16.4: tighter depth range (was 2..6000) so the cloud shell
     1.4 units over the globe surface cannot z-fight it either;
     nearest surface at max zoom is ~16 away, stars sit at 1500 */
  globeCamera=new THREE.PerspectiveCamera(42,1,4,3200);
  globeScene.add(new THREE.HemisphereLight(0xcfe6ff,0x223355,1.15));
  const key=new THREE.DirectionalLight(0xfff2d8,2.3);
  key.position.set(320,190,460);globeScene.add(key);
  const rimL=new THREE.DirectionalLight(0x6db3ff,.65);
  rimL.position.set(-420,-120,-260);globeScene.add(rimL);
  /* stars */
  const N=900,pos=new Float32Array(N*3);
  for(let i=0;i<N;i++){
    const v=new THREE.Vector3().randomDirection().multiplyScalar(1500);
    pos.set([v.x,v.y,v.z],i*3);
  }
  const sg=new THREE.BufferGeometry();
  sg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  globeStars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,
    size:2.1,sizeAttenuation:false,transparent:true,opacity:.85,depthWrite:false}));
  globeScene.add(globeStars);
  /* world globe */
  globeGroup=makeGlobeBall(GLOBE_R);
  globeGroup.rotation.order='YXZ';
  globeScene.add(globeGroup);
  globeClouds=globeGroup.userData.clouds;
  Globe.ready=true;
}
/* Centre ONCE on an explicit select / entry / return. Nothing
   periodic may call this: re-facing the selected city on every
   config refresh (v1.15.3 bug) auto-scrolled the globe back to
   that city and reset the idle timer, so the idle turn never
   started. After the ease lands, targetYaw clears and the idle
   turn resumes even with a city selected. */
function globeFaceCity(key,instant){
  const ll=CITY_LATLON[key];if(!ll)return;
  const ty=yawToFaceLon(ll.lon),tp=pitchForLat(ll.lat);
  if(instant){Globe.yaw=ty;Globe.pitch=tp;Globe.targetYaw=null;Globe.targetPitch=null;}
  else if(Math.abs(wrapAngle(ty-Globe.yaw))<.002&&Math.abs(tp-Globe.pitch)<.01){
    /* already centred: leave yaw AND the idle timer alone, so
       re-selecting / re-facing the focused city cannot stall
       or restart the idle turn */
    Globe.targetYaw=null;Globe.targetPitch=null;Globe.vel=0;return;
  }else{
    Globe.targetYaw=Globe.yaw+wrapAngle(ty-Globe.yaw);
    Globe.targetPitch=tp;
  }
  Globe.vel=0;Globe.idle=0;
}
function globeUpdate(dt){
  /* wheel zoom eases; pinch sets zoom directly (instant) */
  if(!Globe.pinching&&Math.abs(Globe.targetZoom-Globe.zoom)>.0005){
    Globe.zoom+=(Globe.targetZoom-Globe.zoom)*Math.min(1,dt*9);
    if(Math.abs(Globe.targetZoom-Globe.zoom)<=.0005)Globe.zoom=Globe.targetZoom;
  }
  if(Globe.dragging||Globe.pinching){Globe.idle=0;}
  else if(Globe.targetYaw!=null){
    const k=Math.min(1,dt*3.4);
    Globe.yaw+=(Globe.targetYaw-Globe.yaw)*k;
    Globe.pitch+=(Globe.targetPitch-Globe.pitch)*k;
    if(Math.abs(Globe.targetYaw-Globe.yaw)<.002){
      Globe.yaw=Globe.targetYaw;Globe.targetYaw=null;Globe.targetPitch=null;
    }
    Globe.idle=0;
  }else{
    if(Math.abs(Globe.vel)>.0004){
      Globe.yaw+=Globe.vel*dt;
      Globe.vel*=Math.exp(-dt*2.1);
      Globe.idle=0;
    }else{
      /* untouched: brief pause, then ease into the 1 rev/min
         turn (smoothstep ramp so it never lurches).
         v1.15.5: NOT gated on REDUCED any more. Phones with
         reduced-motion / animations-off (common Android setting)
         had the idle turn frozen solid — "no visible rotation"
         — while the user explicitly asked for 1 turn/minute.
         The slow globe turn is the requested behaviour; other
         reduced-motion handling elsewhere is unchanged. */
      Globe.idle+=dt;
      if(Globe.idle>GLOBE_IDLE_DELAY){
        const r=Math.min(1,(Globe.idle-GLOBE_IDLE_DELAY)/1.5);
        Globe.yaw+=dt*GLOBE_IDLE_SPEED*r*r*(3-2*r);
      }
    }
  }
  Globe.pitch=clamp(Globe.pitch,-.35,.78);
  /* keep yaw bounded so a long session never loses float
     precision (a precision-starved yaw would judder the pins) */
  if(Globe.targetYaw==null)Globe.yaw=wrapAngle(Globe.yaw);
  if(globeGroup)globeGroup.rotation.y=Globe.yaw;
  /* pitch is camera elevation (see renderWorldGlobe), so the faced
     city stays centred instead of tipping toward the top limb */
  if(globeClouds)globeClouds.rotation.y+=dt*.004;
}
/* project a city pin into map-box pixels; facing 1 = dead centre,
   <=0 = round the back of the globe (hidden, not tappable) */
const _pinV=new THREE.Vector3(),_camDir=new THREE.Vector3();
function globeProjectPin(key,boxW,boxH){
  const ll=CITY_LATLON[key];
  _pinV.copy(latLonVec(ll.lat,ll.lon,GLOBE_R*1.005));
  globeGroup.localToWorld(_pinV);
  _camDir.copy(globeCamera.position).normalize();
  const facing=_pinV.clone().normalize().dot(_camDir);
  const p=_pinV.clone().project(globeCamera);
  return{x:(p.x*.5+.5)*boxW,y:(-p.y*.5+.5)*boxH,facing};
}
/* project any lat/lon (travelling CPU roamer glide) */
function globeProjectLatLon(lat,lon,boxW,boxH){
  _pinV.copy(latLonVec(lat,lon,GLOBE_R*1.02));
  globeGroup.localToWorld(_pinV);
  _camDir.copy(globeCamera.position).normalize();
  const facing=_pinV.clone().normalize().dot(_camDir);
  const p=_pinV.clone().project(globeCamera);
  return{x:(p.x*.5+.5)*boxW,y:(-p.y*.5+.5)*boxH,facing};
}
function setGlobeViewport(x,y,w,h){
  renderer.setScissorTest(true);
  renderer.setViewport(x,innerHeight-y-h,w,h);
  renderer.setScissor(x,innerHeight-y-h,w,h);
}
function resetViewport(){
  renderer.setScissorTest(false);
  renderer.setViewport(0,0,innerWidth,innerHeight);
}
function renderWorldGlobe(boxEl,dt,t){
  initGlobeScene();
  globeGroup.visible=true;
  globeUpdate(dt);
  const r=boxEl.getBoundingClientRect();
  const aspect=r.width/Math.max(1,r.height);
  globeCamera.aspect=aspect;globeCamera.fov=42;
  const dist=GLOBE_R/(Math.tan(globeCamera.fov*Math.PI/360)*.8*Math.min(1,aspect))/Globe.zoom;
  globeCamera.position.set(0,dist*Math.sin(Globe.pitch),dist*Math.cos(Globe.pitch));
  globeCamera.lookAt(0,0,0);
  globeCamera.updateProjectionMatrix();
  if(globeStars)globeStars.material.opacity=.72+Math.sin(t*1.7)*.16;
  setGlobeViewport(r.left,r.top,r.width,r.height);
  renderer.render(globeScene,globeCamera);
  resetViewport();
  return r;
}

