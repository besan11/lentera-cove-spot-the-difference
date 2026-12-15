// The cove painter: one procedural scene, drawn twice.
// drawScene(ctx, level, lies, t) renders the whole harbour; `lies` is the
// set of active difference ids for the right-hand panel (empty = truth).
// Everything is vector shapes on canvas — no images, no network.

import { SCENE_W, SCENE_H } from './levels.js';

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2, stroke, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawSky(ctx, level, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, 330);
  level.sky.forEach((c, i) => grad.addColorStop(i / (level.sky.length - 1), c));
  rect(ctx, 0, 0, SCENE_W, SCENE_H, grad);

  const rand = rng(1234);
  for (let i = 0; i < level.stars; i++) {
    const x = rand() * SCENE_W;
    const y = rand() * 230;
    const tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
    circle(ctx, x, y, 1 + rand() * 1.6, `rgba(255,250,220,${0.35 + 0.6 * tw})`);
  }

  const sun = level.sun;
  const halo = ctx.createRadialGradient(sun.x, sun.y, sun.r * 0.4, sun.x, sun.y, sun.r * 3.4);
  halo.addColorStop(0, level.night > 0.8 ? 'rgba(220,228,255,0.35)' : 'rgba(255,190,90,0.55)');
  halo.addColorStop(1, 'rgba(255,190,90,0)');
  circle(ctx, sun.x, sun.y, sun.r * 3.4, halo);
  circle(ctx, sun.x, sun.y, sun.r, sun.color);
  if (sun.moon) {
    circle(ctx, sun.x - 11, sun.y - 7, sun.r * 0.82, level.sky[1]);
    circle(ctx, sun.x + 9, sun.y + 8, 4.5, 'rgba(190,190,170,0.8)');
    circle(ctx, sun.x + 15, sun.y - 4, 3, 'rgba(190,190,170,0.8)');
  }

  // Drifting clouds, tinted by the hour.
  const cloudFill = level.night > 0.8 ? 'rgba(38,44,92,0.9)' : level.night > 0.2 ? 'rgba(255,190,170,0.85)' : 'rgba(255,255,255,0.92)';
  const clouds = [[90, 92, 1], [262, 58, 0.75], [478, 128, 0.9], [356, 150, 0.6], [150, 176, 0.55]];
  for (const [cx, cy, s] of clouds) {
    const drift = Math.sin(t * 0.12 + cx) * 5;
    ctx.fillStyle = cloudFill;
    for (const [dx, dy, r] of [[-34, 6, 20], [-8, -6, 27], [20, -2, 23], [42, 7, 16]]) {
      ctx.beginPath();
      ctx.arc(cx + drift + dx * s, cy + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
    roundRect(ctx, cx + drift - 48 * s, cy + 2 * s, 102 * s, 17 * s, 8 * s, cloudFill);
  }
}

function drawBird(ctx, x, y, s, flap, color) {
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y + Math.sin(flap) * 4 * s);
  ctx.quadraticCurveTo(x - 4 * s, y - 7 * s, x, y);
  ctx.quadraticCurveTo(x + 4 * s, y - 7 * s, x + 13 * s, y + Math.cos(flap) * 4 * s);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawBirds(ctx, level, lies, t) {
  const color = level.night > 0.8 ? '#aebdf5' : '#33204d';
  const flock = [[268, 92, 1], [302, 78, 0.85], [316, 104, 0.7], [238, 112, 0.65]];
  flock.forEach(([x, y, s], i) => {
    drawBird(ctx, x + Math.sin(t * 0.7 + i) * 4, y + Math.cos(t * 0.9 + i * 2) * 3, s, t * 6 + i * 1.3, color);
  });
  if (lies.has('bird')) drawBird(ctx, 340, 72, 0.95, t * 6 + 4, color);
}

function drawHills(ctx, level) {
  poly(ctx, [[0, 300], [70, 238], [150, 272], [238, 224], [330, 268], [420, 232], [510, 272], [600, 240], [600, 340], [0, 340]], level.hillsFar);
  poly(ctx, [[0, 330], [90, 282], [190, 314], [300, 278], [410, 316], [510, 288], [600, 320], [600, 360], [0, 360]], level.hills);
  // Pine silhouettes on the far ridge.
  const rand = rng(77);
  ctx.fillStyle = level.hills;
  for (let i = 0; i < 26; i++) {
    const x = 8 + rand() * 584;
    const y = 262 + rand() * 46;
    const h = 15 + rand() * 15;
    poly(ctx, [[x, y - h], [x - h * 0.32, y], [x + h * 0.32, y]], level.hills);
    rect(ctx, x - 1.4, y, 2.8, 5, level.hills);
  }
}

function drawClockTower(ctx, level, lies, t) {
  const stone = level.night > 0.8 ? '#3d4470' : '#e8d9b8';
  const stoneDark = level.night > 0.8 ? '#2c3257' : '#cbb488';
  const roof = level.night > 0.8 ? '#232a4d' : '#b84a39';
  rect(ctx, 120, 108, 60, 196, stone);
  rect(ctx, 120, 108, 14, 196, stoneDark);
  for (let y = 128; y < 296; y += 26) line(ctx, 122, y, 178, y, 'rgba(90,70,40,0.25)', 2);
  roundRect(ctx, 138, 238, 24, 40, 11, level.night > 0.2 ? '#ffd98a' : '#7a5a34');
  line(ctx, 150, 238, 150, 278, 'rgba(90,70,40,0.6)', 2.5);
  poly(ctx, [[110, 112], [150, 60], [190, 112]], roof);
  poly(ctx, [[110, 112], [150, 60], [150, 112]], 'rgba(0,0,0,0.16)');
  // Flag on the spire — difference: colour.
  line(ctx, 150, 62, 150, 34, '#5a4632', 3.5);
  const wave = Math.sin(t * 5) * 3;
  poly(ctx, [[150, 34], [182, 41 + wave], [150, 52]], lies.has('flag') ? '#19b8a6' : '#ff5d47');
  circle(ctx, 150, 32, 4, '#ffb340');
  // Clock face — difference: the time.
  circle(ctx, 150, 140, 30, '#5a4632');
  circle(ctx, 150, 140, 26, '#fff6e5');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(ctx, 150 + Math.sin(a) * 20, 140 - Math.cos(a) * 20, 150 + Math.sin(a) * 24, 140 - Math.cos(a) * 24, '#5a4632', i % 3 === 0 ? 3 : 1.6);
  }
  const hourA = lies.has('clock') ? (9.7 / 12) * Math.PI * 2 : (6.15 / 12) * Math.PI * 2;
  const minA = lies.has('clock') ? (42 / 60) * Math.PI * 2 : (9 / 60) * Math.PI * 2;
  line(ctx, 150, 140, 150 + Math.sin(hourA) * 14, 140 - Math.cos(hourA) * 14, '#33204d', 4.5);
  line(ctx, 150, 140, 150 + Math.sin(minA) * 21, 140 - Math.cos(minA) * 21, '#33204d', 3);
  circle(ctx, 150, 140, 3.4, '#ff5d47');
  // Bell arch under the roof.
  roundRect(ctx, 136, 182, 28, 34, 13, '#33204d');
  circle(ctx, 150, 202, 9, '#ffb340');
  rect(ctx, 146, 190, 8, 6, '#b96a00');
}

function drawLighthouse(ctx, level, lies, t) {
  const rock = level.night > 0.8 ? '#232a4d' : '#6e5a7d';
  poly(ctx, [[472, 330], [492, 288], [544, 288], [566, 330]], rock);
  // Striped tower.
  for (let i = 0; i < 5; i++) {
    const y = 150 + i * 28;
    const w = 30 + i * 3.4;
    poly(ctx, [[516 - w / 2, y], [516 + w / 2, y], [516 + w / 2 + 1.7, y + 28], [516 - w / 2 - 1.7, y + 28]],
      i % 2 === 0 ? (level.night > 0.8 ? '#d8d2e8' : '#fff6e5') : '#e84a39');
  }
  roundRect(ctx, 507, 232, 18, 30, 8, level.night > 0.2 ? '#ffd98a' : '#5a4632');
  // Lamp room — difference: lamp colour.
  rect(ctx, 496, 128, 40, 8, '#33204d');
  const lampColor = lies.has('lamp') ? '#3dff8e' : '#ffe9a8';
  const glow = ctx.createRadialGradient(516, 118, 4, 516, 118, 62);
  glow.addColorStop(0, lies.has('lamp') ? 'rgba(61,255,142,0.75)' : `rgba(255,220,140,${0.35 + level.glow * 0.45})`);
  glow.addColorStop(1, 'rgba(255,220,140,0)');
  circle(ctx, 516, 118, 62, glow);
  roundRect(ctx, 500, 102, 32, 27, 4, lampColor);
  line(ctx, 510, 102, 510, 129, '#33204d', 3);
  line(ctx, 522, 102, 522, 129, '#33204d', 3);
  poly(ctx, [[494, 104], [516, 82], [538, 104]], '#33204d');
  circle(ctx, 516, 80, 4, '#ffb340');
  // Rotating beam at dusk and night.
  if (level.glow > 0.3) {
    const a = Math.sin(t * 0.55) * 0.5 + 2.75;
    ctx.save();
    ctx.globalAlpha = 0.16 + level.glow * 0.14;
    poly(ctx, [[516, 118],
      [516 + Math.cos(a - 0.09) * 300, 118 + Math.sin(a - 0.09) * 300],
      [516 + Math.cos(a + 0.09) * 300, 118 + Math.sin(a + 0.09) * 300]],
      lies.has('lamp') ? '#3dff8e' : '#ffe9a8');
    ctx.restore();
  }
}

function drawHouse(ctx, level, x, w, wall, roofColor, opts = {}) {
  const top = 300;
  const base = 402;
  rect(ctx, x, top, w, base - top, wall);
  rect(ctx, x, top, 10, base - top, 'rgba(0,0,0,0.13)');
  poly(ctx, [[x - 8, top + 4], [x + w / 2, top - 40], [x + w + 8, top + 4]], roofColor);
  poly(ctx, [[x - 8, top + 4], [x + w / 2, top - 40], [x + w / 2, top + 4]], 'rgba(255,255,255,0.14)');
  // Roof tiles.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 8, top + 4);
  ctx.lineTo(x + w / 2, top - 40);
  ctx.lineTo(x + w + 8, top + 4);
  ctx.closePath();
  ctx.clip();
  for (let ty = top - 34; ty < top + 6; ty += 9) line(ctx, x - 10, ty, x + w + 10, ty, 'rgba(0,0,0,0.18)', 2);
  ctx.restore();
  if (opts.chimney) {
    rect(ctx, x + w - 34, top - 52, 17, 34, '#9a6a52');
    rect(ctx, x + w - 37, top - 56, 23, 7, '#7a5040');
  }
  // Door.
  const doorX = x + w / 2 - 13;
  roundRect(ctx, doorX, base - 52, 26, 52, 12, opts.door || '#6e4526');
  circle(ctx, doorX + 19, base - 26, 2.6, '#ffb340');
  // Windows with cross frames and flower boxes.
  for (const wx of [x + 14, x + w - 40]) {
    const lit = opts.litWindows && opts.litWindows.includes(wx);
    roundRect(ctx, wx, top + 22, 26, 30, 4, lit ? '#ffd98a' : (level.night > 0.2 ? '#2c3a66' : '#bfe9fb'));
    line(ctx, wx + 13, top + 22, wx + 13, top + 52, 'rgba(70,45,25,0.8)', 2.5);
    line(ctx, wx, top + 37, wx + 26, top + 37, 'rgba(70,45,25,0.8)', 2.5);
    rect(ctx, wx - 2, top + 52, 30, 7, '#7a5040');
    for (let f = 0; f < 4; f++) circle(ctx, wx + 3 + f * 7, top + 50, 3.4, ['#ff5d47', '#ffb340', '#ff8fb5', '#c084fc'][f]);
  }
}

function drawHouses(ctx, level, lies, t) {
  const dim = level.night > 0.8 ? 0.55 : 1;
  const walls = ['#f2c48d', '#f7e3c3', '#e8a2a2', '#a8d8c8'].map((c) => shade(c, dim));
  const roofs = ['#b84a39', '#7a4a8e', '#2e7d8c', '#c96a2e'].map((c) => shade(c, dim));
  drawHouse(ctx, level, 30, 104, walls[0], roofs[0], { litWindows: [44], door: '#8c3b2e' });
  drawHouse(ctx, level, 196, 96, walls[1], roofs[1], { litWindows: lies.has('window') ? [] : [210, 252] });
  drawHouse(ctx, level, 300, 98, walls[2], roofs[2], { litWindows: [314, 358] });
  drawHouse(ctx, level, 404, 96, walls[3], roofs[3], { litWindows: [418], chimney: true });

  // Curtains in the first house — difference: colour.
  const curtain = lies.has('curtain') ? '#19b8a6' : '#ff5d47';
  poly(ctx, [[44, 322], [57, 322], [52, 352], [44, 352]], curtain);
  poly(ctx, [[70, 322], [57, 322], [62, 352], [70, 352]], curtain);

  // Flower pots by the first door.
  for (const px of [58, 96]) {
    poly(ctx, [[px, 388], [px + 18, 388], [px + 15, 402], [px + 3, 402]], '#b85c38');
    circle(ctx, px + 9, 383, 8, '#3e9e5f');
    circle(ctx, px + 4, 380, 3.6, '#ff8fb5');
    circle(ctx, px + 13, 379, 3.6, '#ffb340');
    circle(ctx, px + 9, 375, 3.6, '#ff5d47');
  }

  // Fish sign on the third house — difference: spelling.
  roundRect(ctx, 306, 336, 88, 30, 6, '#5a3a22');
  roundRect(ctx, 309, 339, 82, 24, 4, '#8c5a34');
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 18px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lies.has('sign') ? 'IKAM' : 'IKAN', 364, 352);
  // Little fish glyph beside the word.
  poly(ctx, [[320, 351], [329, 345], [329, 357]], '#ffd98a');
  circle(ctx, 317, 351, 5, '#ffd98a');

  // Chimney smoke — difference: shape (three round puffs vs one long ribbon).
  const sx = 452;
  const sy = 240;
  if (lies.has('smoke')) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(sx - 26, sy - 16, sx + 22, sy - 30, sx - 8, sy - 52);
    ctx.strokeStyle = 'rgba(240,240,250,0.85)';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    for (let i = 0; i < 3; i++) {
      const drift = Math.sin(t * 1.4 + i * 1.8) * 3;
      circle(ctx, sx + drift + i * 5, sy - 8 - i * 17, 9 + i * 3.5, `rgba(240,240,250,${0.9 - i * 0.2})`);
    }
  }

  // Hanging sign + barrels beside the second house.
  line(ctx, 196, 356, 182, 356, '#5a4632', 4);
  roundRect(ctx, 164, 356, 34, 24, 4, '#7a4a2e');
  circle(ctx, 181, 368, 7, '#ffb340');
  circle(ctx, 181, 368, 3.4, '#8c5a00');
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `rgb(${r},${g},${b})`;
}

function drawLanternString(ctx, level, lies, t) {
  // Two sagging strings of paper lanterns across the street.
  const strings = [
    { x1: 182, y1: 196, x2: 404, y2: 186, sag: 52, n: 7, skipAt: 4 },
    { x1: 404, y1: 186, x2: 560, y2: 210, sag: 40, n: 5, skipAt: -1 },
  ];
  const colors = ['#ff5d47', '#ffb340', '#19b8a6', '#ff8fb5', '#c084fc', '#ffd98a', '#5ec8e8'];
  for (const s of strings) {
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.quadraticCurveTo((s.x1 + s.x2) / 2, Math.max(s.y1, s.y2) + s.sag * 2, s.x2, s.y2);
    ctx.strokeStyle = 'rgba(30,20,50,0.75)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    for (let i = 0; i < s.n; i++) {
      if (lies.has('lantern') && i === s.skipAt) continue;
      const u = (i + 0.5) / s.n;
      const x = (1 - u) * (1 - u) * s.x1 + 2 * (1 - u) * u * ((s.x1 + s.x2) / 2) + u * u * s.x2;
      const y = (1 - u) * (1 - u) * s.y1 + 2 * (1 - u) * u * (Math.max(s.y1, s.y2) + s.sag * 2) + u * u * s.y2;
      const sway = Math.sin(t * 1.8 + i * 1.4 + s.x1) * 2.2;
      const c = colors[(i + (s.x1 > 300 ? 3 : 0)) % colors.length];
      if (level.glow > 0.25) {
        const g = ctx.createRadialGradient(x + sway, y + 12, 2, x + sway, y + 12, 30);
        g.addColorStop(0, hexA(c, 0.5 * level.glow));
        g.addColorStop(1, hexA(c, 0));
        circle(ctx, x + sway, y + 12, 30, g);
      }
      line(ctx, x, y, x + sway, y + 5, 'rgba(30,20,50,0.8)', 2);
      ctx.beginPath();
      ctx.ellipse(x + sway, y + 14, 10.5, 12.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + sway, y + 14, 5.5, 12.5, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      rect(ctx, x + sway - 4, y + 1, 8, 4, '#5a4632');
      line(ctx, x + sway, y + 26, x + sway, y + 33, c, 2.4);
    }
  }
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function drawStalls(ctx, level, lies, t) {
  // Left market stall — difference: awning stripes.
  const stall = (x, awningA, awningB, goods) => {
    rect(ctx, x, 428, 8, 52, '#6e4526');
    rect(ctx, x + 122, 428, 8, 52, '#6e4526');
    rect(ctx, x - 6, 462, 142, 18, '#8c5a34');
    rect(ctx, x - 6, 462, 142, 5, '#a87448');
    // Crates of goods on the counter.
    goods.forEach((c, i) => {
      const gx = x + 8 + i * 34;
      rect(ctx, gx, 446, 30, 17, '#a87448');
      for (let k = 0; k < 5; k++) circle(ctx, gx + 6 + (k % 3) * 9, 444 - Math.floor(k / 3) * 7, 5.6, c);
    });
    // Scalloped awning.
    for (let i = 0; i < 7; i++) {
      const ax = x - 10 + i * 21.5;
      poly(ctx, [[ax, 428], [ax + 21.5, 428], [ax + 16, 402], [ax + 5.5, 402]], i % 2 === 0 ? awningA : awningB);
      ctx.beginPath();
      ctx.arc(ax + 10.75, 428, 10.75, 0, Math.PI);
      ctx.fillStyle = i % 2 === 0 ? awningA : awningB;
      ctx.fill();
    }
    rect(ctx, x - 10, 398, 150, 6, 'rgba(0,0,0,0.18)');
  };
  if (lies.has('awning')) stall(40, '#19b8a6', '#19b8a6', ['#ff8a3c', '#e84a39', '#ffd93c', '#8ed081']);
  else stall(40, '#ff5d47', '#fff6e5', ['#ff8a3c', '#e84a39', '#ffd93c', '#8ed081']);
  stall(196, '#2e7d8c', '#fff6e5', ['#c084fc', '#ff8fb5', '#5ec8e8', '#ffb340']);

  // Spice sacks and a scale between the stalls.
  for (const [sx, c] of [[356, '#e8a13c'], [384, '#c94a39'], [412, '#8ed081']]) {
    poly(ctx, [[sx, 480], [sx + 6, 452], [sx + 20, 452], [sx + 26, 480]], '#cbb488');
    ctx.beginPath();
    ctx.ellipse(sx + 13, 452, 8, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  }
  line(ctx, 452, 480, 452, 446, '#5a4632', 4);
  line(ctx, 428, 450, 476, 450, '#5a4632', 3.5);
  poly(ctx, [[416, 464], [440, 464], [428, 450]], '#ffb340');
  poly(ctx, [[464, 464], [488, 464], [476, 450]], '#ffb340');

  // Beach umbrella over a lemonade cart — difference: colour swap.
  const cartX = 492;
  rect(ctx, cartX, 448, 76, 32, '#fff6e5');
  rect(ctx, cartX, 448, 76, 8, '#19b8a6');
  circle(ctx, cartX + 16, 486, 9, '#33204d');
  circle(ctx, cartX + 60, 486, 9, '#33204d');
  for (let i = 0; i < 4; i++) {
    roundRect(ctx, cartX + 10 + i * 16, 430, 9, 18, 3, ['#ffd93c', '#ff8fb5', '#8ed081', '#5ec8e8'][i]);
  }
  line(ctx, 530, 448, 530, 398, '#6e4526', 4);
  const umbA = lies.has('umbrella') ? '#19b8a6' : '#ff5d47';
  const umbB = lies.has('umbrella') ? '#ff5d47' : '#fff6e5';
  for (let i = 0; i < 6; i++) {
    const a1 = Math.PI + (i / 6) * Math.PI;
    const a2 = Math.PI + ((i + 1) / 6) * Math.PI;
    poly(ctx, [[530, 392],
      [530 + Math.cos(a1) * 62, 404 + Math.sin(a1) * 30],
      [530 + Math.cos(a2) * 62, 404 + Math.sin(a2) * 30]],
      i % 2 === 0 ? umbA : umbB);
  }
  circle(ctx, 530, 390, 4.5, '#ffb340');
}

function drawPeople(ctx, level, t) {
  // Strolling harbour folk: simple, cheerful, always in the same spots.
  const folk = [
    { x: 158, skin: '#c98a5e', coat: '#2e7d8c', hat: '#ffd93c', s: 1 },
    { x: 338, skin: '#8a5a3c', coat: '#c94a39', hat: '#fff6e5', s: 0.92 },
    { x: 468, skin: '#e8b48c', coat: '#7a4a8e', hat: '#19b8a6', s: 1.04 },
  ];
  for (const p of folk) {
    const bob = Math.abs(Math.sin(t * 3.2 + p.x)) * 2.4;
    const y = 470 - bob;
    line(ctx, p.x - 4, y + 22, p.x - 7, y + 40, '#33204d', 6 * p.s);
    line(ctx, p.x + 4, y + 22, p.x + 8, y + 40, '#33204d', 6 * p.s);
    roundRect(ctx, p.x - 10 * p.s, y - 4, 20 * p.s, 29 * p.s, 8, p.coat);
    line(ctx, p.x - 10 * p.s, y + 4, p.x - 17 * p.s, y + 18 + Math.sin(t * 3.2 + p.x) * 3, p.coat, 6 * p.s);
    line(ctx, p.x + 10 * p.s, y + 4, p.x + 17 * p.s, y + 18 - Math.sin(t * 3.2 + p.x) * 3, p.coat, 6 * p.s);
    circle(ctx, p.x, y - 14 * p.s, 9.5 * p.s, p.skin);
    ctx.beginPath();
    ctx.ellipse(p.x, y - 20 * p.s, 14 * p.s, 4.6 * p.s, 0, 0, Math.PI * 2);
    ctx.fillStyle = p.hat;
    ctx.fill();
    roundRect(ctx, p.x - 8 * p.s, y - 29 * p.s, 16 * p.s, 10 * p.s, 4, p.hat);
  }
  // A kid with a kite string near the pier steps.
  const kx = 262;
  const ky = 486;
  circle(ctx, kx, ky - 26, 7.5, '#c98a5e');
  roundRect(ctx, kx - 8, ky - 19, 16, 21, 6, '#ffb340');
  line(ctx, kx - 3, ky + 2, kx - 6, ky + 16, '#33204d', 5);
  line(ctx, kx + 3, ky + 2, kx + 7, ky + 16, '#33204d', 5);
  line(ctx, kx + 8, ky - 12, kx + 52, ky - 96 + Math.sin(t * 2) * 5, 'rgba(255,246,229,0.85)', 1.6);
  const kiteY = ky - 100 + Math.sin(t * 2) * 5;
  poly(ctx, [[kx + 52, kiteY - 17], [kx + 68, kiteY], [kx + 52, kiteY + 21], [kx + 36, kiteY]], '#ff5d47');
  poly(ctx, [[kx + 52, kiteY - 17], [kx + 68, kiteY], [kx + 52, kiteY]], '#ffd93c');
}

function drawPierAndWater(ctx, level, lies, t) {
  // Water band with sun/moon sparkle path.
  const grad = ctx.createLinearGradient(0, 492, 0, SCENE_H);
  grad.addColorStop(0, level.water[0]);
  grad.addColorStop(1, level.water[1]);
  rect(ctx, 0, 492, SCENE_W, SCENE_H - 492, grad);
  const rand = rng(4242);
  for (let i = 0; i < 90; i++) {
    const x = rand() * SCENE_W;
    const y = 498 + rand() * 56;
    const nearSun = Math.max(0, 1 - Math.abs(x - level.sun.x) / 190);
    const w = 6 + rand() * 22;
    const shimmer = 0.25 + 0.55 * nearSun * (0.6 + 0.4 * Math.sin(t * 3 + i * 2.1));
    roundRect(ctx, x, y, w, 2.6, 1.3, hexA(level.sparkle.startsWith('#') ? level.sparkle : '#ffffff', Math.min(0.85, shimmer)));
  }
  // Gentle wave arcs.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const x = 24 + i * 50 + Math.sin(t * 1.6 + i) * 4;
    const y = 508 + (i % 3) * 17;
    ctx.beginPath();
    ctx.arc(x, y, 13, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }

  // Wooden pier deck over the water's top edge.
  rect(ctx, 0, 478, SCENE_W, 16, '#8c5a34');
  rect(ctx, 0, 478, SCENE_W, 4, '#a87448');
  for (let x = 6; x < SCENE_W; x += 34) line(ctx, x, 480, x, 492, 'rgba(70,45,25,0.55)', 2.4);
  for (let x = 26; x < SCENE_W; x += 92) rect(ctx, x, 494, 11, 30, '#6e4526');
  // Rope railing posts.
  for (let x = 18; x < SCENE_W; x += 74) {
    rect(ctx, x, 452, 7, 28, '#6e4526');
    circle(ctx, x + 3.5, 450, 5, '#8c5a34');
  }
  ctx.beginPath();
  for (let x = 21; x <= SCENE_W - 40; x += 74) {
    ctx.moveTo(x, 456);
    ctx.quadraticCurveTo(x + 37, 470, x + 74, 456);
  }
  ctx.strokeStyle = '#d8c49a';
  ctx.lineWidth = 3;
  ctx.stroke();

  drawBoat(ctx, level, lies, 118, 512, 1, t, true);
  drawBoat(ctx, level, lies, 420, 526, 0.78, t + 2, false);
  drawBoat(ctx, level, lies, 548, 508, 0.6, t + 4, false);

  // Harbour buoy — difference: repaint.
  const bob = Math.sin(t * 2.4) * 2.5;
  poly(ctx, [[226, 536 + bob], [250, 536 + bob], [243, 514 + bob], [233, 514 + bob]],
    lies.has('buoy') ? '#19b8a6' : '#e84a39');
  rect(ctx, 230, 524 + bob, 16, 6, '#fff6e5');
  circle(ctx, 238, 510 + bob, 4.5, level.glow > 0.3 ? '#ffe9a8' : '#ffb340');

  // Barrels on the pier — difference: one missing.
  const barrel = (x) => {
    roundRect(ctx, x, 446, 27, 34, 7, '#a87448');
    rect(ctx, x, 454, 27, 4.5, '#5a4632');
    rect(ctx, x, 468, 27, 4.5, '#5a4632');
    ctx.beginPath();
    ctx.ellipse(x + 13.5, 447, 12, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#c99a63';
    ctx.fill();
  };
  barrel(428);
  if (!lies.has('barrels')) barrel(458);
  // Crates and coiled rope.
  rect(ctx, 36, 450, 30, 30, '#b8895a');
  line(ctx, 36, 450, 66, 480, 'rgba(70,45,25,0.6)', 3);
  line(ctx, 66, 450, 36, 480, 'rgba(70,45,25,0.6)', 3);
  ctx.beginPath();
  ctx.arc(96, 472, 13, 0, Math.PI * 2);
  ctx.strokeStyle = '#d8c49a';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(96, 472, 6, 0, Math.PI * 2);
  ctx.stroke();

  // The pier cat — difference: present or gone.
  if (!lies.has('cat')) drawCat(ctx, 318, 478, t);
  // Seagull on the last post.
  drawGull(ctx, 559, 446, t);
}

function drawBoat(ctx, level, lies, x, y, s, t, isHero) {
  const bob = Math.sin(t * 1.9 + x) * 2.6;
  const yy = y + bob;
  // Reflection smudge.
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.ellipse(x, yy + 26 * s, 52 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#0b1836';
  ctx.fill();
  ctx.restore();
  // Hull.
  poly(ctx, [[x - 56 * s, yy], [x + 56 * s, yy], [x + 40 * s, yy + 22 * s], [x - 38 * s, yy + 22 * s]],
    isHero ? '#c94a39' : '#2e7d8c');
  rect(ctx, x - 56 * s, yy - 5 * s, 112 * s, 7 * s, '#6e4526');
  for (let i = 0; i < 4; i++) circle(ctx, x - 34 * s + i * 22 * s, yy + 10 * s, 4.4 * s, '#ffe9a8');
  // Mast and sails.
  line(ctx, x, yy - 4 * s, x, yy - 96 * s, '#6e4526', 4.5 * s);
  const sailFill = level.night > 0.8 ? '#d8d2e8' : '#fff6e5';
  poly(ctx, [[x + 4 * s, yy - 94 * s], [x + 4 * s, yy - 12 * s], [x + 48 * s, yy - 12 * s]], sailFill);
  poly(ctx, [[x - 4 * s, yy - 88 * s], [x - 4 * s, yy - 12 * s], [x - 42 * s, yy - 12 * s]], sailFill);
  // Sail stripe — difference (hero boat only): colour.
  if (isHero) {
    poly(ctx, [[x + 4 * s, yy - 58 * s], [x + 27 * s, yy - 58 * s], [x + 36 * s, yy - 40 * s], [x + 4 * s, yy - 40 * s]],
      lies.has('sail') ? '#7a4a8e' : '#ffb340');
    poly(ctx, [[x - 4 * s, yy - 52 * s], [x - 24 * s, yy - 52 * s], [x - 31 * s, yy - 38 * s], [x - 4 * s, yy - 38 * s]],
      lies.has('sail') ? '#7a4a8e' : '#ffb340');
  } else {
    poly(ctx, [[x + 4 * s, yy - 52 * s], [x + 25 * s, yy - 52 * s], [x + 33 * s, yy - 38 * s], [x + 4 * s, yy - 38 * s]], '#19b8a6');
  }
  // Pennant.
  const wave = Math.sin(t * 6 + x) * 2.4;
  poly(ctx, [[x, yy - 96 * s], [x + 24 * s, yy - 90 * s + wave], [x, yy - 83 * s]], '#ff5d47');
  // Lantern at the stern.
  line(ctx, x - 50 * s, yy - 4 * s, x - 50 * s, yy - 26 * s, '#6e4526', 3 * s);
  if (level.glow > 0.25) {
    const g = ctx.createRadialGradient(x - 50 * s, yy - 30 * s, 2, x - 50 * s, yy - 30 * s, 26 * s);
    g.addColorStop(0, `rgba(255,220,140,${0.65 * level.glow})`);
    g.addColorStop(1, 'rgba(255,220,140,0)');
    circle(ctx, x - 50 * s, yy - 30 * s, 26 * s, g);
  }
  roundRect(ctx, x - 55 * s, yy - 37 * s, 10 * s, 13 * s, 3, '#ffd98a');
}

function drawCat(ctx, x, y, t) {
  const tail = Math.sin(t * 2.6) * 6;
  ctx.beginPath();
  ctx.moveTo(x + 14, y - 6);
  ctx.quadraticCurveTo(x + 30, y - 16, x + 26 + tail, y - 34);
  ctx.strokeStyle = '#33204d';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y - 11, 17, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#44335e';
  ctx.fill();
  circle(ctx, x - 13, y - 22, 10, '#44335e');
  poly(ctx, [[x - 21, y - 28], [x - 19, y - 38], [x - 13, y - 30]], '#44335e');
  poly(ctx, [[x - 12, y - 31], [x - 7, y - 39], [x - 4, y - 29]], '#44335e');
  circle(ctx, x - 16, y - 23, 1.9, '#ffd93c');
  circle(ctx, x - 9, y - 23, 1.9, '#ffd93c');
  line(ctx, x - 24, y - 18, x - 17, y - 19, 'rgba(255,246,229,0.8)', 1.4);
  line(ctx, x - 24, y - 15, x - 17, y - 16, 'rgba(255,246,229,0.8)', 1.4);
  rect(ctx, x - 14, y - 3, 7, 5, '#33204d');
  rect(ctx, x + 5, y - 3, 7, 5, '#33204d');
}

function drawGull(ctx, x, y, t) {
  const preen = Math.sin(t * 1.3) * 2;
  ctx.beginPath();
  ctx.ellipse(x, y - 8, 13, 8, -0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#f4f0e8';
  ctx.fill();
  poly(ctx, [[x + 8, y - 10], [x + 22, y - 4], [x + 9, y - 2]], '#cfd6e4');
  circle(ctx, x - 11, y - 16 + preen, 6.5, '#f4f0e8');
  poly(ctx, [[x - 17, y - 16 + preen], [x - 26, y - 13 + preen], [x - 17, y - 12 + preen]], '#ffb340');
  circle(ctx, x - 12.5, y - 17.5 + preen, 1.5, '#33204d');
  line(ctx, x - 2, y - 1, x - 2, y + 5, '#ffb340', 2.4);
  line(ctx, x + 4, y - 1, x + 4, y + 5, '#ffb340', 2.4);
}

function drawForeground(ctx, level) {
  // Street band the stalls and folk stand on.
  rect(ctx, 0, 402, SCENE_W, 78, level.night > 0.8 ? '#2c3257' : '#d8b48c');
  const rand = rng(99);
  ctx.fillStyle = 'rgba(90,70,40,0.18)';
  for (let i = 0; i < 60; i++) {
    ctx.beginPath();
    ctx.ellipse(rand() * SCENE_W, 406 + rand() * 70, 9 + rand() * 12, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  rect(ctx, 0, 402, SCENE_W, 5, 'rgba(0,0,0,0.16)');
  // Potted palms framing the street.
  for (const px of [8, 584]) {
    poly(ctx, [[px - 8, 480], [px + 10, 480], [px + 6, 452], [px - 4, 452]], '#b85c38');
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.08 + i * 0.17);
      ctx.beginPath();
      ctx.moveTo(px + 1, 452);
      ctx.quadraticCurveTo(px + 1 + Math.cos(a) * 30, 452 - Math.sin(a) * 42,
        px + 1 + Math.cos(a) * 46, 452 - Math.sin(a) * 30 + 12);
      ctx.strokeStyle = level.night > 0.8 ? '#1f5c46' : '#2e9e6e';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
}

export function drawScene(ctx, level, lies, t) {
  ctx.clearRect(0, 0, SCENE_W, SCENE_H);
  drawSky(ctx, level, t);
  drawBirds(ctx, level, lies, t);
  drawHills(ctx, level);
  drawClockTower(ctx, level, lies, t);
  drawLighthouse(ctx, level, lies, t);
  drawHouses(ctx, level, lies, t);
  drawLanternString(ctx, level, lies, t);
  drawForeground(ctx, level);
  drawStalls(ctx, level, lies, t);
  drawPeople(ctx, level, t);
  drawPierAndWater(ctx, level, lies, t);
  // Soft vignette so both panels feel like one painted postcard.
  const v = ctx.createRadialGradient(300, 270, 240, 300, 280, 470);
  v.addColorStop(0, 'rgba(20,10,40,0)');
  v.addColorStop(1, 'rgba(20,10,40,0.20)');
  rect(ctx, 0, 0, SCENE_W, SCENE_H, v);
}
