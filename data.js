/* Kaiju World v1.3.0 — data.js: kaiju + city map data */
"use strict";
/* ============ DATA ============ */
const KAIJU={
  godzilla:{name:'GODZILLA',emoji:'🦖',desc:'Dark grey with glowing blue back spikes! HUGE atomic breath + a shockwave ROAR. Slow, super tough.',stat:'HP 13000 · BEAM ★★★★★',
    tag:'Slow, super tough — the biggest beam of all!',trait:'🐢 Slow · 🛡️ Super tanky',
    moves:[['👣','STOMP','Big shockwave stomp that crushes buildings and landmarks. Only tickles kaiju!'],
      ['👊','HIT','Big arm swipe! Huge damage to kaiju, swats jets from the sky. Barely scratches buildings.'],
      ['🔥','ATOMIC BREATH','Tap BEAM: quick blast. HOLD to charge Lv1→Lv3 — FULL = mega beam, uses ALL energy!'],
      ['📣','ROAR','Shockwave roar: stuns the army and knocks rival kaiju flying.'],
      ['⭐','TRAIT','Glowing blue back spikes flare up while charging.']],
    color:'#4dd8ff',hp:1300,speed:185,beamDmg:150,beamColor:'#4dd8ff',beamCore:'#e8fbff',beamScale:1.65,stompR:165,stompDmg:245,scale:1.12,
    specialName:'ROAR',specialIcon:'📣',specialCd:6},
  ghidorah:{name:'GHIDORAH',emoji:'🐲',desc:'Three heads, triple lightning! ANTI-GRAV lifts enemies up and smashes them down!',stat:'HP 9500 · SPEED ★★★★★',
    tag:'Fastest kaiju, but the most fragile. Three heads!',trait:'💨 Fastest · 💔 Fragile',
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
    tag:'Friendly turtle with a huge shell. Slowest walker!',trait:'🐢 Slowest · 🐚 Tanky shell',
    moves:[['👣','STOMP','Shell-bounce hop, belly-first landing, biggest dust ring.'],
      ['👊','HIT','Headbutt lunge! Huge damage to kaiju, swats jets from the sky.'],
      ['🔥','FIREBALL','Tap: quick fireball. HOLD to charge — bigger splash, longer burn. FULL = all energy!'],
      ['🌀','JET SPIN','Tucks into his shell, spins like a saucer, smashing everything ~3s.'],
      ['🐚','SHELL GUARD','Passive: 15% less damage from behind. Turn your shell to danger!']],
    color:'#66bb3a',hp:1200,speed:162,beamDmg:120,beamColor:'#ff7043',beamCore:'#ffe082',beamScale:1.15,stompR:182,stompDmg:259,scale:1.1,
    specialName:'JET SPIN',specialIcon:'🌀',specialCd:11}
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
  melbourne:{name:'MELBOURNE',emoji:'🚋',desc:'Eureka Tower, Flinders Street Station, the MCG & the Yarra River.',stat:'🇦🇺 AUSTRALIA',accent:'#26a69a',tag:'Trams, laneways, footy at the MCG and a golden tower!',
    spots:['Eureka Tower','Flinders Street Station','MCG','Arts Centre Spire','Melbourne Star','Shrine of Remembrance'],skip:.1,
    sky:0x8fc7e8,fog:0xd8e8ee,sun:0xfff0d0,ground:'#93a58f',block:'#b8bfae',road:'#4a4e5e',water:'#2b8a9e',park:'#4f9e57',
    palette:['#f2d5a0','#e8b4b8','#a8dadc','#f6bd60','#bdb2ff','#90e0a8','#ffc8dd','#e9c46a','#84a59d','#f4a261'],
    land:[
      [[0,0],[2600,0],[2600,1750],[1550,1750],[1330,1530],[980,1410],[620,1440],[300,1300],[0,1360]]],
    parks:[
      [[760,180],[1180,150],[1210,470],[790,500]],
      [[1680,620],[2050,600],[2080,940],[1710,960]],
      [[1500,1080],[1980,1050],[2020,1460],[1540,1490]],
      [[620,1240],[980,1220],[1010,1400],[650,1420]],
      [[2050,180],[2420,160],[2450,470],[2080,490]],
      [[180,760],[520,740],[550,1030],[210,1050]]],
    deserts:[
      [[300,1300],[620,1440],[980,1410],[1330,1530],[1400,1620],[900,1560],[420,1460],[220,1380]]],
    waterLines:[
      {pts:[[2600,760],[2200,800],[1850,830],[1500,860],[1180,880],[900,900],[700,980],[560,1180],[520,1400]],w:74}],
    grids:[
      {cx:1300,cy:620,w:900,h:760,ang:0.02,sp:88},
      {cx:1300,cy:1150,w:1100,h:700,ang:-0.05,sp:94},
      {cx:2150,cy:700,w:950,h:1250,ang:0.08,sp:98},
      {cx:500,cy:560,w:950,h:1100,ang:-0.04,sp:100},
      {cx:2050,cy:1420,w:1050,h:620,ang:0.05,sp:100}],
    roads:[
      {pts:[[1350,180],[1350,620],[1360,1080],[1450,1500]],w:30,name:'SWANSTON ST'},
      {pts:[[760,640],[1200,650],[1700,660],[2250,700]],w:30,name:'COLLINS ST'},
      {pts:[[1360,900],[1500,1180],[1620,1520]],w:32,name:'ST KILDA RD'},
      {pts:[[1900,300],[1880,800],[1920,1350]],w:28,name:'PUNT RD'},
      {pts:[[300,1050],[800,980],[1300,930],[2000,900],[2550,880]],w:26},
      {pts:[[850,300],[900,700],[820,1100],[700,1420]],w:28,name:'CITYLINK'}],
    rails:[
      {pts:[[1050,520],[1350,500],[1620,560],[1650,800],[1400,900],[1080,860],[1020,660]],color:'#43a047',loop:true},
      {pts:[[1350,860],[1750,820],[2150,760],[2500,700]],color:'#e53935'},
      {pts:[[1080,860],[700,980],[350,1150]],color:'#1e88e5'}],
    ferryLines:[[[520,1450],[760,1520],[1050,1500]]],
    bridges:[
      {a:[1180,820],b:[1200,960]},{a:[1500,800],b:[1520,940]},
      {a:[1850,770],b:[1870,900]},{a:[820,850],b:[800,980]}],
    zones:[
      {x:1300,y:640,r:330,tall:1},{x:1220,y:1000,r:260,tall:.88},
      {x:880,y:720,r:240,tall:.78},{x:820,y:1330,r:220,tall:.5},
      {x:2050,y:1050,r:260,tall:.45},{x:560,y:420,r:240,tall:.4}],
    labels:[
      {t:'CBD',x:1300,y:560,c:'rgba(255,255,255,.7)',s:32},
      {t:'YARRA RIVER',x:2050,y:845,c:'#eaf6ff',s:27},
      {t:'PORT PHILLIP BAY',x:620,y:1620,c:'#eaf6ff',s:34},
      {t:'🌳 ROYAL PARK',x:985,y:335,c:'#1e5631',s:25},
      {t:'SOUTHBANK',x:1180,y:1085,c:'rgba(255,255,255,.65)',s:25},
      {t:'DOCKLANDS',x:760,y:640,c:'rgba(255,255,255,.6)',s:24},
      {t:'RICHMOND',x:2120,y:1020,c:'rgba(255,255,255,.6)',s:27},
      {t:'ST KILDA',x:820,y:1365,c:'rgba(255,255,255,.7)',s:26},
      {t:'FITZROY',x:1620,y:380,c:'rgba(255,255,255,.6)',s:26}],
    landmarks:[
      {type:'eureka',name:'Eureka Tower',x:1230,y:990},
      {type:'flinders',name:'Flinders Street Station',x:1420,y:800},
      {type:'mcg',name:'MCG',x:1880,y:780},
      {type:'artscentre',name:'Arts Centre Spire',x:1520,y:1010},
      {type:'melbstar',name:'Melbourne Star',x:850,y:700},
      {type:'shrine',name:'Shrine of Remembrance',x:1760,y:1260}],
    spawn:{x:1300,y:1150}},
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
/* Battle-mode corner spawns per city: [player NW, CPU SE (diagonally
   opposite), then NE and SW CPUs so Battle Royale puts one kaiju in
   each of the four corners]. Targets sit in each map's
   corner districts on land; cornerSpawn() nudges to the nearest valid
   spot (on land, clear of buildings/landmarks) at game start. */
const BATTLE_SPAWNS={
  nyc:[{x:300,y:300},{x:2280,y:1420},{x:2300,y:320},{x:300,y:1330}],
  tokyo:[{x:320,y:320},{x:2150,y:1360},{x:2220,y:320},{x:320,y:1360}],
  hk:[{x:320,y:320},{x:2150,y:1160},{x:2300,y:320},{x:300,y:1320}],
  paris:[{x:300,y:300},{x:2300,y:1470},{x:2300,y:300},{x:300,y:1500}],
  london:[{x:300,y:260},{x:2320,y:1500},{x:2320,y:300},{x:320,y:1520}],
  sf:[{x:320,y:180},{x:2470,y:1480},{x:2480,y:260},{x:320,y:1480}],
  melbourne:[{x:320,y:300},{x:2300,y:1450},{x:2300,y:300},{x:320,y:1150}],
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
    eureka:'#f6c453',flinders:'#f2c14e',mcg:'#7fb069',artscentre:'#e8e0cc',melbstar:'#eceff1',shrine:'#d8cfb8',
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
    eureka:362,flinders:190,mcg:205,artscentre:332,melbstar:290,shrine:185,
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
    flinders:1.15,mcg:1.18,melbstar:1.1,shrine:1.15,pyramids:1.25,sphinx:1.2,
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
