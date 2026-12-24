// 미니게임 5종: 음정 따라 부르기(보컬) · 따라 춤추기(댄스) · 표정 연기(연기) · 당근 받기(버스킹) · 종합 오디션
const MiniGames = (() => {
  const W = SCENE_W, H = SCENE_H, F = SCENE_FLOOR;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  // ---------- 효과음 (WebAudio, 실패해도 조용히 무시) ----------
  // '깡충' 세트: 뛰어오르는 '뾰잉' + 착지하는 발바닥 '콩'. 음 높이는 그대로, 음색만 토끼답게
  const SFX = {
    ctx: null, on: true, out: null, nb: null,
    init() {
      try {
        if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = this.ctx.createGain(); this.out.connect(this.ctx.destination); }
        if (this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) { this.ctx = null; }
    },
    // 내부: 시간 t부터 한 음 (path: [[주파수, 초], ...] 로 음 높이를 굴린다)
    osc(f, t, d, type, v, o = {}) {
      const c = this.ctx, s = c.createOscillator(), g = c.createGain();
      s.type = type; s.frequency.setValueAtTime(f, t);
      if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || d));
      if (o.path) { s.frequency.setValueAtTime(o.path[0][0], t); o.path.slice(1).forEach(([pf, pt]) => s.frequency.exponentialRampToValueAtTime(pf, t + pt)); }
      if (o.wob) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.wob; lg.gain.setValueAtTime(f * 0.08, t); lg.gain.exponentialRampToValueAtTime(0.01, t + d); l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + d + 0.03); }
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.att || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      let n = g; if (o.lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; g.connect(fl); n = fl; }
      s.connect(g); n.connect(this.out); s.start(t); s.stop(t + d + 0.03);
    },
    hiss(t, d, v, f) {
      const c = this.ctx;
      if (!this.nb) { this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const x = this.nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
      const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.nb; fl.type = 'bandpass'; fl.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
    },
    paw(t, v, heavy) { this.osc(heavy ? 220 : 340, t, heavy ? 0.14 : 0.08, 'sine', v, { to: heavy ? 90 : 150, glide: heavy ? 0.12 : 0.07 }); this.hiss(t, 0.015, v * 0.25, 2500); }, // 발바닥 '콩'
    hop(f, t, d, v) { this.osc(f, t, Math.max(0.16, d * 1.8), 'sine', v * 1.5, { path: [[f * 0.55, 0], [f * 1.06, 0.045], [f, 0.07]] }); this.osc(f * 2, t + 0.04, 0.08, 'sine', v * 0.25); this.paw(t + 0.075, v * 0.6); }, // '뾰잉-콩'
    boing(f, t, v) { this.osc(f, t, 0.35, 'sine', v, { path: [[f * 0.6, 0], [f, 0.05]], wob: 22 }); }, // 스프링
    // 소리를 낼 수 있으면 시작 시각을, 아니면 -1
    now() {
      if (!this.on || !this.ctx) return -1;
      this.out.gain.value = this.gain == null ? 1 : this.gain;
      return this.ctx.currentTime + 0.005;
    },
    // 예전 사각파 자리 = 깡충, 삼각파 = 톡, 톱니파 = 미끄러짐, 사인 = 그대로
    tone(freq, dur = 0.12, type = 'square', vol = 0.05) {
      const t = this.now(); if (t < 0) return;
      try {
        if (type === 'square') this.hop(freq, t, dur, vol);
        else if (type === 'triangle') this.osc(freq, t, Math.max(0.1, dur * 1.6), 'triangle', vol * 1.4, { path: [[freq * 0.7, 0], [freq * 1.03, 0.025], [freq, 0.04]], lp: 2600 });
        else if (type === 'sawtooth') this.slip(freq, t, vol);
        else this.osc(freq, t, dur, 'sine', vol, { att: 0.02 });
      } catch (e) {}
    },
    slip(f, t, v) { const b = Math.max(f, 300); this.osc(b, t, 0.34, 'sine', v * 1.8, { path: [[b * 0.8, 0], [b * 1.2, 0.06], [b * 0.6, 0.3]] }); this.paw(t + 0.28, v * 1.4, true); }, // 뾰-오옹 쿵
    play(fn) { const t = this.now(); if (t < 0) return; try { fn(t); } catch (e) {} },
    tick() { this.play((t) => this.paw(t, 0.084)); },
    good() { this.play((t) => { this.hop(988, t, 0.08, 0.04); this.hop(1319, t + 0.07, 0.1, 0.04); }); },
    bad() { this.play((t) => this.slip(220, t, 0.04)); },
    coin() { this.play((t) => { this.hop(1046, t, 0.06, 0.04); this.hop(1568, t + 0.05, 0.08, 0.04); }); },
    start() { this.play((t) => { [523, 659, 784].forEach((f, i) => this.hop(f, t + i * 0.11, 0.1, 0.035)); this.boing(1046, t + 0.36, 0.05); }); },
    click() { this.play((t) => this.osc(1200, t, 0.07, 'sine', 0.035, { path: [[800, 0], [1300, 0.03]] })); },
    pop() { this.play((t) => [659, 880, 1175].forEach((f, i) => this.hop(f, t + i * 0.16, 0.1, 0.035))); },
    roll(i) { this.play((t) => this.paw(t, 0.07, i % 2)); },
    summary() { this.play((t) => { [523, 659, 784, 1047].forEach((f, i) => this.hop(f, t + i * 0.15, 0.1, 0.03)); this.boing(1319, t + 0.62, 0.045); }); },
  };

  function gradeOf(score) {
    if (score >= 0.9) return { grade: 'S', mult: 1.6, text: '완벽해요!' };
    if (score >= 0.7) return { grade: 'A', mult: 1.3, text: '아주 좋아요!' };
    if (score >= 0.45) return { grade: 'B', mult: 1.0, text: '괜찮아요!' };
    return { grade: 'C', mult: 0.7, text: '조금 아쉬워요…' };
  }

  function makeBg(kind) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const world = drawActivityScene(g, W, H, F, kind);
    return { canvas: c, world };
  }

  let bunnyAt = null; // 이번 프레임에 처음 그린 토끼 = 주인공 (콤보 스포트라이트 자리)
  function drawBunny(g, x, y, pose, facing = 1, scale = 1, opts) {
    if (!bunnyAt) bunnyAt = { x, y: y - (SPRITE_H * scale) / 2, foot: y };
    const f = getBunnyFrame(pose, opts || {});
    const bx = Math.round(x), by = Math.round(y);
    g.fillStyle = 'rgba(40,10,40,0.28)';
    g.fillRect(bx - 6 * scale, by, 12 * scale, scale);
    g.save();
    if (facing < 0) { g.translate(bx * 2, 0); g.scale(-1, 1); }
    g.drawImage(f, bx - (SPRITE_W * scale) / 2, by - SPRITE_H * scale, SPRITE_W * scale, SPRITE_H * scale);
    g.restore();
  }

  // 콤보 축하 중이면 깡충 뛰며 스타 점프 → 스플릿 → 만세
  function celeb(game, pose) {
    const c = game.celebrate || 0;
    if (c <= 0) return { pose, dy: 0 };
    const p = 1 - c / 0.8;
    return { pose: ['starJump', 'split', 'cheer'][Math.min(2, Math.floor(p * 3))], dy: -Math.round(Math.sin(p * Math.PI) * 12) };
  }

  function spotlight(g, x, w = 26) {
    g.save(); g.globalCompositeOperation = 'lighter';
    g.fillStyle = 'rgba(255,236,190,0.07)';
    g.beginPath(); g.moveTo(x - 6, 0); g.lineTo(x + 6, 0); g.lineTo(x + w, F + 3); g.lineTo(x - w, F + 3); g.fill();
    g.restore();
  }

  function timeBar(g, x, y, w, frac, color = '#ffd166') {
    g.fillStyle = '#4a3047'; g.fillRect(x - 1, y - 1, w + 2, 5);
    g.fillStyle = '#2a1838'; g.fillRect(x, y, w, 3);
    g.fillStyle = frac < 0.3 ? '#ff6b6b' : color; g.fillRect(x, y, Math.round(w * clamp01(frac)), 3);
  }

  function headIcon(pose) {
    const f = getBunnyFrame(pose);
    const p = getPose(pose);
    const c = document.createElement('canvas'); const S = 4;
    c.width = 12 * S; c.height = 10 * S;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage(f, 3, 8 + p.up, 12, 10, 0, 0, 12 * S, 10 * S);
    return c.toDataURL();
  }

  // 포즈 그림 아이콘: 손 모양이 보이게 머리~가슴까지
  const _poseIcons = {};
  function poseIcon(pose) {
    if (_poseIcons[pose]) return _poseIcons[pose];
    const f = getBunnyFrame(pose), S = 4, w = SPRITE_W, h = 22; // 머리 위로 올린 손까지 다 보이게 위쪽부터
    const c = document.createElement('canvas'); c.width = w * S; c.height = h * S;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage(f, 0, 0, w, h, 0, 0, w * S, h * S);
    return (_poseIcons[pose] = c.toDataURL());
  }

  // 7x7 화살표 (위쪽 기준, 나머지는 회전)
  const ARROW = ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx', '..xxx..', '..xxx..', '..xxx..'];
  function drawArrow(g, dir, x, y, color) {
    g.fillStyle = color;
    for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) {
      let si = i, sj = j;
      if (dir === 'down') { sj = 6 - j; }
      if (dir === 'left') { si = j; sj = i; }
      if (dir === 'right') { si = j; sj = 6 - i; }
      if (ARROW[sj][si] === 'x') g.fillRect(x + i, y + j, 1, 1);
    }
  }
  const DIR_KEYS = { up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'] };
  const DIR_LABEL = { up: '▲', down: '▼', left: '◀', right: '▶' };

  // =========================================================
  // 1. 음정 따라 부르기 (보컬): ▲·▼를 누르고 있는 동안 목소리가 오르내려 멜로디 선을 따라간다
  // =========================================================
  class RhythmGame {
    constructor(o = {}) {
      this.title = '음정 따라 부르기';
      this.help = '▲를 누르고 있으면 목소리가 올라가고, ▼를 누르고 있으면 내려가요. 흘러오는 멜로디 선 위에 하트를 계속 올려 두세요! 무대를 누른 채 위아래로 끌어도 돼요. (키보드 ↑ ↓ 누르고 있기)';
      this.bg = makeBg('vocal');
      { // 토끼 옆 작은 마이크 스탠드
        const g = this.bg.canvas.getContext('2d');
        g.fillStyle = '#8a4a6c'; g.fillRect(43, 72, 1, F - 72); g.fillRect(40, F - 1, 7, 1); g.fillRect(41, 69, 4, 4);
        g.fillStyle = '#fff0f6'; g.fillRect(42, 70, 2, 2);
      }
      this.p = new Particles();
      this.speed = 34; this.hitX = 66; this.top = 24; this.bot = 92; this.rise = 62; // 화면 px/초
      this.scale = [523, 587, 659, 698, 784, 880, 988];
      const n = o.short ? 7 : 13;
      this.notes = [];
      let t = 2.4, deg = 2;
      for (let i = 0; i < n; i++) {
        const step = Math.min(3, 1 + Math.floor(i / 4)); // 뒤로 갈수록 크게 뛴다
        deg = Math.max(0, Math.min(6, deg + pickOne([-step, -1, 1, step, 0].filter((d) => deg + d >= 0 && deg + d <= 6))));
        const dur = pickOne([0.9, 1.1, 1.3, 1.6]) - Math.min(0.3, i * 0.02);
        this.notes.push({ t0: t, t1: t + dur, deg, y: this.yOf(deg), on: 0, j: null });
        t += dur + (i % 4 === 3 ? 0.55 : 0.28);
      }
      this.end = t + 0.8;
      this.t = 0; this.y = this.yOf(2); this.dir = 0; this.goal = null; this.trail = [];
      this.hold = { hi: false, lo: false }; this.toneT = 0; this.sing = 0;
      this.c = { perfect: 0, good: 0, miss: 0 }; this.combo = 0; this.best = 0; this.acc = []; this.judge = '';
    }
    yOf(deg) { return Math.round(this.bot - 6 - deg * ((this.bot - this.top - 12) / 6)); }
    buttons() {
      return [
        { id: 'hi', label: '▲ 올리기', keys: ['ArrowUp', 'KeyW', 'KeyJ'], cls: 'tall' },
        { id: 'lo', label: '▼ 내리기', keys: ['ArrowDown', 'KeyS', 'KeyF'], cls: 'tall' },
      ];
    }
    press(id) { this.hold[id] = true; this.goal = null; this.tried = true; }
    release(id) { this.hold[id] = false; }
    pointer(x, y, type) { // 무대를 누른 채 위아래로 끌면 그 높이로
      if (type === 'pointermove') this.tried = true;
      if (type === 'pointerup' || type === 'pointercancel') { this.goal = null; return; }
      this.goal = Math.max(this.top, Math.min(this.bot, y));
    }
    cur() { return this.notes.find((n) => this.t >= n.t0 && this.t < n.t1); }
    update(dt) {
      this.t += dt; this.sing -= dt;
      const v = this.rise * dt;
      if (this.goal != null) this.y += Math.max(-v * 1.6, Math.min(v * 1.6, this.goal - this.y));
      else this.y += (this.hold.lo ? v : 0) - (this.hold.hi ? v : 0);
      this.y = Math.max(this.top, Math.min(this.bot, this.y));
      this.trail.push([this.t, this.y]); while (this.trail.length && this.trail[0][0] < this.t - 2.2) this.trail.shift();
      const n = this.cur();
      if (n) {
        const d = Math.abs(this.y - n.y), live = this.t - n.t0 > 0.18; // 첫 0.18초는 옮겨 갈 시간
        if (live) { n.seen = (n.seen || 0) + dt; if (d <= 4.5) n.on += dt; }
        if (d <= 4.5) {
          this.sing = 0.15; this.toneT -= dt;
          if (this.toneT <= 0) { this.toneT = 0.16; SFX.tone(this.scale[n.deg], 0.17, 'triangle', 0.035); }
          if (Math.random() < dt * 6) this.p.note(this.hitX + 2, this.y - 4);
        }
      }
      for (const m of this.notes) if (!m.j && this.t >= m.t1) { // 음 하나가 끝나면 판정
        const a = m.seen ? m.on / m.seen : 0; this.acc.push(a);
        m.j = a >= 0.8 ? 'perfect' : a >= 0.5 ? 'good' : 'miss'; this.c[m.j]++;
        if (m.j === 'miss') { this.combo = 0; this.judge = '음 이탈!'; SFX.tone(150, 0.1, 'sawtooth', 0.03); }
        else {
          this.combo++; this.best = Math.max(this.best, this.combo); this.judge = m.j === 'perfect' ? 'PERFECT!' : 'GOOD';
          this.p.icon(m.j === 'perfect' ? 'star' : 'spark', this.hitX - 3, m.y - 3, m.j === 'perfect' ? '#ffd166' : '#8be9fd', { vx: rnd(-10, 10), vy: -30 });
        }
      }
      this.p.update(dt);
      if (this.t >= this.end) this.done = true;
    }
    draw(g) {
      g.drawImage(this.bg.canvas, 0, 0);
      g.fillStyle = 'rgba(74,48,71,0.16)'; g.fillRect(this.hitX - 14, this.top - 4, W - this.hitX + 14, this.bot - this.top + 8);
      g.fillStyle = 'rgba(255,255,255,0.10)';
      for (let k = 0; k <= 6; k++) g.fillRect(this.hitX - 14, this.yOf(k), W - this.hitX + 14, 1); // 음 높이 가이드
      g.fillStyle = 'rgba(255,214,228,0.55)'; g.fillRect(this.hitX, this.top - 4, 1, this.bot - this.top + 8); // 지금 줄
      for (const n of this.notes) { // 멜로디 선
        const x0 = Math.round(this.hitX + (n.t0 - this.t) * this.speed), x1 = Math.round(this.hitX + (n.t1 - this.t) * this.speed);
        if (x1 < this.hitX - 14 || x0 > W) continue;
        const a = Math.max(this.hitX - 14, x0), b = Math.min(W, x1);
        g.fillStyle = '#4a3047'; g.fillRect(a, n.y - 3, b - a, 6);
        g.fillStyle = n.j === 'miss' ? '#7b6f8c' : n.j ? '#ffd166' : '#ff9ec4'; g.fillRect(a + (x0 >= a ? 1 : 0), n.y - 2, b - a - (x0 >= a ? 1 : 0) - (x1 <= b ? 1 : 0), 4);
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(a + 1, n.y - 2, Math.max(0, b - a - 2), 1);
      }
      g.fillStyle = '#8be9fd'; // 내가 부른 길
      for (const [ti, yi] of this.trail) { const x = Math.round(this.hitX - (this.t - ti) * this.speed); if (x >= this.hitX - 14) g.fillRect(x, Math.round(yi), 1, 1); }
      { // 목소리 하트
        const x = this.hitX - 3, y = Math.round(this.y) - 3, on = this.sing > 0;
        g.fillStyle = '#4a3047'; g.fillRect(x - 1, y, 9, 4); g.fillRect(x, y - 1, 3, 1); g.fillRect(x + 4, y - 1, 3, 1); g.fillRect(x, y + 4, 7, 1); g.fillRect(x + 1, y + 5, 5, 1); g.fillRect(x + 2, y + 6, 3, 1);
        g.fillStyle = on ? '#ff6fa8' : '#ffd6e4'; g.fillRect(x, y, 7, 4); g.fillRect(x + 1, y + 4, 5, 1); g.fillRect(x + 2, y + 5, 3, 1);
        g.fillStyle = '#ffffff'; g.fillRect(x + 1, y, 1, 1);
      }
      const rp = celeb(this, this.sing > 0 ? (Math.floor(this.t * 6) % 2 ? 'sing' : 'sing2') : 'idle' + (Math.floor(this.t * 2) % 2));
      drawBunny(g, 30, F + rp.dy, rp.pose);
      if (!this.tried && this.t < this.notes[0].t1 + 1.5 && isTouch()) drawSwipeHint(g, W - 44, Math.round((this.top + this.bot) / 2), this.t, ['up', 'down']); // 첫 음: 위아래로 밀기 힌트
      this.p.draw(g);
    }
    get hud() { return `콤보 ${this.combo}`; }
    result() {
      const a = this.acc.length ? this.acc.reduce((s, v) => s + v, 0) / this.notes.length : 0;
      return { score: clamp01(a * 1.08), lines: [`PERFECT ${this.c.perfect}`, `GOOD ${this.c.good}`, `MISS ${this.c.miss}`, `음정 정확도 ${Math.round(a * 100)}%`] };
    }
  }

  // =========================================================
  // 2. 따라 춤추기 (댄스)
  // =========================================================
  const DIRS = ['up', 'down', 'left', 'right'];
  const DANCE_POSE = { up: ['cheer', 1], down: ['land', 1], left: ['dance0', -1], right: ['dance1', 1] };
  // 스와이프 힌트: 반투명 화살표 + 손가락이 위→오른쪽→아래→왼쪽으로 차례로 쓱 밀기
  const FINGER = ['...xx.....', '..xwwx....', '..xwwx....', '..xwwxxxx.', '.xxwwwwwwx', 'xwxwwwwwwx', 'xwwwwwwwwx', '.xwwwwwwwx', '..xwwwwwx.', '...xxxxx..'];
  const isTouch = () => matchMedia('(pointer: coarse)').matches; // 폰·태블릿에서만 스와이프 힌트
  function drawSwipeHint(g, cx, cy, t, order = ['up', 'right', 'down', 'left']) {
    const per = 0.9, tt = Math.max(0, t), d = order[Math.floor(tt / per) % order.length], k = (tt % per) / per;
    const [vx, vy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[d];
    g.save();
    g.globalAlpha = 0.28; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, 24, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 0.5; g.save(); g.translate(Math.round(cx + vx * 12 - 7), Math.round(cy + vy * 12 - 7)); g.scale(2, 2); drawArrow(g, d, 0, 0, '#ff6fa8'); g.restore();
    const m = Math.min(1, k * 1.4), fx = Math.round(cx - vx * 10 + vx * 22 * m), fy = Math.round(cy - vy * 10 + vy * 22 * m - 4);
    g.globalAlpha = 0.75 * (k < 0.8 ? 1 : (1 - k) / 0.2);
    for (let r = 0; r < FINGER.length; r++) for (let c = 0; c < FINGER[r].length; c++) { const ch = FINGER[r][c]; if (ch === '.') continue; g.fillStyle = ch === 'x' ? '#4a3047' : '#fff6e9'; g.fillRect(fx - 7 + c * 2, fy + r * 2, 2, 2); }
    g.restore();
  }
  class DanceGame {
    get sayAt() { return { x: W / 2, y: F - 36 }; }
    constructor(o = {}) {
      this.title = '따라 춤추기';
      this.help = '토끼가 보여주는 동작 순서를 잘 기억했다가 똑같이 따라 해요! (화살표 버튼 · 무대 스와이프 · 키보드 방향키)';
      this.bg = makeBg('dance');
      this.p = new Particles();
      this.lengths = o.short ? [3, 4, 5] : [3, 4, 5, 6, 7];
      this.total = this.lengths.reduce((a, b) => a + b, 0);
      this.correct = 0; this.round = -1; this.t = 0; this.pose = 'idle0'; this.facing = 1; this.poseT = 0;
      this.nextRound();
    }
    buttons() {
      const b = (d, id = d, keys = DIR_KEYS[d]) => ({ id, label: DIR_LABEL[d], keys, cls: 'dir dir-' + d });
      if (!document.body.classList.contains('in-game')) return DIRS.map((d) => b(d)); // 십자 배치 (타이틀 연습)
      // 게임 중 양옆 배치: 왼쪽 ▲◀▼ · 오른쪽 ▲▶▼ — ◀는 왼손, ▶는 오른손, ▲▼는 어느 손으로든
      return [b('up'), b('left'), b('down'), b('up', 'up2', []), b('right'), b('down', 'down2', [])];
    }
    // 무대를 쓸어서 입력 (위·아래·왼쪽·오른쪽)
    pointer(x, y, type) {
      if (type === 'pointerdown') { this.sw = [x, y]; return; }
      if ((type !== 'pointerup' && type !== 'pointermove') || !this.sw) return;
      const dx = x - this.sw[0], dy = y - this.sw[1];
      if (Math.hypot(dx, dy) < 9) return; // 아직 짧으면 기다림 (톡 누르기는 무시)
      this.sw = null;
      const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      this.swFx = { d, t: 0.35 }; this.press(d);
    }
    nextRound() {
      this.round++;
      if (this.round >= this.lengths.length) { this.done = true; return; }
      const L = this.lengths[this.round];
      this.seq = []; for (let i = 0; i < L; i++) { let d; do d = pickOne(DIRS); while (i > 1 && d === this.seq[i - 1] && d === this.seq[i - 2]); this.seq.push(d); }
      this.marks = new Array(L).fill(null);
      this.phase = 'show'; this.idx = -1; this.timer = 0.8; this.step = Math.max(0.36, 0.62 - this.round * 0.05);
      this.caption = `${this.round + 1}라운드 — 잘 보세요!`;
    }
    strike(d) { const [p, f] = DANCE_POSE[d]; this.pose = p; this.facing = f; this.poseT = 0.4; }
    press(d) {
      d = d.replace(/2$/, ''); // 오른쪽 열의 ▲▼
      if (this.phase !== 'input') return;
      this.tried = true;
      if (d === this.seq[this.pos]) {
        this.marks[this.pos] = 'ok'; this.pos++; this.correct++; this.combo = (this.combo || 0) + 1; this.strike(d);
        SFX.tone([659, 784, 880, 1046][DIRS.indexOf(d)], 0.1, 'square', 0.045);
        if (this.pos === this.seq.length) {
          this.phase = 'feedback'; this.timer = 1; this.caption = '완벽해요!'; SFX.good();
          for (let i = 0; i < 6; i++) this.p.icon(pickOne(['star', 'spark', 'heart']), W / 2 + rnd(-20, 20), F - rnd(20, 40), pickOne(NOTE_COLORS));
        }
      } else this.fail('앗, 틀렸어요!');
    }
    fail(msg) {
      this.combo = 0;
      if (this.pos < this.marks.length) this.marks[this.pos] = 'bad';
      this.phase = 'feedback'; this.timer = 1.1; this.caption = msg;
      this.pose = 'land'; this.poseT = 0.6; SFX.bad();
      this.p.icon('drop', W / 2 + 8, F - 34, '#8be9fd');
    }
    update(dt) {
      this.t += dt; this.poseT -= dt; this.p.update(dt);
      if (this.swFx) { this.swFx.t -= dt; if (this.swFx.t <= 0) this.swFx = null; }
      if (this.poseT <= 0) { this.pose = 'idle' + (Math.floor(this.t * 2) % 2); this.facing = 1; }
      if (this.phase === 'show') {
        this.timer -= dt;
        if (this.timer <= 0) {
          this.idx++;
          if (this.idx < this.seq.length) {
            this.strike(this.seq[this.idx]); this.poseT = this.step * 0.85;
            SFX.tone([659, 784, 880, 1046][DIRS.indexOf(this.seq[this.idx])], 0.1, 'triangle', 0.06);
            this.timer = this.step;
          } else {
            this.phase = 'input'; this.pos = 0; this.limit = this.left = 1.6 + this.seq.length * 0.85;
            this.caption = '이제 따라 해 보세요!';
          }
        }
      } else if (this.phase === 'input') {
        this.left -= dt;
        if (this.left <= 0) this.fail('시간 초과!');
      } else if (this.phase === 'feedback') {
        this.timer -= dt;
        if (this.timer <= 0) this.nextRound();
      }
    }
    draw(g) {
      g.drawImage(this.bg.canvas, 0, 0);
      const L = this.seq.length, tw = 15, gap = 3, x0 = Math.round((W - (L * tw + (L - 1) * gap)) / 2), y0 = 8;
      for (let i = 0; i < L; i++) {
        const x = x0 + i * (tw + gap);
        const lit = this.phase === 'show' && i === this.idx;
        g.fillStyle = '#4a3047'; g.fillRect(x, y0, tw, tw);
        g.fillStyle = lit ? '#ffd166' : this.marks[i] === 'ok' ? '#c3f584' : this.marks[i] === 'bad' ? '#ffb3b3' : '#fff6e9';
        g.fillRect(x + 1, y0 + 1, tw - 2, tw - 2);
        const visible = (this.phase === 'show' && i <= this.idx) || this.marks[i] === 'ok' || (this.phase === 'feedback');
        if (visible) drawArrow(g, this.seq[i], x + 4, y0 + 4, this.marks[i] === 'bad' ? '#e8435a' : '#4a3047');
        else { g.fillStyle = '#c7a7b9'; g.fillRect(x + 6, y0 + 5, 3, 1); g.fillRect(x + 8, y0 + 6, 1, 2); g.fillRect(x + 7, y0 + 8, 1, 1); g.fillRect(x + 7, y0 + 10, 1, 1); }
      }
      if (this.phase === 'input') timeBar(g, W / 2 - 40, 28, 80, this.left / this.limit);
      const dp = celeb(this, this.pose);
      drawBunny(g, W / 2, F + dp.dy, dp.pose, this.facing);
      if (this.swFx) { // 쓸어 넘긴 방향을 토끼 옆에 크게 잠깐
        const [vx, vy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[this.swFx.d], k = this.swFx.t / 0.35;
        g.save(); g.globalAlpha = Math.min(1, k * 1.6); g.translate(Math.round(W / 2 + vx * (24 + (1 - k) * 6) - 7), Math.round(F - 22 + vy * (16 + (1 - k) * 4) - 7)); g.scale(2, 2);
        drawArrow(g, this.swFx.d, 0, 0, '#ff6fa8'); g.restore();
      }
      if (this.phase === 'input' && this.round === 0 && !this.tried && isTouch()) drawSwipeHint(g, W / 2 + 54, F - 34, this.t); // 첫 문제: 스와이프 힌트
      this.p.draw(g);
    }
    get hud() { return `${Math.min(this.round + 1, this.lengths.length)} / ${this.lengths.length} 라운드`; }
    result() {
      return { score: clamp01(this.correct / this.total), lines: [`맞힌 동작 ${this.correct} / ${this.total}`] };
    }
  }

  // =========================================================
  // 3. 표정 연기 (연기)
  // =========================================================
  const EMOS = { Joy: '기쁨', Sad: '슬픔', Angry: '화남', Surprise: '놀람', Fear: '두려움', Shy: '설렘' };
  // 상황마다 표정별 점수(0~100). 적지 않은 표정은 0점.
  // 한 가지 감정만 딱 떨어지지 않게, 섞인 감정이 많은 장면 위주로.
  const SITUATIONS = [
    ['오디션 결과 발표 날, 마지막으로 내 이름이 불렸다!', { Joy: 100, Surprise: 75, Sad: 10 }],
    ['깜깜한 무대 뒤에서 누가 내 어깨를 툭 쳤다.', { Surprise: 100, Fear: 80, Angry: 15 }],
    ['믿었던 친구가 내 비밀을 다른 토끼들에게 말해 버렸다.', { Angry: 100, Sad: 75, Surprise: 30 }],
    ['한밤중 텅 빈 연습실에서 발소리가 들린다…', { Fear: 100, Surprise: 45 }],
    ['멀리 이사 간 단짝에게서 "보고 싶어"라는 편지가 왔다.', { Sad: 100, Joy: 70 }],
    ['갖고 싶던 탭슈즈가 선물 상자 안에 들어 있다!', { Joy: 100, Surprise: 80, Shy: 20 }],
    ['석 달 동안 준비한 야외 공연이 폭우로 취소됐다.', { Sad: 100, Angry: 55, Surprise: 10 }],
    ['공연 도중 상대 배우가 대사를 까먹고 나만 쳐다본다.', { Fear: 100, Surprise: 80, Angry: 25 }],
    ['내 당근 케이크를 먹은 범인이 입에 크림을 묻힌 채 시치미를 뗀다.', { Angry: 100, Joy: 35, Surprise: 25 }],
    ['20미터 높이 무대 장치 위에서 노래해야 한다.', { Fear: 100, Surprise: 20, Sad: 10 }],
    ['첫 월급으로 드린 목도리를 받고 엄마가 눈물을 흘린다.', { Joy: 100, Sad: 65, Surprise: 25 }],
    ['장난으로 산 복권이 1등에 당첨됐다.', { Surprise: 100, Joy: 85, Fear: 10 }],
    ['선배가 객석에서 내 노래를 듣고 피식 비웃었다.', { Angry: 100, Sad: 80, Fear: 15 }],
    ['다락방에서 잃어버린 줄 알았던 어릴 적 인형을 찾았다.', { Joy: 100, Surprise: 65, Sad: 45 }],
    ['으르렁거리는 커다란 개가 천천히 다가온다.', { Fear: 100, Surprise: 40, Angry: 20 }],
    ['꼭 보고 싶던 뮤지컬 티켓이 내 바로 앞에서 매진됐다.', { Sad: 100, Angry: 70, Surprise: 20 }],
    ['인사하려고 고개를 드니 텅 빌 줄 알았던 객석이 꽉 차 있다.', { Surprise: 100, Joy: 90, Fear: 20 }],
    ['단짝이 내 생일을 까맣게 잊고 다른 친구와 놀러 갔다.', { Sad: 100, Angry: 75 }],
    ['머리 위 조명이 덜컹거리며 흔들린다!', { Fear: 100, Surprise: 85 }],
    ['연출가가 "이번 주인공은… 다음에 발표하겠다"고 했다.', { Fear: 100, Sad: 40, Angry: 30, Surprise: 20 }],
    ['오랜 라이벌이 내 공연을 보고 먼저 박수를 쳐 줬다.', { Surprise: 100, Joy: 85, Sad: 10 }],
    ['내 무대 의상을 누가 일부러 찢어 놓았다.', { Angry: 100, Sad: 65, Surprise: 45, Fear: 15 }],
    ['은퇴하는 은사님이 마지막 수업에서 내 이름을 불렀다.', { Sad: 100, Joy: 75, Surprise: 15 }],
    ['막이 오르기 10초 전, 첫 대사가 생각나지 않는다.', { Fear: 100, Surprise: 55, Sad: 25 }],
    ['좋아하는 선배가 내 연기를 칭찬하며 머리를 쓰다듬었다.', { Shy: 100, Joy: 80, Surprise: 35 }],
    ['커튼콜 때 첫사랑이 객석 맨 앞줄에 앉아 있는 걸 발견했다.', { Shy: 100, Surprise: 75, Fear: 25 }],
    ['내일 로맨스 장면 첫 리허설이 잡혔다. 상대역은 동경하던 배우!', { Shy: 100, Fear: 45, Joy: 60 }],
    ['팬이 수줍게 "평생 당신 편이에요"라고 쓴 편지를 건넸다.', { Joy: 100, Shy: 85, Sad: 15 }],
    ['무대 인사 중 객석에서 누가 "사랑해요!"라고 외쳤다.', { Shy: 100, Joy: 85, Surprise: 50 }],
  ];
  const BEST = (sc) => Object.keys(sc).reduce((a, b) => (sc[a] >= sc[b] ? a : b));
  let _emoIcons = null;
  class ActingGame {
    get sayAt() { return { x: W / 2, y: F - 66 }; }
    constructor(o = {}) {
      this.title = '표정 연기';
      this.help = '상황 카드를 읽고 가장 어울리는 표정을 골라요. 애매한 상황이 많아요! 표정마다 점수가 다르고, 빨리 고를수록 높아요. (키보드 1~6)';
      this.bg = makeBg('acting');
      this.p = new Particles();
      if (!_emoIcons) _emoIcons = Object.fromEntries(Object.keys(EMOS).map((k) => [k, headIcon('emo' + k)]));
      const pool = SITUATIONS.slice().sort(() => Math.random() - 0.5);
      this.rounds = pool.slice(0, o.short ? 4 : 8);
      this.i = -1; this.score = 0; this.perfect = 0; this.points = 0; this.t = 0; this.pose = 'idle0';
      this.next();
    }
    buttons() {
      return Object.keys(EMOS).map((k, i) => ({ id: k, label: EMOS[k], icon: _emoIcons[k], keys: ['Digit' + (i + 1), 'Numpad' + (i + 1)], cls: 'emo', num: i + 1 })); // num = 키보드 숫자 (버튼 모서리에 작게)
    }
    next() {
      this.i++;
      if (this.i >= this.rounds.length) { this.done = true; return; }
      this.cur = this.rounds[this.i];
      this.phase = 'ask'; this.limit = this.left = 4.5; this.pose = 'idle0';
      this.caption = `"${this.cur[0]}"`;
    }
    react(k, timedOut) {
      const sc = this.cur[1], best = BEST(sc);
      const base = timedOut ? 0 : (sc[k] || 0);
      const pts = Math.round(base * (0.75 + 0.25 * (this.left / this.limit)));
      this.points += pts; this.score += pts / 100;
      this.pose = timedOut ? 'emoFear' : 'emo' + k;
      this.judge = timedOut ? '시간 초과' : `+${pts}점`;
      const bestName = `'${EMOS[best]}'`;
      if (timedOut) { this.combo = 0; this.caption = `얼어붙어 버렸어요! 여기선 ${bestName} 연기가 제일 어울려요.`; SFX.bad(); }
      else if (base >= 100) {
        this.perfect++; this.combo = (this.combo || 0) + 1;
        this.caption = pickOne(['완벽한 연기! 관객이 숨을 죽여요.', '브라보! 이 장면의 정답이에요!', '명연기예요! 객석이 술렁여요.']);
        SFX.good();
        for (let i = 0; i < 6; i++) this.p.icon(pickOne(['heart', 'star']), W / 2 + rnd(-24, 24), F - rnd(40, 70), pickOne(['#ff8fab', '#ffd166']));
      } else if (base >= 60) {
        this.combo = 0;
        this.caption = `좋은 해석이에요! 하지만 ${bestName}이 더 와닿았을 거예요.`;
        SFX.tone(784, 0.12, 'square', 0.04);
        for (let i = 0; i < 3; i++) this.p.icon('spark', W / 2 + rnd(-20, 20), F - rnd(40, 60), '#ffd166');
      } else if (base >= 25) {
        this.combo = 0;
        this.caption = `조금 어색해요… 이 장면은 ${bestName}에 가까워요.`;
        SFX.tone(392, 0.15, 'triangle', 0.05);
      } else {
        this.combo = 0;
        this.caption = `관객들이 고개를 갸웃해요. 정답은 ${bestName}!`;
        SFX.bad();
        this.p.icon('drop', W / 2 + 14, F - 64, '#8be9fd');
      }
      this.phase = 'react'; this.timer = 1.6;
    }
    press(k) { if (this.phase === 'ask') this.react(k, false); }
    update(dt) {
      this.t += dt; this.p.update(dt);
      if (this.phase === 'ask') {
        this.left -= dt;
        if (this.left <= 0) { this.left = 0; this.react(null, true); }
      } else if (this.phase === 'react') {
        this.timer -= dt;
        if (this.timer <= 0) this.next();
      }
    }
    draw(g) {
      g.drawImage(this.bg.canvas, 0, 0);
      spotlight(g, W / 2, 34);
      this.drawBar(g);
      const pose = this.phase === 'ask' ? 'idle' + (Math.floor(this.t * 1.6) % 2) : this.pose;
      const ap = celeb(this, pose);
      drawBunny(g, W / 2, F + 2 + ap.dy * 2, ap.pose, 1, 2);
      this.p.draw(g);
    }
    drawBar(g) { if (this.phase === 'ask') timeBar(g, W / 2 - 50, F + 10, 100, this.left / this.limit); } // 남은 시간: 토끼 발밑 (말풍선에 안 가리게)
    get hud() { return `${Math.min(this.i + 1, this.rounds.length)} / ${this.rounds.length} · ${this.points}점`; }
    result() {
      const n = this.rounds.length;
      return { score: clamp01(this.score / n), lines: [`총점 ${this.points} / ${n * 100}`, `완벽한 연기 ${this.perfect}번`] };
    }
  }

  // =========================================================
  // 4. 당근 받기 (버스킹)
  // =========================================================
  const ITEMS = {
    coin: { pts: 1, shape: ['.oo.', 'oyyo', 'oyyo', '.oo.'], pal: { o: '#4a3047', y: '#ffd166' } },
    carrot: { pts: 2, shape: ['..GG', '.oGo', 'oaao', 'oao.', 'oo..'], pal: { o: '#4a3047', a: '#ff9a3c', G: '#6cc04a' } },
    note: { pts: 3, shape: ['..oo', '..oy', '..o.', 'ooo.', 'oyo.', 'ooo.'], pal: { o: '#4a3047', y: '#ff8fab' } },
    can: { pts: -3, shape: ['oooo', 'okko', 'oggo', 'okko', 'oooo'], pal: { o: '#4a3047', k: '#7b6f8c', g: '#cfc6dd' } },
  };
  class BuskGame {
    constructor(o = {}) {
      this.title = '당근 받기';
      this.help = '관객이 던져주는 동전·당근·음표를 받아요! 빈 깡통은 피해요. (◀ ▶ 버튼, 또는 무대를 누른 채 좌우로 밀어서 이동)';
      this.bg = makeBg('busk');
      this.p = new Particles();
      this.bunny = new BunnyActor(W / 2, F);
      this.world = { solids: this.bg.world.solids, left: 16, right: W - 16 };
      this.dur = o.short ? 12 : 20; this.target = o.short ? 16 : 30;
      this.t = 0; this.items = []; this.spawn = 0.3; this.pts = 0; this.caught = 0; this.hits = 0;
      this.held = { left: false, right: false }; this.goal = null; this.stun = 0;
    }
    buttons() {
      return [
        { id: 'left', label: '◀', keys: ['ArrowLeft', 'KeyA'], cls: 'wide' },
        { id: 'right', label: '▶', keys: ['ArrowRight', 'KeyD'], cls: 'wide' },
      ];
    }
    press(id) { this.held[id] = true; this.goal = null; this.tried = true; }
    release(id) { this.held[id] = false; }
    pointer(x) { this.goal = x; this.tried = true; }
    onCombo() { this.bunny.queueTrick(); this.jumpNext = true; } // 콤보 땐 묘기 점프!
    update(dt) {
      this.t += dt; this.stun -= dt;
      const b = this.bunny;
      let dir = (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
      if (!dir && this.goal !== null) { const d = this.goal - b.x; dir = Math.abs(d) < 3 ? 0 : Math.sign(d); if (!dir) this.goal = null; }
      if (this.stun > 0) dir = 0;
      const jump = !!this.jumpNext; this.jumpNext = false;
      b.update(dt, { dir, speed: 120, jumpEdge: jump, jumpHeld: true }, this.world);
      b.forced = this.stun > 0 ? { frames: ['emoSurprise'], fps: 1 } : null;

      this.spawn -= dt;
      if (this.spawn <= 0 && this.t < this.dur - 1) {
        const prog = this.t / this.dur;
        this.spawn = rnd(0.35, 0.7) * (1 - prog * 0.4);
        const r = Math.random();
        const kind = r < 0.18 + prog * 0.1 ? 'can' : r < 0.55 ? 'coin' : r < 0.85 ? 'carrot' : 'note';
        this.items.push({ kind, x: rnd(20, W - 30), y: -12, vy: rnd(38, 55) + prog * 35, rot: 0 });
      }
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.y += it.vy * dt;
        const hit = Math.abs(it.x + 4 - b.x) < 10 && it.y + 9 > b.y - 32 && it.y < b.y - 6;
        if (hit) {
          const def = ITEMS[it.kind];
          this.pts = Math.max(0, this.pts + def.pts);
          if (def.pts > 0) {
            this.caught++; this.combo = (this.combo || 0) + 1; SFX.coin();
            this.p.icon(it.kind === 'note' ? 'note' : 'spark', it.x, it.y, pickOne(NOTE_COLORS), { vy: -30 });
          } else {
            this.hits++; this.stun = 0.7; this.combo = 0; SFX.bad();
            this.p.icon('drop', b.x, b.y - 34, '#8be9fd');
          }
          this.items.splice(i, 1);
        } else if (it.y > F + 4) {
          if (it.kind !== 'can') this.p.dust(it.x + 4, F, 2, 6);
          this.items.splice(i, 1);
        }
      }
      this.p.update(dt);
      if (this.t >= this.dur && !this.items.length) this.done = true;
      if (this.t >= this.dur + 2) this.done = true;
    }
    draw(g) {
      g.drawImage(this.bg.canvas, 0, 0);
      timeBar(g, W / 2 - 50, 6, 100, 1 - this.t / this.dur, '#8be9fd');
      this.bunny.draw(g, this.t, this.world.solids);
      for (const it of this.items) { // 2배 크기로
        const d = ITEMS[it.kind], x0 = Math.round(it.x), y0 = Math.round(it.y);
        d.shape.forEach((row, j) => [...row].forEach((ch, i) => {
          if (ch === '.') return;
          g.fillStyle = d.pal[ch]; g.fillRect(x0 + i * 2, y0 + j * 2, 2, 2);
        }));
      }
      if (!this.tried && this.t < 6 && isTouch()) drawSwipeHint(g, W / 2, F - 58, this.t, ['left', 'right']); // 처음: 좌우로 밀기 힌트
      this.p.draw(g);
    }
    get hud() { return `당근 점수 ${this.pts}`; }
    result() {
      return { score: clamp01(this.pts / this.target), lines: [`받은 선물 ${this.caught}개`, `깡통 맞음 ${this.hits}번`, `점수 ${this.pts} / 목표 ${this.target}`] };
    }
  }

  // =========================================================
  // 5. 종합 오디션 (노래 → 춤 → 연기)
  // =========================================================
  class AuditionGame {
    constructor() {
      this.title = '종합 오디션';
      this.help = '1막 노래, 2막 춤, 3막 연기! 세 무대를 연달아 해내야 해요. 심사위원이 지켜보고 있어요…';
      this.acts = [['1막 · 노래', RhythmGame], ['2막 · 춤', DanceGame], ['3막 · 연기', ActingGame]];
      this.k = -1; this.scores = []; this.lines = [];
      this.nextAct();
    }
    nextAct() {
      if (this.sub) {
        const r = this.sub.result();
        this.scores.push(r.score);
        this.lines.push(`${this.acts[this.k][0]}: ${Math.round(r.score * 100)}점`);
      }
      this.k++;
      if (this.k >= this.acts.length) { this.done = true; return; }
      this.sub = new this.acts[this.k][1]({ short: true });
      this.pop = this.acts[this.k][0];
      this.padVersion = (this.padVersion || 0) + 1;
      this.wait = 1.4;
    }
    buttons() { return this.sub.buttons(); }
    press(id) { if (this.wait <= 0) this.sub.press(id); }
    release(id) { this.sub.release && this.sub.release(id); }
    pointer(x, y, type) { this.sub.pointer && this.sub.pointer(x, y, type); }
    update(dt) {
      if (this.wait > 0) { this.wait -= dt; return; }
      this.sub.update(dt);
      if (this.sub.done) this.nextAct();
    }
    draw(g) {
      this.sub.celebrate = this.celebrate;
      this.sub.draw(g);
      if (typeof judgesTable === 'function') judgesTable(g, W, H + 10, (this.celebrate || 0) > 0 ? [1, 1, 1] : null); // 심사위원석
      if (this.sub.drawBar) this.sub.drawBar(g); // 시간 막대는 심사위원석 위에
    }
    get combo() { return this.sub ? (this.sub.combo || 0) : 0; }
    onCombo() { if (this.sub && this.sub.onCombo) this.sub.onCombo(); }
    get caption() { return this.wait > 0 ? '' : this.sub.caption; }
    get sayAt() { return this.sub && this.sub.sayAt; }
    get hud() { return `${this.acts[Math.min(this.k, 2)][0]} · ${this.sub.hud}`; }
    result() {
      const s = this.scores.reduce((a, b) => a + b, 0) / this.scores.length;
      return { score: s, lines: this.lines };
    }
  }


  // =========================================================
  // 6. 사인 따라 그리기 (퇴근길): 연하게 보이는 사인 선을 펜으로 쭉 따라 그린다
  // =========================================================
  class SignGame {
    constructor(o = {}) {
      this.title = '사인 따라 그리기';
      this.help = '사인 카드에 연하게 보이는 선을 초록 점(펜)에서부터 손가락이나 마우스로 쭉 따라 그려요. 선에서 벗어나면 잉크가 번져요! 시간 안에 최대한 많은 팬에게 사인해요. (키보드 방향키로 펜 움직이기)';
      this.bg = makeBg('stagedoor');
      this.p = new Particles();
      this.dur = o.short ? 18 : 28; this.target = o.short ? 3 : 6;
      this.t = 0; this.signed = 0; this.blots = 0; this.combo = 0;
      this.card = { x: 58, y: 14, w: 108, h: 46 };
      this.keys = { up: 0, down: 0, left: 0, right: 0 };
      this.newFan();
    }
    // 화면을 직접 끌어서 그린다 — 방향키는 키보드용으로만(버튼은 숨김)
    buttons() { return DIRS.map((d) => ({ id: d, label: DIR_LABEL[d], keys: DIR_KEYS[d], hidden: true })); }
    newFan() {
      const c = this.card, k = Math.min(5, 2 + Math.floor(this.signed / 3)); // 꺾이는 곳 개수: 천천히 늘어난다
      const way = [];
      for (let i = 0; i <= k; i++) way.push([c.x + 12 + (c.w - 24) * i / k + rnd(-3, 3), c.y + 10 + (i % 2 ? rnd(0.55, 1) : rnd(0, 0.45)) * (c.h - 20)]);
      const pts = [];
      const cr = (p0, p1, p2, p3, s) => 0.5 * ((2 * p1) + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (-p0 + 3 * p1 - 3 * p2 + p3) * s * s * s);
      const loopAt = this.signed >= 4 ? 1 + Math.floor(Math.random() * (k - 1)) : -1; // 둘째 팬부터 작은 고리
      for (let i = 0; i < way.length - 1; i++) {
        const p0 = way[Math.max(0, i - 1)], p1 = way[i], p2 = way[i + 1], p3 = way[Math.min(way.length - 1, i + 2)];
        for (let s = 0; s < 1; s += 0.02) pts.push([cr(p0[0], p1[0], p2[0], p3[0], s), cr(p0[1], p1[1], p2[1], p3[1], s)]);
        if (i === loopAt) { const [lx, ly] = pts[pts.length - 1]; for (let a = 0; a < Math.PI * 2; a += 0.15) pts.push([lx + Math.sin(a) * 5, ly - 5 + Math.cos(a) * 5]); }
      }
      pts.push(way[way.length - 1]);
      this.path = [pts[0]]; // 1px 간격으로 다시 고르기
      for (const q of pts) { const l = this.path[this.path.length - 1]; const d = Math.hypot(q[0] - l[0], q[1] - l[1]); if (d >= 1) { const n = Math.floor(d); for (let j = 1; j <= n; j++) this.path.push([l[0] + (q[0] - l[0]) * j / n, l[1] + (q[1] - l[1]) * j / n]); } }
      this.prog = 0; this.pen = this.path[0].slice(); this.ink = []; this.inkBlots = []; this.off = false; this.grab = false; this.aim = null; this.clean = true;
      this.fanIn = 0; this.color = pickOne(['#ff8fab', '#8be9fd', '#ffd166', '#c3f584', '#c9a3ff']);
    }
    press(d) { this.keys[d] = 1; }
    release(d) { this.keys[d] = 0; }
    pointer(x, y, type) {
      if (type === 'pointerup' || type === 'pointercancel') { this.grab = false; this.aim = null; return; }
      if (type === 'pointerdown') { this.grab = Math.hypot(x - this.pen[0], y - this.pen[1]) <= 26; if (!this.grab) this.judge = '초록 펜에서 시작해요'; }
      if (this.grab) this.aim = [x, y];
    }
    update(dt) {
      this.t += dt; this.fanIn = Math.min(1, this.fanIn + dt * 4); this.p.update(dt);
      if (this.t >= this.dur) { this.done = true; return; }
      const sp = (this.aim ? 320 : 50) * dt; let dx = 0, dy = 0;
      if (this.aim) { dx = this.aim[0] - this.pen[0]; dy = this.aim[1] - this.pen[1]; }
      else { dx = (this.keys.right - this.keys.left) * 9; dy = (this.keys.down - this.keys.up) * 9; } // 키보드: 누르는 동안 초당 50px
      const L = Math.hypot(dx, dy);
      if (L > 0.01) {
        const s = Math.min(1, sp / L), steps = Math.max(1, Math.ceil(L * s));
        for (let i = 0; i < steps; i++) { this.pen[0] += dx * s / steps; this.pen[1] += dy * s / steps; this.track(); }
      }
    }
    track() { // 펜 위치를 선과 비교: 앞쪽으로만 진행, 멀어지면 잉크 번짐
      const [px, py] = this.pen; this.ink.push([px, py]);
      let best = -1, bd = 99;
      for (let i = Math.max(0, this.prog - 6); i < Math.min(this.path.length, this.prog + 22); i++) { const d = Math.hypot(this.path[i][0] - px, this.path[i][1] - py); if (d < bd) { bd = d; best = i; } }
      if (bd <= 4.5) { if (best > this.prog) { this.prog = best; if (this.prog % 9 === 0) SFX.tone(600 + this.prog * 3, 0.04, 'triangle', 0.03); } this.off = false; }
      else if (bd > 8 && !this.off) {
        this.off = true; this.blots++; this.combo = 0; this.clean = false; this.t += 0.2; SFX.bad(); this.judge = '잉크 번짐!';
        this.inkBlots.push([Math.round(px), Math.round(py)]);
      }
      if (this.prog >= this.path.length - 3) {
        this.signed++; if (this.clean) this.combo++; SFX.good();
        this.judge = this.clean ? (this.combo >= 3 ? `${this.combo}명 연속 깔끔!` : '깔끔한 사인!') : '사인 완료!';
        for (let i = 0; i < 4; i++) this.p.icon('heart', 186 + rnd(-10, 10), 60 + rnd(-10, 10), this.color);
        this.newFan();
      }
    }
    draw(g) {
      g.drawImage(this.bg.canvas, 0, 0);
      timeBar(g, W / 2 - 50, 4, 100, 1 - this.t / this.dur, '#8be9fd');
      const sp = celeb(this, this.grab || this.keys.up + this.keys.down + this.keys.left + this.keys.right ? 'hold' : 'idle' + (Math.floor(this.t * 2) % 2));
      drawBunny(g, 34, F + sp.dy, sp.pose);
      // 지금 사인받는 팬
      const fx = Math.round(190 + (1 - this.fanIn) * 40);
      g.fillStyle = '#8a4a6c'; g.fillRect(fx - 6, F - 16, 12, 16); g.fillRect(fx - 5, F - 25, 10, 10); g.fillRect(fx - 4, F - 33, 3, 9); g.fillRect(fx + 1, F - 33, 3, 9);
      g.fillStyle = this.color; g.fillRect(fx - 3, F - 30, 1, 5); g.fillRect(fx + 2, F - 30, 1, 5);
      // 사인 카드
      const c = this.card;
      g.fillStyle = '#4a3047'; g.fillRect(c.x - 1, c.y - 1, c.w + 2, c.h + 2);
      g.fillStyle = '#fffaf4'; g.fillRect(c.x, c.y, c.w, c.h);
      g.fillStyle = this.color; g.fillRect(c.x, c.y, c.w, 2);
      g.fillStyle = '#e3c6d3'; // 따라 그릴 선 (굵게 잘 보이게)
      for (let i = this.prog; i < this.path.length; i += 1) g.fillRect(Math.round(this.path[i][0]) - 1, Math.round(this.path[i][1]) - 1, 3, 3);
      { const e = this.path[this.path.length - 1]; g.fillStyle = '#ffd166'; g.fillRect(Math.round(e[0]) - 1, Math.round(e[1]) - 1, 3, 3); }
      g.fillStyle = '#2b1d2f'; // 그린 잉크
      for (const [x, y] of this.ink) g.fillRect(Math.round(x), Math.round(y), 2, 2);
      g.fillStyle = '#5a6bd8';
      for (const [x, y] of this.inkBlots) { g.fillRect(x - 2, y - 1, 5, 3); g.fillRect(x - 1, y - 2, 3, 5); }
      { // 펜 끝 (초록 점)
        const x = Math.round(this.pen[0]), y = Math.round(this.pen[1]), b = this.prog === 0 && Math.floor(this.t * 3) % 2;
        g.fillStyle = '#4a3047'; g.fillRect(x - 2, y - 2, 5, 5);
        g.fillStyle = this.off ? '#ff6b6b' : '#6cc04a'; g.fillRect(x - 1, y - 1, 3, 3);
        if (b) { g.fillStyle = 'rgba(108,192,74,0.45)'; g.fillRect(x - 4, y - 4, 9, 1); g.fillRect(x - 4, y + 4, 9, 1); g.fillRect(x - 4, y - 4, 1, 9); g.fillRect(x + 4, y - 4, 1, 9); }
      }
      this.p.draw(g);
    }
    get hud() { return `사인 ${this.signed}명`; }
    result() {
      return { score: clamp01((this.signed - this.blots * 0.1) / this.target), lines: [`사인한 팬 ${this.signed}명`, `잉크 번짐 ${this.blots}번`, `목표 ${this.target}명`] };
    }
  }

  // =========================================================
  // 7. 포토타임 (팬미팅)
  // =========================================================
  const PHOTO_POSES = [
    { id: 'heart', label: '하트', pose: 'photoHeart', key: 'Digit1' },
    { id: 'poke', label: '볼콕', pose: 'cheekPoke', key: 'Digit2' },
    { id: 'puff', label: '아궁빵', pose: 'aegyoPuff', key: 'Digit3' },
    { id: 'cat', label: '고양이귀', pose: 'catEars', key: 'Digit4' },
  ];
  // 큰 카메라를 든 팬 (토끼 쪽 = 왼쪽을 바라봄)
  function drawFanCamera(g, fx, flash, blink) {
    const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const f = getRecolorFrame('hold', FAN_PAL, 'fan');
    g.save(); g.translate(fx, 0); g.scale(-1, 1); g.drawImage(f, -SPRITE_W / 2, F - SPRITE_H); g.restore();
    R('rgba(40,10,40,0.25)', fx - 7, F, 14, 1);
    const x = fx - 27, y = F - 23, w = 28, h = 14;               // 카메라 몸체 (얼굴 앞)
    R('#4a3047', x - 1, y - 1, w + 2, h + 2);
    R('#6f6390', x, y, w, h); R('#8a7fae', x, y, w, 2); R('#ff9ec4', x, y + 4, w, 2);
    R('#4a3047', x + 17, y - 6, 9, 6); R(flash ? '#ffffff' : '#fff2a8', x + 18, y - 5, 7, 4);   // 플래시
    R('#4a3047', x + 4, y - 3, 6, 3); R('#e9679b', x + 5, y - 2, 4, 2);                        // 셔터 버튼
    R(blink ? '#ff4d6d' : '#7a3048', x + 23, y + 8, 3, 3);                                       // 촬영 직전 빨간 불
    const cx = x + 9, cy = y + 7;                                                                // 렌즈
    for (const [r, c] of [[8, '#4a3047'], [7, '#cfc6dd'], [6, '#4a3047'], [5, '#3a3550'], [4, '#5b7fd1'], [2, '#8be9fd']])
      for (let j = -r; j <= r; j++) { const hw = Math.round(Math.sqrt(r * r - j * j)); R(c, cx - hw, cy + j, hw * 2 + 1, 1); }
    R('#ffffff', cx - 3, cy - 3, 2, 2); R('#ffffff', cx + 2, cy + 2, 1, 1);
    R('#ffdcc2', x + w - 2, y + h - 3, 4, 4); R('#4a3047', x + w - 2, y + h + 1, 4, 1);          // 쥔 손
    if (flash) { g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.fillRect(x + 21 + Math.round(Math.cos(a) * 8), y - 3 + Math.round(Math.sin(a) * 8), 2, 2); } }
  }

  class PhotoGame {
    constructor(o = {}) {
      this.title = '포토타임';
      this.help = '팬이 말한 포즈 버튼을, 위쪽 막대의 표시가 분홍 칸에 들어왔을 때 눌러요. 금색 줄에 가까울수록 인생샷! 너무 일찍 누르면 포즈가 풀려요. (키보드 1~4)';
      this.bg = makeBg('fanmeet');
      this.p = new Particles();
      this.total = o.short ? 5 : 10; this.n = 0; this.score = 0; this.perfect = 0; this.t = 0;
      this.pose = null; this.poseT = 0; this.pressT = -9; this.flash = 0;
      this.next(1.2);
    }
    buttons() { return PHOTO_POSES.map((p, i) => ({ id: p.id, label: p.label, icon: poseIcon(p.pose), num: i + 1, keys: [p.key, 'Numpad' + (i + 1)], cls: 'emo photo' })); } // 포즈 그림으로 바로 찾게
    next(delay) {
      if (this.n >= this.total) { this.doneAt = this.t + 1; return; }
      this.req = pickOne(PHOTO_POSES);
      const span = Math.max(1.1, 2.1 - this.n * 0.1);
      this.shotAt = this.t + delay + span; this.span = span;
      this.caption = '';
    }
    press(id) {
      const p = PHOTO_POSES.find((x) => x.id === id); if (!p) return;
      this.pose = p; this.poseT = 0.45; this.pressT = this.t;
      SFX.tone(880, 0.04, 'square', 0.03);
    }
    update(dt) {
      this.t += dt; this.poseT -= dt; this.flash -= dt; this.snapT = (this.snapT || 0) - dt; this.p.update(dt);
      if (this.poseT <= 0) this.pose = null;
      if (this.doneAt) { if (this.t >= this.doneAt) this.done = true; return; }
      if (this.t >= this.shotAt) {
        this.n++; this.flash = 0.18; this.snapT = 0.5; SFX.tone(1800, 0.05, 'square', 0.05);
        const ok = this.pose && this.pose.id === this.req.id;
        if (ok) {
          const lag = this.t - this.pressT, perf = lag <= 0.22;
          this.score += perf ? 1 : 0.7; if (perf) this.perfect++; this.combo = (this.combo || 0) + 1;
          this.judge = perf ? '찰칵! 인생샷!' : '찰칵! 좋아요!';
          for (let i = 0; i < 4; i++) this.p.icon('heart', 200 + rnd(-10, 10), F - 44, '#ff8fab');
        } else {
          this.judge = this.pose ? '앗, 다른 포즈!' : '찰칵… 눈 감았어요'; this.combo = 0;
          SFX.bad();
        }
        this.next(0.7);
      }
    }
    draw(g) {
      g.drawImage(this.bg.canvas, 0, 0);
      const pp = this.pose ? { pose: this.pose.pose, dy: 0 } : celeb(this, 'idle' + (Math.floor(this.t * 2) % 2));
      drawBunny(g, 90, F + pp.dy, pp.pose, 1, 1, { happy: true });
      if (this.pose) { // 포즈 강조 장식
        const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
        const ox = 81, oy = F - 32;
        if (this.pose.id === 'heart') ['.oo.oo.', 'oppoppo', 'oppppPo', '.oppPo.', '..oPo..', '...o...'].forEach((r, j) => [...r].forEach((c, i) => c !== '.' && R(c === 'o' ? '#4a3047' : c === 'P' ? '#e9679b' : '#ff9ec4', ox + 5 + i, oy - 7 + j, 1, 1)));
        if (this.pose.id === 'poke') { R('#ff6f9f', ox + 2, oy + 12, 1, 1); R('#ff6f9f', ox + 15, oy + 12, 1, 1); R('#fff2a8', ox + 1, oy + 11, 1, 1); R('#fff2a8', ox + 16, oy + 11, 1, 1); }
        if (this.pose.id === 'puff') { R('#ffffff', ox + 16, oy + 11, 1, 1); R('#ff9ec4', ox + 17, oy + 13, 1, 1); R('#ffffff', ox + 17, oy + 16, 1, 1); }
        if (this.pose.id === 'cat') for (const cx of [ox + 3, ox + 14]) { R('#4a3047', cx, oy + 4, 1, 1); R('#4a3047', cx - 1, oy + 5, 3, 1); R('#4a3047', cx - 2, oy + 6, 5, 1); R('#ffc6da', cx, oy + 5, 1, 1); R('#ffc6da', cx - 1, oy + 6, 3, 1); }
      }
      // 카메라 든 팬 + 셔터 카운트다운
      drawFanCamera(g, 210, this.flash > 0, !this.doneAt && (this.shotAt - this.t) / this.span < 0.18 && Math.floor(this.t * 12) % 2 === 0);
      if (this.flash > 0) { g.fillStyle = `rgba(255,255,255,${this.flash * 4})`; g.fillRect(0, 0, W, H); }
      this.drawTiming(g);
      this.p.draw(g);
    }
    // 셔터 타이밍 막대: 표시가 오른쪽 '찰칵' 칸으로 미끄러져 간다. 분홍 칸 = 누르면 찍히는 구간, 금색 = 인생샷
    drawTiming(g) {
      if (this.doneAt || !this.req) return;
      const left = this.shotAt - this.t; if (left > this.span) return;
      const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
      const x0 = 34, w = 156, y = 6, h = 9;
      const win = Math.min(w * 0.45, 0.45 / this.span * w), perf = Math.min(win, 0.22 / this.span * w);
      R('#4a3047', x0 - 2, y - 2, w + 4, h + 4); R('#fff6fb', x0, y, w, h);
      const inWin = left <= 0.45;
      R(inWin && Math.floor(this.t * 14) % 2 ? '#ff6f9f' : '#ffb3cd', x0 + w - win, y, win, h);
      R('#ffd166', x0 + w - perf, y, perf, h);
      R('#4a3047', x0 + w - win - 1, y, 1, h);
      const mx = Math.round(x0 + w * clamp01(1 - left / this.span));
      R('#4a3047', mx - 2, y - 4, 5, h + 8); R(inWin ? '#ffffff' : '#7ad7ff', mx - 1, y - 3, 3, h + 6);
      // 오른쪽 끝 카메라
      R('#4a3047', x0 + w + 4, y - 1, 12, 9); R('#cfc6dd', x0 + w + 5, y, 10, 7); R('#4a3047', x0 + w + 8, y + 1, 4, 4); R('#7ad7ff', x0 + w + 9, y + 2, 2, 2); R('#4a3047', x0 + w + 6, y - 3, 4, 2);
    }
    get hud() { return `${Math.min(this.n + 1, this.total)} / ${this.total}장`; }
    // 팬 머리 위 말풍선 + 3·2·1·찰칵 카운트다운 (화면 위 HTML로 크게)
    get bubble() { return this.doneAt || !this.req ? null : { text: `${this.req.label} 해 주세요!`, x: 206, y: F - 38 }; }
    get count() {
      if (this.snapT > 0) return '찰칵!';
      if (this.doneAt || !this.req) return '';
      const left = this.shotAt - this.t;
      if (left > this.span) return '';
      if (left <= 0.45) return '지금!';
      return String(Math.min(3, Math.ceil((left - 0.45) / (this.span - 0.45) * 3)));
    }
    result() {
      return { score: clamp01(this.score / this.total), lines: [`성공한 사진 ${Math.round(this.score * 10) / 10} / ${this.total}`, `인생샷 ${this.perfect}장`] };
    }
  }

  // =========================================================
  // 8. 하트 날리기 (단독 콘서트)
  // =========================================================
  class HeartsGame {
    constructor(o = {}) {
      this.title = '하트 날리기';
      this.help = '객석 다섯 줄 중 빛기둥이 켜진 줄을 눌러 하트를 날려요! 그 줄이면 화면 위쪽 어디를 눌러도 돼요. 금색 "앵콜" 구역은 3점. 엉뚱한 곳을 누르면 감점! (키보드 1~5)';
      this.bg = makeBg('concert');
      this.p = new Particles();
      this.dur = o.short ? 14 : 22; this.target = o.short ? 14 : 24;
      this.t = 0; this.pts = 0; this.hit = 0; this.miss = 0; this.calls = []; this.spawn = 0.6; this.flying = []; this.taps = [];
    }
    // 버튼 없이 화면(객석)을 직접 누른다 — 키보드 1~5는 그대로
    buttons() { return [1, 2, 3, 4, 5].map((i) => ({ id: 'z' + i, label: String(i), keys: ['Digit' + i, 'Numpad' + i], cls: 'zone', hidden: true })); }
    zoneX(i) { return 22 + i * 45; }
    press(id) {
      const i = +id.slice(1) - 1, c = this.calls.find((x) => x.z === i);
      this.flying.push({ x: W / 2, y: F - 30, tx: this.zoneX(i), ty: H - 16, t: 0 });
      if (c) {
        this.calls = this.calls.filter((x) => x !== c);
        const v = c.gold ? 3 : 1; this.pts += v; this.hit++; this.combo = (this.combo || 0) + 1;
        this.judge = c.gold ? '앵콜 +3!' : '꺄아~!'; SFX.coin();
        for (let k = 0; k < (c.gold ? 6 : 3); k++) this.p.icon('heart', this.zoneX(i) + rnd(-8, 8), H - 30, c.gold ? '#ffd166' : '#ff8fab', { vy: -40 });
      } else { this.pts = Math.max(0, this.pts - 1); this.miss++; this.combo = 0; SFX.bad(); }
    }
    // 화면 어디든 누른 가로 위치 = 구역. 폰에서 손가락이 경계에 걸쳐도, 바로 옆 칸이 환호 중이면 그쪽으로 봐준다
    pointer(x, y, type) {
      if (type !== 'pointerdown') return;
      let z = Math.max(0, Math.min(4, Math.floor(x / 45)));
      if (!this.calls.find((c) => c.z === z)) {
        const near = this.calls.filter((c) => Math.abs(this.zoneX(c.z) - x) < 34).sort((a, b) => Math.abs(this.zoneX(a.z) - x) - Math.abs(this.zoneX(b.z) - x))[0];
        if (near) z = near.z;
      }
      this.taps.push({ x, y, t: 0 });
      this.press('z' + (z + 1));
    }
    update(dt) {
      this.t += dt; this.p.update(dt);
      for (const f of this.flying) f.t += dt * 3;
      for (const q of this.taps) q.t += dt * 3; this.taps = this.taps.filter((q) => q.t < 1);
      this.flying = this.flying.filter((f) => f.t < 1);
      for (const c of this.calls) c.life -= dt;
      const gone = this.calls.filter((c) => c.life <= 0); if (gone.length) this.miss += 0;
      this.calls = this.calls.filter((c) => c.life > 0);
      this.spawn -= dt;
      if (this.spawn <= 0 && this.t < this.dur - 0.5) {
        const prog = this.t / this.dur;
        this.spawn = rnd(0.35, 0.7) * (1 - prog * 0.35);
        const free = [0, 1, 2, 3, 4].filter((z) => !this.calls.find((c) => c.z === z));
        if (free.length) { const life = 1.45 - prog * 0.5; this.calls.push({ z: pickOne(free), gold: Math.random() < 0.15, life, max: life }); }
      }
      if (this.t >= this.dur) this.done = true;
    }
    draw(g) {
      g.drawImage(this.bg.canvas, 0, 0);
      timeBar(g, W / 2 - 50, 4, 100, 1 - this.t / this.dur, '#ff8fab');
      // 환호하는 구역은 위에서 아래까지 세로 빛기둥 — 그 줄 어디를 눌러도 된다
      for (const c of this.calls) {
        const x = this.zoneX(c.z), a = 0.15 + 0.08 * (0.5 + 0.5 * Math.sin(this.t * 12));
        g.fillStyle = c.gold ? `rgba(255,214,120,${a + 0.04})` : `rgba(255,170,200,${a})`; g.fillRect(x - 21, 12, 42, H - 12);
        g.fillStyle = c.gold ? 'rgba(255,214,120,0.5)' : 'rgba(255,190,214,0.45)'; g.fillRect(x - 21, 12, 1, H - 12); g.fillRect(x + 20, 12, 1, H - 12);
        const hy = 20 + Math.round(Math.sin(this.t * 8) * 1.5); // 줄 꼭대기 하트 표시
        g.fillStyle = '#4a3047'; g.fillRect(x - 5, hy - 1, 4, 1); g.fillRect(x + 1, hy - 1, 4, 1); g.fillRect(x - 6, hy, 13, 4); g.fillRect(x - 5, hy + 4, 11, 1); g.fillRect(x - 4, hy + 5, 9, 1); g.fillRect(x - 3, hy + 6, 7, 1); g.fillRect(x - 2, hy + 7, 5, 1); g.fillRect(x - 1, hy + 8, 3, 1);
        g.fillStyle = c.gold ? '#ffd166' : '#ff8fab'; g.fillRect(x - 4, hy, 3, 1); g.fillRect(x + 2, hy, 3, 1); g.fillRect(x - 5, hy + 1, 11, 3); g.fillRect(x - 4, hy + 4, 9, 1); g.fillRect(x - 3, hy + 5, 7, 1); g.fillRect(x - 2, hy + 6, 5, 1); g.fillRect(x - 1, hy + 7, 3, 1);
        g.fillStyle = '#fff'; g.fillRect(x - 4, hy + 1, 2, 1);
      }
      g.fillStyle = 'rgba(255,255,255,0.10)'; for (let i = 1; i < 5; i++) g.fillRect(i * 45 - 1, F + 4, 1, H - F - 4); // 객석 구역 경계
      const hp = celeb(this, this.flying.length ? 'cheer' : (Math.floor(this.t * 2.5) % 2 ? 'sing' : 'sing2'));
      drawBunny(g, W / 2, F + hp.dy, hp.pose);
      if (this.bg.world.front) this.bg.world.front(g); // 응원봉 객석
      for (let i = 0; i < 5; i++) { // 구역 번호
        const x = this.zoneX(i), c = this.calls.find((q) => q.z === i);
        if (c) {
          // 객석 팬이 든 피켓 (토끼 얼굴을 가리지 않게 객석 쪽에)
          const sy = H - 22;
          g.fillStyle = '#4a3047'; g.fillRect(x - 8, sy, 16, 11); g.fillRect(x - 1, sy + 11, 2, 4); g.fillStyle = c.gold ? '#ffd166' : '#fffaf4'; g.fillRect(x - 7, sy + 1, 14, 9);
          g.fillStyle = c.gold ? '#a0581c' : '#e8435a'; g.fillRect(x - 4, sy + 4, 2, 3); g.fillRect(x + 2, sy + 4, 2, 3); g.fillRect(x - 2, sy + 6, 4, 2);
          timeBar(g, x - 10, sy - 5, 20, c.life / c.max, '#ffd166');
        }
        g.fillStyle = 'rgba(255,255,255,0.5)'; for (let k = 0; k < i + 1; k++) g.fillRect(x - i * 2 + k * 4, H - 3, 2, 2);
      }
      for (const f of this.flying) {
        const x = Math.round(f.x + (f.tx - f.x) * f.t), y = Math.round(f.y + (f.ty - f.y) * f.t - Math.sin(f.t * Math.PI) * 20);
        g.fillStyle = '#ff8fab'; g.fillRect(x - 2, y - 1, 2, 2); g.fillRect(x + 1, y - 1, 2, 2); g.fillRect(x - 2, y, 5, 2); g.fillRect(x - 1, y + 2, 3, 1); g.fillRect(x, y + 3, 1, 1);
      }
      for (const q of this.taps) { // 누른 자리 동그라미
        const r = 3 + q.t * 9; g.fillStyle = `rgba(255,255,255,${0.55 * (1 - q.t)})`;
        g.fillRect(Math.round(q.x - r), Math.round(q.y), Math.round(r * 2), 1); g.fillRect(Math.round(q.x), Math.round(q.y - r), 1, Math.round(r * 2));
        g.fillRect(Math.round(q.x - r * 0.7), Math.round(q.y - r * 0.7), 2, 2); g.fillRect(Math.round(q.x + r * 0.7) - 1, Math.round(q.y - r * 0.7), 2, 2);
        g.fillRect(Math.round(q.x - r * 0.7), Math.round(q.y + r * 0.7) - 1, 2, 2); g.fillRect(Math.round(q.x + r * 0.7) - 1, Math.round(q.y + r * 0.7) - 1, 2, 2);
      }
      this.p.draw(g);
    }
    get hud() { return `하트 ${this.pts}점`; }
    result() {
      return { score: clamp01(this.pts / this.target), lines: [`받아 준 환호 ${this.hit}번`, `헛손질 ${this.miss}번`, `점수 ${this.pts} / 목표 ${this.target}`] };
    }
  }

  const GAMES = { sign: SignGame, photo: PhotoGame, hearts: HeartsGame, rhythm: RhythmGame, dance: DanceGame, acting: ActingGame, busk: BuskGame, audition: AuditionGame };
  // ---------- 대본 외우기: 대사를 외웠다가 빈칸 단어 고르기 ----------
  const SCRIPT_LINES = [
    ['오늘 밤 이 {무대} 위에서 나는 {별}이 될 거야', ['객석', '당근', '구름', '달']],
    ['{당근} 한 개를 훔친 죄로 {열아홉} 해를 갇혀 지냈지', ['사과', '스무', '일곱', '빵']],
    ['가면 뒤의 {음악}은 밤의 {노래}가 되리라', ['미소', '바람', '그림자', '편지']],
    ['{빨간} 부츠를 신으면 {누구}나 주인공이야', ['파란', '하얀', '아무도', '오직']],
    ['우리가 {함께}라면 이 {바리케이드}도 두렵지 않아', ['혼자', '성벽', '무대', '따로']],
    ['{달빛} 아래 춤추는 {토끼}의 노래를 들어 봐', ['햇빛', '별빛', '고양이', '다람쥐']],
    ['{커튼}이 오르면 나는 더 이상 {겁쟁이}가 아니야', ['조명', '막', '영웅', '바보']],
    ['{편지} 한 장에 담은 {스무} 해의 마음', ['노래', '사진', '열', '서른']],
    ['{조명}이 꺼져도 {박수}는 계속될 거야', ['음악', '무대', '노래', '눈물']],
    ['{시간}을 되돌릴 수 있다면 다시 {너}를 만날래', ['계절', '기억', '나', '무대']],
    ['{바다} 건너 {등대}의 불빛을 따라가', ['하늘', '강', '별', '창문']],
    ['내 {심장}이 {박자}를 놓치지 않게', ['노래', '대사', '마음', '걸음']],
  ];
  class ScriptGame {
    get sayAt() { return { x: 86, y: F - 66 }; }
    get sayTag() { return this.phase === 'memo' ? '외워요' : this.phase === 'ask' ? '빈칸 채우기' : ''; } // 말풍선 앞 뱃지
    constructor(o = {}) {
      this.title = '대본 외우기';
      this.help = '대사가 잠깐 보여요. 어느 단어가 문제로 나올지 몰라요! 문장을 통째로 외웠다가, 갑자기 생긴 빈칸에 맞는 단어를 순서대로 골라요. 빨리 고를수록 점수가 높아요. (키보드 1~4)';
      this.bg = makeBg('classroom');
      this.p = new Particles();
      this.rounds = SCRIPT_LINES.slice().sort(() => Math.random() - 0.5).slice(0, o.short ? 3 : 5);
      this.i = -1; this.score = 0; this.total = 0; this.perfect = 0; this.t = 0; this.pose = 'idle0'; this.padVersion = 0;
      this.next();
    }
    next() {
      this.i++;
      if (this.i >= this.rounds.length) { this.done = true; return; }
      const [line, wrong] = this.rounds[this.i];
      this.words = [...line.matchAll(/\{(.+?)\}/g)].map((m) => m[1]);
      this.line = line; this.wrong = wrong; this.k = 0;
      this.phase = 'memo'; this.limit = this.left = Math.max(2.8, 4 - this.i * 0.25); this.pose = 'hold'; // 어디가 문제인지 모르니 조금 더 길게
      this.caption = line.replace(/\{(.+?)\}/g, '$1'); // 문제 낼 단어는 미리 안 알려 준다
      this.opts = ['…', '…', '…', '…']; this.padVersion++;
    }
    ask() {
      const ans = this.words[this.k];
      const pool = this.wrong.concat(this.words.filter((w, j) => j !== this.k)).filter((w) => w !== ans);
      this.opts = [ans].concat(pool.sort(() => Math.random() - 0.5).slice(0, 3)).sort(() => Math.random() - 0.5);
      this.phase = 'ask'; this.limit = this.left = 4; this.pose = 'idle0'; this.padVersion++;
      let n = 0;
      this.caption = this.line.replace(/\{(.+?)\}/g, (m, w) => { const j = n++; return j < this.k ? `[${w}]` : j === this.k ? '[ ? ]' : '[ ___ ]'; });
    }
    buttons() { return this.opts.map((w, i) => ({ id: 'w' + i, label: `${i + 1} ${w}`, keys: ['Digit' + (i + 1), 'Numpad' + (i + 1)], cls: 'word' })); }
    press(id) {
      if (this.phase !== 'ask') return;
      const w = this.opts[+id.slice(1)], ok = w === this.words[this.k];
      this.total++;
      if (ok) {
        const pts = 0.7 + 0.3 * (this.left / this.limit); this.score += pts; this.combo = (this.combo || 0) + 1;
        if (pts > 0.9) this.perfect++;
        this.judge = pts > 0.9 ? '완벽해요!' : '정답!'; SFX.good(); this.pose = 'cheer';
        for (let i = 0; i < 4; i++) this.p.icon(pickOne(['star', 'heart']), W / 2 + rnd(-20, 20), F - rnd(40, 70), pickOne(['#ffd166', '#ff8fab']));
      } else { this.combo = 0; this.judge = `정답은 [${this.words[this.k]}]`; SFX.bad(); this.pose = 'emoSurprise'; }
      this.k++;
      this.phase = 'react'; this.timer = 0.9;
    }
    update(dt) {
      this.t += dt; this.p.update(dt);
      if (this.phase === 'memo') { this.left -= dt; if (this.left <= 0) this.ask(); }
      else if (this.phase === 'ask') {
        this.left -= dt;
        if (this.left <= 0) { this.total++; this.combo = 0; this.judge = `시간 초과! [${this.words[this.k]}]`; SFX.bad(); this.k++; this.phase = 'react'; this.timer = 0.9; this.pose = 'emoFear'; }
      } else if (this.phase === 'react') {
        this.timer -= dt;
        if (this.timer <= 0) { if (this.k < this.words.length) this.ask(); else this.next(); }
      }
    }
    draw(g) {
      g.drawImage(this.bg.canvas, 0, 0);
      if (this.phase === 'memo' || this.phase === 'ask') timeBar(g, W / 2 - 50, F + 10, 100, this.left / this.limit);
      // 대본 종이
      const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
      R('#4a3047', 150, 30, 46, 34); R(this.phase === 'memo' ? '#fffaf4' : '#eee6f2', 151, 31, 44, 32);
      for (let i = 0; i < 5; i++) R(this.phase === 'memo' ? (i % 2 ? '#e9679b' : '#b6a6c8') : '#d9cfe2', 155, 36 + i * 5, 30 - (i % 3) * 6, 2);
      if (this.phase === 'ask') { R('#e9679b', 168, 38, 8, 2); R('#e9679b', 174, 40, 2, 4); R('#e9679b', 170, 44, 4, 2); R('#e9679b', 170, 48, 4, 2); } // ?
      const ap = celeb(this, this.pose === 'hold' ? (Math.floor(this.t * 1.4) % 2 ? 'hold' : 'idle0') : this.pose);
      drawBunny(g, 86, F + 2 + ap.dy * 2, ap.pose, 1, 2);
      this.p.draw(g);
    }
    get hud() { return `${Math.min(this.i + 1, this.rounds.length)} / ${this.rounds.length}장`; }
    result() {
      const n = this.rounds.reduce((t, r) => t + (r[0].match(/\{/g) || []).length, 0);
      return { score: clamp01(this.score / n), lines: [`맞힌 단어 ${Math.round(this.score / n * 100)}점`, `완벽 ${this.perfect}개`] };
    }
  }

  GAMES.script = ScriptGame;

  // =========================================================
  // 탭댄스 (댄스 클래스): 떨어지는 발 모양에 맞춰 왼발·오른발
  // =========================================================
  class TapGame {
    constructor(o = {}) {
      this.title = '탭댄스';
      this.help = '떨어지는 발 모양이 발판에 닿을 때 왼발·오른발을 눌러요. 버튼 대신 무대 왼쪽·오른쪽 절반을 톡 눌러도 돼요. 탁! 탁! 리듬을 타요. (키보드 ← → 또는 F J)';
      this.bg = makeBg('dance');
      this.p = new Particles();
      this.beat = 60 / 120; this.speed = 66; this.hitY = 92; this.padX = [86, 138];
      const bars = o.short ? 4 : 8;
      // 한 마디(8칸) 패턴: L/R/쉼(.) — 점점 빨라지는 탭 리듬
      const PAT = ['L.R.L.R.', 'L.L.R.R.', 'LRL.RLR.', 'L.RLR.L.', 'LR.LR.LR', 'L..RL..R', 'LRLR..LR', 'RLRL.R.L'];
      this.notes = [];
      for (let b = 0; b < bars; b++) {
        const pat = PAT[Math.min(PAT.length - 1, Math.floor(b * PAT.length / bars) + (Math.random() < 0.4 ? 1 : 0))];
        [...pat].forEach((c, i) => { if (c !== '.') this.notes.push({ t: 2.4 + (b * 8 + i) * this.beat / 2, lane: c === 'L' ? 0 : 1, j: null }); });
      }
      this.end = this.notes[this.notes.length - 1].t + 1.2;
      this.t = 0; this.lastBeat = -1; this.flash = [0, 0]; this.step = 0; this.foot = 0;
      this.c = { perfect: 0, good: 0, miss: 0, wrong: 0 }; this.combo = 0; this.best = 0; this.judge = '';
    }
    buttons() {
      return [
        { id: 'l', label: '◀ 왼발', keys: ['ArrowLeft', 'KeyF', 'KeyA'], cls: 'tall' },
        { id: 'r', label: '오른발 ▶', keys: ['ArrowRight', 'KeyJ', 'KeyD'], cls: 'tall' },
      ];
    }
    // 무대를 직접 톡: 왼쪽 절반 = 왼발, 오른쪽 절반 = 오른발 (여러 손가락 동시에도)
    pointer(x, y, type) { if (type === 'pointerdown') this.press(x < W / 2 ? 'l' : 'r'); }
    press(id) {
      const lane = id === 'l' ? 0 : 1;
      this.flash[lane] = 0.12; this.foot = lane; this.step = 0.22;
      let best = null, bd = 9;
      for (const n of this.notes) { if (n.j || n.lane !== lane) continue; const d = Math.abs(n.t - this.t); if (d < bd) { bd = d; best = n; } }
      if (best && bd <= 0.15) {
        best.j = bd <= 0.07 ? 'perfect' : 'good';
        this.c[best.j]++; this.combo++; this.best = Math.max(this.best, this.combo);
        this.judge = best.j === 'perfect' ? 'PERFECT!' : 'GOOD';
        SFX.tone(lane ? 1900 : 1600, 0.035, 'square', 0.05); SFX.tone(lane ? 950 : 800, 0.03, 'triangle', 0.04); // 탁!
        this.p.icon(best.j === 'perfect' ? 'star' : 'spark', this.padX[lane], this.hitY - 4, best.j === 'perfect' ? '#ffd166' : '#8be9fd', { vx: rnd(-14, 14), vy: -34 });
      } else { this.c.wrong++; this.combo = 0; this.judge = '삐끗!'; SFX.tone(150, 0.07, 'sawtooth', 0.03); }
    }
    update(dt) {
      this.t += dt; this.flash[0] -= dt; this.flash[1] -= dt; this.step -= dt;
      const b = Math.floor((this.t - 2.4) / this.beat);
      if (b > this.lastBeat && b >= 0 && this.t < this.end - 1) { this.lastBeat = b; SFX.tick(); }
      for (const n of this.notes) if (!n.j && this.t > n.t + 0.15) { n.j = 'miss'; this.c.miss++; this.combo = 0; this.judge = 'MISS'; }
      this.p.update(dt);
      if (this.t >= this.end) this.done = true;
    }
    draw(g) {
      g.drawImage(this.bg.canvas, 0, 0);
      const foot = (x, y, col, flip) => { // 발 모양 (작은 구두)
        g.fillStyle = '#4a3047'; g.fillRect(x - 5, y - 3, 10, 7);
        g.fillStyle = col; g.fillRect(x - 4, y - 2, 8, 5);
        g.fillStyle = '#ffffff'; g.fillRect(flip ? x + 1 : x - 3, y - 1, 2, 2);
        g.fillStyle = '#d9a94a'; g.fillRect(x - 4, y + 2, 8, 1); // 탭 쇠
      };
      this.padX.forEach((x, i) => { // 발판
        g.fillStyle = 'rgba(74,48,71,0.25)'; g.fillRect(x - 9, 10, 18, this.hitY - 4);
        g.fillStyle = this.flash[i] > 0 ? '#ffffff' : (i ? '#bfe3ff' : '#ffc6da');
        g.fillRect(x - 10, this.hitY - 6, 20, 1); g.fillRect(x - 10, this.hitY + 5, 20, 1); g.fillRect(x - 10, this.hitY - 6, 1, 12); g.fillRect(x + 9, this.hitY - 6, 1, 12);
      });
      for (const n of this.notes) {
        if (n.j && n.j !== 'miss') continue;
        const y = Math.round(this.hitY - (n.t - this.t) * this.speed);
        if (y < 4 || y > this.hitY + 14) continue;
        foot(this.padX[n.lane], y, n.j === 'miss' ? '#9a8fbd' : (n.lane ? '#6fd0f5' : '#ff8fab'), n.lane === 1);
      }
      const pose = this.step > 0 ? (this.foot ? 'dance1' : 'dance0') : 'idle' + (Math.floor(this.t / this.beat) % 2);
      const rp = celeb(this, pose);
      drawBunny(g, 112, F + rp.dy, rp.pose, this.foot ? 1 : -1);
      this.p.draw(g);
    }
    get hud() { return `콤보 ${this.combo}`; }
    result() {
      const n = this.notes.length;
      return { score: clamp01((this.c.perfect + this.c.good * 0.6 - this.c.wrong * 0.25) / n), lines: [`PERFECT ${this.c.perfect}`, `GOOD ${this.c.good}`, `MISS ${this.c.miss}`, `최대 콤보 ${this.best}`] };
    }
  }
  GAMES.tap = TapGame;

  // =========================================================
  // 고음 뽑기 (보컬 트레이닝): 연타로 목소리 게이지를 끌어올려 ★까지! 마지막엔 높은 도로 유리잔 쨍그랑
  // =========================================================
  const NOTE_NAMES = ['도', '레', '미', '파', '솔', '라', '시', '높은 도'];
  const NOTE_HZ = [523, 587, 659, 698, 784, 880, 988, 1046];
  const NOTE_COL = ['#ff9ec4', '#ffb38a', '#ffd166', '#9be3a8', '#8fd3ff', '#a993e6', '#d39cf0', '#ff6fa8'];
  class HighNoteGame {
    constructor(o = {}) {
      this.title = '고음 뽑기';
      this.help = '화면이나 버튼을 톡톡톡 연타해서 목소리를 끌어올려요! 손을 멈추면 음이 스르르 내려가요. ★ 표시까지 올리면 성공, 마지막 라운드는 높은 도까지! 양손 엄지로 번갈아 누르면 더 빨라요. (키보드 스페이스 · F · J 연타)';
      this.bg = makeBg('vocal');
      this.p = new Particles();
      this.goals = o.short ? [4, 7] : [4, 6, 7]; // 솔 → 시 → 높은 도
      this.decayK = o.short ? [0.26, 0.27] : [0.26, 0.27, 0.27];
      this.limit = 6; this.push = 0.075;
      this.r = -1; this.scores = []; this.reached = 0; this.combo = 0;
      this.t = 0; this.tapT = 0; this.taps = 0; this.crack = 0; this.broken = false; this.ring = 0; this.shards = [];
      this.gx = 118; this.gy = 16; this.gh = 82; this.mouth = [76, 60]; // 게이지 위치
      this.nextRound();
    }
    nextRound() {
      this.r++;
      if (this.r >= this.goals.length) { this.done = true; return; }
      this.v = 0; this.dv = 0; this.best = 0; this.note = 0; this.left = this.limit;
      this.phase = 'ready'; this.wait = 0.9; this.goal = this.goals[this.r] / 7;
      this.judge = this.r === this.goals.length - 1 ? `마지막! '${NOTE_NAMES[this.goals[this.r]]}'까지` : `'${NOTE_NAMES[this.goals[this.r]]}'까지 올려요!`;
    }
    buttons() {
      return [
        { id: 'a', label: '♪ 톡!', keys: ['Space', 'KeyF', 'ArrowLeft', 'ArrowUp'], cls: 'tall' },
        { id: 'b', label: '톡! ♪', keys: ['KeyJ', 'ArrowRight', 'Enter', 'NumpadEnter'], cls: 'tall' },
      ];
    }
    pointer(x, y, type) { if (type === 'pointerdown') this.press('a'); } // 무대 어디든 톡
    press() {
      if (this.phase !== 'sing') return;
      this.v = Math.min(1, this.v + this.push); this.dv = Math.min(1, this.dv + 0.02); this.tapT = 0.14; this.taps++;
      const n = Math.min(7, Math.floor(this.v * 7 + 0.0001));
      SFX.tone(NOTE_HZ[n], 0.05, 'triangle', 0.035);
      if (n > this.note) { this.note = n; SFX.tone(NOTE_HZ[n] * 2, 0.08, 'square', 0.025); }
      if (this.taps % 2 === 0) this.p.icon('note', this.mouth[0] + 4, this.mouth[1], NOTE_COL[n], { vx: rnd(16, 34), vy: -rnd(18, 36) });
      if (this.v >= this.goal - 0.0001) this.win();
    }
    win() {
      const bonus = clamp01(this.left / (this.limit * 0.4));
      this.scores.push(0.75 + 0.25 * bonus); this.reached++; this.combo++;
      this.phase = 'react'; this.wait = 1.3; this.ok = true;
      const last = this.r === this.goals.length - 1;
      if (last) { // 높은 도 — 유리잔 쨍그랑!
        this.broken = true; this.judge = '쨍그랑~!! 높은 도!';
        [2093, 2637, 3136, 2349, 2793].forEach((f, i) => setTimeout(() => SFX.tone(f, 0.09, 'square', 0.03), i * 45));
        for (let i = 0; i < 12; i++) this.shards.push({ x: 186 + rnd(-4, 4), y: 74 + rnd(-4, 4), vx: rnd(-50, 50), vy: rnd(-70, -20), r: Math.random() < 0.5 });
        for (let i = 0; i < 6; i++) this.p.icon(pickOne(['star', 'heart']), 186 + rnd(-14, 14), 70 + rnd(-8, 8), pickOne(['#ffd166', '#ff8fab']), { vy: -rnd(30, 50) });
      } else {
        this.crack = Math.max(this.crack, this.r + 1); this.ring = 0.8;
        this.judge = this.r === 0 ? '딩~ 유리잔이 울려요!' : '쩌적! 금이 갔어요!';
        SFX.tone(NOTE_HZ[this.goals[this.r]] * 2, 0.35, 'sine', 0.05); SFX.good();
      }
      for (let i = 0; i < 4; i++) this.p.icon('star', this.gx + 4 + rnd(-8, 8), this.gy + this.gh * (1 - this.goal), '#ffd166', { vy: -rnd(20, 40) });
    }
    update(dt) {
      this.t += dt; this.tapT -= dt; this.ring -= dt; this.p.update(dt);
      for (const s of this.shards) { s.vy += 160 * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y > 104) { s.y = 104; s.vx *= 0.5; s.vy = 0; } }
      if (this.phase === 'ready') { this.wait -= dt; if (this.wait <= 0) { this.phase = 'sing'; SFX.tick(); } }
      else if (this.phase === 'sing') {
        this.left -= dt;
        this.v = Math.max(0, this.v - this.decayK[this.r] * (0.25 + this.v) * dt);
        this.best = Math.max(this.best, this.v);
        const n = Math.min(7, Math.floor(this.v * 7 + 0.0001)); if (n < this.note) this.note = n;
        if (this.left <= 0) {
          this.scores.push(0.75 * clamp01(this.best / this.goal)); this.combo = 0; this.ok = false;
          this.phase = 'react'; this.wait = 1.3; this.judge = `아쉬워요! '${NOTE_NAMES[Math.min(7, Math.floor(this.best * 7 + 0.0001))]}'까지 올라갔어요`; SFX.bad();
        }
      } else if (this.phase === 'react') {
        this.v = Math.max(0, this.v - 0.8 * dt); this.wait -= dt; if (this.wait <= 0) this.nextRound();
      }
      this.dv += (this.v - this.dv) * Math.min(1, dt * 14);
    }
    draw(g) {
      g.drawImage(this.bg.canvas, 0, 0);
      const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
      if (this.phase === 'sing') timeBar(g, W / 2 - 50, 2, 100, this.left / this.limit, '#ff8fab');
      // --- 유리잔 (하얀 피아노 위) ---
      const sh = this.broken || this.phase !== 'sing' ? 0 : Math.round((Math.random() - 0.5) * 2 * Math.max(0, this.v - 0.6) * 3);
      const gx = 186 + sh, gy = 64;
      if (!this.broken) {
        R('#4a3047', gx - 5, gy, 11, 1); R('#4a3047', gx - 5, gy, 1, 8); R('#4a3047', gx + 5, gy, 1, 8); R('#4a3047', gx - 4, gy + 8, 9, 1); R('#4a3047', gx - 3, gy + 9, 7, 1);
        R('rgba(220,240,255,0.85)', gx - 4, gy + 1, 9, 7); R('rgba(255,150,190,0.7)', gx - 4, gy + 5, 9, 3); // 딸기 주스
        R('#ffffff', gx - 3, gy + 2, 1, 3);
        R('#4a3047', gx - 1, gy + 10, 3, 8); R('#e6f4ff', gx, gy + 10, 1, 8); R('#4a3047', gx - 4, gy + 18, 9, 2); R('#e6f4ff', gx - 3, gy + 18, 7, 1);
        if (this.crack >= 2) { R('#4a3047', gx + 1, gy + 1, 1, 2); R('#4a3047', gx + 2, gy + 3, 1, 2); R('#4a3047', gx + 1, gy + 5, 1, 1); }
        if (this.ring > 0) { const a = this.ring / 0.8, k = Math.round((1 - a) * 6); g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(gx - 8 - k, gy + 2, 1, 4); g.fillRect(gx + 8 + k, gy + 2, 1, 4); g.fillRect(gx - 10 - k, gy + 1, 1, 6); g.fillRect(gx + 10 + k, gy + 1, 1, 6); }
      } else {
        R('#4a3047', gx - 4, gy + 18, 9, 2); R('#4a3047', gx - 1, gy + 13, 3, 5); R('#e6f4ff', gx, gy + 13, 1, 5); // 남은 받침
      }
      for (const s of this.shards) { R('#4a3047', s.x - 1, s.y - 1, s.r ? 3 : 2, 2); R('#e6f4ff', s.x, s.y - 1, 1, 1); }
      // --- 목소리 게이지 ---
      const { gx: X, gy: Y, gh: Hh } = this;
      R('#4a3047', X - 1, Y - 1, 10, Hh + 2); R('#fffaf4', X, Y, 8, Hh);
      const fill = Math.round(Hh * this.dv);
      for (let yy = 0; yy < fill; yy++) { const n = Math.min(7, Math.floor((yy / Hh) * 7 + 0.0001)); R(NOTE_COL[n], X, Y + Hh - 1 - yy, 8, 1); }
      if (fill > 1) R('rgba(255,255,255,0.55)', X + 1, Y + Hh - fill, 2, fill);
      for (let n = 0; n <= 7; n++) { const yy = Y + Hh - Math.round(Hh * n / 7); R('#4a3047', X - 4, Math.min(Y + Hh - 1, yy), 3, 1); R(NOTE_COL[n], X - 6, Math.min(Y + Hh - 2, yy - 1), 2, 2); }
      if (this.r < this.goals.length) { // 이번 목표 ★
        const yy = Y + Hh - Math.round(Hh * this.goal), bob = Math.round(Math.sin(this.t * 6));
        for (let x = X - 1; x < X + 9; x += 2) R('#e9679b', x, yy, 1, 1);
        const sx = X + 12, sy = yy + bob;
        R('#4a3047', sx + 1, sy - 3, 1, 1); R('#4a3047', sx - 3, sy - 1, 9, 1); R('#4a3047', sx - 2, sy, 7, 3); R('#4a3047', sx - 3, sy + 3, 3, 1); R('#4a3047', sx + 3, sy + 3, 3, 1);
        R('#ffd166', sx, sy - 2, 3, 2); R('#ffd166', sx - 2, sy - 1, 7, 1); R('#ffd166', sx - 1, sy, 5, 2); R('#ffd166', sx - 2, sy + 2, 2, 1); R('#ffd166', sx + 3, sy + 2, 2, 1);
      }
      // --- 토끼 ---
      const pose = this.phase === 'react' ? (this.ok ? 'cheer' : 'emoShy') : this.phase === 'ready' ? 'idle0' : (this.tapT > 0 ? 'sing2' : 'sing');
      const bp = celeb(this, pose), bx = 70, by = F + 2 - Math.round(this.dv * 3) + bp.dy * 2;
      this.mouth = [bx + 6, by - 44];
      drawBunny(g, bx, by, bp.pose, 1, 2);
      this.p.draw(g);
    }
    get hud() { return `고음 ${Math.min(this.r + 1, this.goals.length)} / ${this.goals.length}`; }
    result() {
      const s = this.scores.reduce((a, b) => a + b, 0) / this.goals.length;
      return { score: clamp01(s), lines: [`성공한 고음 ${this.reached} / ${this.goals.length}`, this.broken ? '유리잔을 깼어요! 🥂' : '유리잔은 무사해요', `연타 ${this.taps}번`] };
    }
  }
  GAMES.high = HighNoteGame;

  // 폰·태블릿 조이스틱 조작: y = 위아래로 끌기(누르고 있기), x = 좌우로 끌기, dir4 = 방향으로 툭 튕기기(한 번 입력)
  // 폰에서도 조이스틱 없이 PC와 같은 버튼 + 무대 위 스와이프(누른 채 끌기)로 조작
  DanceGame.prototype.touchHelp = '토끼가 보여주는 동작 순서를 잘 기억했다가 똑같이 따라 해요! 방법은 두 가지예요. ① 양옆의 화살표 버튼을 눌러요. ② 무대 위를 손가락으로 쓱 밀어요: 위로 밀면 ▲, 아래로 밀면 ▼, 왼쪽으로 밀면 ◀, 오른쪽으로 밀면 ▶. 동작 하나에 한 번씩 짧게 밀고 손을 떼요.';
  Object.defineProperty(AuditionGame.prototype, 'joy', { get() { return this.sub && this.sub.joy; } });
  const JOY_HINT = { y: ['▲', '끌어 올리고', '끌어 내리기', '▼'], x: ['◀', '좌우로 끌어', '토끼 이동', '▶'], dir4: ['✦', '화살표 방향으로', '툭 튕기기', '✦'] };
  // 미니게임 최고 기록 (모든 회차·연습 합계, 브라우저 저장): { id: { s: 점수(0~1), g: 등급 } }
  const BEST_KEY = 'bunnystar-mini-best';
  const loadBest = () => { try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch (e) { return {}; } };
  function recordBest(id, score, grade) { // → 'new'(기록 경신) · 'first'(첫 기록) · null
    const d = loadBest(), old = d[id];
    if (old && old.s >= score) return null;
    d[id] = { s: score, g: grade }; try { localStorage.setItem(BEST_KEY, JSON.stringify(d)); } catch (e) {}
    return old ? { type: 'new', old } : { type: 'first' };
  }
  const INFO = [
    { id: 'rhythm', name: '음정 따라 부르기', act: '보컬 트레이닝', icon: 'mic' },
    { id: 'high', name: '고음 뽑기', act: '보컬 트레이닝', icon: 'mic' },
    { id: 'dance', name: '따라 춤추기', act: '댄스 클래스', icon: 'shoe' },
    { id: 'tap', name: '탭댄스', act: '댄스 클래스', icon: 'shoe' },
    { id: 'acting', name: '표정 연기', act: '연기 워크숍', icon: 'mask' },
    { id: 'busk', name: '당근 받기', act: '거리 공연', icon: 'guitar' },
    { id: 'audition', name: '종합 오디션', act: '시즌 오디션', icon: 'star' },
    { id: 'sign', name: '사인 따라 그리기', act: '퇴근길', icon: 'heart' },
    { id: 'photo', name: '포토타임', act: '팬미팅', icon: 'camera' },
    { id: 'hearts', name: '하트 날리기', act: '단독 콘서트', icon: 'balloon' },
    { id: 'script', name: '대본 외우기', act: '특강 강사 · 대학원 공부', icon: 'book' },
  ];

  // =========================================================
  // 실행기 (오버레이, 입력, 루프)
  // =========================================================
  const $ = (s) => document.querySelector(s);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { // 효과음도 함께 멈춤
    const c = SFX.ctx; if (!c) return;
    try { if (document.hidden) c.suspend(); else c.resume(); } catch (e) {}
  });
  const PORTRAIT_BLOCK = typeof matchMedia === 'function' ? matchMedia('(orientation: portrait) and (pointer: coarse)') : { matches: false };
  let active = null, paused = false; // paused: 스크린샷 창이 열려 있는 동안 멈춤

  function play(kind, opts = {}) {
    return new Promise((resolve) => {
      const ov = $('#ovl-mini'), cv = $('#cv-mini'), pad = $('#mini-pad');
      cv.width = W; cv.height = H;
      const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
      const game = new GAMES[kind](opts);
      const held = new Set();
      let padVer = -1, raf = 0, last = 0, phase = 'intro';
      active = game;

      $('#mini-title').textContent = game.title;
      const level = Math.max(0, Math.min(1, opts.level || 0)), speed = 1 + 0.3 * level; // 연차가 쌓일수록 빨라짐
      $('#mini-tag').textContent = opts.practice ? '연습' : level > 0.05 ? `미니게임 · 난이도 ${'★'.repeat(1 + Math.round(level * 2))}` : '미니게임';
      window.dispatchEvent(new Event('mini:start'));
      $('#mini-hud').textContent = '';
      // 게임 설명: 무대 위에 크게 띄운다 (시작하면 사라짐)
      const JOY_GUIDE = { y: '폰에서는 왼쪽 조이스틱을 위아래로 끌어요.', x: '폰에서는 왼쪽 조이스틱을 좌우로 끌어요.', dir4: '폰에서는 왼쪽 조이스틱을 화살표 방향으로 툭 튕겨요.' };
      const coarse = matchMedia('(pointer: coarse)').matches, inGame = document.body.classList.contains('in-game') && !document.body.classList.contains('ctrl-btn');
      const noKb = (t) => t.replace(/ · 키보드[^)·]*/g, '').replace(/ \(키보드[^)]*\)/g, ''); // 폰: 키보드 안내만 뺀다
      const helpTxt = coarse && game.touchHelp ? game.touchHelp : coarse ? (inGame && game.joy && JOY_GUIDE[game.joy] && kind !== 'audition' ? (game.keepHint ? noKb(game.help) : game.help.replace(/ \([^)]*\)$/, '')) + ' ' + JOY_GUIDE[game.joy] : noKb(game.help)) : game.help;
      $('#mini-help').textContent = ''; $('#mini-help').hidden = true;
      const guide = $('#mini-guide'); guide.innerHTML = '<b></b><p></p><div class="mg-btns"><button class="btn primary mg-start" type="button">시작!</button></div>'; // 안내 창 안에 버튼 (아래 버튼은 자리만 지킴)
      guide.querySelector('b').textContent = game.title || ''; guide.querySelector('p').textContent = helpTxt;
      guide.hidden = false; guide.classList.remove('in'); void guide.offsetWidth; guide.classList.add('in');
      $('#mini-caption').textContent = '';
      $('#mini-caption').hidden = true;
      const sndIco = () => { $('#mini-snd-ico').src = iconURL(SFX.on ? 'sound' : 'mute', 3); $('#mini-sound').setAttribute('aria-label', SFX.on ? '소리 켬' : '소리 끔'); }; sndIco();
      ov.hidden = false;
      game.draw(g);

      const keyMap = () => { const m = {}; for (const b of game.buttons()) for (const k of b.keys || []) m[k] = b.id; return m; };
      let keys = keyMap();

      // 조이스틱 (왼쪽) + 안내 카드 (오른쪽): 맞는 게임 · 터치 기기 · 게임 창에서만
      let joyMode = null, joyCur = null, joyFired = false, joyPid = null;
      const joyRelease = () => { if (joyCur && game.release) game.release(joyCur); joyCur = null; };
      function joyInput(nx, ny) {
        if (phase !== 'play') return;
        if (joyMode === 'dir4') {
          const m = Math.hypot(nx, ny);
          if (m < 0.3) { joyFired = false; return; }
          if (m > 0.62 && !joyFired) { joyFired = true; const d = Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? 'right' : 'left') : (ny > 0 ? 'down' : 'up'); game.press(d); if (game.release) game.release(d); }
          return;
        }
        const v = joyMode === 'y' ? ny : nx, want = v < -0.25 ? (joyMode === 'y' ? 'hi' : 'left') : v > 0.25 ? (joyMode === 'y' ? 'lo' : 'right') : null;
        if (want === joyCur) return;
        joyRelease(); if (want) { joyCur = want; game.press(want); }
      }
      function mountJoy() {
        const box = pad.querySelector('.mjoy'); if (!box) return;
        const knob = box.querySelector('.joy-knob');
        const mv = (e) => { const r = box.getBoundingClientRect(), R = Math.min(r.width, r.height) / 2; let nx = (e.clientX - r.left - r.width / 2) / R, ny = (e.clientY - r.top - r.height / 2) / R; const d = Math.hypot(nx, ny); if (d > 1) { nx /= d; ny /= d; }
          if (joyMode === 'y') nx = 0; if (joyMode === 'x') ny = 0; knob.style.transform = `translate(${nx * 75}%, ${ny * 75}%)`; box.classList.toggle('max', Math.hypot(nx, ny) > 0.95); joyInput(nx, ny); };
        const end = (e) => { if (e.pointerId !== joyPid) return; joyPid = null; knob.style.transform = ''; box.classList.remove('on', 'max'); joyRelease(); joyFired = false; };
        box.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); joyPid = e.pointerId; try { box.setPointerCapture(joyPid); } catch (_) {} box.classList.add('on'); mv(e); });
        box.addEventListener('pointermove', (e) => { if (e.pointerId === joyPid) mv(e); });
        for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(ev, end);
      }
      function renderPad(btns) {
        const sys = btns.every((b) => b.id.startsWith('__'));
        joyRelease(); joyMode = !sys && game.joy && matchMedia('(pointer: coarse)').matches && document.body.classList.contains('in-game') && !document.body.classList.contains('ctrl-btn') ? game.joy : null;
        if (joyMode) {
          const h = JOY_HINT[joyMode];
          pad.className = 'pad pad-joy pad-joy-' + joyMode;
          pad.innerHTML = `<div class="mjoy mjoy-${joyMode}" aria-label="조이스틱"><i class="joy-knob"></i></div><div class="mjoy-hint" aria-hidden="true"><b>${h[0]}</b><span>${h[1]}<br>${h[2]}</span><b>${h[3]}</b></div>`;
          mountJoy(); return;
        }
        pad.className = (sys ? 'pad pad-sys' : 'pad pad-' + kind) + (btns.length === 1 ? ' pad-one' : '');
        pad.innerHTML = btns.filter((b) => !b.hidden).map((b) => `<button class="btn ${b.cls || ''} ${b.primary ? 'primary' : ''}" data-id="${b.id}">${b.num ? `<i class="kn" aria-hidden="true">${b.num}</i>` : ''}${b.icon ? `<img src="${b.icon}" alt="">` : ''}<span>${b.label}</span></button>`).join('');
      }
      let popTimer = 0; let sayQuiet = 0; // START! 글자가 떠 있는 동안은 토끼 말풍선을 잠깐 미룸
      // 게임이 주는 말풍선·카운트다운 표시
      const bubEl = $('#mini-bubble'), cntEl = $('#mini-count');
      bubEl.hidden = true; cntEl.hidden = true; let lastCnt = '';
      function syncOverlay(gm) {
        const bb = gm.bubble;
        if (bb) {
          if (bubEl.textContent !== bb.text) { bubEl.textContent = bb.text; bubEl.classList.remove('in'); void bubEl.offsetWidth; bubEl.classList.add('in'); }
          bubEl.style.left = (bb.x / W * 100) + '%'; bubEl.style.top = (bb.y / H * 100) + '%'; bubEl.hidden = false;
        } else bubEl.hidden = true;
        const c = gm.count || '';
        if (c !== lastCnt) {
          lastCnt = c; cntEl.textContent = c; cntEl.hidden = !c;
          cntEl.classList.toggle('snap', c === '찰칵!'); cntEl.classList.toggle('now', c === '지금!');
          if (c) { cntEl.classList.remove('tick'); void cntEl.offsetWidth; cntEl.classList.add('tick'); if (c !== '찰칵!') SFX.tone(c === '지금!' ? 1047 : 660, 0.06, 'triangle', 0.05); }
        }
      }
      function pop(text, cls = '', ms = 0) {
        const el = $('#mini-pop');
        clearTimeout(popTimer);
        el.className = 'mini-pop ' + cls; if (window.pxSpan && window.pxOK(text)) el.innerHTML = window.pxSpan(text); else el.textContent = text; el.hidden = false;
        void el.offsetWidth; el.classList.add('show');
        if (ms) popTimer = setTimeout(hidePop, ms);
      }
      // 토끼 머리 위 말풍선: 꼬리 끝 = at(게임 좌표), 무대 밖으로 안 나가게 좌우를 붙잡는다
      const sayEl = $('#mini-say'); sayEl.hidden = true; sayEl.textContent = '';
      function say(text, at, tag = '') {
        if (!text) { sayEl.hidden = true; sayEl.dataset.t = ''; return; }
        const key = tag + '|' + text;
        const st = sayEl.parentNode, sw = st.clientWidth, sh = st.clientHeight;
        if (sayEl.dataset.t !== key) {
          const again = sayEl.dataset.t && sayEl.dataset.t.split('|')[1] === text; // 같은 문장에 뱃지만 바뀜 → 튀어나오지 않게
          sayEl.dataset.t = key; sayEl.innerHTML = (tag ? '<i class="say-tag"></i>' : '') + '<span></span>';
          if (tag) sayEl.firstChild.textContent = tag; sayEl.lastChild.textContent = text;
          sayEl.style.fontSize = Math.max(13, Math.round(sh * 0.062)) + 'px';
          sayEl.hidden = false; if (!again) { sayEl.classList.remove('in'); void sayEl.offsetWidth; sayEl.classList.add('in'); }
        }
        const tx = at.x / W * sw, ty = at.y / H * sh, w = sayEl.offsetWidth;
        const left = Math.max(6, Math.min(sw - w - 6, tx - w / 2));
        sayEl.style.left = left + 'px'; sayEl.style.top = ty + 'px';
        sayEl.style.setProperty('--tail', Math.max(14, Math.min(w - 14, tx - left)) + 'px');
      }
      function hidePop() { clearTimeout(popTimer); $('#mini-pop').hidden = true; }

      function onDown(e) {
        const b = e.target.closest('button'); if (!b) return;
        e.preventDefault();
        const id = b.dataset.id;
        if (id === '__start') return start();
        if (id === '__ok') return finish();
        if (id === '__close') return close();
        if (phase !== 'play') return;
        held.add(id); b.classList.add('on');
        try { b.setPointerCapture(e.pointerId); } catch (_) {}
        game.press(id);
      }
      function onUp(e) {
        const b = e.target.closest('button'); if (!b) return;
        const id = b.dataset.id;
        b.classList.remove('on');
        if (held.delete(id) && game.release) game.release(id);
      }
      function onCanvas(e) {
        if (phase !== 'play' || !game.pointer || (e.type === 'pointermove' && !e.buttons && e.pointerType === 'mouse')) return;
        if (e.type === 'pointerdown') { try { cv.setPointerCapture(e.pointerId); } catch (_) {} }
        const r = localRect(cv), pt = localPoint(e.clientX, e.clientY);
        game.pointer((pt.x - r.left) / r.width * W, (pt.y - r.top) / r.height * H, e.type);
      }
      function onKey(e) {
        if (e.target && e.target.tagName === 'INPUT') return;
        e.stopImmediatePropagation();
        if (e.type === 'keydown') {
          if (e.code === 'Escape') { e.preventDefault(); return close(); }
          if (phase === 'intro' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); return start(); }
          if (phase === 'result' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); return finish(); }
          const id = keys[e.code];
          if (!id || phase !== 'play') return;
          e.preventDefault();
          if (e.repeat) return;
          held.add(id); game.press(id);
          const b = pad.querySelector(`[data-id="${id}"]`); if (b) b.classList.add('on');
        } else {
          const id = keys[e.code]; if (!id) return;
          held.delete(id); if (game.release) game.release(id);
          const b = pad.querySelector(`[data-id="${id}"]`); if (b) b.classList.remove('on');
        }
      }
      pad.addEventListener('pointerdown', onDown);
      pad.addEventListener('pointerup', onUp); pad.addEventListener('pointercancel', onUp); pad.addEventListener('lostpointercapture', onUp);
      cv.addEventListener('pointerdown', onCanvas); cv.addEventListener('pointermove', onCanvas); cv.addEventListener('pointerup', onCanvas); cv.addEventListener('pointercancel', onCanvas);
      window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
      const soundBtn = $('#mini-sound');
      soundBtn.onclick = () => { SFX.on = !SFX.on; sndIco(); };

      $('#mini-close').onclick = () => close();
      renderPad([{ id: '__close', label: '닫기' }, { id: '__start', label: '시작!', primary: true }]); pad.classList.add('pad-result');
      guide.querySelector('.mg-start').addEventListener('click', (ev) => { ev.preventDefault(); start(); });
      

      async function start() {
        if (phase !== 'intro') return;
        phase = 'count';
        SFX.init();
        $('#mini-help').hidden = true; $('#mini-guide').hidden = true;
        renderPad(game.buttons()); padVer = game.pop ? -1 : (game.padVersion || 0); keys = keyMap();
        for (const n of ['3', '2', '1']) {
          pop(n); SFX.tone(660, 0.08, 'square', 0.04);
          await new Promise((r) => setTimeout(r, 600));
          if (phase === 'closed') return;
        }
        if (!game.pop) { pop('START!', '', 500); SFX.start(); sayQuiet = performance.now() + 520; }
        phase = 'play'; last = performance.now();
        raf = requestAnimationFrame(loop);
      }

      let lastPop = '';
      // ---------- 콤보 연출 ----------
      const fxp = new Particles();
      const stage = ov.querySelector('.mini-stage');
      const badge = $('#mini-combo');
      let lastCombo = 0, celebT = 0, fever = false;
      badge.hidden = true; stage.classList.remove('fever');
      const COLORS = ['#ff9ec4', '#ffd166', '#c9b8f4', '#a8e6cf', '#bfe3ff', '#ffffff'];
      const HEARTS = ['#ff9ec4', '#ffb3d1', '#ff8fb8', '#ff9ec4', '#c9b8f4']; // 레퍼런스처럼 분홍 하트 위주
      function jolt(big) { stage.classList.remove('jolt', 'jolt-big'); void stage.offsetWidth; stage.classList.add(big ? 'jolt-big' : 'jolt'); }
      function comboCheck() {
        const cb = game.combo || 0;
        if (cb > lastCombo) {
          if (cb >= 2) { badge.hidden = false; if (window.pxSpan) badge.innerHTML = window.pxSpan(`${cb} COMBO`); else badge.textContent = `${cb} COMBO`; badge.classList.remove('bump', 'big'); void badge.offsetWidth; badge.classList.add('bump'); }
          if (cb === 3 || cb === 5 || (cb >= 10 && cb % 5 === 0)) {
            celebT = 0.8;
            // 가운데 글자 대신: 콤보 배지가 크게 통통 + 배지·양옆 가장자리에서 하트·별 팡!
            badge.classList.remove('big'); void badge.offsetWidth; badge.classList.add('big');
            [523, 659, 784, 1046, 1319].forEach((f, i) => setTimeout(() => SFX.tone(f, 0.08, 'square', 0.035), i * 55));
            const burst = (x, y, n, vx) => { for (let i = 0; i < n; i++) fxp.icon(i % 3 ? 'heart' : 'star', x + rnd(-4, 4), y + rnd(-4, 4), i % 3 ? pickOne(HEARTS) : pickOne(['#ffd166', '#fff2a8']), { vx: vx + rnd(-30, 30), vy: rnd(-40, 10), grav: 50, life: 0.9, max: 0.9 }); };
            burst(W - 26, 12, 6, -30);                                   // 콤보 배지에서 살짝
            const bp = bunnyAt || { x: W / 2, foot: F }; fxp.spot(bp.x, bp.foot); // 토끼에게 스포트라이트
            if (game.onCombo) game.onCombo();
            if (cb >= 10 && !fever) { fever = true; stage.classList.add('fever'); }
          }
        } else if (cb < lastCombo) {
          badge.hidden = true;
          if (fever) { fever = false; stage.classList.remove('fever'); }
        }
        lastCombo = cb;
      }

      function loop(now) {
        if (phase === 'closed') return;
        if (paused || PORTRAIT_BLOCK.matches) { last = now; raf = requestAnimationFrame(loop); return; } // 세로로 돌려 안내가 덮고 있을 땐 멈춤
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; // 첫 프레임 시각이 시작 시각보다 살짝 이를 수 있다 (음수 방지)
        celebT = Math.max(0, celebT - dt); game.celebrate = celebT;
        game.update(dt * speed);
        bunnyAt = null; game.draw(g);
        comboCheck();
        if (fever && Math.random() < dt * 25) fxp.icon(pickOne(['spark', 'star', 'heart']), rnd(0, W), -6, pickOne(COLORS), { vx: rnd(-8, 8), vy: rnd(30, 50), life: 2.6, max: 2.6, sway: 2 });
        fxp.update(dt); fxp.draw(g);
        $('#mini-hud').textContent = game.hud || '';
        const cap = game.caption || '';
        if (game.sayAt) { if (performance.now() >= sayQuiet) say(cap, game.sayAt, game.sayTag || ''); } // 문제·안내는 토끼 말풍선으로
        else { const ce = $('#mini-caption'); if (ce.textContent !== cap) { ce.textContent = cap; ce.hidden = !cap; } }
        if (game.judge) {
          if (/^PERFECT/.test(game.judge)) { // PERFECT: 토끼 발밑 반짝 + 살짝 흔들림
            const bp = bunnyAt || { x: W / 2, foot: F };
            for (let i = 0; i < 6; i++) fxp.icon(i % 2 ? 'spark' : 'star', bp.x + rnd(-10, 10), bp.foot - rnd(0, 6), pickOne(['#ffd166', '#fff2a8', '#ffffff']), { vx: rnd(-30, 30), vy: rnd(-40, -15), life: 0.7, max: 0.7 });
            jolt(false);
          }
          pop(game.judge, 'small', 450); game.judge = '';
        }
        syncOverlay(game);
        if ((game.padVersion || 0) !== padVer) {
          padVer = game.padVersion; renderPad(game.buttons()); keys = keyMap(); held.clear();
          if (game.pop && game.pop !== lastPop) { lastPop = game.pop; pop(game.pop, 'act', 1300); SFX.start(); }
        }
        if (game.done) { bubEl.hidden = true; cntEl.hidden = true; return showResult(); }
        raf = requestAnimationFrame(loop);
      }

      function showResult() {
        phase = 'result';
        stage.classList.remove('fever'); badge.hidden = true;
        const r = game.result();
        let gr = gradeOf(r.score);
        if (level > 0.05 && gr.mult > 1) gr = Object.assign({}, gr, { mult: Math.round((gr.mult + 0.4 * level * (gr.mult - 1)) * 100) / 100, text: gr.text + ' 난이도 보너스!' });
        game.draw(g);
        hidePop();
        if (gr.grade === 'S' || gr.grade === 'A') SFX.good(); else SFX.tone(392, 0.2, 'triangle', 0.05);
        say('', null);
        $('#mini-caption').hidden = true;
        $('#mini-caption').textContent = `${gr.text}  ${r.lines.join(' · ')}`;
        renderPad([{ id: '__ok', label: '확인', primary: true }]); pad.classList.add('pad-result'); // 아래 버튼은 자리만 지키고(무대 크기 유지) 숨김 — 확인은 결과 창 안에서
        { // 결과 창: 왼쪽 큰 등급 글자 · 오른쪽 한마디와 기록 · 가운데 아래 확인 버튼
          const box = document.createElement('div'); box.className = 'mini-result';
          const px = (t) => (window.pxSpan && window.pxOK(t) ? window.pxSpan(t) : t);
          box.innerHTML = `<div class="mr-grade grade-${gr.grade}">${px(gr.grade)}</div><div class="mr-body"><b>${gr.text}</b><span>${r.lines.join(' · ')}</span></div><button class="btn primary mr-ok" type="button">확인</button>`;
          box.querySelector('.mr-ok').addEventListener('click', (ev) => { ev.preventDefault(); finish(); });
          stage.appendChild(box);
        }
        active._result = Object.assign({ score: r.score, lines: r.lines }, gr);
        const rec = recordBest(kind, r.score, gr.grade);
        if (rec && rec.type === 'new') { // 기록 경신: 결과 창 안에 NEW RECORD! 줄 (예전 점수 → 새 점수)
          const pt = (v) => Math.max(0, Math.round(v * 100));
          const nb = document.createElement('div'); nb.className = 'mr-rec';
          nb.innerHTML = `<b>${window.pxSpan ? window.pxSpan('NEW RECORD!') : 'NEW RECORD!'}</b><span>${rec.old.g} ${pt(rec.old.s)}점 → <em>${gr.grade} ${pt(r.score)}점</em></span>`;
          const body = stage.querySelector('.mini-result .mr-body'); if (body) body.appendChild(nb);
          setTimeout(() => SFX.tone(1319, 0.09, 'square', 0.035), 380);
        }
        if (gr.grade === 'S' || (rec && rec.type === 'new')) celebrate(gr.grade === 'S' ? 26 : 14);
      }
      // 결과 화면 반짝임: 토끼 둘레로 별·하트가 터지고 화면이 톡 흔들림 (게임 루프가 끝난 뒤라 따로 잠깐 그린다)
      function celebrate(n) {
        const bp = bunnyAt || { x: W / 2, foot: F };
        for (let i = 0; i < n; i++) fxp.icon(i % 3 ? 'star' : 'heart', bp.x + rnd(-30, 30), bp.foot - rnd(4, 40), pickOne(i % 3 ? ['#ffd166', '#fff2a8', '#ffffff'] : HEARTS), { vx: rnd(-40, 40), vy: rnd(-60, -20), life: 1.4, max: 1.4 });
        fxp.spot(bp.x, bp.foot); jolt(true);
        const t0 = performance.now(); let prev = t0;
        const step = (now) => { if (phase !== 'result' || now - t0 > 1800) return; const dt = Math.max(0, Math.min(0.05, (now - prev) / 1000)); prev = now; game.draw(g); fxp.update(dt); fxp.draw(g); requestAnimationFrame(step); };
        requestAnimationFrame(step);
      }

      function finish() {
        if (phase !== 'result') return;
        cleanup(active._result);
      }
      // 언제든 닫기: 결과가 나왔으면 그 결과, 아니면 null (효과 없음)
      function close() {
        if (phase === 'closed') return;
        cleanup(phase === 'result' ? active._result : null);
      }
      function cleanup(res) {
        phase = 'closed';
        window.dispatchEvent(new Event('mini:end'));
        { // 버튼은 누르는 순간 반응하므로, 같은 터치의 뒤늦은 click이 창 아래 버튼을 또 누르지 않게 잠깐 막는다
          const until = performance.now() + 450;
          const eat = (ev) => { if (performance.now() < until) { ev.preventDefault(); ev.stopPropagation(); } };
          window.addEventListener('click', eat, true); setTimeout(() => window.removeEventListener('click', eat, true), 500);
        }
        stage.classList.remove('fever', 'jolt', 'jolt-big'); badge.hidden = true; stage.querySelectorAll('.mini-rec, .mini-result').forEach((x) => x.remove()); pad.classList.remove('pad-result');
        cancelAnimationFrame(raf);
        $('#mini-close').onclick = null;
        pad.removeEventListener('pointerdown', onDown);
        pad.removeEventListener('pointerup', onUp); pad.removeEventListener('pointercancel', onUp); pad.removeEventListener('lostpointercapture', onUp);
        cv.removeEventListener('pointerdown', onCanvas); cv.removeEventListener('pointermove', onCanvas); cv.removeEventListener('pointerup', onCanvas); cv.removeEventListener('pointercancel', onCanvas);
        window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKey, true);
        hidePop(); $('#mini-guide').hidden = true;
        ov.hidden = true;
        active = null;
        resolve(res);
      }
    });
  }

  return { play, INFO, gradeOf, SFX, best: loadBest, get active() { return active; }, setPaused(v) { paused = !!v; } };
})();
