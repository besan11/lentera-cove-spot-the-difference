// Game state and rules for Lentera Cove: find every planted difference
// before the clock runs out. Clicks land on either panel; markers bloom
// on both. Wrong clicks cost time and break the streak.

import { LEVELS, DIFFICULTIES, differencesFor, SCENE_W, SCENE_H } from './levels.js';
import { drawScene } from './painter.js';
import * as sfx from './audio.js';

const $ = (id) => document.getElementById(id);

export class LenteraCove {
  constructor() {
    this.leftCanvas = $('panel-left');
    this.rightCanvas = $('panel-right');
    this.leftCtx = this.leftCanvas.getContext('2d');
    this.rightCtx = this.rightCanvas.getContext('2d');
    this.sceneCanvas = document.createElement('canvas');
    this.sceneCanvas.width = SCENE_W;
    this.sceneCanvas.height = SCENE_H;
    this.sceneCtx = this.sceneCanvas.getContext('2d');

    this.difficultyKey = 'classic';
    this.levelIndex = 0;
    this.totalScore = 0;
    this.zoom = false;
    this.mouse = null; // {panel, x, y} in scene coordinates
    this.ring = { panel: 'right', x: 300, y: 280 }; // keyboard cursor
    this.ringVisible = false;
    this.lastTickSecond = -1;
    this.frozenTime = null; // screenshot staging pins the animation clock

    this.bindInput();
    this.startLevel(0, true);
    this.frame = this.frame.bind(this);
    requestAnimationFrame(this.frame);
  }

  // ---------------------------------------------------------- level flow
  startLevel(index, freshRun = false) {
    this.levelIndex = ((index % LEVELS.length) + LEVELS.length) % LEVELS.length;
    const diff = DIFFICULTIES[this.difficultyKey];
    this.level = LEVELS[this.levelIndex];
    this.diffs = differencesFor(this.levelIndex, this.difficultyKey);
    this.found = new Set();
    this.foundOrder = [];
    this.hintsLeft = diff.hints;
    this.hintTarget = null;
    this.hintUntil = 0;
    this.streak = 0;
    this.wrong = 0;
    this.score = freshRun ? 0 : this.score;
    if (freshRun) this.totalScore = 0;
    this.secondsLeft = diff.seconds;
    this.elapsed = 0;
    this.playing = true;
    this.paused = false;
    this.finished = false;
    this.marks = []; // transient wrong-click crosses {panel,x,y,until}
    this.sparks = []; // celebration particles on a find
    this.popups = []; // floating score text
    $('overlay').hidden = true;
    $('btn-pause').textContent = 'Pause ';
    this.say(`${this.level.name}: ${this.level.blurb} ${this.diffs.length} lies are hiding.`);
    this.syncHud();
  }

  setDifficulty(key) {
    if (!DIFFICULTIES[key]) return;
    this.difficultyKey = key;
    document.querySelectorAll('#difficulty button').forEach((b) => {
      b.classList.toggle('active', b.dataset.diff === key);
    });
    this.startLevel(this.levelIndex, true);
  }

  get remaining() {
    return this.diffs.length - this.found.size;
  }

  // -------------------------------------------------------------- input
  bindInput() {
    for (const [canvas, panel] of [[this.leftCanvas, 'left'], [this.rightCanvas, 'right']]) {
      canvas.addEventListener('pointermove', (e) => {
        this.mouse = { panel, ...this.toScene(canvas, e) };
      });
      canvas.addEventListener('pointerleave', () => { this.mouse = null; });
      canvas.addEventListener('click', (e) => {
        const p = this.toScene(canvas, e);
        this.ring = { panel, x: p.x, y: p.y };
        this.guess(panel, p.x, p.y);
      });
    }
    $('btn-hint').addEventListener('click', () => this.useHint());
    $('btn-zoom').addEventListener('click', () => this.toggleZoom());
    $('btn-pause').addEventListener('click', () => this.togglePause());
    $('btn-restart').addEventListener('click', () => this.startLevel(this.levelIndex, true));
    $('btn-sound').addEventListener('click', () => this.toggleSound());
    $('overlay-btn').addEventListener('click', () => {
      if (this.finished && this.won) this.startLevel(this.levelIndex + 1);
      else this.startLevel(this.levelIndex, true);
    });
    document.querySelectorAll('#difficulty button').forEach((b) => {
      b.addEventListener('click', () => this.setDifficulty(b.dataset.diff));
    });
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  toScene(canvas, e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * SCENE_W,
      y: ((e.clientY - rect.top) / rect.height) * SCENE_H,
    };
  }

  onKey(e) {
    const step = e.shiftKey ? 26 : 11;
    const moves = {
      ArrowLeft: [-step, 0], ArrowRight: [step, 0],
      ArrowUp: [0, -step], ArrowDown: [0, step],
    };
    if (moves[e.key]) {
      e.preventDefault();
      this.ringVisible = true;
      this.ring.x = Math.max(8, Math.min(SCENE_W - 8, this.ring.x + moves[e.key][0]));
      this.ring.y = Math.max(8, Math.min(SCENE_H - 8, this.ring.y + moves[e.key][1]));
      return;
    }
    switch (e.key.toLowerCase()) {
      case 'enter':
      case ' ':
        e.preventDefault();
        this.ringVisible = true;
        this.guess(this.ring.panel, this.ring.x, this.ring.y);
        break;
      case 'tab':
        e.preventDefault();
        this.ring.panel = this.ring.panel === 'left' ? 'right' : 'left';
        this.ringVisible = true;
        (this.ring.panel === 'left' ? this.leftCanvas : this.rightCanvas).focus();
        break;
      case 'h': this.useHint(); break;
      case 'z': this.toggleZoom(); break;
      case 'p': this.togglePause(); break;
      case 'r': this.startLevel(this.levelIndex, true); break;
      case 'm': this.toggleSound(); break;
      case '1': this.setDifficulty('casual'); break;
      case '2': this.setDifficulty('classic'); break;
      case '3': this.setDifficulty('expert'); break;
      default: break;
    }
  }

  // -------------------------------------------------------------- rules
  guess(panel, x, y) {
    if (!this.playing || this.paused || this.finished) return;
    const scale = DIFFICULTIES[this.difficultyKey].radiusScale;
    const hit = this.diffs.find((d) => !this.found.has(d.id)
      && Math.hypot(d.x - x, d.y - y) <= d.r * scale);
    if (hit) this.onFound(hit);
    else this.onWrong(panel, x, y);
  }

  onFound(diff) {
    this.found.add(diff.id);
    this.foundOrder.push(diff);
    this.streak += 1;
    const points = 150 + Math.min(this.streak - 1, 9) * 50;
    this.score += points;
    this.hintTarget = null;
    sfx.soundFind(this.streak);
    this.popups.push({ x: diff.x, y: diff.y - 34, text: `+${points}`, until: performance.now() + 1300 });
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      this.sparks.push({
        x: diff.x, y: diff.y,
        vx: Math.cos(a) * (46 + (i % 5) * 17),
        vy: Math.sin(a) * (46 + (i % 5) * 17) - 26,
        born: performance.now(),
        color: ['#ffb340', '#19b8a6', '#ff5d47', '#ffe9a8'][i % 4],
      });
    }
    if (this.remaining === 0) this.finish(true);
    else this.say(`Found it: ${diff.label.toLowerCase()}! ${this.remaining} still hiding.`);
    this.syncHud();
  }

  onWrong(panel, x, y) {
    const diff = DIFFICULTIES[this.difficultyKey];
    this.wrong += 1;
    this.streak = 0;
    sfx.soundWrong();
    this.marks.push({ panel, x, y, until: performance.now() + 750 });
    const wrap = $(panel === 'left' ? 'wrap-left' : 'wrap-right');
    wrap.classList.remove('shake');
    void wrap.offsetWidth;
    wrap.classList.add('shake');
    if (diff.seconds > 0 && this.wrong > 1) {
      this.secondsLeft = Math.max(0, this.secondsLeft - diff.wrongPenalty);
      this.say(`No lie there — minus ${diff.wrongPenalty} seconds. The cove smirks.`, true);
      if (this.secondsLeft <= 0) this.finish(false);
    } else if (diff.seconds > 0) {
      this.say('No lie there — that miss was free. The next one costs time.', true);
    } else {
      this.say('No lie there. Look again — the small things are the loud ones.', true);
    }
    this.syncHud();
  }

  useHint() {
    if (!this.playing || this.paused || this.finished) return;
    if (this.hintsLeft <= 0) {
      this.say('No hints left. Trust your eyes — compare roofline to waterline.', true);
      return;
    }
    const left = this.diffs.filter((d) => !this.found.has(d.id));
    if (!left.length) return;
    this.hintsLeft -= 1;
    this.hintTarget = left[Math.floor(Math.random() * left.length)];
    this.hintUntil = performance.now() + 2600;
    this.score = Math.max(0, this.score - 75);
    sfx.soundHint();
    const where = `${this.hintTarget.y < 200 ? 'high' : this.hintTarget.y < 400 ? 'midway' : 'low'}`
      + `, ${this.hintTarget.x < 200 ? 'left' : this.hintTarget.x < 400 ? 'centre' : 'right'}`;
    this.say(`A lantern flickers ${where} in the cove… (−75)`);
    this.syncHud();
  }

  toggleZoom() {
    this.zoom = !this.zoom;
    $('btn-zoom').classList.toggle('on', this.zoom);
    this.say(this.zoom ? 'Zoom lens on: hover either picture to inspect it closely.' : 'Zoom lens off.');
  }

  togglePause() {
    if (this.finished) return;
    this.paused = !this.paused;
    $('btn-pause').innerHTML = this.paused ? 'Resume <kbd>P</kbd>' : 'Pause <kbd>P</kbd>';
    this.say(this.paused ? 'Paused. The tide waits for nobody — except you, briefly.' : 'Back to the hunt!');
  }

  toggleSound() {
    const muted = sfx.toggleMute();
    $('btn-sound').innerHTML = muted ? 'Sound off <kbd>M</kbd>' : 'Sound on <kbd>M</kbd>';
  }

  finish(won) {
    this.finished = true;
    this.won = won;
    this.playing = false;
    let bonus = 0;
    if (won) {
      bonus = Math.round(this.secondsLeft) * 10 + this.hintsLeft * 100;
      this.score += bonus;
      sfx.soundWin();
    } else {
      sfx.soundLose();
    }
    this.totalScore = this.score;
    const stars = !won ? 0 : this.wrong === 0 && this.hintsLeft >= 2 ? 3 : this.wrong <= 3 ? 2 : 1;
    $('overlay-title').textContent = won ? `${this.level.name} cleared!` : 'The tide came in…';
    $('overlay-stars').textContent = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
    $('overlay-text').textContent = won
      ? `Every one of the ${this.diffs.length} lies found${bonus ? `, with a ${bonus}-point time bonus` : ''}.`
      : `${this.remaining} ${this.remaining === 1 ? 'lie' : 'lies'} still hiding in ${this.level.name}. They will keep.`;
    $('overlay-stats').innerHTML =
      `<span>Score ${this.score}</span><span>Found ${this.found.size}/${this.diffs.length}</span>`
      + `<span>Wrong clicks ${this.wrong}</span><span>Hints left ${this.hintsLeft}</span>`;
    $('overlay-btn').textContent = won
      ? (this.levelIndex + 1 < LEVELS.length ? `Next: ${LEVELS[this.levelIndex + 1].name} →` : 'Play the cove again →')
      : 'Try this level again';
    $('overlay').hidden = false;
    this.syncHud();
  }

  // ---------------------------------------------------------------- HUD
  say(text, bad = false) {
    const el = $('message');
    el.textContent = text;
    el.classList.toggle('bad', bad);
  }

  syncHud() {
    $('level-name').textContent = `${this.levelIndex + 1} · ${this.level.name}`;
    $('left-count').textContent = this.remaining === 1 ? '1 LEFT' : `${this.remaining} LEFT`;
    $('score').textContent = String(this.score);
    $('streak').textContent = `×${1 + Math.min(this.streak, 9)}`;
    $('hint-count').textContent = `(${this.hintsLeft})`;
    $('btn-hint').disabled = this.hintsLeft <= 0;
    const pips = $('pips');
    pips.innerHTML = '';
    this.diffs.forEach((d, i) => {
      const pip = document.createElement('span');
      pip.className = 'pip' + (this.found.has(d.id) ? ' found' : '');
      pip.textContent = this.found.has(d.id) ? '✓' : String(i + 1);
      pips.appendChild(pip);
    });
    $('found-list').innerHTML = this.foundOrder
      .map((d) => `<span class="found-chip">✓ ${d.label}</span>`).join('');
    this.syncClock();
  }

  syncClock() {
    const diff = DIFFICULTIES[this.difficultyKey];
    const shown = diff.seconds > 0 ? Math.ceil(this.secondsLeft) : Math.floor(this.elapsed);
    const m = Math.floor(shown / 60);
    const s = String(shown % 60).padStart(2, '0');
    const clock = $('clock');
    clock.textContent = `${m}:${s}`;
    clock.classList.toggle('low', diff.seconds > 0 && this.secondsLeft <= 20 && !this.finished);
  }

  // ------------------------------------------------------------ drawing
  frame(now) {
    requestAnimationFrame(this.frame);
    if (this.frozenTime !== null) now = this.frozenNow;
    const dt = Math.min(0.05, (now - (this.lastFrame || now)) / 1000);
    this.lastFrame = now;
    if (this.playing && !this.paused && !this.finished) {
      this.elapsed += dt;
      const diff = DIFFICULTIES[this.difficultyKey];
      if (diff.seconds > 0) {
        this.secondsLeft -= dt;
        const whole = Math.ceil(this.secondsLeft);
        if (whole <= 10 && whole >= 1 && whole !== this.lastTickSecond) {
          this.lastTickSecond = whole;
          sfx.soundTick();
        }
        if (this.secondsLeft <= 0) {
          this.secondsLeft = 0;
          this.finish(false);
        }
      }
      this.syncClock();
    }
    const t = this.frozenTime !== null ? this.frozenTime : now / 1000;
    this.renderPanel(this.leftCtx, 'left', new Set(), t, now);
    this.renderPanel(this.rightCtx, 'right', new Set(this.diffs.map((d) => d.id)), t, now);
  }

  renderPanel(ctx, panel, lies, t, now) {
    drawScene(this.sceneCtx, this.level, lies, t);
    ctx.clearRect(0, 0, SCENE_W, SCENE_H);
    ctx.drawImage(this.sceneCanvas, 0, 0);
    this.drawFoundMarkers(ctx, now);
    this.drawHint(ctx, now);
    this.drawWrongMarks(ctx, panel, now);
    this.drawSparks(ctx, now);
    this.drawPopups(ctx, now);
    if (this.ringVisible && this.ring.panel === panel) this.drawRing(ctx, this.ring.x, this.ring.y);
    if (this.zoom && this.mouse && this.mouse.panel === panel) this.drawLens(ctx);
    if (this.paused && !this.finished) {
      ctx.fillStyle = 'rgba(16,8,38,0.55)';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = '800 44px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', SCENE_W / 2, SCENE_H / 2);
    }
  }

  drawFoundMarkers(ctx, now) {
    this.foundOrder.forEach((d, i) => {
      const pulse = 1 + Math.sin(now / 380 + i) * 0.05;
      const r = (d.r * 0.82 + 6) * pulse;
      ctx.beginPath();
      ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#19e0c2';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(d.x, d.y, r + 4.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,246,229,0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Number badge so the count of finds reads at a glance.
      const bx = d.x + r * 0.72;
      const by = d.y - r * 0.72;
      ctx.beginPath();
      ctx.arc(bx, by, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#19b8a6';
      ctx.fill();
      ctx.strokeStyle = '#eafffa';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#06302a';
      ctx.font = '800 15px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), bx, by + 1);
    });
  }

  drawHint(ctx, now) {
    if (!this.hintTarget || now > this.hintUntil) return;
    const d = this.hintTarget;
    const phase = (now % 900) / 900;
    for (const [r, a] of [[34 + phase * 46, 0.85 * (1 - phase)], [30, 0.95]]) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,179,64,${a})`;
      ctx.lineWidth = 4.5;
      ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  drawWrongMarks(ctx, panel, now) {
    this.marks = this.marks.filter((m) => m.until > now);
    for (const m of this.marks) {
      if (m.panel !== panel) continue;
      const s = 15;
      ctx.strokeStyle = '#ff5d47';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.x - s, m.y - s);
      ctx.lineTo(m.x + s, m.y + s);
      ctx.moveTo(m.x + s, m.y - s);
      ctx.lineTo(m.x - s, m.y + s);
      ctx.stroke();
    }
  }

  drawSparks(ctx, now) {
    this.sparks = this.sparks.filter((p) => now - p.born < 850);
    for (const p of this.sparks) {
      const age = (now - p.born) / 1000;
      const x = p.x + p.vx * age;
      const y = p.y + p.vy * age + 130 * age * age;
      ctx.globalAlpha = Math.max(0, 1 - age / 0.85);
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(ctx, now) {
    this.popups = this.popups.filter((p) => p.until > now);
    for (const p of this.popups) {
      const rise = (1300 - (p.until - now)) / 1300;
      ctx.globalAlpha = 1 - rise * rise;
      ctx.font = '900 30px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(29,20,48,0.85)';
      const y = p.y - rise * 42;
      ctx.strokeText(p.text, p.x, y);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(p.text, p.x, y);
    }
    ctx.globalAlpha = 1;
  }

  drawRing(ctx, x, y) {
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffb340';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffb340';
    ctx.fill();
    for (const [dx, dy] of [[0, -34], [0, 34], [-34, 0], [34, 0]]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * 0.72, y + dy * 0.72);
      ctx.lineTo(x + dx, y + dy);
      ctx.stroke();
    }
  }

  drawLens(ctx) {
    const { x, y } = this.mouse;
    const R = 96;
    const zoomFactor = 2.1;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(
      this.sceneCanvas,
      x - R / zoomFactor, y - R / zoomFactor, (R * 2) / zoomFactor, (R * 2) / zoomFactor,
      x - R, y - R, R * 2, R * 2,
    );
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffb340';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, R + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(29,20,48,0.8)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Handle.
    ctx.beginPath();
    ctx.moveTo(x + R * 0.72, y + R * 0.72);
    ctx.lineTo(x + R * 1.18, y + R * 1.18);
    ctx.strokeStyle = '#8c5a34';
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // ------------------------------------------------- screenshot staging
  // ?shot=cover|night|zoom|win pins a real, reachable game state so the
  // screenshots are honest renders of this code at a chosen moment.
  stageShot(name) {
    this.frozenTime = 7.3;
    this.frozenNow = performance.now() + 400;
    if (name === 'cover') {
      this.startLevel(0, true);
      for (const d of this.diffs.slice(0, 5)) {
        this.found.add(d.id);
        this.foundOrder.push(d);
      }
      this.streak = 4;
      this.score = 2450;
      this.secondsLeft = 107;
      this.hintsLeft = 2;
      this.hintTarget = this.diffs[7];
      this.hintUntil = this.frozenNow + 2000;
      this.popups = [{ x: this.diffs[4].x, y: this.diffs[4].y - 40, text: '+300', until: this.frozenNow + 900 }];
      this.say('Found it: stall awning lost its stripes! 7 still hiding.');
    } else if (name === 'night') {
      this.startLevel(2, true);
      for (const d of this.diffs.slice(0, 4)) {
        this.found.add(d.id);
        this.foundOrder.push(d);
      }
      this.streak = 3;
      this.score = 1620;
      this.secondsLeft = 128;
      this.say('Lantern Night: 8 still hiding among the shadows.');
    } else if (name === 'zoom') {
      this.setDifficulty('expert');
      this.startLevel(1, true);
      for (const d of this.diffs.slice(0, 6)) {
        this.found.add(d.id);
        this.foundOrder.push(d);
      }
      this.streak = 5;
      this.score = 3380;
      this.secondsLeft = 84;
      this.zoom = true;
      $('btn-zoom').classList.add('on');
      this.mouse = { panel: 'right', x: 346, y: 352 };
      this.say('Expert, Market Noon: zoom lens on the fish sign. 9 still hiding.');
    } else if (name === 'win') {
      this.startLevel(0, true);
      for (const d of this.diffs) {
        this.found.add(d.id);
        this.foundOrder.push(d);
      }
      this.streak = 9;
      this.score = 3120;
      this.secondsLeft = 63;
      this.hintsLeft = 2;
      this.finish(true);
    }
    this.syncHud();
  }
}
