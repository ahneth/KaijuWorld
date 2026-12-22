/* Kaiju World v1.11.2 — data.js: kaiju + city map data */
"use strict";
/* ============ DATA ============ */
const KAIJU={
  godzilla:{name:'GODZILLA',emoji:'🦖',desc:'Dark grey with glowing blue back spikes! HUGE atomic breath + a shockwave ROAR. Slow, super tough.',stat:'HP 13000 · BEAM ★★★★★',
    tag:'Slow, super tough — the biggest beam of all!',trait:'Slow · 🛡️ Super tanky',
    moves:[['👣','STOMP','Big shockwave stomp that crushes buildings and landmarks. Only tickles kaiju!'],
      ['👊','HIT','Big arm swipe! Huge damage to kaiju, swats jets from the sky. Barely scratches buildings.'],
      ['🔥','ATOMIC BREATH','Tap BEAM: quick blast. HOLD to charge Lv1→Lv3 — FULL = mega beam, uses ALL energy!'],
      ['📣','ROAR','Shockwave roar: stuns the army and knocks rival kaiju flying.'],
      ['⭐','TRAIT','Glowing blue back spikes flare up while charging.']],
    color:'#4dd8ff',hp:1300,speed:185,beamDmg:150,beamColor:'#4dd8ff',beamCore:'#e8fbff',beamScale:1.65,stompR:165,stompDmg:245,scale:1.12,
    specialName:'ROAR',specialIcon:'📣',specialCd:6},
  ghidorah:{name:'GHIDORAH',emoji:'🐲',desc:'Three heads, triple lightning! ANTI-GRAV lifts enemies up and smashes them down!',stat:'HP 9500 · SPEED ★★★★★',
    tag:'Very fast kaiju, but the most fragile. Three heads!',trait:'💨 Very fast · 💔 Fragile',
    moves:[['👣','STOMP','Quick stomp — small, but he can do it all day.'],
      ['👊','HIT','All three heads whip forward! Huge damage to kaiju, swats jets from the sky.'],
      ['⚡','GRAVITY LIGHTNING','Tap BEAM: triple lightning. HOLD to charge — thicker, forked chain zap. FULL = all energy!'],
      ['🌀','ANTI-GRAV','Lifts tanks, helicopters — even rival kaiju — then SMASHES them down!'],
      ['⭐','TRAIT','All three heads glow while charging.']],
    color:'#ffd23f',hp:950,speed:235,beamDmg:105,beamColor:'#ffe14d',beamCore:'#fffbe0',beamScale:1,stompR:140,stompDmg:203,scale:1.05,
    specialName:'ANTI-GRAV',specialIcon:'🌀',specialCd:7},
  mecha:{name:'MECHA GODZILLA',emoji:'🤖',desc:'All-silver robot! Eye lasers + chest cannon, and auto-aim explosive MISSILES.',stat:'HP 11500 · RANGE ★★★★★',
    tag:'All-silver robot. Balanced speed and armour.',trait:'⚖️ Balanced · 🎯 Long range',
    moves:[['👣','STOMP','Heavy metal stomp with a big dust ring.'],
      ['👊','HIT','Metal arm swipe with a servo snap! Huge damage to kaiju, swats jets from the sky.'],
      ['🔥','SPACE BEAM','Tap BEAM: eye lasers + chest cannon. HOLD to charge — FULL = twin mega beams, all energy!'],
      ['🚀','MISSILES','Auto-aim missile barrage that hunts rivals, army and buildings.'],
      ['⭐','TRAIT','Chest cannon and beacon flare while charging.']],
    color:'#b0bec5',hp:1150,speed:205,beamDmg:125,beamColor:'#cfe8ff',beamCore:'#ffffff',beamScale:1,stompR:150,stompDmg:224,scale:1.08,
    specialName:'MISSILES',specialIcon:'🚀',specialCd:5},
  gamera:{name:'GAMERA',emoji:'🐢',desc:'Friendly turtle with a huge shell! Hold FIREBALL to charge, JET SPIN smashes everything. Shell blocks hits from behind!',stat:'HP 12000 · FIRE ★★★★★',
    tag:'Friendly turtle with a huge shell. Slowest walker!',trait:'Slowest · 🐚 Tanky shell',
    moves:[['👣','STOMP','Shell-bounce hop, belly-first landing, biggest dust ring.'],
      ['👊','HIT','Headbutt lunge! Huge damage to kaiju, swats jets from the sky.'],
      ['🔥','FIREBALL','Tap: quick fireball. HOLD to charge — bigger splash, longer burn. FULL = all energy!'],
      ['🌀','JET SPIN','Tucks into his shell, spins like a saucer, smashing everything ~3s.'],
      ['🐚','SHELL GUARD','Passive: 15% less damage from behind. Turn your shell to danger!']],
    color:'#66bb3a',hp:1200,speed:162,beamDmg:120,beamColor:'#ff7043',beamCore:'#ffe082',beamScale:1.15,stompR:182,stompDmg:259,scale:1.1,
    specialName:'JET SPIN',specialIcon:'🌀',specialCd:11},
  mothra:{name:'MOTHRA',emoji:'🦋',desc:'Giant fuzzy moth who hovers above the streets! Fastest kaiju of all, but very fragile. Poison scale clouds slow enemies down — jets beware!',stat:'HP 6800 · SPEED 285',
    tag:'Fastest kaiju — hovers over tanks, swats jets!',trait:'Fastest · 💔 HP 6,800',
    moves:[['👣','BODY SLAM','Dives from hover and SLAMS her whole body into the ground — shockwave crushes buildings, blows flyers away. Only tickles kaiju!'],
      ['👊','WING SLAP','Big wing slap! Huge damage to kaiju, swats jets and helis from the sky.'],
      ['✨','SCALE CLOUD','Tap BEAM: quick scale puff. HOLD to charge — fast, flat poison cloud (like Kong chunk) that keeps hurting and SLOWS kaiju inside!'],
      ['📣','CHIRP','Silk chirp: stuns the army and slows rival kaiju.'],
      ['⭐','TRAIT','Hovers above the ground — tank shells hurt much less, but jets can still hit her. Weak to HIT!']],
    color:'#ce93d8',hp:680,speed:285,beamDmg:95,beamColor:'#ce93d8',beamCore:'#f3e5f5',beamScale:1.1,stompR:170,stompDmg:232,scale:1.02,
    specialName:'CHIRP',specialIcon:'📣',specialCd:7},
  kong:{name:'KING KONG',emoji:'🦍',desc:'Giant ape grappler who knuckle-walks hunched over! Much, much faster now — but much lower HP. Double fist slam, hurls fast building chunks, chest-beat glow makes him stronger AND faster!',stat:'HP 8200 · SPEED 255',
    tag:'Very fast ape grappler — biggest fists, glass jaw!',trait:'Very fast · 💔 HP 8,200',
    moves:[['👣','STOMP','Heavy ape stomp that crushes buildings and landmarks. Only tickles kaiju!'],
      ['👊','FIST SLAM','DOUBLE fist slam! Biggest HIT damage of all, swats flyers, cracks buildings too.'],
      ['🪨','CHUNK THROW','Tap BEAM: quick chunk. HOLD to charge — rips up a building chunk and hurls it fast and flat, like a Gamera fireball but quicker. Splash!'],
      ['💪','CHEST BEAT','Pumps his chest: soft pulsing RED GLOW, +25% attack and +22% speed for 6 seconds, and shakes the street!'],
      ['⭐','TRAIT','No energy beam — just fists, chunks and fury.']],
    color:'#ffb74d',hp:820,speed:255,beamDmg:140,beamColor:'#ffb74d',beamCore:'#fff3e0',beamScale:1.2,stompR:172,stompDmg:266,scale:1.14,
    specialName:'CHEST BEAT',specialIcon:'💪',specialCd:9}
};
/* City map is 2x wider and 2x longer than the original
   (4x area; toned down from the 3x/9x map, which felt too big).
   City layouts below are still authored in the old 2600x1750 design
   space and are scaled up x2 by scaleCityData() after the data:
   landmark/building SIZE stays the same, so more buildings fill
   the bigger map. */
const CITY_SCALE=2;
const WORLD={w:2600*CITY_SCALE,h:1750*CITY_SCALE};
const EDGE_BAND=300; /* kaiju can only leave a city inside this edge band */
const CITIES={
  /* Map layout follows the real city: coastlines, rivers, districts,
     named roads and landmarks sit in their true relative places. */
  nyc:{name:'NEW YORK',emoji:'🗽',desc:'Manhattan, Brooklyn Bridge, Statue of Liberty & Times Square.',stat:'🗽 USA',accent:'#4dd8ff',tag:'The city that never sleeps — until you stomp it!',spots:['Statue of Liberty','Empire State','Chrysler Building','One World Trade','Brooklyn Bridge','Times Square'],
    sky:0x87b5e5,fog:0xc7d9ee,sun:0xfff2d8,ground:'#8d99ae',block:'#a9b4c6',road:'#4a4e69',water:'#2e86c9',park:'#57a773',
    palette:['#f4a261','#e9c46a','#a8dadc','#f1fa8c','#ffb4a2','#bdb2ff','#ffc8dd','#90e0a8','#f6bd60','#84a59d'],
    land:[
      [[0,0],[560,0],[520,420],[600,820],[540,1160],[390,1380],[0,1420]],
      [[1250,30],[1430,180],[1390,520],[1320,900],[1220,1240],[1090,1500],[970,1550],[895,1360],[875,950],[915,540],[1030,200]],
      [[1580,0],[2600,0],[2600,1750],[1510,1750],[1430,1460],[1540,1180],[1640,860],[1560,520],[1660,240]],
      [[90,1580],[460,1520],[580,1650],[500,1750],[70,1750]],
      [[700,1520],[800,1500],[850,1580],[790,1660],[690,1640]],
      [[1240,1580],[1380,1560],[1420,1660],[1280,1700]]],
    parks:[
      [[1035,300],[1245,255],[1285,600],[1075,650]],
      [[1760,1240],[2020,1220],[2060,1450],[1800,1480]],
      [[2050,420],[2320,400],[2360,640],[2080,660]],
      [[1750,60],[2050,40],[2080,220],[1780,240]],
      [[120,980],[420,960],[450,1180],[140,1210]]],
    waterLines:[],
    grids:[
      {cx:1140,cy:790,w:640,h:1580,ang:-0.17,sp:86},
      {cx:1900,cy:1280,w:1150,h:920,ang:0.12,sp:96},
      {cx:2080,cy:460,w:1150,h:840,ang:-0.06,sp:100},
      {cx:280,cy:700,w:580,h:1420,ang:0.05,sp:104},
      {cx:320,cy:1650,w:540,h:280,ang:0,sp:96}],
    roads:[
      {pts:[[1250,60],[1140,420],[1070,820],[1010,1180],[980,1500]],w:30,name:'BROADWAY'},
      {pts:[[1320,180],[1240,560],[1180,940],[1100,1320]],w:26,name:'5TH AVE'},
      {pts:[[960,220],[900,620],[890,1020],[930,1400]],w:28},
      {pts:[[1400,240],[1360,620],[1290,980],[1180,1360]],w:28},
      {pts:[[1620,300],[1600,700],[1580,1100],[1520,1480]],w:34,name:'BQE'},
      {pts:[[1680,620],[2050,560],[2450,520]],w:30,name:'QUEENS BLVD'},
      {pts:[[1500,1300],[1900,1320],[2350,1380]],w:30,name:'ATLANTIC AVE'},
      {pts:[[260,0],[300,500],[280,1000],[240,1400]],w:34,name:'NJ TURNPIKE'}],
    rails:[],
    ferryLines:[[[980,1520],[760,1600],[560,1640]]],
    bridges:[
      {a:[560,260],b:[1010,230],towers:true},
      {a:[1220,1240],b:[1550,1180]},
      {a:[1300,1020],b:[1600,960]},
      {a:[1330,760],b:[1620,700]},
      {a:[520,1640],b:[1450,1620],towers:true}],
    zones:[
      {x:1150,y:900,r:340,tall:1},{x:1030,y:1400,r:300,tall:.95},
      {x:1620,y:1280,r:300,tall:.55},{x:470,y:1050,r:260,tall:.6},
      {x:1680,y:700,r:240,tall:.6},{x:1240,y:300,r:220,tall:.45}],
    labels:[
      {t:'🌳 CENTRAL PARK',x:1160,y:450,c:'#1e5631',s:27},
      {t:'MANHATTAN',x:1115,y:720,c:'rgba(255,255,255,.75)',rot:-1.39,s:30},
      {t:'BROOKLYN',x:1980,y:1120,c:'rgba(255,255,255,.65)',s:36},
      {t:'QUEENS',x:2180,y:790,c:'rgba(255,255,255,.65)',s:36},
      {t:'THE BRONX',x:2080,y:300,c:'rgba(255,255,255,.6)',s:32},
      {t:'NEW JERSEY',x:270,y:640,c:'rgba(255,255,255,.6)',rot:-Math.PI/2,s:32},
      {t:'STATEN ISLAND',x:320,y:1650,c:'rgba(255,255,255,.6)',s:24},
      {t:'HUDSON RIVER',x:725,y:820,c:'#eaf6ff',rot:-Math.PI/2,s:32},
      {t:'EAST RIVER',x:1475,y:920,c:'#eaf6ff',rot:-1.25,s:30},
      {t:'UPPER BAY',x:1010,y:1680,c:'#eaf6ff',s:30}],
    landmarks:[
      {type:'liberty',name:'Statue of Liberty',x:765,y:1580},
      {type:'empire',name:'Empire State Building',x:1170,y:950},
      {type:'chrysler',name:'Chrysler Building',x:1265,y:900},
      {type:'wtc',name:'One World Trade Center',x:1010,y:1410},
      {type:'bridge',name:'Brooklyn Bridge',x:1345,y:1310},
      {type:'times',name:'Times Square',x:1065,y:875}],
    spawn:{x:1020,y:1080}},
  tokyo:{name:'TOKYO',emoji:'🗼',desc:'Skytree, Tokyo Tower, Shibuya Crossing & Mt. Fuji view.',stat:'🗼 JAPAN',accent:'#ff8fab',tag:'Neon, cherry blossom and very tall towers!',spots:['Tokyo Tower','Tokyo Skytree','Senso-ji Torii','Mt. Fuji View','Shibuya Crossing','Imperial Palace'],
    sky:0x9db8ec,fog:0xf3d9dc,sun:0xffe9d2,ground:'#9aa5b1',block:'#bcc4cf',road:'#46465e',water:'#3a9ad9',park:'#6fbf73',
    palette:['#ffd6a5','#fdffb6','#caffbf','#9bf6ff','#a0c4ff','#ffc6ff','#ffadad','#bdb2ff','#f6bd60','#f7aef8'],
    land:[
      [[0,0],[2600,0],[2600,980],[2380,1240],[2240,1520],[1960,1600],[1720,1460],[1400,1540],[1080,1460],[760,1540],[420,1460],[0,1560]],
      [[1320,1580],[1560,1560],[1600,1680],[1360,1700]]],
    parks:[
      [[1120,340],[1340,320],[1360,540],[1140,560]],
      [[980,760],[1240,740],[1260,980],[1000,1000]],
      [[420,900],[700,880],[720,1120],[440,1140]],
      [[560,620],[820,600],[840,800],[580,820]],
      [[120,620],[380,600],[400,800],[140,820]]],
    waterLines:[
      {pts:[[1560,0],[1500,360],[1540,720],[1460,1080],[1500,1480]],w:86},
      {pts:[[1960,0],[1900,420],[1980,820],[1920,1220],[2000,1560]],w:130},
      {pts:[[0,1180],[360,1280],[700,1420],[900,1520]],w:80},
      {pts:[[2320,0],[2280,500],[2360,980]],w:90}],
    grids:[
      {cx:1050,cy:820,w:1750,h:1450,ang:0.08,sp:94},
      {cx:2080,cy:700,w:1050,h:1450,ang:-0.05,sp:100},
      {cx:350,cy:700,w:720,h:1450,ang:0.15,sp:104}],
    roads:[
      {pts:[[1120,520],[1240,820],[1180,1180],[1120,1460]],w:30,name:'CHUO-DORI'},
      {pts:[[620,300],[580,700],[620,1220]],w:30,name:'MEIJI-DORI'},
      {pts:[[300,1480],[800,1500],[1300,1520],[1900,1500],[2350,1300]],w:32,name:'BAYSHORE ROUTE'},
      {pts:[[420,420],[1050,300],[1700,420],[1850,1000],[1500,1450]],w:30},
      {pts:[[1500,760],[1900,760],[2350,820]],w:28}],
    rails:[
      {pts:[[1050,390],[1330,470],[1480,720],[1420,1020],[1180,1240],[820,1260],[560,1080],[500,760],[640,480]],color:'#43a047',loop:true},
      {pts:[[0,760],[500,760],[1050,820],[1500,760]],color:'#fb8c00'}],
    ferryLines:[[[1450,1630],[1100,1680],[760,1660]]],
    bridges:[
      {a:[1180,1470],b:[1450,1620],towers:true},
      {a:[1440,340],b:[1600,320]},
      {a:[1450,820],b:[1580,800]},
      {a:[1880,900],b:[2040,880]}],
    zones:[
      {x:620,y:700,r:300,tall:1},{x:760,y:380,r:260,tall:.8},
      {x:1280,y:880,r:300,tall:.95},{x:620,y:1220,r:260,tall:.8},
      {x:1450,y:350,r:220,tall:.5},{x:1460,y:1630,r:180,tall:.5},
      {x:260,y:1400,r:260,tall:.6}],
    labels:[
      {t:'SHINJUKU',x:620,y:545,c:'rgba(255,255,255,.7)',s:30},
      {t:'SHIBUYA',x:620,y:1345,c:'rgba(255,255,255,.7)',s:30},
      {t:'GINZA',x:1355,y:1000,c:'rgba(255,255,255,.7)',s:28},
      {t:'ASAKUSA',x:1380,y:215,c:'rgba(255,255,255,.7)',s:28},
      {t:'IKEBUKURO',x:760,y:295,c:'rgba(255,255,255,.65)',s:27},
      {t:'🌸 UENO PARK',x:1240,y:440,c:'#1e5631',s:25},
      {t:'IMPERIAL PALACE',x:1120,y:715,c:'#1e5631',s:24},
      {t:'SUMIDA RIVER',x:1515,y:920,c:'#eaf6ff',rot:-Math.PI/2,s:27},
      {t:'ARAKAWA RIVER',x:1945,y:700,c:'#eaf6ff',rot:-Math.PI/2,s:27},
      {t:'TOKYO BAY',x:950,y:1670,c:'#eaf6ff',s:34},
      {t:'← MT. FUJI',x:300,y:815,c:'rgba(255,255,255,.75)',s:27}],
    landmarks:[
      {type:'tower',name:'Tokyo Tower',x:980,y:1180},
      {type:'skytree',name:'Tokyo Skytree',x:1720,y:300},
      {type:'torii',name:'Senso-ji Torii',x:1455,y:300},
      {type:'fuji',name:'Mt. Fuji View',x:300,y:980},
      {type:'shibuya',name:'Shibuya Crossing',x:620,y:1220},
      {type:'castle',name:'Imperial Palace',x:1120,y:870}],
    spawn:{x:1050,y:1080}},
  hk:{name:'HONG KONG',emoji:'🌃',desc:'Victoria Harbour, IFC & ICC towers, Star Ferry & The Peak.',stat:'🌃 HONG KONG',accent:'#ffd54f',tag:'A harbour of skyscrapers under The Peak!',spots:['IFC Tower','Bank of China','ICC Tower','The Peak','Star Ferry Pier','Big Buddha'],
    sky:0x7fa8dd,fog:0xf2cfc0,sun:0xffe3c2,ground:'#8fa3b8',block:'#b2c2d4',road:'#3d405b',water:'#1f7a8c',park:'#4caf7d',
    palette:['#f9c74f','#f9844a','#90be6d','#43aa8b','#577590','#f3722c','#f8961e','#bdb2ff','#ffc8dd','#a8dadc'],
    land:[
      [[0,0],[2600,0],[2600,520],[2280,620],[1920,540],[1580,640],[1360,580],[1300,760],[1090,790],[1010,620],[760,680],[460,590],[170,670],[0,590]],
      [[680,1100],[950,1020],[1350,1060],[1800,1000],[2250,1080],[2450,1240],[2280,1420],[1850,1520],[1350,1580],[900,1520],[700,1400],[600,1240]],
      [[0,980],[300,920],[500,1020],[540,1300],[380,1560],[0,1600]],
      [[420,760],[620,730],[660,850],[460,890]]],
    parks:[
      [[1020,520],[1220,500],[1240,640],[1040,660]],
      [[1580,1060],[1820,1040],[1840,1200],[1600,1220]],
      [[650,1240],[1150,1200],[1500,1320],[1400,1540],[900,1520],[680,1400]],
      [[1500,80],[1950,60],[2000,300],[1550,320]],
      [[60,1050],[420,1000],[480,1300],[300,1520],[40,1480]]],
    waterLines:[],
    grids:[
      {cx:1300,cy:330,w:2450,h:640,ang:0.03,sp:92},
      {cx:1550,cy:1280,w:1950,h:580,ang:-0.04,sp:88},
      {cx:260,cy:1260,w:560,h:680,ang:0.1,sp:100}],
    roads:[
      {pts:[[1180,120],[1170,420],[1180,760]],w:32,name:'NATHAN RD'},
      {pts:[[980,700],[1180,760],[1400,640]],w:28},
      {pts:[[700,1120],[1050,1060],[1500,1080],[2000,1060],[2380,1180]],w:30,name:'CONNAUGHT RD'},
      {pts:[[1050,1180],[1450,1160],[1850,1180]],w:28,name:'HENNESSY RD'},
      {pts:[[1050,1180],[900,1280],[760,1400]],w:24,name:'PEAK RD'},
      {pts:[[300,300],[900,260],[1600,300],[2300,380]],w:30}] ,
    rails:[
      {pts:[[1180,300],[1180,760],[1150,1050],[1250,1250]],color:'#e53935'},
      {pts:[[500,500],[1050,1080],[1700,1120]],color:'#1e88e5'}],
    ferryLines:[[[1180,790],[1170,900],[1140,1030]]],
    bridges:[
      {a:[480,1000],b:[600,830],towers:true},
      {a:[600,760],b:[760,660]}],
    zones:[
      {x:1120,y:1120,r:320,tall:1},{x:1180,y:640,r:280,tall:.9},
      {x:1700,y:1120,r:260,tall:.8},{x:1180,y:380,r:260,tall:.75},
      {x:2050,y:520,r:240,tall:.6},{x:1650,y:220,r:240,tall:.5},
      {x:620,y:520,r:220,tall:.55}],
    labels:[
      {t:'KOWLOON',x:880,y:360,c:'rgba(255,255,255,.65)',s:34},
      {t:'NEW TERRITORIES',x:1950,y:230,c:'rgba(255,255,255,.6)',s:30},
      {t:'VICTORIA HARBOUR',x:1620,y:855,c:'#eaf6ff',s:34},
      {t:'HONG KONG ISLAND',x:1620,y:1380,c:'rgba(255,255,255,.65)',s:32},
      {t:'LANTAU ISLAND',x:255,y:1115,c:'rgba(255,255,255,.65)',s:24},
      {t:'⛰️ THE PEAK',x:760,y:1510,c:'#eaffea',s:25},
      {t:'TSIM SHA TSUI',x:1180,y:835,c:'#eaf6ff',s:23},
      {t:'CENTRAL',x:1120,y:985,c:'#eaf6ff',s:24},
      {t:'CAUSEWAY BAY',x:1700,y:975,c:'#eaf6ff',s:23},
      {t:'MONG KOK',x:1180,y:295,c:'rgba(255,255,255,.65)',s:24}],
    landmarks:[
      {type:'ifc',name:'IFC Tower',x:1050,y:1120},
      {type:'boc',name:'Bank of China Tower',x:1300,y:1150},
      {type:'icc',name:'ICC Tower',x:920,y:605},
      {type:'peak',name:'The Peak',x:760,y:1400},
      {type:'ferry',name:'Star Ferry Pier',x:1180,y:880},
      {type:'buddha',name:'Big Buddha',x:260,y:1280}],
    spawn:{x:1350,y:500}},
  paris:{name:'PARIS',emoji:'🥐',desc:'Eiffel Tower, Notre-Dame, Arc de Triomphe & the Seine.',stat:'🇫🇷 FRANCE',accent:'#f4a7c3',tag:'Elegant boulevards, cream blocks, café awnings!',
    spots:['Eiffel Tower','Arc de Triomphe','Notre-Dame','Louvre Pyramid','Sacré-Cœur','Panthéon'],skip:.3,
    sky:0x9fc3ec,fog:0xf6e3d3,sun:0xfff0d6,ground:'#a8a29a',block:'#c9bfa8',road:'#55506b',water:'#3f8fbf',park:'#5da864',
    palette:['#f3e5c3','#eed9ae','#f7ecd2','#e8d3a2','#f2d8b3','#e6cfae','#efe0bd','#dcc7a0','#f6e7c8','#e9d8b4'],
    land:[
      [[0,0],[2600,0],[2600,1750],[0,1750]]],
    parks:[
      [[660,1210],[1040,1270],[1010,1480],[640,1430]],
      [[60,470],[370,450],[390,800],[80,840]],
      [[2190,1060],[2520,1040],[2540,1390],[2210,1410]],
      [[1560,150],[1970,130],[2000,400],[1590,430]],
      [[1450,1220],[1760,1200],[1780,1440],[1470,1460]],
      [[1240,700],[1460,690],[1470,800],[1250,810]]],
    waterLines:[
      {pts:[[0,1060],[420,990],[760,1050],[1080,950],[1340,905]],w:112},
      {pts:[[1340,905],[1620,845],[1880,875],[2130,915]],w:74},
      {pts:[[1340,905],[1620,1015],[1880,1045],[2130,915]],w:74},
      {pts:[[2130,915],[2380,865],[2600,895]],w:112}],
    grids:[
      {cx:900,cy:520,w:1750,h:920,ang:0.32,sp:92},
      {cx:1900,cy:520,w:1350,h:880,ang:-0.14,sp:94},
      {cx:850,cy:1400,w:1650,h:700,ang:-0.2,sp:94},
      {cx:2050,cy:1400,w:1150,h:680,ang:0.24,sp:96}],
    roads:[
      {pts:[[600,600],[900,705],[1180,800],[1420,845],[1580,800]],w:38,name:'CHAMPS-ÉLYSÉES'},
      {pts:[[600,600],[330,430]],w:26,name:'AV. FOCH'},
      {pts:[[600,600],[820,390]],w:26},
      {pts:[[600,600],[900,610]],w:26},
      {pts:[[600,600],[380,790]],w:26},
      {pts:[[600,600],[640,880]],w:26},
      {pts:[[600,600],[420,330]],w:26},
      {pts:[[1180,800],[1240,1080],[1300,1400]],w:30,name:'BD SAINT-MICHEL'},
      {pts:[[1750,290],[1780,600],[1820,850]],w:28,name:'BD DE CLICHY'},
      {pts:[[300,1450],[900,1520],[1600,1560],[2300,1500]],w:30,name:'PÉRIPHÉRIQUE'},
      {pts:[[2050,500],[2080,900],[2120,1300]],w:28}],
    rails:[
      {pts:[[420,760],[900,700],[1420,760],[1900,700],[2350,760]],color:'#e53935'},
      {pts:[[1050,250],[1100,700],[1150,1150],[1200,1550]],color:'#1e88e5'}],
    ferryLines:[[[500,1005],[900,990],[1300,930],[1750,955],[2250,905]]],
    bridges:[
      {a:[815,975],b:[855,1110]},
      {a:[1110,880],b:[1145,1010]},
      {a:[1645,830],b:[1685,945]},
      {a:[1930,930],b:[1965,1060]},
      {a:[2260,825],b:[2290,950]}],
    zones:[
      {x:1350,y:650,r:330,tall:.42},{x:1950,y:650,r:300,tall:.45},
      {x:900,y:1350,r:300,tall:.38},{x:2050,y:1350,r:280,tall:.4},
      {x:1750,y:430,r:240,tall:.3},{x:500,y:1050,r:240,tall:.35}],
    labels:[
      {t:'MONTMARTRE',x:1780,y:470,c:'rgba(255,255,255,.7)',s:30},
      {t:'LE MARAIS',x:2050,y:640,c:'rgba(255,255,255,.65)',s:28},
      {t:'LATIN QUARTER',x:1620,y:1170,c:'rgba(255,255,255,.65)',s:27},
      {t:'🌳 BOIS DE BOULOGNE',x:225,y:660,c:'#1e5631',rot:-Math.PI/2,s:24},
      {t:'🌳 BOIS DE VINCENNES',x:2365,y:1230,c:'#1e5631',rot:-Math.PI/2,s:24},
      {t:'CHAMP DE MARS',x:845,y:1385,c:'#1e5631',s:24},
      {t:'ÎLE DE LA CITÉ',x:1760,y:962,c:'rgba(255,255,255,.85)',s:23},
      {t:'SEINE',x:700,y:1018,c:'#eaf6ff',s:30},
      {t:'SAINT-GERMAIN',x:1120,y:1180,c:'rgba(255,255,255,.6)',s:25}],
    landmarks:[
      {type:'eiffel',name:'Eiffel Tower',x:620,y:1180},
      {type:'arc',name:'Arc de Triomphe',x:600,y:600},
      {type:'notredame',name:'Notre-Dame',x:1870,y:960,scale:.9},
      {type:'louvre',name:'Louvre Pyramid',x:1600,y:738,scale:1},
      {type:'sacre',name:'Sacré-Cœur',x:1760,y:295},
      {type:'pantheon',name:'Panthéon',x:1950,y:1300}],
    spawn:{x:1180,y:660}},
  london:{name:'LONDON',emoji:'🎡',desc:'Big Ben, Tower Bridge, London Eye & the Thames.',stat:'🇬🇧 ENGLAND',accent:'#ef5350',tag:'Red buses, brick streets and a very bendy river!',
    spots:['Big Ben','Tower Bridge','London Eye','St Paul’s','Buckingham Palace','The Shard','Tower of London'],skip:.32,
    sky:0x93b4dd,fog:0xdfe6ee,sun:0xfff3da,ground:'#8d99a6',block:'#b3ab9c',road:'#454a5e',water:'#2f7fb8',park:'#4f9e57',
    palette:['#c08552','#a9714b','#e3d5b8','#d9c7a7','#b5654d','#e8e0cc','#9c6644','#cbb59a','#e6ccb2','#b08968'],
    land:[
      [[0,0],[2600,0],[2600,1750],[0,1750]]],
    parks:[
      [[110,370],[510,350],[530,610],[130,630]],
      [[740,170],[1090,150],[1110,370],[760,390]],
      [[660,540],[880,620],[860,780],[650,720]],
      [[2030,1340],[2440,1320],[2460,1590],[2050,1610]],
      [[150,1180],[480,1160],[500,1420],[170,1440]],
      [[1280,240],[1560,220],[1580,420],[1300,440]]],
    waterLines:[
      {pts:[[0,990],[450,905],[800,935],[1050,1020],[1400,1090],[1750,1015],[2080,945],[2330,1030],[2470,1200],[2380,1420],[2600,1480]],w:138}],
    grids:[
      {cx:850,cy:560,w:1650,h:950,ang:0.1,sp:94},
      {cx:1950,cy:540,w:1300,h:900,ang:-0.08,sp:92},
      {cx:950,cy:1400,w:1750,h:650,ang:-0.05,sp:96},
      {cx:2150,cy:1180,w:800,h:700,ang:0.18,sp:90}],
    roads:[
      {pts:[[600,600],[820,700],[980,830]],w:32,name:'THE MALL'},
      {pts:[[350,520],[800,500],[1250,540],[1700,600]],w:30,name:'OXFORD ST'},
      {pts:[[980,830],[1300,860],[1600,800],[1980,800]],w:30,name:'THE STRAND'},
      {pts:[[1080,1130],[1450,1250],[1900,1280],[2300,1240]],w:28,name:'SOUTH BANK'},
      {pts:[[600,600],[580,1000],[620,1450]],w:28},
      {pts:[[1550,300],[1570,650],[1600,800]],w:28},
      {pts:[[300,1550],[1000,1580],[1800,1560],[2400,1600]],w:30,name:'SOUTH CIRCULAR'}],
    rails:[
      {pts:[[420,640],[800,580],[1250,620],[1700,700],[2150,760]],color:'#e53935'},
      {pts:[[950,250],[980,600],[1020,1000],[1050,1400]],color:'#1e88e5'},
      {pts:[[600,1100],[1100,1180],[1700,1220],[2250,1180]],color:'#43a047'}],
    ferryLines:[[[500,920],[1000,1000],[1500,1050],[2050,960],[2400,1180]]],
    bridges:[
      {a:[955,870],b:[995,1030]},
      {a:[1240,940],b:[1285,1110]},
      {a:[1700,930],b:[1745,1100]},
      {a:[2280,950],b:[2335,1120]}],
    zones:[
      {x:1650,y:680,r:320,tall:.92},{x:2320,y:1130,r:260,tall:.95},
      {x:1000,y:720,r:300,tall:.5},{x:1750,y:1250,r:260,tall:.62},
      {x:600,y:420,r:260,tall:.4},{x:2150,y:500,r:240,tall:.5}],
    labels:[
      {t:'🌳 HYDE PARK',x:320,y:500,c:'#1e5631',s:27},
      {t:'WESTMINSTER',x:880,y:760,c:'rgba(255,255,255,.7)',s:27},
      {t:'THE CITY',x:1720,y:600,c:'rgba(255,255,255,.7)',s:30},
      {t:'CANARY WHARF',x:2320,y:1010,c:'rgba(255,255,255,.7)',s:24},
      {t:'🌳 GREENWICH PARK',x:2245,y:1475,c:'#1e5631',s:25},
      {t:'RIVER THAMES',x:1450,y:1052,c:'#eaf6ff',s:30},
      {t:'SOHO',x:1050,y:620,c:'rgba(255,255,255,.6)',s:26},
      {t:'SOUTHWARK',x:1600,y:1320,c:'rgba(255,255,255,.6)',s:26}],
    landmarks:[
      {type:'bigben',name:'Big Ben',x:950,y:845},
      {type:'towerbridge',name:'Tower Bridge',x:2080,y:945,rot:Math.PI/2},
      {type:'londoneye',name:'London Eye',x:1090,y:1150},
      {type:'stpauls',name:'St Paul’s Cathedral',x:1550,y:745},
      {type:'buckingham',name:'Buckingham Palace',x:600,y:600},
      {type:'shard',name:'The Shard',x:1780,y:1180},
      {type:'towerlondon',name:'Tower of London',x:1920,y:780}],
    spawn:{x:1250,y:700}},
  sf:{name:'SAN FRANCISCO',emoji:'🌉',desc:'Golden Gate Bridge, Painted Ladies, Lombard St & the Bay.',stat:'🇺🇸 CALIFORNIA',accent:'#ff7043',tag:'Fog, steep hills, cable cars and colourful houses!',
    spots:['Golden Gate Bridge','Transamerica Pyramid','Coit Tower','Painted Ladies','Lombard Street','Ferry Building','Salesforce Tower','Alcatraz'],
    sky:0x8fc1e9,fog:0xe8eef2,sun:0xfff2d8,ground:'#97a3a8',block:'#c2b8a6',road:'#4a4e69',water:'#2b7fbf',park:'#57a773',
    palette:['#f4a7b9','#a7d7c5','#f9d976','#b8a9e8','#8ecae6','#ffb4a2','#caffbf','#ffc6ff','#a0c4ff','#fdffb6'],
    land:[
      [[0,0],[780,0],[850,250],[580,365],[300,305],[0,370]],
      [[60,540],[430,480],[760,530],[1080,445],[1450,420],[1780,400],[1920,560],[1880,900],[1960,1300],[1900,1750],[0,1750],[0,700]],
      [[1480,175],[1670,150],[1720,255],[1530,305]],
      [[2360,0],[2600,0],[2600,1750],[2410,1750],[2330,950],[2390,420]]],
    parks:[
      [[80,1070],[750,1050],[760,1210],[90,1230]],
      [[110,550],[510,530],[530,750],[130,770]],
      [[880,950],[1080,940],[1090,1080],[890,1090]],
      [[1150,1250],[1420,1230],[1440,1430],[1170,1450]],
      [[140,150],[520,130],[560,300],[180,320]],
      [[2420,500],[2580,490],[2590,760],[2430,770]]],
    waterLines:[],
    grids:[
      {cx:1450,cy:850,w:1050,h:1150,ang:0.06,sp:90},
      {cx:750,cy:950,w:1150,h:1250,ang:-0.03,sp:96},
      {cx:400,cy:180,w:760,h:330,ang:0.12,sp:100},
      {cx:2480,cy:950,w:300,h:1600,ang:0,sp:96}],
    roads:[
      {pts:[[1830,760],[1500,950],[1150,1150],[850,1320]],w:34,name:'MARKET ST'},
      {pts:[[900,560],[920,1000],[940,1500]],w:30,name:'VAN NESS AVE'},
      {pts:[[700,560],[1180,560],[1600,600]],w:28,name:'LOMBARD ST'},
      {pts:[[1780,420],[1880,700],[1860,1050],[1920,1400]],w:30,name:'THE EMBARCADERO'},
      {pts:[[120,700],[110,1150],[130,1600]],w:30,name:'GREAT HIGHWAY'},
      {pts:[[520,420],[760,560],[1050,700]],w:30,name:'US-101'},
      {pts:[[1180,560],[1160,850],[1180,1200]],w:24,name:'HYDE ST'}],
    rails:[
      {pts:[[1830,820],[1500,1010],[1180,1200],[900,1380]],color:'#fb8c00'},
      {pts:[[1180,560],[1170,800],[1180,1050]],color:'#c62828'}],
    ferryLines:[[[1830,720],[1720,470],[1620,300]],[[1860,860],[2120,850],[2360,860]]],
    bridges:[
      {a:[1900,900],b:[2360,845],towers:true}],
    zones:[
      {x:1650,y:920,r:330,tall:1},{x:1450,y:650,r:280,tall:.62},
      {x:820,y:1020,r:280,tall:.34},{x:450,y:1350,r:300,tall:.3},
      {x:2480,y:850,r:220,tall:.55},{x:400,y:200,r:240,tall:.3}],
    labels:[
      {t:'MARIN HEADLANDS',x:380,y:105,c:'rgba(255,255,255,.7)',s:26},
      {t:'SAN FRANCISCO BAY',x:2120,y:520,c:'#eaf6ff',rot:-1.15,s:31},
      {t:'PACIFIC OCEAN',x:42,y:950,c:'#eaf6ff',rot:-Math.PI/2,s:26},
      {t:'🌳 GOLDEN GATE PARK',x:420,y:1145,c:'#1e5631',s:25},
      {t:'DOWNTOWN',x:1500,y:760,c:'rgba(255,255,255,.65)',s:27},
      {t:'THE MISSION',x:1280,y:1330,c:'rgba(255,255,255,.65)',s:26},
      {t:'EAST BAY',x:2490,y:300,c:'rgba(255,255,255,.65)',rot:-Math.PI/2,s:27},
      {t:'ALCATRAZ ISLAND',x:1600,y:345,c:'#eaf6ff',s:22}],
    landmarks:[
      {type:'goldengate',name:'Golden Gate Bridge',x:520,y:425,rot:Math.PI/2},
      {type:'transamerica',name:'Transamerica Pyramid',x:1620,y:820},
      {type:'coit',name:'Coit Tower',x:1520,y:560},
      {type:'painted',name:'Painted Ladies',x:755,y:1015},
      {type:'lombard',name:'Lombard Street',x:1180,y:560},
      {type:'ferrybldg',name:'Ferry Building',x:1780,y:728},
      {type:'salesforce',name:'Salesforce Tower',x:1580,y:1090},
      {type:'alcatraz',name:'Alcatraz',x:1600,y:228}],
    spawn:{x:1280,y:920}},
  sydney:{name:'SYDNEY',emoji:'🐚',desc:'Opera House sails, Harbour Bridge, Circular Quay & Bondi Beach.',stat:'🇦🇺 AUSTRALIA',accent:'#039be5',tag:'The harbour city — ferries, sails and a giant coat hanger!',
    spots:['Sydney Opera House','Sydney Harbour Bridge','Sydney Tower Eye','Crown Sydney, Barangaroo','Luna Park','Bondi Pavilion'],skip:.1,
    sky:0x7ec8f2,fog:0xd6ecf5,sun:0xfff2c8,ground:'#93a58f',block:'#bfc7b2',road:'#4a4e5e',water:'#1288b8',park:'#4f9e57',
    palette:['#f6e3c5','#e8b4b8','#a8dadc','#f6bd60','#bdb2ff','#90e0a8','#ffc8dd','#e9c46a','#84a59d','#f4a261'],
    /* North Shore (top, jagged bays + peninsulas), the branching harbour
       channel, then the CBD shore: Barangaroo, The Rocks, Circular Quay,
       Opera House point, Botanic Gardens, bays east to South Head, and
       the Pacific coast curving down through Bondi. Islands included. */
    land:[
      [[0,0],[2600,0],[2600,360],[2420,430],[2320,360],[2180,470],[2050,430],
       [1960,545],[1840,470],[1720,560],[1600,480],[1500,560],[1380,500],
       [1280,565],[1180,470],[1060,545],[940,450],[820,530],[700,430],
       [560,515],[430,420],[300,505],[170,430],[0,505]],
      [[0,720],[220,680],[360,745],[470,640],[560,745],[650,665],[705,725],
       [760,905],[860,985],[945,900],[1010,760],[1085,690],[1160,725],
       [1240,680],[1320,712],[1400,732],[1460,640],[1525,598],[1575,662],
       [1660,705],[1725,638],[1785,725],[1865,785],[1935,700],[2015,762],
       [2085,700],[2165,762],[2245,700],[2335,640],[2405,725],[2365,905],
       [2425,1085],[2332,1185],[2385,1305],[2305,1485],[2365,1750],[0,1750]],
      [[565,585],[655,575],[675,625],[590,640]],          /* Goat Island */
      [[325,540],[425,530],[445,585],[345,598]],          /* Cockatoo Island */
      [[1585,528],[1665,522],[1678,568],[1600,576]],      /* Fort Denison */
      [[1935,592],[2035,585],[2052,638],[1955,648]],      /* Shark Island */
      [[1845,632],[1925,628],[1938,672],[1860,678]]],     /* Clark Island */
    parks:[
      [[1560,705],[1745,685],[1785,865],[1585,905]],      /* Royal Botanic Gardens + Domain */
      [[1362,982],[1482,972],[1492,1145],[1372,1155]],    /* Hyde Park */
      [[1780,1185],[2055,1165],[2085,1405],[1812,1425]],  /* Centennial Park */
      [[1745,175],[1905,160],[1925,355],[1765,372]],      /* Mosman bushland */
      [[235,985],[525,962],[555,1205],[268,1225]],        /* Inner-west parkland */
      [[1095,1185],[1305,1168],[1325,1345],[1115,1362]],  /* Prince Alfred Park */
      [[570,588],[650,580],[668,620],[595,634]],
      [[332,545],[418,537],[438,580],[352,592]],
      [[1592,533],[1658,528],[1670,563],[1607,570]],
      [[1942,597],[2028,591],[2044,632],[1962,642]],
      [[1852,637],[1918,633],[1930,667],[1867,672]]],
    deserts:[                                             /* sand: Bondi curve + Manly */
      [[2425,1085],[2332,1185],[2385,1305],[2305,1485],[2248,1330],[2262,1180],[2345,1105]],
      [[2385,438],[2600,362],[2600,545],[2452,548]]],
    waterLines:[                                          /* branching bays + rivers */
      {pts:[[760,545],[705,345],[762,165],[722,0]],w:66},        /* Lane Cove River */
      {pts:[[2055,455],[1985,300],[2055,140],[2005,0]],w:78},    /* Middle Harbour */
      {pts:[[0,642],[300,618],[565,642]],w:60},                  /* Parramatta River */
      {pts:[[648,745],[698,905],[668,1045]],w:46},               /* Blackwattle Bay */
      {pts:[[305,752],[262,925],[318,1085]],w:52},               /* Iron Cove */
      {pts:[[860,985],[905,1135],[872,1295]],w:42},              /* Darling Harbour tail */
      {pts:[[1525,1750],[1662,1585],[1612,1435]],w:88}],         /* Botany Bay bite */
    grids:[
      {cx:1330,cy:905,w:720,h:660,ang:0.04,sp:86},        /* CBD */
      {cx:1320,cy:318,w:820,h:560,ang:-0.03,sp:90},       /* North Sydney */
      {cx:1985,cy:1060,w:920,h:920,ang:-0.06,sp:94},      /* Eastern suburbs */
      {cx:625,cy:1160,w:1020,h:960,ang:0.05,sp:96},       /* Inner west */
      {cx:2080,cy:292,w:960,h:520,ang:0.02,sp:96},        /* Mosman / North Shore east */
      {cx:1310,cy:1465,w:1520,h:560,ang:-0.02,sp:98}],    /* South */
    roads:[
      {pts:[[1332,712],[1338,980],[1352,1300],[1385,1620]],w:30,name:'GEORGE ST'},
      {pts:[[1405,735],[1412,1010],[1430,1330]],w:26,name:'PITT ST'},
      {pts:[[1450,1010],[1750,1085],[2050,1145],[2305,1205]],w:30,name:'OXFORD ST'},
      {pts:[[1150,1010],[820,1085],[450,1160],[80,1210]],w:32,name:'PARRAMATTA RD'},
      {pts:[[1242,565],[1265,360],[1330,150],[1380,0]],w:32,name:'PACIFIC HWY'},
      {pts:[[1330,330],[1650,368],[1985,425],[2285,405]],w:28,name:'MILITARY RD'},
      {pts:[[1400,1160],[1620,1360],[1830,1580],[1980,1750]],w:30,name:'ANZAC PDE'},
      {pts:[[1050,760],[1085,1010],[1120,1290]],w:26,name:'WESTERN DIST'},
      {pts:[[2050,1145],[2190,1270],[2300,1420]],w:24,name:'BONDI RD'}],
    rails:[
      {pts:[[1242,690],[1332,712],[1425,790],[1445,960],[1360,1085],[1235,1035],[1195,860]],color:'#43a047',loop:true},
      {pts:[[1242,690],[1248,520],[1285,340],[1360,140]],color:'#e53935'},
      {pts:[[1445,960],[1750,1062],[2050,1145],[2285,1225]],color:'#1e88e5'},
      {pts:[[1235,1035],[900,1110],[520,1185],[120,1245]],color:'#fb8c00'}],
    ferryLines:[[[1400,700],[1750,585],[2150,520],[2420,478]],
      [[1400,700],[1560,565],[1830,545]],
      [[1400,700],[1050,628],[650,608],[250,622]],
      [[1400,700],[1830,668],[2245,652]],
      [[905,905],[1010,742],[1240,668]]],
    bridges:[
      {a:[815,782],b:[985,838]},                          /* Anzac Bridge */
      {a:[1968,318],b:[2112,352]},                        /* Spit Bridge */
      {a:[330,905],b:[475,862]}],                         /* Iron Cove Bridge */
    zones:[
      {x:1332,y:888,r:305,tall:1},{x:1122,y:782,r:205,tall:.9},
      {x:1322,y:362,r:245,tall:.8},{x:1985,y:1152,r:225,tall:.55},
      {x:1520,y:182,r:225,tall:.6},{x:352,y:1062,r:245,tall:.5}],
    labels:[
      {t:'SYDNEY HARBOUR',x:1735,y:612,c:'#eaf6ff',s:30},
      {t:'CIRCULAR QUAY',x:1362,y:672,c:'#eaf6ff',s:22},
      {t:'THE ROCKS',x:1188,y:768,c:'rgba(255,255,255,.7)',s:22},
      {t:'BARANGAROO',x:1042,y:842,c:'rgba(255,255,255,.65)',s:22},
      {t:'DARLING HARBOUR',x:862,y:1088,c:'#eaf6ff',rot:-Math.PI/2,s:22},
      {t:'🌳 ROYAL BOTANIC GARDENS',x:1672,y:792,c:'#1e5631',s:21},
      {t:'NORTH SYDNEY',x:1322,y:262,c:'rgba(255,255,255,.7)',s:26},
      {t:'MOSMAN',x:2135,y:262,c:'rgba(255,255,255,.62)',s:25},
      {t:'BALMAIN',x:468,y:812,c:'rgba(255,255,255,.62)',s:24},
      {t:'CBD',x:1332,y:812,c:'rgba(255,255,255,.72)',s:30},
      {t:'🏖️ BONDI BEACH',x:2195,y:1218,c:'rgba(120,85,30,.9)',s:25},
      {t:'PACIFIC OCEAN',x:2505,y:980,c:'#eaf6ff',rot:-Math.PI/2,s:28},
      {t:'PARRAMATTA RIVER',x:285,y:588,c:'#eaf6ff',s:22},
      {t:'LANE COVE RIVER',x:662,y:262,c:'#eaf6ff',rot:-Math.PI/2,s:21},
      {t:'MIDDLE HARBOUR',x:2108,y:205,c:'#eaf6ff',rot:-Math.PI/2,s:21},
      {t:'SURRY HILLS',x:1565,y:1125,c:'rgba(255,255,255,.6)',s:24},
      {t:'NEWTOWN',x:905,y:1305,c:'rgba(255,255,255,.6)',s:25},
      {t:'FORT DENISON',x:1628,y:600,c:'#eaf6ff',s:19}],
    landmarks:[
      {type:'operahouse',name:'Sydney Opera House',x:1492,y:628},
      {type:'harbourbridge',name:'Sydney Harbour Bridge',x:1242,y:592,rot:Math.PI/2},
      {type:'sydneytower',name:'Sydney Tower Eye',x:1332,y:888},
      {type:'crownbarangaroo',name:'Crown Sydney, Barangaroo',x:1118,y:742},
      {type:'lunapark',name:'Luna Park',x:1172,y:452},
      {type:'bondipavilion',name:'Bondi Pavilion',x:2288,y:1222}],
    spawn:{x:1290,y:1095}},

  honolulu:{name:'HONOLULU',emoji:'🌺',desc:'Waikiki curve, Diamond Head crater, Pearl Harbor & Iolani Palace.',stat:'🇺🇸 HAWAII, USA',accent:'#ec407a',tag:'Aloha! Surf, rainbows and a volcano crater to stomp!',
    spots:['Diamond Head','Aloha Tower','Iolani Palace','USS Arizona Memorial','Duke Kahanamoku Statue','Hanauma Bay'],skip:.04,
    sky:0x6fc7f2,fog:0xd8f0ee,sun:0xfff2c8,ground:'#8fae7a',block:'#c9c2a8',road:'#4a4e5e',water:'#0e9bb5',park:'#3f9e57',
    palette:['#ffffff','#ffd6a5','#a8dadc','#ffc8dd','#caffbf','#f6bd60','#ffadad','#9bf6ff','#f9d976','#bdb2ff'],
    /* Oahu south shore: Koolau ridge across the top, Pearl Harbor's
       branching lochs west, downtown + Ala Moana, the Waikiki curve,
       Diamond Head crater, Kahala + Hanauma east. */
    land:[
      [[0,180],[500,120],[1000,180],[1500,110],[2000,170],[2400,120],[2600,300],
       [2480,560],[2320,760],[2180,920],[2050,1010],[1920,1085],[1780,1045],
       [1600,1125],[1420,1085],[1280,1145],[1120,1085],[980,1155],[840,1095],
       [700,1185],[520,1125],[360,1225],[180,1155],[0,1245]]],
    parks:[
      [[1320,300],[1560,280],[1500,720],[1360,760]],       /* Manoa valley */
      [[1620,320],[1840,300],[1800,680],[1660,720]],       /* Palolo valley */
      [[760,300],[1080,280],[1100,560],[800,600]],         /* Nuuanu / Punchbowl */
      [[1880,880],[2120,860],[2140,1060],[1900,1085]],     /* Diamond Head crater park */
      [[1180,980],[1360,965],[1375,1090],[1195,1105]],     /* Ala Moana park */
      [[180,420],[520,400],[545,650],[205,675]],           /* Pearl Harbor shore park */
      [[2220,980],[2460,960],[2480,1180],[2240,1200]]],
    deserts:[                                              /* Waikiki + Ala Moana sand */
      [[1420,1085],[1600,1125],[1780,1045],[1860,1085],[1680,1185],[1480,1160]],
      [[1120,1085],[1280,1145],[1330,1185],[1160,1160]]],
    waterLines:[                                           /* Pearl Harbor lochs */
      {pts:[[620,1160],[600,920],[520,720],[560,520]],w:74},
      {pts:[[600,920],[760,760],[820,580]],w:58},
      {pts:[[600,920],[430,780],[380,600]],w:58},
      {pts:[[980,1155],[1010,1010]],w:52},                 /* Honolulu Harbor */
      {pts:[[1420,300],[1445,560],[1420,780]],w:34}],      /* Manoa stream */
    grids:[
      {cx:1080,cy:860,w:760,h:620,ang:0.05,sp:88},         /* Downtown */
      {cx:1620,cy:920,w:720,h:520,ang:-0.08,sp:86},        /* Waikiki / Ala Moana */
      {cx:620,cy:880,w:760,h:760,ang:0.03,sp:96},          /* Pearl City / Aiea */
      {cx:2100,cy:760,w:820,h:700,ang:-0.04,sp:98},        /* East Honolulu */
      {cx:1300,cy:480,w:1700,h:520,ang:0.02,sp:100}],      /* valleys / ridge foot */
    roads:[
      {pts:[[120,1120],[620,1060],[1080,1020],[1420,1045],[1780,1010],[2180,900]],w:32,name:'ALA MOANA BLVD'},
      {pts:[[160,980],[700,920],[1150,880],[1600,845],[2050,760]],w:30,name:'H-1 FREEWAY'},
      {pts:[[1080,1020],[1120,760],[1180,480],[1240,220]],w:28,name:'PALI HWY'},
      {pts:[[1420,1045],[1500,820],[1580,560]],w:26,name:'UNIVERSITY AVE'},
      {pts:[[2180,900],[2320,700],[2440,470]],w:26,name:'KALANIANAOLE HWY'}],
    rails:[
      {pts:[[180,1020],[620,965],[1080,925],[1420,950],[1720,920]],color:'#ec407a'}],
    ferryLines:[[[1010,1180],[1400,1245],[1850,1220]],[[620,1200],[900,1280],[1250,1270]]],
    bridges:[
      {a:[520,760],b:[700,745]},{a:[840,1095],b:[980,1155]}],
    zones:[
      {x:1620,y:950,r:280,tall:1},{x:1280,y:980,r:240,tall:.9},
      {x:1080,y:880,r:260,tall:.85},{x:620,y:900,r:240,tall:.45},
      {x:2100,y:820,r:240,tall:.4}],
    labels:[
      {t:'⛰️ KOOLAU MOUNTAINS',x:1300,y:205,c:'#1e5631',s:27},
      {t:'PEARL HARBOR',x:620,y:660,c:'#eaf6ff',rot:-Math.PI/2,s:24},
      {t:'DOWNTOWN',x:1080,y:790,c:'rgba(255,255,255,.7)',s:25},
      {t:'ALA MOANA',x:1280,y:905,c:'rgba(255,255,255,.65)',s:23},
      {t:'🏖️ WAIKIKI',x:1620,y:1085,c:'rgba(120,85,30,.9)',s:27},
      {t:'MANOA VALLEY',x:1445,y:520,c:'#1e5631',rot:-Math.PI/2,s:22},
      {t:'PACIFIC OCEAN',x:1300,y:1400,c:'#eaf6ff',s:34},
      {t:'KAHALA',x:2050,y:900,c:'rgba(255,255,255,.6)',s:24}],
    landmarks:[
      {type:'diamondhead',name:'Diamond Head',x:2005,y:975},
      {type:'alohatower',name:'Aloha Tower',x:1018,y:1062},
      {type:'iolani',name:'Iolani Palace',x:1132,y:952},
      {type:'arizona',name:'USS Arizona Memorial',x:528,y:858},
      {type:'dukestatue',name:'Duke Kahanamoku Statue',x:1632,y:1062},
      {type:'hanauma',name:'Hanauma Bay',x:2220,y:800}],
    spawn:{x:1505,y:960}},
  dubai:{name:'DUBAI',emoji:'🏙️',desc:'Burj Khalifa, Palm Jumeirah, Burj Al Arab sail & Dubai Creek.',stat:'🇦🇪 UAE',accent:'#d4a017',tag:'Tallest tower on Earth — can a kaiju reach the top?',
    spots:['Burj Khalifa','Burj Al Arab','Atlantis, The Palm','Dubai Frame','Cayan Tower, Marina','Museum of the Future'],skip:.03,
    sky:0x9fd4ec,fog:0xf2e3c2,sun:0xfff0c0,ground:'#c9b183',block:'#dcc9a2',road:'#5a5248',water:'#1595b8',park:'#5da864',
    palette:['#ffffff','#f3e5c3','#a8dadc','#f6bd60','#e8d3a2','#bdb2ff','#ffc8dd','#9bf6ff','#e9c46a','#d8c8a4'],
    /* Coast runs SW-NE, sea NW: Palm Jumeirah offshore, Marina + Burj
       Al Arab SW, Downtown + Burj Khalifa centre, Dubai Creek cutting
       inland, Deira beyond it, desert edge SE. */
    land:[
      [[0,1180],[420,1025],[760,925],[1080,805],[1400,695],[1680,595],
       [2050,455],[2600,265],[2600,1750],[0,1750]],
      [[470,700],[545,690],[560,760],[485,772]],           /* Palm trunk */
      [[330,470],[520,400],[720,455],[760,545],[640,610],[430,615],[325,555]], /* Palm crescent */
      [[420,560],[500,520],[545,575],[465,620]],           /* Palm fronds */
      [[540,545],[625,515],[660,575],[575,615]],
      [[880,905],[960,885],[978,945],[898,962]]],          /* Burj Al Arab island */
    parks:[
      [[1180,900],[1420,875],[1440,1060],[1200,1085]],     /* Burj Park / lake */
      [[2050,760],[2320,735],[2340,940],[2070,965]],       /* Creek park */
      [[620,1080],[860,1055],[880,1230],[640,1255]]],
    deserts:[                                              /* Palm sand + desert edge */
      [[330,470],[520,400],[720,455],[760,545],[640,610],[430,615],[325,555]],
      [[900,1750],[1500,1385],[2100,1285],[2600,1405],[2600,1750]]],
    waterLines:[                                           /* Dubai Creek */
      {pts:[[1725,565],[1785,765],[1725,965],[1855,1125],[2060,1185]],w:86},
      {pts:[[1855,1125],[2050,1085],[2240,1125]],w:48},
      {pts:[[700,985],[760,1120],[720,1260]],w:54}],       /* Marina canal */
    grids:[
      {cx:1480,cy:880,w:820,h:720,ang:-0.32,sp:88},        /* Downtown */
      {cx:2050,cy:720,w:900,h:760,ang:-0.2,sp:92},         /* Deira / creek east */
      {cx:700,cy:1080,w:760,h:640,ang:-0.35,sp:88},        /* Marina / JBR */
      {cx:1150,cy:1150,w:1100,h:700,ang:-0.15,sp:96},
      {cx:2250,cy:1150,w:760,h:640,ang:0.05,sp:98}],
    roads:[
      {pts:[[180,1240],[700,1045],[1150,880],[1500,720],[1900,560],[2400,400]],w:36,name:'SHEIKH ZAYED RD'},
      {pts:[[420,1420],[1050,1220],[1650,1020],[2250,860]],w:30,name:'AL KHAIL RD'},
      {pts:[[1480,880],[1785,765],[2050,720]],w:26,name:'AL MAKTOUM ST'},
      {pts:[[700,1080],[1050,1180],[1500,1280]],w:26,name:'AL WASL RD'}],
    rails:[
      {pts:[[220,1205],[700,1015],[1150,855],[1500,700],[1920,545],[2380,395]],color:'#e53935'},
      {pts:[[1785,765],[1950,900],[2100,1085]],color:'#43a047'}],
    ferryLines:[[[1725,700],[1785,900],[1855,1085]],[[520,820],[900,760],[1350,650]]],
    bridges:[
      {a:[1640,700],b:[1880,660]},{a:[1600,920],b:[1860,900]},
      {a:[1660,1100],b:[1920,1140]}],
    zones:[
      {x:1480,y:860,r:320,tall:1},{x:700,y:1060,r:270,tall:.95},
      {x:2050,y:700,r:280,tall:.7},{x:1150,y:920,r:240,tall:.75},
      {x:2250,y:1080,r:240,tall:.55}],
    labels:[
      {t:'ARABIAN GULF',x:420,y:300,c:'#eaf6ff',s:32},
      {t:'🌴 PALM JUMEIRAH',x:545,y:660,c:'rgba(120,85,30,.9)',s:24},
      {t:'DUBAI MARINA',x:700,y:1185,c:'rgba(255,255,255,.65)',s:24},
      {t:'JUMEIRAH',x:1020,y:985,c:'rgba(255,255,255,.62)',s:24},
      {t:'DOWNTOWN',x:1480,y:1025,c:'rgba(255,255,255,.7)',s:26},
      {t:'DUBAI CREEK',x:1812,y:900,c:'#eaf6ff',rot:-Math.PI/2,s:23},
      {t:'DEIRA',x:2120,y:620,c:'rgba(255,255,255,.65)',s:27},
      {t:'BUR DUBAI',x:1560,y:1185,c:'rgba(255,255,255,.6)',s:24},
      {t:'🏜️ DESERT',x:2050,y:1520,c:'rgba(120,85,30,.85)',s:30}],
    landmarks:[
      {type:'burjkhalifa',name:'Burj Khalifa',x:1482,y:812},
      {type:'burjalarab',name:'Burj Al Arab',x:928,y:922},
      {type:'atlantispalm',name:'Atlantis, The Palm',x:545,y:478},
      {type:'dubaiframe',name:'Dubai Frame',x:1882,y:622},
      {type:'cayantower',name:'Cayan Tower',x:712,y:1012},
      {type:'museumfuture',name:'Museum of the Future',x:1330,y:748}],
    spawn:{x:1460,y:1020}},
  buenosaires:{name:'BUENOS AIRES',emoji:'💃',desc:'Obelisco, Casa Rosada, La Boca colours & Puerto Madero docks.',stat:'🇦🇷 ARGENTINA',accent:'#4fc3f7',tag:'Tango, football and the widest avenue on Earth!',
    spots:['Obelisco','Casa Rosada','Caminito, La Boca','Puente de la Mujer','Floralis Genérica','Kavanagh Building'],skip:.09,
    sky:0x8fc7e8,fog:0xd8e8ee,sun:0xfff0d0,ground:'#93a58f',block:'#b8bfae',road:'#4a4e5e',water:'#7a9a8a',park:'#4f9e57',
    palette:['#f6e3c5','#e8b4b8','#a8dadc','#f6bd60','#bdb2ff','#90e0a8','#ffc8dd','#ffadad','#84a59d','#f4a261'],
    /* Rio de la Plata wide + muddy to the east, Puerto Madero docks,
       9 de Julio avenue, Recoleta/Palermo north, La Boca + Riachuelo
       south-east, sprawl west. */
    land:[
      [[0,0],[1900,0],[2050,300],[1985,560],[2055,905],[1955,1155],
       [1755,1325],[1905,1505],[1705,1750],[0,1750]]],
    parks:[
      [[1180,180],[1620,160],[1650,430],[1210,455]],       /* Palermo parks */
      [[1520,520],[1740,505],[1755,650],[1535,665]],       /* Recoleta / Plaza Francia */
      [[620,1180],[980,1155],[1005,1400],[645,1425]],      /* Parque Centenario south */
      [[240,240],[620,220],[645,470],[265,495]],
      [[1850,980],[2020,965],[2035,1120],[1865,1135]]],    /* Costanera Sur reserve */
    deserts:[],
    waterLines:[                                           /* Puerto Madero docks + Riachuelo */
      {pts:[[1840,660],[2060,650]],w:38},
      {pts:[[1840,760],[2060,752]],w:38},
      {pts:[[1840,862],[2060,855]],w:38},
      {pts:[[1840,962],[2060,955]],w:38},
      {pts:[[600,1750],[1000,1485],[1450,1325],[1955,1185]],w:58},
      {pts:[[1900,0],[2020,180],[2050,300]],w:64}],        /* delta channels */
    grids:[
      {cx:1450,cy:820,w:900,h:820,ang:0.02,sp:86},         /* Centro */
      {cx:1400,cy:360,w:1100,h:620,ang:-0.04,sp:90},       /* Palermo / Recoleta */
      {cx:650,cy:850,w:1100,h:1200,ang:0.05,sp:94},        /* west sprawl */
      {cx:1450,cy:1350,w:1100,h:620,ang:-0.03,sp:96},      /* south */
      {cx:2050,cy:1420,w:600,h:560,ang:0,sp:98}],
    roads:[
      {pts:[[1452,180],[1452,820],[1462,1400]],w:64,name:'AV. 9 DE JULIO'},
      {pts:[[420,822],[1000,815],[1452,812],[1800,805]],w:30,name:'AV. CORRIENTES'},
      {pts:[[1452,812],[1620,805],[1782,800]],w:28,name:'AV. DE MAYO'},
      {pts:[[1620,520],[1450,340],[1250,140]],w:30,name:'AV. DEL LIBERTADOR'},
      {pts:[[420,240],[420,900],[450,1550]],w:32,name:'AV. GRAL. PAZ'},
      {pts:[[1452,1100],[1620,1220],[1780,1300]],w:26,name:'AV. SAN JUAN'}],
    rails:[
      {pts:[[420,822],[1000,815],[1452,812],[1782,800]],color:'#e53935'},
      {pts:[[1452,240],[1452,812],[1462,1380]],color:'#43a047'},
      {pts:[[1782,800],[1620,1020],[1450,1325]],color:'#1e88e5'}],
    ferryLines:[[[2020,700],[2320,620],[2520,520]],[[2020,1050],[2350,1150]]],
    bridges:[
      {a:[1880,760],b:[2010,755]},{a:[1650,1300],b:[1800,1245]}],
    zones:[
      {x:1520,y:820,r:320,tall:1},{x:1720,y:620,r:240,tall:.85},
      {x:1920,y:820,r:220,tall:.9},{x:1400,y:360,r:260,tall:.6},
      {x:650,y:850,r:260,tall:.45}],
    labels:[
      {t:'RÍO DE LA PLATA',x:2320,y:820,c:'#eaf6ff',rot:-Math.PI/2,s:32},
      {t:'PUERTO MADERO',x:1925,y:1015,c:'rgba(255,255,255,.65)',s:22},
      {t:'RECOLETA',x:1635,y:585,c:'rgba(255,255,255,.65)',s:24},
      {t:'PALERMO',x:1400,y:305,c:'#1e5631',s:26},
      {t:'CENTRO',x:1320,y:700,c:'rgba(255,255,255,.7)',s:26},
      {t:'SAN TELMO',x:1620,y:1025,c:'rgba(255,255,255,.62)',s:24},
      {t:'🎨 LA BOCA',x:1720,y:1255,c:'rgba(255,255,255,.75)',s:25},
      {t:'RIACHUELO',x:1250,y:1425,c:'#eaf6ff',s:23}],
    landmarks:[
      {type:'obelisco',name:'Obelisco',x:1452,y:812},
      {type:'casarosada',name:'Casa Rosada',x:1782,y:800},
      {type:'caminito',name:'Caminito, La Boca',x:1722,y:1172},
      {type:'puentedelamujer',name:'Puente de la Mujer',x:1932,y:808},
      {type:'floralis',name:'Floralis Genérica',x:1642,y:472},
      {type:'kavanagh',name:'Kavanagh Building',x:1712,y:612}],
    spawn:{x:1362,y:985}},
  capetown:{name:'CAPE TOWN',emoji:'⛰️',desc:'Table Mountain flat-top, Lion\'s Head, V&A Waterfront & Robben Island.',stat:'🇿🇦 SOUTH AFRICA',accent:'#fb8c00',tag:'A mountain with a tablecloth — stomp carefully!',
    spots:['Table Mountain','Lion\'s Head','V&A Waterfront','Cape Town Stadium','Robben Island','Castle of Good Hope'],skip:.05,
    sky:0x7ec8f2,fog:0xd6ecf5,sun:0xfff2c8,ground:'#93a58f',block:'#bfc7b2',road:'#4a4e5e',water:'#1288b8',park:'#4f9e57',
    palette:['#ffffff','#ffd6a5','#a8dadc','#ffc8dd','#caffbf','#f6bd60','#ffadad','#9bf6ff','#e9c46a','#bdb2ff'],
    /* Table Bay + harbour north, City Bowl under Table Mountain,
       Lion's Head + stadium west, peninsula south-west, False Bay
       south-east, Cape Flats sprawl east, Robben Island offshore. */
    land:[
      [[620,420],[900,520],[1150,560],[1350,500],[1750,560],[2100,380],
       [2600,300],[2600,1750],[1750,1750],[1500,1505],[1250,1585],
       [1050,1405],[920,1585],[760,1750],[560,1525],[520,1185],
       [620,885],[700,660],[640,540]],
      [[330,300],[472,285],[492,362],[350,380]]],          /* Robben Island */
    parks:[
      [[800,770],[1260,725],[1310,1030],[850,1085]],       /* Table Mountain park */
      [[620,700],[800,685],[815,850],[635,865]],           /* Signal Hill / Lion's Head foot */
      [[1320,1020],[1600,1000],[1620,1220],[1340,1240]],   /* Kirstenbosch / Newlands */
      [[1900,820],[2260,800],[2280,1040],[1920,1060]],
      [[338,306],[464,293],[482,356],[356,372]]],
    deserts:[                                              /* Blouberg + Muizenberg sand */
      [[620,420],[900,520],[820,585],[600,500]],
      [[1250,1585],[1500,1505],[1560,1585],[1320,1660]]],
    waterLines:[],
    grids:[
      {cx:1220,cy:680,w:700,h:520,ang:0.06,sp:86},         /* City Bowl / CBD */
      {cx:2050,cy:760,w:1000,h:820,ang:-0.03,sp:94},       /* Cape Flats */
      {cx:1450,cy:1180,w:900,h:700,ang:0.04,sp:96},        /* Southern suburbs */
      {cx:720,cy:1250,w:520,h:900,ang:0.18,sp:98},         /* peninsula towns */
      {cx:2250,cy:1350,w:700,h:620,ang:0,sp:98}],
    roads:[
      {pts:[[1220,640],[1650,620],[2150,580],[2520,540]],w:32,name:'N1'},
      {pts:[[1220,700],[1500,980],[1720,1280],[1900,1580]],w:30,name:'N2'},
      {pts:[[1080,585],[900,700],[720,920],[600,1250],[660,1580]],w:28,name:'M6 COAST RD'},
      {pts:[[1220,760],[1040,880],[920,1050]],w:24,name:'TABLE MTN RD'}],
    rails:[
      {pts:[[1280,620],[1650,700],[2050,820],[2400,980]],color:'#e53935'},
      {pts:[[1280,620],[1400,900],[1380,1220],[1250,1500]],color:'#1e88e5'}],
    ferryLines:[[[1080,560],[760,430],[430,345]],[[1080,560],[1500,470],[1950,420]]],
    bridges:[],
    zones:[
      {x:1220,y:660,r:285,tall:1},{x:1060,y:600,r:220,tall:.7},
      {x:2050,y:720,r:260,tall:.55},{x:1450,y:1120,r:240,tall:.45},
      {x:720,y:470,r:220,tall:.4}],
    labels:[
      {t:'TABLE BAY',x:1250,y:405,c:'#eaf6ff',s:30},
      {t:'V&A WATERFRONT',x:1060,y:525,c:'rgba(255,255,255,.7)',s:21},
      {t:'CITY BOWL',x:1220,y:600,c:'rgba(255,255,255,.65)',s:23},
      {t:'⛰️ TABLE MOUNTAIN',x:1045,y:955,c:'#1e5631',s:24},
      {t:'ATLANTIC OCEAN',x:300,y:980,c:'#eaf6ff',rot:-Math.PI/2,s:28},
      {t:'CAPE FLATS',x:2080,y:920,c:'rgba(255,255,255,.6)',s:26},
      {t:'FALSE BAY',x:1620,y:1620,c:'#eaf6ff',s:27},
      {t:'CAPE PENINSULA',x:700,y:1330,c:'rgba(255,255,255,.6)',rot:-1.15,s:22}],
    landmarks:[
      {type:'tablemountain',name:'Table Mountain',x:1042,y:862},
      {type:'lionshead',name:'Lion\'s Head',x:718,y:752},
      {type:'waterfrontwheel',name:'V&A Waterfront',x:1078,y:588},
      {type:'capestadium',name:'Cape Town Stadium',x:762,y:602},
      {type:'robbenisland',name:'Robben Island',x:410,y:332},
      {type:'castlegoodhope',name:'Castle of Good Hope',x:1282,y:672}],
    spawn:{x:1170,y:700}},
  mexicocity:{name:'MEXICO CITY',emoji:'🌮',desc:'Angel de la Independencia, Zócalo, Chapultepec & Torre Latino.',stat:'🇲🇽 MEXICO',accent:'#43a047',tag:'Tacos, volcanoes and a golden angel watching!',
    spots:['Ángel de la Independencia','Zócalo Cathedral','Palacio de Bellas Artes','Chapultepec Castle','Torre Latinoamericana','Xochimilco'],skip:.08,
    sky:0x8fc7e8,fog:0xe8ddc8,sun:0xfff0d0,ground:'#a8a583',block:'#c2bfa8',road:'#4a4e5e',water:'#2e8a9e',park:'#4f9e57',
    palette:['#ffffff','#ffd6a5','#a8dadc','#ffc8dd','#caffbf','#f6bd60','#ffadad','#9bf6ff','#e9c46a','#bdb2ff'],
    /* High-altitude sprawl in a mountain-ringed basin: Chapultepec
       park west, Reforma diagonal to the Angel, Centro + Zocalo east,
       dry lakebed (Texcoco) east, Xochimilco canals south. */
    land:[
      [[0,0],[2600,0],[2600,700],[2250,825],[2350,1105],[2600,1255],
       [2600,1750],[0,1750]]],
    parks:[
      [[275,615],[765,575],[805,1025],[320,1085]],         /* Chapultepec */
      [[1280,700],[1445,688],[1455,800],[1290,812]],       /* Alameda */
      [[1180,1330],[1820,1305],[1850,1560],[1210,1585]],   /* Xochimilco */
      [[1980,1080],[2260,1062],[2275,1260],[1995,1278]],   /* Cerro de la Estrella */
      [[180,180],[620,160],[645,420],[205,442]],           /* Desierto de los Leones */
      [[2050,220],[2420,205],[2440,440],[2070,455]]],
    deserts:[                                              /* dry lakebed east */
      [[2250,825],[2350,1105],[2600,1255],[2600,700]]],
    waterLines:[                                           /* Xochimilco canals */
      {pts:[[1250,1400],[1500,1420],[1800,1400]],w:36},
      {pts:[[1320,1520],[1550,1500],[1780,1520]],w:32},
      {pts:[[1500,1330],[1510,1560]],w:30}],
    grids:[
      {cx:1450,cy:850,w:950,h:800,ang:0.03,sp:86},         /* Centro */
      {cx:650,cy:1250,w:1000,h:800,ang:-0.04,sp:94},       /* south-west */
      {cx:2050,cy:650,w:900,h:800,ang:0.05,sp:94},         /* east / Neza */
      {cx:1300,cy:360,w:1700,h:560,ang:-0.02,sp:96},       /* north */
      {cx:1500,cy:1450,w:1200,h:520,ang:0.02,sp:98}],
    roads:[
      {pts:[[760,1025],[980,765],[1240,640],[1520,620]],w:34,name:'PASEO DE LA REFORMA'},
      {pts:[[1150,180],[1165,760],[1180,1400]],w:32,name:'INSURGENTES'},
      {pts:[[1520,620],[1520,980],[1500,1420]],w:30,name:'CALZ. DE TLALPAN'},
      {pts:[[420,850],[1000,838],[1520,825],[2100,800]],w:28,name:'EJE CENTRAL'},
      {pts:[[300,300],[300,1450],[900,1580],[1900,1500]],w:30,name:'PERIFÉRICO'}],
    rails:[
      {pts:[[420,850],[1000,838],[1520,825],[2050,800]],color:'#e53935'},
      {pts:[[1150,300],[1165,760],[1180,1250]],color:'#43a047'},
      {pts:[[1520,620],[1520,980],[1500,1400]],color:'#1e88e5'}],
    ferryLines:[[[1300,1425],[1520,1445],[1760,1425]]],
    bridges:[],
    zones:[
      {x:1450,y:820,r:320,tall:1},{x:980,y:765,r:260,tall:.9},
      {x:1150,y:520,r:240,tall:.7},{x:2050,y:650,r:260,tall:.5},
      {x:650,y:1250,r:240,tall:.45}],
    labels:[
      {t:'⛰️ SIERRA DE LAS CRUCES',x:430,y:300,c:'#1e5631',s:23},
      {t:'🌳 CHAPULTEPEC',x:540,y:925,c:'#1e5631',s:25},
      {t:'REFORMA',x:1105,y:665,c:'rgba(255,255,255,.65)',s:23},
      {t:'CENTRO / ZÓCALO',x:1520,y:725,c:'rgba(255,255,255,.7)',s:24},
      {t:'LAKE TEXCOCO (DRY)',x:2420,y:985,c:'rgba(120,85,30,.85)',rot:-Math.PI/2,s:22},
      {t:'🌸 XOCHIMILCO',x:1510,y:1375,c:'#1e5631',s:24},
      {t:'🌋 POPOCATÉPETL →',x:2180,y:1620,c:'rgba(255,255,255,.6)',s:23}],
    landmarks:[
      {type:'angelindependencia',name:'Ángel de la Independencia',x:982,y:762},
      {type:'zocalo',name:'Zócalo Cathedral',x:1522,y:822},
      {type:'bellasartes',name:'Palacio de Bellas Artes',x:1402,y:758},
      {type:'chapultepeccastle',name:'Chapultepec Castle',x:542,y:752},
      {type:'torrelatino',name:'Torre Latinoamericana',x:1462,y:882},
      {type:'xochimilco',name:'Xochimilco',x:1505,y:1452}],
    spawn:{x:1470,y:985}},
  singapore:{name:'SINGAPORE',emoji:'🦁',desc:'Marina Bay Sands, Supertrees, Merlion & Singapore Flyer.',stat:'🇸🇬 SINGAPORE',accent:'#ef5350',tag:'A lion city of gardens, ships and supertrees!',
    spots:['Marina Bay Sands','Supertrees','Merlion','Singapore Flyer','Jewel Changi','Esplanade'],skip:.01,
    sky:0x7ec8f2,fog:0xd6ecf5,sun:0xfff2c8,ground:'#8fae7a',block:'#bfc7b2',road:'#4a4e5e',water:'#1288b8',park:'#3f9e57',
    palette:['#ffffff','#ffd6a5','#a8dadc','#ffc8dd','#caffbf','#f6bd60','#ffadad','#9bf6ff','#e9c46a','#bdb2ff'],
    /* Diamond island: reservoirs + jungle north-centre, Orchard +
       CBD south-centre, Marina Bay inlet, harbour + Sentosa south,
       Changi east, Jurong west, causeway north. */
    land:[
      [[180,765],[420,525],[800,385],[1300,305],[1850,345],[2300,525],
       [2485,765],[2325,985],[1985,1085],[1900,1190],[1720,1140],[1705,1025],[1585,1125],
       [1425,1045],[1205,1145],[825,1185],[425,1085],[205,925]],
      [[1050,1305],[1405,1285],[1455,1425],[1105,1455]],    /* Sentosa */
      [[1980,300],[2180,285],[2200,380],[2000,395]],        /* Pulau Ubin */
      [[2260,380],[2460,365],[2480,470],[2280,485]]],       /* Tekong */
    parks:[
      [[950,420],[1400,400],[1425,640],[975,662]],          /* Central catchment reservoirs */
      [[1620,1020],[1900,1005],[1920,1170],[1640,1185]],    /* Gardens by the Bay */
      [[1080,1315],[1380,1298],[1425,1405],[1125,1428]],    /* Sentosa green */
      [[420,620],[700,600],[718,790],[438,812]],            /* Jurong Lake gardens */
      [[1985,310],[2172,297],[2190,372],[2005,385]],
      [[1520,620],[1780,605],[1795,760],[1535,775]]],       /* East Coast / Kallang */
    deserts:[                                              /* Sentosa beaches */
      [[1080,1405],[1425,1385],[1455,1425],[1105,1455]]],
    waterLines:[                                           /* Marina Bay + Singapore River */
      {pts:[[1505,1095],[1512,945],[1450,862]],w:88},
      {pts:[[1450,862],[1300,822],[1150,845]],w:40},
      {pts:[[1180,430],[1200,620]],w:52}],                 /* reservoir arm */
    grids:[
      {cx:1450,cy:880,w:820,h:620,ang:0.04,sp:86},         /* CBD / Marina */
      {cx:1150,cy:720,w:760,h:560,ang:-0.06,sp:88},        /* Orchard */
      {cx:520,cy:880,w:700,h:640,ang:0.03,sp:94},          /* Jurong */
      {cx:2050,cy:780,w:820,h:640,ang:-0.03,sp:94},        /* Tampines / Changi */
      {cx:1250,cy:520,w:1200,h:460,ang:0.02,sp:98}],       /* north towns */
    roads:[
      {pts:[[1020,760],[1280,745],[1520,760],[1850,800]],w:30,name:'ORCHARD RD'},
      {pts:[[320,1020],[900,1080],[1450,1060],[2050,980],[2400,880]],w:32,name:'ECP / AYE'},
      {pts:[[1300,340],[1320,640],[1380,900]],w:30,name:'CTE'},
      {pts:[[520,880],[900,760],[1300,640],[1900,560]],w:28,name:'PIE'},
      {pts:[[1250,320],[1250,180]],w:26,name:'CAUSEWAY'}],
    rails:[
      {pts:[[420,920],[900,880],[1300,845],[1700,820],[2150,760]],color:'#43a047'},
      {pts:[[1250,420],[1300,700],[1420,920]],color:'#e53935'},
      {pts:[[1020,760],[1280,745],[1520,760]],color:'#fb8c00'}],
    ferryLines:[[[1250,1220],[1500,1300],[1850,1280]],[[900,1250],[1250,1335]]],
    bridges:[
      {a:[1425,1045],b:[1585,1125]},{a:[1205,1145],b:[1250,1305]}],
    zones:[
      {x:1450,y:920,r:300,tall:1},{x:1150,y:765,r:250,tall:.85},
      {x:520,y:880,r:240,tall:.55},{x:2050,y:780,r:250,tall:.5},
      {x:1250,y:500,r:230,tall:.45}],
    labels:[
      {t:'CENTRAL CATCHMENT',x:1185,y:525,c:'#1e5631',s:22},
      {t:'ORCHARD ROAD',x:1150,y:695,c:'rgba(255,255,255,.68)',s:23},
      {t:'MARINA BAY',x:1512,y:1015,c:'#eaf6ff',rot:-Math.PI/2,s:22},
      {t:'🌳 GARDENS BY THE BAY',x:1770,y:1092,c:'#1e5631',s:21},
      {t:'JURONG',x:520,y:800,c:'rgba(255,255,255,.62)',s:25},
      {t:'CHANGI',x:2220,y:700,c:'rgba(255,255,255,.62)',s:25},
      {t:'SENTOSA',x:1265,y:1362,c:'#1e5631',s:24},
      {t:'SINGAPORE STRAIT',x:1300,y:1585,c:'#eaf6ff',s:28}],
    landmarks:[
      {type:'marinabaysands',name:'Marina Bay Sands',x:1622,y:972},
      {type:'supertrees',name:'Supertrees',x:1772,y:1082},
      {type:'merlion',name:'Merlion',x:1392,y:972},
      {type:'singaporeflyer',name:'Singapore Flyer',x:1742,y:888},
      {type:'jewelchangi',name:'Jewel Changi',x:2252,y:702},
      {type:'esplanade',name:'Esplanade',x:1522,y:902}],
    spawn:{x:1332,y:1012}},
  cairo:{name:'CAIRO',emoji:'🔺',desc:'Giza Pyramids, the Sphinx, Cairo Tower & the mighty Nile.',stat:'🇪🇬 EGYPT',accent:'#e8a33d',tag:'Five thousand years old — and you are about to stomp it!',
    spots:['Giza Pyramids','Great Sphinx','Cairo Tower','The Citadel','Al-Azhar Mosque','Egyptian Museum'],skip:.14,
    sky:0xa8c8e0,fog:0xf2dfba,sun:0xffe8b8,ground:'#c9b183',block:'#dcc49a',road:'#6b5a44',water:'#2e8a9e',park:'#5da864',
    palette:['#eed9ae','#e3c88f','#f3e5c3','#d9b878','#e8d3a2','#cfa96a','#f0dcb0','#e6cfae','#dcc7a0','#f6e7c8'],
    land:[
      [[0,0],[2600,0],[2600,1750],[0,1750]]],
    parks:[
      [[950,560],[1120,540],[1150,1020],[980,1040]],
      [[1980,180],[2380,160],[2410,470],[2010,490]],
      [[1500,1320],[1900,1300],[1930,1580],[1530,1600]],
      [[1180,180],[1500,160],[1520,380],[1200,400]]],
    deserts:[
      [[0,820],[620,900],[700,1250],[640,1750],[0,1750]],
      [[2050,820],[2600,760],[2600,1750],[2150,1750],[2050,1300]],
      [[0,0],[520,0],[560,420],[0,520]]],
    waterLines:[
      {pts:[[880,0],[920,420],[900,860],[940,1300],[920,1750]],w:118},
      {pts:[[1120,420],[1160,800],[1130,1180],[1160,1500]],w:56}],
    grids:[
      {cx:1450,cy:750,w:1100,h:1250,ang:0.06,sp:92},
      {cx:2150,cy:620,w:950,h:1050,ang:-0.08,sp:96},
      {cx:650,cy:620,w:750,h:900,ang:0.1,sp:98},
      {cx:1500,cy:1450,w:1500,h:560,ang:0.03,sp:98}],
    roads:[
      {pts:[[1220,120],[1200,700],[1240,1300],[1280,1680]],w:30,name:'CORNICHE EL NIL'},
      {pts:[[1150,980],[800,1120],[450,1250]],w:32,name:'PYRAMIDS ROAD'},
      {pts:[[1450,820],[1750,1050],[2050,1400]],w:30,name:'SALAH SALEM'},
      {pts:[[1350,420],[1850,380],[2350,420]],w:28,name:'RING ROAD'},
      {pts:[[1250,650],[1650,620],[2100,580]],w:26}],
    rails:[
      {pts:[[1350,250],[1320,700],[1380,1150],[1450,1600]],color:'#e53935'},
      {pts:[[900,1050],[1350,980],[1850,900],[2350,850]],color:'#1e88e5'}],
    ferryLines:[[[1010,300],[1030,800],[1010,1300]]],
    bridges:[
      {a:[830,700],b:[1210,680]},{a:[840,1020],b:[1220,1000]},
      {a:[850,380],b:[1200,360]},{a:[860,1400],b:[1210,1380]}],
    zones:[
      {x:1330,y:700,r:300,tall:.85},{x:2120,y:420,r:300,tall:.62},
      {x:2050,y:900,r:280,tall:.6},{x:680,y:760,r:260,tall:.55},
      {x:1450,y:1450,r:280,tall:.48},{x:1650,y:350,r:240,tall:.5}],
    labels:[
      {t:'NILE',x:1015,y:1180,c:'#eaf6ff',rot:-Math.PI/2,s:32},
      {t:'GEZIRA ISLAND',x:1045,y:790,c:'#1e5631',rot:-Math.PI/2,s:23},
      {t:'GIZA PLATEAU',x:330,y:1080,c:'rgba(120,85,30,.85)',s:30},
      {t:'DOWNTOWN',x:1330,y:600,c:'rgba(255,255,255,.7)',s:26},
      {t:'ISLAMIC CAIRO',x:1680,y:760,c:'rgba(255,255,255,.65)',s:25},
      {t:'HELIOPOLIS',x:2180,y:330,c:'rgba(255,255,255,.65)',s:27},
      {t:'NASR CITY',x:2120,y:1050,c:'rgba(255,255,255,.6)',s:26},
      {t:'MAADI',x:1450,y:1560,c:'rgba(255,255,255,.6)',s:26},
      {t:'🏜️ DESERT',x:2320,y:1420,c:'rgba(120,85,30,.8)',s:26}],
    landmarks:[
      {type:'pyramids',name:'Giza Pyramids',x:400,y:1280},
      {type:'sphinx',name:'Great Sphinx',x:640,y:1420},
      {type:'cairotower',name:'Cairo Tower',x:1045,y:700},
      {type:'citadel',name:'The Citadel',x:1820,y:1120},
      {type:'azhar',name:'Al-Azhar Mosque',x:1580,y:840},
      {type:'cairomuseum',name:'Egyptian Museum',x:1300,y:720}],
    spawn:{x:1450,y:950}},
  rio:{name:'RIO DE JANEIRO',emoji:'🏖️',desc:'Christ the Redeemer, Sugarloaf, Copacabana & Guanabara Bay.',stat:'🇧🇷 BRAZIL',accent:'#00bfa5',tag:'Beaches, mountains and a giant statue with open arms!',
    spots:['Christ the Redeemer','Sugarloaf Mountain','Maracanã','Copacabana Beach','Rio Cathedral','Niterói Museum'],skip:.1,
    sky:0x7fc4ec,fog:0xcfe8e2,sun:0xfff2c8,ground:'#9db08a',block:'#c2bfa8',road:'#4a4e5e',water:'#1f9ab5',park:'#3f9e57',
    palette:['#ffffff','#ffd6a5','#a8dadc','#ffc8dd','#caffbf','#f6bd60','#bdb2ff','#ffadad','#9bf6ff','#f9d976'],
    land:[
      [[0,0],[1720,0],[1840,320],[1640,580],[1900,740],[1760,940],[1960,1120],[1720,1340],[1400,1270],[1080,1410],[680,1370],[330,1500],[0,1460]],
      [[2240,220],[2600,180],[2600,1080],[2330,970],[2180,640]]],
    parks:[
      [[420,520],[980,470],[1020,1020],[460,1070]],
      [[1500,760],[1760,740],[1780,980],[1520,1000]],
      [[1080,1020],[1400,1000],[1420,1220],[1100,1240]],
      [[120,150],[560,130],[590,420],[150,440]]],
    deserts:[
      [[680,1370],[1080,1410],[1400,1270],[1500,1330],[1180,1500],[720,1470]],
      [[1720,1340],[1960,1120],[2040,1180],[1820,1420]]],
    waterLines:[
      {pts:[[1180,1120],[1250,1120]],w:150}],
    grids:[
      {cx:1450,cy:620,w:900,h:950,ang:0.14,sp:90},
      {cx:1200,cy:1280,w:1050,h:520,ang:-0.1,sp:90},
      {cx:650,cy:330,w:1250,h:620,ang:0.05,sp:98},
      {cx:2380,cy:650,w:520,h:900,ang:-0.06,sp:96},
      {cx:350,cy:1250,w:650,h:700,ang:0.1,sp:100}],
    roads:[
      {pts:[[700,1340],[1080,1390],[1400,1280],[1680,1360]],w:30,name:'AV. ATLÂNTICA'},
      {pts:[[1550,620],[1300,520],[900,430],[450,380]],w:32,name:'AV. BRASIL'},
      {pts:[[1450,700],[1250,950],[1150,1250]],w:28,name:'TÚNEL REBOUÇAS'},
      {pts:[[1550,450],[1900,420],[2200,430]],w:26},
      {pts:[[350,700],[700,760],[1050,820]],w:26,name:'LINHA AMARELA'}],
    rails:[
      {pts:[[1550,580],[1350,800],[1200,1080],[1100,1300]],color:'#fb8c00'},
      {pts:[[1550,580],[1200,480],[800,420]],color:'#43a047'}],
    ferryLines:[[[1680,640],[1980,680],[2280,700]]],
    bridges:[
      {a:[1760,400],b:[2240,420],towers:true}],
    zones:[
      {x:1560,y:600,r:300,tall:.92},{x:1220,y:1300,r:300,tall:.78},
      {x:1620,y:1080,r:240,tall:.7},{x:900,y:420,r:280,tall:.52},
      {x:2380,y:650,r:240,tall:.55},{x:420,y:1150,r:260,tall:.45}],
    labels:[
      {t:'GUANABARA BAY',x:2020,y:760,c:'#eaf6ff',rot:-1.2,s:29},
      {t:'ATLANTIC OCEAN',x:1150,y:1620,c:'#eaf6ff',s:34},
      {t:'COPACABANA',x:1130,y:1335,c:'rgba(120,85,30,.85)',s:27},
      {t:'🌳 TIJUCA FOREST',x:700,y:780,c:'#eaffea',s:26},
      {t:'CENTRO',x:1560,y:500,c:'rgba(255,255,255,.7)',s:27},
      {t:'NITERÓI',x:2400,y:520,c:'rgba(255,255,255,.65)',s:27},
      {t:'IPANEMA',x:820,y:1425,c:'rgba(120,85,30,.8)',s:24},
      {t:'LAGOA',x:1250,y:1120,c:'#eaf6ff',s:24}],
    landmarks:[
      {type:'christ',name:'Christ the Redeemer',x:920,y:880},
      {type:'sugarloaf',name:'Sugarloaf Mountain',x:1860,y:1010},
      {type:'maracana',name:'Maracanã Stadium',x:1220,y:430},
      {type:'copa',name:'Copacabana Beach',x:1300,y:1345},
      {type:'riocathedral',name:'Rio Cathedral',x:1500,y:660},
      {type:'niteroi',name:'Niterói Museum',x:2360,y:760}],
    spawn:{x:1450,y:1150}},
  delhi:{name:'DELHI',emoji:'🪷',desc:'India Gate, Red Fort, Lotus Temple, Qutub Minar & the Yamuna.',stat:'🇮🇳 INDIA',accent:'#ef6c00',tag:'Old forts, grand avenues and a temple shaped like a lotus!',
    spots:['India Gate','Red Fort','Lotus Temple','Qutub Minar','Humayun’s Tomb','Rashtrapati Bhavan'],skip:.18,
    sky:0x9fc0e4,fog:0xf2e2c4,sun:0xffe9c0,ground:'#a8a583',block:'#c4b995',road:'#55504a',water:'#3f9ab5',park:'#57a05e',
    palette:['#f3e5c3','#e8b4a0','#f6bd60','#e9c46a','#d9a066','#f2d5a0','#c08552','#e6ccb2','#a8dadc','#f4a261'],
    land:[
      [[0,0],[2600,0],[2600,1750],[0,1750]]],
    parks:[
      [[1180,1080],[1480,1060],[1500,1320],[1200,1340]],
      [[2080,300],[2400,280],[2420,1450],[2100,1470]],
      [[180,500],[520,480],[550,1050],[210,1070]],
      [[760,1180],[1040,1160],[1060,1400],[780,1420]],
      [[1550,180],[1900,160],[1920,400],[1570,420]]],
    waterLines:[
      {pts:[[2020,0],[1980,450],[2040,900],[2000,1350],[2040,1750]],w:104}],
    grids:[
      {cx:1300,cy:800,w:1500,h:1300,ang:0.04,sp:92},
      {cx:700,cy:420,w:1250,h:800,ang:-0.07,sp:96},
      {cx:1850,cy:1300,w:1100,h:800,ang:0.1,sp:96},
      {cx:650,cy:1400,w:1150,h:650,ang:0.06,sp:98},
      {cx:2280,cy:800,w:560,h:1500,ang:0,sp:100}],
    roads:[
      {pts:[[1050,920],[1450,940],[1900,960]],w:36,name:'RAJPATH'},
      {pts:[[700,500],[1300,450],[1950,500],[1980,1100],[1500,1500],[800,1450],[650,1000]],w:30,name:'RING ROAD'},
      {pts:[[1350,700],[1500,1050],[1650,1450]],w:28,name:'MATHURA ROAD'},
      {pts:[[900,1050],[700,1350],[450,1650]],w:30,name:'NH-48'},
      {pts:[[1050,920],[1050,500],[1100,180]],w:26}],
    rails:[
      {pts:[[600,650],[1100,680],[1600,650],[2050,700]],color:'#1e88e5'},
      {pts:[[1350,250],[1330,700],[1400,1150],[1500,1600]],color:'#e53935'},
      {pts:[[700,1150],[1200,1100],[1700,1200],[2100,1250]],color:'#8e24aa'}],
    ferryLines:[[[2020,600],[2030,1100]]],
    bridges:[
      {a:[1880,650],b:[2180,680]},{a:[1890,1100],b:[2190,1130]},
      {a:[1900,1450],b:[2200,1480]}],
    zones:[
      {x:1350,y:700,r:300,tall:.82},{x:1700,y:1300,r:280,tall:.7},
      {x:950,y:620,r:260,tall:.58},{x:650,y:350,r:280,tall:.5},
      {x:600,y:1350,r:280,tall:.52},{x:2280,y:900,r:240,tall:.5}],
    labels:[
      {t:'YAMUNA RIVER',x:2025,y:820,c:'#eaf6ff',rot:-Math.PI/2,s:27},
      {t:'OLD DELHI',x:1450,y:360,c:'rgba(255,255,255,.7)',s:28},
      {t:'NEW DELHI',x:1250,y:820,c:'rgba(255,255,255,.7)',s:28},
      {t:'CONNAUGHT PLACE',x:1350,y:620,c:'rgba(255,255,255,.6)',s:23},
      {t:'🌳 LODHI GARDENS',x:1340,y:1200,c:'#1e5631',s:23},
      {t:'ROHINI',x:620,y:280,c:'rgba(255,255,255,.6)',s:26},
      {t:'DWARKA',x:520,y:1500,c:'rgba(255,255,255,.6)',s:26},
      {t:'NOIDA →',x:2330,y:1250,c:'rgba(255,255,255,.65)',s:25}],
    landmarks:[
      {type:'indiagate',name:'India Gate',x:1480,y:940},
      {type:'redfort',name:'Red Fort',x:1720,y:430},
      {type:'lotus',name:'Lotus Temple',x:1780,y:1420},
      {type:'qutub',name:'Qutub Minar',x:920,y:1520},
      {type:'humayun',name:'Humayun’s Tomb',x:1780,y:1020},
      {type:'rashtrapati',name:'Rashtrapati Bhavan',x:1020,y:920}],
    spawn:{x:1300,y:1050}},
  seoul:{name:'SEOUL',emoji:'🏯',desc:'N Seoul Tower, Gyeongbokgung, Lotte World Tower & the Han River.',stat:'🇰🇷 SOUTH KOREA',accent:'#5e35b1',tag:'Palaces, neon towers and a very wide river!',
    spots:['N Seoul Tower','Gyeongbokgung Palace','Lotte World Tower','63 Building','Dongdaemun DDP','Bukhansan'],skip:.22,
    sky:0x93b8e8,fog:0xdfe4ee,sun:0xfff0d8,ground:'#95a3ad',block:'#b8c0c4',road:'#454a5e',water:'#2b7fbf',park:'#4f9e57',
    palette:['#ffd6a5','#a8dadc','#ffc6ff','#caffbf','#f6bd60','#bdb2ff','#ffadad','#9bf6ff','#e9c46a','#f4a7b9'],
    land:[
      [[0,0],[2600,0],[2600,1750],[0,1750]]],
    parks:[
      [[1080,620],[1520,600],[1540,920],[1100,940]],
      [[420,940],[820,920],[840,1140],[440,1160]],
      [[1980,1420],[2380,1400],[2400,1680],[2000,1700]],
      [[620,120],[1080,100],[1100,380],[640,400]],
      [[1850,620],[2200,600],[2220,880],[1870,900]]],
    waterLines:[
      {pts:[[0,1080],[500,1020],[1000,1080],[1500,1140],[2000,1080],[2600,1140]],w:148}],
    grids:[
      {cx:1300,cy:520,w:1900,h:900,ang:0.03,sp:90},
      {cx:1500,cy:1400,w:1700,h:650,ang:-0.02,sp:90},
      {cx:550,cy:1350,w:950,h:650,ang:0.08,sp:96},
      {cx:2250,cy:450,w:700,h:850,ang:-0.05,sp:96}],
    roads:[
      {pts:[[100,980],[900,940],[1700,1000],[2500,1020]],w:30,name:'GANG BYEON'},
      {pts:[[100,1220],[900,1240],[1700,1280],[2500,1260]],w:30,name:'OLYMPIC-DAERO'},
      {pts:[[1050,1420],[1600,1400],[2150,1380]],w:32,name:'TEHERAN-RO'},
      {pts:[[1280,200],[1280,620],[1300,1000]],w:30,name:'SEJONG-DAERO'},
      {pts:[[1650,560],[1900,850],[2150,1250]],w:26}],
    rails:[
      {pts:[[800,650],[1300,600],[1800,650],[1900,1050],[1500,1400],[900,1350],[750,950]],color:'#43a047',loop:true},
      {pts:[[500,500],[1100,550],[1700,520],[2300,480]],color:'#1e88e5'},
      {pts:[[1100,1450],[1600,1420],[2150,1400]],color:'#e53935'}],
    ferryLines:[[[500,1060],[1200,1100],[1900,1100]]],
    bridges:[
      {a:[620,950],b:[640,1210]},{a:[1100,990],b:[1120,1250]},
      {a:[1550,1040],b:[1570,1300]},{a:[2000,1000],b:[2020,1260]},
      {a:[2350,1030],b:[2370,1290]}],
    zones:[
      {x:1550,y:1400,r:330,tall:1},{x:1300,y:600,r:300,tall:.86},
      {x:640,y:1040,r:220,tall:.8},{x:2150,y:1300,r:260,tall:.78},
      {x:650,y:650,r:260,tall:.62},{x:2050,y:450,r:240,tall:.55}],
    labels:[
      {t:'HAN RIVER',x:1300,y:1105,c:'#eaf6ff',s:32},
      {t:'GANGNAM',x:1550,y:1330,c:'rgba(255,255,255,.7)',s:29},
      {t:'JONGNO',x:1280,y:520,c:'rgba(255,255,255,.65)',s:26},
      {t:'🌳 NAMSAN',x:1310,y:850,c:'#eaffea',s:25},
      {t:'YEOUIDO',x:640,y:955,c:'#1e5631',s:23},
      {t:'JAMSIL',x:2150,y:1210,c:'rgba(255,255,255,.65)',s:26},
      {t:'MAPO',x:560,y:760,c:'rgba(255,255,255,.6)',s:26}],
    landmarks:[
      {type:'nseoultower',name:'N Seoul Tower',x:1310,y:760},
      {type:'gyeongbok',name:'Gyeongbokgung Palace',x:1260,y:430},
      {type:'lotte',name:'Lotte World Tower',x:2160,y:1320},
      {type:'building63',name:'63 Building',x:640,y:1040},
      {type:'ddp',name:'Dongdaemun DDP',x:1680,y:560},
      {type:'bukhansan',name:'Bukhansan',x:860,y:250}],
    spawn:{x:1000,y:760}},
  beijing:{name:'BEIJING',emoji:'🐉',desc:'Forbidden City, Tiananmen, Temple of Heaven, CCTV & Bird’s Nest.',stat:'🇨🇳 CHINA',accent:'#c62828',tag:'Imperial palaces, ring roads and a tower like trousers!',
    spots:['Forbidden City','Tiananmen','Temple of Heaven','CCTV Headquarters','Bird’s Nest Stadium','Beihai White Pagoda'],skip:.2,
    sky:0x9db8dc,fog:0xe8ddc8,sun:0xfff0d0,ground:'#a3a08e',block:'#c0bba6',road:'#4a4a52',water:'#3f8fbf',park:'#57a05e',
    palette:['#e8dcc0','#d9c7a7','#c08552','#e3d5b8','#b5654d','#f2e5c8','#a8b8c8','#e6ccb2','#cbb59a','#d8a878'],
    land:[
      [[0,0],[2600,0],[2600,1750],[0,1750]]],
    parks:[
      [[1380,1080],[1780,1060],[1800,1460],[1400,1480]],
      [[1150,80],[1750,60],[1770,330],[1170,350]],
      [[1950,950],[2350,930],[2370,1250],[1970,1270]],
      [[920,520],[1120,500],[1140,760],[940,780]],
      [[180,180],[620,160],[640,480],[200,500]],
      [[1120,620],[1480,600],[1500,900],[1140,920]]],
    waterLines:[
      {pts:[[980,520],[1080,600],[1040,720]],w:64},
      {pts:[[350,300],[500,380],[430,500]],w:84}],
    grids:[
      {cx:1300,cy:850,w:1500,h:1350,ang:0.01,sp:92},
      {cx:2100,cy:800,w:950,h:1250,ang:-0.03,sp:94},
      {cx:600,cy:900,w:1050,h:1300,ang:0.05,sp:96},
      {cx:1300,cy:1550,w:1900,h:420,ang:0,sp:98}],
    roads:[
      {pts:[[150,980],[900,980],[1300,980],[2000,980],[2500,980]],w:38,name:'CHANG’AN AVE'},
      {pts:[[1300,150],[1300,600],[1300,980],[1300,1500]],w:30,name:'CENTRAL AXIS'},
      {pts:[[850,480],[1750,480],[1750,1280],[850,1280],[850,480]],w:30,name:'2ND RING ROAD'},
      {pts:[[550,300],[2050,300],[2050,1450],[550,1450],[550,300]],w:28,name:'3RD RING ROAD'},
      {pts:[[1300,980],[1750,1400],[2150,1650]],w:26}],
    rails:[
      {pts:[[850,480],[1750,480],[1750,1280],[850,1280]],color:'#1e88e5',loop:true},
      {pts:[[400,980],[1300,980],[2200,980]],color:'#e53935'},
      {pts:[[1300,250],[1300,980],[1300,1600]],color:'#43a047'}],
    ferryLines:[[[430,380],[500,460]]],
    bridges:[],
    zones:[
      {x:2080,y:850,r:320,tall:1},{x:620,y:850,r:280,tall:.86},
      {x:650,y:420,r:280,tall:.8},{x:1950,y:420,r:260,tall:.66},
      {x:1300,y:1450,r:300,tall:.5},{x:1450,y:300,r:260,tall:.45}],
    labels:[
      {t:'FORBIDDEN CITY',x:1300,y:720,c:'#1e5631',s:24},
      {t:'TIANANMEN SQUARE',x:1300,y:1060,c:'rgba(255,255,255,.75)',s:24},
      {t:'CBD · GUOMAO',x:2080,y:740,c:'rgba(255,255,255,.7)',s:26},
      {t:'ZHONGGUANCUN',x:650,y:340,c:'rgba(255,255,255,.65)',s:25},
      {t:'🌳 OLYMPIC PARK',x:1460,y:200,c:'#1e5631',s:25},
      {t:'🌳 TEMPLE OF HEAVEN PARK',x:1590,y:1400,c:'#1e5631',s:23},
      {t:'SUMMER PALACE',x:410,y:560,c:'rgba(255,255,255,.65)',s:24},
      {t:'FINANCIAL STREET',x:620,y:760,c:'rgba(255,255,255,.6)',s:23}],
    landmarks:[
      {type:'forbidden',name:'Forbidden City',x:1300,y:760},
      {type:'tiananmen',name:'Tiananmen',x:1300,y:950},
      {type:'templeheaven',name:'Temple of Heaven',x:1590,y:1270},
      {type:'cctv',name:'CCTV Headquarters',x:2080,y:860},
      {type:'birdsnest',name:'Bird’s Nest Stadium',x:1460,y:300},
      {type:'beihai',name:'Beihai White Pagoda',x:1030,y:640}],
    spawn:{x:1600,y:1050}},
  moscow:{name:'MOSCOW',emoji:'🪆',desc:'Kremlin, St Basil’s onion domes, Ostankino Tower & Moskva River.',stat:'🇷🇺 RUSSIA',accent:'#d32f2f',tag:'Rainbow onion domes, red walls and a needle tower!',
    spots:['The Kremlin','St Basil’s Cathedral','Ostankino Tower','Moscow-City','Bolshoi Theatre','Christ the Saviour Cathedral'],skip:.22,
    sky:0xa9c2e0,fog:0xe2e6ee,sun:0xfff3da,ground:'#9aa39b',block:'#bcc0b2',road:'#454a5e',water:'#3a7fb8',park:'#4f9e57',
    palette:['#f2d5a0','#e8b4b8','#f3e5c3','#a8dadc','#e6ccb2','#ffc8dd','#d9c7a7','#b8d0b8','#f6bd60','#e3d5b8'],
    land:[
      [[0,0],[2600,0],[2600,1750],[0,1750]]],
    parks:[
      [[1250,1120],[1750,1100],[1770,1420],[1270,1440]],
      [[1850,520],[2280,500],[2300,850],[1870,870]],
      [[520,1120],[920,1100],[940,1420],[540,1440]],
      [[1550,850],[1820,840],[1830,1030],[1560,1040]],
      [[150,250],[560,230],[580,520],[170,540]]],
    waterLines:[
      {pts:[[0,760],[420,700],[760,780],[980,950],[1250,1010],[1600,950],[1900,1020],[2250,980],[2600,1060]],w:104}],
    grids:[
      {cx:1300,cy:650,w:1650,h:1050,ang:0.06,sp:94},
      {cx:1400,cy:1350,w:1800,h:700,ang:-0.04,sp:96},
      {cx:550,cy:600,w:950,h:950,ang:0.1,sp:96},
      {cx:2150,cy:450,w:850,h:800,ang:-0.06,sp:98}],
    roads:[
      {pts:[[850,420],[1750,420],[1850,850],[1600,1250],[900,1250],[720,850],[850,420]],w:30,name:'GARDEN RING'},
      {pts:[[1350,600],[1150,350],[950,120]],w:30,name:'TVERSKAYA'},
      {pts:[[1100,1050],[850,1350],[600,1650]],w:28,name:'LENINSKY PROSPEKT'},
      {pts:[[550,650],[950,800],[1250,880]],w:28,name:'KUTUZOVSKY'},
      {pts:[[1500,700],[1900,600],[2350,550]],w:26}],
    rails:[
      {pts:[[850,420],[1750,420],[1850,850],[1600,1250],[900,1250],[720,850]],color:'#8d5a2b',loop:true},
      {pts:[[1350,200],[1330,650],[1400,1150],[1450,1600]],color:'#e53935'},
      {pts:[[500,900],[1100,850],[1750,900],[2350,850]],color:'#1e88e5'}],
    ferryLines:[[[700,800],[1200,990],[1800,990]]],
    bridges:[
      {a:[980,900],b:[1040,1120]},{a:[1400,940],b:[1440,1140]},
      {a:[1850,960],b:[1890,1160]},{a:[560,680],b:[620,880]}],
    zones:[
      {x:550,y:650,r:300,tall:1},{x:1300,y:700,r:320,tall:.46},
      {x:900,y:850,r:260,tall:.52},{x:1750,y:1150,r:260,tall:.55},
      {x:2050,y:450,r:260,tall:.5},{x:1250,y:1450,r:280,tall:.48}],
    labels:[
      {t:'MOSKVA RIVER',x:1650,y:985,c:'#eaf6ff',s:27},
      {t:'RED SQUARE',x:1480,y:730,c:'rgba(255,255,255,.75)',s:25},
      {t:'🌳 GORKY PARK',x:1500,y:1270,c:'#1e5631',s:25},
      {t:'MOSCOW-CITY',x:550,y:540,c:'rgba(255,255,255,.7)',s:26},
      {t:'ARBAT',x:920,y:760,c:'rgba(255,255,255,.6)',s:25},
      {t:'SOKOLNIKI',x:2070,y:690,c:'rgba(255,255,255,.6)',s:25},
      {t:'SPARROW HILLS',x:730,y:1270,c:'#1e5631',s:24}],
    landmarks:[
      {type:'kremlin',name:'The Kremlin',x:1240,y:800},
      {type:'stbasil',name:'St Basil’s Cathedral',x:1500,y:830},
      {type:'ostankino',name:'Ostankino Tower',x:1880,y:300},
      {type:'moscowcity',name:'Moscow-City Towers',x:550,y:660},
      {type:'bolshoi',name:'Bolshoi Theatre',x:1360,y:610},
      {type:'christsaviour',name:'Christ the Saviour Cathedral',x:1040,y:1080}],
    spawn:{x:1150,y:1350}},
  rome:{name:'ROME',emoji:'🏛️',desc:'Colosseum, St Peter’s Basilica, Pantheon, Forum & the Tiber.',stat:'🇮🇹 ITALY',accent:'#c96f2e',tag:'Two thousand years of history. Stomp it gently. Or not!',
    spots:['Colosseum','St Peter’s Basilica','Pantheon','Roman Forum','Castel Sant’Angelo','Vittoriano'],skip:.26,
    sky:0x9cc8ec,fog:0xf6e3c8,sun:0xfff0d0,ground:'#a89a7e',block:'#c9b995',road:'#55506b',water:'#3f8fbf',park:'#5da864',
    palette:['#f3e0b8','#eec27f','#e8a87c','#f6d8a8','#d9a066','#f2d5a0','#e6b88a','#c98a5a','#f0dcb0','#e3c88f'],
    land:[
      [[0,0],[2600,0],[2600,1750],[0,1750]]],
    parks:[
      [[1500,220],[1980,200],[2000,520],[1520,540]],
      [[180,900],[560,880],[580,1220],[200,1240]],
      [[1550,1180],[1950,1160],[1970,1400],[1570,1420]],
      [[1950,1250],[2400,1230],[2420,1580],[1970,1600]],
      [[1050,1350],[1400,1330],[1420,1580],[1070,1600]]],
    waterLines:[
      {pts:[[760,0],[820,350],[760,650],[880,900],[820,1200],[920,1500],[880,1750]],w:96}],
    grids:[
      {cx:1450,cy:800,w:1500,h:1250,ang:0.08,sp:94},
      {cx:550,cy:700,w:950,h:1250,ang:-0.05,sp:96},
      {cx:2100,cy:650,w:950,h:1100,ang:0.12,sp:96},
      {cx:1300,cy:1480,w:1700,h:520,ang:-0.03,sp:98}],
    roads:[
      {pts:[[1250,350],[1280,700],[1300,1050]],w:30,name:'VIA DEL CORSO'},
      {pts:[[1700,1100],[2050,1350],[2400,1600]],w:30,name:'VIA APPIA'},
      {pts:[[900,250],[880,700],[960,1150],[1000,1600]],w:26,name:'LUNGOTEVERE'},
      {pts:[[1300,600],[1650,450],[2000,400]],w:26,name:'VIA VENETO'},
      {pts:[[400,1450],[1100,1500],[1900,1480],[2500,1520]],w:28,name:'GRA RING ROAD'}],
    rails:[
      {pts:[[600,700],[1100,750],[1600,800],[2100,850]],color:'#e53935'},
      {pts:[[1400,300],[1450,800],[1500,1300]],color:'#1e88e5'}],
    ferryLines:[[[800,450],[840,900],[860,1350]]],
    bridges:[
      {a:[720,720],b:[940,700]},{a:[760,980],b:[980,960]},
      {a:[740,1250],b:[960,1230]},{a:[780,450],b:[980,430]}],
    zones:[
      {x:1400,y:850,r:340,tall:.34},{x:1120,y:1480,r:280,tall:.66},
      {x:560,y:650,r:280,tall:.44},{x:2050,y:800,r:280,tall:.5},
      {x:1750,y:420,r:240,tall:.4},{x:650,y:1250,r:260,tall:.38}],
    labels:[
      {t:'TIBER',x:835,y:1080,c:'#eaf6ff',rot:-Math.PI/2,s:29},
      {t:'VATICAN CITY',x:560,y:600,c:'rgba(255,255,255,.75)',s:25},
      {t:'HISTORIC CENTRE',x:1400,y:700,c:'rgba(255,255,255,.65)',s:25},
      {t:'🌳 VILLA BORGHESE',x:1740,y:375,c:'#1e5631',s:24},
      {t:'TRASTEVERE',x:560,y:1080,c:'rgba(255,255,255,.6)',s:25},
      {t:'EUR',x:1120,y:1410,c:'rgba(255,255,255,.65)',s:27},
      {t:'TERMINI',x:2050,y:720,c:'rgba(255,255,255,.6)',s:25}],
    landmarks:[
      {type:'colosseum',name:'Colosseum',x:1880,y:1060},
      {type:'stpeters',name:'St Peter’s Basilica',x:600,y:720},
      {type:'pantheonrome',name:'Pantheon',x:1280,y:830},
      {type:'forum',name:'Roman Forum',x:1630,y:990},
      {type:'castel',name:'Castel Sant’Angelo',x:930,y:740},
      {type:'vittoriano',name:'Vittoriano',x:1470,y:910}],
    spawn:{x:1400,y:1150}}
};
const MODES={
  city:{name:'CITY DESTRUCTION',emoji:'🏙️',desc:'Smash 80% of the city to win! Army & air-force waves try to stop you.',stat:'🏙️ SOLO SMASH · 80% TO WIN'},
  vs:{name:'1-vs-1',emoji:'⚔️',desc:'CPU rival at the opposite corner. Army attacks both; ⭐ relics heal/boost. KO wins!',stat:'⚔️ KO TO WIN · RELICS + POWER-UPS'},
  royale:{name:'BATTLE ROYALE',emoji:'👑',desc:'All 4 kaiju, one per corner! 3:00 — smash, grab relics, top score wins!',stat:'👑 4 KAIJU · ⏱ 3:00 · TOP SCORE WINS'},
  mp:{name:'MULTIPLAYER',emoji:'🌐',desc:'Battle friends online! Host shares a room code. Up to 4 players, CPU fills slots.',stat:'🌐 2-4 PLAYERS ONLINE · ROOM CODE'}
};
/* Corner entry anchors per city: [NW, SE, NE, SW]. Targets sit in
   each map's corner districts on land; pickCityEntrySpawn() in
   app.js shuffles the corners and nudges the chosen anchor to the
   nearest safe spot (inset, on land, clear of buildings/landmarks
   and of kaiju already there) whenever a player or CPU roamer
   enters the city. */
const BATTLE_SPAWNS={
  nyc:[{x:300,y:300},{x:2280,y:1420},{x:2300,y:320},{x:300,y:1330}],
  tokyo:[{x:320,y:320},{x:2150,y:1360},{x:2220,y:320},{x:320,y:1360}],
  hk:[{x:320,y:320},{x:2150,y:1160},{x:2300,y:320},{x:300,y:1320}],
  paris:[{x:300,y:300},{x:2300,y:1470},{x:2300,y:300},{x:300,y:1500}],
  london:[{x:300,y:260},{x:2320,y:1500},{x:2320,y:300},{x:320,y:1520}],
  sf:[{x:320,y:180},{x:2470,y:1480},{x:2480,y:260},{x:320,y:1480}],
  sydney:[{x:320,y:300},{x:2220,y:1480},{x:2220,y:300},{x:320,y:1450}],
  honolulu:[{x:320,y:320},{x:2150,y:850},{x:2300,y:320},{x:320,y:1000}],
  dubai:[{x:520,y:520},{x:2300,y:1450},{x:2300,y:450},{x:320,y:1450}],
  buenosaires:[{x:320,y:300},{x:1750,y:300},{x:1500,y:1550},{x:320,y:1450}],
  capetown:[{x:410,y:332},{x:2300,y:1450},{x:2300,y:350},{x:620,y:1500}],
  mexicocity:[{x:320,y:300},{x:2300,y:350},{x:2100,y:1500},{x:320,y:1450}],
  singapore:[{x:420,y:560},{x:2250,y:950},{x:2250,y:560},{x:420,y:1000}],
  cairo:[{x:320,y:300},{x:2300,y:1450},{x:2300,y:300},{x:1400,y:1500}],
  rio:[{x:320,y:300},{x:2380,y:900},{x:1500,y:300},{x:320,y:1300}],
  delhi:[{x:320,y:300},{x:2300,y:1450},{x:2300,y:300},{x:320,y:1450}],
  seoul:[{x:320,y:300},{x:2300,y:1450},{x:2300,y:300},{x:320,y:1450}],
  beijing:[{x:320,y:300},{x:2300,y:1450},{x:2300,y:300},{x:320,y:1450}],
  moscow:[{x:320,y:300},{x:2300,y:1450},{x:2300,y:300},{x:320,y:1450}],
  rome:[{x:320,y:300},{x:2300,y:1450},{x:2300,y:300},{x:320,y:1450}]
};
/* Scale the authored 2600x1750 layouts to the 2x city map. Only
   POSITIONS and extents scale: road/river widths, label sizes, grid
   spacing (building pitch) and landmark sizes stay as authored, so
   buildings and landmarks keep their size and more of them fill
   the 4x area. Runs once at load; every player scales identically. */
function scaleCityData(){
  const S=CITY_SCALE,pt=q=>[q[0]*S,q[1]*S],line=pts=>pts.map(pt);
  for(const key of Object.keys(CITIES)){
    const c=CITIES[key];
    c.land=c.land.map(line);
    c.parks=c.parks.map(line);
    if(c.deserts)c.deserts=c.deserts.map(line);
    for(const r of c.waterLines)r.pts=line(r.pts);
    for(const g of c.grids){g.cx*=S;g.cy*=S;g.w*=S;g.h*=S;} /* sp = building pitch, unchanged */
    for(const r of c.roads)r.pts=line(r.pts);
    for(const r of c.rails)r.pts=line(r.pts);
    c.ferryLines=c.ferryLines.map(line);
    for(const b of c.bridges){b.a=pt(b.a);b.b=pt(b.b);}
    for(const z of c.zones){z.x*=S;z.y*=S;z.r*=S;}
    for(const L of c.labels||[]){L.x*=S;L.y*=S;}
    for(const lm of c.landmarks){lm.x*=S;lm.y*=S;}
    c.spawn={x:c.spawn.x*S,y:c.spawn.y*S};
  }
  for(const key of Object.keys(BATTLE_SPAWNS))
    for(const sp of BATTLE_SPAWNS[key]){sp.x*=S;sp.y*=S;}
}
scaleCityData();
const RELICS={
  heal:{name:'HEAL',icon:'💚',color:'#69f0ae'},
  atk:{name:'ATK UP',icon:'⚔️',color:'#ff5252'},
  spd:{name:'SPEED UP',icon:'💨',color:'#40c4ff'},
  def:{name:'DEF UP',icon:'🛡️',color:'#b388ff'}
};
let selKaiju='godzilla',selCity='nyc',selMode='city';
let G=null;

function inRect(x,y,r,pad){pad=pad||0;return x>r.x-pad&&x<r.x+r.w+pad&&y>r.y-pad&&y<r.y+r.h+pad;}
function pointInPoly(x,y,poly){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];
    if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside;
  }
  return inside;
}
function inLand(city,x,y){return city.land.some(poly=>pointInPoly(x,y,poly));}
function distSeg(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1;
  const t=clamp(((px-ax)*dx+(py-ay)*dy)/L2,0,1);
  return Math.hypot(px-(ax+dx*t),py-(ay+dy*t));
}
function distLine(x,y,pts){
  let d=1e9;
  for(let i=0;i<pts.length-1;i++)d=Math.min(d,distSeg(x,y,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1]));
  return d;
}
/* ---- v1.15.10 water: kaiju wading depth + tank ground ----
   Water is everything that is not a land polygon, plus the river
   ribbons (waterLines) cut through the land — exactly how the
   ground texture is painted. A bridge deck or a road causeway
   over water is dry ground for whoever is centred on it.
   shoreDist = how far into the water the point sits (distance
   to the nearest coastline, or to the river bank). Depth grows
   smoothly with shoreDist and NEVER passes 25% of body height:
   ankle-deep at the waterline, ~16% at 110 units out, ~22% at
   250, easing to the 25% cap far offshore. */
const WATER_MAX_DEPTH_FRAC=.25;
function onBridgeOrRoad(city,x,y){
  for(const br of city.bridges||[])
    if(distSeg(x,y,br.a[0],br.a[1],br.b[0],br.b[1])<26)return true;
  for(const r of city.roads||[])
    if(distLine(x,y,r.pts)<(r.w||28)/2+4)return true;
  return false;
}
function waterInfoAt(city,x,y){
  if(!city)return{inWater:false,shoreDist:0,depthFrac:0};
  let shoreDist=0;
  if(!inLand(city,x,y)){
    let d=1e9;
    for(const poly of city.land)
      for(let i=0,j=poly.length-1;i<poly.length;j=i++)
        d=Math.min(d,distSeg(x,y,poly[j][0],poly[j][1],poly[i][0],poly[i][1]));
    shoreDist=d===1e9?600:d;
  }
  for(const r of city.waterLines||[]){
    const bank=(r.w||60)/2-distLine(x,y,r.pts);
    if(bank>shoreDist)shoreDist=bank;
  }
  if(shoreDist<=0||onBridgeOrRoad(city,x,y))
    return{inWater:false,shoreDist:0,depthFrac:0};
  return{inWater:true,shoreDist,
    depthFrac:WATER_MAX_DEPTH_FRAC*(1-Math.exp(-shoreDist/110))};
}
const inWaterAt=(city,x,y)=>waterInfoAt(city,x,y).inWater;
/* dry land for spawning: on a land polygon and not in a river
   (a bridge/causeway over water does not count as a spawn) */
function dryLandAt(city,x,y){
  if(!inLand(city,x,y))return false;
  for(const r of city.waterLines||[])
    if(distLine(x,y,r.pts)<(r.w||60)/2+10)return false;
  return true;
}
/* ground a tank may drive on: land (with a small shore margin so
   its tracks stay out of the water), never a river, but bridge
   decks and road causeways over water are fair game */
function tankGroundAt(city,x,y){
  if(x<50||y<50||x>WORLD.w-50||y>WORLD.h-50)return false;
  if(onBridgeOrRoad(city,x,y))return true;
  if(!dryLandAt(city,x,y))return false;
  const margin=18;
  return dryLandAt(city,x-margin,y)&&dryLandAt(city,x+margin,y)&&
    dryLandAt(city,x,y-margin)&&dryLandAt(city,x,y+margin);
}
/* true when a building/tree should NOT sit here: water, park, river or main road */
function blockedSpot(city,x,y,pad){
  pad=pad||0;
  if(!inLand(city,x,y))return true;
  if(pad>0&&(!inLand(city,x-34,y)||!inLand(city,x+34,y)||!inLand(city,x,y-34)||!inLand(city,x,y+34)))return true;
  for(const poly of city.parks)if(pointInPoly(x,y,poly))return true;
  for(const poly of city.deserts||[])if(pointInPoly(x,y,poly))return true;
  for(const r of city.waterLines)if(distLine(x,y,r.pts)<r.w/2+16+pad*.4)return true;
  for(const r of city.roads)if(distLine(x,y,r.pts)<r.w/2+22+pad*.35)return true;
  return false;
}
function buildWorldData(cityKey){
  const city=cityDef(cityKey),buildings=[];
  const bcfg=(typeof WORLD_CONFIG!=='undefined'&&WORLD_CONFIG.combat.building)||{};
  const awards=(typeof WORLD_CONFIG!=='undefined'&&
    WORLD_CONFIG.progression.dpAwards)||{};
  const density=city.buildingDensity==null?1:city.buildingDensity;
  const baseSkip=city.skip==null?(bcfg.densitySkip==null?.05:bcfg.densitySkip):city.skip;
  const skip=clamp(1-(1-baseSkip)*density,0,.98);
  const twinChance=clamp((bcfg.twinChance==null?.4:bcfg.twinChance)*density,0,.95);
  for(let gx=165;gx<WORLD.w-80;gx+=128){
    for(let gy=140;gy<WORLD.h-80;gy+=128){
      if(srand()<skip)continue;
      const n=srand()<twinChance?2:1;
      for(let i=0;i<n;i++){
        const x=gx+(n===2?(i?40:-40):rnd(-18,18)),y=gy+(n===2?rnd(-32,32):rnd(-18,18));
        if(blockedSpot(city,x,y,18))continue;
        if(city.landmarks.some(lm=>dist2(x,y,lm.x,lm.y)<140*140))continue;
        if(dist2(x,y,city.spawn.x,city.spawn.y)<115*115)continue;
        /* skyline clusters where the real downtowns are */
        let zf=0;
        for(const z of city.zones){
          const d=Math.hypot(x-z.x,y-z.y);
          if(d<z.r)zf=Math.max(zf,z.tall*(1-d/z.r));
        }
        const rawH=Math.min(bcfg.rawHeightCap||265,rnd(56,112)+zf*rnd(75,155));
        /* Config height cap (default 248) keeps landmark skyscrapers
           towering over normal towers. HP still uses rawH. */
        const hgt=Math.min(city.heightCap||bcfg.heightCap||248,rawH);
        const hp=Math.round((bcfg.hpBase==null?126:bcfg.hpBase)+
          rawH*(bcfg.hpPerHeight==null?1.82:bcfg.hpPerHeight));
        const dpAward=Math.round(clamp((awards.buildingBase==null?8:awards.buildingBase)+
          hgt/(awards.buildingPerHeightDivisor||10),
          awards.buildingMin==null?8:awards.buildingMin,
          awards.buildingMax==null?34:awards.buildingMax));
        buildings.push({x,y,w:rnd(64,92),d:rnd(52,72),h:hgt,hp,maxhp:hp,dpAward,
          color:city.palette[irnd(0,city.palette.length-1)],type:'block',
          seed:srand()*100,alive:true,fire:0,tilt:0,crushCd:0,deadT:0,shakeT:0,burnT:0});
      }
    }
  }
  const LM_COLOR={liberty:'#7fc8a9',empire:'#d7ccc8',chrysler:'#b0bec5',wtc:'#7fb6e8',bridge:'#90a4ae',
    times:'#ff4081',tower:'#e53935',skytree:'#b0bec5',torii:'#d84315',fuji:'#8fa3d9',shibuya:'#ff5252',
    castle:'#eceff1',ifc:'#b0bec5',boc:'#eceff1',icc:'#7fb6e8',peak:'#4e9a6b',ferry:'#2e7d32',buddha:'#93a892',
    eiffel:'#8a6d4f',arc:'#e8dcc0',notredame:'#e6d7b8',louvre:'#e8dcc0',sacre:'#f5f0e6',pantheon:'#e2d4b8',
    bigben:'#d9c49a',towerbridge:'#7fb6d9',londoneye:'#eceff1',stpauls:'#e8e0cc',buckingham:'#e6dcc4',
    shard:'#7fb6e8',towerlondon:'#d8cfb8',goldengate:'#e64a19',transamerica:'#ece5d8',coit:'#e8e0cc',
    painted:'#f4a7b9',lombard:'#e57373',ferrybldg:'#e8dcc0',salesforce:'#8fb8d8',alcatraz:'#a89a86',
    operahouse:'#f5f0e6',harbourbridge:'#90a4ae',sydneytower:'#f6c453',crownbarangaroo:'#7fb6e8',lunapark:'#ff8fab',bondipavilion:'#e3c88f',
    diamondhead:'#8fae7a',alohatower:'#f5f0e6',iolani:'#e8c8a8',arizona:'#eceff1',dukestatue:'#8d6e63',hanauma:'#4f9e57',
    burjkhalifa:'#a8c8e8',burjalarab:'#f5f0e6',atlantispalm:'#f4a7b9',dubaiframe:'#f6c453',cayantower:'#7fb6e8',museumfuture:'#eceff1',
    obelisco:'#f5f0e6',casarosada:'#f4a7b9',caminito:'#f6bd60',puentedelamujer:'#eceff1',floralis:'#cfd8dc',kavanagh:'#e8dcc0',
    tablemountain:'#8fae7a',lionshead:'#7fae7a',waterfrontwheel:'#eceff1',capestadium:'#eceff1',robbenisland:'#8fae7a',castlegoodhope:'#f6c453',
    angelindependencia:'#f6c453',zocalo:'#d8c8a4',bellasartes:'#f5f0e6',chapultepeccastle:'#e8dcc0',torrelatino:'#90a4ae',xochimilco:'#ff8fab',
    marinabaysands:'#a8c8e8',supertrees:'#7e57c2',merlion:'#eceff1',singaporeflyer:'#eceff1',jewelchangi:'#a8dadc',esplanade:'#b0bec5',
    pyramids:'#e3c88f',sphinx:'#d9b878',cairotower:'#c9a86a',citadel:'#d8c8a4',azhar:'#e8dcc0',cairomuseum:'#e6b88a',
    christ:'#eceff1',sugarloaf:'#7fae7a',maracana:'#eceff1',copa:'#f2d492',riocathedral:'#b8c4c9',niteroi:'#e64a19',
    indiagate:'#e3c88f',redfort:'#b5654d',lotus:'#f5f0e6',qutub:'#c08552',humayun:'#e8dcc0',rashtrapati:'#e3c88f',
    nseoultower:'#b0bec5',gyeongbok:'#3f7a5e',lotte:'#a8c8e8',building63:'#f2c14e',ddp:'#cfd8dc',bukhansan:'#7fae8a',
    forbidden:'#c62828',tiananmen:'#c62828',templeheaven:'#2e5aa8',cctv:'#90a4ae',birdsnest:'#b0bec5',beihai:'#f5f0e6',
    kremlin:'#c62828',stbasil:'#ef5350',ostankino:'#b0bec5',moscowcity:'#7fb6e8',bolshoi:'#e8dcc0',christsaviour:'#f5f0e6',
    colosseum:'#e3c88f',stpeters:'#e8dcc0',pantheonrome:'#d8c8a4',forum:'#d8cfb8',castel:'#c9a86a',vittoriano:'#f5f0e6'};
  /* v1.1.1 landmark prominence: LM_H is each landmark's visual top.
     Every skyscraper landmark (empire/chrysler/wtc/tower/skytree/
     ifc/boc/icc/eiffel/bigben/shard/transamerica/salesforce) is
     325-375 tall — clearly above the 248 normal-tower cap. Other
     landmarks get a modest scale-up so they read as special targets.
     Collision footprint (w/d), HP and DP are unchanged. */
  const LM_H={liberty:230,empire:358,chrysler:339,wtc:369,bridge:196,times:160,
    tower:326,skytree:369,torii:168,fuji:230,shibuya:160,castle:214,
    ifc:315,boc:325,icc:335,peak:254,ferry:160,buddha:240,
    eiffel:378,arc:216,notredame:190,louvre:170,sacre:308,pantheon:283,
    bigben:345,towerbridge:262,londoneye:297,stpauls:311,buckingham:196,
    shard:356,towerlondon:230,goldengate:242,transamerica:356,coit:252,
    painted:167,lombard:157,ferrybldg:278,salesforce:350,alcatraz:193,
    operahouse:205,harbourbridge:225,sydneytower:372,crownbarangaroo:348,lunapark:195,bondipavilion:165,
    diamondhead:285,alohatower:205,iolani:185,arizona:150,dukestatue:165,hanauma:190,
    burjkhalifa:432,burjalarab:322,atlantispalm:245,dubaiframe:285,cayantower:345,museumfuture:215,
    obelisco:322,casarosada:185,caminito:165,puentedelamujer:225,floralis:205,kavanagh:338,
    tablemountain:302,lionshead:262,waterfrontwheel:245,capestadium:205,robbenisland:165,castlegoodhope:185,
    angelindependencia:285,zocalo:215,bellasartes:225,chapultepeccastle:245,torrelatino:348,xochimilco:165,
    marinabaysands:352,supertrees:245,merlion:185,singaporeflyer:305,jewelchangi:225,esplanade:195,
    pyramids:240,sphinx:175,cairotower:342,citadel:235,azhar:230,cairomuseum:185,
    christ:305,sugarloaf:285,maracana:200,copa:165,riocathedral:245,niteroi:190,
    indiagate:235,redfort:210,lotus:205,qutub:322,humayun:225,rashtrapati:240,
    nseoultower:345,gyeongbok:195,lotte:375,building63:332,ddp:185,bukhansan:265,
    forbidden:205,tiananmen:195,templeheaven:235,cctv:348,birdsnest:215,beihai:240,
    kremlin:245,stbasil:255,ostankino:378,moscowcity:362,bolshoi:205,christsaviour:275,
    colosseum:225,stpeters:315,pantheonrome:225,forum:180,castel:240,vittoriano:230};
  const LM_SCALE={liberty:1.15,bridge:1.12,times:1.15,torii:1.2,fuji:1.15,
    shibuya:1.15,castle:1.15,peak:1.15,ferry:1.15,buddha:1.15,eiffel:1.18,
    arc:1.18,sacre:1.12,pantheon:1.12,bigben:1.12,towerbridge:1.12,
    londoneye:1.1,stpauls:1.12,buckingham:1.12,shard:1.12,towerlondon:1.12,
    goldengate:1.1,transamerica:1.12,coit:1.15,painted:1.12,lombard:1.12,
    ferrybldg:1.12,salesforce:1.12,alcatraz:1.15,
    operahouse:1.18,harbourbridge:1.12,lunapark:1.15,bondipavilion:1.15,
    diamondhead:1.2,alohatower:1.12,iolani:1.15,arizona:1.15,dukestatue:1.15,hanauma:1.2,
    burjalarab:1.12,atlantispalm:1.15,museumfuture:1.15,caminito:1.18,floralis:1.15,
    tablemountain:1.2,lionshead:1.18,capestadium:1.18,robbenisland:1.15,
    angelindependencia:1.12,bellasartes:1.15,chapultepeccastle:1.15,xochimilco:1.15,
    supertrees:1.15,merlion:1.18,jewelchangi:1.15,esplanade:1.15,pyramids:1.25,sphinx:1.2,
    citadel:1.15,azhar:1.12,christ:1.15,sugarloaf:1.2,maracana:1.18,copa:1.15,
    indiagate:1.15,redfort:1.18,lotus:1.15,humayun:1.15,gyeongbok:1.18,ddp:1.15,
    bukhansan:1.2,forbidden:1.2,templeheaven:1.12,birdsnest:1.18,beihai:1.12,
    kremlin:1.18,stbasil:1.12,bolshoi:1.12,colosseum:1.2,forum:1.15,castel:1.12};
  for(const lm of city.landmarks){
    const isNature=['fuji','peak','buddha','torii','bridge','ferry','goldengate','towerbridge',
      'lombard','painted','alcatraz','londoneye','pyramids','sphinx','christ','sugarloaf',
      'shrine','forum','bukhansan','beihai','copa'].includes(lm.type);
    buildings.push({x:lm.x,y:lm.y,w:112,d:86,rot:lm.rot||0,
      scale:(lm.scale||1)*(LM_SCALE[lm.type]||1),
      h:LM_H[lm.type]||215,
      hp:isNature?(bcfg.natureLandmarkHp||2100):(city.landmarkHp||bcfg.landmarkHp||3100),
      maxhp:isNature?(bcfg.natureLandmarkHp||2100):(city.landmarkHp||bcfg.landmarkHp||3100),
      baseMaxhp:isNature?(bcfg.natureLandmarkHp||2100):(city.landmarkHp||bcfg.landmarkHp||3100),
      dpAward:city.landmarkDp==null?(awards.landmark==null?300:awards.landmark):city.landmarkDp,
      color:LM_COLOR[lm.type]||city.accent||'#f1fa8c',type:lm.type,name:lm.name,
      seed:srand()*100,alive:true,fire:0,tilt:0,crushCd:0,landmark:true,deadT:0,shakeT:0,burnT:0});
  }
  const trees=[];
  for(const poly of city.parks){
    const xs=poly.map(q=>q[0]),ys=poly.map(q=>q[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    let placed=0;
    for(let i=0;i<1600&&placed<260;i++){
      const x=rnd(x0+18,x1-18),y=rnd(y0+18,y1-18);
      if(!pointInPoly(x,y,poly))continue;
      if(city.landmarks.some(lm=>dist2(x,y,lm.x,lm.y)<125*125))continue;
      trees.push({x,y,s:rnd(.85,1.45),pink:cityKey==='tokyo'&&srand()<.6});placed++;
    }
  }
  for(let i=0;i<5200&&trees.length<1700;i++){
    const x=rnd(90,WORLD.w-90),y=rnd(80,WORLD.h-80);
    if(blockedSpot(city,x,y,-14))continue;
    if(city.landmarks.some(lm=>dist2(x,y,lm.x,lm.y)<125*125))continue;
    trees.push({x,y,s:rnd(.7,1.15),pink:cityKey==='tokyo'&&srand()<.3});
  }
  return{buildings,trees};
}
