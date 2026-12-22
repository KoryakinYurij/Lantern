// «Ветер на столе» — сцена для движка Lantern.
// 720×1280, 8 секунд, всё рисуется программно.
// Лопасти и пыль считаются от функций времени; состояние не накапливается.

const DUR = 8;
const T_ON = 0.62;     // щелчок выключателя
const T_OFF = 3.35;    // выключатель обратно
const T_STOP = 7.55;   // лопасти окончательно замирают
const OMEGA = 13.2;    // рад/с на полной скорости

const W_ON = 1.18, W_FULL = 1.82, W_OFF = 3.35, W_END = 4.45;

const T_BACK_Y = 884, T_FRONT_Y = 942, T_BACK_X = 578, T_FRONT_X = 614;
const TOP_D = 'M -400,884 L 578,884 L 614,942 L -400,942 Z';
const edgeXAt = y => T_BACK_X + (T_FRONT_X - T_BACK_X) * ((y - T_BACK_Y) / (T_FRONT_Y - T_BACK_Y));

const HUBX = 250, HUBY = 690;
const GRX = 98, GRY = 162;

const clamp01 = u => Math.max(0, Math.min(1, u));
const smooth = u => { u = clamp01(u); return u * u * (3 - 2 * u); };

function omega(t) {
  if (t <= T_ON) return 0;
  if (t <= T_OFF) return OMEGA * smooth((t - T_ON) / 0.95);
  const u = (t - T_OFF) / (T_STOP - T_OFF);
  if (u >= 1) return 0;
  return OMEGA * Math.pow(1 - u, 2.35);
}

function windAt(t) {
  if (t <= W_ON) return 0;
  let w = smooth((t - W_ON) / (W_FULL - W_ON));
  if (t > W_OFF) w *= 1 - smooth((t - W_OFF) / (W_END - W_OFF));
  return w;
}

// Таблицы интегралов: угол поворота лопастей и «вынос» пыли потоком.
const RATE = 240, TAB_N = DUR * RATE + 1;
const angleTab = new Float64Array(TAB_N);
const windTab = new Float64Array(TAB_N);
(function () {
  let a = 0, wi = 0;
  for (let i = 0; i < TAB_N; i++) {
    const t = i / RATE;
    angleTab[i] = a;
    windTab[i] = wi;
    a += omega(t + 0.5 / RATE) / RATE;
    wi += windAt(t + 0.5 / RATE) / RATE;
  }
})();
function angleAt(t) {
  const f = clamp01(t / DUR) * (TAB_N - 1), i = Math.min(TAB_N - 2, Math.floor(f));
  return L.mix(angleTab[i], angleTab[i + 1], f - i);
}
function windIntAt(t) {
  const f = clamp01(t / DUR) * (TAB_N - 1), i = Math.min(TAB_N - 2, Math.floor(f));
  return L.mix(windTab[i], windTab[i + 1], f - i);
}

// Мягкое эллиптическое пятно/тень через радиальный градиент.
function glow(cx, cy, rx, ry, stops) {
  if (rx <= 0 || ry <= 0) return;
  L.group({ x: cx, y: cy, sx: rx, sy: ry }, () => {
    const c = L.ctx;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [p, col] of stops) g.addColorStop(p, col);
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 1, 0, Math.PI * 2);
    c.fill();
  });
}

// ---------------------------------------------------------------- стена, лампа

function drawWall(t) {
  const flick = 1 + 0.035 * Math.sin(t * 2.3) + 0.02 * Math.sin(t * 5.1);
  L.rect(-420, -420, 1560, 1960, L.linear(0, -60, 0, 1000, '#101b25', '#1c2c35', '#2a3737', '#3d3a32', '#46352a'));
  for (let i = 0; i < 15; i++) {
    const x = -120 + i * 92;
    L.rect(x, 0, 44, 900, 'rgba(255,224,178,0.02)');
    L.rect(x + 44, 0, 48, 900, 'rgba(0,0,0,0.045)');
  }
  L.rect(-420, 768, 1560, 5, 'rgba(18,11,8,0.32)');
  L.rect(-420, 764, 1560, 2, 'rgba(255,208,158,0.09)');
  glow(158, 210, 740, 740, [
    [0, 'rgba(255,198,130,' + (0.34 * flick) + ')'],
    [0.34, 'rgba(255,186,116,' + (0.17 * flick) + ')'],
    [0.68, 'rgba(255,172,102,0.05)'],
    [1, 'rgba(255,170,100,0)']
  ]);
  L.path('M112,150 L204,150 L820,1480 L-420,1480 Z', L.linear(0, 150, 0, 1300, 'rgba(255,214,152,' + (0.12 * flick) + ')', 'rgba(255,205,140,0.025)'));
  // подвесной светильник
  L.line(158, -80, 158, 92, '#0b0908', 3.5);
  L.rect(150, 86, 16, 11, '#5c4222', null, 0, 3);
  L.path('M108,152 C 116,120 132,100 158,96 C 184,100 200,120 208,152 Z', L.linear(98, 96, 218, 152, '#7c4b23', '#d19c57', '#8a5a2c'));
  L.path('M118,149 C 125,126 137,109 157,104 C 148,113 140,130 136,149 Z', 'rgba(255,232,184,0.25)');
  L.oval(158, 152, 50, 8, '#2e1c0f');
  glow(158, 160, 120, 80, [
    [0, 'rgba(255,240,196,0.95)'],
    [0.32, 'rgba(255,220,152,0.55)'],
    [1, 'rgba(255,200,120,0)']
  ]);
  L.oval(158, 159, 17, 12, '#fff4d2');
}

function drawClock(t) {
  const cx = 552, cy = 368, R = 78, c = L.ctx;
  glow(cx + 16, cy + 20, R * 1.7, R * 1.7, [
    [0, 'rgba(0,0,0,0.32)'],
    [0.62, 'rgba(0,0,0,0.13)'],
    [1, 'rgba(0,0,0,0)']
  ]);
  L.oval(cx, cy, R + 10, R + 10, L.linear(cx - R, cy - R, cx + R, cy + R, '#4c301b', '#6f4828', '#2b190d'));
  L.oval(cx, cy, R + 10, R + 10, null, 'rgba(18,10,5,0.7)', 2);
  L.oval(cx, cy, R + 2, R + 2, L.linear(cx - R, cy - R, cx + R, cy + R, '#e5bd76', '#b28340', '#6d4a1f'));
  L.oval(cx, cy, R - 8, R - 8, L.radial(cx - 18, cy - 22, R + 14, '#f8eed6', '#e6d6b4', '#c8b38a'));
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, main = i % 3 === 0;
    const r1 = main ? R - 27 : R - 21, r2 = R - 13;
    L.line(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1, cx + Math.sin(a) * r2, cy - Math.cos(a) * r2,
      'rgba(60,40,22,' + (main ? 0.8 : 0.5) + ')', main ? 3.2 : 1.6);
  }
  const hand = (ang, len, wid, col, tail) => {
    L.group({ x: cx, y: cy, turn: ang }, () => {
      L.line(0, tail, 0, -len, col, wid);
      L.oval(0, -len, wid * 0.75, wid * 0.75, col);
    });
  };
  hand(305, 36, 5.5, '#2c1c10', 8);
  hand(58, 52, 3.4, '#2c1c10', 9);
  hand(150 + (t * 6) % 360, 58, 1.8, '#9c3226', 12);
  L.oval(cx, cy, 6, 6, L.radial(cx - 1, cy - 1, 7, '#f1d08e', '#9b6e30'));
  c.save();
  c.beginPath();
  c.ellipse(cx, cy, R - 17, R - 17, 0, -Math.PI * 0.85, -Math.PI * 0.46);
  c.strokeStyle = 'rgba(255,252,242,0.4)';
  c.lineWidth = 4;
  c.stroke();
  c.restore();
}

// ---------------------------------------------------------------- глубина и стол

function drawDepth(t) {
  L.rect(-420, 900, 1560, 900, L.linear(0, 900, 0, 1490, 'rgba(13,9,7,0)', 'rgba(13,9,7,0.82)', 'rgba(8,6,5,0.98)'));
  const fy = 1240;
  L.rect(-420, fy, 1560, 560, L.linear(0, fy, 0, fy + 250, '#251810', '#160e0a', '#0c0807'));
  for (let i = 0; i < 7; i++) L.line(-420, fy + 12 + i * 24, 1140, fy + 12 + i * 24, 'rgba(0,0,0,0.28)', 1.5);
  L.rect(-420, fy - 3, 1560, 6, 'rgba(0,0,0,0.4)');
  glow(340, fy + 70, 440, 120, [
    [0, 'rgba(212,142,82,0.22)'],
    [0.6, 'rgba(190,120,65,0.07)'],
    [1, 'rgba(180,110,60,0)']
  ]);
}

function drawTable(t) {
  const c = L.ctx;
  // столешница
  L.path(TOP_D, L.linear(-60, 884, 614, 942, '#8f6039', '#7c5230', '#5e3b22', '#4a2c19'));
  glow(250, 914, 310, 30, [[0, 'rgba(255,206,140,0.26)'], [1, 'rgba(255,200,130,0)']]);
  // волокна дерева
  for (let i = 0; i < 9; i++) {
    const y0 = 889 + i * 6;
    c.beginPath();
    for (let x = -80; x <= edgeXAt(y0) - 6; x += 24) {
      const y = y0 + Math.sin(x * 0.02 + i * 1.7) * 1.8 + Math.sin(x * 0.007 + i) * 2.2;
      if (x === -80) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.strokeStyle = i % 3 === 0 ? 'rgba(235,190,135,0.10)' : 'rgba(48,25,12,0.20)';
    c.lineWidth = i % 4 === 0 ? 1.8 : 1.1;
    c.stroke();
  }
  // торец столешницы справа
  L.path('M 578,884 L 614,942 L 614,970 L 578,912 Z', L.linear(578, 884, 614, 970, '#4a3020', '#33200f', '#22140b'));
  // передняя кромка
  L.path('M -400,942 L 614,942 L 614,970 L -400,970 Z', L.linear(0, 942, 0, 970, '#6f482a', '#55351e', '#3a2214'));
  for (let i = 0; i < 5; i++) L.line(-400, 947 + i * 4.6, 612, 947 + i * 4.6, 'rgba(30,14,6,0.16)', 1.2);
  L.line(-400, 943, 613, 943, 'rgba(255,214,160,0.42)', 2);
  L.line(613, 943, 613, 969, 'rgba(255,205,150,0.25)', 2);
  L.line(578, 885, 613, 941, 'rgba(255,215,165,0.18)', 1.5);
  // царга под столешницей
  L.path('M -400,970 L 602,970 L 586,1010 L -400,1010 Z', L.linear(0, 970, 0, 1010, '#3a2315', '#26160d'));
  // ножки до пола
  L.rect(516, 1002, 22, 238, L.linear(516, 1000, 538, 1240, '#24150c', '#150d08'));
  L.rect(550, 1008, 40, 236, L.linear(550, 1008, 590, 1244, '#3f2616', '#2b180e', '#160d08'));
  L.line(552, 1010, 552, 1242, 'rgba(255,200,140,0.14)', 2);
  glow(570, 1244, 46, 10, [[0, 'rgba(0,0,0,0.5)'], [1, 'rgba(0,0,0,0)']]);
  glow(527, 1238, 30, 8, [[0, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]);
}

// ---------------------------------------------------------------- вентилятор

function drawFanBase(swOn, flash) {
  const c = L.ctx;
  // тень-подставка
  L.oval(210, 926, 101, 15, '#0f2421');
  // колокол основания
  L.path('M 142,884 C 120,896 110,910 110,926 C 110,937 156,941 210,941 C 264,941 310,937 310,926 C 310,910 300,896 278,884 Z',
    L.linear(110, 884, 310, 942, '#3e7e72', '#245149', '#122f2b'));
  // блик на колоколе
  L.path('M 126,928 C 126,914 136,900 152,892 C 142,904 138,916 138,930 Z', 'rgba(190,240,225,0.28)');
  c.save();
  c.beginPath();
  c.ellipse(210, 926, 100, 14, 0, Math.PI * 0.86, Math.PI * 1.34);
  c.strokeStyle = 'rgba(190,240,225,0.35)';
  c.lineWidth = 3;
  c.stroke();
  c.restore();
  // латунный поясок
  L.oval(210, 921, 100, 15, null, '#b58845', 3.5);
  c.save();
  c.beginPath();
  c.ellipse(210, 921, 100, 15, 0, Math.PI * 0.96, Math.PI * 1.44);
  c.strokeStyle = 'rgba(255,228,174,0.75)';
  c.lineWidth = 2;
  c.stroke();
  c.restore();
  // выключатель
  if (flash > 0.01) glow(270, 890, 34, 26, [[0, 'rgba(255,224,158,' + (0.5 * flash) + ')'], [1, 'rgba(255,224,158,0)']]);
  L.oval(270, 890, 17, 6.5, '#c79a52');
  L.oval(270, 890, 17, 6.5, null, 'rgba(60,35,12,0.5)', 1.5);
  const ang = L.mix(-38, 34, swOn);
  L.group({ x: 270, y: 890, turn: ang }, () => {
    L.line(0, 0, 0, -20, '#20150d', 7);
    L.line(-0.8, 0, -0.8, -19, '#c89a55', 3.2);
    L.oval(0, -22, 6.5, 6.5, L.radial(-1.5, -24, 8, '#ffe2ad', '#c08b42', '#6f4a1e'));
  });
}

function drawFanNeck() {
  L.path('M 178,894 C 184,856 188,820 188,752 L 226,752 C 224,820 232,856 240,894 Z',
    L.linear(178, 752, 240, 900, '#4e5f5a', '#283a35', '#101d1a'));
  L.path('M 186,892 C 192,856 196,820 196,760 L 202,760 C 201,820 198,856 194,892 Z', 'rgba(180,225,212,0.25)');
  L.rect(180, 882, 62, 13, L.linear(180, 882, 242, 895, '#e0b46a', '#a8763a', '#6d4a20'), null, 0, 6);
  L.rect(180, 746, 54, 12, L.linear(180, 746, 234, 758, '#e0b46a', '#a8763a', '#6d4a20'), null, 0, 6);
}

function drawFanMotor() {
  // задняя крышка
  L.oval(106, 690, 26, 54, L.linear(80, 636, 132, 744, '#2c5b53', '#16332e'));
  L.oval(106, 690, 26, 54, null, '#a9793a', 3);
  // корпус-капсула
  const pill = new Path2D();
  pill.roundRect(86, 634, 150, 112, 56);
  L.path(pill, L.linear(0, 634, 0, 746, '#3d7b70', '#235048', '#102a26'), 'rgba(8,20,18,0.8)', 2.5);
  // латунная лента и блик, подрезанные силуэтом
  L.clip(pill, () => {
    L.rect(112, 634, 12, 112, L.linear(0, 634, 0, 746, 'rgba(230,180,105,0.9)', 'rgba(160,108,52,0.9)', 'rgba(90,58,25,0.9)'));
    L.rect(100, 640, 130, 24, L.linear(0, 640, 0, 664, 'rgba(200,245,228,0.34)', 'rgba(200,245,228,0)'), null, 0, 12);
    L.path('M 100,730 L 220,730 C 210,746 190,749 170,749 L 130,749 C 116,748 104,742 100,730 Z', 'rgba(4,14,12,0.35)');
  });
  // вентиляционные прорези
  for (let i = 0; i < 4; i++) {
    L.rect(134 + i * 13, 656, 6, 68, 'rgba(5,16,14,0.55)', null, 0, 3);
    L.rect(140 + i * 13, 656, 1.5, 68, 'rgba(170,220,205,0.20)');
  }
}

function drawFanBlades(spin, w) {
  const c = L.ctx;
  const B = 'M 16,-10 C 36,-46 88,-60 126,-48 C 148,-41 156,-14 142,8 C 128,28 84,36 46,26 C 24,20 12,8 16,-10 Z';
  const RIB = 'M 26,-4 C 62,-18 104,-16 138,-6';
  const EDGE = 'M 30,-38 C 62,-54 100,-52 126,-44';
  const sweep = Math.min(1.05, w * 0.052);
  const copies = sweep > 0.035 ? Math.min(14, Math.ceil(sweep / 0.042) + 1) : 1;
  const blurAmt = clamp01((sweep - 0.03) / 0.5);
  c.save();
  c.translate(HUBX, HUBY);
  c.scale(GRX / GRY, 1); // ракурс 3/4: диск сжат по горизонтали
  if (blurAmt > 0) {
    const g = c.createRadialGradient(0, 0, 20, 0, 0, 152);
    g.addColorStop(0, 'rgba(220,175,105,' + (0.16 * blurAmt) + ')');
    g.addColorStop(0.55, 'rgba(225,180,110,' + (0.22 * blurAmt) + ')');
    g.addColorStop(1, 'rgba(230,185,115,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 152, 0, Math.PI * 2);
    c.fill();
  }
  const ga = copies === 1 ? 1 : L.mix(0.52, 0.24, clamp01((sweep - 0.03) / 0.45));
  for (let k = 0; k < copies; k++) {
    const a = spin - sweep * (k / copies);
    c.save();
    c.rotate(a);
    c.globalAlpha *= ga;
    for (let i = 0; i < 4; i++) {
      c.save();
      c.rotate(i * Math.PI / 2);
      const g = c.createLinearGradient(18, 0, 150, 0);
      g.addColorStop(0, '#5b3f20');
      g.addColorStop(0.45, '#b3874a');
      g.addColorStop(0.8, '#d9b271');
      g.addColorStop(1, '#e8c789');
      L.path(B, g, 'rgba(46,29,12,0.55)', 1.6);
      L.path(RIB, null, 'rgba(70,45,18,0.35)', 1.6);
      L.path(EDGE, null, 'rgba(255,235,190,0.35)', 2);
      c.restore();
    }
    c.restore();
  }
  c.restore();
}

function drawFanGuard() {
  const c = L.ctx;
  const rings = [
    [GRX, GRY, 7, '#b4853f'],
    [GRX, GRY, 2.2, 'rgba(255,226,170,0.8)'],
    [GRX * 0.72, GRY * 0.72, 2.4, 'rgba(226,188,120,0.62)'],
    [GRX * 0.46, GRY * 0.46, 2, 'rgba(226,188,120,0.55)'],
    [GRX * 0.2, GRY * 0.2, 1.8, 'rgba(226,188,120,0.5)']
  ];
  for (const [rx, ry, lw, col] of rings) {
    c.save();
    c.beginPath();
    c.ellipse(HUBX, HUBY, rx, ry, 0, 0, Math.PI * 2);
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
    c.restore();
  }
  // спицы
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.19;
    L.line(
      HUBX + GRX * 0.28 * Math.cos(a), HUBY + GRY * 0.28 * Math.sin(a),
      HUBX + GRX * 0.995 * Math.cos(a), HUBY + GRY * 0.995 * Math.sin(a),
      'rgba(228,193,128,0.42)', 1.5
    );
  }
  // блик дуги и тёмный контур
  c.save();
  c.beginPath();
  c.ellipse(HUBX, HUBY, GRX - 1, GRY - 1, 0, Math.PI * 1.08, Math.PI * 1.42);
  c.strokeStyle = 'rgba(255,244,214,0.75)';
  c.lineWidth = 3;
  c.stroke();
  c.restore();
  c.save();
  c.beginPath();
  c.ellipse(HUBX, HUBY, GRX + 3, GRY + 3, 0, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(30,20,10,0.5)';
  c.lineWidth = 1.5;
  c.stroke();
  c.restore();
}

function drawFanHub() {
  L.oval(HUBX, HUBY, 27, 39, L.radial(HUBX - 7, HUBY - 10, 54, '#f7e0b4', '#c99a55', '#7c5727'));
  L.oval(HUBX, HUBY, 27, 39, null, 'rgba(40,26,12,0.6)', 2);
  L.oval(HUBX + 6, HUBY + 9, 13, 19, 'rgba(70,45,18,0.32)');
  L.oval(HUBX - 8, HUBY - 12, 8, 12, 'rgba(255,248,225,0.5)');
}

function drawFan(t) {
  const spin = angleAt(t), w = omega(t);
  const swOn = smooth((t - T_ON) / 0.10) * (1 - smooth((t - T_OFF) / 0.12));
  const hum = smooth((t - T_ON) / 0.3) * (1 - smooth((t - T_OFF) / 0.6));
  const pulseOn = t > T_ON ? Math.exp(-(t - T_ON) * 5.5) : 0;
  const pulseOff = t > T_OFF ? Math.exp(-(t - T_OFF) * 3.5) : 0;
  const amp = hum * 0.45 + pulseOn * 1.5 + pulseOff * 0.7;
  const dx = amp * Math.sin(t * 67 + 0.8);
  const dy = amp * 0.55 * Math.sin(t * 83 + 2.1);
  const tilt = hum * 0.22 * Math.sin(t * 71 + 0.3) + pulseOn * 1.2 * Math.sin((t - T_ON) * 34) + pulseOff * 0.5 * Math.sin((t - T_OFF) * 30);
  const flash = 0.55 * Math.exp(-Math.pow((t - T_ON) * 15, 2)) + 0.35 * Math.exp(-Math.pow((t - T_OFF) * 13, 2));

  // тени на столешнице
  glow(232, 938, 128, 20, [[0, 'rgba(0,0,0,0.5)'], [0.65, 'rgba(0,0,0,0.25)'], [1, 'rgba(0,0,0,0)']]);
  glow(350, 934, 175, 22, [[0, 'rgba(0,0,0,0.28)'], [1, 'rgba(0,0,0,0)']]);

  L.group({ x: 210 + dx, y: 941 + dy, turn: tilt, ax: 210, ay: 941 }, () => {
    drawFanBase(swOn, flash);
    drawFanNeck();
    drawFanMotor();
    drawFanBlades(spin, w);
    drawFanGuard();
    drawFanHub();
  });
}

// ---------------------------------------------------------------- кораблик

function boatX(t) {
  return L.key(t, [0, 414, 1.3, 414, 1.72, 419, 2.2, 446, 2.75, 492, 3.35, 532, 3.8, 551, 4.35, 565, 4.9, 571, 5.35, 573.5, 5.75, 574, 8, 574]);
}

function boatY(t) {
  const W = windAt(t);
  return 925 - 9 * W - 1.6 * W * L.noise('bob', t * 3.2);
}

function boatRot(t) {
  const W = windAt(t);
  let r = L.noise('rockA', t * 2.1) * 2.4 * W + L.noise('rockB', t * 3.7) * 1.2 * W;
  r += -1.2 * W; // поток слегка задирает нос
  const a1 = t - 4.35;
  if (a1 > 0) r += 2.3 * L.spring(a1, 38, 3.4);   // клевок вперёд и затухающие качели
  const a2 = t - 6.05;
  if (a2 > 0) r += 0.85 * L.spring(a2, 34, 3.6);  // поздний микро-кивок у края
  return r;
}

function drawBoatShadows(t) {
  const bx = boatX(t), by = 925, lift = 925 - boatY(t);
  L.clip(TOP_D, () => {
    const a = 1 - lift / 26;
    glow(bx + 4, by + 5, 80, 13, [
      [0, 'rgba(10,6,4,' + (0.5 * a) + ')'],
      [0.6, 'rgba(10,6,4,' + (0.22 * a) + ')'],
      [1, 'rgba(10,6,4,0)']
    ]);
    glow(bx + 22 * lift / 9, by + 8, 96, 12, [
      [0, 'rgba(10,6,4,' + (0.18 * a) + ')'],
      [1, 'rgba(10,6,4,0)']
    ]);
  });
}

function drawBoat(t) {
  const bx = boatX(t), by = boatY(t), rot = boatRot(t);
  const HULL = 'M -70,-38 C -56,-28 -38,-22 -22,-22 L 22,-22 C 38,-22 56,-28 70,-38 C 58,-20 46,-6 30,-1 Q 24,0 18,0 L -18,0 Q -24,0 -30,-1 C -46,-6 -58,-20 -70,-38 Z';
  L.group({ x: bx, y: by, turn: rot }, () => {
    // корпус
    L.path(HULL, L.linear(0, -40, 0, 2, '#f7efdc', '#e3d6ba', '#c7b48e'));
    L.path('M 0,-22 L 70,-38 C 58,-20 46,-6 30,-1 Q 24,0 18,0 L 0,0 Z', 'rgba(120,92,55,0.16)');
    L.path('M -66,-36 C -54,-26 -38,-20 -22,-20 L -22,-17 C -40,-17 -56,-24 -68,-36 Z', 'rgba(255,255,248,0.55)');
    L.path('M -30,-22 C -20,-14 20,-14 30,-22 L 22,-22 C 12,-17 -12,-17 -22,-22 Z', 'rgba(70,50,25,0.18)');
    L.path(HULL, L.material('rgba(0,0,0,0)', 0.14, 'paper'));
    // парус
    L.path('M 0,-92 L -37,-22 L 0,-22 Z', L.linear(-30, -80, 0, -22, '#fbf5e4', '#ece1c7'));
    L.path('M 0,-92 L 37,-22 L 0,-22 Z', L.linear(0, -80, 34, -24, '#e7dcc1', '#c9b795'));
    L.path('M 0,-92 L -37,-22 L 37,-22 Z', L.material('rgba(0,0,0,0)', 0.16, 'paper'));
    // сгибы и контуры
    L.line(0, -92, 0, -22, 'rgba(120,95,58,0.35)', 1.4);
    L.path('M 0,-92 L -37,-22', null, 'rgba(255,255,250,0.5)', 1.2);
    L.line(-70, -38, -26, -2, 'rgba(115,90,55,0.35)', 1.3);
    L.line(70, -38, 26, -2, 'rgba(100,78,46,0.35)', 1.3);
    L.line(0, -22, 0, 0, 'rgba(115,90,55,0.3)', 1.3);
    L.path(HULL, null, 'rgba(110,88,56,0.4)', 1.2);
    L.path('M 0,-92 L -37,-22 L 37,-22 Z', null, 'rgba(110,88,56,0.4)', 1.2);
  });
}

// ---------------------------------------------------------------- ветер и пыль

function drawWind(t) {
  const W = windAt(t);
  if (W <= 0.002) return;
  const c = L.ctx;
  // длинные потоки-ленты с бегущими штрихами
  const ribbons = [
    ['M 338,668 C 424,630 474,592 532,626 S 620,694 704,644', 2.6, 0.30, 18],
    ['M 340,726 C 436,702 500,662 568,692 S 662,744 764,702', 2.2, 0.26, 24],
    ['M 344,678 C 432,690 502,722 568,718 S 652,692 724,728', 1.8, 0.2, 30]
  ];
  for (let i = 0; i < ribbons.length; i++) {
    const [d, wd, al, ph] = ribbons[i];
    c.save();
    c.translate(0, Math.sin(t * 2.3 + ph) * 3.5);
    L.path(d, null, 'rgba(255,237,206,' + (al * 0.4 * W) + ')', wd);
    c.setLineDash([64, 58]);
    c.lineDashOffset = -t * 250 - i * 40;
    L.path(d, null, 'rgba(255,244,222,' + (al * W) + ')', wd + 0.4);
    c.restore();
  }
  // летящие штрихи
  for (let i = 0; i < 22; i++) {
    const r1 = L.random('ws' + i), r2 = L.random('wsp' + i), r3 = L.random('wsw' + i), r4 = L.random('wsl' + i);
    const speed = 0.42 + r2 * 0.4;
    const p = (r1 + t * speed) % 1;
    const o = r3 * 2 - 1;
    const yAt = pp => HUBY + o * (120 + 180 * pp) + Math.sin(pp * 4.5 + i * 1.3) * 10;
    const x = 326 + p * 510;
    const len = (34 + 90 * r4) * W * (0.4 + 0.6 * Math.sin(Math.PI * p));
    const a = W * 0.44 * Math.pow(Math.sin(Math.PI * p), 0.7) * (0.5 + 0.5 * r2);
    const y = yAt(p), yl = yAt(p - len / 510);
    if (x - len < 310) continue;
    c.save();
    c.strokeStyle = 'rgba(255,238,208,' + a + ')';
    c.lineWidth = 1.4 + r4 * 1.6;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x - len * 0.5, y + (yl - y) * 0.35 + Math.sin(i) * 4, x - len, yl);
    c.stroke();
    c.restore();
  }
  // светящиеся пылинки в потоке
  for (let i = 0; i < 16; i++) {
    const r1 = L.random('wd' + i), r2 = L.random('wdp' + i), r3 = L.random('wdy' + i);
    const p = (r1 + t * (0.5 + r2 * 0.45)) % 1;
    const x = 330 + p * 520;
    const o = r3 * 2 - 1;
    const y = HUBY + o * (115 + 185 * p) + Math.sin(p * 5 + i) * 8;
    const a = W * 0.55 * Math.pow(Math.sin(Math.PI * p), 0.8);
    const rad = 1.2 + r2 * 1.8;
    glow(x, y, rad * 4, rad * 4, [
      [0, 'rgba(255,240,210,' + a + ')'],
      [0.4, 'rgba(255,235,200,' + (a * 0.5) + ')'],
      [1, 'rgba(255,230,190,0)']
    ]);
    L.oval(x, y, rad, rad, 'rgba(255,244,220,' + Math.min(0.9, a * 1.5) + ')');
  }
}

function drawDust(t) {
  const drift = windIntAt(t);
  for (let i = 0; i < 30; i++) {
    const r1 = L.random('d' + i), r2 = L.random('dp' + i), r3 = L.random('dr' + i), r4 = L.random('ds' + i);
    let x = 40 + r1 * 660 + Math.sin(t * (0.2 + r3 * 0.25) + i) * 14;
    const y = 80 + r2 * 1000 + Math.cos(t * (0.16 + r4 * 0.2) + i * 1.7) * 12;
    if (y > 540 && y < 880 && x > 330) x += drift * (26 + r4 * 36) * (0.6 + 0.4 * r1);
    const a = (0.05 + r4 * 0.16) * (0.6 + 0.4 * Math.sin(t * 1.3 + i));
    const rad = 0.8 + r3 * 1.6;
    L.oval(x, y, rad, rad, 'rgba(255,238,205,' + a + ')');
  }
}

// ---------------------------------------------------------------- кадр

function draw(t, L) {
  t = Math.max(0, Math.min(DUR, t));
  // камера: лёгкое приближение, затем наезд на край стола
  const k1 = L.ease(0, 5.25, t), k2 = L.ease(5.3, 7.85, t);
  const zoom = L.mix(L.mix(1, 1.02, k1), 1.08, k2);
  const cx = L.mix(L.mix(360, 372, k1), 466, k2);
  const cy = L.mix(L.mix(640, 658, k1), 860, k2);
  L.camera(cx, cy, zoom, () => {
    drawWall(t);
    drawClock(t);
    drawDepth(t);
    drawTable(t);
    drawFan(t);
    drawBoatShadows(t);
    drawBoat(t);
    drawWind(t);
    drawDust(t);
  });
  L.rect(0, 0, L.W, L.H, L.radial(360, 640, 760, 'rgba(8,5,4,0)', 'rgba(8,5,4,0)', 'rgba(8,5,4,0.55)'));
}
