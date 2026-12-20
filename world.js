/* Kaiju World v1.3.0 — world.js: 3D globe + title poster + city scene */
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
  const baseY=2,ph=rnd(0,9);
  sceneAnims.push(t=>{g.position.y=baseY+Math.sin(t*1.5+ph)*2.6;g.rotation.z=Math.sin(t*1.1+ph)*.035;});
  return g;
}
function buildScene(cityKey,kaijuKey,seed,opts){
  opts=opts||{};
  if(worldGroup){
    scene.remove(worldGroup);
    worldGroup.traverse(o=>{
      if(o.geometry&&o.geometry!==SPH&&o.geometry!==BOX)o.geometry.dispose();
      if(o.material&&o.material.map&&o.material.map!==SOFT)o.material.map.dispose();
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
  // ocean + diorama base
  const ocean=add(worldGroup,new THREE.CircleGeometry(9800,40),
    mat(shadeHex(city.water,.82),.32,.05),0,-58,0,-Math.PI/2,0,0);
  ocean.castShadow=false;
  box(worldGroup,'#7a6248',0,-34,0,WORLD.w+110,64,WORLD.h+110,0,0,0,.95);
  box(worldGroup,shadeHex(city.ground,.92),0,-4,0,WORLD.w+46,9,WORLD.h+46,0,0,0,.9);
  const gtex=groundTexture(cityKey);
  const ground=add(worldGroup,new THREE.PlaneGeometry(WORLD.w,WORLD.h),
    new THREE.MeshStandardMaterial({map:gtex,roughness:.92}),0,.6,0,-Math.PI/2,0,0);
  ground.castShadow=false;
  /* raised land shapes in the true coastline outline, same map texture */
  const landMat=new THREE.MeshStandardMaterial({map:gtex,roughness:.92});
  for(const poly of city.land){
    const shape=new THREE.Shape();
    poly.forEach((q,i)=>{
      const sx=q[0]-WORLD.w/2,sy=WORLD.h/2-q[1];
      if(i)shape.lineTo(sx,sy);else shape.moveTo(sx,sy);
    });
    shape.closePath();
    const geo=new THREE.ShapeGeometry(shape);
    const pos=geo.attributes.position,uv=geo.attributes.uv;
    for(let i=0;i<pos.count;i++)
      uv.setXY(i,(pos.getX(i)+WORLD.w/2)/WORLD.w,(pos.getY(i)+WORLD.h/2)/WORLD.h);
    const landMesh=new THREE.Mesh(geo,landMat);
    landMesh.rotation.x=-Math.PI/2;landMesh.position.y=2.4;
    landMesh.receiveShadow=true;
    worldGroup.add(landMesh);
  }
  // animated water
  const waveC=document.createElement('canvas');waveC.width=waveC.height=128;
  const wg=waveC.getContext('2d');wg.clearRect(0,0,128,128);
  wg.strokeStyle='rgba(255,255,255,.75)';wg.lineWidth=4;wg.lineCap='round';
  for(let i=0;i<5;i++){wg.beginPath();wg.arc(14+i*26,26+(i%2)*52,13,Math.PI*1.08,Math.PI*1.72);wg.stroke();
    wg.beginPath();wg.arc(26+i*26,78-(i%2)*40,11,Math.PI*1.08,Math.PI*1.72);wg.stroke();}
  const waveTex=new THREE.CanvasTexture(waveC);
  waveTex.wrapS=waveTex.wrapT=THREE.RepeatWrapping;
  waveTex.repeat.set(48,33);
  const wp=add(worldGroup,new THREE.PlaneGeometry(WORLD.w,WORLD.h),
    new THREE.MeshBasicMaterial({color:new THREE.Color(city.water),transparent:true,opacity:.42,
      map:waveTex,depthWrite:false}),
    0,1.2,0,-Math.PI/2,0,0);
  wp.castShadow=false;wp.receiveShadow=false;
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
    m.castShadow=false;m.receiveShadow=false;m.renderOrder=2;
  };
  band(0,-HH+BW/2,WORLD.w,BW);band(0,HH-BW/2,WORLD.w,BW);
  band(-HW+BW/2,0,BW,WORLD.h-2*BW);band(HW-BW/2,0,BW,WORLD.h-2*BW);
  const edgeRim=(x,z,w,d)=>{
    const m=box(worldGroup,'#69f0ae',x,16,z,w,32,d);
    m.material=edgeMat;m.castShadow=false;m.receiveShadow=false;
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
  if(cityKey==='melbourne'){worldGroup.add(buildBoat(1500,3080,1,'#00897b',true));worldGroup.add(buildBoat(3700,1680,.8,'#1565c0'));}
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
    melbourne:'#7fae8a',cairo:'#c9a86a',rio:'#4f9e57',delhi:'#a8a583',seoul:'#6a9a7a',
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
  kaijuModel=buildKaiju(kaijuKey,opts.colour);
  kaijuModel.group.scale.setScalar(speciesDef(kaijuKey).scale*(opts.sizeScale||1));
  if(opts.hidePreviewKaiju)kaijuModel.group.visible=false;
  worldGroup.add(kaijuModel.group);
  previewPos={x:city.spawn.x,y:city.spawn.y};
  kaijuModel.group.position.set(previewPos.x-WORLD.w/2,0,previewPos.y-WORLD.h/2);
  seededRng=null;
  return data;
}

/* ================================================================
   3D GLOBE world map + TITLE poster.
   The globe and the title scene share one extra scene (globeScene)
   rendered with the main renderer: full-screen for the title,
   scissored into the map pane for the world screen. Continents are
   a procedural equirectangular canvas texture (no external tiles),
   city pins are HTML projected from true lat/lon each frame.
   ================================================================ */
const GLOBE_R=100;
/* simplified continent outlines as [lon,lat] polygons */
const CONTINENT_LL=[
 /* North America */
 [[-168,66],[-161,70],[-148,70],[-140,70],[-128,70],[-118,69],[-108,68],[-96,69],[-88,69],[-82,67],[-78,62],[-72,58],[-65,52],[-60,47],[-66,45],[-70,42],[-72,40],[-74,38],[-76,35],[-79,33],[-81,30],[-80,26],[-82,28],[-84,30],[-87,30],[-90,29],[-94,29],[-97,26],[-97,21],[-95,18],[-92,15],[-88,13],[-84,11],[-79,9],[-82,14],[-86,16],[-88,18],[-90,20],[-87,21],[-91,19],[-97,20],[-102,18],[-105,20],[-108,23],[-110,24],[-113,29],[-117,33],[-121,35],[-123,39],[-124,44],[-123,48],[-128,51],[-133,56],[-140,60],[-148,61],[-154,59],[-158,56],[-162,59],[-166,61]],
 [[-112,72],[-100,73],[-92,72],[-95,69],[-108,69]], /* arctic islands */
 [[-58,64],[-52,60],[-44,60],[-40,63],[-32,68],[-22,70],[-20,76],[-28,82],[-45,83],[-58,79],[-62,72]], /* Greenland */
 /* South America */
 [[-78,8],[-72,12],[-64,10],[-55,6],[-50,0],[-44,-3],[-35,-8],[-39,-14],[-40,-21],[-46,-24],[-52,-28],[-57,-34],[-62,-39],[-65,-41],[-65,-45],[-67,-50],[-69,-54],[-71,-54],[-74,-50],[-74,-44],[-73,-37],[-72,-30],[-70,-20],[-70,-18],[-75,-15],[-79,-8],[-81,-4],[-80,1],[-77,4]],
 /* Africa + Madagascar */
 [[-6,35],[3,37],[10,37],[11,34],[20,32],[30,31],[33,28],[35,24],[38,21],[40,15],[43,12],[48,11],[51,12],[51,10],[47,5],[42,-2],[40,-8],[39,-15],[37,-20],[35,-24],[32,-29],[28,-33],[20,-35],[17,-32],[15,-27],[13,-18],[12,-12],[13,-6],[9,-1],[9,4],[4,6],[-2,5],[-8,5],[-13,8],[-17,15],[-17,21],[-16,24],[-13,28],[-10,31]],
 [[44,-16],[49,-14],[50,-18],[47,-24],[45,-25],[44,-20]],
 /* Europe, Scandinavia, Britain, Ireland, Iceland */
 [[-9,43],[-9,37],[-6,36],[-2,37],[0,39],[3,42],[3,43],[7,44],[10,44],[10,42],[12,41],[14,41],[15,40],[16,38],[16,40],[18,40],[18,42],[14,45],[13,46],[19,42],[21,40],[23,37],[24,38],[26,40],[28,41],[28,44],[31,46],[36,47],[40,52],[50,55],[60,58],[60,66],[50,68],[42,67],[33,69],[25,71],[18,69],[14,67],[11,65],[8,63],[5,61],[5,59],[8,58],[12,56],[18,56],[20,54],[14,54],[8,54],[5,53],[2,51],[-2,50],[-5,48],[-2,44]],
 [[5,59],[8,58],[12,56],[18,56],[21,59],[23,61],[25,65],[24,68],[20,70],[14,67],[11,65],[8,63],[5,61]],
 [[21,61],[25,60],[29,62],[30,66],[25,68],[23,65]],
 [[-5,50],[-3,53],[-5,55],[-3,58],[-1,57],[0,54],[1,51],[-2,50]],
 [[-10,52],[-6,52],[-6,55],[-10,54]],
 [[-22,64],[-14,64],[-14,66],[-22,66]],
 /* Asia (with Arabia, India, SE Asia) */
 [[30,70],[45,68],[60,69],[75,72],[90,75],[105,77],[120,73],[135,72],[150,70],[162,69],[175,66],[178,65],[170,60],[162,58],[156,51],[150,45],[142,42],[140,38],[129,38],[126,35],[122,31],[120,27],[114,22],[108,18],[109,12],[104,8],[100,7],[98,10],[97,16],[94,17],[92,21],[89,22],[86,20],[80,15],[77,8],[72,20],[66,25],[61,25],[57,27],[51,28],[48,30],[50,26],[54,24],[59,22],[55,17],[48,14],[43,12],[40,15],[38,21],[35,28],[34,31],[36,36],[30,36],[27,37],[30,41],[36,47],[40,52],[50,55],[60,58],[60,66],[45,68]],
 [[130,31],[133,34],[137,35],[140,36],[141,40],[142,44],[140,45],[139,40],[136,35],[132,33],[130,32]], /* Japan */
 [[140,42],[143,42],[145,44],[142,45],[140,44]], /* Hokkaido */
 [[95,5],[100,0],[104,-3],[106,-6],[102,-4],[97,2]], /* Sumatra */
 [[109,1],[113,4],[117,6],[119,1],[117,-3],[110,-3]], /* Borneo */
 [[106,-6],[114,-7],[114,-9],[106,-8]], /* Java */
 [[131,-1],[138,-2],[146,-6],[150,-9],[147,-9],[140,-8],[133,-4]], /* New Guinea */
 [[120,18],[122,16],[121,13],[122,10],[120,13],[119,16]], /* Philippines */
 [[122,8],[126,8],[126,6],[122,6]],
 [[119,0],[121,1],[120,-3],[119,-2]], /* Sulawesi */
 /* Australia, Tasmania, New Zealand */
 [[113,-22],[114,-28],[115,-34],[118,-35],[124,-33],[130,-32],[136,-35],[140,-38],[145,-38],[150,-37],[153,-32],[153,-27],[151,-24],[149,-20],[146,-19],[142,-11],[142,-14],[141,-17],[136,-15],[136,-12],[132,-11],[130,-13],[126,-14],[122,-17],[118,-20]],
 [[145,-41],[148,-41],[147,-43],[145,-43]],
 [[173,-35],[178,-37],[176,-40],[174,-41],[173,-38]],
 [[167,-46],[171,-42],[174,-42],[172,-44],[168,-47]],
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
let globeStars=null,titleGroup=null,titleCast=null;
const Globe={yaw:yawToFaceLon(114.17),pitch:pitchForLat(22.32),vel:0,
  targetYaw:null,targetPitch:null,idle:0,dragging:false,ready:false};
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
  globeCamera=new THREE.PerspectiveCamera(42,1,2,6000);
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
function globeFaceCity(key,instant){
  const ll=CITY_LATLON[key];if(!ll)return;
  const ty=yawToFaceLon(ll.lon),tp=pitchForLat(ll.lat);
  if(instant){Globe.yaw=ty;Globe.pitch=tp;Globe.targetYaw=null;Globe.targetPitch=null;}
  else{
    Globe.targetYaw=Globe.yaw+wrapAngle(ty-Globe.yaw);
    Globe.targetPitch=tp;
  }
  Globe.vel=0;Globe.idle=0;
}
function globeUpdate(dt){
  if(Globe.dragging){Globe.idle=0;}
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
      Globe.idle+=dt;
      if(Globe.idle>4&&!REDUCED)Globe.yaw+=dt*.032; /* slow idle spin */
    }
  }
  Globe.pitch=clamp(Globe.pitch,-.35,.78);
  if(globeGroup)globeGroup.rotation.y=Globe.yaw;
  /* pitch is camera elevation (see renderWorldGlobe), so the faced
     city stays centred instead of tipping toward the top limb */
  if(globeClouds)globeClouds.rotation.y+=dt*.006;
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
  if(titleGroup)titleGroup.visible=false;
  globeGroup.visible=true;
  globeUpdate(dt);
  const r=boxEl.getBoundingClientRect();
  const aspect=r.width/Math.max(1,r.height);
  globeCamera.aspect=aspect;globeCamera.fov=42;
  const dist=GLOBE_R/(Math.tan(globeCamera.fov*Math.PI/360)*.8*Math.min(1,aspect));
  globeCamera.position.set(0,dist*Math.sin(Globe.pitch),dist*Math.cos(Globe.pitch));
  globeCamera.lookAt(0,0,0);
  globeCamera.updateProjectionMatrix();
  if(globeStars)globeStars.material.opacity=.72+Math.sin(t*1.7)*.16;
  setGlobeViewport(r.left,r.top,r.width,r.height);
  renderer.render(globeScene,globeCamera);
  resetViewport();
  return r;
}

/* ================================================================
   TITLE POSTER: a composed static design that breathes a
   little — the top curve of a big globe fills the lower screen,
   the four kaiju posed fighting on top of it among little city
   silhouettes. Minor animation only: gentle kaiju bob/breathing,
   beam glow flicker, drifting clouds, twinkling stars, pulsing
   atmosphere. No battle scene, no flying jets, no camera orbit.
   ================================================================ */
const TITLE_R=160,TITLE_CY=-150;
const titleCurveY=x=>TITLE_CY+Math.sqrt(Math.max(0,TITLE_R*TITLE_R-x*x));
const titleSurfaceY=(x,z)=>TITLE_CY+Math.sqrt(Math.max(0,TITLE_R*TITLE_R-x*x-z*z));
function titleBeam(parent,a,b){
  const dir=new THREE.Vector3().subVectors(b,a),len=dir.length();
  const mats=[];
  for(const layer of[{r:7.5,c:0x4dd8ff,o:.30},{r:3.6,c:0x9fe8ff,o:.75},{r:1.7,c:0xffffff,o:.95}]){
    const m=new THREE.Mesh(new THREE.CylinderGeometry(layer.r,layer.r,len,12,1,true),
      new THREE.MeshBasicMaterial({color:layer.c,transparent:true,opacity:layer.o,
        blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
    m.position.copy(a).addScaledVector(dir,.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());
    parent.add(m);mats.push({mat:m.material,base:layer.o,mesh:m});
  }
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color:0x7fdcff,
    transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}));
  glow.position.copy(b);glow.scale.set(54,54,1);parent.add(glow);
  const mouth=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color:0xbdf1ff,
    transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}));
  mouth.position.copy(a);mouth.scale.set(30,30,1);parent.add(mouth);
  return{mats,glow,mouth};
}
function buildTitleScene(){
  initGlobeScene();
  if(titleGroup)return;
  titleGroup=new THREE.Group();
  globeScene.add(titleGroup);
  const ball=makeGlobeBall(TITLE_R);
  ball.position.y=TITLE_CY;
  /* face Asia-Pacific so Hong Kong/Tokyo side of the world is up top */
  ball.rotation.order='YXZ';
  ball.rotation.y=yawToFaceLon(118);
  ball.rotation.x=.42;
  titleGroup.add(ball);
  /* little city silhouettes standing on the curve */
  const cityCols=['#2c3e63','#35497a','#26355c','#3d548c','#2a4470'];
  const spots=[-148,-132,-96,-74,-58,-16,6,26,84,104,146];
  spots.forEach((x,i)=>{
    const h=20+((i*37)%30),w=13+((i*23)%12),z=-46-((i*29)%26);
    const b=box(titleGroup,cityCols[i%cityCols.length],x,titleSurfaceY(x,z)+h/2-5,z,w,h,w);
    b.rotation.z=-Math.asin(clamp(x/TITLE_R,-1,1));
    b.castShadow=false;b.receiveShadow=false;
    /* a few lit windows */
    for(let wy=0;wy<3;wy++){
      const win=box(titleGroup,'#ffd54f',x-w*.22+((i+wy)%3)*w*.22,
        titleSurfaceY(x,z)+5+wy*h/3.4,z+w/2+1,2.6,3.4,1);
      win.material=mat('#ffd54f',.4,0,{emissive:new THREE.Color('#ffb300'),emissiveIntensity:1.6});
      win.rotation.z=b.rotation.z;win.castShadow=false;
    }
  });
  /* the four kaiju, posed fighting on top of the globe */
  const cast=[
    {kind:'godzilla',x:-92,z:14,heading:.88,opts:{beamOn:true,charge:.85,roarT:.6}},
    {kind:'mecha',x:-30,z:-26,heading:.5,opts:{hitT:.30,hitDur:.48,hitSide:1}},
    {kind:'ghidorah',x:42,z:-12,heading:-.5,opts:{roarT:1,charge:.5}},
    {kind:'gamera',x:98,z:16,heading:-.72,hover:11,opts:{tuck:.9,roarT:.5}}
  ];
  titleCast={kaiju:[],beam:null,dust:[],ball};
  for(const c of cast){
    const model=buildKaiju(c.kind);
    const s=speciesDef(c.kind).scale*.40;
    model.group.scale.setScalar(s);
    const baseY=titleSurfaceY(c.x,c.z)-7+(c.hover||0);
    model.group.position.set(c.x,baseY,c.z);
    model.group.rotation.y=c.heading;
    model.group.rotation.z=-Math.asin(clamp(c.x/TITLE_R,-1,1))*.82;
    model.group.traverse(o=>{o.castShadow=false;o.receiveShadow=false;});
    titleGroup.add(model.group);
    titleCast.kaiju.push({kind:c.kind,model,baseY,opts:c.opts,
      phase:Math.random()*6.28,spin:Math.random()*6.28});
  }
  /* Godzilla's atomic breath, frozen mid-blast at Ghidorah */
  titleCast.beam=titleBeam(titleGroup,
    new THREE.Vector3(-63,31,27),new THREE.Vector3(23,45,1));
  /* soft dust puffs at their feet */
  for(const c of cast){
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color:0xd8cfc0,
      transparent:true,opacity:.34,depthWrite:false}));
    sp.position.set(c.x,titleSurfaceY(c.x,c.z)+2,c.z+8);
    sp.scale.set(96,40,1);titleGroup.add(sp);
    titleCast.dust.push({sp,phase:Math.random()*6.28});
  }
  /* moon */
  const moon=sph(titleGroup,'#f5f0dc',-252,178,-420,28);
  moon.material=new THREE.MeshBasicMaterial({color:0xf5f0dc});
  moon.castShadow=false;
  const moonGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color:0xfff3c4,
    transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));
  moonGlow.position.copy(moon.position);moonGlow.scale.set(150,150,1);
  titleGroup.add(moonGlow);
}
function renderTitle(dt,t){
  buildTitleScene();
  globeGroup.visible=false;
  titleGroup.visible=true;
  const aspect=innerWidth/Math.max(1,innerHeight);
  const s=clamp(aspect*1.12,.92,1.85);
  titleGroup.scale.setScalar(s);
  titleGroup.position.y=12-30*(s-1);
  globeCamera.aspect=aspect;globeCamera.fov=50;
  globeCamera.position.set(0,36,760);
  globeCamera.lookAt(0,18,0);
  globeCamera.updateProjectionMatrix();
  /* minor animation: bob + breathing poses, slow cloud drift,
     beam flicker, twinkling stars, pulsing atmosphere */
  for(const a of titleCast.kaiju){
    a.spin+=dt*(a.kind==='gamera'?2.1:0);
    a.model.group.position.y=a.baseY+Math.sin(t*1.55+a.phase)*(REDUCED?.6:2.6);
    animateKaiju(a.model,t,false,a.phase*3,Object.assign({},a.opts,
      {spinAngle:a.spin}));
  }
  titleCast.ball.userData.clouds.rotation.y+=dt*.008;
  const atmo=titleCast.ball.userData.atmo;
  atmo.material.opacity=.13+Math.sin(t*1.3)*.035;
  const flick=.86+Math.sin(t*23)*.08+Math.sin(t*7.3)*.06;
  for(const layer of titleCast.beam.mats)layer.mat.opacity=layer.base*flick;
  titleCast.beam.glow.scale.setScalar(54*(0.92+flick*.14));
  titleCast.beam.mouth.scale.setScalar(30*(0.9+flick*.18));
  for(const d of titleCast.dust){
    const u=.5+Math.sin(t*.9+d.phase)*.5;
    d.sp.material.opacity=.24+u*.16;
    d.sp.scale.set(88+u*22,36+u*10,1);
  }
  if(globeStars)globeStars.material.opacity=.72+Math.sin(t*1.7)*.18;
  resetViewport();
  renderer.render(globeScene,globeCamera);
}
