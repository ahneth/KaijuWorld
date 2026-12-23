/* Kaiju World v1.18.5 — kaiju3d.js: approved true-3D models
   for ALL SIX kaiju (Godzilla, Ghidorah, Mecha Godzilla, Gamera,
   Mothra, King Kong), implemented from the approved model sheets.
   Renamed from godzilla3d.js in v1.18.1 (it was never Godzilla-
   only); delete the old godzilla3d.js orphan from the server.

   Design rules carried over from the sheets:
   - Godzilla: puffy cheeks/snout, whitish-blue fins beginning
     BEHIND the head, short low fist arms, big strong legs, slight
     forward hunch, light-yellow eyes, low angry brows.
   - Ghidorah: body leaning forward ~45 degrees, 3 heads thrust
     forward, eyelids edge-to-edge, bat wings swept back (ALL
     yellow, a lighter yellow than the body — membrane, finger
     bones and shoulder alike, v1.18.4), 2 tails.
   - Mecha: silver/black armour, solid red eyes, red hex chest
     core, mech dorsal plates, missile claw fingers.
   - Gamera: OLIVE (not green), leaning a bit forward, shorter
     legs, shorter arm claws, eyelids covering the upper eyes
     width-to-width, huge hex-plate shell, tusks, jet spin.
   - Mothra: flies ALMOST FLAT (slight upward slant), wings mainly
     orange/yellow with brown spots, blue eyes, black face, white
     fluffy body with orange stripes, yellowish-green beam glow.
   - Kong: big ape hunched forward walking on 4 limbs, huge strong
     arms, bigger tan chest pieces, white eyes, brows covering
     half the eyes, NO fangs, clenched fists pumping his chest.
   - Colour (v1.18.5): the colour chosen at creation IS the body
     colour (main/dark/light shades), like the classic models.
     Signature accents never recolour: eyes, Godzilla's whitish-
     blue fins, Ghidorah's pale-yellow wings, Mecha's red eyes/
     core and silver dorsal plates, Gamera's cream plastron,
     Mothra's orange/yellow/brown wings + black face + blue eyes,
     Kong's tan chest/face. Godzilla runs deeper than the other
     species and his base (grey) skin is a near-black grey.

   Performance: parts are merged per material per articulated
   group (few draw calls), radial segments and blob detail are
   kept low — especially Ghidorah (3 heads) and Mothra (patterned
   wings are flat shapes, not blobs). Each model is a few thousand
   triangles, far under the sheet drafts (Ghidorah 22K, Mothra
   24K). Triangle counts live in diagnostics only (tap the globe
   status pill) — no HUD clutter.

   FAIL-SAFE (v1.18.1, hardened after Mecha/Gamera/Mothra/Kong
   failed to enter cities on a phone): if a species' 3D build or
   animation ever throws, that species alone is disabled for the
   session and the classic model in kaiju.js takes over; if even
   the classic build throws, an empty model is used. Every entry
   and render step in app.js is guarded the same way, so city
   entry always completes or reports why — never hangs. */
"use strict";
const K3_KINDS=['godzilla','ghidorah','mecha','gamera','mothra','kong'];
const K3_DISABLED=new Set();
const K3_TRI_COUNTS={};
function kaiju3dEnabled(kind){
  return K3_KINDS.includes(kind)&&!K3_DISABLED.has(kind);
}
function disableKaiju3D(kind){K3_DISABLED.add(kind);}
function kaiju3dDiagnostics(){
  const parts=K3_KINDS.map(k=>k+' '+(K3_TRI_COUNTS[k]?
    K3_TRI_COUNTS[k].toLocaleString()+' tris':'—')+
    (K3_DISABLED.has(k)?' (classic fallback)':''));
  return parts.join(' · ');
}
/* backwards-compatible names (QA hooks / older callers) */
function godzilla3dEnabled(){return kaiju3dEnabled('godzilla');}
function setGodzilla3d(v){
  if(v)K3_DISABLED.delete('godzilla');else K3_DISABLED.add('godzilla');
  return kaiju3dEnabled('godzilla');
}

/* ---------- geometry helpers ---------- */
function k3Hash(x,y,z){
  const s=Math.sin(x*12.9898+y*78.233+z*37.719)*43758.5453;
  return s-Math.floor(s);
}
/* per-vertex shading (multiplies material colour), quantised
   into ~9-unit cells so it reads as blocky scales/fur, not noise */
function k3Paint(geo,base,jitter){
  if(geo.attributes.color)return geo;
  const p=geo.attributes.position,n=p.count,col=new Float32Array(n*3);
  const b=base==null?1:base,j=jitter==null?.14:jitter;
  for(let i=0;i<n;i++){
    const v=b*(1-j/2+k3Hash(Math.floor(p.getX(i)/9),
      Math.floor(p.getY(i)/9),Math.floor(p.getZ(i)/9))*j);
    col[i*3]=v;col[i*3+1]=v;col[i*3+2]=v;
  }
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  return geo;
}
function k3Xform(geo,x,y,z,rx,ry,rz,sx,sy,sz){
  const m=new THREE.Matrix4().compose(
    new THREE.Vector3(x||0,y||0,z||0),
    new THREE.Quaternion().setFromEuler(
      new THREE.Euler(rx||0,ry||0,rz||0)),
    new THREE.Vector3(sx==null?1:sx,
      sy==null?(sx==null?1:sx):sy,sz==null?(sx==null?1:sx):sz));
  geo.applyMatrix4(m);return geo;
}
/* merge many parts into one geometry (one draw call) */
function k3Merge(list){
  let total=0;const parts=list.map(g=>{
    const ng=g.index?g.toNonIndexed():g;
    k3Paint(ng,1,0);total+=ng.attributes.position.count;return ng;});
  const pos=new Float32Array(total*3),nor=new Float32Array(total*3),
    col=new Float32Array(total*3);
  let o=0;
  for(const g of parts){
    pos.set(g.attributes.position.array,o*3);
    if(g.attributes.normal)nor.set(g.attributes.normal.array,o*3);
    col.set(g.attributes.color.array,o*3);
    o+=g.attributes.position.count;
  }
  const out=new THREE.BufferGeometry();
  out.setAttribute('position',new THREE.BufferAttribute(pos,3));
  out.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  out.setAttribute('color',new THREE.BufferAttribute(col,3));
  return out;
}
/* part collector: add geometries per material, build merged */
function k3Parts(){
  const map=new Map();
  return{
    add(mat,geo){
      if(!map.has(mat))map.set(mat,[]);
      map.get(mat).push(geo);
    },
    build(parent,cast){
      for(const[mat,list]of map){
        if(!list.length)continue;
        const m=new THREE.Mesh(k3Merge(list),mat);
        m.castShadow=cast!==false;m.receiveShadow=true;
        parent.add(m);
      }
      map.clear();
    }
  };
}
/* Lofted sculpt: elliptical rings along a spine curve.
   sections: [x,y,z, radiusA, radiusB]. Winding is OUTWARD and
   materials are DoubleSide, so models are solid from front,
   side, rear and top (the v1.17.0 see-through-back bug). */
function k3Loft(sections,radial,opts){
  opts=opts||{};
  const pts=sections.map(s=>new THREE.Vector3(s[0],s[1],s[2]));
  const pos=[],idx=[];
  const up=new THREE.Vector3(0,1,0),fwd=new THREE.Vector3(0,0,1);
  for(let i=0;i<sections.length;i++){
    const p=pts[i];
    const tan=(i===0?pts[1].clone().sub(pts[0])
      :i===sections.length-1?pts[i].clone().sub(pts[i-1])
      :pts[i+1].clone().sub(pts[i-1])).normalize();
    const ref=Math.abs(tan.y)>.9?fwd:up;
    const N=new THREE.Vector3().crossVectors(ref,tan).normalize();
    const B=new THREE.Vector3().crossVectors(tan,N).normalize();
    const a=sections[i][3],b=sections[i][4];
    const u=i/(sections.length-1);
    for(let j=0;j<radial;j++){
      const th=j/radial*Math.PI*2,co=Math.cos(th),si=Math.sin(th);
      let ma=1,mb=1;
      if(opts.ridge)ma=mb=1+opts.ridge*Math.cos(th*(opts.ridgeN||9));
      if(opts.ripple)ma*=mb*=1+opts.ripple*Math.sin(u*(opts.rippleN||22));
      if(opts.shape){const s=opts.shape(th,i,u);ma*=s[0];mb*=s[1];}
      const v=p.clone().addScaledVector(N,co*a*ma)
        .addScaledVector(B,si*b*mb);
      pos.push(v.x,v.y,v.z);
    }
  }
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<radial;j++){
    const j2=(j+1)%radial;
    const A=i*radial+j,Bb=i*radial+j2,C=(i+1)*radial+j,D=(i+1)*radial+j2;
    idx.push(A,Bb,C,Bb,D,C); /* outward winding */
  }
  const cap=(si,flip)=>{
    const p=pts[si],tan=(si===0?pts[0].clone().sub(pts[1])
      :pts[si].clone().sub(pts[si-1])).normalize();
    const c=p.clone().addScaledVector(tan,
      Math.max(sections[si][3],sections[si][4])*.55);
    const ci=pos.length/3;pos.push(c.x,c.y,c.z);
    for(let j=0;j<radial;j++){
      const j2=(j+1)%radial;
      if(flip)idx.push(ci,si*radial+j,si*radial+j2);
      else idx.push(ci,si*radial+j2,si*radial+j);
    }
  };
  cap(0,true);cap(sections.length-1,false);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  return k3Paint(geo,opts.shade==null?1:opts.shade,
    opts.jitter==null?.15:opts.jitter);
}
/* thick faceted dorsal plate (base at origin, spike +Y, front +Z) */
function k3Plate(w,h,thick){
  const outline=[[.5,0],[.4,.46],[.2,.3],[.02,1],[-.2,.42],
    [-.42,.78],[-.5,.3],[-.44,0]];
  const pts=outline.map(p=>[p[0]*w,p[1]*h]);
  const t=(thick||Math.max(10,w*.42))/2,pos=[],idx=[];
  for(const sx of[-1,1])for(const p of pts)pos.push(sx*t,p[1],p[0]);
  const n=pts.length;
  for(const side of[0,1]){
    const ci=pos.length/3;
    pos.push((side?1:-1)*(t+h*.13),h*.36,-w*.02);
    for(let i=0;i<n;i++){
      const a=side*n+i,b=side*n+(i+1)%n;
      if(side)idx.push(ci,a,b);else idx.push(ci,b,a);
    }
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    idx.push(i,n+j,j,i,n+i,n+j);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  return k3Paint(geo,.97,.08);
}
function k3Blob(sx,sy,sz,x,y,z,rx,ry,rz,detail){
  /* detail 1 (80 tris) only for genuinely big masses; small
     blobs stay 20 tris — this is the main tri budget saver */
  const det=(detail&&Math.max(sx,sy==null?sx:sy,sz==null?sx:sz)>=42)?1:0;
  return k3Xform(k3Paint(new THREE.IcosahedronGeometry(1,det),1,.13),
    x||0,y||0,z||0,rx||0,ry||0,rz||0,sx,sy==null?sx:sy,sz==null?sx:sz);
}
function k3Box(w,h,d,x,y,z,rx,ry,rz){
  return k3Xform(k3Paint(new THREE.BoxGeometry(w,h,d),1,.05),
    x||0,y||0,z||0,rx||0,ry||0,rz||0);
}
function k3Cyl(r0,r1,h,x,y,z,rx,ry,rz,seg){
  return k3Xform(k3Paint(new THREE.CylinderGeometry(r1,r0,h,seg||10,1),1,.06),
    x||0,y||0,z||0,rx||0,ry||0,rz||0);
}
function k3Cone(r,h,x,y,z,rx,ry,rz,seg){
  return k3Xform(k3Paint(new THREE.ConeGeometry(r,h,seg||7,1),1,.05),
    x||0,y||0,z||0,rx||0,ry||0,rz||0);
}
/* claw/tooth: base at origin, tip +Y */
function k3Claw(r,h,x,y,z,rx,ry,rz,sx,sy,sz){
  const g=new THREE.ConeGeometry(r,h,6,1);
  g.translate(0,h/2,0);
  return k3Xform(k3Paint(g,1,.05),x||0,y||0,z||0,rx||0,ry||0,rz||0,sx,sy,sz);
}
/* tapered tube between two points */
function k3Tube(a,b,r0,r1,seg){
  const A=new THREE.Vector3(a[0],a[1],a[2]),
    B=new THREE.Vector3(b[0],b[1],b[2]),
    d=B.clone().sub(A),len=d.length();
  const g=new THREE.CylinderGeometry(r1,r0,len,seg||7,1);
  g.translate(0,len/2,0);
  const q=new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0,1,0),d.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(A,q,new THREE.Vector3(1,1,1)));
  return k3Paint(g,1,.05);
}
/* flat wing membrane in the XZ plane (x out, z chord), fan from
   the centroid; DoubleSide material shows pattern both sides */
function k3FlatWing(points){
  let cx=0,cz=0;
  for(const p of points){cx+=p[0];cz+=p[1];}
  cx/=points.length;cz/=points.length;
  const pos=[cx,0,cz],idx=[];
  for(const p of points)pos.push(p[0],0,p[1]);
  for(let i=0;i<points.length;i++)
    idx.push(0,1+(i+1)%points.length,1+i);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  return k3Paint(geo,.98,.06);
}
/* flat pattern spot lying on a wing (XZ plane) */
function k3Spot(r,x,y,z,sx,sz,ry){
  const g=new THREE.CircleGeometry(r,10);
  return k3Xform(k3Paint(g,1,.04),x,y,z,-Math.PI/2,0,ry||0,
    sx==null?1:sx,sz==null?.84:sz,1);
}
function k3MixHex(hexA,hexB,t){
  const c=new THREE.Color(hexA).lerp(new THREE.Color(hexB),t);
  return '#'+c.getHexString();
}
/* v1.18.5 CHOSEN COLOUR IS THE BODY COLOUR. The classic models
   always used the creation colour as the skin (shaded dark/light
   for limbs, cheeks and shells); the 3D models only mixed 7-22%
   of a desaturated, lightness-clamped tint into each species'
   signature colour, so a red kaiju still looked grey/gold/olive
   and white/black both collapsed to mid grey. Now every species'
   main/dark/light/deep materials are derived from the chosen
   colour at full hue and near-full lightness, so all 16 creation
   colours read clearly and stay distinct on all six species.
   Signature accents are fixed hexes in each builder and never
   pass through here (eyes, fins, wings, cores, bellies, tan
   chest/face, black Mothra face).
   GODZILLA runs deeper: chromatic colours at 72% lightness (a
   deep red/blue/green, still unmistakably that colour), explicit
   white/silver stay light, black stays darkest, and the base
   mid-grey (sat<=.16, .4<L<.7) becomes a near-black charcoal
   grey (L=.22) — dark, but with the cream belly, whitish-blue
   fins and light-yellow eyes it stays readable in a city. */
function k3Palette(colourHex,kind){
  let c;
  try{c=new THREE.Color(colourHex||'#8d949c');}
  catch(_){c=new THREE.Color('#8d949c');}
  /* HSL in sRGB space (THREE.ColorManagement would otherwise
     hand back linear-space lightness, turning near-black into
     mid grey and lifting black/white off their chosen values) */
  const hsl={};c.getHSL(hsl,THREE.SRGBColorSpace);
  let h=hsl.h,s=hsl.s,l=hsl.l;
  if(s>.16)s=Math.min(1,s*1.06+.015); /* keep the hue unmistakable */
  l=Math.max(.17,Math.min(.92,l));    /* white stays white, black stays black */
  const godzilla=kind==='godzilla';
  if(godzilla){
    if(s<=.16&&l>.4&&l<.7)l=.22;      /* base grey -> near-black grey */
    else if(s<=.16)l*=.9;              /* white/silver light, black darkest */
    else l=Math.max(.14,l*.72);        /* deeper version of the colour */
  }
  const shade=(dl,ds)=>{
    const cc=new THREE.Color();
    cc.setHSL(h,Math.max(0,Math.min(1,s+(ds||0))),
      Math.max(.06,Math.min(.95,l+dl)),THREE.SRGBColorSpace);
    return '#'+cc.getHexString();
  };
  return{main:shade(0),mid:shade(-.07,-.01),
    dark:shade(godzilla?-.1:-.14,-.02),
    deep:shade(godzilla?-.17:-.22,-.03),
    light:shade(.13,-.03),shade};
}
const K3_MATCACHE={};
function k3Mat(hex,rough,metal,extra){
  /* v1.18.4 BLACK-WING FIX: several callers pass the options
     object as the 3rd argument (no metalness), e.g. the wing
     membrane and every mouthMat. That object used to land in
     metalness, which the shader reads as NaN -> rendered BLACK
     (Ghidorah's wings looked black). Treat it as extra. */
  if(metal&&typeof metal==='object'){extra=metal;metal=0;}
  const key=hex+'|'+(rough==null?.82:rough)+'|'+(metal||0)+'|'+
    (extra?JSON.stringify(extra):'');
  if(!K3_MATCACHE[key])K3_MATCACHE[key]=new THREE.MeshStandardMaterial(
    Object.assign({color:new THREE.Color(hex),
      roughness:rough==null?.82:rough,metalness:metal||0,
      flatShading:true,vertexColors:true,side:THREE.DoubleSide},
      extra||{}));
  return K3_MATCACHE[key];
}
/* uncached material for animated emissive (eyes, cores, fins) */
function k3DynMat(hex,rough,extra){
  return new THREE.MeshStandardMaterial(Object.assign({
    color:new THREE.Color(hex),roughness:rough==null?.5:rough,
    metalness:0,flatShading:true,vertexColors:true,
    side:THREE.DoubleSide},extra||{}));
}
function k3EyeMat(hex,emissive,intensity){
  return new THREE.MeshStandardMaterial({
    color:new THREE.Color(hex),roughness:.22,
    emissive:new THREE.Color(emissive),
    emissiveIntensity:intensity==null?.4:intensity,
    side:THREE.DoubleSide});
}
const K3_PUPIL_MAT=new THREE.MeshBasicMaterial({color:0x11100c,
  side:THREE.DoubleSide});
const K3_GLINT_MAT=new THREE.MeshBasicMaterial({color:0xffffff});
function k3BasicMat(hex){
  return new THREE.MeshBasicMaterial({color:new THREE.Color(hex),
    side:THREE.DoubleSide});
}
/* low-poly charge glow orb (classic SPH is 468 tris — too much) */
function k3ChargeGlow(parent,x,y,z,color){
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,10,7),
    new THREE.MeshStandardMaterial({color:new THREE.Color(color),
      roughness:.35,emissive:new THREE.Color(color),
      emissiveIntensity:2.6,transparent:true,opacity:.95,
      side:THREE.DoubleSide}));
  m.position.set(x,y,z);m.visible=false;m.castShadow=false;
  parent.add(m);return m;
}
function k3CountTris(group){
  let tris=0,meshes=0;
  group.traverse(o=>{
    if(o.isMesh&&o.geometry){
      meshes++;
      const g=o.geometry;
      tris+=(g.index?g.index.count:g.attributes.position.count)/3;
    }
  });
  return{tris:Math.round(tris),meshes};
}
function k3Finish(R){
  const c=k3CountTris(R.group);
  R.triCount=c.tris;R.meshCount=c.meshes;
  K3_TRI_COUNTS[R.kind]=c.tris;
  return R;
}

/* ---------- shared body parts ---------- */
/* Eyes with pupils (or solid), angry brows and/or eyelids.
   opts: x,y,z,r, eyeMat, pupil, socketMat, parts (collector for
   lids/brows in head space), lidMat, lid (0..1 coverage),
   browMat, halo (colour or null), xColor (dizzy X colour) */
function k3Eyes(head,R,opts){
  const eyeGroups=R.eyeGroups||(R.eyeGroups=[]);
  const eyeHalos=R.eyeHalos||(R.eyeHalos=[]);
  const eyeXs=new THREE.Group();eyeXs.visible=false;head.add(eyeXs);
  const r=opts.r;
  for(const sx of[-1,1]){
    const eye=new THREE.Group();
    eye.position.set(sx*opts.x,opts.y,opts.z);
    eye.rotation.y=sx*(opts.yaw==null?.42:opts.yaw);
    head.add(eye);eyeGroups.push(eye);
    if(opts.socketMat){
      const socket=new THREE.Mesh(k3Blob(r*1.14,r*1.06,r*.6,0,0,-r*.12),
        opts.socketMat);
      socket.castShadow=false;eye.add(socket);
    }
    const ball=new THREE.Mesh(new THREE.SphereGeometry(1,10,7),opts.eyeMat);
    ball.scale.set(r,r*(opts.tall||1),r*.62);
    ball.position.z=r*.26;ball.castShadow=false;eye.add(ball);
    if(opts.pupil){
      const pupil=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),
        K3_PUPIL_MAT);
      pupil.scale.set(r*.34,r*.52,r*.3);
      pupil.position.set(sx*-r*.13,-r*.08,r*.8);
      eye.add(pupil);
      const glint=new THREE.Mesh(new THREE.SphereGeometry(1,6,5),
        K3_GLINT_MAT);
      glint.scale.setScalar(r*.16);
      glint.position.set(sx*-r*.36,r*.3,r*.86);
      eye.add(glint);
    }
    if(opts.halo){
      const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,
        color:new THREE.Color(opts.halo),transparent:true,opacity:.1,
        depthWrite:false,blending:THREE.AdditiveBlending}));
      halo.scale.set(r*3.4,r*2.9,1);halo.position.set(0,0,r*.5);
      eye.add(halo);eyeHalos.push(halo);
    }
    /* eyelid: one wide cap spanning the FULL eye width edge to
       edge, angry slant (inner side lower) */
    if(opts.lidMat&&opts.parts){
      const cover=opts.lid==null?.5:opts.lid;
      opts.parts.add(opts.lidMat,k3Blob(r*1.3,r*.62,r*.78,
        sx*opts.x,opts.y+r*(1.05-cover*.85),opts.z+r*.42,
        .3,sx*-.3,sx*.34,1));
      if(opts.lidRimMat) /* dark rim line across the whole lid */
        opts.parts.add(opts.lidRimMat,k3Box(r*2.5,r*.2,r*.24,
          sx*opts.x,opts.y+r*(.72-cover*.85),opts.z+r*.88,
          .15,sx*-.3,sx*.34));
    }
    /* angry brow: low, steep, covering the top half of the eye */
    if(opts.browMat&&opts.parts){
      opts.parts.add(opts.browMat,k3Blob(r*1.45,r*.42,r*.75,
        sx*opts.x,opts.y+r*(opts.browY==null?1.0:opts.browY),
        opts.z+r*.5,.32,sx*-.22,sx*.48,1));
    }
    for(const rz of[-.72,.72]){
      const bar=new THREE.Mesh(new THREE.BoxGeometry(r*2,r*.42,r*.24),
        k3BasicMat(opts.xColor||'#263238'));
      bar.position.set(sx*opts.x,opts.y,opts.z+r*1.05);
      bar.rotation.z=rz;eyeXs.add(bar);
    }
  }
  head.userData.eyeXs=eyeXs;
  return eyeXs;
}
/* upper teeth: corner fangs + inner row, into a collector */
function k3UpperTeeth(parts,mat,fangX,fangY,fangZ,fangH,rows){
  for(const sx of[-1,1]){
    if(fangH)parts.add(mat,k3Claw(fangH*.3,fangH,
      sx*fangX,fangY,fangZ,Math.PI+.1,0,sx*.08));
    for(const t of rows)
      parts.add(mat,k3Claw(2.7,t[2],sx*t[0],fangY+5,t[1],
        Math.PI+.12,0,sx*.1));
  }
}
/* hinged lower jaw: loft + chin + tongue + up-teeth.
   opts: x,y,z (hinge), w (half width), len, skinMat, chinMat,
   tongueMat (null = dark mouth floor), teethMat, tuskMat/tusks */
function k3Jaw(head,opts){
  const jaw=new THREE.Group();
  jaw.position.set(opts.x||0,opts.y,opts.z);
  head.add(jaw);
  const w=opts.w,L=opts.len,parts=k3Parts();
  parts.add(opts.skinMat,k3Loft([
    [0,0,-L*.18,w*.82,w*.44],[0,-3,L*.1,w,w*.47],
    [0,-6,L*.36,w*.94,w*.42],[0,-8,L*.62,w*.8,w*.36],
    [0,-9,L*.84,w*.6,w*.3],[0,-9,L,w*.4,w*.22]
  ],12,{ridge:.024,ridgeN:10,
    shape:(th)=>{const si=Math.sin(th);return[1,si>0?1-si*.35:1];}}));
  parts.add(opts.chinMat||opts.skinMat,
    k3Blob(w*.72,w*.34,w*.46,0,-11,L*.84,-.1,0,0,1));
  parts.build(jaw);
  const inner=k3Parts();
  inner.add(opts.tongueMat||opts.skinMat,
    k3Blob(w*.4,4.5,L*.36,0,-2,L*.55,-.08,0,0,1));
  if(opts.teethMat){
    for(const sx of[-1,1]){
      const rows=[[.42,.72,6.5],[.56,.52,6],[.66,.32,5.5],[.7,.14,5]];
      for(const t of rows)
        inner.add(opts.teethMat,k3Claw(2.4,t[2],
          sx*w*t[0],-3,L*t[1],-.1,0,sx*-.08));
    }
    for(const dx of[-.2,.2])
      inner.add(opts.teethMat,k3Claw(2.2,6,dx*w,-4,L*.88,-.12,0,0));
  }
  if(opts.tusks){ /* Gamera: big tusks curving up beside the beak */
    for(const sx of[-1,1]){
      inner.add(opts.tuskMat,k3Tube(
        [sx*w*.72,-12,L*.62],[sx*w*.88,8,L*.74],5.4,3.6,7));
      inner.add(opts.tuskMat,k3Tube(
        [sx*w*.88,8,L*.74],[sx*w*.92,27,L*.76],3.6,1,7));
    }
  }
  inner.build(jaw,false);
  return jaw;
}
/* biped leg: hip -> knee -> foot, big thigh, clawed foot.
   opts: x,y,z, thighR, shinR, thighLen, shinLen, skinMat,
   footMat, clawMat, clawN, footStyle ('claw'|'box'|'toes'),
   decorate(hip,knee,foot,sx) */
function k3Leg(parent,sx,opts){
  const hip=new THREE.Group();
  hip.position.set(sx*opts.x,opts.y,opts.z||0);
  parent.add(hip);
  const tR=opts.thighR,sR=opts.shinR;
  const tL=opts.thighLen||27,sL=opts.shinLen||25;
  const hp=k3Parts();
  hp.add(opts.skinMat,k3Loft([
    [0,12,0,tR,tR*.94],[sx*4,-tL*.35,3,tR*.96,tR*.9],
    [sx*5,-tL+2,5,tR*.68,tR*.68]
  ],12,{ridge:opts.ridge==null?.03:opts.ridge,ridgeN:10}));
  hp.build(hip);
  const knee=new THREE.Group();
  knee.position.set(sx*5,-tL,5);hip.add(knee);
  const kp=k3Parts();
  kp.add(opts.skinMat,k3Loft([
    [0,6,0,sR,sR*.96],[sx*1,-sL*.5,-1,sR*.88,sR*.88],
    [sx*1,-sL+1,-3,sR*.72,sR*.76]
  ],12,{ridge:opts.ridge==null?.03:opts.ridge,ridgeN:9}));
  kp.build(knee);
  const foot=new THREE.Group();
  foot.position.set(sx*1,-sL,-3);knee.add(foot);
  const fp=k3Parts();
  if(opts.footStyle==='box'){
    fp.add(opts.footMat,k3Box(tR*1.3,16,tR*1.75,0,1,14,-.04,0,0));
    fp.add(opts.footMat,k3Box(tR*1.14,9,tR*.86,0,11,6));
  }else{
    fp.add(opts.footMat,k3Blob(tR*.74,11,tR,0,2,14,-.08,0,0,1));
  }
  const clawN=opts.clawN==null?3:opts.clawN;
  for(let i=0;i<clawN;i++){
    const dx=clawN===1?0:(i/(clawN-1)-.5)*tR*1.05;
    if(opts.footStyle==='toes') /* Kong: tan toes, no claws */
      fp.add(opts.clawMat,k3Blob(7,6,11,dx,0,34,.15,0,0,1));
    else
      fp.add(opts.clawMat,k3Claw(8.5,29,dx,0,tR*1.18,
        Math.PI/2+.14,0,dx*-.012,1.3,1,.85));
  }
  fp.build(foot);
  if(opts.decorate)opts.decorate(hip,knee,foot,sx);
  return{hip,knee,foot};
}
/* arm: shoulder -> elbow -> hand.
   opts: x,y,z, upperR, foreR, upperLen, foreLen, skinMat,
   handMat, clawMat, handStyle ('fist'|'claw'|'missile'|'knuckle'),
   decorate(shoulder,elbow,hand,sx) */
function k3Arm(parent,sx,opts){
  const shoulder=new THREE.Group();
  shoulder.position.set(sx*opts.x,opts.y,opts.z||0);
  parent.add(shoulder);
  const uR=opts.upperR,fR=opts.foreR;
  const uL=opts.upperLen||16,fL=opts.foreLen||14;
  const sp=k3Parts();
  sp.add(opts.skinMat,k3Loft([
    [0,6,0,uR,uR],[sx*4,-uL*.5,2,uR*.88,uR*.88],
    [sx*6,-uL+1,4,uR*.7,uR*.7]
  ],12,{ridge:opts.ridge==null?.03:opts.ridge,ridgeN:9}));
  sp.build(shoulder);
  const elbow=new THREE.Group();
  elbow.position.set(sx*6,-uL,4);shoulder.add(elbow);
  const ep=k3Parts();
  ep.add(opts.skinMat,k3Loft([
    [0,3,0,fR,fR],[sx*1,-fL*.5,3,fR*.9,fR*.9],
    [sx*2,-fL+1,6,fR*.8,fR*.8]
  ],12,{ridge:opts.ridge==null?.03:opts.ridge,ridgeN:9}));
  ep.build(elbow);
  const hand=new THREE.Group();
  hand.position.set(sx*2,-fL,7);elbow.add(hand);
  const hp=k3Parts(),hs=opts.handStyle||'fist';
  if(hs==='missile'){
    hp.add(opts.handMat,k3Box(24,16,24,0,-2,2,.2,0,0));
    for(const dx of[-8.5,0,8.5]){
      hp.add(opts.skinMat,k3Cyl(4.6,5.4,15,dx,-13,7,.55,0,dx*-.02,8));
      hp.add(opts.clawMat,k3Claw(4.4,15,dx,-19,11,Math.PI+.55,0,dx*-.02));
    }
    hp.add(opts.skinMat,k3Cyl(4.2,5,13,sx*-13,-9,6,.4,0,sx*.7,8));
    hp.add(opts.clawMat,k3Claw(4,13,sx*-17,-14,9,Math.PI+.4,0,sx*.7));
  }else if(hs==='knuckle'){ /* Kong: huge fist, tan knuckle row */
    hp.add(opts.handMat,k3Blob(fR*1.25,fR*1.05,fR*1.35,0,-4,4,.3,0,0,1));
    for(const dx of[-.95,-.32,.32,.95])
      hp.add(opts.clawMat,k3Blob(fR*.42,fR*.38,fR*.44,
        dx*fR,-fR*.72,fR*.92,.4,0,0,1));
    hp.add(opts.clawMat,k3Blob(fR*.4,fR*.55,fR*.42,
      sx*-fR*1.05,-fR*.3,fR*.55,.3,0,sx*.5,1)); /* thumb */
  }else if(hs==='claw'){ /* open claw hand (Gamera/Mothra) */
    hp.add(opts.handMat,k3Blob(fR*.95,fR*.8,fR*1.05,0,-3,4,.3,0,0,1));
    for(const dx of[-.62,0,.62])
      hp.add(opts.clawMat,k3Claw(3.6,opts.clawLen||15,
        dx*fR,-fR*.55,fR*.85,Math.PI/2+.75,0,dx*-.25));
  }else{ /* clenched fist, short claw tips under knuckles */
    hp.add(opts.handMat,k3Blob(13,11.5,13,0,-3,3,.35,0,0,1));
    for(const dx of[-7.5,0,7.5]){
      hp.add(opts.handMat,k3Blob(5.6,5.2,5.6,dx,-7.5,10.5,.4,0,0));
      if(opts.clawMat)
        hp.add(opts.clawMat,k3Claw(3,9,dx,-10,11,Math.PI/2+.95,0,dx*-.02));
    }
    hp.add(opts.handMat,k3Blob(5,6.5,5.5,sx*-10.5,-4,8,.3,0,sx*.5));
  }
  hp.build(hand);
  if(opts.decorate)opts.decorate(shoulder,elbow,hand,sx);
  return{shoulder,elbow,hand};
}
/* chained tail: segments wave independently.
   opts: x,y,z, segs:[[len,r0,r1,drop,rise],...], skinMat,
   decorate(segGroup,index,len,r0,r1,rise), splay (rotation.y) */
function k3Tail(parent,opts){
  const root=new THREE.Group();
  root.position.set(opts.x||0,opts.y,opts.z);
  if(opts.splay)root.rotation.y=opts.splay;
  parent.add(root);
  const groups=[root];
  let cur=root;
  opts.segs.forEach((s,i)=>{
    const[len,r0,r1,drop,rise]=s;
    const g=new THREE.Group();
    if(i>0){
      const prev=opts.segs[i-1];
      g.position.set(0,prev[4],-prev[0]+6);
      cur.add(g);groups.push(g);
    }else cur.add(g);
    const parts=k3Parts();
    parts.add(opts.skinMat,k3Loft([
      [0,2,8,r0,r0*.94],
      [0,drop*.4,-len*.36,r0+(r1-r0)*.36,(r0+(r1-r0)*.36)*.94],
      [0,drop,-len*.7,r0+(r1-r0)*.7,(r0+(r1-r0)*.7)*.94],
      [0,rise,-len,r1,r1*.92]
    ],12,{ridge:opts.ridge==null?.032:opts.ridge,ridgeN:10,
      ripple:.014,rippleN:18}));
    parts.build(g);
    if(opts.decorate)opts.decorate(g,i,len,r0,r1,rise);
    cur=g;
  });
  return{root,groups,baseY:opts.splay||0};
}
/* dorsal plate row into a collector */
function k3PlateRow(parts,mat,plates,thick,tilt){
  plates.forEach((c,i)=>parts.add(mat,
    k3Xform(k3Plate(c[2],c[3],thick||12),0,c[0],c[1],
      tilt==null?-.25:tilt,(i%2?1:-1)*.12,0)));
}

/* ---------- GODZILLA (approved sheet) ---------- */
function buildGodzilla3D(colourHex){
  const pal=k3Palette(colourHex,'godzilla');
  const skinMat=k3Mat(pal.main,.85),
    darkMat=k3Mat(pal.dark,.9),
    bellyMat=k3Mat('#c9c2b2',.92), /* cream belly accent, fixed */
    teethMat=k3Mat('#fff6e0',.35),clawMat=k3Mat('#efe3c2',.45),
    mouthMat=k3Mat('#6e1420',.95,
      {emissive:new THREE.Color('#38060e'),emissiveIntensity:.7}),
    tongueMat=k3Mat('#c94a63',.6);
  /* whitish-blue fins; 3 mats so the glow pulses head->tail */
  const crystalMats=[0,1,2].map(()=>k3DynMat('#a8ecf6',.24,{
    metalness:.05,emissive:new THREE.Color('#2fc8e8'),
    emissiveIntensity:.34}));
  const eyeMat=k3EyeMat('#fff3a6','#ffe97a',.35); /* light yellow */
  const group=new THREE.Group(),body=new THREE.Group();group.add(body);
  const R={group,body,kind:'godzilla',model3d:true,proto3d:true,
    heads:[],wings:[],crystalMats,finMat:crystalMats[1],eyeMat,
    mouthY:146,stompSide:1,_prevStomp:0,basePitch:0};
  /* torso hunched a little forward: spine leans, back slopes
     in one line into the tail */
  const bp=k3Parts();
  bp.add(skinMat,k3Loft([
    [0,28,-3,30,27],[0,44,-2,50,42],[0,62,3,59,49],[0,82,9,60,50],
    [0,101,12,57,47],[0,118,14,51,42],[0,132,17,43,36],
    [0,144,25,34,29],[0,154,31,24,22]
  ],14,{ridge:.03,ridgeN:12,ripple:.012,rippleN:26,
    shape:(th)=>{const si=Math.sin(th);
      return[1,si<0?1+si*.05:1+si*.07];}}));
  bp.add(bellyMat,k3Blob(38,47,22,0,82,40,-.18,0,0,1));
  for(const sx of[-1,1]){
    bp.add(skinMat,k3Blob(21,24,22,sx*48,102,12,0,0,sx*.25,1));
    bp.add(skinMat,k3Blob(30,32,30,sx*44,54,-3,0,0,sx*.2,1));
    [[130,-14],[114,-22],[98,-29],[80,-33],[60,-35],[42,-29]]
      .forEach((c,i)=>bp.add(darkMat,k3Blob(11,13,9,
        sx*(17+(i%2)*7),c[0],c[1],-.5,sx*.4,sx*.5)));
  }
  /* fin row BEGINS BEHIND THE HEAD, low on the neck */
  k3PlateRow(bp,crystalMats[1],
    [[140,-14,24,36],[120,-26,34,54],[100,-33,40,63],
     [79,-36,42,64],[58,-36,37,54],[40,-30,30,42]],13,-.22);
  bp.build(body);
  const tail=k3Tail(body,{y:54,z:-34,skinMat,
    segs:[[62,37,29,-3,0],[56,28,20,2,16],[50,19,9,20,48]],
    decorate:(g,i,len,r0,r1,rise)=>{
      const sizes=[[[30,46],[27,41]],[[22,33],[19,28]],[[14,20],[11,15]]][i];
      const parts=k3Parts();
      sizes.forEach((s,j)=>{
        const u=(j+.5)/sizes.length;
        const y=2+(rise-2)*u+(r0+(r1-r0)*u)*.82;
        parts.add(crystalMats[2],k3Xform(k3Plate(s[0],s[1],11),
          0,y-13,-len*u,-.42,(j%2?1:-1)*.12,0));
      });
      parts.build(g);
    }});
  R.tail=tail.root;R.tailGroups=tail.groups;R._tails=[tail];
  const legL=k3Leg(body,-1,{x:36,y:60,z:2,thighR:36,shinR:24,
    skinMat,footMat:darkMat,clawMat});
  const legR=k3Leg(body,1,{x:36,y:60,z:2,thighR:36,shinR:24,
    skinMat,footMat:darkMat,clawMat});
  R.legL=legL.hip;R.legR=legR.hip;R.kneeL=legL.knee;R.kneeR=legR.knee;
  R.footL=legL.foot;R.footR=legR.foot;
  /* short low arms, clenched fists beside the belly */
  const armL=k3Arm(body,-1,{x:50,y:98,z:20,upperR:16,foreR:11.5,
    upperLen:15,foreLen:13,skinMat,handMat:darkMat,clawMat});
  const armR=k3Arm(body,1,{x:50,y:98,z:20,upperR:16,foreR:11.5,
    upperLen:15,foreLen:13,skinMat,handMat:darkMat,clawMat});
  R.armL=armL.shoulder;R.armR=armR.shoulder;
  R.elbowL=armL.elbow;R.elbowR=armR.elbow;
  /* head: puffy cheeks, broad blunt muzzle, no fin on top */
  const head=new THREE.Group();head.position.set(0,156,35);body.add(head);
  R.heads.push(head);R.head=head;R.headBaseY=156;
  const hp=k3Parts();
  hp.add(skinMat,k3Loft([
    [0,6,-34,30,30],[0,10,-20,47,44],[0,9,-4,54,47],[0,4,12,53,42],
    [0,-1,25,47,36],[0,-3,36,40,29],[0,-4,45,32,23]
  ],14,{ridge:.024,ridgeN:12,
    shape:(th,i)=>{const si=Math.sin(th),co=Math.cos(th);
      let ma=1,mb=1;
      if(si>0)mb=1-si*.12;
      if(i>=2&&i<=4)ma=1+Math.abs(co)*.08;
      if(si<0&&i>=4)mb=1+si*.22;
      return[ma,mb];}}));
  for(const sx of[-1,1]){
    hp.add(skinMat,k3Blob(25,23,25,sx*37,-4,20,0,sx*-.35,sx*.15,1));
    hp.add(skinMat,k3Blob(22,17,21,sx*36,-17,16,.15,sx*-.3,sx*.2,1));
    hp.add(skinMat,k3Blob(10,6,10,sx*13,7,47,.35,sx*-.2,0,1));
    hp.add(k3BasicMat('#14171c'),k3Blob(4,2.6,3.2,sx*11,9,55,.7,0,0));
  }
  hp.add(skinMat,k3Blob(38,25,25,0,-6,38,-.06,0,0,1));
  hp.add(skinMat,k3Blob(21,13,19,0,10,33,.3,0,0,1));
  hp.add(darkMat,k3Blob(13,6.5,10,0,23,27,.45,0,0,1));
  for(const dx of[-17,0,17])
    hp.add(darkMat,k3Blob(4.5,8,11,dx,29,13,-.5,0,dx*-.012));
  k3Eyes(head,R,{x:30,y:9,z:32,r:12.5,eyeMat,pupil:true,
    socketMat:darkMat,parts:hp,browMat:darkMat,browY:.95,
    halo:'#fff2a8'});
  /* mouth line + cavity + teeth (2 corner fangs show at idle) */
  const ml=k3BasicMat('#1c2129');
  hp.add(ml,k3Blob(28,1.9,6,0,-28,49,.35,0,0,1));
  for(const sx of[-1,1])
    hp.add(ml,k3Blob(17,1.8,4.5,sx*35,-25,32,.2,sx*.65,sx*-.12,1));
  hp.add(mouthMat,k3Blob(29,9,27,0,-19,24,.15,0,0,1));
  k3UpperTeeth(hp,teethMat,25,-26,45,14,
    [[16,40,8],[21,31,8],[24,21,7],[25,12,6]]);
  for(const dx of[-9,0,9])
    hp.add(teethMat,k3Claw(2.5,7,dx,-25,52,Math.PI+.15,0,0));
  hp.build(head,false);
  R.jaw=k3Jaw(head,{y:-15,z:-8,w:36,len:60,skinMat,
    tongueMat,teethMat});
  R.chargeGlow=k3ChargeGlow(head,0,-16,60,'#7fe3ff');
  R.mouth={open:R.jaw,smile:R.jaw};
  return k3Finish(R);
}

/* ---------- GHIDORAH (approved sheet: 45-degree lean) ---------- */
function buildGhidorah3D(colourHex){
  const pal=k3Palette(colourHex,'ghidorah');
  const skinMat=k3Mat(pal.main,.78),
    darkMat=k3Mat(pal.dark,.85),
    lightMat=k3Mat(pal.light,.72),
    bellyMat=k3Mat('#efdfae',.85),
    /* v1.18.4/v1.18.5: wings ALL yellow, LIGHTER than the body —
       pale-yellow membrane, slightly deeper yellow bones, FIXED
       in every chosen colour so they can never go dark/black */
    membraneMat=k3Mat('#f7e184',.62,0,
      {emissive:new THREE.Color('#8a6a12'),emissiveIntensity:.18}),
    wingBoneMat=k3Mat('#f0d26e',.66,0,
      {emissive:new THREE.Color('#7a5c0e'),emissiveIntensity:.14}),
    hornMat=k3Mat('#e8d49c',.5),teethMat=k3Mat('#fff6e0',.35),
    clawMat=k3Mat('#f0e2ba',.45),
    mouthMat=k3Mat('#6e1420',.95,
      {emissive:new THREE.Color('#38060e'),emissiveIntensity:.7}),
    tongueMat=k3Mat('#c94a63',.6);
  const eyeMat=k3EyeMat('#ffb52e','#ff9500',.4);
  const group=new THREE.Group(),body=new THREE.Group();group.add(body);
  const R={group,body,kind:'ghidorah',model3d:true,proto3d:true,
    heads:[],necks:[],wings:[],armL:null,armR:null,eyeMat,
    mouthY:170,stompSide:1,_prevStomp:0,basePitch:0,upperPitch:.74};
  /* upper body pitched forward ~45 degrees around the hips;
     legs and tails stay in body space (feet flat, tails trail) */
  const upper=new THREE.Group();upper.position.set(0,62,0);
  upper.rotation.x=R.upperPitch;body.add(upper);R.upper=upper;
  const inner=new THREE.Group();inner.position.y=-62;upper.add(inner);
  const bp=k3Parts();
  bp.add(skinMat,k3Loft([
    [0,28,-4,29,26],[0,44,-3,48,40],[0,62,1,57,47],[0,82,6,58,48],
    [0,101,9,55,45],[0,118,11,49,40],[0,132,13,41,34],
    [0,144,16,32,27],[0,152,19,23,20]
  ],12,{ridge:.034,ridgeN:12,ripple:.014,rippleN:26,
    shape:(th)=>{const si=Math.sin(th);
      return[1,si<0?1+si*.05:1+si*.06];}}));
  [[52,38,29],[70,45,32],[88,48,33],[106,47,31],[122,42,27]]
    .forEach(c=>bp.add(bellyMat,k3Blob(c[2],10.5,15,0,c[0],c[1],
      -.16,0,0,1)));
  for(const sx of[-1,1]){
    bp.add(skinMat,k3Blob(22,25,23,sx*45,116,6,0,0,sx*.3,1));
    bp.add(skinMat,k3Blob(29,31,29,sx*43,54,-3,0,0,sx*.2,1));
    [[128,-16],[112,-24],[96,-30],[78,-34],[60,-35],[44,-30]]
      .forEach((c,i)=>bp.add(darkMat,k3Blob(11,13,9,
        sx*(16+(i%2)*7),c[0],c[1],-.5,sx*.4,sx*.5)));
  }
  [[140,-12,15],[122,-24,19],[104,-31,21],[86,-35,21],[68,-36,18],
   [50,-33,15]].forEach(c=>bp.add(hornMat,
    k3Claw(5.5,c[2],0,c[0],c[1],-.55,0,0)));
  bp.build(inner);
  const legL=k3Leg(body,-1,{x:35,y:60,z:2,thighR:35,shinR:23,
    skinMat,footMat:darkMat,clawMat});
  const legR=k3Leg(body,1,{x:35,y:60,z:2,thighR:35,shinR:23,
    skinMat,footMat:darkMat,clawMat});
  R.legL=legL.hip;R.legR=legR.hip;R.kneeL=legL.knee;R.kneeR=legR.knee;
  R.footL=legL.foot;R.footR=legR.foot;
  /* exactly 2 tails, splayed, spiked club tips */
  const mkTail=sx=>k3Tail(body,{x:sx*19,y:52,z:-34,splay:sx*-.34,
    skinMat,segs:[[58,30,22,-4,0],[52,21,14,0,10],[40,13,8,10,22]],
    decorate:(g,i,len,r0,r1,rise)=>{
      const parts=k3Parts();
      for(let j=0;j<3;j++){
        const u=(j+.5)/3;
        const y=2+(rise-2)*u+(r0+(r1-r0)*u)*.8;
        parts.add(hornMat,k3Claw(4.6,17-u*6,0,y-6,-len*u,-.5,0,0));
      }
      if(i===2){
        parts.add(darkMat,k3Blob(13,12,15,0,24,-42,0,0,0,1));
        for(let j=0;j<7;j++){
          const th=j/7*Math.PI*2;
          parts.add(hornMat,k3Claw(3.8,17,Math.cos(th)*10,
            24+Math.sin(th)*9,-44,Math.PI/2+Math.sin(th)*.7,0,
            -Math.cos(th)*.7));
        }
        parts.add(hornMat,k3Claw(4.2,20,0,26,-56,Math.PI/2+.25,0,0));
      }
      parts.build(g);
    }});
  const tailL=mkTail(-1),tailR=mkTail(1);
  R.tail=tailL.root;R.tail2=tailR.root;R._tails=[tailL,tailR];
  /* huge bat wings swept back — all lighter yellow (v1.18.4) */
  function buildWing(sx){
    const wing=new THREE.Group();
    wing.position.set(sx*38,130,-16);inner.add(wing);
    const P={A:[0,16,-2],B:[sx*88,70,-10],C:[sx*176,48,-28],
      D:[sx*150,-26,-34],E:[sx*104,-58,-32],F:[sx*54,-66,-26],
      G:[sx*4,-40,-12],mCD:[sx*142,0,-33],mDE:[sx*118,-34,-34],
      mEF:[sx*74,-52,-30],mFG:[sx*26,-48,-20]};
    const tris=[['A','B','G'],['B','C','mCD'],['B','mCD','D'],
      ['B','D','mDE'],['B','mDE','E'],['B','E','mEF'],
      ['B','mEF','F'],['B','F','mFG'],['B','mFG','G']];
    const pos=[],idx=[],keys=Object.keys(P),ki={};
    keys.forEach((k,i)=>{ki[k]=i;pos.push(P[k][0],P[k][1],P[k][2]);});
    for(const t of tris){
      if(sx>0)idx.push(ki[t[0]],ki[t[1]],ki[t[2]]);
      else idx.push(ki[t[0]],ki[t[2]],ki[t[1]]);
    }
    const memGeo=new THREE.BufferGeometry();
    memGeo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    memGeo.setIndex(idx);memGeo.computeVertexNormals();
    k3Paint(memGeo,.96,.08);
    const parts=k3Parts();
    parts.add(membraneMat,memGeo);
    parts.add(wingBoneMat,k3Tube(P.A,P.B,11,7.5,7));
    parts.add(wingBoneMat,k3Tube(P.B,P.C,7,3,6));
    parts.add(wingBoneMat,k3Tube(P.B,P.D,4.6,2.2,6));
    parts.add(wingBoneMat,k3Tube(P.B,P.E,4.2,2,6));
    parts.add(wingBoneMat,k3Tube(P.B,P.F,3.8,1.8,6));
    parts.add(wingBoneMat,k3Tube(P.A,P.G,8,6,7));
    parts.add(wingBoneMat,k3Blob(17,20,16,sx*4,4,-4,0,0,sx*.4,1));
    parts.add(wingBoneMat,k3Claw(4.6,20,P.B[0],P.B[1]+4,P.B[2]+4,.7,0,sx*-.5));
    parts.build(wing);
    wing.rotation.z=sx*.1;wing.rotation.y=sx*-.22;
    const ref={g:wing,sx,baseZ:sx*.1,baseY:sx*-.22};
    R.wings.push(ref);return ref;
  }
  buildWing(-1);buildWing(1);
  /* one dragon head, shared by all three necks */
  function buildHead(scale){
    const head=new THREE.Group();head.scale.setScalar(scale);
    const hp=k3Parts();
    hp.add(skinMat,k3Loft([
      [0,4,-30,25,24],[0,8,-16,37,35],[0,7,-2,42,37],[0,3,12,41,33],
      [0,-1,24,36,28],[0,-3,34,29,22],[0,-4,42,22,17]
    ],12,{ridge:.026,ridgeN:11,
      shape:(th,i)=>{const si=Math.sin(th),co=Math.cos(th);
        let ma=1,mb=1;
        if(si>0)mb=1-si*.1;
        if(i>=2&&i<=4)ma=1+Math.abs(co)*.07;
        if(si<0&&i>=4)mb=1+si*.2;
        return[ma,mb];}}));
    for(const sx of[-1,1]){
      hp.add(lightMat,k3Blob(19,18,20,sx*29,-3,16,0,sx*-.35,sx*.15,1));
      hp.add(lightMat,k3Blob(17,13,17,sx*28,-14,13,.15,sx*-.3,sx*.2,1));
      hp.add(lightMat,k3Blob(8,5,8,sx*10,5,40,.35,sx*-.2,0,1));
      hp.add(k3BasicMat('#2a1c04'),k3Blob(3.2,2.1,2.6,sx*8.5,6.5,46,.7,0,0));
      /* large swept-back horns + cheek/jaw spikes */
      hp.add(hornMat,k3Loft([
        [sx*16,20,-4,9.5,9],[sx*24,36,-18,7.5,7],
        [sx*29,44,-32,5,4.6],[sx*32,52,-46,2.2,2]
      ],8,{ripple:.05,rippleN:22}));
      hp.add(hornMat,k3Claw(4.6,22,sx*33,-2,-16,-1.15,0,sx*.55));
      hp.add(hornMat,k3Claw(3.8,17,sx*30,-13,-8,-1.3,0,sx*.4));
    }
    hp.add(lightMat,k3Blob(29,19,21,0,-5,35,-.06,0,0,1));
    hp.add(lightMat,k3Blob(16,10,15,0,8,27,.3,0,0,1));
    hp.add(darkMat,k3Blob(10,5.5,8,0,17,21,.45,0,0,1));
    for(const dx of[-11,0,11])
      hp.add(hornMat,k3Claw(4.4,dx===0?26:20,dx,24,-14,-.5,0,dx*-.02));
    /* eyelids covering the upper eyes edge to edge + brows */
    k3Eyes(head,R,{x:24,y:6,z:26,r:11.5,eyeMat,pupil:true,
      socketMat:darkMat,parts:hp,lidMat:darkMat,lid:.45,
      lidRimMat:k3BasicMat('#6b4d08'),browMat:darkMat,browY:1.25,
      halo:'#ffc44d',xColor:'#263238'});
    hp.add(mouthMat,k3Blob(23,8,22,0,-15,20,.15,0,0,1));
    k3UpperTeeth(hp,teethMat,19,-20,38,15,
      [[12,34,8],[16,26,8],[18,17,7],[19,9,6]]);
    for(const dx of[-7,0,7])
      hp.add(teethMat,k3Claw(2.3,7,dx,-20,44,Math.PI+.15,0,0));
    hp.build(head,false);
    const jaw=k3Jaw(head,{y:-12,z:-6,w:29,len:51,skinMat,
      chinMat:lightMat,tongueMat,teethMat});
    const jp=k3Parts();
    jp.add(hornMat,k3Claw(3.6,16,0,-16,34,2.5,0,0)); /* chin spike */
    jp.build(jaw,false);
    head.userData.jaw=jaw;
    head.userData.chargeGlow=k3ChargeGlow(head,0,-13,52,'#ffe14d');
    return head;
  }
  function buildNeck(sx,scale,height){
    const neck=new THREE.Group();
    neck.position.set(sx*36,132,8);
    neck.rotation.z=sx*-.42;
    neck.rotation.x=-.48; /* counter the lean: heads face forward */
    inner.add(neck);
    const h=height,np=k3Parts();
    np.add(skinMat,k3Loft([
      [0,-14,-4,27,25],[0,h*.22,-1,24,22],[0,h*.52,2,21,19],
      [0,h*.8,5,18.5,17],[0,h,7,17,15.5]
    ],12,{ridge:.03,ridgeN:10,ripple:.05,rippleN:30}));
    for(let i=0;i<5;i++){
      const u=i/4;
      np.add(bellyMat,k3Blob(19-u*4.5,7.5,9,0,h*.08+u*h*.78,14+u*4,
        -.12,0,0,1));
    }
    for(let i=0;i<4;i++){
      const u=i/3;
      np.add(hornMat,k3Claw(4.4,18-u*5,0,h*.16+u*h*.72,-17+u*3,-.55,0,0));
    }
    np.build(neck);
    const head=buildHead(scale);
    head.position.set(0,h+16,9);
    head.rotation.z=sx*.2;head.rotation.y=sx*-.14;
    neck.add(head);
    head.userData.base={neckZ:sx*-.42,neckX:-.48,headZ:sx*.2,
      headY:sx*-.14,sx,ph:sx*2.1+(sx===0?1:0)};
    R.necks.push(neck);R.heads.push(head);
    return head;
  }
  buildNeck(-1,.92,46);
  const centreHead=buildNeck(0,1.04,58);
  buildNeck(1,.92,46);
  R.head=centreHead;R.jaw=centreHead.userData.jaw;
  R.chargeGlow=centreHead.userData.chargeGlow;
  R.mouth={open:R.jaw,smile:R.jaw};
  return k3Finish(R);
}

/* ---------- MECHA GODZILLA (approved sheet) ---------- */
function buildMecha3D(colourHex){
  const pal=k3Palette(colourHex,'mecha');
  const steelMat=k3Mat(pal.main,.38,.28),
    lightMat=k3Mat(pal.light,.32,.25),
    midMat=k3Mat(pal.mid,.42,.3),
    darkMat=k3Mat('#4a545e',.5,.3),blackMat=k3Mat('#2e353c',.55,.3),
    tailMatA=k3Mat(pal.dark,.46,.32),tailMatB=k3Mat(pal.deep,.5,.3),
    teethMat=k3Mat('#f4f7f8',.3,.6),
    mouthMat=k3Mat('#3d0a10',.9,
      {emissive:new THREE.Color('#5c0a12'),emissiveIntensity:.8});
  const eyeMat=k3EyeMat('#ff2a1e','#ff1408',1.5); /* solid red */
  const coreMat=k3DynMat('#ff3524',.25,{metalness:.2,
    emissive:new THREE.Color('#ff1a08'),emissiveIntensity:1.2});
  const plateMats=[0,1,2].map(()=>k3DynMat('#c3ced6',.36,{
    metalness:.32,emissive:new THREE.Color('#ff2010'),
    emissiveIntensity:.02}));
  const group=new THREE.Group(),body=new THREE.Group();group.add(body);
  const R={group,body,kind:'mecha',model3d:true,proto3d:true,
    heads:[],wings:[],plateMats,finMat:plateMats[1],coreMat,
    chestMat:coreMat,eyeMat,mouthY:150,stompSide:1,_prevStomp:0,
    basePitch:0};
  const bp=k3Parts();
  bp.add(steelMat,k3Loft([
    [0,30,-3,30,27],[0,46,-2,50,42],[0,64,2,59,49],[0,84,7,60,50],
    [0,103,11,57,47],[0,120,14,51,42],[0,134,17,43,36],
    [0,146,24,34,29],[0,155,30,24,22]
  ],12,{ridge:.012,ridgeN:12,
    shape:(th)=>{const si=Math.sin(th);
      return[1,si<0?1+si*.04:1+si*.05];}}));
  for(const sx of[-1,1]){
    bp.add(midMat,k3Blob(20,23,21,sx*47,104,12,0,0,sx*.25,1));
    bp.add(midMat,k3Blob(29,31,29,sx*44,55,-3,0,0,sx*.2,1));
    bp.add(lightMat,k3Box(42,40,14,sx*26,112,54,-.1,sx*-.22,sx*.06));
    bp.add(midMat,k3Box(38,16,12,sx*27,88,56,-.14,sx*-.2,0));
    bp.add(darkMat,k3Box(6,34,10,sx*47,108,44,0,sx*-.5,0));
    for(let i=0;i<3;i++)
      bp.add(darkMat,k3Box(16,4.5,6,sx*56,96-i*11,24,.1,sx*-.85,0));
    for(const dy of[-14,14])for(const dx of[-15,15])
      bp.add(darkMat,k3Blob(2.4,2.4,2.4,sx*26+dx,112+dy,62));
    bp.add(coreMat,k3Blob(2.6,2.6,2.6,sx*38,126,60));
    /* backpack tanks + nozzles (rear view) */
    bp.add(midMat,k3Cyl(10,10,46,sx*17,98,-54,.06,0,0,10));
    bp.add(darkMat,k3Cyl(6,8,12,sx*17,72,-54,.06,0,0,9));
    bp.add(darkMat,k3Box(16,5,6,sx*17,120,-53));
  }
  bp.add(lightMat,k3Box(30,52,13,0,106,58,-.08,0,0));
  bp.add(darkMat,k3Box(34,7,10,0,134,52,-.2,0,0));
  for(let i=0;i<3;i++)
    bp.add(darkMat,k3Box(52-i*5,10,12,0,72-i*14,52-i*2,-.12,0,0));
  bp.add(midMat,k3Box(46,54,20,0,100,-42,.06,0,0));
  bp.add(midMat,k3Box(50,12,22,0,130,-42,.06,0,0));
  /* red hex chest core in dark ring housing */
  bp.add(darkMat,k3Cyl(21,21,10,0,110,63,Math.PI/2,0,0,16));
  bp.add(coreMat,k3Cyl(16.5,16.5,12,0,110,66,Math.PI/2,0,Math.PI/6,6));
  /* mech dorsal plates behind the head to the hips */
  [[146,-16,26,40],[124,-28,36,58],[102,-35,42,66],[80,-38,43,66],
   [59,-37,38,56],[41,-31,31,44]].forEach((c,i)=>{
    bp.add(darkMat,k3Box(20,16,24,0,c[0]-4,c[1]+4,-.22,0,0));
    bp.add(plateMats[i<2?0:1],k3Xform(k3Plate(c[2],c[3],17),
      0,c[0],c[1],-.22,(i%2?1:-1)*.1,0));
  });
  bp.build(body);
  /* segmented metal tail */
  const tail=k3Tail(body,{y:54,z:-36,skinMat:tailMatA,ridge:.02,
    segs:[[56,33,26,-3,0],[50,25,19,2,12],[44,18,12,12,26],
      [34,11,4,16,30]],
    decorate:(g,i,len,r0,r1,rise)=>{
      const parts=k3Parts();
      parts.add(darkMat,k3Cyl(r0*1.04,r0*1.04,9,0,1,-4,Math.PI/2,0,0,12));
      const plate=[[28,42],[23,34],[18,26],[12,17]][i];
      const y=2+(rise-2)*.5+(r0+(r1-r0)*.5)*.8;
      parts.add(plateMats[2],k3Xform(k3Plate(plate[0],plate[1],13),
        0,y-12,-len*.5,-.42,0,0));
      if(i===3)parts.add(midMat,k3Claw(5,26,0,34,-36,Math.PI/2+.5,0,0));
      parts.build(g);
      /* alternate steel tones per segment: recolour via a second
         loft skin is wasteful; ring/plate contrast carries it */
      if(i%2===1)g.traverse(o=>{
        if(o.isMesh&&o.material===tailMatA)o.material=tailMatB;});
    }});
  R.tail=tail.root;R.tailGroups=tail.groups;R._tails=[tail];
  const legDecorate=(hip,knee,foot,sx)=>{
    const hp=k3Parts();
    hp.add(lightMat,k3Box(34,40,12,sx*3,-8,30,-.08,sx*-.08,0));
    hp.add(lightMat,k3Box(36,10,30,sx*3,12,8,0,0,sx*.06));
    hp.build(hip);
    const kp=k3Parts();
    kp.add(lightMat,k3Box(28,24,12,0,2,21,-.1,0,0));
    kp.add(lightMat,k3Box(26,30,10,0,-16,18,.06,0,0));
    kp.add(coreMat,k3Blob(3.4,3.4,2.6,0,2,28));
    kp.build(knee,false);
  };
  const legL=k3Leg(body,-1,{x:36,y:60,z:2,thighR:36,shinR:24,
    skinMat:steelMat,footMat:darkMat,clawMat:teethMat,
    footStyle:'box',ridge:.015,decorate:legDecorate});
  const legR=k3Leg(body,1,{x:36,y:60,z:2,thighR:36,shinR:24,
    skinMat:steelMat,footMat:darkMat,clawMat:teethMat,
    footStyle:'box',ridge:.015,decorate:legDecorate});
  R.legL=legL.hip;R.legR=legR.hip;R.kneeL=legL.knee;R.kneeR=legR.knee;
  R.footL=legL.foot;R.footR=legR.foot;
  const armDecorate=(shoulder,elbow,hand,sx)=>{
    const sp=k3Parts();
    sp.add(lightMat,k3Blob(21,19,21,sx*6,4,0,0,0,sx*.2,1));
    sp.add(lightMat,k3Box(30,12,34,sx*6,16,0,0,0,sx*.14));
    sp.build(shoulder);
    const ep=k3Parts();
    ep.add(darkMat,k3Cyl(10,10,24,0,0,0,0,0,Math.PI/2,10));
    ep.add(steelMat,k3Box(27,30,29,sx*2,-15,4,-.1,0,sx*.05));
    ep.add(steelMat,k3Box(29,9,31,sx*2,-4,4));
    ep.build(elbow);
  };
  const armL=k3Arm(body,-1,{x:52,y:102,z:16,upperR:15,foreR:13,
    upperLen:19,foreLen:31,skinMat:midMat,handMat:darkMat,
    clawMat:teethMat,handStyle:'missile',ridge:.015,
    decorate:armDecorate});
  const armR=k3Arm(body,1,{x:52,y:102,z:16,upperR:15,foreR:13,
    upperLen:19,foreLen:31,skinMat:midMat,handMat:darkMat,
    clawMat:teethMat,handStyle:'missile',ridge:.015,
    decorate:armDecorate});
  R.armL=armL.shoulder;R.armR=armR.shoulder;
  R.elbowL=armL.elbow;R.elbowR=armR.elbow;
  /* helmet head: crest fin, ear discs, brow visor, red eyes */
  const head=new THREE.Group();head.position.set(0,158,34);body.add(head);
  R.heads.push(head);R.head=head;R.headBaseY=158;
  const hp=k3Parts();
  hp.add(steelMat,k3Loft([
    [0,6,-32,29,28],[0,10,-18,45,42],[0,9,-2,51,45],[0,4,13,50,40],
    [0,-1,26,44,34],[0,-3,37,37,27],[0,-4,46,29,21]
  ],12,{ridge:.012,ridgeN:12,
    shape:(th,i)=>{const si=Math.sin(th),co=Math.cos(th);
      let ma=1,mb=1;
      if(si>0)mb=1-si*.14;
      if(i>=2&&i<=4)ma=1+Math.abs(co)*.06;
      if(si<0&&i>=4)mb=1+si*.2;
      return[ma,mb];}}));
  hp.add(lightMat,k3Box(46,12,52,0,38,-4,.18,0,0));
  hp.add(lightMat,k3Box(58,10,30,0,30,22,.42,0,0));
  for(const sx of[-1,1]){
    hp.add(lightMat,k3Box(14,34,40,sx*44,-2,8,0,sx*-.18,sx*.08));
    hp.add(darkMat,k3Box(8,26,34,sx*50,-4,6,0,sx*-.18,0));
    hp.add(darkMat,k3Cyl(13,13,9,sx*52,12,-8,0,0,Math.PI/2,12));
    hp.add(lightMat,k3Cyl(6,6,13,sx*52,12,-8,0,0,Math.PI/2,9));
    for(let i=0;i<3;i++)
      hp.add(darkMat,k3Box(5,4,18,sx*50,-16,22-i*9,0,sx*-.3,0));
    /* brow visor low over the top half of the eyes */
    hp.add(darkMat,k3Box(38,10,20,sx*18,22,36,.38,sx*-.1,sx*-.22));
    hp.add(lightMat,k3Box(40,6,22,sx*18,29,33,.38,sx*-.1,sx*-.22));
    hp.add(lightMat,k3Blob(20,19,21,sx*34,-6,18,0,sx*-.35,sx*.12,1));
    hp.add(k3BasicMat('#14181c'),k3Blob(3.6,2.4,2.8,sx*10,7,54,.7,0,0));
  }
  hp.add(plateMats[0],k3Xform(k3Plate(34,44,13),0,36,-16,-.35,0,0));
  hp.add(lightMat,k3Blob(34,22,23,0,-7,38,-.06,0,0,1));
  hp.add(lightMat,k3Blob(19,11,17,0,9,33,.3,0,0,1));
  k3Eyes(head,R,{x:27,y:7,z:34,r:11.8,eyeMat,pupil:false,
    socketMat:blackMat,halo:'#ff4030'});
  hp.add(mouthMat,k3Blob(27,9,25,0,-18,24,.15,0,0,1));
  k3UpperTeeth(hp,teethMat,23,-25,44,17,
    [[15,39,9],[19,30,8],[22,20,7],[23,11,6]]);
  for(const dx of[-8,0,8])
    hp.add(teethMat,k3Claw(2.6,8,dx,-25,51,Math.PI+.15,0,0));
  hp.build(head,false);
  R.jaw=k3Jaw(head,{y:-14,z:-8,w:35,len:60,skinMat:lightMat,
    tongueMat:mouthMat,teethMat});
  const jp=k3Parts();
  jp.add(darkMat,k3Box(38,10,26,0,-14,42,-.1,0,0));
  jp.add(darkMat,k3Cyl(9,9,8,-33,2,-6,0,0,Math.PI/2,10));
  jp.add(darkMat,k3Cyl(9,9,8,33,2,-6,0,0,Math.PI/2,10));
  jp.build(R.jaw,false);
  R.chargeGlow=k3ChargeGlow(head,0,-16,62,'#ff5040');
  R.mouth={open:R.jaw,smile:R.jaw};
  /* sparks when down */
  const sparks=new THREE.Group();sparks.visible=false;body.add(sparks);
  [[-34,196,30],[30,204,18],[0,182,52],[-40,128,44],[42,118,40],
   [8,150,58]].forEach(p=>{
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,
      color:0xffc233,transparent:true,opacity:.95,depthWrite:false,
      blending:THREE.AdditiveBlending}));
    s.position.set(p[0],p[1],p[2]);s.scale.set(14,14,1);
    sparks.add(s);
  });
  R.sparks=sparks;
  return k3Finish(R);
}

/* ---------- GAMERA (approved sheet: olive, eyelids) ---------- */
function buildGamera3D(colourHex){
  const pal=k3Palette(colourHex,'gamera');
  const skinMat=k3Mat(pal.main,.82),
    lightMat=k3Mat(pal.light,.8),
    darkMat=k3Mat(pal.dark,.85),
    xdMat=k3Mat(pal.deep,.88),
    shellMat=k3Mat(pal.shade(-.09,-.07),.86),
    rimMat=k3Mat(pal.shade(.02,-.08),.8),
    plastronMat=k3Mat('#ecdcb4',.85),
    plastronDMat=k3Mat('#d3bf92',.85),
    ivoryMat=k3Mat('#fff6dd',.4),
    mouthMat=k3Mat('#6e1a24',.95,
      {emissive:new THREE.Color('#38060e'),emissiveIntensity:.7}),
    tongueMat=k3Mat('#e56b7f',.6);
  const plateMats=[[-.06,-.04],[-.02,-.04],[-.11,-.04],[-.04,-.04]]
    .map(v=>k3Mat(pal.shade(v[0],v[1]),.85));
  const eyeMat=k3EyeMat('#ffb300','#ff9500',.45);
  const group=new THREE.Group(),body=new THREE.Group();group.add(body);
  body.rotation.order='YXZ'; /* jet spin: yaw spin, then pitch */
  const R={group,body,kind:'gamera',model3d:true,proto3d:true,
    heads:[],wings:[],eyeMat,mouthY:152,stompSide:1,_prevStomp:0,
    basePitch:0,upperPitch:.26};
  /* leaning a bit forward: upper body pitched around the hips */
  const upper=new THREE.Group();upper.position.set(0,58,0);
  upper.rotation.x=R.upperPitch;body.add(upper);R.upper=upper;
  const inner=new THREE.Group();inner.position.y=-58;upper.add(inner);
  /* torso + cream plastron */
  const bp=k3Parts();
  bp.add(skinMat,k3Blob(54,56,50,0,98,2,0,0,0,1));
  bp.add(plastronMat,k3Blob(42,49,26,0,90,34,-.1,0,0,1));
  for(let i=0;i<4;i++)
    bp.add(plastronDMat,k3Box(60-Math.abs(i-1.5)*9,3.2,5,
      0,116-i*20,54-Math.abs(i-1.5)*4,.14,0,0));
  bp.add(plastronDMat,k3Box(3.6,80,5,0,90,57));
  bp.add(plastronMat,k3Blob(17,20,12,0,132,34,0,0,0,1)); /* throat */
  bp.build(inner);
  /* huge domed shell with hexagon plates (back + top) */
  const shell=new THREE.Group();shell.position.set(0,110,-20);
  inner.add(shell);R.shell=shell;
  const sp=k3Parts();
  sp.add(shellMat,k3Blob(68,64,54,0,0,-6,0,0,0,1));
  let plateI=0;
  const hexPlate=(x,y,z)=>{
    const n=new THREE.Vector3(x/(68*68),y/(64*64),(z+6)/(54*54))
      .normalize();
    const g=new THREE.CylinderGeometry(15.5,16.5,7,6,1);
    k3Paint(g,1,.07);
    const q=new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0,1,0),n);
    const pos=new THREE.Vector3(x,y,z).addScaledVector(n,2);
    g.applyMatrix4(new THREE.Matrix4().compose(pos,q,
      new THREE.Vector3(1,1,1)));
    sp.add(plateMats[plateI++%4],g);
  };
  for(let row=0,gy=-42;gy<=46;gy+=24,row++)
    for(let gx=-50;gx<=52;gx+=27){
      const x=gx+(row%2?13:0),y=gy;
      const q=(x/68)*(x/68)+(y/64)*(y/64);
      if(q>.84)continue;
      hexPlate(x,y,-6-54*Math.sqrt(Math.max(.03,1-q)));
    }
  for(let row=0,gz=-34;gz<=16;gz+=24,row++)
    for(let gx=-44;gx<=46;gx+=27){
      const x=gx+(row%2?13:0),z=gz;
      const q=(x/68)*(x/68)+((z+6)/54)*((z+6)/54);
      if(q>.8)continue;
      hexPlate(x,64*Math.sqrt(Math.max(.03,1-q)),z);
    }
  /* rim ring + rim spikes */
  const rim=new THREE.TorusGeometry(63,8,6,22);
  sp.add(rimMat,k3Xform(k3Paint(rim,1,.07),0,0,4,0,0,0,1.06,1,1));
  for(let i=0;i<9;i++){
    const a=(i/8-.5)*Math.PI*1.45+Math.PI;
    sp.add(plastronMat,k3Claw(5.5,19,Math.sin(a)*66,Math.cos(a)*60,-2,
      0,0,-a+Math.PI));
  }
  /* jet holes in the shell sides */
  for(const sx of[-1,1])for(const hy of[16,-38])
    sp.add(xdMat,k3Cyl(10.5,10.5,10,sx*67,hy,hy>0?2:-10,
      0,0,Math.PI/2,10));
  sp.build(shell);
  /* jet flames (hidden until spinning), tangential */
  R.jets=[];
  for(const sx of[-1,1])for(const hy of[16,-38]){
    const dir=hy>0?-sx:sx;
    const jet=new THREE.Mesh(k3Cone(12,56,sx*70,hy,dir*26,
      dir*Math.PI/2,0,0,9),
      k3DynMat('#ff9a3c',.4,{emissive:new THREE.Color('#ff7a00'),
        emissiveIntensity:2,transparent:true,opacity:.92}));
    jet.castShadow=false;jet.visible=false;shell.add(jet);R.jets.push(jet);
    const core=new THREE.Mesh(k3Cone(6.5,36,sx*70,hy,dir*17,
      dir*Math.PI/2,0,0,8),
      k3DynMat('#ffe082',.4,{emissive:new THREE.Color('#ffb300'),
        emissiveIntensity:2.2,transparent:true,opacity:.95}));
    core.castShadow=false;core.visible=false;shell.add(core);
    R.jets.push(core);
  }
  /* shorter, chunkier legs; body sits lower */
  const legL=k3Leg(body,-1,{x:36,y:52,z:4,thighR:30,shinR:21,
    thighLen:23,shinLen:21,skinMat:darkMat,footMat:darkMat,
    clawMat:ivoryMat});
  const legR=k3Leg(body,1,{x:36,y:52,z:4,thighR:30,shinR:21,
    thighLen:23,shinLen:21,skinMat:darkMat,footMat:darkMat,
    clawMat:ivoryMat});
  R.legL=legL.hip;R.legR=legR.hip;R.kneeL=legL.knee;R.kneeR=legR.knee;
  R.footL=legL.foot;R.footR=legR.foot;
  /* arms with shorter claws */
  const armL=k3Arm(inner,-1,{x:52,y:120,z:22,upperR:18,foreR:14,
    upperLen:24,foreLen:22,skinMat,handMat:darkMat,
    clawMat:ivoryMat,handStyle:'claw',clawLen:13});
  const armR=k3Arm(inner,1,{x:52,y:120,z:22,upperR:18,foreR:14,
    upperLen:24,foreLen:22,skinMat,handMat:darkMat,
    clawMat:ivoryMat,handStyle:'claw',clawLen:13});
  R.armL=armL.shoulder;R.armR=armR.shoulder;
  R.elbowL=armL.elbow;R.elbowR=armR.elbow;
  /* spiked tail */
  const tail=k3Tail(body,{y:48,z:-46,skinMat:darkMat,
    segs:[[52,19,13,-6,2],[48,13,6,-2,14]],
    decorate:(g,i,len,r0,r1,rise)=>{
      const parts=k3Parts();
      for(let j=0;j<3;j++){
        const u=(j+.5)/3;
        parts.add(xdMat,k3Claw(5,17-u*6,0,
          8+(rise)*(u)+(r0+(r1-r0)*u)*.75,-len*u,-.5,0,0));
      }
      parts.build(g);
    }});
  R.tail=tail.root;R.tailGroups=tail.groups;R._tails=[tail];
  /* head thrust forward, beak, tusks, eyelids width-to-width */
  const head=new THREE.Group();head.position.set(0,158,46);
  inner.add(head);R.heads.push(head);R.head=head;R.headBaseY=158;
  R.headBaseZ=46;
  const hp=k3Parts();
  hp.add(skinMat,k3Blob(42,38,40,0,0,0,0,0,0,1));
  for(const sx of[-1,1]){
    hp.add(lightMat,k3Blob(17,15,17,sx*27,-11,13,0,0,0,1));
    hp.add(k3BasicMat('#2c3319'),k3Blob(3.6,2.8,3,sx*8,3,50));
  }
  hp.add(darkMat,k3Blob(25,15,25,0,-5,29,0,0,0,1)); /* beak snout */
  hp.add(xdMat,k3Tube([0,-9,44],[0,-20,56],11,2.5,8)); /* hooked beak */
  for(const c of[[-6,17],[-19,15],[-30,11]])
    hp.add(darkMat,k3Tube([0,30,c[0]],[0,30+c[1],c[0]-10],6,1.2,7));
  k3Eyes(head,R,{x:20,y:7,z:27,r:11,eyeMat,pupil:true,tall:1.12,
    socketMat:darkMat,parts:hp,lidMat:darkMat,lid:.62,
    lidRimMat:xdMat,browMat:xdMat,browY:1.35,halo:'#ffcf5e',
    xColor:'#232b12'});
  hp.add(mouthMat,k3Blob(17,9,23,0,-17,24,0,0,0,1));
  hp.build(head,false);
  R.jaw=k3Jaw(head,{y:-14,z:2,w:27,len:48,skinMat:darkMat,
    tongueMat,teethMat:ivoryMat,tusks:true,tuskMat:ivoryMat});
  R.chargeGlow=k3ChargeGlow(head,0,-14,58,'#ffb74d');
  R.mouth={open:R.jaw,smile:R.jaw};
  /* base transforms for jet-spin tuck */
  R.base={head:head.position.clone(),armL:R.armL.position.clone(),
    armR:R.armR.position.clone(),legL:R.legL.position.clone(),
    legR:R.legR.position.clone(),tail:R.tail.position.clone()};
  return k3Finish(R);
}

/* ---------- MOTHRA (approved sheet: almost flat flight) ---------- */
function buildMothra3D(colourHex){
  const pal=k3Palette(colourHex,'mothra');
  const fluffMat=k3Mat(pal.main,.95),
    fluffLMat=k3Mat(pal.light,.95),
    fluffDMat=k3Mat(pal.dark,.95),
    fluffShMat=k3Mat(pal.shade(-.18,-.05),.95),
    bandMat=k3Mat('#e86a0a',.8),orangeMat=k3Mat('#f07d18',.8),
    faceMat=k3Mat('#1c1712',.9),
    foreMat=k3Mat('#f28c13',.62),hindMat=k3Mat('#e86a0a',.62),
    edgeMat=k3Mat('#4a2c10',.75),yellowMat=k3Mat('#ffc21c',.6),
    brownMat=k3Mat('#3d2410',.72),brownLMat=k3Mat('#5d3a14',.72),
    veinMat=k3Mat('#7a4416',.75),
    clawMat=k3Mat('#ffd23f',.45),ivoryMat=k3Mat('#f8efdb',.4),
    antMat=k3Mat('#a8cfe0',.7),antLMat=k3Mat('#dceef7',.7),
    mouthMat=k3Mat('#6e1a24',.95,
      {emissive:new THREE.Color('#38060e'),emissiveIntensity:.7}),
    tongueMat=k3Mat('#e56b7f',.6);
  const eyeMat=k3EyeMat('#1e9be0','#29b6f6',.7); /* blue eyes */
  const group=new THREE.Group(),body=new THREE.Group();group.add(body);
  const R={group,body,kind:'mothra',model3d:true,proto3d:true,
    heads:[],wings:[],eyeMat,mouthY:104,stompSide:1,_prevStomp:0,
    basePitch:-.12,antennae:[],antennaGlows:[]};
  /* wings: flat patterned shapes (orange/yellow/brown), pattern
     on BOTH sides so it reads from above and below */
  function buildWing(sx){
    const wing=new THREE.Group();
    wing.position.set(sx*24,112,-4);body.add(wing);
    const fore=[[12,42],[60,56],[120,54],[172,34],[204,0],
      [196,-36],[162,-64],[108,-80],[52,-76],[18,-50]];
    const hind=[[12,-26],[64,-32],[116,-52],[146,-92],[130,-128],
      [84,-140],[40,-116],[14,-80]];
    const parts=k3Parts();
    for(const[outline,mat]of[[fore,foreMat],[hind,hindMat]]){
      parts.add(mat,k3FlatWing(outline.map(p=>[sx*p[0],p[1]])));
      for(let i=0;i<outline.length;i++){
        const a=outline[i],b=outline[(i+1)%outline.length];
        parts.add(edgeMat,k3Tube([sx*a[0],0,a[1]],[sx*b[0],0,b[1]],
          3.2,3.2,5));
      }
      for(let i=2;i<outline.length;i+=2)
        parts.add(veinMat,k3Tube([sx*16,1.2,-2],
          [sx*outline[i][0],1.2,outline[i][1]],2.4,1,5));
    }
    const spot=(u,v,r,mat)=>{
      for(const yy of[1.5,-1.5])
        parts.add(mat,k3Spot(r,sx*u,yy,v));
    };
    /* broad yellow areas over the orange base */
    spot(90,24,38,yellowMat);spot(154,-30,32,k3Mat('#ffd23f',.6));
    spot(80,-92,30,yellowMat);spot(38,-48,20,yellowMat);
    /* big brown spots (the reference pattern) */
    spot(172,14,30,brownMat);spot(126,-50,25,brownMat);
    spot(60,40,17,brownLMat);spot(48,-60,18,brownMat);
    spot(190,-26,16,brownLMat);spot(112,-98,25,brownMat);
    spot(56,-116,17,brownLMat);spot(138,-64,15,brownMat);
    for(const[u,v]of[[64,-66],[102,-72],[140,-60],[176,-36]])
      spot(u,v,6.5,brownMat); /* dotted trailing edge */
    for(const[u,v]of[[48,48],[96,52],[146,42],[184,20]])
      for(const yy of[1.6,-1.6])
        parts.add(yellowMat,k3Spot(15,sx*u,yy,v,1,.45,sx*-.3));
    parts.build(wing);
    wing.rotation.z=sx*.22;wing.rotation.y=sx*.05;
    const ref={g:wing,sx,baseZ:sx*.22,baseY:sx*.05};
    R.wings.push(ref);return ref;
  }
  buildWing(-1);buildWing(1);
  /* fluffy thorax + abdomen, near-horizontal */
  const bp=k3Parts();
  bp.add(fluffMat,k3Blob(47,44,52,0,86,0,0,0,0,1));
  bp.add(fluffLMat,k3Blob(35,36,29,0,74,32,0,0,0,1));
  bp.add(fluffMat,k3Loft([
    [0,88,-30,34,32],[0,86,-78,29,27],[0,84,-118,21,20],
    [0,86,-150,10,10]
  ],12,{ridge:.05,ridgeN:10,ripple:.04,rippleN:24}));
  bp.add(fluffShMat,k3Tube([0,86,-148],[0,90,-170],8,2,8));
  for(let i=0;i<16;i++){
    const a=i/16*Math.PI*2;
    bp.add(i%2?fluffLMat:fluffMat,k3Blob(12,12,12,
      Math.cos(a)*42,86+Math.sin(a)*40,-8));
  }
  for(let i=0;i<8;i++)
    bp.add(i%2?fluffLMat:fluffMat,k3Blob(13,11,13,0,124-i*1.5,20-i*11));
  /* bold orange stripes wrapping thorax + abdomen */
  for(const[zz,rr]of[[24,42],[-16,44],[-52,32],[-82,28],[-110,23],
      [-134,16]]){
    const ring=new THREE.TorusGeometry(rr,5.4,5,16);
    bp.add(bandMat,k3Xform(k3Paint(ring,1,.06),0,zz>-30?86:85,zz,
      0,0,0,1,.96,1));
  }
  for(const sx of[-1,1])
    bp.add(faceMat,k3Blob(13,20,27,sx*40,96,-4,0,0,0,1));
  bp.build(body);
  /* clawed arms + dangling legs */
  const armL=k3Arm(body,-1,{x:40,y:72,z:28,upperR:14,foreR:11,
    upperLen:24,foreLen:22,skinMat:fluffMat,handMat:fluffShMat,
    clawMat,handStyle:'claw',clawLen:15,ridge:.05});
  const armR=k3Arm(body,1,{x:40,y:72,z:28,upperR:14,foreR:11,
    upperLen:24,foreLen:22,skinMat:fluffMat,handMat:fluffShMat,
    clawMat,handStyle:'claw',clawLen:15,ridge:.05});
  R.armL=armL.shoulder;R.armR=armR.shoulder;
  R.elbowL=armL.elbow;R.elbowR=armR.elbow;
  const legL=k3Leg(body,-1,{x:26,y:56,z:-8,thighR:14,shinR:11,
    thighLen:23,shinLen:21,skinMat:fluffMat,footMat:fluffShMat,
    clawMat,clawN:3,ridge:.05});
  const legR=k3Leg(body,1,{x:26,y:56,z:-8,thighR:14,shinR:11,
    thighLen:23,shinLen:21,skinMat:fluffMat,footMat:fluffShMat,
    clawMat,clawN:3,ridge:.05});
  R.legL=legL.hip;R.legR=legR.hip;R.kneeL=legL.knee;R.kneeR=legR.knee;
  R.footL=legL.foot;R.footR=legR.foot;
  /* head: fluffy mane, black face, blue eyes, feathery antennae */
  const head=new THREE.Group();head.position.set(0,102,62);
  body.add(head);R.heads.push(head);R.head=head;R.headBaseY=102;
  const hp=k3Parts();
  for(let i=0;i<14;i++){
    const a=i/14*Math.PI*2;
    hp.add(i%4===2?orangeMat:(i%2?fluffLMat:fluffMat),
      k3Blob(13,13,13,Math.cos(a)*37,Math.sin(a)*35,-16));
  }
  hp.add(fluffMat,k3Blob(41,39,39,0,0,0,0,0,0,1));
  for(const sx of[-1,1])
    hp.add(fluffLMat,k3Blob(17,15,17,sx*27,-15,17,0,0,0,1));
  hp.add(faceMat,k3Blob(27,25,20,0,-8,26,0,0,0,1)); /* black face */
  hp.add(k3Mat('#33291f',.9),k3Blob(7,5,6,0,-7,44));
  k3Eyes(head,R,{x:19,y:8,z:29,r:12,eyeMat,pupil:true,tall:1.18,
    parts:hp,lidMat:fluffLMat,lid:.45,halo:'#7fd4ff',
    xColor:'#3a2c18'});
  hp.add(mouthMat,k3Blob(16,8,20,0,-23,28,0,0,0,1));
  for(const sx of[-1,1]) /* fangs */
    hp.add(ivoryMat,k3Tube([sx*13,-24,40],[sx*13,-38,42],3.8,.8,6));
  hp.build(head,false);
  R.jaw=k3Jaw(head,{y:-18,z:2,w:23,len:44,skinMat:fluffDMat,
    tongueMat,teethMat:ivoryMat});
  /* antennae: curved stem + barbs, pivot at the base */
  for(const sx of[-1,1]){
    const ant=new THREE.Group();
    ant.position.set(sx*13,30,12);head.add(ant);
    const ap=k3Parts();
    ap.add(antMat,k3Tube([0,0,0],[sx*17,27,-14],4.4,3.2,7));
    ap.add(antMat,k3Tube([sx*17,27,-14],[sx*35,45,-38],3.2,1.6,7));
    for(let k=0;k<6;k++){
      const t=.18+k*.15;
      const bx=sx*35*t,by=45*t,bz=-38*t*t;
      ap.add(antLMat,k3Tube([bx,by,bz],[bx+sx*16,by+7,bz-11],2.2,.6,5));
      ap.add(antLMat,k3Tube([bx,by,bz],[bx+sx*4,by+15,bz-13],2,.6,5));
    }
    ap.build(ant,false);
    R.antennae.push({g:ant,sx});
    const glow=k3ChargeGlow(ant,sx*35,45,-38,'#b8e62e');
    R.antennaGlows.push(glow);
  }
  /* yellowish-green beam glow (approved colour change) */
  R.chargeGlow=k3ChargeGlow(head,0,-20,52,'#b8e62e');
  R.mouth={open:R.jaw,smile:R.jaw};
  return k3Finish(R);
}

/* ---------- KING KONG (approved sheet: hunched, 4 limbs) ---------- */
function buildKong3D(colourHex){
  const pal=k3Palette(colourHex,'kong');
  const furMat=k3Mat(pal.main,.92),
    darkMat=k3Mat(pal.dark,.94),
    tanMat=k3Mat('#d7a679',.8),tanDMat=k3Mat('#b97e4e',.8),
    paleMat=k3Mat('#e8c39a',.82),
    teethMat=k3Mat('#fff8e1',.4),
    mouthMat=k3Mat('#6e1a24',.95,
      {emissive:new THREE.Color('#38060e'),emissiveIntensity:.7}),
    tongueMat=k3Mat('#c94a63',.6);
  const eyeMat=k3EyeMat('#ffffff','#dfe8ff',.25); /* white eyes */
  const group=new THREE.Group(),body=new THREE.Group();group.add(body);
  const R={group,body,kind:'kong',model3d:true,proto3d:true,
    heads:[],wings:[],eyeMat,mouthY:132,stompSide:1,_prevStomp:0,
    basePitch:0,upperPitch:.66};
  /* v1.18.2 redesign: still hunched forward walking on 4 limbs,
     but the head is held HIGH and proud above a much SMALLER
     back (the old back hump towered over a low-slung head).
     ROAR / CHEST BEAT rise upright (animate eases upperPitch). */
  const upper=new THREE.Group();upper.position.set(0,82,-12);
  upper.rotation.x=R.upperPitch;body.add(upper);R.upper=upper;
  const inner=new THREE.Group();inner.position.y=-82;upper.add(inner);
  const bp=k3Parts();
  bp.add(furMat,k3Blob(56,58,48,0,110,-2,0,0,0,1)); /* torso */
  bp.add(furMat,k3Blob(46,30,28,0,124,-24,0,0,0,1)); /* smaller back */
  bp.add(darkMat,k3Blob(37,19,22,0,134,-30,0,0,0,1));
  bp.add(furMat,k3Blob(33,25,25,0,146,6,0,0,0,1)); /* neck/traps */
  for(let i=0;i<10;i++){ /* fur tufts down the back */
    const a=(i/9-.5)*1.6;
    bp.add(darkMat,k3Blob(10,12,8,Math.sin(a)*38,
      126-Math.abs(i-4.5)*6,-44+Math.cos(a)*7,-.5,0,-a));
  }
  /* BIGGER chest pieces: two large pecs on a big tan chest
     plate with centre groove, pale belly, battle scars */
  bp.add(tanMat,k3Blob(47,55,31,0,106,37,-.08,0,0,1));
  for(const sx of[-1,1]){
    bp.add(tanDMat,k3Blob(27,23,17,sx*24,124,56,-.15,sx*-.15,0,1));
    bp.add(tanMat,k3Blob(20,16,12,sx*22,102,56,-.1,sx*-.1,0,1));
  }
  bp.add(tanDMat,k3Box(5,58,6,0,110,62,-.06,0,0)); /* groove */
  bp.add(paleMat,k3Blob(34,30,22,0,72,36,-.1,0,0,1)); /* belly */
  for(let i=0;i<3;i++)
    bp.add(k3Mat('#f3e0c8',.7),k3Box(4,26,3,-14+i*13,96-i*9,62,
      0,0,.5));
  bp.build(inner);
  /* huge strong arms, far longer/thicker than hind legs */
  const armDecorate=(shoulder,elbow,hand,sx)=>{
    const sp=k3Parts();
    sp.add(furMat,k3Blob(27,30,27,sx*8,2,0,0,0,sx*.2,1));
    sp.build(shoulder);
  };
  const armL=k3Arm(inner,-1,{x:56,y:132,z:18,upperR:25,foreR:21,
    upperLen:50,foreLen:48,skinMat:furMat,handMat:darkMat,
    clawMat:tanMat,handStyle:'knuckle',ridge:.05,
    decorate:armDecorate});
  const armR=k3Arm(inner,1,{x:56,y:132,z:18,upperR:25,foreR:21,
    upperLen:50,foreLen:48,skinMat:furMat,handMat:darkMat,
    clawMat:tanMat,handStyle:'knuckle',ridge:.05,
    decorate:armDecorate});
  R.armL=armL.shoulder;R.armR=armR.shoulder;
  R.elbowL=armL.elbow;R.elbowR=armR.elbow;
  /* shorter bent hind legs, tan toes */
  const legL=k3Leg(body,-1,{x:34,y:70,z:-16,thighR:28,shinR:20,
    thighLen:30,shinLen:28,skinMat:darkMat,footMat:darkMat,
    clawMat:tanMat,footStyle:'toes',clawN:4,ridge:.05});
  const legR=k3Leg(body,1,{x:34,y:70,z:-16,thighR:28,shinR:20,
    thighLen:30,shinLen:28,skinMat:darkMat,footMat:darkMat,
    clawMat:tanMat,footStyle:'toes',clawN:4,ridge:.05});
  R.legL=legL.hip;R.legR=legR.hip;R.kneeL=legL.knee;R.kneeR=legR.knee;
  R.footL=legL.foot;R.footR=legR.foot;
  /* head held HIGH above the shoulders, chin up */
  const head=new THREE.Group();head.position.set(0,166,30);
  inner.add(head);R.heads.push(head);R.head=head;R.headBaseY=166;
  const hp=k3Parts();
  hp.add(furMat,k3Blob(50,48,46,0,4,-4,0,0,0,1));
  hp.add(furMat,k3Blob(42,30,34,0,30,-14,0,0,0,1)); /* crown */
  hp.add(tanMat,k3Blob(38,34,30,0,-10,30,0,0,0,1)); /* face */
  hp.add(tanMat,k3Blob(30,20,24,0,-24,44,-.1,0,0,1)); /* muzzle */
  for(const sx of[-1,1]){
    hp.add(furMat,k3Blob(13,16,8,sx*48,10,2,0,0,0,1)); /* ears */
    hp.add(tanMat,k3Blob(7,9,4,sx*50,10,7));
    hp.add(k3BasicMat('#2b1a12'),k3Blob(5,4,3.4,sx*12,-14,62));
    hp.add(tanMat,k3Blob(18,14,16,sx*30,-18,34,0,sx*-.3,0,1));
  }
  /* brows covering the top HALF of the white eyes */
  k3Eyes(head,R,{x:19,y:8,z:46,r:12,eyeMat,pupil:true,
    parts:hp,browMat:tanDMat,browY:.72,halo:null,
    xColor:'#2b1a12'});
  hp.add(mouthMat,k3Blob(24,10,22,0,-30,44,0,0,0,1));
  /* flat teeth only — NO fangs */
  for(const dx of[-15,-5,5,15])
    hp.add(teethMat,k3Box(8,9,4,dx,-34,58,.12,0,0));
  hp.build(head,false);
  R.jaw=k3Jaw(head,{y:-26,z:6,w:30,len:50,skinMat:tanMat,
    chinMat:tanDMat,tongueMat,teethMat:null});
  const jp=k3Parts();
  for(const dx of[-13,-4,4,13])
    jp.add(teethMat,k3Box(7,8,4,dx,-4,44,-.1,0,0));
  jp.build(R.jaw,false);
  R.chargeGlow=k3ChargeGlow(head,0,-30,66,'#ffb74d');
  R.mouth={open:R.jaw,smile:R.jaw};
  /* chest-beat soft pulsing red glow (no rings) */
  const aura=new THREE.Group();aura.position.y=104;aura.visible=false;
  const glowMat=(color,opacity)=>new THREE.MeshBasicMaterial({color,
    transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide});
  const shell=new THREE.Mesh(new THREE.SphereGeometry(88,16,11),
    glowMat(0xe60000,.2));
  shell.scale.set(.94,1.16,.94);shell.renderOrder=8;aura.add(shell);
  const core=new THREE.Mesh(new THREE.SphereGeometry(72,14,10),
    glowMat(0xff2a00,.15));
  core.scale.set(.92,1.2,.92);core.renderOrder=8;aura.add(core);
  const ground=new THREE.Mesh(new THREE.CircleGeometry(104,28),
    glowMat(0xff2222,.3));
  ground.position.y=-100;ground.rotation.x=-Math.PI/2;
  ground.renderOrder=7;aura.add(ground);
  aura.traverse(o=>{o.castShadow=false;o.receiveShadow=false;});
  body.add(aura);
  R.buffAura={group:aura,shell,core,ground};
  return k3Finish(R);
}

/* ---------- build dispatch ---------- */
const K3_BUILDERS={godzilla:buildGodzilla3D,ghidorah:buildGhidorah3D,
  mecha:buildMecha3D,gamera:buildGamera3D,mothra:buildMothra3D,
  kong:buildKong3D};
function buildKaiju3D(kind,colourHex){
  const fn=K3_BUILDERS[kind];
  if(!fn)throw new Error('no 3D model for '+kind);
  const R=fn(colourHex);
  R.colourHex=colourHex||null;
  R.colourPalette=k3Palette(colourHex,kind); /* QA: body colours used */
  return R;
}

/* ---------- animation (same opts as classic animateKaiju) ---------- */
function k3Pose(R,t,moving,walk,opts){
  const hitDur=opts.hitDur||.48;
  const hitU=opts.hitT>0?clamp(1-opts.hitT/hitDur,0,1):-1;
  const hitPose=u=>{
    if(u<0)return 0;
    if(u<.32){const w=u/.32;return -(w*w*(3-2*w));}
    if(u<.52){const w=(u-.32)/.2;
      const e=R.kind==='mecha'?1-Math.pow(1-w,5):1-Math.pow(1-w,3);
      return -1+2*e;}
    const w=(u-.52)/.48;return 1-(w*w*(3-2*w));
  };
  const stompDur=R.kind==='gamera'?.45:R.kind==='mothra'?.72:.32;
  if(opts.stompT>0&&R._prevStomp<=0)R.stompSide=-R.stompSide;
  R._prevStomp=opts.stompT||0;
  const stompU=opts.stompT>0?clamp(1-opts.stompT/stompDur,0,1):-1;
  const stompLift=stompU<0?0:stompU<.45
    ?Math.sin(stompU/.45*Math.PI*.5)
    :Math.max(0,1-(stompU-.45)/.22);
  const stompLand=stompU>=.6&&stompU<1
    ?Math.sin((stompU-.6)/.4*Math.PI):0;
  return{t,moving,walk,opts,collapse:opts.collapse||0,
    down:!!opts.down,roar:opts.roarT>0,charge:opts.charge||0,
    beam:!!opts.beamOn,hitU,hitA:hitPose(hitU),
    hitEnv:hitU<0?0:Math.pow(Math.sin(Math.PI*clamp(hitU,0,1)),.65),
    hitSide:opts.hitSide||1,stompU,stompLift,stompLand,
    swing:moving?Math.sin(walk):0};
}
function k3BodyBob(R,P,extra){
  const{t,moving,walk,collapse,down,roar}=P;
  let bob=moving?Math.abs(Math.cos(walk))*7:Math.sin(t*2.2)*2.4;
  if(roar)bob+=5;
  if(down)bob+=Math.sin(t*1.55)*2.2;
  if(collapse>0&&collapse<1)bob-=Math.sin(collapse*Math.PI)*12;
  if(P.opts.happy)bob+=Math.abs(Math.sin(t*6))*16;
  R.body.position.y=4+bob-P.stompLand*7-collapse*14+(extra||0);
  const squash=1-P.stompLand*.13;
  const breathe=1+Math.sin(t*(down?1.55:2.2))*(down?.03:.012)
    +(roar?.03:0);
  R.body.scale.set(1+(1-squash)*.65,squash*breathe,1+(1-squash)*.65);
  R.body.rotation.z=(moving?P.swing*.05:Math.sin(t*2.2)*.012)
    *(1-collapse)+collapse*.16;
  R.body.rotation.y=(P.hitU>=0&&R.kind!=='mothra'
    ?-P.hitSide*.45*P.hitA*P.hitEnv:0)+(moving?P.swing*.05:0);
}
function k3Legs(R,P,opts){
  opts=opts||{};
  const{t,moving,walk,collapse}=P;
  const pose=(hip,knee,foot,side,phase)=>{
    if(!hip)return;
    const sw=moving?Math.sin(walk+phase):Math.sin(t*2.2+phase)*.04;
    let hipX=(opts.baseHip||0)+sw*(opts.swingAmp||.6);
    let kneeX=(opts.baseKnee||0)+(moving
      ?Math.max(0,-Math.cos(walk+phase))*.6+.08:.1);
    let footX=-hipX*.55-kneeX*.35+(opts.baseFoot||0);
    if(P.stompU>=0&&side===R.stompSide&&!opts.noStomp){
      hipX=lerp(hipX,-1.15,P.stompLift);
      kneeX=lerp(kneeX,1.5,P.stompLift);
      footX=lerp(footX,.5,P.stompLift);
      if(P.stompU>=.45&&P.stompU<.67){
        const w=(P.stompU-.45)/.22;
        hipX=lerp(-1.15,.18,w);kneeX=lerp(1.5,.05,w);
      }
    }
    if(collapse>0){
      hipX=lerp(hipX,side<0?-.8:.5,collapse);
      kneeX=lerp(kneeX,.7,collapse);
    }
    hip.rotation.x=hipX;hip.rotation.z=side*(opts.spread||.07);
    if(knee)knee.rotation.x=kneeX;
    if(foot)foot.rotation.x=footX;
  };
  pose(R.legL,R.kneeL,R.footL,-1,0);
  pose(R.legR,R.kneeR,R.footR,1,Math.PI);
}
/* generic arm swing / roar flare / HIT swipe */
function k3Arms(R,P,opts){
  opts=opts||{};
  const{t,moving,walk,collapse,roar,charge,beam}=P;
  const pose=(shoulder,elbow,side,phase)=>{
    if(!shoulder)return;
    const sw=moving?Math.sin(walk+phase):Math.sin(t*2.2+phase)*.05;
    let shX=(opts.baseX==null?-.28:opts.baseX)-sw*.5;
    let shZ=side*(opts.baseZ==null?.42:opts.baseZ);
    let elX=(opts.baseElbow==null?-.75:opts.baseElbow)-sw*.25;
    if(roar){shX=-.75;shZ=side*1.05;elX=-.45;}
    if(beam||charge>0){shX=-.55;shZ=side*.62;elX=-1.05;}
    if(P.hitU>=0&&collapse<=0&&!opts.noHit){
      if(side===P.hitSide){
        shX=lerp(shX,P.hitA<0?1.0*(-P.hitA):-2.0*P.hitA,P.hitEnv);
        shZ=lerp(shZ,P.hitA<0?-side*1.15:side*.85,P.hitEnv);
        elX=lerp(elX,P.hitA<0?-1.5:-.25,P.hitEnv);
      }else{
        shX=lerp(shX,.8*P.hitA,P.hitEnv);
        shZ=lerp(shZ,side*.6,P.hitEnv);
      }
    }
    if(collapse>0){
      const flail=Math.sin(t*7.5)*.5*(1-collapse);
      shX=lerp(shX,side<0?-.5+flail:.45-flail,collapse);
      shZ=lerp(shZ,side*1.3,collapse);
      elX=lerp(elX,-.2,collapse);
    }
    shoulder.rotation.x=shX;shoulder.rotation.z=shZ;
    if(elbow)elbow.rotation.x=elX;
  };
  pose(R.armL,R.elbowL,-1,Math.PI);
  pose(R.armR,R.elbowR,1,0);
}
function k3Tails(R,P){
  if(!R._tails)return;
  R._tails.forEach((tl,i)=>{
    const sp=P.moving?4.5:2.4,amp=P.moving?.28:.16;
    tl.root.rotation.y=tl.baseY+Math.sin(P.t*sp+i*1.6)*amp;
    tl.root.rotation.x=Math.sin(P.t*sp*.5+i)*.04+(P.roar?-.1:0);
    tl.groups.forEach((g,j)=>{
      if(j===0)return;
      g.rotation.y=Math.sin(P.t*sp-j*.9+i*1.6)*amp*1.15;
    });
  });
}
function k3HeadJaw(R,P,head,opts){
  opts=opts||{};
  const{t,collapse,down,roar,charge,beam}=P;
  head.rotation.x=(opts.baseX||0)+(roar?-.42:0)+(beam?.14:0)
    +(charge>0?.06:0)+Math.sin(t*2.2)*.03+collapse*.4
    +(P.moving?Math.sin(P.walk*2)*.035:0)
    +(P.opts.dizzy?Math.sin(t*9)*.08:0);
  head.rotation.y=Math.sin(t*1.35)*.08*(1-collapse)
    +(P.hitU>=0?P.hitSide*.28*P.hitA*P.hitEnv:0);
  head.rotation.z=collapse*.24+Math.sin(t*3.1)*.1*collapse*(1-collapse)
    +(P.opts.dizzy?Math.sin(t*10)*.3:0);
  if(R.headBaseY!=null)
    head.position.y=R.headBaseY+(roar?7:0)-collapse*10;
  let jawOpen=(opts.jawBase==null?.22:opts.jawBase)
    +Math.max(0,Math.sin(t*2.2))*.04;
  if(roar)jawOpen=.82;
  else if(beam)jawOpen=.58;
  else if(charge>0)jawOpen=.2+charge*.42;
  else if(P.hitU>=0)jawOpen=.38*P.hitEnv;
  if(down)jawOpen=.45;
  if(P.opts.dizzy)jawOpen=.38;
  if(R.jaw)R.jaw.rotation.x=jawOpen;
  if(head.userData.eyeXs)head.userData.eyeXs.visible=down;
}
function k3EyesGlow(R,P,base){
  const blink=(!P.roar&&!P.down&&(P.t%3.9)<.11)?.12:1;
  if(R.eyeGroups)for(const e of R.eyeGroups)e.scale.y=blink;
  if(R.eyeMat)R.eyeMat.emissiveIntensity=P.down?.12
    :(base==null?.5:base)+(P.roar?.8:0)+P.charge*1.3
    +(P.beam?.6:0)+Math.sin(P.t*5)*.08;
  if(R.eyeHalos)for(const h of R.eyeHalos)
    h.material.opacity=P.down?.03:.1+(P.roar?.16:0)+P.charge*.2;
}
function k3GlowOrb(glow,P,scale){
  if(!glow)return;
  glow.visible=P.charge>0||P.beam;
  if(glow.visible){
    const cs=(4+P.charge*15+(P.beam?6:0)
      +Math.sin(P.t*26)*1.2)*(scale||1);
    glow.scale.set(cs,cs,cs);
  }
}

function animateGodzilla3D(R,t,moving,walk,opts){
  const P=k3Pose(R,t,moving,walk,opts||{});
  k3BodyBob(R,P);
  R.body.rotation.x=(P.roar?-.07:0)+(P.beam?.06:0)+P.collapse*.22
    +(P.stompU>=0?P.stompLift*.1:0);
  k3Legs(R,P);k3Arms(R,P);k3Tails(R,P);
  k3HeadJaw(R,P,R.head,{jawBase:.26});
  k3EyesGlow(R,P,.5);k3GlowOrb(R.chargeGlow,P,1);
  R.crystalMats.forEach((m,i)=>{
    const wave=P.charge>0||P.beam
      ?Math.max(0,Math.sin(t*16-i*1.9))*(P.charge*2.2+(P.beam?1.5:0)):0;
    m.emissiveIntensity=.4+Math.sin(t*3-i)*.08+wave+(P.roar?.8:0);
  });
}
function animateGhidorah3D(R,t,moving,walk,opts){
  const P=k3Pose(R,t,moving,walk,opts||{});
  k3BodyBob(R,P);
  R.body.rotation.x=P.collapse*.14;
  /* the 45-degree lean: rears up to roar, drives in to beam/hit */
  R.upper.rotation.x=R.upperPitch+(P.roar?-.14:0)+(P.beam?.07:0)
    +(P.charge>0?-.05:0)+(P.hitU>=0?.12*P.hitA*P.hitEnv:0)
    +(P.stompU>=0?P.stompLift*.08:0)+P.collapse*.3
    +(moving?Math.sin(walk*2)*.03:0);
  k3Legs(R,P);k3Tails(R,P);
  for(const w of R.wings){
    let rz=w.baseZ+w.sx*Math.sin(t*(moving?9:3.4))*(moving?.3:.09);
    let ry=w.baseY;
    if(P.roar){rz+=w.sx*.55;ry+=w.sx*.18;}
    if(P.charge>0)rz+=w.sx*(.18+P.charge*.3);
    if(P.beam)rz+=w.sx*.34;
    if(P.hitU>=0&&P.collapse<=0){
      if(w.sx===P.hitSide){
        ry=lerp(ry,P.hitA<0?w.sx*-.85:w.sx*1.0,P.hitEnv);
        rz=lerp(rz,w.sx*(P.hitA<0?.65:-.25),P.hitEnv);
      }else rz+=w.sx*.3*P.hitEnv;
    }
    if(P.collapse>0){
      rz=lerp(rz,w.sx*-.55,P.collapse);
      ry=lerp(ry,w.sx*-.3,P.collapse);
    }
    w.g.rotation.z=rz;w.g.rotation.y=ry;
  }
  /* three heads: sway, roar back, beam forward, HIT whip */
  R.heads.forEach((head,i)=>{
    const neck=R.necks[i],b=head.userData.base;
    const sway=Math.sin(t*1.6+b.ph);
    neck.rotation.z=b.neckZ+sway*.045*(1-P.collapse);
    let neckX=b.neckX+(P.roar?-.18:0)+(P.beam?.16:0)
      +(P.charge>0?-.08-P.charge*.06:0)+P.collapse*.7
      +Math.sin(t*2.2+b.ph)*.02+(moving?Math.sin(walk*2+b.ph)*.03:0);
    if(P.hitU>=0&&P.collapse<=0){
      const ui=clamp(P.hitU*1.45-i*.17,0,1);
      const ai=ui<.32?-(ui/.32)*(ui/.32)*(3-2*(ui/.32))
        :ui<.52?-1+2*(1-Math.pow(1-(ui-.32)/.2,3))
        :1-((ui-.52)/.48)*((ui-.52)/.48)*(3-2*((ui-.52)/.48));
      const ei=Math.pow(Math.sin(Math.PI*ui),.65);
      neckX=lerp(neckX,b.neckX+(ai<0?-.34*ai:.62*ai),ei);
    }
    neck.rotation.x=neckX;
    head.rotation.x=(P.roar?-.4:.06)+(P.beam?.16:0)
      +(P.charge>0?.02:0)+Math.sin(t*2.2+b.ph)*.035+P.collapse*.35;
    head.rotation.y=b.headY+Math.sin(t*1.3+b.ph)*.09*(1-P.collapse)
      +(P.hitU>=0?P.hitSide*.24*P.hitA*P.hitEnv:0);
    head.rotation.z=b.headZ+P.collapse*(i===1?.1:(i===0?-.3:.3))
      +Math.sin(t*3.1+b.ph)*.08*P.collapse*(1-P.collapse);
    let jawOpen=.16+Math.max(0,Math.sin(t*2.2+b.ph))*.05;
    if(P.roar)jawOpen=.85;
    else if(P.beam)jawOpen=.6;
    else if(P.charge>0)jawOpen=.2+P.charge*.42;
    else if(P.hitU>=0)jawOpen=.2+.32*P.hitEnv;
    if(P.down)jawOpen=.45;
    if(P.opts.dizzy)jawOpen=.38;
    head.userData.jaw.rotation.x=jawOpen;
    if(head.userData.eyeXs)head.userData.eyeXs.visible=P.down;
    k3GlowOrb(head.userData.chargeGlow,P,.55);
  });
  k3EyesGlow(R,P,.55);
}
function animateMecha3D(R,t,moving,walk,opts){
  const P=k3Pose(R,t,moving,walk,opts||{});
  k3BodyBob(R,P);
  R.body.rotation.x=(P.roar?-.07:0)+(P.beam?.06:0)+P.collapse*.22
    +(P.stompU>=0?P.stompLift*.1:0);
  k3Legs(R,P);
  k3Arms(R,P,{baseX:-.24,baseZ:.36,baseElbow:-.65});
  k3Tails(R,P);
  k3HeadJaw(R,P,R.head,{jawBase:.18});
  k3EyesGlow(R,P,1.5);k3GlowOrb(R.chargeGlow,P,.62);
  R.coreMat.emissiveIntensity=P.down?.25
    :1.2+(P.roar?.9:0)+P.charge*1.6+(P.beam?.7:0)
    +Math.sin(t*5)*.12;
  R.plateMats.forEach((m,i)=>{
    const wave=P.charge>0||P.beam
      ?Math.max(0,Math.sin(t*16-i*1.9))*(P.charge*2+(P.beam?1.4:0)):0;
    m.emissiveIntensity=.02+wave+(P.roar?.35:0);
  });
  if(R.sparks){
    R.sparks.visible=P.down;
    if(P.down)R.sparks.children.forEach((s,i)=>{
      const sc=10+Math.abs(Math.sin(t*13+i*2.4))*12;
      s.scale.set(sc,sc,1);
      s.material.opacity=.5+Math.abs(Math.sin(t*17+i))* .5;
    });
  }
}
function animateGamera3D(R,t,moving,walk,opts){
  const P=k3Pose(R,t,moving,walk,opts||{});
  const tuck=P.opts.tuck||0;
  let hop=0;
  if(P.stompU>=0)hop=Math.sin(P.stompU*Math.PI)*42; /* belly flop */
  k3BodyBob(R,P,hop+tuck*34);
  /* jet spin: tuck in, shell flat like a saucer, spin fast */
  R.body.rotation.y=tuck>0?(P.opts.spinAngle||0)*tuck
    :R.body.rotation.y;
  R.body.rotation.x=lerp(P.collapse*.2,1.02,tuck)
    +(P.roar?-.05:0)+(P.beam?.08:0);
  R.upper.rotation.x=lerp(R.upperPitch+(P.roar?-.16:0)
    +(P.hitU>=0?.14*P.hitA*P.hitEnv:0)+P.collapse*.25,-.1,tuck);
  if(R.shell)R.shell.rotation.x=P.hitU>=0
    ?-.12*P.hitA*P.hitEnv*(1-tuck):0;
  k3Legs(R,P,{noStomp:true,swingAmp:.5});
  k3Arms(R,P,{baseX:-.34,baseZ:.5,baseElbow:-.55,noHit:true});
  if(P.hitU>=0&&P.collapse<=0&&tuck<=0&&R.armL){
    R.armL.rotation.x=lerp(R.armL.rotation.x,.9*P.hitA,P.hitEnv);
    R.armR.rotation.x=lerp(R.armR.rotation.x,.9*P.hitA,P.hitEnv);
  }
  k3Tails(R,P);
  /* headbutt lunge on HIT */
  k3HeadJaw(R,P,R.head,{jawBase:.18});
  if(R.head){
    const thrust=P.hitU>=0&&tuck<=0
      ?(P.hitA<0?20*P.hitA:58*P.hitA)*P.hitEnv:0;
    R.head.position.z=R.headBaseZ+thrust;
    R.head.position.y=R.headBaseY+(P.roar?10:0)
      -(P.hitU>=0?16*Math.max(P.hitA,0)*P.hitEnv:0)-P.collapse*12;
    if(P.hitU>=0)R.head.rotation.x+=.4*P.hitA*P.hitEnv;
  }
  k3EyesGlow(R,P,.6);k3GlowOrb(R.chargeGlow,P,.9);
  /* tuck limbs/head/tail into the shell while spinning */
  if(R.base){
    const tuckPart=(obj,base,tx,ty,tz,shrink)=>{
      if(!obj)return;
      obj.position.set(lerp(base.x,tx,tuck),lerp(base.y,ty,tuck),
        lerp(base.z,tz,tuck));
      const sc=1-tuck*shrink;obj.scale.set(sc,sc,sc);
      obj.visible=tuck<.96;
    };
    if(tuck>0||R._wasTuck){
      tuckPart(R.head,R.base.head,0,104,-6,.88);
      tuckPart(R.armL,R.base.armL,-30,96,-6,.9);
      tuckPart(R.armR,R.base.armR,30,96,-6,.9);
      tuckPart(R.legL,R.base.legL,-18,52,-8,.9);
      tuckPart(R.legR,R.base.legR,18,52,-8,.9);
      tuckPart(R.tail,R.base.tail,0,50,-40,.9);
      if(tuck<=0){ /* restore head thrust offsets next frame */
        R.head.position.z=R.headBaseZ;R.head.position.y=R.headBaseY;
      }
    }
    R._wasTuck=tuck>0;
  }
  if(R.jets)for(const jet of R.jets){
    jet.visible=tuck>.45;
    if(jet.visible){
      const fs=(.8+Math.sin(t*34+jet.position.x)*.35)*tuck;
      jet.scale.set(fs,fs,fs);
    }
  }
}
function animateMothra3D(R,t,moving,walk,opts){
  const P=k3Pose(R,t,moving,walk,opts||{});
  /* body slam: rise, dive to the street, squash, climb back */
  let slamY=0,slamU=-1;
  if(P.stompU>=0){
    slamU=P.stompU;
    if(slamU<.18)slamY=34*(slamU/.18);
    else if(slamU<.42){const w=(slamU-.18)/.24;slamY=34-118*w*w;}
    else if(slamU<.58)slamY=-84+Math.sin((slamU-.42)/.16*Math.PI)*7;
    else{const w=(slamU-.58)/.42;slamY=-84*Math.pow(1-w,3);}
  }
  k3BodyBob(R,P,slamY);
  /* ALMOST FLAT: slight upward slant, steeper only in the dive */
  R.body.rotation.x=R.basePitch+(moving?-.03:.02)
    +(P.roar?-.1:0)+(P.beam?.05:0)+P.collapse*.3;
  if(slamU>=0)
    R.body.rotation.x=slamU<.42?.55*Math.min(1,slamU/.42)
      :.55*(1-Math.min(1,(slamU-.42)/.3));
  if(P.hitU>=0)R.body.rotation.z+=.3*P.hitA*P.hitEnv;
  k3Legs(R,P,{noStomp:true,swingAmp:.3,baseHip:.35,baseKnee:.3});
  k3Arms(R,P,{baseX:-.5,baseZ:.55,baseElbow:-.6,noHit:true});
  if(P.hitU>=0&&R.armL){
    R.armL.rotation.x=lerp(R.armL.rotation.x,-1.3*P.hitA,P.hitEnv);
    R.armR.rotation.x=lerp(R.armR.rotation.x,-1.3*P.hitA,P.hitEnv);
  }
  /* wings: gentle idle flap, fast in flight, flare to roar,
     cup forward for scale cloud, slap on HIT, fold in dive */
  for(const w of R.wings){
    let rz=w.baseZ+w.sx*Math.sin(t*(moving?15:8.5))*(moving?.42:.3);
    let ry=w.baseY+w.sx*(moving?.22:0);
    if(P.roar)rz+=w.sx*.55;
    if(P.charge>0){ry-=w.sx*(.25+P.charge*.45);rz+=w.sx*.2;}
    if(P.beam)rz+=w.sx*.3;
    if(P.hitU>=0&&P.collapse<=0){
      if(w.sx===P.hitSide){
        ry=lerp(ry,P.hitA<0?w.sx*-.5:w.sx*1.05,P.hitEnv);
        rz=lerp(rz,w.sx*(P.hitA<0?.95:-.7),P.hitEnv);
      }else rz+=w.sx*.45*P.hitEnv;
    }
    if(slamU>=0){
      const fold=slamU<.18?slamU/.18*.7:slamU<.42?.7
        :slamU<.58?-.5*(1-(slamU-.42)/.16):0;
      rz-=w.sx*fold;
    }
    if(P.collapse>0){
      rz=lerp(rz,w.sx*-.5,P.collapse);
      ry=lerp(ry,w.sx*-.25,P.collapse);
    }
    w.g.rotation.z=rz;w.g.rotation.y=ry;
  }
  k3HeadJaw(R,P,R.head,{jawBase:.14});
  k3EyesGlow(R,P,.8);k3GlowOrb(R.chargeGlow,P,.8);
  for(const ant of R.antennae){
    ant.g.rotation.x=(P.roar?.45:0)+(P.charge>0?-.35:0)
      +(moving?.3:0)+P.collapse*.6+Math.sin(t*3+ant.sx)*.05;
    ant.g.rotation.z=ant.sx*(P.down?.4:0);
  }
  for(const glow of R.antennaGlows)k3GlowOrb(glow,P,.32);
}
function animateKong3D(R,t,moving,walk,opts){
  const P=k3Pose(R,t,moving,walk,opts||{});
  const chest=P.roar&&!(P.opts.throwT>0)&&P.collapse<=0;
  const upright=chest||P.roar;
  k3BodyBob(R,P,moving?Math.abs(Math.sin(walk))*4:0);
  R.body.rotation.x=P.collapse*.2;
  /* hunched on 4 limbs; rises upright for ROAR / CHEST BEAT */
  R.upper.rotation.x=lerp(R.upperPitch,.06,upright?1:0)
    +(P.hitU>=0?.1*P.hitA*P.hitEnv:0)+P.collapse*.25
    +(moving&&!upright?Math.sin(walk*2)*.035:0);
  k3Legs(R,P,{baseHip:-.18,baseKnee:.42,swingAmp:.5,spread:.1});
  /* knuckle-walking arms: fists planted in front, alternating
     steps opposite the legs */
  const step=moving?P.swing*.34:Math.sin(t*2.2)*.04;
  const armPose=(shoulder,elbow,side,ph)=>{
    if(!shoulder)return;
    let shX=-.32+ph,shZ=side*.18,elX=-.18;
    if(upright){shX=-.2;shZ=side*.5;elX=-.5;}
    if(P.collapse>0){
      const flail=Math.sin(t*7.5)*.5*(1-P.collapse);
      shX=lerp(shX,side<0?-.5+flail:.45-flail,P.collapse);
      shZ=lerp(shZ,side*1.25,P.collapse);
    }
    shoulder.rotation.x=shX;shoulder.rotation.z=shZ;
    if(elbow)elbow.rotation.x=elX;
  };
  armPose(R.armL,R.elbowL,-1,step);
  armPose(R.armR,R.elbowR,1,-step);
  if(chest&&R.armL){
    /* clenched fists pumping his chest, alternating */
    const beat=Math.abs(Math.sin(t*13));
    R.armL.rotation.x=-1.25+beat*.5;
    R.armR.rotation.x=-1.25+(1-beat)*.5;
    R.armL.rotation.z=.3;R.armR.rotation.z=-.3;
    if(R.elbowL)R.elbowL.rotation.x=-1.5+beat*.4;
    if(R.elbowR)R.elbowR.rotation.x=-1.5+(1-beat)*.4;
  }
  if(P.opts.throwT>0&&R.armR&&P.collapse<=0){
    /* chunk throw from the hunch */
    const u=clamp(1-P.opts.throwT/.45,0,1);
    R.armR.rotation.x=u<.35?lerp(-.38,1.9,u/.35)
      :lerp(1.9,-1.6,(u-.35)/.65);
    R.armR.rotation.z=-.3;
    if(R.elbowR)R.elbowR.rotation.x=u<.35?-.9:-.2;
    R.upper.rotation.x=lerp(.62,.86,u);
  }
  if(P.hitU>=0&&P.collapse<=0){
    /* v1.18.2 HIT: swinging punches, one after the other —
       hitSide flips on every HIT (app.js), so left and right
       fists take turns. The punching arm cocks back wide,
       then swings across the front with the elbow snapping
       straight; the other fist guards the chin and the whole
       upper body twists into the blow. */
    const side=P.hitSide||1,a=P.hitA,env=P.hitEnv;
    for(const[arm,elbow,armSide]of[[R.armL,R.elbowL,-1],
        [R.armR,R.elbowR,1]]){
      if(!arm)continue;
      let tx,tz,te;
      if(armSide===side){ /* punching arm: haymaker swing */
        tx=a<0?lerp(-.32,.6,-a):lerp(.6,-2.35,a);
        tz=armSide*(a<0?lerp(.18,1.05,-a):lerp(1.05,.1,a));
        te=a<0?lerp(-.18,-1.35,-a):lerp(-1.35,-.05,a);
      }else{ /* guard arm: fist up at the chin, pulled in */
        tx=-1.2;tz=armSide*.3;te=-2.5;
      }
      arm.rotation.x=lerp(arm.rotation.x,tx,env);
      arm.rotation.z=lerp(arm.rotation.z,tz,env);
      if(elbow)elbow.rotation.x=lerp(elbow.rotation.x,te,env);
    }
    R.upper.rotation.y=-side*.45*a*env; /* twist into the punch */
    R.body.position.y+=(a<0?8*(-a):-6*a)*env;
  }else if(R.upper)R.upper.rotation.y=0;
  k3HeadJaw(R,P,R.head,{jawBase:.16,baseX:upright?0:-.8});
  k3EyesGlow(R,P,.3);k3GlowOrb(R.chargeGlow,P,.7);
  /* chest-beat red glow, fading out over the last 0.6s */
  if(R.buffAura){
    const buffT=P.opts.buffT||0,aura=R.buffAura;
    aura.group.visible=buffT>0&&!P.down;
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
}
const K3_ANIMATORS={godzilla:animateGodzilla3D,
  ghidorah:animateGhidorah3D,mecha:animateMecha3D,
  gamera:animateGamera3D,mothra:animateMothra3D,kong:animateKong3D};
function animateKaiju3D(R,t,moving,walk,opts){
  const fn=K3_ANIMATORS[R.kind];
  if(!fn)throw new Error('no 3D animation for '+R.kind);
  return fn(R,t,moving,walk,opts);
}
