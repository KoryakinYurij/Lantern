// «Ветер на столе» — авторская сцена Lantern, 720×1280, 8 с.
// Всё выводится из t функциями времени, состояние не накапливается.

const T_ON = 1.05;     // мотор включается
const T_ACC = 1.25;    // раскрутка лопастей
const T_OFF = 5.38;    // мотор выключен
const WMAX = 780;      // град/с на полной скорости
const K_COAST = 1.05;  // затухание по инерции после выключения
const REST = -0.35;    // угол покоя лопастей

const TABLE_D = 'M -500 940 L 610 940 L 727.2 1930 L -500 1930 Z';
const SIDE_D = 'M 610 940 L 727.2 1930 L 727.2 1972 L 610 982 Z';
const edgeX = y => 610 + 90 * (y - 940) / 760;

function bladeSpeed(t) {
  if (t <= T_ON) return 0;
  if (t < T_ON + T_ACC) { const u = (t - T_ON) / T_ACC; return WMAX * (3 * u * u - 2 * u * u * u); }
  if (t < T_OFF) return WMAX;
  return WMAX * Math.exp(-K_COAST * (t - T_OFF));
}
function bladeAngle(t) {
  if (t <= T_ON) return REST;
  if (t < T_ON + T_ACC) {
    const u = (t - T_ON) / T_ACC;
    return REST + WMAX * T_ACC * (u * u * u - 0.5 * u * u * u * u);
  }
  const a1 = REST + WMAX * T_ACC * 0.5;
  if (t < T_OFF) return a1 + WMAX * (t - (T_ON + T_ACC));
  const a2 = a1 + WMAX * (T_OFF - (T_ON + T_ACC));
  return a2 + (WMAX / K_COAST) * (1 - Math.exp(-K_COAST * (t - T_OFF)));
}
function wobble(L, age, k, d) { return age > 0 ? L.spring(age, k, d) - L.ease(0.02, 0.85, age) : 0; }

/* ---------------- комната и стол ---------------- */
function drawRoom(t, L) {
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
  L.path('M 610 940 L 727.2 1930', null, L.linear(610, 940, 700, 1650, 'rgba(255,198,120,0.25)', 'rgba(255,214,146,0.92)', 'rgba(255,190,110,0.8)'), 3.6);
  L.path('M 605 940 L 722 1930', null, 'rgba(255,205,130,0.16)', 9);
}

/* ---------------- вентилятор ---------------- */
function drawFan(t, L, wind, sn) {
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
      const ka = L.key(t, [0, -42, 0.9, -42, 1.02, 40, 1.12, 33, 1.22, 37, 8, 37]);
      L.group({ turn: ka }, () => {
        L.line(0, 0, 0, -8.5, '#efc878', 2.6);
        L.oval(0, -8.5, 2.4, 2.4, '#fbe2a6');
      });
    });

    // голова: круг строится в локальных координатах и сжимается по x до 3/4
    const kick = -3.2 * wobble(L, t - T_ON, 300, 10) + sn * 0.8 * L.noise('kick', t * 25);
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
      const A = bladeAngle(t);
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

/* ---------------- бумажный кораблик ---------------- */
function drawBoat(t, L, bx, by, tilt, wind) {
  // тень на столе (обрезается кромкой)
  L.clip(TABLE_D, () => {
    L.shadow(0, 0, 16, 'rgba(8,4,2,0.5)', () => {
      L.oval(bx + 10, 1099, 86, 13, 'rgba(10,6,3,0.45)');
    });
    L.oval(bx - 6, 1096, 50, 7, 'rgba(8,4,2,0.5)');
  });

  L.group({ x: bx, y: by, turn: tilt }, () => {
    const fl = 3 * wind * L.noise('flutter', t * 11);
    const ax = fl * 0.9;
    const ay = -98 + 0.8 * wind * L.noise('flutterY', t * 13);

    const hullD = 'M -90 -42 C -74 -6, -50 6, -22 6 L 22 6 C 50 6, 74 -6, 90 -42 L 46 -24 L 0 -98 L -46 -24 Z';
    L.path(hullD, L.material('#f4ecd8', 0.38, 'paper'));

    L.clip(hullD, () => {
      // тень на правой стороне
      L.rect(-100, -110, 200, 130, L.linear(-20, -40, 95, 30, 'rgba(96,62,32,0)', 'rgba(80,48,22,0.42)'));
      // тёплый отблеск стола снизу
      L.rect(-100, -4, 200, 14, L.linear(0, -4, 0, 10, 'rgba(200,132,66,0)', 'rgba(210,140,70,0.35)'));
      // свет слева
      L.rect(-100, -110, 60, 130, L.linear(-92, -60, -20, 0, 'rgba(255,246,220,0.35)', 'rgba(255,246,220,0)'));
    });

    // парус: два ската с общим сгибом
    L.path('M -46 -24 L ' + ax + ' ' + ay + ' L 0 -24 Z', L.material('#f8f1de', 0.3, 'paper'));
    L.path('M 0 -24 L ' + ax + ' ' + ay + ' L 46 -24 Z', L.material('#d9c9a8', 0.4, 'paper'));
    L.path('M 0 -24 L ' + ax + ' ' + ay + ' L 46 -24 Z', L.linear(0, -24, 46, -24, 'rgba(90,60,30,0)', 'rgba(90,60,30,0.25)'));

    // сгибы и грани корпуса
    L.path('M 0 -24 L 46 -24 L 12 3 Z', 'rgba(120,88,48,0.14)');
    L.path('M 0 -24 L -46 -24 L -12 3 Z', 'rgba(255,250,235,0.20)');
    L.rect(-46, -24, 92, 11, L.linear(0, -24, 0, -13, 'rgba(80,50,25,0.25)', 'rgba(80,50,25,0)'));
    L.line(-46, -24, 46, -24, 'rgba(120,95,60,0.42)', 1.5);
    L.line(ax, ay, 0, -24, 'rgba(120,95,60,0.5)', 1.5);
    L.line(46, -24, 12, 3, 'rgba(120,95,60,0.36)', 1.3);
    L.line(-46, -24, -12, 3, 'rgba(120,95,60,0.3)', 1.3);
    L.line(-22, 6, 22, 6, 'rgba(95,70,40,0.35)', 1.6);

    // световые рёбра
    L.line(-46, -24, ax, ay, 'rgba(255,250,235,0.85)', 2.4);
    L.line(90, -42, 46, -24, 'rgba(255,246,220,0.5)', 2);
    L.path('M -90 -42 C -76 -14, -56 2, -34 6', null, 'rgba(255,246,220,0.5)', 2);
    L.path('M -24 -94 L -44 -28', null, 'rgba(255,250,230,0.35)', 1.6);
  });
}

/* ---------------- пылинки в свете ---------------- */
function drawMotes(t, L, wind) {
  const flow = L.key(t, [1.05, 0, 2.2, 0.42, T_OFF, 2.35, 5.85, 2.5, 8, 2.5]);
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

/* ---------------- сцена ---------------- */
function draw(t, L) {
  const wind = L.ease(1.12, 2.15, t) - L.ease(T_OFF, T_OFF + 0.34, t);
  const spd = bladeSpeed(t), sn = Math.min(1, spd / WMAX);

  const bx = L.key(t, [0, 395, 2.15, 395, 2.45, 401, 3.25, 442, 4.3, 517, 5.35, 580, 5.9, 603, 6.45, 610, 8, 610]);
  const tilt = 2.3 * wind
    + wobble(L, t - 4.45, 240, 9) * 2.2
    + wobble(L, t - 6.45, 300, 10) * 1.8
    + 0.25 * wind * L.noise('flut', t * 12);
  const by = 1088 - 1.5 * wind + 0.7 * wind * L.noise('boby', t * 10);

  // финальный наезд камеры к краю
  const cu = L.ease(6.35, 7.85, t);
  const camX = L.mix(360, 575, cu), camY = L.mix(640, 965, cu), zoom = 1 + 0.55 * cu;

  L.camera(camX, camY, zoom, () => {
    drawRoom(t, L);
    drawFan(t, L, wind, sn);
    drawAir(t, L, wind);
    drawBoat(t, L, bx, by, tilt, wind);
    drawMotes(t, L, wind);
  });

  // виньетка поверх кадра
  const ctx = L.ctx;
  const vg = ctx.createRadialGradient(360, 640, 330, 360, 640, 880);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(2,7,10,0.62)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 720, 1280);
}
