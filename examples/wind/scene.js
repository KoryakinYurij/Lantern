// «Ветер на столе» · Lantern 0.2. Scene owns the art; kit supplies drawing and checks.
// C carried forward: original room, fan silhouette, timing, composition and close-up.
const BOAT_SCALE = 1; // The sole editable boat-size control (1.25 means +25% on both axes).

const DURATION = 8;
const MOTOR = Object.freeze({on: 1.05, off: 5.38, rise: 1.25, rpmDegrees: 780, coast: 1.05, rest: -0.35});
const GLIDE = Object.freeze({on: 2.15, off: 6.45, touch: 4.45, supportY: 1094, endCenter: 610});
const CLOSE_UP = Object.freeze({on: 6.35, off: 7.85, x: 575, y: 965, zoom: 1.55});
const FINAL_GAP = -5.84; // Logical SCREEN px, measured in frozen C at 7.90 s.

// One line for both actual tabletop artwork and the edge queried by the rig.
const RIM = [[610,940],[727.2,1930]], slabDepth = 42;
const xy = ([x,y]) => x+' '+y, down = ([x,y]) => [x,y+slabDepth];
const rimPath = 'M '+xy(RIM[0])+' L '+xy(RIM[1]);
const TABLE_D = 'M -500 '+RIM[0][1]+' L '+RIM.map(xy).join(' L ')+' L -500 '+RIM[1][1]+' Z';
const SIDE_D = rimPath+' L '+xy(down(RIM[1]))+' L '+xy(down(RIM[0]))+' Z';
const edgeX = y => RIM[0][0]+(RIM[1][0]-RIM[0][0])*(y-RIM[0][1])/(RIM[1][1]-RIM[0][1]);
const rad = degrees => degrees*Math.PI/180;
function wobble(L, age, k, d) { return age > 0 ? L.spring(age, k, d) - L.ease(0.02, 0.85, age) : 0; }

// Keep C's smoothstep spin-up and analytic integral. The same event also moves
// the switch and drives air, wind response, dust and fan-body vibration.
function rotorState({age,tail}) {
  const {off,on,rise,rpmDegrees:s,coast:k,rest}=MOTOR;
  const u=Math.min(1,age/rise);
  const full=Math.max(0,Math.min(age,off-on)-rise);
  return {
    angle:rest+s*rise*(u**3-0.5*u**4)+s*full+s/k*(1-Math.exp(-k*tail)),
    speed:s*u*u*(3-2*u)*Math.exp(-k*tail)
  };
}
function switchAngle(t,L) {
  const {on,off}=MOTOR;
  return L.key(t,[0,-42,on-0.15,-42,on-0.03,40,on+0.07,33,on+0.17,37,
    off,37,off+0.13,-46,off+0.20,-40,off+0.27,-42,DURATION,-42]);
}

const shots = [
  {id:'opening',t:0,crop:[70,590,490,578]},
  {id:'wind',t:2.85,crop:[104,624,490,520]},
  {id:'before-off',t:5.32,crop:[232,969,59,61]},
  {id:'after-off',t:5.60,crop:[232,969,59,61]},
  {id:'edge-contact',t:6.65,crop:[463,933,257,242]},
  {id:'final',t:7.90,crop:[207,615,406,304]}
];
const supportChecks=shots.map(({id,t})=>({id:'support-'+id,t,
  a:'tableSupport',b:'hullSupport',axis:'y',expected:0,tolerance:0.03}));
const film = {
  title:'Ветер на столе', duration:DURATION, width:720, height:1280, scale:1,
  shots,
  checks:[
    ...supportChecks,
    {id:'final-signed-overhang',t:7.90,a:'hullBaseRight',b:'tableEdge',axis:'x',expected:FINAL_GAP,tolerance:0.04},
    {id:'motor-before-off',t:5.379,value:'motorActive',expected:1,tolerance:0},
    {id:'motor-off',t:MOTOR.off,value:'motorActive',expected:0,tolerance:0},
    {id:'switch-settled-off',t:MOTOR.off+0.27,value:'knobAngle',expected:-42,tolerance:0}
  ]
};

/* ---------------- комната и стол ---------------- */
function drawRoom(L) {
  // стена
  L.rect(-500, -500, 1900, 1600, L.linear(0, 0, 0, 960, '#17383f', '#0d242b', '#08171d'));
  // тёплый отсвет на стене
  L.group({ x: 330, y: 640, sx: 1.45, sy: 1.1 }, () => {
    L.oval(0, 0, 300, 300, L.radial(0, 0, 300, 'rgba(120,180,175,0.32)', 'rgba(60,110,115,0.13)', 'rgba(20,50,58,0)'));
  });
  // луч света из окна сверху-слева
  L.path('M -160 -120 L 170 -120 L 560 960 L 50 960 Z',
    L.linear(0, 0, 520, 900, 'rgba(255,226,170,0.11)', 'rgba(255,226,170,0.035)', 'rgba(255,226,170,0)'));
  // окно в глубине слева вверху — источник луча
  L.group({ x: 100, y: 80 }, () => {
    L.oval(0, 0, 300, 300, L.radial(0, 0, 300, 'rgba(255,220,160,0.12)', 'rgba(255,220,160,0.05)', 'rgba(255,220,160,0)'));
  });
  L.shadow(0, 0, 30, 'rgba(255,220,160,0.22)', () => {
    L.rect(4, -36, 182, 272, L.linear(0, 0, 160, 240, 'rgba(255,228,176,0.22)', 'rgba(255,220,160,0.07)'), '#0a1d24', 12, 12);
  });
  L.rect(88, -36, 14, 272, '#0a1d24');
  L.rect(4, 94, 182, 14, '#0a1d24');

  // пропасть за краем стола
  L.rect(560, 930, 560, 1000, L.linear(600, 940, 720, 1700, '#071920', '#03090d', '#010406'));

  // боковая грань столешницы
  L.path(SIDE_D, L.linear(610, 940, 700, 1700, '#3a2013', '#24120b', '#160905'));
  L.clip(SIDE_D, () => {
    L.line(612, 956, 725, 1946, 'rgba(12,5,2,0.45)', 1.6);
    L.line(612, 968, 725, 1958, 'rgba(12,5,2,0.35)', 1.4);
  });

  // верхняя плоскость стола
  L.path(TABLE_D, L.linear(-150, 940, 700, 1720, '#59321d', '#7b4a2a', '#5d3820', '#402415'));
  L.clip(TABLE_D, () => {
    // тёплое световое пятно
    L.group({ x: 340, y: 1035, sx: 2.7, sy: 0.56 }, () => {
      L.oval(0, 0, 130, 130, L.radial(0, 0, 130, 'rgba(255,208,140,0.26)', 'rgba(255,200,130,0.10)', 'rgba(255,200,130,0)'));
    });
    // древесные волокна
    L.repeat('wood', 32, (i, r) => {
      const y0 = 942 + r() * 770, amp = 3 + r() * 11, k = 0.002 + r() * 0.003, ph = r() * 6.28;
      const span = 140 + r() * 220, px = -140 + r() * 520;
      const pts = [];
      for (let x = -260; x <= 960; x += 80) pts.push((x + ',' + (y0 + Math.sin(x * k + ph) * amp).toFixed(1)));
      const d = 'M' + pts.join(' L');
      const dark = r() > 0.42;
      L.path(d, null, dark ? 'rgba(28,12,5,0.20)' : 'rgba(255,190,130,0.07)', 0.8 + r() * 1.8);
    });
    // стыки досок — ориентиры движения
    const seams = [1008, 1130, 1300];
    seams.forEach(y => {
      L.line(-300, y, 900, y + 10, 'rgba(22,9,4,0.38)', 2.4);
      L.line(-300, y + 3, 900, y + 13, 'rgba(255,200,140,0.06)', 1.4);
    });
  });

  // блик на кромке стола
  L.path(rimPath, null, L.linear(610, 940, 700, 1650, 'rgba(255,198,120,0.25)', 'rgba(255,214,146,0.92)', 'rgba(255,190,110,0.8)'), 3.6);
  L.path('M 605 940 L 722 1930', null, 'rgba(255,205,130,0.16)', 9);
}

/* ---------------- вентилятор ---------------- */
function drawFan(t, L, rotor, knobAngle) {
  const sn = Math.min(1, rotor.speed / MOTOR.rpmDegrees);
  // тень основания на столе
  L.clip(TABLE_D, () => {
    L.shadow(0, 0, 26, 'rgba(6,3,2,0.55)', () => {
      L.oval(212, 1044, 132, 26, 'rgba(8,5,3,0.5)');
    });
  });

  const vibX = 0.55 * sn * L.noise('fvx', t * 27);
  const vibY = 0.42 * sn * L.noise('fvy', t * 31);

  L.group({ x: vibX, y: vibY }, () => {
    // шнур
    L.path('M 122 1024 C 72 1036, 34 1012, -16 1036 C -66 1060, -120 1032, -190 1050', null, '#2a1a12', 7);
    L.path('M 122 1022 C 72 1034, 34 1010, -16 1034 C -66 1058, -120 1030, -190 1048', null, 'rgba(190,140,90,0.22)', 2);

    // корпус мотора сзади
    L.path('M 176 688 L 132 688 C 98 688, 78 716, 78 760 C 78 806, 100 836, 134 836 L 176 836 Z',
      L.linear(80, 686, 180, 840, '#3d8484', '#1d5357', '#0f3236'));
    L.path('M 130 691 C 100 693, 82 718, 82 756', null, 'rgba(160,225,215,0.45)', 3);
    [716, 740, 764].forEach(y => L.rect(92, y, 26, 7, 'rgba(6,20,22,0.55)', null, 0, 3));
    L.oval(150, 762, 26, 46, null, 'rgba(230,190,110,0.35)', 2);

    // шея
    L.path('M 172 828 C 170 872, 176 930, 181 996 L 231 996 C 227 934, 223 878, 225 828 Z',
      L.linear(175, 830, 232, 995, '#31706f', '#194a4e', '#0e3034'));
    L.path('M 176 832 C 174 876, 179 930, 184 992', null, 'rgba(140,205,198,0.42)', 3);
    L.oval(200, 828, 34, 12, '#143336');

    // основание
    const baseD = 'M 78 1012 C 82 976, 130 958, 198 958 C 266 958, 314 976, 318 1012 A 120 30 0 0 1 78 1012 Z';
    L.path(baseD, L.radial(150, 982, 210, '#4a9792', '#1d5b5f', '#0d2e33'));
    L.clip(baseD, () => {
      L.rect(70, 1000, 260, 60, L.linear(0, 1000, 0, 1044, 'rgba(4,16,18,0)', 'rgba(4,16,18,0.5)'));
    });
    L.path('M 86 1006 C 92 976, 136 962, 196 962', null, 'rgba(185,238,228,0.5)', 4);
    L.path('M 92 1022 A 108 27 0 0 0 304 1022',
      null, L.linear(92, 1020, 304, 1040, 'rgba(240,205,130,0.85)', 'rgba(140,95,35,0.85)', 'rgba(245,210,140,0.85)'), 5);
    L.path('M 80 1016 A 118 29 0 0 0 316 1016', null, 'rgba(6,18,20,0.55)', 4);

    // переключатель
    L.oval(260, 999, 20, 20, null, 'rgba(230,190,110,0.5)', 1.6);
    L.group({ x: 260, y: 999 }, () => {
      L.oval(0, 0, 16, 16, L.radial(-5, -6, 26, '#f4d08a', '#b98a45', '#6a461a'));
      L.oval(0, 0, 11, 11, L.radial(-3, -4, 18, '#2c6668', '#123234'));
      L.group({ turn: knobAngle }, () => {
        L.line(0, 0, 0, -8.5, '#efc878', 2.6);
        L.oval(0, -8.5, 2.4, 2.4, '#fbe2a6');
      });
    });

    // голова: круг строится в локальных координатах и сжимается по x до 3/4
    const kick = -3.2 * wobble(L, t - MOTOR.on, 300, 10) + sn * 0.8 * L.noise('kick', t * 25);
    L.group({ x: 205, y: 760, sx: 0.56, sy: 1, turn: kick }, () => {
      // задняя стенка кожуха
      L.oval(0, 0, 152, 152, L.radial(0, -20, 160, '#123034', '#0a1f23', '#051316'));
      L.oval(0, 0, 146, 146, null, 'rgba(110,80,36,0.35)', 2);

      // лопасти
      const bladeD = 'M -9 24 C -38 44, -44 102, -28 134 C -18 148, 16 148, 28 134 C 38 108, 32 56, 10 24 Z';
      const bladeFill = L.linear(-44, 30, 44, 134, '#b07a2c', '#f0c76e', '#a56e26', '#f6d896');
      const drawBlade = (a, alpha) => L.group({ turn: a, alpha }, () => {
        const w = 0.55 + 0.45 * Math.abs(Math.sin((a + 40) * Math.PI / 180));
        L.group({ sx: w, sy: 1 }, () => {
          L.path(bladeD, bladeFill);
          L.path('M -10 28 C -32 48, -38 100, -25 130', null, 'rgba(255,238,190,0.5)', 2.2);
          L.path(bladeD, null, 'rgba(70,42,10,0.35)', 1.4);
        });
      });
      const A = rotor.angle;
      if (sn > 0.05) {
        for (let j = 3; j >= 1; j--) {
          const ga = sn * (0.32 - 0.07 * j);
          if (ga <= 0) continue;
          for (let i = 0; i < 4; i++) drawBlade(A + i * 90 - j * sn * 7, ga);
        }
      }
      const mainA = sn > 0.05 ? (0.92 - 0.5 * sn) : 1;
      for (let i = 0; i < 4; i++) drawBlade(A + i * 90, mainA);
      if (sn > 0.05) {
        for (let i = 0; i < 4; i++) drawBlade(A + i * 90, 0.55 * sn + (1 - sn) * 0.5);
      }

      // размытый смаз вращения
      if (sn > 0.02) {
        L.oval(0, 0, 146, 146, L.radial(0, 0, 146, 'rgba(245,212,140,0)', 'rgba(245,212,140,' + (0.15 * sn).toFixed(3) + ')', 'rgba(245,212,140,0)'));
      }

      // ступица
      L.oval(0, 0, 27, 27, L.radial(-8, -8, 40, '#f2cd7e', '#a8752c', '#66400f'));

      // защитная решётка спереди
      L.repeat('wire', 16, (i) => {
        L.group({ turn: i * 22.5 }, () => {
          L.path('M 0 -26 C 9 -70, 9 -112, 0 -156', null, 'rgba(232,196,128,0.9)', 2.6);
        });
      });
      L.oval(0, 0, 120, 120, null, 'rgba(208,168,98,0.85)', 3);
      L.oval(0, 0, 66, 66, null, 'rgba(208,168,98,0.85)', 3);
      L.oval(0, 0, 156, 156, null, '#c9a05a', 8);
      L.oval(0, 0, 152, 152, null, 'rgba(255,230,170,0.28)', 2);

      // эмблема
      L.oval(0, 0, 30, 30, null, 'rgba(70,42,12,0.8)', 2);
      L.oval(0, 0, 30, 30, L.radial(-9, -10, 46, '#fbe3a4', '#c99748', '#7a4f1c'));
      L.oval(0, 0, 22, 22, null, 'rgba(90,55,20,0.55)', 2);
      L.oval(0, 0, 5, 5, '#6e4618');
      L.oval(-1.5, -1.5, 1.8, 1.8, 'rgba(255,235,190,0.75)');

      // блик по стеклу/ободу
      L.path('M -118 -86 A 150 150 0 0 1 -24 -150', null, 'rgba(255,245,220,0.30)', 6);
      L.path('M -138 -38 A 150 150 0 0 1 -130 -70', null, 'rgba(255,245,220,0.20)', 4);
    });
  });
}

/* ---------------- поток воздуха ---------------- */
function drawAir(t, L, wind) {
  if (wind <= 0.004) return;
  L.repeat('air', 30, (i, r) => {
    const y0 = 642 + r() * 246;
    const ty = 985 + r() * 140;
    const Lx = 315 + r() * 160;
    const sp = 0.5 + r() * 0.55;
    const ph = r();
    const th = 1.3 + r() * 2.6;
    const len = 28 + r() * 58;
    const br = 0.5 + r() * 0.5;
    const s = (ph + t * sp) % 1;
    const env = Math.pow(Math.sin(Math.PI * s), 0.8);
    const a = wind * env * br;
    if (a < 0.01) return;
    const x = 296 + Lx * s;
    const y = L.mix(y0, ty, Math.pow(s, 1.55));
    const dy = (ty - y0) * 1.55 * Math.pow(s, 0.55);
    const ang = Math.atan2(dy, Lx) * 180 / Math.PI;
    L.group({ x, y, turn: ang, alpha: a }, () => {
      L.oval(-len * 0.18, 0, len * 0.72, th, 'rgba(200,236,234,0.28)');
      L.oval(len * 0.28, 0, len * 0.42, th * 0.55, 'rgba(236,250,248,0.75)');
    });
  });
}

/* ---------------- пылинки в свете ---------------- */
function drawMotes(t, L, wind) {
  const flow = L.key(t, [MOTOR.on, 0, MOTOR.on + 1.15, 0.42, MOTOR.off, 2.35, MOTOR.off + 0.47, 2.5, DURATION, 2.5]);
  L.repeat('mote', 14, (i, r) => {
    const x0 = -100 + r() * 760;
    const y0 = 120 + r() * 760;
    const size = 1.1 + r() * 2.2;
    const ph = r() * 20;
    const mob = r();
    const baseA = 0.08 + 0.2 * r();
    let x = x0 + 16 * L.noise('mx' + i, t * 0.3 + ph);
    let y = y0 + 10 * L.noise('my' + i, t * 0.26 + ph * 1.7) - 4 * Math.sin(t * 0.5 + ph);
    let a = baseA * (0.75 + 0.25 * L.noise('ma' + i, t * 0.45 + ph));
    if (mob > 0.45 && x0 > 300 && y0 > 600 && y0 < 940) {
      const trav = flow * 95 * (0.6 + 0.4 * mob);
      x += trav;
      y += trav * 0.22;
      a *= 1 - L.ease(700, 790, x);
    }
    if (a <= 0.01) return;
    L.oval(x, y, size, size, 'rgba(255,232,190,' + a.toFixed(3) + ')');
  });
}

/* ---------------- folded paper and its declared support ---------------- */

// The original C outline; both cubics, the base line and facets share
// these coordinates. Their paths are author-side geometry, not kit assets.
const BOAT = {
  leftCurve:[[-90,-42],[-74,-6],[-50,6],[-22,6]],
  rightCurve:[[22,6],[50,6],[74,-6],[90,-42]],
  leftSail:[-46,-24], rightSail:[46,-24], fold:[0,-24], apexY:-98,
  leftRib:[-12,3], rightRib:[12,3]
};
const baseL=BOAT.leftCurve[3], baseR=BOAT.rightCurve[0];
const curve = points => ' C '+points.slice(1).map(xy).join(' ');
const poly = (...points) => 'M '+points.map(xy).join(' L ')+' Z';

function bezierAt(p,u) {
  const v=1-u, w=[v**3,3*v*v*u,3*v*u*u,u**3];
  return p[0].map((_,axis)=>p.reduce((sum,n,i)=>sum+w[i]*n[axis],0));
}

// At the rim, only the part of the footprint still over the tabletop
// can carry the boat. For these shallow authored tilts every bottom segment
// advances in x. Check its cubic extrema, clipped to the table half-plane.
function boatSupport(project, limitX) {
  let support=baseL;
  for (const p of [BOAT.leftCurve,BOAT.rightCurve]) {
    const [[firstX,y0],[,y1],[,y2],[lastX,y3]]=p.map(project);
    if(firstX>limitX) continue;
    let uMax=1;
    if(lastX>limitX) {
      let lo=0, hi=1;
      for(let i=0;i<24;i++) {
        const mid=(lo+hi)/2;
        if(project(bezierAt(p,mid))[0]<=limitX) lo=mid; else hi=mid;
      }
      uMax=lo;
    }
    const a=-y0+3*y1-3*y2+y3, b=2*(y0-2*y1+y2), d=y1-y0;
    const roots=[0,uMax];
    if(Math.abs(a)<1e-10) {
      if(Math.abs(b)>1e-10) roots.push(-d/b);
    } else {
      const disc=b*b-4*a*d;
      if(disc>=0) roots.push((-b-Math.sqrt(disc))/(2*a),(-b+Math.sqrt(disc))/(2*a));
    }
    for (const u of roots) if (u>=0 && u<=uMax) {
      const point=bezierAt(p,u);
      if (project(point)[1]>project(support)[1]) support=point;
    }
  }
  // The straight part may be the active support with its right end off-table.
  const [x0]=project(baseL), [x1]=project(baseR);
  if(x0<=limitX&&limitX<x1) {
    const t=(limitX-x0)/(x1-x0);
    const clipped=baseL.map((c,i)=>c+(baseR[i]-c)*t);
    if(project(clipped)[1]>project(support)[1]) support=clipped;
  }
  return support;
}

function boatPose(t,L,wind) {
  const settle=L.event(t,GLIDE);
  const course=L.key(t,[0,395,GLIDE.on,395,2.45,401,3.25,442,4.30,517,
    MOTOR.off-0.03,580,MOTOR.off+0.52,603,GLIDE.off,GLIDE.endCenter,DURATION,GLIDE.endCenter]);
  const turn=2.3*wind + 2.2*wobble(L,t-GLIDE.touch,240,9)
    + 1.8*wobble(L,settle.tail,300,10)+0.25*wind*L.noise('flut',t*12);
  const c=Math.cos(rad(turn)),s=Math.sin(rad(turn));
  const transform=([x,y])=>[BOAT_SCALE*(c*x-s*y),BOAT_SCALE*(s*x+c*y)];
  const relativeBase=transform(baseR), planeEdge=edgeX(GLIDE.supportY);
  const arrival=L.ease(MOTOR.off,GLIDE.off,t);
  let baseY=GLIDE.supportY, localSupport,relativeSupport,center;

  // Couple the physical support to the height at which the signed right-base
  // overhang is measured. The tabletop's shallow edge slope means two small
  // geometric refinements suffice; no angle or position keys depend on scale.
  for(let i=0;i<3;i++) {
    const finalCenter=edgeX(baseY)-FINAL_GAP/CLOSE_UP.zoom-relativeBase[0];
    center=course+arrival*(finalCenter-GLIDE.endCenter);
    localSupport=boatSupport(transform,planeEdge-center);
    relativeSupport=transform(localSupport);
    baseY=GLIDE.supportY+relativeBase[1]-relativeSupport[1];
  }
  return {at:[center+relativeSupport[0],GLIDE.supportY],anchor:localSupport,
    turn, scale:BOAT_SCALE, center, baseY, planeEdge};
}

function drawContactShadow(L, pose) {
  const extent=(BOAT.rightCurve[3][0]-BOAT.leftCurve[0][0])/2*pose.scale;
  const soleWidth=(baseR[0]-baseL[0])*pose.scale;
  const [x,y]=pose.at;
  const soft=()=>L.oval(pose.center + extent*0.11,y+extent*0.055,
    extent*0.96,extent*0.145,'rgba(10,6,3,0.42)');
  L.maskedShadow(TABLE_D, 0, 0, extent*0.175, 'rgba(8,4,2,0.50)', soft);
  // A tighter ambient contact. Most of the shadow stays underneath the
  // body; the core is strongest where its contour actually touches.
  L.clip(TABLE_D,()=>{
    L.oval(pose.center, y+1.6*pose.scale,soleWidth*1.14,soleWidth*.16,
      L.radial(pose.center,y,soleWidth*1.13,'rgba(8,4,2,0.55)','rgba(8,4,2,0.40)','rgba(8,4,2,0)'));
    L.oval(x,y,soleWidth*.23,soleWidth*.065,'rgba(8,4,2,0.28)');
  });
}

function drawBoat(t,L,pose,wind) {
  const {leftCurve,rightCurve,leftSail,rightSail,fold,leftRib,rightRib,apexY}=BOAT;
  const sailTip=[2.7*wind*L.noise('flutter',t*11),apexY+0.8*wind*L.noise('flutterY',t*13)];
  const hullD='M '+xy(leftCurve[0])+curve(leftCurve)+' L '+xy(baseR)+curve(rightCurve)
    +' L '+[rightSail,sailTip,leftSail].map(xy).join(' L ')+' Z';
  const leftFace=poly(leftSail,sailTip,fold), rightFace=poly(fold,sailTip,rightSail);
  drawContactShadow(L,pose);
  const [[lx,ly],[rx,ry]]=[leftSail,rightSail];
  const [ax,ay]=sailTip;
  L.pin(pose,()=>{
    // This actual Path2D fill is intercepted by the independent raster test.
    L.path(hullD,L.material('#f4ecd8',0.38,'paper'));
    L.clip(hullD,()=>{
      L.rect(-100,-110,200,130,L.linear(-20,-40,95,30,
        'rgba(96,62,32,0)','rgba(80,48,22,0.42)'));
      L.rect(-100,-4,200,14,L.linear(0,-4,0,10,
        'rgba(200,132,66,0)','rgba(210,140,70,0.35)'));
      L.rect(-100,-110,60,130,L.linear(-92,-60,-20,0,
        'rgba(255,246,220,0.35)','rgba(255,246,220,0)'));

      L.path(leftFace,L.material('#f8f1de',0.30,'paper'));
      L.path(rightFace,L.material('#d9c9a8',0.40,'paper'));
      L.path(rightFace,L.linear(0,-24,46,-24,
        'rgba(90,60,30,0)','rgba(90,60,30,0.25)'));
      // A fine glancing gradient reads as a fold, not a floating stroke.
      L.clip(leftFace,()=>{
        L.rect(-46,-101,52,80,L.linear(-46,-39,-4,-39,
          [0,'rgba(255,249,230,0.10)'],[0.63,'rgba(255,249,230,0.02)'],
          [1,'rgba(163,121,67,0.18)']));
      });

      L.path(poly(fold,rightSail,rightRib),'rgba(120,88,48,0.14)');
      L.path(poly(fold,leftSail,leftRib),'rgba(255,250,235,0.20)');
      L.rect(lx,ly,rx-lx,11,L.linear(0,-24,0,-13,'rgba(80,50,25,0.25)','rgba(80,50,25,0)'));
      const line=(a,b,color,width)=>L.line(...a,...b,color,width);
      line(leftSail,rightSail,'rgba(120,95,60,0.42)',1.5);
      line(sailTip,fold,'rgba(120,95,60,0.50)',1.5);
      line(rightSail,rightRib,'rgba(120,95,60,0.36)',1.3);
      line(leftSail,leftRib,'rgba(120,95,60,0.30)',1.3);
      line(baseL,baseR,'rgba(95,70,40,0.38)',1.6);
      line(leftSail,sailTip,'rgba(255,250,235,0.75)',2.6);
      line(rightCurve[3],rightSail,'rgba(255,246,220,0.50)',2.4);
      L.path('M '+xy(leftCurve[0])+curve(leftCurve),null,'rgba(255,246,220,0.50)',2.4);
      // The old isolated left-of-sail segment is deliberately removed.
    });
    L.point('hullSupport',...pose.anchor);
    L.point('hullBaseRight',...baseR);
    L.point('sailTip',ax,ay);
  });
  L.point('tableSupport',...pose.at);
  L.point('tablePlaneEdge',pose.planeEdge,pose.at[1]);
  L.point('tableEdge',edgeX(pose.baseY),pose.baseY);
}

function draw(t,L) {
  const motor=L.event(t,MOTOR), rotor=rotorState(motor), knobAngle=switchAngle(t,L);
  const wind=L.ease(0.07,1.10,motor.age)-L.ease(0,0.34,motor.tail);
  const pose=boatPose(t,L,wind);
  const cu=L.ease(CLOSE_UP.on,CLOSE_UP.off,t);
  const camX=L.mix(360,CLOSE_UP.x,cu), camY=L.mix(640,CLOSE_UP.y,cu), zoom=L.mix(1,CLOSE_UP.zoom,cu);

  L.camera(camX,camY,zoom,()=>{
    drawRoom(L);
    drawFan(t,L,rotor,knobAngle);
    drawAir(t,L,wind);
    drawBoat(t,L,pose,wind);
    drawMotes(t,L,wind);
  });
  L.value('motorActive',Number(motor.active));
  L.value('fanSpeed',rotor.speed);
  L.value('knobAngle',knobAngle);
  L.value('wind',wind);
  L.value('cameraZoom',zoom);

  const ctx=L.ctx;
  const vg=ctx.createRadialGradient(360,640,330,360,640,880);
  vg.addColorStop(0,'rgba(0,0,0,0)');
  vg.addColorStop(1,'rgba(2,7,10,0.62)');
  ctx.fillStyle=vg;
  ctx.fillRect(0,0,720,1280);
}
