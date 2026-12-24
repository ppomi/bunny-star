// 토끼는 뮤지컬스타 — 화면 전환, 육성 진행, 장면 엔진
(() => {
  const $ = (s) => document.querySelector(s);
  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // =========================================================
  // 장면 엔진
  // =========================================================
  // 누운 토끼: 잠든 모습(귀는 짧게 접음)을 시계 방향으로 눕혀 머리가 오른쪽(베개)으로
  function lyingSprite() {
    const f = getBunnyFrame('sleep'), per = f.__lie || (f.__lie = {});
    if (per.v) return per.v;
    const sp = spinSprite(f, 'sleep', null, null), S = 40, t = document.createElement('canvas'); t.width = t.height = S;
    const g = t.getContext('2d'); g.imageSmoothingEnabled = false;
    g.translate(S / 2, S / 2); g.rotate(Math.PI / 2); g.drawImage(sp.c, -sp.cx, -sp.cx); g.setTransform(1, 0, 0, 1, 0, 0);
    const d = g.getImageData(0, 0, S, S).data; let x0 = S, x1 = -1, y0 = S, y1 = -1;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (d[(y * S + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(t, x0, y0, w, h, 0, 0, w, h);
    return (per.v = { c, w, h });
  }
  class Scene {
    constructor(canvas) {
      this.canvas = canvas;
      this.W = SCENE_W; this.worldW = SCENE_W; this.minWorld = 0; this.camX = 0; canvas.width = SCENE_W; canvas.height = SCENE_H;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.bg = document.createElement('canvas');
      this.bg.width = SCENE_W; this.bg.height = SCENE_H;
      this.bunny = new BunnyActor(SCENE_W / 2, SCENE_FLOOR);
      this.particles = new Particles();
      this.time = 0; this.visible = false; this.spot = false;
      this.ctrl = { dir: 0, jumpEdge: false, jumpHeld: false };
      this.bunny.onJump = (b) => {
        this.particles.dust(b.x, b.y, 4, 10); this.particles.note(b.x + b.facing * 6, b.y - 30);
        if (b.trick) for (let i = 0; i < 6; i++) this.particles.icon(i % 2 ? 'star' : 'spark', b.x + rand(-12, 12), b.y - rand(10, 34), pick(NOTE_COLORS), { vy: -10 });
      };
      this.bunny.onLand = (b) => this.particles.dust(b.x, b.y, 6, 20);
    }
    setBackground(fn, ...args) {
      const g = this.bg.getContext('2d');
      g.clearRect(0, 0, this.worldW, SCENE_H);
      this._bgArgs = [fn, ...args];
      this.world = fn(g, this.worldW, SCENE_H, SCENE_FLOOR, ...args);
    }
    // 가로 길이 바꾸기 (방: 화면이 넓으면 양옆으로 늘어난다)
    // 방처럼 세상이 화면보다 넓으면(minWorld) 카메라가 토끼를 따라간다
    resize(W) {
      const world = Math.max(W, this.minWorld || W);
      if (W === this.W && world === this.worldW) return;
      this.W = W; this.canvas.width = W; this.ctx.imageSmoothingEnabled = false;
      if (world !== this.worldW) {
        this.bunny.x += Math.floor((world - 224) / 2) - Math.floor((this.worldW - 224) / 2);
        this.worldW = world; this.bg.width = world;
        if (this._bgArgs) this.setBackground(...this._bgArgs);
      }
    }
    get roomDX() { return Math.floor((this.worldW - 224) / 2); }
    nightLayer() {
      const n = this.world.night;
      if (this._night && this._night.src === n) return this._night.cv;
      const cv = document.createElement('canvas'); cv.width = n.w; cv.height = n.h; const g = cv.getContext('2d');
      g.fillStyle = 'rgba(24,18,72,0.56)'; g.fillRect(0, 0, n.w, n.h);
      g.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r, a) => { const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
      hole(n.lamp[0], n.lamp[1], 34, 0.9); // 스탠드 불빛
      const [wx, wy, ww, wh] = n.window; hole(wx + ww / 2, wy + wh / 2, 30, 0.55); // 창가 달빛
      if (n.lights) for (let x = 6; x < n.w; x += 18) hole(x, 13, 8, 0.6); // 전구 줄
      g.globalCompositeOperation = 'source-over';
      const gl = g.createRadialGradient(n.lamp[0], n.lamp[1], 1, n.lamp[0], n.lamp[1], 30); gl.addColorStop(0, 'rgba(255,214,140,0.28)'); gl.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = gl; g.fillRect(n.lamp[0] - 30, n.lamp[1] - 30, 60, 60);
      this._night = { src: n, cv }; return cv;
    }
    // 침대에 누운 토끼: 잠든 토끼를 옆으로 눕혀 머리는 베개에, 몸은 볼록한 이불 속에 (숨 쉴 때마다 이불이 오르내림)
    drawNap(c) {
      const n = this.lie || this.world.nap, L = lyingSprite();
      const breathe = Math.floor(this.time * 1.2) % 2;
      const x0 = n.head - L.w, y0 = n.bed - L.h; // 머리 끝 = n.head, 등 = 매트리스 윗면
      if (n.pillow) { const [px, pw] = n.pillow; c.fillStyle = '#4a3047'; c.fillRect(px, n.bed - 9, pw, 9); c.fillStyle = '#ffffff'; c.fillRect(px + 1, n.bed - 8, pw - 2, 8); c.fillStyle = '#e8eef5'; c.fillRect(px + 1, n.bed - 2, pw - 2, 1); }
      c.drawImage(L.c, x0, y0);
      const bx = n.blanket[0], bw = n.blanket[1], top = y0 + 2 - breathe; // 이불: 몸통을 덮고 머리는 내놓는다
      if (n.cover) { // 방 침대: 배경의 이불을 위로 끌어올려 볼록하게
        const [cx, cy, cw, ch] = n.cover, up = cy - top, bg = this.bg.getContext('2d');
        if (!n.fill) { const px = (x, y) => { const d = bg.getImageData(x, y, 1, 1).data; return `rgb(${d[0]},${d[1]},${d[2]})`; }; n.fill = px(cx + 3, cy + 9); }
        c.drawImage(this.bg, cx, cy, cw, 8, cx, top, cw, 8);               // 이불 윗단(테두리·하트 무늬)만 위로 끌어올리고
        c.fillStyle = n.fill; c.fillRect(cx + 1, top + 8, cw - 1, cy + ch - 1 - (top + 8)); // 그 아래는 이불 바탕색으로 채워 한 장처럼
      } else { // 병원 침대: 하늘색 이불
        c.fillStyle = '#4a3047'; c.fillRect(bx, top, bw, n.bed - top + 4);
        c.fillStyle = '#bfe6ff'; c.fillRect(bx + 1, top + 1, bw - 2, n.bed - top + 3);
        c.fillStyle = '#e6f6ff'; c.fillRect(bx + 1, top + 1, bw - 2, 2);
      }
      c.fillStyle = '#fffafd'; c.fillRect(bx + bw - 6, top, 6, 1); // 이불 끝자락 접힌 줄
    }
    think(dt) {}
    update(dt) {
      this.time += dt;
      this.think(dt);
      this.bunny.update(dt, this.ctrl, this.world);
      this.ctrl.jumpEdge = false;
      this.particles.update(dt);
    }
    draw() {
      const c = this.ctx, b = this.bunny;
      if (this.worldW > this.W) {
        const want = Math.max(0, Math.min(this.worldW - this.W, b.x - this.W / 2));
        this.camX += (want - this.camX) * 0.08; if (Math.abs(want - this.camX) < 0.3) this.camX = want;
      } else this.camX = 0;
      c.save(); c.translate(-Math.round(this.camX), 0);
      c.drawImage(this.bg, 0, 0);
      if (this.world.ambient) this.world.ambient(c, this.time); // 창밖 날씨
      if (this.shootT > 0 && this.world.night) { // 별똥별: 창 오른쪽 위 → 왼쪽 아래로 쓱
        const [wx, wy] = this.world.night.window, k = 1 - this.shootT / 1.2, x = wx + 40 - k * 34, y = wy + 5 + k * 18;
        c.save(); c.beginPath(); c.rect(wx + 3, wy + 3, 38, 34); c.clip();
        for (let i = 0; i < 6; i++) { c.fillStyle = i ? `rgba(255,242,168,${0.8 - i * 0.13})` : '#ffffff'; c.fillRect(Math.round(x + i * 2), Math.round(y - i * 1), 1 + (i === 0), 1); }
        c.restore();
      }
      if (this.spot) {
        const bx = Math.round(b.x);
        c.save(); c.globalCompositeOperation = 'lighter';
        c.fillStyle = 'rgba(255,236,190,0.06)';
        c.beginPath(); c.moveTo(bx - 5, 0); c.lineTo(bx + 5, 0); c.lineTo(bx + 22, SCENE_FLOOR + 3); c.lineTo(bx - 22, SCENE_FLOOR + 3); c.fill();
        const gr = c.createRadialGradient(bx, SCENE_FLOOR, 2, bx, SCENE_FLOOR, 28);
        gr.addColorStop(0, 'rgba(255,236,190,0.22)'); gr.addColorStop(1, 'rgba(255,236,190,0)');
        c.fillStyle = gr; c.fillRect(bx - 32, SCENE_FLOOR - 12, 64, 18);
        c.restore();
      }
      if (this.extras) for (const e of this.extras) {
        const fn = e.frames[Math.floor((this.time + (e.offset || 0)) * e.fps) % e.frames.length];
        let f = e.friend ? getFriendFrame(fn, { blink: (this.time + 1.3) % 3.4 < 0.12 }) : e.rival ? getRecolorFrame(fn, RIVAL_PAL, 'rival') : e.popo ? getRecolorFrame(fn, POPO_PAL, 'popo') : e.shasha ? getRecolorFrame(fn, SHASHA_PAL, 'shasha') : e.pal ? getRecolorFrame(fn, e.pal, e.palKey) : getBunnyFrame(fn);
        if (e.dim) { // 뒤쪽 앙상블은 살짝 어둡게
          const t = this._dimC || (this._dimC = document.createElement('canvas'));
          t.width = SPRITE_W; t.height = SPRITE_H;
          const tg = t.getContext('2d'); tg.drawImage(f, 0, 0);
          tg.globalCompositeOperation = 'source-atop'; tg.fillStyle = 'rgba(70,40,100,0.38)'; tg.fillRect(0, 0, SPRITE_W, SPRITE_H);
          f = t;
        }
        const ey = SCENE_FLOOR - (e.back || 0);
        c.fillStyle = 'rgba(40,10,40,0.28)'; c.fillRect(Math.round(e.x) - 5, ey, 10, 1);
        if (e.flip) { c.save(); c.translate(Math.round(e.x), 0); c.scale(-1, 1); c.drawImage(f, -SPRITE_W / 2, ey - SPRITE_H); c.restore(); }
        else c.drawImage(f, Math.round(e.x) - SPRITE_W / 2, ey - SPRITE_H);
        if (e.popo) { // 포포의 빨간 땀밴드 (귀 밑동)
          const bx = Math.round(e.x) - 5, by = ey - SPRITE_H + 9;
          c.fillStyle = '#4a3047'; c.fillRect(bx - 1, by - 1, 12, 4); c.fillStyle = '#e8435a'; c.fillRect(bx, by, 10, 2); c.fillStyle = '#ffffff'; c.fillRect(bx + 4, by, 2, 2);
        }
        if (e.shasha) { // 샤샤의 별 선글라스 (머리 위에 걸침) + 반짝이
          const bx = Math.round(e.x) - 5, by = ey - SPRITE_H + 8;
          c.fillStyle = '#4a3047'; c.fillRect(bx - 1, by, 12, 1); c.fillRect(bx, by - 1, 4, 4); c.fillRect(bx + 6, by - 1, 4, 4);
          c.fillStyle = '#ff6f9f'; c.fillRect(bx + 1, by, 2, 2); c.fillRect(bx + 7, by, 2, 2);
          if (Math.floor(this.time * 2) % 3 === 0) { c.fillStyle = '#fff2a8'; c.fillRect(bx + 12, by - 4, 1, 3); c.fillRect(bx + 11, by - 3, 3, 1); }
        }
        if (e.rival) { // 라라의 별 헤어핀 (오른쪽 귀 밑)
          const dy = getPose(fn).up || 0; // 머리가 내려가는 자세에선 핀도 같이 내려감
          const L = (lx, ly, w, h) => c.fillRect(e.flip ? Math.round(e.x) + 9 - lx - w : Math.round(e.x) - 9 + lx, ey - SPRITE_H + ly + dy, w, h);
          c.fillStyle = '#4a3047'; L(12, 6, 3, 5); L(11, 7, 5, 3);
          c.fillStyle = '#ffd166'; L(13, 7, 1, 3); L(12, 8, 3, 1);
          c.fillStyle = '#fff2a8'; L(13, 8, 1, 1);
        }
      }
      if (this.nap && (this.lie || this.world.nap)) this.drawNap(c); else b.draw(c, this.time, this.world.solids);
      if (this.world.front) this.world.front(c);
      if (this.world.night) c.drawImage(this.nightLayer(), 0, 0); // 밤: 방 전체를 어둡게, 스탠드·창가만 밝게
      this.particles.draw(c);
      c.restore();
    }
  }

  // 직접 조작 가능한 장면 (타이틀, 방): 키보드 / 탭 이동 / 자동 산책
  class PlayScene extends Scene {
    constructor(canvas) {
      super(canvas);
      this.target = null; this.idleFor = 0; this.autoTimer = 2; this.holdJump = 0;
      this.onPoke = null;
      canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const r = localRect(canvas), pt = localPoint(e.clientX, e.clientY);
        const px = (pt.x - r.left) / r.width * this.W + Math.round(this.camX);
        const py = (pt.y - r.top) / r.height * SCENE_H;
        this.tap(px, py);
      });
    }
    tap(px, py) {
      const b = this.bunny;
      this.idleFor = 0;
      for (const h of this.hotspots || []) if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h && (!h.on || h.on())) { h.fn(); return; }
      if (Math.abs(px - b.x) < 10 && py > b.y - 34 && py < b.y + 4) {
        this.jump(); // 토끼를 누르면 점프 (가끔 묘기)
        if (this.onPoke) this.onPoke();
        return;
      }
      this.target = Math.max(this.world.left, Math.min(this.world.right, px));
      if (py < b.y - 16) this.jump();
    }
    startNap(max = 7) { const b = this.bunny; this.nap = { t: 0, max }; this.target = null; b.vx = 0; b.x = this.world.nap.x - 6; }
    wake() { if (!this.nap) return; this.nap = null; this.idleFor = 0; const b = this.bunny; b.x = this.world.nap.x - 6; b.y = this.world.nap.y - 8; b.vy = -40; b.onGround = false; if (this.onWake) this.onWake(); }
    jump() { const t = BunnyActor.randomTrick(); if (t) this.bunny.queueTrick(t); this.ctrl.jumpEdge = true; this.holdJump = 0.3; }
    think(dt) {
      const k = keys;
      if (this === roomScene && this.visible) { const z = roomSet(); if (z && Math.random() < dt * 2.2) { const b = this.bunny; this.particles.icon(z.shape, b.x + rand(-26, 26), b.y - rand(34, 48), pick(z.colors), { vy: 9, vx: rand(-5, 5), life: 2.2, max: 2.2 }); } } // 세트 효과: 토끼 둘레로 흩날림
      const kdir = (k.right ? 1 : 0) - (k.left ? 1 : 0);
      if (this.world.night && this.visible) { // 밤: 가끔 창밖으로 별똥별
        this.shootT = Math.max(0, (this.shootT || 0) - dt); this.wishT = Math.max(0, (this.wishT || 0) - dt);
        if (!this.shootT && !this.wishT && Math.random() < dt / 22) { this.shootT = 1.2; this.wishT = 6; if (this.onShoot) this.onShoot(); }
      }
      if (this.nap) { // 낮잠 중: 움직이려 하면(키·조이스틱·화면 터치) 깨어나 침대에서 내려온다
        const j0 = this.joy && this.joy.on;
        this.nap.t += dt; this.ctrl.dir = 0; this.ctrl.speed = 0;
        if (Math.random() < dt * 1.1) this.particles.icon('z', this.world.nap.x + 4, this.world.nap.y - 12, '#6f5f9a', { vy: -7, vx: 3, life: 1.8, max: 1.8 });
        if (kdir !== 0 || k.jump || k.jumpEdge || j0 || this.target !== null || this.nap.t > this.nap.max) this.wake();
        else { this.idleFor = 0; return; }
      }
      this.holdJump -= dt;
      const j = this.joy && this.joy.on ? this.joy : null; // 화면 조이스틱 (방)
      if (kdir !== 0 || k.jump || j) { this.target = null; this.idleFor = 0; }
      this.ctrl.speed = j && j.dir ? j.speed : 0;
      if (j) this.ctrl.dir = j.dir;
      else if (kdir !== 0) this.ctrl.dir = kdir;
      else if (this.target !== null) {
        const dx = this.target - this.bunny.x;
        if (Math.abs(dx) < 2) { this.target = null; this.ctrl.dir = 0; } else this.ctrl.dir = Math.sign(dx);
      } else this.ctrl.dir = 0;
      this.ctrl.jumpHeld = k.jump || this.holdJump > 0;
      if (k.jumpEdge) { const t = BunnyActor.randomTrick(); if (t) this.bunny.queueTrick(t); this.ctrl.jumpEdge = true; k.jumpEdge = false; }

      // 한동안 조작이 없으면 혼자 산책
      this.idleFor += dt;
      if (this.idleFor > 4 && this.target === null && kdir === 0) {
        this.autoTimer -= dt;
        if (this.autoTimer <= 0) {
          this.autoTimer = 2 + Math.random() * 4;
          if (Math.random() < 0.3) this.jump();
          else this.target = this.world.left + 10 + Math.random() * (this.world.right - this.world.left - 20);
        }
      }
      // 기분 표현: 가만히 서 있을 때만 (걷거나 점프하면 평소대로)
      const b = this.bunny, m = this.mood;
      const still = this.ctrl.dir === 0 && b.onGround && !b.trick && this.idleFor > 0.6;
      if (m && still) {
        if (b.forced !== m.anim) b.forced = m.anim;
        if (m.prop !== undefined) b.prop = m.prop;
        if (m.z && Math.random() < dt * 0.9) this.particles.icon('z', b.x + 7, b.y - 30, '#6f5f9a', { vy: -7, vx: 3, life: 1.8, max: 1.8 });
        if (m.sparkle && Math.random() < dt * 1.5) this.particles.icon(pick(['star', 'spark']), b.x + rand(-12, 12), b.y - rand(24, 40), pick(['#ffd166', '#fff2a8']), { vy: -6, life: 1, max: 1 });
      } else if (b.forced && m && b.forced === m.anim) { b.forced = null; b.prop = this.baseProp || null; }
    }
  }

  // 활동 장면: 종류별 연출 스크립트
  const SCENE_BG = {
    perform: 'acting', shoot: 'filmset', acro: 'dance',
    end_star: 'acting', end_broadway: 'broadway', end_troupe: 'acting', end_duo: 'concert', end_veteran: 'acting', end_screen: 'filmset', end_director: 'director', end_professor: 'classroom', end_business: 'cafe',
  };
  class ActivityScene extends Scene {
    play(kind, opts = {}) {
      const b = this.bunny;
      this.kind = kind; this.opts = opts; this.theme = null; this.curtain = false; this.time = 0; this.fx = 0; this.particles.list = []; this.extras = null; this.celebrate = false; this._snowInit = false;
      b.costume = null;
      if (kind === 'room') this.setBackground(drawRoomScene, opts.month, opts.deco || {});
      else if (kind.startsWith('pro_')) this.setBackground(drawPrologueScene, { pro_school: 'classroom', pro_practice: 'dance' }[kind] || kind);
      else if (kind === 'perform' && opts.show) { // 장르별 무대 + 의상
        const th = showTheme(opts.show);
        this.setBackground(drawActivityScene, `show:${th}:${opts.show.size === 'large' ? 'big' : ''}:${opts.show.id}`);
        b.costume = THEME_COSTUME[th]; this.theme = th;
        if (opts.prop) b.prop = opts.prop;
      }
      else this.setBackground(drawActivityScene, SCENE_BG[kind] || kind, opts.month);
      b.x = SCENE_W / 2; b.y = SCENE_FLOOR; b.vx = b.vy = 0; b.facing = 1;
      b.forced = null; b.prop = null; b.onGround = true;
      this.nap = null; this.lie = null; // 누워 있는 연출(휴식·병원)은 아래에서 켠다
      this.ctrl = { dir: 0, jumpEdge: false, jumpHeld: false, speed: 0 };
      this.spot = kind === 'acting' || kind === 'perform';
      this.world.left = opts.runaway ? -40 : this.world.left;
      const F = (frames, fps) => ({ frames, fps });
      if (opts.runaway) return;
      const ensemble = (fr, fps) => [{ x: 66, frames: fr, fps, dim: true, back: 4 }, { x: 108, frames: fr, fps, dim: true, back: 4, offset: 0.2 }];
      switch (kind) {
        case 'vocal': b.forced = F(['sing', 'sing2'], 1.6); b.prop = 'mic'; b.x = 130; break;
        case 'dance': b.forced = F(['dance0', 'dance1'], 3); break;
        case 'acting': b.forced = F(['act0', 'act0', 'act1', 'act1', 'bow'], 1.6); break;
        case 'perform': // 공연: 등급이 높을수록 무대 한가운데
          b.forced = F(['sing', 'sing2', 'dance0', 'dance1', 'cheer', 'bow'], 1.8);
          if (opts.curtain) { // 커튼콜: 다 같이 줄 서서 인사
            b.forced = F(['bow', 'bow', 'cheer', 'wave'], 1.3); b.x = 112; this.spot = true;
            this.extras = [52, 82, 142, 172].map((x, i) => ({ x, frames: ['bow', 'bow', 'idle0', 'cheer'], fps: 1.3, offset: i * 0.12, back: 3 }));
            this.curtain = true;
            break;
          }
          if ((opts.rank || 0) === 0) { b.x = 150; this.extras = ensemble(['dance0', 'dance1'], 1.8); this.spot = false; }
          else if (opts.rank === 1) { this.extras = [{ x: 76, frames: ['sing', 'sing2'], fps: 1.8, dim: true, back: 4 }]; b.x = 140; }
          break;
        case 'shoot': b.forced = F(['act0', 'act1', 'emoSurprise', 'act0'], 1.2); b.x = 100; break;
        case 'classroom': b.forced = F(['act0', 'hold', 'wave', 'hold'], 1.1); b.prop = 'script'; b.x = 70; break;
        case 'director': b.forced = F(['act0', 'hold'], 1); b.prop = 'script'; b.x = 112; b.facing = -1; break;
        case 'busk': b.forced = F(['sing', 'sing2'], 2); b.prop = 'mic'; b.x = 110; break;
        case 'stagedoor': b.forced = F(['wave', 'hold', 'wave', 'idle0'], 1.4); b.x = 84; break;
        case 'fanmeet': b.forced = F(['cheer', 'wave', 'emoJoy', 'bow'], 1.3); b.x = 96; break;
        case 'concert': b.forced = F(['sing', 'sing2', 'cheer', 'sing'], 2); b.prop = 'mic'; break;
        case 'cafe': b.prop = 'cup'; b.x = 70; break;
        case 'outing': b.prop = 'balloon'; b.x = 60; break;
        case 'carrotfield': b.prop = 'carrot'; b.x = 70; break;
        case 'rest': b.forced = F(['sleep'], 1); b.x = 192; b.y = SCENE_FLOOR - 18; b.facing = -1; if (this.world.nap) this.nap = { t: 0, max: Infinity }; break; // 침대에 누워 푹 잔다
        case 'clinic': b.forced = F(['sleep'], 1); b.x = 180; b.y = 78; b.facing = -1; this.nap = { t: 0, max: Infinity }; this.lie = { head: 207, bed: 86, blanket: [151, 45], pillow: [193, 16] }; break; // 병원 침대에 누워서
        case 'room': b.forced = F(['idle0', 'idle1'], 1.6); break;
        case 'audition': // 떨리는 오디션: 대기석엔 다른 지원자들
          b.forced = F(['idle0', 'idle1', 'idle0', 'emoFear'], 1.6); this.spot = true;
          this.extras = [{ x: 176, frames: ['idle0', 'idle1'], fps: 1.2, dim: !opts.rival, rival: !!opts.rival, back: 6 }, { x: 200, frames: ['idle1', 'idle0'], fps: 1.4, dim: true, back: 6 }];
          break;
        case 'awards': b.forced = F(['wave', 'idle0', 'idle1'], 1.3); this.spot = true;
          if (opts.rival) this.extras = [{ x: 62, frames: ['idle0', 'idle1', 'wave'], fps: 1.1, rival: true, back: 2 }];
          break;
        case 'study': // 비비네 작업실: 문에서 걸어 들어와 비비 앞에 선다
          b.x = -12; this.world.left = -20; this.world.solids[0] = { x: -40, y: SCENE_FLOOR, w: SCENE_W + 40, h: SCENE_H - SCENE_FLOOR }; this.friend = { x: 156, frames: ['idle0', 'idle1'], fps: 1.4, friend: true, flip: true };
          this.extras = [this.friend];
          break;
        // ---------- 프롤로그 ----------
        case 'pro_theater': // 어린 날 객석에서 무대를 올려다보는 토끼
          b.x = 120; b.y = 108; this.world.solids = [{ x: 0, y: 108, w: SCENE_W, h: 20 }]; // 의자 등받이 위로 귀와 얼굴만 빼꼼
          b.forced = F(['idle0', 'idle1', 'idle0', 'idle1'], 0.9); this.spot = false;
          this.extras = [{ x: 112, frames: ['sing', 'sing2', 'cheer', 'sing2'], fps: 1.6, back: 34, pal: STAR_PAL, palKey: 'star' }];
          break;
        case 'pro_school':
          b.x = 82; b.prop = 'script'; b.forced = F(['hold', 'idle0', 'hold', 'act0'], 1.1);
          this.extras = [{ x: 150, frames: ['hold', 'idle0', 'hold', 'idle1'], fps: 1, friend: true, flip: true }];
          break;
        case 'pro_practice':
          b.x = 90; b.forced = F(['dance0', 'dance1', 'dance0', 'dance1', 'emoSad', 'land'], 2.2);
          this.extras = [{ x: 158, frames: ['dance1', 'dance0'], fps: 2.2, rival: true, flip: true }];
          break;
        case 'pro_night':
          b.x = 112; b.prop = 'script'; b.forced = F(['act0', 'hold', 'act1', 'hold', 'sleep'], 1);
          break;
        case 'pro_grad':
          b.x = 112; b.costume = 'gradcap'; b.prop = 'diploma'; b.forced = F(['cheer', 'wave', 'cheer', 'bow'], 1.3); this.spot = true;
          this.extras = [{ x: 70, frames: ['cheer', 'wave'], fps: 1.3, friend: true }, { x: 156, frames: ['wave', 'cheer'], fps: 1.3, rival: true, flip: true }];
          break;
        case 'gym': b.x = 40; break;
        case 'acro': b.x = 112; this.trickN = 0; break;
        // 엔딩 장면
        case 'end_star': b.forced = F(['cheer', 'cheer', 'wave', 'bow', 'bow'], 1.4); this.spot = true; break;
        case 'broadway': b.forced = F(['idle0', 'cheer', 'idle1', 'wave'], 1.2); b.x = 150; b.facing = -1; break;
        case 'end_broadway': // 브로드웨이 극장 앞, 팬들 사이에서 인사
          b.forced = F(['cheer', 'wave', 'bow', 'bow', 'cheer'], 1.4); b.x = 113; this.spot = true;
          this.extras = [{ x: 46, frames: ['cheer', 'idle0'], fps: 1.6, pal: FAN_PAL, palKey: 'fan' }, { x: 176, frames: ['wave', 'cheer'], fps: 1.4, pal: FAN_PAL, palKey: 'fan', flip: true }];
          break;
        case 'end_veteran':
          b.forced = F(['dance0', 'dance1'], 2.4); b.x = 140; this.spot = true;
          this.extras = [{ x: 76, frames: ['dance0', 'dance1'], fps: 2.4, dim: true, back: 4 }, { x: 108, frames: ['dance0', 'dance1'], fps: 2.4, dim: true, back: 4 },
            { x: 172, frames: ['dance0', 'dance1'], fps: 2.4, dim: true, back: 4 }];
          break;
        case 'end_screen': b.forced = F(['act0', 'act1', 'emoSad', 'emoSad', 'bow'], 1); b.x = 104; break;
        case 'end_troupe': // 소극장 무대 + 객석 앞 비비
          b.forced = F(['bow', 'cheer', 'wave', 'bow'], 1.2); b.x = 96; this.spot = true;
          this.extras = [{ x: 150, frames: ['idle0', 'cheer', 'idle1', 'cheer'], fps: 1.2, friend: true, flip: true }];
          break;
        case 'end_duo': // 라라와 나란히 노래
          b.forced = F(['sing', 'sing2', 'cheer', 'sing'], 1.8); b.prop = 'mic'; b.x = 92; this.spot = true;
          this.extras = [{ x: 132, frames: ['sing', 'sing2', 'cheer', 'sing2'], fps: 1.8, rival: true, flip: true }];
          break;
        case 'end_director': b.forced = F(['act0', 'hold', 'cheer', 'hold'], 1.2); b.prop = 'script'; b.x = 112; b.facing = -1; break;
        case 'end_professor': b.forced = F(['act0', 'hold', 'wave', 'hold'], 1); b.prop = 'script'; b.x = 70; break;
        case 'end_business': b.prop = 'cup'; b.x = 90; this.world.front = null; break;
      }
    }
    think(dt) {
      const b = this.bunny, P = this.particles, t = this.time;
      this.fx -= dt;
      const every = (s) => { if (this.fx <= 0) { this.fx = s; return true; } return false; };
      const patrol = (x0, x1, speed) => {
        this.ctrl.speed = speed;
        if (!this.ctrl.dir) this.ctrl.dir = 1;
        if (b.x > x1) this.ctrl.dir = -1;
        if (b.x < x0) this.ctrl.dir = 1;
      };
      if (this.opts.runaway) { // 땡땡이: 화면 밖으로 도망
        this.ctrl.dir = t > 0.6 ? -1 : 0; this.ctrl.speed = 120;
        if (t < 0.6 && every(0.3)) P.icon('drop', b.x + 6, b.y - 30, '#8be9fd');
        return;
      }
      if (this.opts.snow) { // 크리스마스 공연: 하얀 종이 눈이 펑펑
        const flake = () => [pick(['flake', 'spark', 'spark']), pick(['#ffffff', '#ffffff', '#f3f0ff', '#e6f4ff'])];
        if (!this._snowInit) { this._snowInit = true; for (let i = 0; i < 26; i++) { const [sh, col] = flake(); P.icon(sh, rand(4, SCENE_W - 4), rand(-4, SCENE_FLOOR - 10), col, { vx: rand(-4, 4), vy: rand(9, 16), life: rand(2, 6), max: 7, sway: 3 }); } }
        if (Math.random() < dt * (this.celebrate ? 26 : 16)) { const [sh, col] = flake(); P.icon(sh, rand(4, SCENE_W - 4), -4, col, { vx: rand(-4, 4), vy: rand(9, 16), life: 7, max: 7, sway: 3 }); }
      }
      switch (this.kind) {
        case 'vocal': case 'busk':
          if (every(0.35)) P.note(b.x + 8, b.y - 30);
          if (this.kind === 'busk' && t > 0.5 && Math.random() < dt * 2.5)
            P.icon('coin', 135 + Math.random() * 20, 50, '#ffd166', { vx: 0, vy: 30, grav: 60, life: 0.9, max: 0.9, sway: 0 });
          break;
        case 'dance':
          if (every(0.3)) P.icon(Math.random() < 0.5 ? 'star' : 'spark', b.x + rand(-14, 14), b.y - rand(10, 34), pick(NOTE_COLORS));
          b.x = SCENE_W / 2 + Math.round(Math.sin(t * 3) * 14);
          b.facing = Math.cos(t * 3) >= 0 ? 1 : -1;
          break;
        case 'acting': case 'end_screen': case 'shoot':
          if (every(0.5)) P.icon(Math.random() < 0.6 ? 'heart' : 'star', b.x + rand(-12, 12), b.y - 34, Math.random() < 0.6 ? '#ff8fab' : '#ffd166');
          break;
        case 'perform':
          if (this.curtain && Math.random() < dt * 26) P.icon(pick(['heart', 'spark', 'star']), rand(30, SCENE_W - 30), -6, pick(['#ff8fab', '#ffd166', '#fffaf4', '#c9a3ff', '#e9476d']),
            { vx: rand(-8, 8), vy: rand(20, 34), life: 3.6, max: 3.6, sway: 2.5 });
          if (every(0.3)) P.note(b.x + rand(-10, 10), b.y - 34);
          if (this.theme === 'romance' && Math.random() < dt * 6) P.icon('heart', rand(40, SCENE_W - 40), -4, pick(['#ff8fab', '#ffc6da', '#e9476d']), { vx: rand(-6, 6), vy: rand(14, 22), life: 4, max: 4, sway: 3 });
          if (this.theme === 'fantasy' && Math.random() < dt * 8) P.icon('spark', rand(40, SCENE_W - 40), rand(10, 70), pick(['#fff2a8', '#ffffff', '#c9b8f4']), { vy: -4, life: 0.8, max: 0.8 });
          if (this.theme === 'show' && Math.random() < dt * 8) P.icon(pick(['star', 'spark']), rand(40, SCENE_W - 40), -4, pick(['#ffd166', '#ff8fab', '#8be9fd', '#c3f584']), { vx: rand(-8, 8), vy: rand(20, 30), life: 3, max: 3, sway: 2 });
          if (this.theme === 'gat' && Math.random() < dt * 3) P.icon('spark', rand(40, SCENE_W - 40), -4, '#ffc6da', { vx: rand(4, 10), vy: rand(10, 16), life: 4, max: 4, sway: 3 }); // 꽃잎
          if (t > 1.2 && Math.random() < dt * 6) P.icon(pick(['heart', 'spark']), rand(20, SCENE_W - 20), SCENE_FLOOR + 8, pick(['#ff8fab', '#ffd166']), { vy: -30 });
          break;
        case 'stagedoor':
          if (every(0.5)) P.icon('heart', rand(120, 210), SCENE_FLOOR - 30, pick(['#ff8fab', '#ffd166', '#fffaf4']));
          break;
        case 'fanmeet':
          if (every(0.6)) { P.icon('spark', rand(20, 200), rand(60, 90), '#fffaf4', { vy: -5, life: 0.4, max: 0.4 }); P.icon('heart', b.x + rand(-10, 10), b.y - 36, '#ff8fab'); }
          break;
        case 'concert':
          if (every(0.25)) P.note(b.x + rand(-6, 10), b.y - 32);
          if (Math.random() < dt * 8) P.icon('heart', rand(10, SCENE_W - 10), SCENE_H - 14, pick(['#ff8fab', '#8be9fd', '#ffd166', '#c3f584']), { vy: -35 });
          break;
        case 'classroom': case 'end_professor':
          if (every(0.8)) P.icon(pick(['spark', 'star']), rand(60, 180), rand(20, 50), '#fffaf4', { vy: -8 });
          break;
        case 'director': case 'end_director':
          if (every(0.6)) P.note(rand(80, 150), 48);
          break;
        case 'acro': // 제자리에서 스플릿 → 공중제비 → 스타 점프 반복
          this.ctrl.jumpHeld = true;
          if (b.onGround && b.landTimer <= 0 && every(0.35)) {
            b.queueTrick(['split', 'flip', 'starJump', 'tumble'][this.trickN++ % 4]); this.ctrl.jumpEdge = true;
          }
          break;
        case 'gym':
          patrol(40, 184, 95);
          if (b.onGround && Math.random() < dt * 0.8) this.ctrl.jumpEdge = true;
          this.ctrl.jumpHeld = true;
          if (every(0.4)) P.icon('drop', b.x - b.facing * 6, b.y - 30, '#8be9fd', { vy: -10, grav: 60, sway: 0 });
          break;
        case 'cafe':
          patrol(50, 170, 50);
          if (every(0.9)) P.icon(pick(['heart', 'coin']), b.x + rand(-6, 6), b.y - 36, pick(['#ff8fab', '#ffd166']));
          break;
        case 'carrotfield': // 당근 들고 깡충깡충, 가끔 묘기 점프
          patrol(40, 200, 50); this.ctrl.jumpHeld = true;
          if (every(0.8)) P.icon(pick(['heart', 'spark']), b.x + rand(-8, 8), b.y - 40, pick(['#ff8fab', '#ffd166', '#7fd17a']));
          if (b.onGround && Math.random() < dt * 0.5) { b.queueTrick(); this.ctrl.jumpEdge = true; }
          break;
        case 'outing':
          patrol(30, 140, 45);
          if (every(0.7)) P.icon('heart', b.x + rand(-8, 8), b.y - 40, pick(['#ff8fab', '#ffd166', '#c9a3ff']));
          break;
        case 'study':
          this.ctrl.speed = 70;
          this.ctrl.dir = b.x < 120 ? 1 : 0;
          if (!this.ctrl.dir) b.facing = 1;
          if (every(0.9)) P.icon('spark', 211 + rand(-1, 1), 64, '#ffffff', { vx: 0, vy: -8, life: 0.9, max: 0.9, sway: 1 }); // 머그 김
          if (this.friendTalk > 0) {
            this.friendTalk -= dt;
            this.friend.frames = this.friendTalk > 0 ? this.friendPose : ['idle0', 'idle1'];
            this.friend.fps = this.friendTalk > 0 ? 2.2 : 1.4;
          }
          break;
        case 'pro_theater': // 반짝이는 눈 + 무대 위 음표
          if (every(0.25)) P.note(rand(100, 124), 40);
          if (Math.random() < dt * 5) P.icon(pick(['spark', 'star']), b.x + rand(-6, 6), b.y - rand(18, 26), pick(['#fff2a8', '#ffffff', '#ffd166']), { vy: -12, life: 0.7, max: 0.7 });
          break;
        case 'pro_school': if (every(0.9)) P.icon(pick(['spark', 'star']), rand(60, 180), rand(20, 50), '#fffaf4', { vy: -8 }); break;
        case 'pro_practice': if (every(0.4)) P.icon('drop', b.x + rand(-8, 8), b.y - 30, '#8be9fd', { vy: -10, grav: 60, sway: 0 }); break;
        case 'pro_night': if (every(0.9)) P.icon(Math.random() < 0.5 ? 'z' : 'note', b.x + 8, b.y - 30, '#fffaf4', { vx: 6, vy: -12 }); break;
        case 'pro_grad':
          if (Math.random() < dt * 24) P.icon(pick(['spark', 'star', 'heart']), rand(30, SCENE_W - 30), -6, pick(['#ffd166', '#ff8fab', '#fffaf4', '#c9a3ff', '#8be9fd']),
            { vx: rand(-8, 8), vy: rand(18, 30), life: 3.6, max: 3.6, sway: 2.5 });
          break;
        case 'audition':
          if (every(1.1)) P.icon('drop', b.x + 7, b.y - 30, '#bfe3ff', { vy: -6, grav: 40, sway: 0 });
          if (this.world.cards && Math.random() < dt * 8) P.icon('heart', rand(30, 194), SCENE_H - 40, '#ff6f9f', { vy: -30 });
          break;
        case 'awards':
          if (Math.random() < dt * (this.celebrate ? 30 : 10)) P.icon(pick(['spark', 'star', 'heart']), rand(10, SCENE_W - 10), -6, pick(['#ffd166', '#ff8fab', '#8be9fd', '#c3f584', '#c9a3ff', '#ffffff']),
            { vx: rand(-10, 10), vy: rand(18, 34), life: 3.6, max: 3.6, sway: 2.5 });
          break;
        case 'end_troupe': case 'end_duo':
          if (Math.random() < dt * 14) P.icon(pick(['heart', 'spark', 'star']), rand(10, SCENE_W - 10), -6, pick(['#ffd166', '#ff8fab', '#c9a3ff', '#fffaf4']),
            { vx: rand(-8, 8), vy: rand(18, 30), life: 3.6, max: 3.6, sway: 2.5 });
          if (this.kind === 'end_duo' && every(0.3)) P.note(rand(80, 145), SCENE_FLOOR - 40);
          break;
        case 'end_star': case 'end_broadway':
          if (Math.random() < dt * 22) P.icon(pick(['spark', 'star', 'heart']), rand(10, SCENE_W - 10), -6, pick(['#ffd166', '#ff8fab', '#8be9fd', '#c3f584', '#c9a3ff']),
            { vx: rand(-10, 10), vy: rand(18, 34), life: 3.6, max: 3.6, sway: 2.5 });
          break;
        case 'end_veteran':
          if (every(0.5)) P.note(rand(50, 175), SCENE_FLOOR - 38);
          break;
        case 'end_business':
          patrol(60, 165, 35);
          if (every(1.1)) P.note(b.x + 6, b.y - 32);
          break;
        case 'rest': case 'clinic':
          if (every(0.7)) P.icon('z', b.x - 8, b.y - 26, '#fffaf4', { vx: -6, vy: -14 });
          break;
      }
    }
  }

  // =========================================================
  // 입력
  // =========================================================
  const keys = { left: false, right: false, jump: false, jumpEdge: false };
  const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', Space: 'jump', KeyW: 'jump' };
  let keyHandler = null; // 모달이 열려 있으면 그쪽으로
  window.addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (keyHandler) { if (keyHandler(e) !== false) return; }
    const a = KEYMAP[e.code];
    if (!a) return;
    e.preventDefault();
    if (a === 'jump' && !keys.jump) keys.jumpEdge = true;
    keys[a] = true;
  });
  window.addEventListener('keyup', (e) => { const a = KEYMAP[e.code]; if (a) keys[a] = false; });
  window.addEventListener('blur', () => { keys.left = keys.right = keys.jump = false; });

  // =========================================================
  // 화면 / 장면
  // =========================================================
  const titleScene = new PlayScene($('#cv-title'));
  titleScene.setBackground(drawStageScene);
  titleScene.spot = true;

  const roomScene = new PlayScene($('#cv-room'));
  roomScene.minWorld = 320; roomScene.resize(SCENE_W); // 방은 가로 320칸: 화면이 좁으면 카메라가 따라간다
  const runScene = new ActivityScene($('#cv-run'));
  const endScene = new ActivityScene($('#cv-end'));
  const friendScene = new ActivityScene($('#cv-friend'));
  // 기본 의상: 반기마다 하나씩 열린다 (k번째 = state.idx >= k). 공연 의상 수집 업적과는 따로
  const BASIC_COSTUMES = [['shades', '검은 선글라스'], ['wings', '하얀 날개'], ['tutu', '발레 튜튜'], ['hook', '후크 선장 모자'], ['santa', '산타 모자'],
    ['catband', '왕리본'], ['starbag', '별 모양 크로스백'], ['tie', '하트 선글라스'], ['bucket', '버킷햇'], ['cap', '초록 볼캡'],
    ['jacket', '야구 잠바와 배트'], ['glasses', '빨간 동그란 안경'], ['duck', '오리 튜브'], ['gunbelt', '건 벨트와 장총'],
    ['halfmask', '하얀 반가면'], ['wig', '노란 볼륨 가발'],
    ['gat2', '밀짚모자와 분홍 리본'], ['regent', '리젠트 가발'], ['bib', '턱받이'], ['earrose', '귀 옆 장미 한 송이'], ['witch', '마녀의 검은 모자'],
    ['sequin', '반짝이 스팽글 재킷'], ['boa', '깃털 보아 목도리'], ['headset', '무대 헤드셋 마이크'], ['lei', '커튼콜 꽃목걸이'], ['tails', '지휘봉과 연미복'],
    ['cattail', '고양이 꼬리와 방울'], ['redshoes', '빨간 구두'], ['eyepatch', '해적 안대'], ['prince', '왕자 망토와 작은 왕관'], ['halo', '천사 링'],
    ['berrypin', '딸기 머리핀'], ['winter', '목도리와 귀마개'], ['rain', '우비와 노란 장화'], ['carrotband', '당근 머리띠'], ['nightcap', '잠옷 고깔모자와 베개'], ['bday', '생일 고깔모자'],
    ['brooch', '은빛 마이크 브로치'], ['sash', '20주년 리본 띠'], ['goldcape', '금빛 커튼콜 망토와 꽃다발'], ['rainbow', '무지개 깃발']];
  const BASIC_PROP = { jacket: 'bat', gunbelt: 'rifle', tails: 'baton', nightcap: 'pillow', goldcape: 'bouquet', rainbow: 'rflag' }; // 기본 의상 중 손에 드는 소품이 딸린 것
  const BASIC_NAME = Object.fromEntries(BASIC_COSTUMES);
  const SPECIAL_COSTUME = { starpj: 'wish10', sweatband: 'miniAll', labcoat: 'ttokki', letterbag: 'letters', endbook: 'allend', flowercrown: 'season4' };
  const SPECIAL_LINE = { starpj: ['별무늬 잠옷! 오늘 밤도 별똥별 보러 가야지.', '이 잠옷 입으면 꿈에서도 무대에 서.'], sweatband: ['땀 좀 흘려 볼까? 연습은 배신하지 않아!', '미니게임 전부 S! 이 땀밴드가 증거야.'], labcoat: ['비비랑 똑같은 가운! 오늘은 내가 박사님.', '주머니 속 물약은… 비밀이야.'], letterbag: ['팬레터가 너무 많아서 가방이 생겼어!', '편지 한 통 한 통 다 읽고 있어요~'], endbook: ['여섯 개의 이야기, 전부 이 책에 적어 뒀어.', '다음 이야기는 이 깃펜으로 직접 써 볼까?'], flowercrown: ['봄·여름·가을·겨울, 꽃이 하나씩! 사계절 화관이야.', '창가 장식을 다 모았더니 머리에 꽃이 피었어.'] }; // 의상 → 열어 주는 업적
  // 의상 반응: 방에서 입은 옷을 평소 활동(작품 공연 제외)에도 입고 나가고, 어울리는 활동이면 한마디·관객 반응이 달라진다 (능력치 변화 없음)
  // when: 날씨·계절 조건 (없으면 항상). 계절은 방 창밖과 같은 roomMonth() 기준 (12 = 겨울)
  const isWinter = () => roomMonth() === 12;
  const OUTFIT_REACT = {
    // 특별 의상
    starpj: { acts: ['rest', 'trip'], lines: ['별무늬 잠옷을 입고 푹 잤더니 꿈에서도 별이 반짝였어요.', '수면 안대를 내리자마자 스르르… 별똥별 꿈을 꿨어요.'] },
    sweatband: { acts: ['vocal', 'dance', 'acting', 'gym', 'acro'], lines: ['땀밴드를 질끈 묶자 선생님이 "진짜 연습벌레네!" 하고 웃었어요.', '수건으로 땀을 쓱 닦고 한 번 더! 연습실 친구들이 박수를 쳐 줬어요.'] },
    labcoat: { acts: ['english', 'study', 'teach', 'assist'], lines: ['실험 가운을 보고 다들 "박사님 오셨다!" 하며 웃었어요.', '가운 주머니에서 메모를 꺼내 척척! 비비가 된 기분이었어요.'] },
    letterbag: { acts: ['fanmeet', 'busk', 'concert'], lines: ['가방 속 팬레터를 한 통 꺼내 읽어 주자 객석에서 환호가 터졌어요!', '"그 가방, 우리 편지 넣는 가방이죠?" 팬들이 하트를 그려 보였어요.'] },
    endbook: { acts: ['watch', 'broadway', 'acting', 'assist'], lines: ['엔딩 도감 책에 오늘 본 장면을 깃펜으로 꼼꼼히 적었어요.', '"이 장면, 일곱 번째 이야기로 써도 되겠다." 깃펜이 바빠졌어요.'] },
    flowercrown: { acts: ['trip', 'fanmeet', 'busk'], lines: ['사계절 화관을 본 팬들이 "봄 여름 가을 겨울 다 들어 있네!" 하고 감탄했어요.', '화관에서 꽃향기가 솔솔~ 지나가던 나비가 머리 위에 앉았어요.'] },
    // 기본 의상 (날씨·계절과 맞으면 더 반가운 반응)
    rain: { acts: ['busk', 'trip'], when: () => roomWeather() === 'rain', lines: ['우비 차림으로 빗속에서 노래하자 우산 쓴 사람들이 하나둘 발을 멈췄어요.', '노란 장화로 물웅덩이를 첨벙! 빗소리가 박자를 맞춰 줬어요.'] },
    winter: { acts: ['busk', 'trip', 'fanmeet'], when: isWinter, lines: ['목도리와 귀마개 덕분에 추운 거리에서도 목소리가 쩌렁쩌렁!', '"귀마개 너무 귀여워요!" 팬들이 손난로를 쥐여 줬어요.'] },
    santa: { acts: ['fanmeet', 'busk', 'concert'], when: isWinter, lines: ['산타 모자를 보고 팬들이 "메리 크리스마스!" 하고 외쳤어요.', '산타 토끼가 나타났다! 객석에서 캐럴 떼창이 시작됐어요.'] },
    rainbow: { acts: ['busk', 'fanmeet'], when: () => roomWeather() === 'rainbow', lines: ['하늘의 무지개와 손에 든 무지개 깃발이 꼭 닮았어요. 다들 사진을 찍었어요!'] },
    tutu: { acts: ['dance', 'acro'], lines: ['튜튜를 입고 빙그르르 턴! 발레 선생님이 "브라보!" 하고 박수를 쳤어요.'] },
    headset: { acts: ['vocal', 'concert', 'busk'], lines: ['헤드셋 마이크 덕분에 두 손이 자유로워서 안무가 더 커졌어요.'] },
    glasses: { acts: ['english', 'study', 'teach'], lines: ['동그란 안경을 쓰니 공부가 술술 되는 기분이에요.', '안경을 고쳐 쓰며 "자, 여기 밑줄!" 학생들이 키득 웃었어요.'] },
    halfmask: { acts: ['acting'], lines: ['반가면을 쓰고 대사를 읊자 연습실 공기가 싸늘해졌어요… 소름!'] },
    witch: { acts: ['acting', 'fanmeet'], lines: ['마녀 모자를 쓰고 "히히히~" 웃었더니 다들 깜짝 놀랐어요.'] },
    jacket: { acts: ['gym'], lines: ['야구 잠바 입고 운동장 한 바퀴! 홈런 치는 기분으로 스윙 연습도 했어요.'] },
    cap: { acts: ['gym', 'trip'], lines: ['볼캡을 거꾸로 쓰고 달렸더니 기분까지 상쾌해졌어요.'] },
    duck: { acts: ['trip', 'rest'], lines: ['오리 튜브를 끼고 당근밭 개울에서 둥둥~ 완벽한 휴식이에요.'] },
    nightcap: { acts: ['rest'], lines: ['고깔모자 쓰고 베개를 꼭 껴안고… 쿨쿨, 최고의 낮잠이었어요.'] },
    bday: { acts: ['fanmeet', 'concert'], lines: ['생일 고깔모자를 보고 팬들이 생일 축하 노래를 불러 줬어요!'] },
    sequin: { acts: ['concert', 'busk'], lines: ['스팽글이 조명에 반짝반짝! 관객들 눈이 휘둥그레졌어요.'] },
    boa: { acts: ['concert', 'fanmeet'], lines: ['깃털 보아를 휙 두르자 객석에서 "꺄아!" 소리가 터졌어요.'] },
    tails: { acts: ['vocal', 'concert'], lines: ['연미복 차림으로 지휘봉을 휘두르며 발성 연습! 오케스트라가 된 기분이에요.'] },
    goldcape: { acts: ['concert', 'fanmeet'], lines: ['금빛 망토가 펄럭이자 객석이 술렁였어요. 진짜 스타 같아!'] },
    wings: { acts: ['dance', 'concert'], lines: ['하얀 날개를 달고 점프! 정말 날아오르는 줄 알았어요.'] },
  };
  // 방 세트 효과: 계절 창가 장식(또는 소품) + 어울리는 옷 → 방에 꽃잎·잎·눈이 흩날리고 전용 한마디 (사계절 화관은 어느 장식과도 세트)
  const ROOM_SETS = [
    { deco: 'sakura', hint: '봄 창가 장식 + 꽃이나 리본으로 꾸민 머리', cos: ['earrose', 'berrypin', 'rose', 'tiara', 'catband'], name: '벚꽃 나들이', shape: 'petal', colors: ['#ff9ec4', '#ffc6da', '#ffffff'], lines: ['벚꽃 가랜드 아래서 꽃단장! 봄 나들이 가고 싶다~', '꽃잎이 머리 위로 살랑살랑… 봄이다, 봄!'] },
    { deco: 'chime', hint: '여름 창가 장식 + 물놀이·햇볕 차림', cos: ['duck', 'cap', 'bucket', 'shades', 'tie'], name: '한여름 바캉스', shape: 'drop', colors: ['#8be9fd', '#bfe3ff', '#ffffff'], lines: ['딸랑~ 풍경 소리 들으니까 바다에 온 것 같아!', '여름엔 역시 바캉스 패션이지. 시원~하다!'] },
    { deco: 'maple', hint: '가을 창가 장식 + 책 읽는 사람 같은 차림', cos: ['endbook', 'glasses', 'beret', 'scarf', 'witch'], name: '가을 독서', shape: 'leaf', colors: ['#d8433a', '#ff9a3c', '#f5c242'], lines: ['단풍 리스 아래서 대본 읽기 딱 좋은 계절이야.', '가을엔 생각이 깊어져… 이번 배역의 마음도 조금 알 것 같아.'] },
    { deco: 'snow', hint: '겨울 창가 장식 + 포근한 잠옷이나 겨울 모자', cos: ['santa', 'winter', 'nightcap', 'starpj'], name: '겨울밤 포근', shape: 'flake', colors: ['#7ab8e8', '#9fc4ef', '#6f9fd8'], lines: ['눈송이 모빌이 반짝반짝… 따뜻한 코코아 마시고 싶다.', '밖은 추워도 내 방은 포근포근!'] },
    // 가구 세트: 꾸미기 상점의 소품(on) + 어울리는 옷 — 계절 상관없이
    { id: 'practice', on: ['musicstand'], decoName: '악보 보면대', hint: '악보를 세워 두는 소품 + 연습하거나 춤출 때 입는 옷', cos: ['sweatband', 'headset', 'tutu', 'redshoes', 'tails'], name: '밤샘 연습실', shape: 'note', colors: ['#ff6fa3', '#9b7bff', '#5fb8ea'], lines: ['보면대 앞에 서니까 연습 모드 ON! 한 번만 더 해 보자.', '음표가 방 안에 둥둥… 오늘 연습은 밤새도록!'] },
    { id: 'party', on: ['mirrorball'], decoName: '미러볼', hint: '천장에서 빙글빙글 도는 소품 + 반짝반짝 무대 차림', cos: ['sequin', 'boa', 'goldcape', 'bday', 'wig'], name: '반짝 파티 나이트', shape: 'spark', colors: ['#ffd166', '#ff8fb8', '#ffffff'], lines: ['미러볼 아래선 누구나 주인공이지! 빙글빙글~', '오늘 밤 내 방은 파티장! 음악 크게 틀어!'] },
    { id: 'tea', on: ['teatable'], decoName: '동그란 티 테이블', hint: '차 마시는 작은 탁자 + 왕자·공주 같은 우아한 차림', cos: ['prince', 'tiara', 'rose', 'brooch', 'catband'], name: '오후의 티 파티', shape: 'heart', colors: ['#ffb3c8', '#ffd9a8', '#c9b6ff'], lines: ['따뜻한 당근 차 한 잔… 오늘은 우아하게.', '새끼손가락을 살짝 들고 홀짝. 귀족이 된 기분이야.'] },
    { id: 'dream', on: ['lights'], decoName: '반짝이 전구 줄', hint: '반짝이는 전구 소품 + 하늘을 나는 꿈 같은 차림', cos: ['wings', 'halo', 'starpj', 'nightcap'], name: '꿈나라 별밤', shape: 'star', colors: ['#ffe27a', '#bfe3ff', '#ffffff'], lines: ['전구가 별처럼 반짝… 꿈속 무대로 날아가 볼까?', '오늘 밤엔 별 사이를 걷는 꿈을 꿀 것 같아.'] },
  ];
  ROOM_SETS.forEach((z) => { if (!z.id) z.id = z.deco; });
  const SETS_KEY = 'bunnystar-sets'; // 찾은 세트 (모든 회차)
  const loadSets = () => { try { return JSON.parse(localStorage.getItem(SETS_KEY) || '{}'); } catch (e) { return {}; } };
  const markSet = (z) => { const d = loadSets(); if (d[z.id]) return false; d[z.id] = 1; try { localStorage.setItem(SETS_KEY, JSON.stringify(d)); } catch (e) {} return true; };
  const outfitName = (id) => SPECIAL_NAME[id] || BASIC_NAME[id] || COSTUME_NAME[id] || id;
  function renderSets() {
    const d = loadSets(), SD = { sakura: '벚꽃 가랜드', chime: '유리 풍경', maple: '단풍잎 리스', snow: '눈송이 모빌' };
    $('#set-count').textContent = `${ROOM_SETS.filter((z) => d[z.id]).length} / ${ROOM_SETS.length}`;
    $('#set-list').innerHTML = ROOM_SETS.map((z) => { const got = d[z.id];
      return `<div class="card ach ${got ? 'got' : 'locked'} has-rw"><span class="ach-rw"><img src="${outfitThumb(z.cos[0])}" alt=""><small>세트</small></span><img src="${iconURL('balloon')}" alt=""><span class="cn">${got ? esc(z.name) : '???'}</span><span class="cd">${got ? `${esc(z.deco ? SD[z.deco] : z.decoName)} + ${esc(z.cos.map(outfitName).join(', '))}${z.deco ? ' (사계절 화관도 OK)' : ''}` : `힌트: ${esc(z.hint)}`}</span></div>`; }).join('');
  }
  function roomSet() {
    const rm = state && state.room, cs = myCostume(); if (!rm || !cs) return null;
    return ROOM_SETS.find((z) => z.deco ? z.deco === rm.sdeco && (z.cos.includes(cs) || cs === 'flowercrown') : z.on.every((k) => rm.on && rm.on[k]) && z.cos.includes(cs)) || null;
  }
  const SHOW_FAN_ACTS = ['fanmeet', 'stageDoor', 'busk']; // 작품 의상: 그 공연을 본 팬들이 알아본다
  const SHOW_FAN_LINES = ['작품 의상을 알아본 팬이 "그 공연 봤어요!" 하고 반가워했어요.', '"그 의상 그대로 와 줬어!" 팬들이 공연 속 대사를 따라 외쳤어요.'];
  const AUDIENCE_ACTS = ['busk', 'fanmeet', 'concert'];
  const AUDIENCE_LINES = ['관객 한 명이 "그 옷 너무 귀여워요!" 하고 외쳤어요.', '"오늘 의상 뭐예요?" 팬들이 사진을 찰칵찰칵 찍었어요.'];
  const NO_WEAR_SCENES = ['rest', 'clinic', 'pro_theater']; // 누워 있거나 얼굴만 보이는 장면엔 의상을 그리지 않음
  function outfitReact(actId) { // 한마디 또는 null
    const cs = myCostume(); if (!cs || !actId) return null;
    const r = OUTFIT_REACT[cs];
    if (r && r.acts.includes(actId) && (!r.when || r.when())) return Math.random() < 0.7 ? pick(r.lines) : null; // 같은 활동을 연달아 해도 매번 나오진 않게
    if (COSTUME_NAME[cs] && SHOW_FAN_ACTS.includes(actId) && Math.random() < 0.5) return pick(SHOW_FAN_LINES);
    if (AUDIENCE_ACTS.includes(actId) && Math.random() < 0.35) return pick(AUDIENCE_LINES);
    return null;
  }
  function wearOutfit(scene, sceneId) { // 평소 활동 장면에 방에서 입은 옷 입히기 (장면 소품이 없으면 의상 소품도)
    const cs = myCostume(); if (!cs || NO_WEAR_SCENES.includes(sceneId)) return;
    scene.bunny.costume = cs; if (!scene.bunny.prop) scene.bunny.prop = propFor(cs);
  }
  const SPECIAL_NAME = { starpj: '별무늬 잠옷과 수면 안대', sweatband: '연습벌레 땀밴드와 수건', labcoat: '비비네 실험 가운', letterbag: '하트 우편 가방', endbook: '엔딩 도감 책과 깃펜', flowercrown: '사계절 화관' };
  const ACH_REWARD = Object.fromEntries(Object.entries(SPECIAL_COSTUME).map(([cs, ach]) => [ach, cs])); // 업적 → 상품 의상
  const _outfitThumbs = {};
  function outfitThumb(cs, scale = 2) { // 의상을 입은 토끼 그림 (업적 화면 상품 미리보기)
    const key = cs + '|' + scale; if (_outfitThumbs[key]) return _outfitThumbs[key];
    const W0 = 28, H0 = 36, c = document.createElement('canvas'); c.width = W0 * scale; c.height = H0 * scale;
    const t = document.createElement('canvas'); t.width = W0; t.height = H0; const g = t.getContext('2d');
    const f = getBunnyFrame('idle0', { plain: true }), ox = 5, oy = 2;
    drawCostume(g, cs, 'idle0', ox, oy, 'back'); g.drawImage(f, ox, oy); drawCostume(g, cs, 'idle0', ox, oy, 'front', f);
    const cg = c.getContext('2d'); cg.imageSmoothingEnabled = false; cg.drawImage(t, 0, 0, c.width, c.height);
    return (_outfitThumbs[key] = c.toDataURL());
  }
  const specialOpen = (id) => !!(SPECIAL_COSTUME[id] && Ach.load().got[SPECIAL_COSTUME[id]]);
  const ALWAYS_OPEN = new Set(['rainbow']); // 처음부터 입을 수 있는 기본 의상
  const basicOpen = (id) => { if (ALWAYS_OPEN.has(id)) return !!state; const k = BASIC_COSTUMES.findIndex((b) => b[0] === id); return k >= 0 && !!state && state.idx >= k; };
  const basicCount = () => (state ? BASIC_COSTUMES.filter(([id]) => basicOpen(id)).length : 0);
  const myCostume = () => (state && state.room && state.room.costume && state.room.costume !== 'none' ? state.room.costume : null);
  const propFor = (cs) => (cs && BASIC_PROP[cs]) || (cs && state && state.costumeProps && state.costumeProps[cs] ? COSTUME_PROP[cs][0] : null);
  { const sb = roomScene.setBackground.bind(roomScene); roomScene.setBackground = (...a) => { sb(...a); roomScene.bunny.costume = myCostume(); roomScene.bunny.prop = roomScene.baseProp = propFor(myCostume()); }; }
  runScene.setBackground(drawActivityScene, 'vocal');

  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
    titleScene.visible = id === 'scr-title';
    roomScene.visible = id === 'scr-home';
    endScene.visible = id === 'scr-ending';
    document.body.classList.toggle('at-home', id === 'scr-home');
    document.body.classList.toggle('in-game', id === 'scr-home');
    document.body.classList.toggle('at-ending', id === 'scr-ending');
    document.body.classList.toggle('at-title', id === 'scr-title');
    Bgm.play(id === 'scr-ending' ? 'ending' : 'room'); syncAmbient();
  }

  let last = performance.now();
  const STEP = 1 / 120; let acc = 0;
  function loop(now) {
    let dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; acc += dt;
    const live = [titleScene, roomScene, runScene, endScene, friendScene, typeof proScene !== 'undefined' ? proScene : null].filter((s) => s && s.visible);
    while (acc >= STEP) { for (const s of live) s.update(STEP); acc -= STEP; }
    for (const s of live) s.draw();
    if (roomScene.visible) { positionBubble(); syncAct(); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // =========================================================
  // 상태 / 저장
  // =========================================================
  const SAVE_KEY = 'bunnystar-save-v4';
  let state = null;

  // ---------- 20년 연대기 ----------
  function miniLevel() { return state ? Math.min(1, (calendar(state.idx).year - 1) / 15) : 0; }
  function logEv(t, x) { if (!state) return; (state.log = state.log || []).push({ i: state.idx, t, x }); }
  function logFans() {
    state.flags.fanMark = state.flags.fanMark || 0;
    for (const m of [1000, 10000, 60000, 100000]) if (state.fans >= m && state.flags.fanMark < m) { state.flags.fanMark = m; logEv('fans', `팬 ${fmtFans(m)}명 돌파!`); }
  }
  let slot = 1; // 저장 칸 1~3 (1번은 예전 저장과 같은 자리)
  const slotKey = (n) => (n === 1 ? SAVE_KEY : `${SAVE_KEY}-s${n}`);
  let saveWarned = false; // 자동 저장이 막힌 브라우저(시크릿 모드·일부 앱 안 브라우저 등)면 한 번 알려 주기
  function save() {
    try { localStorage.setItem(slotKey(slot), JSON.stringify(state)); return true; } catch (e) {
      if (!saveWarned) { saveWarned = true; setTimeout(() => toast('이 브라우저에서는 기록이 저장되지 않아요. 사파리·크롬에서 열거나, 메뉴에서 저장 코드를 만들어 두세요.', 7000), 600); }
      return false;
    }
  }
  function loadSave(n = slot) { try { const t = localStorage.getItem(slotKey(n)); const s = t ? JSON.parse(t) : null; return s && s.v === 4 ? s : null; } catch (e) { return null; } }
  function clearSave() { try { localStorage.removeItem(slotKey(slot)); } catch (e) {} }
  const anySave = () => [1, 2, 3].some((n) => loadSave(n));
  // 저장 칸 고르기: mode 'new'(새로 시작·덮어쓰기) | 'load'(이어하기)
  let slotMode = 'load', slotCb = null, slotArm = 0;
  function openSlots(mode, cb) {
    slotMode = mode; slotCb = cb; slotArm = 0;
    $('#slot-title').textContent = mode === 'load' ? '어느 기록을 이어 할까요?' : '어느 칸에 저장할까요?';
    renderSlots(); openModal('#mdl-slot');
  }
  function renderSlots() {
    $('#slot-list').innerHTML = [1, 2, 3].map((n) => {
      const s = loadSave(n);
      const desc = s ? (() => { const c = calendar(Math.min(s.idx, TOTAL_TURNS - 1)); return `데뷔 ${c.year}년차 ${SEASONS[c.season]} · ${RANKS[s.rank].name} · 팬 ${fmtFans(s.fans)}명`; })() : '비어 있음';
      const dis = slotMode === 'load' && !s;
      const warn = slotMode !== 'load' && s ? (slotArm === n ? '한 번 더 누르면 덮어써요!' : '덮어쓰기') : '';
      return `<button class="slot-card ${s ? 'full' : ''} ${slotArm === n ? 'warn' : ''}" data-slot="${n}" ${dis ? 'disabled' : ''}>
        <span class="sn">저장 ${n}</span><b>${s ? esc(s.name) : '—'}</b><span class="sd">${esc(desc)}</span>${warn ? `<span class="sw">${warn}</span>` : ''}</button>`;
    }).join('');
  }
  $('#slot-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-slot]'); if (!b || b.disabled) return;
    const n = +b.dataset.slot;
    if (slotMode !== 'load' && loadSave(n) && slotArm !== n) { slotArm = n; renderSlots(); return; }
    closeModal('#mdl-slot'); slot = n; if (slotCb) slotCb(n);
  });
  $('#slot-cancel').addEventListener('click', () => closeModal('#mdl-slot'));

  // ---------- 저장 코드: 다른 기기·브라우저로 옮기기 ----------
  const CODE_HEAD = 'BUNNYSTAR1:', CODE_HEAD2 = 'BUNNYSTAR2:'; // 2 = 압축한 코드 (훨씬 짧아서 메신저로 보내도 안 잘림)
  const b64 = (bytes) => { let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); };
  const canZip = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
  const pipeBytes = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  async function encodeSave(st) {
    const bytes = new TextEncoder().encode(JSON.stringify(Object.assign({}, st, { album: undefined }))); // 예전 사진 앨범 자료는 코드에 넣지 않는다
    if (canZip) { try { return CODE_HEAD2 + b64(await pipeBytes(bytes, new CompressionStream('deflate-raw'))); } catch (e) { /* 아래 옛 방식 */ } }
    return CODE_HEAD + b64(bytes);
  }
  async function decodeSave(code) {
    // 메신저·키보드가 끼워 넣는 보이지 않는 글자, 전각 문자(：Ａ), 줄바꿈 등은 모두 걸러 내고 읽는다
    const t = String(code).normalize('NFKC').replace(/[^A-Za-z0-9+/=:]/g, '');
    const m = /BUNNYSTAR([12]):/i.exec(t); if (!m) throw new Error('head'); // 앞에 다른 글자가 붙어 와도 찾아서 읽기
    const v2 = m[1] === '2', body = t.slice(m.index + m[0].length).replace(/[^A-Za-z0-9+/=]/g, '');
    if (body.length > 200 && !/[A-Z]/.test(body)) throw new Error('lower'); // 코드 전체가 소문자로 바뀌어 들어옴 (복구 불가)
    let bytes;
    try { const bin = atob(body); bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0)); } catch (e) { throw new Error('cut'); }
    if (v2) { if (!canZip) throw new Error('old'); try { bytes = await pipeBytes(bytes, new DecompressionStream('deflate-raw')); } catch (e) { throw new Error('cut'); } }
    let st; try { st = JSON.parse(new TextDecoder().decode(bytes)); } catch (e) { throw new Error('cut'); }
    if (!st || st.v !== 4 || !st.stats || typeof st.idx !== 'number') throw new Error('shape');
    st.name = String(st.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 6) || '토끼'; // 이름 칸과 같은 규칙 (6글자)
    return st;
  }
  let codeMode = 'export';
  function openCode(mode) {
    codeMode = mode;
    const ta = $('#code-text'); $('#code-msg').textContent = ''; $('#code-msg').classList.remove('err');
    if (mode === 'export') {
      save();
      $('#code-title').textContent = '저장 코드 만들기';
      $('#code-help').textContent = '이 코드를 복사해 두었다가, 타이틀 화면의 "저장 코드로 불러오기"에 붙여 넣으면 이어 할 수 있어요.';
      ta.value = '코드를 만드는 중…'; ta.readOnly = true; $('#code-go').textContent = '복사하기';
      $('#code-share').hidden = !navigator.share; $('#code-share').textContent = '공유하기';
      encodeSave(state).then((c) => { ta.value = c; $('#code-msg').textContent = `코드 길이 ${c.length.toLocaleString()}자 · 카카오톡에서는 메시지를 눌러 '전체보기'를 연 뒤 복사해야 전부 옮겨져요.`; ta.focus(); ta.select(); });
    } else {
      $('#code-title').textContent = '저장 코드로 불러오기';
      $('#code-help').textContent = '복사해 둔 코드를 아래에 붙여 넣어 주세요. (BUNNYSTAR 로 시작해요)';
      ta.value = ''; ta.readOnly = false; $('#code-go').textContent = '불러오기';
      $('#code-share').hidden = !(navigator.clipboard && navigator.clipboard.readText); $('#code-share').textContent = '복사한 코드 붙여넣기';
    }
    openModal('#mdl-code');
  }
  $('#code-text').addEventListener('keydown', (e) => e.stopPropagation());
  $('#menu-export').addEventListener('click', () => { closeModal('#mdl-menu'); openCode('export'); });
  $('#btn-import').addEventListener('click', () => openCode('import'));
  $('#code-close').addEventListener('click', () => closeModal('#mdl-code'));
  $('#code-share').addEventListener('click', async () => {
    if (codeMode !== 'export') { // 불러오기: 키보드·입력칸을 거치지 않고 복사해 둔 글을 그대로 읽어서 바로 불러오기
      try { $('#code-text').value = await navigator.clipboard.readText(); $('#code-go').click(); }
      catch (e) { $('#code-msg').classList.add('err'); $('#code-msg').textContent = '복사한 글을 읽지 못했어요. 아래 칸에 길게 눌러 붙여 넣어 주세요.'; }
      return;
    }
    // 만들기(폰): 공유 시트로 카카오톡 등에 코드 전체를 바로 보내기
    const c = $('#code-text').value; if (!c.startsWith('BUNNYSTAR')) return;
    try { await navigator.share({ text: c }); } catch (e) { /* 취소 */ }
  });
  // ---------- 마스터 키: 모든 엔딩·업적 열기 (불러오기 칸에 입력). 코드에는 키의 해시만 둔다 ----------
  const MASTER_HASH = '1n0ymqcyutn';
  function keyHash(s) { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); }
  function masterKey(text) {
    const k = String(text).normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (k.length > 40 || keyHash(k) !== MASTER_HASH) return false;
    const d = new Date(), today = `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
    // 엔딩: 이미 본 엔딩의 기록은 그대로 두고, 안 본 것만 채운다
    const rec = loadEndings(); let newEnd = 0;
    ENDINGS.forEach((e) => { if (!rec[e.id]) { rec[e.id] = { name: '토끼', big: false, date: today, count: 1, log: null, sum: null, note: '', master: true }; newEnd++; } });
    try { localStorage.setItem(END_KEY, JSON.stringify(rec)); } catch (e) {}
    // 업적: 마찬가지로 안 딴 것만
    const a = Ach.load(); a.at = a.at || {}; let newAch = 0;
    Ach.LIST.forEach((x) => { if (!a.got[x.id]) { a.got[x.id] = today; a.at[x.id] = '마스터 키로 열림'; newAch++; } });
    try { localStorage.setItem('bunnystar-ach-v1', JSON.stringify(a)); } catch (e) {}
    // 출연작 도감: 안 나온 작품만, 그 작품에서 맡을 수 있는 가장 높은 배역으로 1번 출연
    const dex = ShowDex.load(); let newDex = 0;
    SHOWS.forEach((x) => { if (!dex[x.id]) { dex[x.id] = { n: 1, role: x.fixedRole !== undefined ? x.fixedRole : ROLES.length - 1, year: 20 }; newDex++; } });
    try { localStorage.setItem('bunnystar-shows-v1', JSON.stringify(dex)); } catch (e) {}
    // 세트 도감
    const sets = loadSets(); let newSet = 0;
    ROOM_SETS.forEach((z) => { if (!sets[z.id]) { sets[z.id] = 1; newSet++; } });
    try { localStorage.setItem(SETS_KEY, JSON.stringify(sets)); } catch (e) {}
    closeModal('#mdl-code');
    toast(`마스터 키! 엔딩 ${ENDINGS.length}개 · 업적 ${Ach.LIST.length}개 · 출연작 ${SHOWS.length}편 · 세트 ${ROOM_SETS.length}개가 모두 열렸어요.`, 6000);
    void newEnd; void newAch; void newDex; void newSet;
    return true;
  }
  $('#code-go').addEventListener('click', async () => {
    const msg = $('#code-msg'), ta = $('#code-text');
    if (codeMode === 'export') {
      ta.select();
      try { await navigator.clipboard.writeText(ta.value); msg.textContent = '복사했어요! 메모장이나 메신저에 붙여 넣어 보관하세요.'; }
      catch (e) { msg.textContent = '자동 복사가 막혀 있어요. 위 코드를 길게 눌러(또는 Ctrl+C) 직접 복사해 주세요.'; }
      return;
    }
    if (masterKey(ta.value)) return;
    let st;
    try { st = await decodeSave(ta.value); } catch (e) {
      msg.classList.add('err');
      msg.textContent = e.message === 'head' ? '저장 코드를 찾지 못했어요. BUNNYSTAR 로 시작하는 코드를 통째로 붙여 넣어 주세요.'
        : e.message === 'cut' ? `코드가 중간에 잘린 것 같아요 (지금 ${ta.value.replace(/\s+/g, '').length.toLocaleString()}자). 카카오톡이라면 메시지를 눌러 '전체보기'를 연 뒤 전체를 복사해 주세요.`
        : e.message === 'lower' ? "코드의 영어 대문자가 모두 소문자로 바뀌어 들어왔어요. 코드를 다시 복사한 뒤 '복사한 코드 붙여넣기' 버튼을 눌러 주세요."
        : e.message === 'old' ? '이 브라우저는 새 저장 코드를 읽지 못해요. 브라우저를 최신 버전으로 업데이트해 주세요.'
        : '저장 코드가 올바르지 않아요. 처음부터 끝까지 빠짐없이 붙여 넣었는지 확인해 주세요.';
      return; }
    closeModal('#mdl-code');
    openSlots('new', () => { state = st; save(); startHome(false); toast(`${st.name}의 기록을 불러왔어요!`); });
  });

  const MINI_OF = { vocal: 'rhythm', dance: 'dance', acro: 'dance', acting: 'acting', busk: 'busk', stageDoor: 'sign', fanmeet: 'photo', concert: 'hearts', teach: 'script', study: 'script' };
  const seasonMonth = () => SEASON_MONTH[calendar(state.idx).season];
  // ---------- 출연작 도감 기록: 언제부터 언제까지, 무슨 일이 있었는지 ----------
  const whenOf = (i) => { const c = calendar(Math.min(i, TOTAL_TURNS - 1)); return `데뷔 ${c.year}년차 ${SEASONS[c.season]}`; };
  function dexRun(role) { const t = new Date(); return { name: state.name, i: state.idx, role, from: whenOf(state.idx), date: `${t.getFullYear()}.${t.getMonth() + 1}.${t.getDate()}` }; }
  function dexFinish(c, x) {
    const run = ShowDex.openRun(c.id, state.name); if (!run) return;
    const from = run.i != null ? run.i : state.idx;
    const ev = (state.log || []).filter((l) => l.i >= from && l.i <= state.idx && (l.x.includes(x.title) || ['award', 'nominee', 'rival', 'rank', 'concert', 'fans'].includes(l.t)))
      .map((l) => `${whenOf(l.i).replace('데뷔 ', '')} · ${l.x}`).slice(-6);
    ShowDex.finish(c.id, state.name, { to: whenOf(state.idx), ev });
  }

  // ---------- 작품 액자: 이번 회차에 했던 작품 포스터를 방에 건다 ----------
  const _poster = {};
  function showPoster(id) { // 작품의 무대 + 그 작품 의상을 입은 토끼 (224×126)
    if (_poster[id]) return _poster[id];
    const x = SHOW_BY_ID[id]; if (!x) return null;
    const c = document.createElement('canvas'); c.width = SCENE_W; c.height = SCENE_H; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const th = showTheme(x), cs = THEME_COSTUME[th], bx = SCENE_W / 2 - SPRITE_W / 2, by = SCENE_FLOOR - SPRITE_H;
    drawActivityScene(g, SCENE_W, SCENE_H, SCENE_FLOOR, `show:${th}:${x.size === 'large' ? 'big' : ''}:${x.id}`);
    const f = getBunnyFrame('cheer', { happy: true });
    if (cs) drawCostume(g, cs, 'cheer', bx, by, 'back');
    g.drawImage(f, bx, by);
    if (cs) drawCostume(g, cs, 'cheer', bx, by, 'front', f);
    return (_poster[id] = c);
  }
  const _thumb = {};
  function framePhoto() { // 액자 안에 들어갈 22×13 작은 포스터
    const id = state && state.room && state.room.poster; if (!id || !SHOW_BY_ID[id]) return null;
    if (_thumb[id]) return _thumb[id];
    const p = showPoster(id), c = document.createElement('canvas'); c.width = 22; c.height = 13; const g = c.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(p, 40, 34, 144, 85, 0, 0, 22, 13); // 토끼가 선 무대 가운데를 잘라 담는다
    return (_thumb[id] = c);
  }
  function refreshRoom() { if (!state) return; roomScene.setBackground(drawRoomScene, roomMonth(), roomDeco()); syncAmbient(); }
  function syncAmbient() { Bgm.setAmbient(state && roomScene.visible ? (roomWeather() === 'rain' ? 'rain' : roomNight() ? 'night' : null) : null); }
  function renderAlbum() {
    const ids = Object.keys(state.played || {}).filter((id) => SHOW_BY_ID[id]), cur = state.room && state.room.poster;
    $('#album-count').textContent = `${ids.length}편`;
    $('#album-list').innerHTML = ids.length ? ids.map((id) => {
      const x = SHOW_BY_ID[id], p = state.played[id];
      return `<button class="album-item ${id === cur ? 'on' : ''}" data-poster="${id}"><img src="${showPoster(id).toDataURL()}" alt=""><span>${id === cur ? '✓ ' : ''}〈${esc(x.title)}〉</span><small>${ROLES[p.role] ? ROLES[p.role].name : ''} · ${p.n}번 출연</small></button>`;
    }).join('') : '<p class="card-help">아직 출연한 작품이 없어요. 작품에 출연하면 여기서 포스터를 골라 액자에 걸 수 있어요.</p>';
    $('#album-clear').hidden = !cur;
  }
  function openAlbum() { if (!state) return; renderAlbum(); openModal('#mdl-album'); }
  const roomDeco = () => ({ photo: framePhoto(), shows: (state.contracts || []).map((c) => Posters.draw(c.id)), wardrobe: Object.keys(state.wardrobe || {}), stage: state.counts.stage || 0, awards: state.counts.awards, rank: state.rank, gifts: state.counts.gifts || 0, letters: state.counts.letters || 0, year: calendar(state.idx).year, room: roomState(), weather: roomWeather(), night: roomNight() });
  const roomWeather = () => weatherOf(state), roomNight = () => isNightOf(state), roomMonth = () => roomMonthOf(state);
  // ---------- 반기 목표 (비비가 정해 줌) ----------
  function ensureMission() {
    if (!state || state.idx >= TOTAL_TURNS) return null;
    if (state.mission && state.mission.idx === state.idx) return state.mission;
    const st = state.stats, { year } = calendar(state.idx);
    const reward = 40 + year * 6;
    let m;
    if (state.stress >= 55) m = { type: 'stress', target: 40, text: '스트레스 40 이하로 마무리' };
    else if (state.hp < state.hpMax * 0.45) m = { type: 'hp', target: Math.round(state.hpMax * 0.6), text: `체력 ${Math.round(state.hpMax * 0.6)} 이상으로 마무리` };
    else {
      const low = ['vocal', 'dance', 'acting'].sort((a, b) => st[a] - st[b])[0];
      const opts = st[low] <= STAT_CAP - 4 ? [{ type: 'stat', key: low, base: st[low], target: st[low] >= 85 ? 2 : st[low] >= 60 ? 3 : 5, text: '' }] : []; // 거의 다 오른 재능은 목표로 안 낸다
      if (state.fans >= 50) opts.push({ type: 'fans', base: state.fans, target: Math.max(100, Math.round(state.fans * (state.fans >= 20000 ? 0.08 : 0.12) / 50) * 50), text: '' });
      if (state.money < livingCost(state) * 2) opts.push({ type: 'money', base: state.money, target: 100, text: '당근 100개 더 모으기' });
      if (!opts.length) opts.push({ type: 'stress', target: Math.max(20, state.stress - 10), text: '' }); // 낼 목표가 없으면 컨디션 관리
      m = opts[Math.floor(Math.random() * opts.length)];
      if (m.type === 'stress') m.text = `스트레스 ${m.target} 이하로 마무리`;
      if (m.type === 'stat') m.text = `${STAT_NAME[m.key]} +${m.target} 올리기`;
      if (m.type === 'fans') m.text = `팬 ${fmtFans(m.target)}명 더 모으기`;
    }
    state.mission = Object.assign(m, { idx: state.idx, reward });
    return state.mission;
  }
  function missionDone(m) {
    switch (m.type) {
      case 'stress': return state.stress <= m.target;
      case 'hp': return state.hp >= m.target;
      case 'stat': return state.stats[m.key] - m.base >= m.target;
      case 'fans': return state.fans - m.base >= m.target;
      case 'money': return state.money - m.base >= m.target;
    }
    return false;
  }
  function missionShort(m) {
    return m.type === 'stat' ? `${STAT_NAME[m.key]} +${m.target}` : m.type === 'fans' ? `팬 +${fmtFans(m.target)}` : m.type === 'money' ? `당근 +${m.target}` : m.type === 'stress' ? `스트레스 ${m.target} 이하` : m.type === 'hp' ? `체력 ${m.target} 이상` : m.text;
  }
  function renderHudGoal() { // 위쪽 바: 이번 반기 목표 (누르면 목표 창)
    const el = $('#hud-goal'); if (!el) return;
    const m = state && ensureMission();
    el.hidden = !m; if (m) el.innerHTML = `<img src="${iconURL('board', 3)}" alt="목표"><span>${esc(missionShort(m))}</span>`;
  }
  function renderMission() {
    const m = ensureMission(), el = $('#mission');
    $('#dk-mission').classList.toggle('dot', !!m && state.missionSeen !== state.idx);
    if (!m) { el.innerHTML = '<span>이번 반기에는 목표가 없어요.</span>'; return; }
    el.innerHTML = `<img src="${iconURL('board', 3)}" alt=""><span><small>비비의 이번 반기 목표</small>${esc(m.text)}</span><b class="mrw"><img src="${iconURL('carrot', 3)}" alt="보상">+${m.reward}</b>`;
  }

  function roomState() {
    const rm = state.room || (state.room = { wall: 'pink', rug: 'heart', bed: 'pink', owned: {}, on: {} });
    if (rm.owned['beanbag@on']) { delete rm.owned['beanbag@on']; rm.owned['musicstand@on'] = 1; if (rm.on.beanbag) rm.on.musicstand = rm.on.beanbag; } // 하트 빈백 → 보면대로 교환
    if (rm.on.beanbag !== undefined) delete rm.on.beanbag;
    if (!rm.sdeco) rm.sdeco = 'none';
    return rm;
  }
  function syncLook() {
    BUNNY_LOOK.glasses = !!state && calendar(Math.min(state.idx, TOTAL_TURNS - 1)).year >= 14;
    const lk = (state && state.look) || {};
    BUNNY_LOOK.fur = lk.fur || 'white'; BUNNY_LOOK.ear = lk.ear || 'up'; BUNNY_LOOK.tie = lk.tie || 'red';
  }

  function troubleResult(act) {
    const tr = troubleCheck(state);
    if (!tr) return null;
    state.flags.trouble = 1;
    return tr.kind === 'sick'
      ? { scene: 'clinic', title: '몸살이 났어요', line: '무리했나 봐요… 병원에서 쉬었어요.', changes: applyFx(state, tr.fx), bad: true }
      : { scene: act.scene, runaway: true, title: '땡땡이!', line: '너무 지쳐서 몰래 도망쳤어요…', changes: applyFx(state, tr.fx), bad: true };
  }

  const REVIEW_LINE = {
    great: ['호평 일색! "인생 연기"라는 관람 후기가 쏟아졌어요.', '기립 박수! 커튼콜이 끝나지 않았어요.', '평론가가 "올해의 발견"이라고 썼어요.'],
    good: ['무난한 공연. 따뜻한 박수를 받았어요.', '오늘도 무사히 막이 내렸어요.', '관객들이 웃고 울었어요.'],
    bad: ['혹평… "아직 이 배역엔 무리"라는 후기가 달렸어요.', '객석 반응이 미지근했어요…', '스스로도 아쉬운 공연이었어요.'],
  };
  const MISTAKE_LINE = ['가사를 한 줄 놓쳤어요!', '동선이 꼬여 상대 배우와 부딪혔어요!', '소품을 무대 위에 떨어뜨렸어요!', '고음에서 삑사리가 났어요!'];
  function performShow(c, n) {
    const x = SHOW_BY_ID[c.id];
    const r = showFx(state, c, n);
    markFan(state);
    let line = (r.mistake ? '실수! ' + pick(MISTAKE_LINE) + '\n' : '') + pick(REVIEW_LINE[r.review]);
    if (n > 1) line += `\n(${n}작품 겹치기 중 — 체력 소모 ×${(1 + 0.35 * (n - 1)).toFixed(2)})`;
    const cos = THEME_COSTUME[showTheme(x)];
    state.wardrobe = state.wardrobe || {};
    if (!state.wardrobe[cos]) { state.wardrobe[cos] = 1; line += `\n새 의상 획득: ${COSTUME_NAME[cos]}!`; achCheck(); }
    const res = { scene: 'perform', role: c.role, title: `〈${x.title}〉 ${ROLES[c.role].name}`, line, changes: applyFx(state, r.fx), bad: r.mistake, gift: fanGifts(state, 'show'), showTitle: x.title, showObj: x };
    laraVisit(res);
    return res;
  }

  // ---------- 라라와 서로의 공연 보기 ----------
  function laraShowTitle() { // 라라가 이번 반기에 출연 중인 작품 (반기마다 바뀜)
    const r = rivalOf(state);
    if (!r.show || r.show.idx !== state.idx) {
      const pool = SHOWS.filter((x) => x.fixedRole === undefined && (r.rank >= 2 ? x.size !== 'small' : true));
      r.show = { idx: state.idx, id: pick(pool).id };
    }
    return SHOW_BY_ID[r.show.id].title;
  }
  // 라라가 내 공연을 보러 옴: 관계에 따라 꽃다발 / 박수 / 흥
  function laraVisit(res) {
    const f = state.flags; if (calendar(state.idx).year < 2 || f.laraSaw === state.idx || Math.random() > 0.2) return;
    f.laraSaw = state.idx;
    const bond = f.laraBond || 0;
    let line, fx;
    if (bond >= 2) { line = '객석의 라라가 꽃다발을 흔들었어요! "오늘은… 인정."'; fx = { stress: -6, charm: 1 }; }
    else if (bond >= 1) { line = '객석의 라라가 커튼콜 때 제일 먼저 일어나 박수를 쳤어요.'; fx = { stress: -3, acting: 1 }; }
    else { line = '객석 끝에 팔짱 낀 라라가 보였어요. "흥." …그래도 끝까지 봤어요.'; fx = { stress: 2, acting: 1 }; }
    if ((f.laraVisitBond || 0) < 2) { f.laraVisitBond = (f.laraVisitBond || 0) + 1; f.laraBond = bond + 1; }
    logEv('rival', bond >= 2 ? '라라가 내 공연에 꽃다발을 들고 옴' : '라라가 내 공연을 보러 옴');
    res.line += '\n' + line; res.changes = res.changes.concat(applyFx(state, fx)); res.laraSeat = bond >= 1 ? 'cheer' : 'cross';
  }

  function performActivity(act, bonus) {
    if (act.cat === 'fan') {
      const r = fanEventFx(state, act, bonus);
      markFan(state, act.id);
      if (act.id === 'concert') { const n = (state.counts.concerts || 0) + 1; if (n === 1 || n % 5 === 0) logEv('concert', n === 1 ? '첫 단독 콘서트!' : `단독 콘서트 ${n}회째`); }
      if (act.id === 'fanmeet' && !state.flags.logFanmeet) { state.flags.logFanmeet = 1; logEv('fanmeet', '첫 팬미팅'); }
      let note = r.heat < 0.95 ? `\n(최근 자주 해서 팬이 덜 모였어요 ×${r.heat.toFixed(2)})` : '';
      if (bonus) note = `\n미니게임 ${bonus.grade}등급 — 효과 ×${bonus.mult}!` + note;
      return { scene: act.scene, title: act.name, line: pick(ACT_LINES[act.id]) + note, changes: applyFx(state, r.fx), gift: fanGifts(state, act.id) };
    }
    const { fx, cond } = activityFx(state, act, bonus);
    let note = cond < 1 ? '\n(스트레스 때문에 집중이 잘 안 됐어요)' : cond > 1 ? '\n(컨디션 최고!)' : '';
    if (bonus) note = `\n미니게임 ${bonus.grade}등급 — 효과 ×${bonus.mult}!` + note;
    if (act.id === 'watch' && calendar(state.idx).year >= 2 && Math.random() < 0.35) { // 오늘 본 공연은 라라의 무대!
      const t = laraShowTitle(), r = rivalOf(state);
      fx.acting = (fx.acting || 0) + 1; fx.stress = (fx.stress || 0) + 6; // 자극은 되지만 마음은 복잡
      return { scene: act.scene, lara: true, title: `라라의 〈${t}〉`, laraAsk: (state.flags.laraBond || 0) >= 1,
        line: `오늘 본 공연은 라라가 ${josa(RANKS[r.rank].name, '으로', '로')} 나오는 〈${t}〉!\n` + pick(['고음 한 방에 객석이 숨을 멈췄어요. 분하지만… 멋있다.', '라라의 2막 넘버, 나라면 저렇게 할 수 있을까?', '눈을 뗄 수가 없었어요. 나도 더 잘해야지! 힘!!!내자!']) + note,
        changes: applyFx(state, fx) };
    }
    return { scene: act.scene, title: act.name, line: pick(ACT_LINES[act.id]) + note, changes: applyFx(state, fx) };
  }

  // =========================================================
  // HUD / 상태창
  // =========================================================
  const barI = (k, val, max, color, cls) => bar(`${statIco(k)}${STAT_NAME[k]}`, val, max, color, cls);
  function bar(label, val, max, color, cls = '') {
    const pct = Math.max(0, Math.min(100, val / max * 100));
    return `<div class="stat ${cls}"><span class="sn">${label}</span><div class="bar"><i style="width:${pct}%;background:${color}"></i></div><b>${val}${cls === 'wide' ? '/' + max : ''}</b></div>`;
  }

  // 아이콘 알림 점: 할 일이 생기면 빨간 점
  const wardCount = () => Object.keys(state.wardrobe || {}).filter((id) => !(BASIC_NAME[id] && basicOpen(id))).length + Object.keys(state.costumeProps || {}).length + basicCount();
  const achSeenKey = 'bunnystar-ach-seen';
  let achNewIds = new Set(); // 업적 창을 열 때 새로 생긴 업적 (NEW 표시)
  function syncDots() {
    if (!state) return;
    const tk = state.ttokki || {};
    $('#btn-talk').classList.toggle('dot', tk.seen !== state.idx); // 반기 첫 방문 = 친밀도 +1
    $('#btn-closet').classList.toggle('dot', wardCount() > (state.shopSeen || 0));
    let seen = 0; try { seen = +localStorage.getItem(achSeenKey) || 0; } catch (e) {}
    $('#dk-ach').classList.toggle('dot', Object.keys(Ach.load().got).length > seen);
  }
  // 방 토끼의 기분 (상태를 한눈에)
  const MOODS = {
    sleepy: { anim: { frames: ['idle0', 'sleep', 'sleep', 'idle0', 'sleep'], fps: 0.9 }, z: true },
    gloomy: { anim: { frames: ['emoSad', 'emoSad', 'idle0', 'emoSad'], fps: 0.7 } },
    trophy: { anim: { frames: ['cheer', 'idle0', 'cheer', 'wave'], fps: 1.3 }, prop: 'trophy', sparkle: true },
    happy: { anim: { frames: ['idle0', 'idle1', 'idle0', 'cheer'], fps: 1.1 } },
  };
  function syncMood() {
    const s = state; if (!s) return;
    const m = s.hp < s.hpMax * 0.3 ? 'sleepy' : s.stress >= 70 ? 'gloomy' : s.flags.awardIdx === s.idx - 1 ? 'trophy' : s.hp >= s.hpMax * 0.8 && s.stress < 20 ? 'happy' : null;
    roomScene.moodName = m; roomScene.mood = m ? MOODS[m] : null;
  }
  function renderHUD() {
    renderHudGoal();
    const { year, season } = calendar(state.idx);
    $('#hud-date').innerHTML = `<b>${SEASONS[season]}</b> · ${(TOTAL_TURNS - state.idx) / 2}년 남음`;
    $('#hud-date').title = `데뷔 20주년까지 ${(TOTAL_TURNS - state.idx) / 2}년`;
    const left = TOTAL_TURNS - state.idx;
    $('#hud-money').textContent = state.money;
    $('#st-name').textContent = state.name;
    syncMood();
    $('#hud-year').innerHTML = `${year}<small>년차</small>`;
    $('#hud-fans').textContent = fmtFans(state.fans);
    $('#hud-hp').textContent = `${state.hp}/${state.hpMax}`;
    $('#hud-stress').textContent = `${state.stress}`;
    $('#hud-hp').parentNode.classList.toggle('low', state.hp < state.hpMax * 0.3);
    $('#hud-stress').parentNode.classList.toggle('low', state.stress >= 70);
    syncDots();
    $('#dk-letters').classList.remove('dot'); // 팬레터는 새 표시 없음
    $('#st-rank').textContent = RANKS[state.rank].name + ' 배우';
    $('#st-record').textContent = `무대 ${state.counts.stage}회 · 수상 ${state.counts.awards}회`;
    $('#st-fans').textContent = `${fmtFans(state.fans)}명`;
    $('#st-shows').innerHTML = state.contracts.length
      ? state.contracts.map((c) => `<span class="showchip" title="〈${esc(SHOW_BY_ID[c.id].title)}〉 ${ROLES[c.role].name} · ${c.left * 6}개월 남음"><img src="${iconURL('mask', 3)}" alt="">〈${esc(SHOW_BY_ID[c.id].title)}〉<small>${ROLES[c.role].name} · ${c.left * 6}개월</small></span>`).join('')
      : `<span class="showchip none"><img src="${iconURL('mask', 3)}" alt="">쉬는 중</span>`;
    $('#st-talent').innerHTML = STATS.map((s) => barI(s.key, state.stats[s.key], STAT_CAP, s.color)).join('');
    $('#st-career').innerHTML = CAREER_STATS.map((s) => barI(s.key, state.stats[s.key], STAT_CAP, s.color)).join('');
    $('#st-cond').innerHTML =
      barI('hp', state.hp, state.hpMax, state.hp < state.hpMax * 0.3 ? '#ff6b6b' : '#6cc04a', 'wide') +
      barI('stress', state.stress, 100, state.stress >= 70 ? '#e8435a' : '#f49ac1', 'wide');
    const warn = state.hp <= 0 ? '쓰러지기 직전! 휴식이 필요해요.' : state.stress >= 85 ? '스트레스 폭발 직전! 땡땡이칠지도…' :
      state.hp < state.hpMax * 0.3 ? '체력이 부족해요.' : state.stress >= 70 ? '스트레스가 높아 레슨 효과가 떨어져요.' :
      state.money < livingCost(state) ? `당근이 부족해요! 이번 반기 생활비 ${livingCost(state)}개가 필요해요.` : '';
    renderMission();
    $('#st-warn').textContent = warn;
    $('#st-warn').hidden = !warn;
  }

  // 말풍선
  let bubbleTimer = 0;
  function say(text, secs = 3.2) {
    const el = $('#bubble');
    el.textContent = text; el.hidden = false; bubbleTimer = secs;
  }
  function positionBubble() {
    const el = $('#bubble');
    if (el.hidden) return;
    bubbleTimer -= 1 / 60;
    if (bubbleTimer <= 0) { el.hidden = true; return; }
    const cv = roomScene.canvas, s = cv.clientWidth / cv.width;
    const b = roomScene.bunny;
    el.style.left = cv.offsetLeft + Math.max(8, Math.min(cv.clientWidth - el.offsetWidth - 8, (b.x - Math.round(roomScene.camX)) * s - el.offsetWidth / 2)) + 'px';
    el.style.top = cv.offsetTop + Math.max(4, (b.y - 44) * s - el.offsetHeight) + 'px';
  }
  function talkLine() {
    const s = state;
    if (roomScene.moodName === 'trophy') return pick(['트로피 반짝반짝! 올해도 수고했어, 나!', '수상 소감 너무 떨렸어… 그래도 아쟈아쟈!']);
    if (s.hp < s.hpMax * 0.25) return pick(['너무 피곤해… 그래도 푹 자고 나면 다시 아쟈아쟈!', '체력이 바닥… 하지만 쉬는 것도 실력이야! 힘!!!내자!']);
    if (s.stress >= 70) return pick(['머리가 지끈지끈… 여행 가서 충전하고 다시 힘!!!내자!', '조금 지쳤지만 괜찮아! 당근 하나 먹고 아쟈아쟈!']);
    if (s.money < livingCost(s)) return '당근이 바닥났어… 그래도 공연 더 잡으면 돼! 아쟈아쟈!';
    const { year } = calendar(s.idx);
    const lines = [
      '조명이 켜지는 순간이 제일 좋아.',
      '오늘은 어떤 연습을 할까?',
      '당근 케이크 먹고 싶다~',
      '아쟈아쟈! 오늘도 최고의 하루가 될 거야!',
      '힘!!!내자! 무대가 나를 기다려!',
      '실수해도 괜찮아, 다시 하면 되지! 아쟈아쟈!',
      '오늘의 나는 어제의 나보다 한 뼘 더 반짝반짝!',
      s.rank === 0 ? '언젠가 앙상블 끝자리 말고 한가운데에 설 거야!' : s.rank === 1 ? '조연도 좋지만… 주인공도 해 보고 싶어!' : s.rank === 2 ? '주인공의 무게, 매일 실감 중이야.' : '간판 스타라니, 아직도 꿈같아.',
      s.stats.fame >= 40 ? '요즘 길에서 알아보는 사람이 많아!' : '언젠가 모두가 내 이름을 알게 될 거야.',
    ];
    if (year >= 10) lines.push(`벌써 데뷔 ${year}년차라니… 시간 참 빠르다.`);
    if (year >= 14) lines.push('안경을 쓰니 대본이 잘 보여.');
    if (s.fans >= 10000) lines.push(`팬이 ${fmtFans(s.fans)}명이래! 믿기지 않아.`);
    else if (s.fans >= 1000) lines.push('퇴근길에 기다려 주는 팬들이 늘었어!');
    if (s.contracts.length >= 2) lines.push(`${s.contracts.length}작품 겹치기… 대사가 헷갈려!`);
    if (s.counts.awards) lines.push(`트로피가 ${s.counts.awards}개! 반짝반짝 닦아 줘야지.`);
    const cs = myCostume();
    { const z = roomSet(); if (z) lines.push(pick(z.lines), pick(z.lines)); } // 세트 효과 한마디 (자주 나오게 두 번)
    if (SPECIAL_LINE[cs]) lines.push(pick(SPECIAL_LINE[cs]));
    else if (cs && BASIC_NAME[cs]) lines.push(pick([`${josa(BASIC_NAME[cs], '이', '가')} 꽤 잘 어울리지?`, `오늘의 패션 포인트는 ${BASIC_NAME[cs]}!`]));
    else if (cs) lines.push(`${josa(COSTUME_NAME[cs], '을', '를')} 입으니까 그 무대가 생각나!`, propFor(cs) ? `${COSTUME_PROP[cs][1]}까지 들면 완벽하지!` : '이 의상에 어울리는 소품도 있으면 좋겠다~');
    if ((s.counts.gifts || 0) >= 10) lines.push(`팬들이 준 선물이 벌써 ${s.counts.gifts}개! 방이 선물로 가득해.`);
    if (s.flags.fanclubName) lines.push(`우리 〈${s.flags.fanclubName}〉 여러분, 늘 고마워요!`);
    if ((s.ttokki && s.ttokki.aff) >= 6) lines.push('비비한테 오늘 있었던 일 얘기해 줘야지.');
    if (s.flags.duo) lines.push('라라랑 듀오 콘서트 연습해야 해! 빼먹으면 혼나.');
    if (s.flags.troupe) lines.push('〈극단 당근노트〉 첫 공연, 무슨 작품으로 할까?');
    return pick(lines);
  }
  roomScene.onPoke = () => say(talkLine());

  // =========================================================
  // 스케줄 짜기
  // =========================================================
  let plan = [null, null, null];

  function fxLabel(a) {
    const parts = []; // [클래스, 능력치 키, 숫자]
    for (const [k, v] of Object.entries(a.fx)) {
      if (k === 'money') {
        if (v === 'pay') parts.push(['up', 'money', `+${RANKS[state.rank].pay.join('~')}`]);
        else if (v === 'busk') parts.push(['up', 'money', '+?']);
        else parts.push([v[0] < 0 ? 'cost' : 'up', 'money', v[0] < 0 ? `${v[0]}~+${v[1]}` : `+${v[0]}~${v[1]}`]);
        continue;
      }
      if (v === 'rankFame') { parts.push(['up', 'fame', `+${RANKS[state.rank].fame.join('~')}`]); continue; }
      let lo = Array.isArray(v) ? v[0] : v, hi = Array.isArray(v) ? v[1] : v;
      if (k === 'hp') { lo = hpLoss(state, lo); hi = hpLoss(state, hi); } // 나이에 따라 체력 소모가 달라짐
      const good = k === 'stress' ? hi < 0 : hi > 0;
      const num = hi > 0 ? `+${lo === hi ? hi : lo + '~' + hi}` : (lo === hi ? `${hi}` : `-${-hi}~${-lo}`);
      parts.push([good ? 'up' : 'down', k, num]);
    }
    if (a.cost) parts.push(['cost', 'money', `-${actCost(state, a)}`]);
    return parts.map(([c, k, t]) => `<span class="fx ${c}">${statIco(k)}${esc(t)}</span>`).join('');
  }

  const isShow = (id) => id && id.startsWith('show:');
  let recPlan = null, recWhy = []; // 비비 추천 미리보기
  // ---------- 스케줄 예상: 반기가 끝나면 체력·스트레스·당근이 어떻게 될지 (가운데값으로 어림) ----------
  function planForecast() {
    const mid = (v) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : v);
    const n = state.contracts.length, cl = (v, a, b) => Math.max(a, Math.min(b, v));
    let hp = state.hp, st = state.stress, mo = state.money; const gain = {};
    for (const id of plan) {
      if (!id) continue;
      if (isShow(id)) {
        const c = state.contracts.find((x) => 'show:' + x.id === id), x = SHOW_BY_ID[c.id];
        hp = cl(hp - showHpCost(state, x, n), 0, state.hpMax);
        st = cl(st + Math.round(9.5 * (1 + 0.3 * (n - 1))), 0, 100);
        mo += Math.round(ROLES[c.role].pay * SIZES[x.size].pay * TURN_K);
        for (const [k, w] of Object.entries(x.w)) gain[k] = (gain[k] || 0) + w * 2 * TURN_K;
        continue;
      }
      const a = ACT_BY_ID[id];
      for (const [k, v] of Object.entries(a.fx)) {
        const val = v === 'pay' ? mid(RANKS[state.rank].pay) : v === 'rankFame' ? mid(RANKS[state.rank].fame) : v === 'busk' ? (15 + state.stats.vocal * 0.5 + state.stats.charm * 0.3 + state.stats.fame * 0.3) * TURN_K : mid(v);
        if (k === 'hp') hp = cl(hp + (val < 0 ? val * ageHpK(state) : val), 0, state.hpMax); else if (k === 'stress') st = cl(st + val, 0, 100); else if (k === 'money') mo += val; else if (k in state.stats) gain[k] = (gain[k] || 0) + val;
      }
      mo -= actCost(state, a);
    }
    mo -= livingCost(state);
    return { hp: Math.round(hp), st: Math.round(st), mo: Math.round(mo), gain, full: plan.every(Boolean) };
  }
  // 위험: 체력이 바닥나거나 스트레스가 너무 높으면 시작 전에 한 번 더 묻는다
  const forecastRisk = (f) => (f.hp <= 12 ? '체력이 바닥나 쓰러질 수 있어요' : f.st >= 80 ? '스트레스가 너무 높아 땡땡이칠 수 있어요' : f.mo < 0 ? '당근이 모자라 생활비를 못 낼 수 있어요' : '');
  function wxNote() { const w = roomWeather(); return w === 'rain' ? '<span class="fwx rain">☔ 비 오는 반기 · 거리 공연 효과 ↓ · 레슨 효과 ↑</span>' : w === 'rainbow' ? '<span class="fwx rainbow">🌈 무지개 뜬 반기 · 거리 공연 효과 ↑</span>' : ''; }
  function renderForecast() {
    const el = $('#sch-forecast'); if (!el) return;
    const f = planForecast(), risk = forecastRisk(f), m = ensureMission();
    const cls = (v, bad, warn) => (bad ? 'bad' : warn ? 'warn' : '');
    const big = (v) => (Math.abs(v) >= 100000 ? fmtFans(v) : v); // 아주 큰 당근은 만 단위로 줄여 칸을 지킨다
    const chip = (ico, a, b, c) => `<span class="fc ${c}"><img src="${iconURL(ico, 3)}" alt=""><span class="fa">${big(a)}</span><i>→</i><b>${big(b)}</b></span>`;
    let goal = '';
    if (m) {
      const ok = m.type === 'stat' ? (f.gain[m.key] || 0) >= m.target : m.type === 'hp' ? f.hp >= m.target : m.type === 'stress' ? f.st <= m.target : m.type === 'money' ? f.mo - state.money >= m.target : null;
      goal = `<span class="fgoal ${ok === true ? 'ok' : ok === false ? 'no' : ''}"><img src="${iconURL('board', 3)}" alt="">목표 ${esc(missionShort(m))}${ok === true ? ' · 달성 예상 ✓' : ok === false ? ' · 아직 부족해요' : ''}</span>`;
    }
    el.innerHTML = `<span class="frow"><span class="ftitle" title="생활비까지 낸 뒤, 반기 끝 예상">예상</span>${chip('bolt', state.hp, f.hp, cls(0, f.hp <= 12, f.hp <= 25))}${chip('moon', state.stress, f.st, cls(0, f.st >= 80, f.st >= 65))}${chip('carrot', state.money, f.mo, cls(0, f.mo < 0, f.mo < livingCost(state)))}</span>
      ${risk ? `<span class="frisk">⚠ ${risk}</span>` : goal}${wxNote()}`;
    el.classList.toggle('risky', !!risk);
  }
  function planCost() { return plan.reduce((n, id) => n + (id && !isShow(id) ? actCost(state, ACT_BY_ID[id]) : 0), 0); }

  // 스케줄 카드 순서: 체력을 많이 쓰는 것 → 적게 쓰는 것 → 체력을 얻는 것 (얻는 양이 많을수록 뒤)
  // 단, 팬 활동은 작은 것부터: 퇴근길 → 팬미팅 → 단독 콘서트
  const actLocked = (a) => (a.need && !a.need(state) ? 1 : 0); // 아직 잠긴 카드는 맨 뒤로
  const actHp = (a) => { const v = a.fx && a.fx.hp; return v == null ? 0 : Array.isArray(v) ? (v[0] + v[1]) / 2 : v; };
  function renderSchedule() {
    if (recPlan) { recPlan = null; $('#rec-box').hidden = true; } // 칸이 바뀌면 비비 추천 미리보기는 닫는다
    const { year, season } = calendar(state.idx);
    $('#sch-title').textContent = `데뷔 ${year}년차 ${SEASONS[season]} 스케줄`;
    $('#sch-slots').innerHTML = plan.map((id, i) => {
      if (isShow(id)) {
        const c = state.contracts.find((x) => 'show:' + x.id === id), x = SHOW_BY_ID[c.id];
        const q = quitShowFx(state, c), armed = quitArm === c.id;
        return `<div class="slot full show ${armed ? 'quitting' : ''}"><span class="slot-name">${SLOT_NAMES[i]}<span class="sn-kind"> · 공연</span></span><img src="${iconURL('star')}" alt=""><span class="slot-act">〈${esc(x.title)}〉</span><span class="x">${ROLES[c.role].name}</span>
          <button type="button" class="slot-quit" title="${state.money < q.fee ? `위약금 당근 ${q.fee}개가 모자라요` : `중도 하차 · 위약금 당근 ${q.fee}`}" data-quit="${c.id}" ${state.money < q.fee ? 'disabled' : ''}>${armed ? '정말 그만둘까요?' : state.money < q.fee ? '그만둘 수 없어요' : '그만두기'}</button>
          ${armed ? `<span class="quit-cost" title="위약금 · 인기 · 팬 · 매력 감소, 다음 반기 제안 -1"><i>${statIco('money')}-${q.fee}</i><i>${statIco('fame')}-${q.fame}</i><i>${statIco('fans')}-${fmtFans(q.fans)}</i><i>${statIco('charm')}-1</i><i>다음 제안 -1</i></span>` : ''}</div>`;
      }
      const a = id && ACT_BY_ID[id];
      return `<button class="slot ${a ? 'full' : ''} ${selSlot === i ? 'sel' : ''}" data-slot="${i}">
        <span class="slot-name">${SLOT_NAMES[i]}</span>
        ${a ? `<img src="${iconURL(a.icon)}" alt=""><span class="slot-act">${esc(a.name)}</span><span class="x">바꾸기</span>` : `<span class="slot-empty">${selSlot === i ? '활동을 골라요 ▶' : '비어 있음'}</span>`}
      </button>`;
    }).join('');
    const left = state.money - planCost();
    $('#sch-budget').innerHTML = `<img src="${iconURL('carrot', 3)}" alt="남는 당근" title="남는 당근"><b>${left}</b><span class="living" title="반기가 끝나면 내는 생활비">생활비 <img src="${iconURL('carrot', 3)}" alt="">-${livingCost(state)}</span>`;
    const cats = ['lesson', 'work', 'fan', 'rest'];
    if (selSlot === null || isShow(plan[selSlot])) selSlot = nextSlot();
    const cur = selSlot !== null && plan[selSlot] ? ACT_BY_ID[plan[selSlot]] : null;
    if (!schCat) schCat = cur ? cur.cat : 'lesson';
    $('#sch-acts').innerHTML = `<div class="sch-head">${selSlot !== null ? `<b>${SLOT_NAMES[selSlot]}</b>에 할 활동` : '모든 칸이 찼어요 · 칸을 누르면 바꿀 수 있어요'}</div>
      <div class="sch-tabs" role="tablist">${cats.map((c) => `<button type="button" role="tab" class="sch-tab ${c === schCat ? 'on' : ''}" data-cat="${c}">${CAT_NAMES[c]}</button>`).join('')}</div>` + cats.map((cat) => `
      <div class="cards sch-pane" data-pane="${cat}" ${cat === schCat ? '' : 'hidden'}>${ACTIVITIES.filter((a) => a.cat === cat).sort((x, y) => actLocked(x) - actLocked(y) || (cat === 'fan' ? actHp(y) - actHp(x) : actHp(x) - actHp(y))).map((a) => {
        const poor = actCost(state, a) > left, locked = a.need && !a.need(state);
        const heat = a.cat === 'fan' ? heatMult(state, a.id) : 1;
        const desc = locked ? a.needText : poor ? '당근이 부족해요' : heat < 0.95 ? `최근 자주 해서 효과 ×${heat.toFixed(2)}` : a.desc;
        return `<button class="card ${a.cat === 'fan' ? 'fan' : ''}" data-act="${a.id}" ${poor || locked ? 'disabled' : ''}>
          <img src="${iconURL(a.icon)}" alt="">
          <span class="cn">${esc(a.name)}${a.fan ? ' <small>팬 ↑</small>' : ''}</span>
          <span class="cd ${heat < 0.95 ? 'warm' : ''}">${esc(desc)}</span>
          <span class="fxs">${fxLabel(a)}</span>
        </button>`;
      }).join('')}</div>`).join('');
    $('#sch-acts').scrollTop = 0;
    document.querySelectorAll('#sch-acts .card').forEach((c) => c.classList.toggle('picked', selSlot !== null && plan[selSlot] === c.dataset.act));
    $('#sch-go').disabled = plan.some((p) => !p);
    if (goArm !== plan.join('|')) { goArm = ''; $('#sch-go').textContent = '시작!'; $('#sch-go').classList.remove('armed'); }
    renderForecast();
  }

  let selSlot = null, schCat = null; // 지금 고르는 칸 · 보고 있는 활동 분류
  let quitArm = null;
  $('#sch-slots').addEventListener('click', (e) => {
    const qb = e.target.closest('[data-quit]');
    if (qb) {
      if (qb.disabled) return;
      const id = qb.dataset.quit;
      if (quitArm !== id) { quitArm = id; renderSchedule(); return; }
      quitArm = null; quitShow(id); return;
    }
    const b = e.target.closest('.slot'); if (!b) return;
    if (b.classList.contains('show')) return;
    selSlot = +b.dataset.slot; schCat = plan[selSlot] ? ACT_BY_ID[plan[selSlot]].cat : schCat; renderSchedule(); // 칸을 누르면 그 칸의 활동을 고르거나 바꾼다
  });
  $('#sch-acts').addEventListener('click', (e) => {
    const t = e.target.closest('.sch-tab'); if (t) { schCat = t.dataset.cat; renderSchedule(); return; }
    const b = e.target.closest('.card'); if (!b || b.disabled) return;
    let i = selSlot;
    if (i === null) { i = plan.indexOf(null); if (i < 0) i = plan.map((p, k) => (isShow(p) ? -1 : k)).filter((k) => k >= 0).pop(); }
    if (i === undefined || i < 0) return;
    plan[i] = b.dataset.act;
    selSlot = nextSlot(i); // 다음 빈 칸으로 (없으면 선택 해제)
    renderSchedule();
  });
  // 빈 칸 찾기: from 다음부터, 없으면 처음부터
  function nextSlot(from = -1) {
    for (let k = 1; k <= plan.length; k++) { const j = (from + k + plan.length) % plan.length; if (!plan[j]) return j; }
    return null;
  }
  $('#sch-auto').addEventListener('click', () => { // 같은 활동으로 채우기 / 이전 계획
    const free = (state.lastPlan || []).filter((id) => !isShow(id));
    let k = 0;
    plan = plan.map((p) => (p ? p : free[k++] || null)).map((id) => {
      if (!id || isShow(id)) return id;
      const a = ACT_BY_ID[id]; return a.need && !a.need(state) ? null : id;
    });
    if (planCost() > state.money) plan = plan.map((id) => (isShow(id) ? id : null));
    renderSchedule();
  });
  try { localStorage.removeItem('bunnystar-presets'); } catch (e) {} // 없앤 '내 조합' 기능이 남긴 저장값 정리
  // 비비 추천 스케줄: 하고 있는 공연만 남기고 나머지 칸을 지금 상태에 맞게 다시 짠다 (미리 보고 적용)
  function makeRec() {
    const keep = plan; plan = plan.map((id) => (id && isShow(id) ? id : null)); // can()·planCost()가 공연만 남은 칸으로 계산하게
    const why = [], st = state.stats;
    let hp = state.hp, stress = state.stress, restHp = 0, restSt = 0;
    const left = () => state.money - planCost() - livingCost(state);
    const REPEAT = ['rest', 'busk', 'screen', 'teach']; // 공짜·돈 버는 활동은 두 칸 넣어도 된다
    const can = (id) => { const a = ACT_BY_ID[id]; if (!a || (a.need && !a.need(state))) return false; const c = actCost(state, a); return (c === 0 || c <= left()) && (REPEAT.includes(id) || !plan.includes(id)); };
    const req = RANK_REQ[state.rank + 1];
    const pickOne = () => {
      if (hp < state.hpMax * 0.35 && restHp < 2 && can('rest')) { restHp++; why.push(`체력이 낮아서(${Math.max(0, Math.round(hp / state.hpMax * 100))}%) 푹 쉬기`); hp += 30; stress -= 15; return 'rest'; }
      if (stress >= 65 && restSt < 2) {
        if (can('trip') && !plan.includes('trip')) { restSt++; why.push(`스트레스가 높아서(${stress}) 당근밭 여행`); stress -= 30; return 'trip'; }
        if (can('rest')) { restSt++; why.push(`스트레스가 높아서(${stress}) 푹 쉬기`); stress -= 15; hp += 30; return 'rest'; }
      }
      if (state.money - planCost() < livingCost(state) * 1.3) {
        const earn = ['screen', 'teach', 'busk'].find((id) => can(id) && plan.filter((x) => x === id).length < 1) || ['screen', 'busk'].find(can);
        if (earn) { why.push(`생활비가 빠듯해서 ${josa(ACT_BY_ID[earn].name, '으로', '로')} 당근 벌기`); return earn; }
      }
      if (req && state.fans < req.fans) {
        const fan = ['concert', 'fanmeet', 'stageDoor'].filter(can).sort((a, b) => ACT_BY_ID[b].fan * heatMult(state, b) - ACT_BY_ID[a].fan * heatMult(state, a))[0];
        if (fan && heatMult(state, fan) > 0.6) { why.push(`승급하려면 팬이 ${fmtFans(req.fans - state.fans)}명 더 필요해서 ${ACT_BY_ID[fan].name}`); return fan; }
      }
      const low = ['vocal', 'dance', 'acting'].filter(can).sort((a, b) => st[a] - st[b])[0];
      if (low) { why.push(`${josa(STAT_NAME[low], '이', '가')} 제일 낮아서 ${ACT_BY_ID[low].name}`); return low; }
      if (req && st.fame < req.fame && can('busk')) { why.push('홍보를 위한 거리 공연'); return 'busk'; }
      return ['busk', 'teach', 'rest'].find(can) || null;
    };
    for (let k = 0; k < plan.length; k++) if (!plan[k]) { plan[k] = pickOne(); hp -= 10; stress += 7; }
    const out = plan; plan = keep;
    return { out, why };
  }
  function renderRec() {
    const box = $('#rec-box'), shows = plan.filter((id) => id && isShow(id)).length, PART = ['초반', '중반', '후반', '막바지'];
    const rows = recPlan.map((id, i) => {
      const a = id && !isShow(id) ? ACT_BY_ID[id] : null;
      const name = !id ? '비어 있음' : isShow(id) ? `공연 〈${SHOW_BY_ID[id.slice(5)].title}〉 (그대로)` : a.name;
      return `<li class="${id && isShow(id) ? 'keep' : ''}"><b>${PART[i] || i + 1 + '번째'}</b>${a ? `<img src="${iconURL(a.icon)}" alt="">` : ''}<span>${esc(name)}</span></li>`;
    }).join('');
    box.innerHTML = `<p class="rec-say">비비: "${shows ? '하고 있는 공연 말고는 칸을 다 비우고' : '칸을 다 비우고'} 이렇게 다시 짜 볼게."</p>
      <ol class="rec-list">${rows}</ol>
      ${recWhy.length ? `<p class="card-help">${esc(recWhy.join(' · '))}</p>` : ''}
      <div class="rec-btns"><button class="btn" data-rec="no">그만</button><button class="btn primary" data-rec="ok">이대로 적용</button></div>`;
  }
  $('#sch-rec').addEventListener('click', () => {
    const box = $('#rec-box');
    if (!box.hidden) { box.hidden = true; return; }
    if (plan.every((id) => id && isShow(id))) { toast('비비: 공연으로 칸이 다 찼어. 이번 반기는 무대에 집중하자.', 3200); return; }
    ({ out: recPlan, why: recWhy } = makeRec());
    renderRec(); box.hidden = false;
  });
  $('#rec-box').addEventListener('click', (e) => {
    const b = e.target.closest('[data-rec]'); if (!b) return;
    if (b.dataset.rec === 'ok' && recPlan) { plan = recPlan.slice(); selSlot = null; renderSchedule(); toast('비비: 추천대로 짰어. 마음에 안 드는 칸은 바꿔도 돼.', 2600); }
    $('#rec-box').hidden = true; recPlan = null;
  });
  function quitShow(id) {
    const c = state.contracts.find((k) => k.id === id); if (!c) return;
    const x = SHOW_BY_ID[id], q = quitShowFx(state, c);
    applyFx(state, q.fx);
    state.contracts = state.contracts.filter((k) => k.id !== id);
    state.flags.quitIdx = state.idx; state.flags.quits = (state.flags.quits || 0) + 1;
    plan = plan.map((p) => (p === 'show:' + id ? null : p));
    logEv('show', `〈${x.title}〉 ${ROLES[c.role].name} 중도 하차`);
    save(); renderHUD(); renderSchedule();
    toast(`〈${x.title}〉에서 하차했어요. 위약금 당근 ${q.fee}개… 비비: "결정했으면 뒤돌아보지 마. 다음 계산은 내가 할게."`, 4200);
  }
  // 반기 시작 작품 제안: 직전 반기에 하차했다면 업계 평판 때문에 제안이 하나 줄어든다
  function makeOffers() {
    let o = genOffers(state);
    if (state.flags.quitIdx === state.idx - 1 && o.length > 1) o = o.slice(0, o.length - 1);
    return o;
  }
  function openSchedule() {
    quitArm = null;
    plan = state.contracts.map((c) => 'show:' + c.id);
    while (plan.length < 3) plan.push(null);
    $('#sch-auto').hidden = !state.lastPlan;
    selSlot = null; schCat = null; renderSchedule(); $('#rec-box').hidden = true; openModal('#mdl-sched');
  }
  $('#btn-schedule').addEventListener('click', () => {
    if (state.offerIdx !== state.idx) { state.offers = makeOffers(); state.offerIdx = state.idx; state.offerDone = -1; save(); }
    if (state.offerDone !== state.idx) openOffers(); else openSchedule();
  });

  // ---------- 작품 제안 ----------
  let picked = new Set();
  function renderOffers() {
    const { year, season } = calendar(state.idx);
    $('#off-title').textContent = `데뷔 ${year}년차 ${SEASONS[season]} · 작품 제안`;
    $('#off-running').innerHTML = state.contracts.length
      ? state.contracts.map((c) => `<span class="showchip">〈${esc(SHOW_BY_ID[c.id].title)}〉 ${ROLES[c.role].name} · ${c.left * 6}개월 남음</span>`).join('')
      : '<span class="showchip none">지금 출연 중인 작품이 없어요</span>';
    const total = state.contracts.length + picked.size;
    $('#off-list').innerHTML = state.offers.map((o) => {
      const x = SHOW_BY_ID[o.id], on = picked.has(o.id);
      const full = !on && total >= MAX_SHOWS;
      return `<button class="offer ${on ? 'on' : ''}" data-off="${o.id}" ${full ? 'disabled' : ''}>
        <span class="otop"><b>〈${esc(x.title)}〉</b>${state.played && state.played[o.id] ? `<span class="orep">${state.played[o.id].n + 1}번째</span>` : ShowDex.load()[o.id] ? '' : '<span class="onew">첫 출연</span>'}<span class="orole">${ROLES[o.role].name}</span></span>
        <span class="ometa">${esc(x.genre)} · ${SIZES[x.size].name}</span>
        <span class="osyn" title="눌러서 줄거리 전체 보기">${esc(x.synopsis)}</span>
        ${offerInfo(x, o)}
      </button>`;
    }).join('');
    const warn = total >= 2
      ? `${total}작품 겹치기! 스케줄 ${total}칸이 공연으로 채워지고, 공연마다 체력 소모 ×${(1 + 0.35 * (total - 1)).toFixed(2)}, 스트레스 ×${(1 + 0.3 * (total - 1)).toFixed(1)}, 실수 확률이 약 ${Math.round((0.04 + 0.13 * (total - 1)) * 100)}%로 올라가요.`
      : total === 1 ? '이번 반기엔 스케줄 1칸이 공연이에요.' : '작품 없이 레슨과 활동에만 집중할 수도 있어요.';
    $('#off-warn').textContent = warn;
    $('#off-warn').classList.toggle('hot', total >= 2);
  }
  { const r = $('#mdl-offer .row'); if (r) r.prepend($('#off-warn')); } // 안내 문구는 버튼 줄 왼쪽에
  // 작품 정보 줄: 글자 대신 아이콘 (출연료 · 기간 · 체력)
  function offerInfo(x, o) {
    return `<span class="oinfo"><span class="oi" title="반기당 출연료"><img src="${iconURL('carrot', 3)}" alt="출연료">${showPay(o)}<small>/반기</small></span>`
      + `<span class="oi" title="공연 기간"><img src="${iconURL('calendar', 3)}" alt="기간">${x.seasons * 6}<small>개월</small></span>`
      + `<span class="oi" title="공연 1회 체력 소모"><img src="${iconURL('bolt', 3)}" alt="체력">-${showHpCost(state, x, 1)}</span>` + offerFit(x, o) + '</span>'; // 평가도 같은 줄에 붙여 좁은 카드에서 한 줄 아끼기
  }
  // 작품 비교 도우미: 지금 재능으로 호평이 날지 + 겹치기 체력 부담
  function offerFit(x, o) {
    const q = showSkill(state, x), need = showNeed(state, ROLES[o.role], SIZES[x.size]);
    const fit = q >= need + 12 ? 3 : q >= need ? 2 : 1;
    const fitTxt = ['', '실력이 아직 부족해요 · 혹평 위험', '실력이 무난해요', '실력에 잘 맞아요 · 호평 예상'][fit];
    const n = state.contracts.length + 1, hp = showHpCost(state, x, n);
    const heavy = hp >= 18 || n >= 2;
    return `<span class="ofit"><span class="ofs f${fit}" title="${fitTxt}">${'★'.repeat(fit)}${'☆'.repeat(3 - fit)} ${['', '부족', '무난', '잘 맞음'][fit]}</span>`
      + (heavy ? `<span class="ofb" title="이 작품을 더하면 공연 1회 체력 -${hp}">${n >= 2 ? `겹치기 · 체력 -${hp}` : `체력 부담 큼 · -${hp}`}</span>` : '') + '</span>';
  }
  // 줄거리 전체 보기 (플로팅 카드)
  function openOfferDetail(id) {
    const o = state.offers.find((v) => v.id === id), x = SHOW_BY_ID[id], on = picked.has(id);
    const full = !on && state.contracts.length + picked.size >= MAX_SHOWS;
    const d = $('#off-detail');
    d.innerHTML = `<div class="od-card"><div class="od-head"><b>〈${esc(x.title)}〉</b><span class="orole">${ROLES[o.role].name}</span><button type="button" class="od-x" aria-label="닫기">×</button></div>
      <span class="ometa">${esc(x.genre)} · ${SIZES[x.size].name}</span>
      <p class="od-syn">${esc(x.synopsis)}</p>${offerInfo(x, o)}
      <button type="button" class="btn ${on ? '' : 'primary'} od-pick" ${full ? 'disabled' : ''}>${on ? '출연 취소' : full ? '더 겹칠 수 없어요' : '이 작품에 출연하기'}</button></div>`;
    d.hidden = false;
    d.onclick = (e) => {
      if (e.target === d || e.target.closest('.od-x')) { d.hidden = true; return; }
      if (e.target.closest('.od-pick') && !e.target.closest('.od-pick').disabled) { if (picked.has(id)) picked.delete(id); else picked.add(id); d.hidden = true; renderOffers(); }
    };
  }
  function openOffers() { picked = new Set(); $('#off-detail').hidden = true; renderOffers(); openModal('#mdl-offer'); }
  $('#off-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-off]'); if (!b) return;
    const id = b.dataset.off;
    if (e.target.closest('.otop b, .osyn, .ometa')) { openOfferDetail(id); return; } // 작품 부분을 누르면 줄거리 전체
    if (b.disabled) return;
    if (picked.has(id)) picked.delete(id); else picked.add(id);
    renderOffers();
  });
  $('#off-go').addEventListener('click', () => {
    for (const o of state.offers) if (picked.has(o.id)) { acceptOffer(state, o); ShowDex.add(o.id, o.role, calendar(state.idx).year, dexRun(o.role)); logEv('show', `〈${SHOW_BY_ID[o.id].title}〉 ${ROLES[o.role].name} 캐스팅 · ${SIZES[SHOW_BY_ID[o.id].size].name}`);  const pn = state.played[o.id].n; if (pn === 2) logEv('show', `〈${SHOW_BY_ID[o.id].title}〉 재연 무대에 다시 섬`); if (pn === 3) { logEv('show', `〈${SHOW_BY_ID[o.id].title}〉 대표작 등극! (3번째 출연)`); toast(`대표작이 됐어요: 〈${SHOW_BY_ID[o.id].title}〉!`, 2600); } }
    state.offerDone = state.idx; save(); achCheck(); refreshRoom(); // 코르크판 포스터 갱신
    closeModal('#mdl-offer'); renderHUD(); openSchedule();
  });
  $('#off-close').addEventListener('click', () => closeModal('#mdl-offer'));
  $('#sch-close').addEventListener('click', () => closeModal('#mdl-sched'));
  let goArm = '';
  $('#sch-go').addEventListener('click', () => {
    if (plan.some((p) => !p)) return;
    const risk = forecastRisk(planForecast()), key = plan.join('|');
    if (risk && goArm !== key) { goArm = key; $('#sch-go').textContent = '그래도 시작!'; $('#sch-go').classList.add('armed'); return; } // 경고는 예상 칸에 빨갛게 이미 보인다
    goArm = ''; $('#sch-go').textContent = '시작!'; $('#sch-go').classList.remove('armed');
    state.lastPlan = plan.slice();
    closeModal('#mdl-sched');
    runTurn(plan.slice());
  });

  // =========================================================
  // 진행 (활동 3회 → 이벤트 → 다음 달)
  // =========================================================
  // ---------- 결과 팝업의 글: '비비: "…"' 같은 대사는 얼굴+이름+말풍선으로 ----------
  const _faces = {};
  function faceURL(who) {
    if (_faces[who]) return _faces[who];
    const src = who === '비비' ? getFriendFrame('idle0') : who === '라라' ? getRecolorFrame('idle0', RIVAL_PAL, 'rival') : who === '포포' ? getRecolorFrame('idle0', POPO_PAL, 'popo') : who === '모카' ? getRecolorFrame('idle0', FAN_PAL, 'fan') : getRecolorFrame('idle0', SHASHA_PAL, 'shasha');
    const c = document.createElement('canvas'); c.width = 12; c.height = 14;
    c.getContext('2d').drawImage(src, 3, 2, 12, 14, 0, 0, 12, 14);
    return (_faces[who] = c.toDataURL());
  }
  const SPEAKER_CLS = { 비비: 'bibi', 라라: 'lara', 포포: 'popo', 샤샤: 'shasha' };
  // ---------- 결과 글 시안성: 줄마다 종류 아이콘 · 색, 핵심 한 줄은 크게, 대사는 말풍선, 차례로 등장 ----------
  const LINE_KIND = [
    ['mistake', /^실수!|삑사리|놓쳤어요|부딪혔어요|떨어뜨렸어요/, 'bolt'],
    ['bad', /혹평|미지근|아쉬운 공연|탈락|불합격|실패|쓰러|땡땡이|몸살|도망/, 'moon'],
    ['good', /호평|기립|브라보|합격|수상|올해의 발견|대표작|성공|완벽|인생 연기/, 'star'],
    ['costume', /새 의상|소품을 받았|의상 획득/, 'mask'],
    ['mini', /미니게임 .등급/, 'trophy'],
    ['cond', /^\(|컨디션|집중이 잘|최근 자주|겹치기|몸이 조금씩|생활비/, 'heart'],
    ['money', /당근(?:을|이|) ?(?:받|벌|모)/, 'carrot'],
  ];
  const SPEAKERS = ['비비', '라라', '포포', '샤샤'];
  const sayHTML = (who, said, note) => `<span class="say ${SPEAKER_CLS[who]}"><span class="face"><img src="${faceURL(who)}" alt=""><b>${who}</b></span><span class="sb">${note ? `<small class="say-note">${note}</small>` : ''}${said}</span></span>`;
  function fmtOne(line) {
    const e = esc(line);
    // 1) '비비: "…"' 형식
    let m = /^(비비|라라|포포|샤샤): (?:&quot;|")(.+?)(?:&quot;|")\s*$/.exec(e);
    if (m) return { kind: 'say', html: sayHTML(m[1], m[2]) };
    // 2) 지문 속 대사: '라라가 … "오늘은… 인정."' → 얼굴 말풍선 + 작은 지문
    const who = SPEAKERS.find((n) => line.includes(n));
    m = /^(.*?)(?:&quot;|“)(.+?)(?:&quot;|”)(.*)$/.exec(e);
    if (who && m && m[2].length >= 4) return { kind: 'say', html: sayHTML(who, m[2], (m[1] + m[3]).replace(/[\s:—-]+$/, '').trim()) };
    const k = LINE_KIND.find(([, re]) => re.test(line));
    const kind = k ? k[0] : 'info', ico = k ? k[2] : 'book';
    return { kind, html: `<img class="ln-ico" src="${iconURL(ico, 3)}" alt="">${e}` };
  }
  function fmtLine(t) {
    const lines = String(t).split('\n').map((x) => x.trim()).filter(Boolean);
    if (!lines.length) return '';
    const items = lines.map((l) => Object.assign({ raw: l }, fmtOne(l)));
    // 핵심 한 줄: 좋은/나쁜 결과 줄을 맨 위로, 없으면 첫 줄
    let lead = items.findIndex((x) => x.kind === 'good' || x.kind === 'bad');
    if (lead < 0) lead = items.findIndex((x) => x.kind !== 'say' && x.kind !== 'cond');
    if (lead > 0) items.unshift(items.splice(lead, 1)[0]);
    const quick = state && (state.flags.auto || speedIdx === 2);
    return items.map((x, i) => `<div class="ln k-${x.kind} ${i === 0 && x.kind !== 'say' && items.length > 1 ? 'lead' : ''} ${quick ? '' : 'pop'}" style="animation-delay:${(i * 0.15).toFixed(2)}s">${x.html}</div>`).join('');
  }
  // 칩으로 보여 주는 숫자는 글에서 뺀다: "(인기 +3)", "당근 +120" 같은 꼬리
  const STAT_WORDS = '노래|춤|연기|매력|인기|교양|연출|사업|체력|최대 체력|스트레스|당근|팬';
  const dedupe = (t) => String(t).replace(new RegExp(`[ \\t]*\\((?:(?:${STAT_WORDS}) ?[+-]?[0-9,~]+(?:명|개)?(?:, |·| )?)+\\)`, 'g'), '').replace(new RegExp(`[ \\t]*(?:${STAT_WORDS}) [+-][0-9,]+(?:명|개)?(?=[.!]?$)`, 'g'), '');
  function setLine(t) { const el = $('#run-line'); t = dedupe(t).replace(/\n{2,}/g, '\n').trim(); el.dataset.raw = t; el.innerHTML = fmtLine(t); $('#run-pop').classList.toggle('wait', t === '…'); $('#run-banner').hidden = true; }
  const getLine = () => $('#run-line').dataset.raw || $('#run-line').textContent;

  function changesHTML(changes) {
    const ORDER = ['rank', 'vocal', 'dance', 'acting', 'charm', 'fame', 'intellect', 'direct', 'biz', 'fans', 'money', 'hpMax', 'hp', 'stress'];
    const goodOf = ([k, d]) => (k === 'stress' ? d < 0 : d > 0);
    { const m = new Map(); for (const [k, d] of changes) { if (k === 'rank') { m.set(k, d); continue; } m.set(k, (m.get(k) || 0) + d); } changes = [...m].filter(([k, d]) => k === 'rank' || d); } // 같은 능력치는 하나로
    changes = changes.slice().sort((a, b) => (goodOf(b) - goodOf(a)) || (ORDER.indexOf(a[0]) - ORDER.indexOf(b[0])));
    return changes.map(([k, d]) => {
      if (k === 'fans') return `<span class="chg ${d > 0 ? 'good' : 'bad'}" style="--c:#ffc8dd">${statIco('fans')}<span class="ar">${d > 0 ? '▲' : '▼'}</span>${d > 0 ? '+' : ''}${fmtFans(d)}</span>`;
      if (k === 'rank') return `<span class="chg good" style="--c:#ffd166">배역 등급 ▲ ${RANKS[d].name}</span>`;
      const good = k === 'stress' ? d < 0 : d > 0;
      const st = STATS.find((s) => s.key === k);
      const style = st && d > 0 ? ` style="--c:${st.color}"` : '';
      return `<span class="chg ${good ? 'good' : 'bad'}"${style}>${statIco(k)}<span class="ar">${good ? '▲' : '▼'}</span>${d > 0 ? '+' : ''}${d}</span>`;
    }).join('') || '<span class="chg">변화 없음</span>';
  }

  // 알려 주는 내용은 탭이 달린 결과 창 하나로: [목표] [결과/비비] [변화] — 필요한 탭만
  function buildFloats() {
    const fl = $('#run-floats'); fl.innerHTML = '';
    const tabs = [];
    const ban = $('#run-banner'); if (!ban.hidden && ban.innerHTML.trim()) tabs.push(['ban', '목표', 'trophy', ban.innerHTML]);
    const line = $('#run-line'), raw = line.dataset.raw || '';
    if (line.innerHTML.trim() && raw !== '…') { const say = line.querySelector('.say'); const only = say && !line.textContent.replace(say.textContent, '').trim();
      tabs.push(['line', only ? say.querySelector('b').textContent : '결과', only ? 'cup' : 'book', line.innerHTML]); }
    const res = $('#run-result'); if (res.innerHTML.trim() && !/변화 없음/.test(res.textContent)) tabs.push(['chg', '변화', 'bolt', res.innerHTML]);
    if (!tabs.length) return 0;
    fl.innerHTML = `<div class="rt-tabs" role="tablist">${tabs.map(([k, name, ico], i) => `<button type="button" role="tab" class="rt-tab ${i ? '' : 'on'}" data-tab="${k}"><img src="${iconURL(ico, 3)}" alt="">${esc(name)}</button>`).join('')}</div>
      <div class="rt-body">${tabs.map(([k, , , html], i) => `<div class="rt-pane p-${k}" data-pane="${k}" ${i ? 'hidden' : ''}>${html}</div>`).join('')}</div>`;
    fl.onclick = (e) => { const t = e.target.closest('.rt-tab'); if (!t) return;
      fl.querySelectorAll('.rt-tab').forEach((b) => b.classList.toggle('on', b === t));
      fl.querySelectorAll('.rt-pane').forEach((p) => { p.hidden = p.dataset.pane !== t.dataset.tab; }); };
    return tabs.length;
  }
  function waitNext(label = '다음 ▶', autoMs = 1500) {
    return new Promise((res) => {
      const btn = $('#run-next'), frame = $('#ovl-run .run-frame'), fl = $('#run-floats');
      buildFloats(); frame.classList.add('floating');
      { const body = fl.querySelector('.rt-body'); if (body) { const row = document.createElement('div'); row.className = 'rt-next-row'; row.append(btn); body.append(row); } } // 다음 버튼은 결과 창 안 오른쪽 아래
      btn.textContent = label; btn.disabled = false; btn.focus({ preventScroll: true });
      let timer = 0;
      const done = () => { clearTimeout(timer); btn.onclick = null; fl.onclick = null; keyHandler = null; btn.disabled = true; waitNext.cur = null; frame.classList.remove('floating'); frame.append(btn); fl.innerHTML = ''; res(); };

      waitNext.cur = done;
      const isSummary = /반기로|20주년/.test(label);
      if (isSummary) { skipping = false; syncSkip(); }
      if (skipping) timer = setTimeout(done, 60);
      else if (state.flags.auto) timer = setTimeout(done, autoMs * speedK());
      btn.onclick = done;
      keyHandler = (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); done(); } };
    });
  }
  // 진행 속도 (느리게 · 보통 · 빠르게): 자동 진행 대기, 연출 대기, 대사 타이핑에 곱한다
  const SPEEDS = [['느리게', 1.6], ['보통', 1], ['빠르게', 0.45]];
  let speedIdx = (() => { try { const r = localStorage.getItem('bunnystar-speed'); const v = r === null ? 1 : +r; return v >= 0 && v < 3 ? v : 1; } catch (e) { return 1; } })();
  const speedK = () => SPEEDS[speedIdx][1];
  let skipping = false; // '결과까지 건너뛰기': 연출 대기 없이 반기 결산까지 (선택지·미니게임 질문에서는 멈춘다)
  const sleep = (ms) => new Promise((r) => setTimeout(r, skipping ? Math.min(ms, 40) : ms));

  function syncAuto() { state.flags.auto = false; /* 자동 진행 · 결과까지 버튼은 뺐다: 예전 저장의 자동 진행도 끈다 */ $('#run-auto').textContent = state.flags.auto ? 'AUTO ▶▶' : 'AUTO'; $('#run-auto').title = state.flags.auto ? '자동 진행 켜짐' : '자동 진행 꺼짐'; $('#run-auto').classList.toggle('on', !!state.flags.auto); }
  $('#ovl-run > .panel').append($('#run-auto')); // 제목줄 오른쪽 끝 버튼 아래로
  { // 진행 창: 제목줄 길이 = 장면 가로 길이
    const panel = $('#ovl-run > .panel'), fr = $('#ovl-run .run-frame');
    const fit = () => { const w = localRect(fr).width / (parseFloat(getComputedStyle(panel).zoom) || 1); if (w > 50) panel.style.setProperty('--fw', w + 'px'); };
    if (window.ResizeObserver) new ResizeObserver(fit).observe(fr); addEventListener('resize', fit);
  }
  // 결과까지 건너뛰기 버튼 (AUTO 아래)
  { const b = document.createElement('button'); b.type = 'button'; b.id = 'run-skip'; b.className = 'auto-btn'; b.textContent = '결과까지 ▶▶'; b.title = '반기 정리까지 빠르게 넘기기 (선택지에서는 멈춰요)'; $('#ovl-run > .panel').append(b);
    b.addEventListener('click', () => { skipping = true; syncSkip(); if (waitNext.cur) waitNext.cur(); }); }
  function syncSkip() { const b = $('#run-skip'); if (b) { b.classList.toggle('on', skipping); b.disabled = skipping; } }
  $('#run-auto').addEventListener('click', () => {
    state.flags.auto = !state.flags.auto; syncAuto(); save();
    if (state.flags.auto && waitNext.cur) setTimeout(() => waitNext.cur && waitNext.cur(), 600);
  });

  const snap = () => ({ stats: Object.assign({}, state.stats), fans: state.fans, money: state.money, hp: state.hp, stress: state.stress, rank: state.rank });
  async function runTurn(acts) {
    skipping = false; syncSkip();
    syncAuto();
    Bgm.play('stage');
    const before = snap();
    const month = seasonMonth();
    const ov = $('#ovl-run');
    ov.hidden = false; runScene.visible = true;
    $('#run-choices').innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const showC = isShow(acts[i]) ? state.contracts.find((c) => 'show:' + c.id === acts[i]) : null;
      const act = showC ? { scene: 'perform' } : ACT_BY_ID[acts[i]];
      $('#run-step').textContent = `${SLOT_NAMES[i]} · ${i + 1}/3`;
      Bgm.play(act.id === 'broadway' ? 'broadway' : act.id === 'watch' ? 'theater' : 'stage'); // 장면마다 어울리는 음악
      let res = troubleResult(act);
      if (!res && showC) res = performShow(showC, state.contracts.length);
      if (!res) {
        let bonus = null;
        const mk = act.id === 'dance' ? (Math.random() < 0.5 ? 'tap' : 'dance') : act.id === 'vocal' ? (Math.random() < 0.5 ? 'high' : 'rhythm') : MINI_OF[act.id]; // 댄스 클래스는 따라 춤추기·탭댄스, 보컬은 음정·고음 번갈아
        if (mk && !state.flags.noMini) {
          runScene.play(act.scene, { month, rank: state.rank }); wearOutfit(runScene, act.scene);
          $('#run-title').textContent = act.name;
          $('#run-title').classList.remove('bad');
          setLine(`미니게임 '${MiniGames.INFO.find((m) => m.id === mk).name}'에 도전할까요? 잘하면 효과가 최대 1.6배!`);
          $('#run-result').innerHTML = '';
          if (await askChoices(['도전!', '그냥 할래']) === 0) { bonus = await MiniGames.play(mk, { level: miniLevel() }); if (bonus && bonus.grade === 'S') { Ach.bump('miniS'); achCheck(); } }
        }
        res = performActivity(act, bonus);
      }
      runScene.play(res.scene, { runaway: res.runaway, month, rank: res.role !== undefined ? res.role : state.rank, show: res.showObj, prop: res.showObj ? propFor(THEME_COSTUME[showTheme(res.showObj)]) : null });
      if (!res.showObj && !res.runaway) wearOutfit(runScene, res.scene);
      if (res.lara) runScene.extras = [{ x: 112, frames: ['sing', 'sing2', 'cheer', 'sing2'], fps: 1.6, back: 34, rival: true }]; // 무대 위 라라
      if (res.laraSeat) (runScene.extras = runScene.extras || []).push({ x: 200, frames: res.laraSeat === 'cheer' ? ['cheer', 'idle0', 'cheer', 'wave'] : ['idle0', 'idle1'], fps: 1.4, back: -26, rival: true, flip: true }); // 객석의 라라 (아래쪽에 상반신만)
      $('#run-title').textContent = res.title;
      $('#run-title').classList.toggle('bad', !!res.bad);
      setLine('…');
      $('#run-result').innerHTML = '';
      $('#run-next').disabled = true;
      await sleep(1300 * speedK());
      const react = !showC && !res.bad && !res.runaway ? outfitReact(act.id) : null;
      setLine(react ? (() => { const [h, ...rest] = res.line.split('\n'); return [h, react, ...rest].join('\n'); })() : res.line); // 첫 줄 바로 뒤에 (괄호 메모보다 앞)
      if (react) { // 반응한 사람들이 장면에 나타남: 관객 활동이면 팬 둘, 레슨·공부면 같이 듣는 친구 하나 (다른 출연자와 겹치면 비켜 섬)
        const bx = runScene.bunny.x, busy = (runScene.extras || []).map((e) => e.x), free = (x) => !busy.some((ox) => Math.abs(ox - x) < 18);
        const spots = (AUDIENCE_ACTS.includes(act.id) || SHOW_FAN_ACTS.includes(act.id) || act.id === 'trip') ? [bx - 52, bx + 52] : [bx + 48];
        const add = spots.map((x) => Math.max(18, Math.min(SCENE_W - 18, x))).filter(free).map((x, k) => (spots.length > 1
          ? { x, frames: ['cheer', 'wave', 'cheer', 'idle0'], fps: 1.5, offset: k * 0.3, pal: FAN_PAL, palKey: 'fan', back: 3, flip: x > bx }
          : { x, frames: ['cheer', 'idle0', 'cheer', 'idle1'], fps: 1.3, dim: true, back: 3, flip: x > bx }));
        if (add.length) runScene.extras = (runScene.extras || []).concat(add);
      }
      if (react) for (let k = 0; k < 8; k++) runScene.particles.icon(k % 2 ? 'heart' : 'star', runScene.bunny.x + rand(-16, 16), runScene.bunny.y - rand(20, 40), pick(['#ff8fab', '#ffd166', '#fff2a8']), { vy: -12, life: 1.4, max: 1.4 });
      $('#run-result').innerHTML = changesHTML(res.changes);
      renderHUD();
      if (res.laraAsk) { // 사이가 괜찮으면 분장실로 찾아가 볼 수 있다
        await sleep(500 * speedK());
        const k = await askChoices(['분장실로 찾아간다', '조용히 집에 간다']);
        let line2, fx2;
        if (k === 0) {
          const bond = state.flags.laraBond || 0;
          line2 = bond >= 2 ? '라라가 "왔어? …차 한 잔 하고 가." 처음으로 같이 웃으며 수다를 떨었어요.' : '라라가 놀란 눈으로 쳐다봤어요. "…봤구나. 어땠어?" 솔직하게 감상을 말해 줬어요.';
          fx2 = { stress: -8, charm: 1 };
          if ((state.flags.laraDressBond || 0) < 2) { state.flags.laraDressBond = (state.flags.laraDressBond || 0) + 1; state.flags.laraBond = bond + 1; }
          logEv('rival', '라라의 공연을 보고 분장실에 찾아감');
        } else { line2 = '오늘 본 장면을 곱씹으며 집에 왔어요. 내일은 연습실에 일찍 가야지.'; fx2 = { acting: 1 }; }
        res.changes = res.changes.concat(applyFx(state, fx2));
        setLine(line2); $('#run-result').innerHTML = changesHTML(res.changes); renderHUD();
      }
      const gotGift = res.gift && (res.gift.gifts.length || res.gift.letters);
      await waitNext(gotGift ? '다음 ▶' : i < 2 ? '다음 ▶' : '이번 반기 마무리 ▶');
      if (gotGift) {
        await giftStep(res.gift, res.showTitle || (state.contracts[0] && SHOW_BY_ID[state.contracts[0].id].title));
        if (i === 2) $('#run-next').textContent = '이번 반기 마무리 ▶';
      }
    }
    Bgm.play('stage');
    await runEvent(month);
    // 계절 마감: 생활비, 인기 식음
    const end = applyFx(state, seasonEndFx(state));
    const paid = end.find(([k]) => k === 'money');
    const finished = seasonEnd(state);
    logFans();
    if (calendar(state.idx).season === 1 && state.flags.rivalAud !== state.idx) rivalAudition(state); // 간판 스타라 오디션이 없을 때도 라라는 성장
    rivalTick(state);
    for (const c of finished) await curtainStep(c, month);
    await summaryStep(before, paid, month);
    ov.hidden = true; runScene.visible = false;
    Bgm.play('room');
    state.idx++;
    if (calendar(state.idx).season === 0 && state.idx < TOTAL_TURNS) yearProp();
    const nb = BASIC_COSTUMES[state.idx];
    if (nb && state.idx < TOTAL_TURNS) setTimeout(() => toast(`새 기본 의상이 열렸어요: ${nb[1]}! (의상실에서 입어 봐요)`, 3400), 1400);
    save();
    if (state.idx >= TOTAL_TURNS) { showEnding(); return; }
    syncLook();
    roomScene.setBackground(drawRoomScene, roomMonth(), roomDeco());
    renderHUD();
    const fin = finished.map((c) => `〈${SHOW_BY_ID[c.id].title}〉`).join(', ');
    if (fin) toast(`${fin} 마지막 공연! 수고했어요.`);
    achCheck();
    setTimeout(maybeVisit, 2600); // 가끔 옆집 모카가 계절 선물을 들고 놀러 옴
    const c = calendar(state.idx);
    say(c.season === 0 ? pick([`데뷔 ${c.year}년차 시작! 아쟈아쟈!`, `데뷔 ${c.year}년차가 시작됐어! 올해도 힘!!!내자!`]) : (c.year % 2 === 1 || c.year === TOTAL_YEARS ? pick(['벌써 하반기! 오디션이랑 연말 어워즈가 기다려. 아쟈아쟈!', '하반기도 힘!!!내자! 연말 어워즈까지 달려 보자!']) : pick(['벌써 하반기! 올해는 어워즈가 없는 해. 내년 어워즈를 위해 실력을 쌓자!', '하반기도 힘!!!내자! 오디션까지 달려 보자!'])));
  }

  // ---------- 옆집 모카의 계절 방문: 4반기쯤마다 한 번, 그 계절 창가 장식 이야기 + 작은 선물 ----------
  const VISIT = {
    4: { gift: '딸기 찹쌀떡', deco: 'sakura', fav: 'song', hint: '모카가 창밖 벚꽃을 보며 노래를 흥얼거려요.', has: '창가에 벚꽃 가랜드! 우리 집에서도 보여서 매일 봄 소풍 온 기분이야.', no: '요즘 꾸미기 상점에 벚꽃 가랜드가 나왔더라. 봄에만 판대! 창가에 걸면 예쁠 거야.' },
    7: { gift: '수박 한 통', deco: 'chime', fav: 'song', hint: '모카가 부채질하며 콧노래를 흥얼거려요.', has: '딸랑~ 풍경 소리 듣고 왔어. 이 소리 들으면 더위가 싹 가셔!', no: '여름엔 창가에 유리 풍경 하나 걸어 봐. 바람 불 때마다 딸랑딸랑, 진짜 시원해.' },
    10: { gift: '군고구마', deco: 'maple', fav: 'chat', hint: '모카가 할 얘기가 잔뜩 있는 얼굴로 소파를 힐끔거려요.', has: '단풍 리스 너무 예쁘다~ 가을 냄새가 여기까지 나는 것 같아.', no: '가을엔 단풍잎 리스가 제일이지! 꾸미기 상점에 있던데, 이번 가을에만 판대.' },
    12: { gift: '귤 한 봉지', deco: 'snow', fav: 'cookie', hint: '모카가 "따끈한 간식 없나~" 하고 코를 킁킁거려요.', has: '눈송이 모빌 반짝반짝! 밖은 추운데 네 방은 동화 속 같아.', no: '창가에 눈송이 모빌 걸면 겨울 분위기 확 나! 겨울 지나기 전에 하나 장만해 봐.' },
  };
  // 모카 호감도: 답례를 고르면 쌓인다 (모카가 바라던 답례면 +2, 아니면 +1). 하트 1칸 = 2점, 10점이면 단짝
  const MOCHA_MAX = 10;
  const MOCHA_TIER = [[0, '처음 본 이웃'], [3, '친한 이웃'], [6, '절친 이웃'], [10, '단짝']];
  const mochaPts = () => (state && state.flags && state.flags.mocha) || 0;
  const mochaTier = (p = mochaPts()) => MOCHA_TIER.filter(([n]) => p >= n).length - 1;
  const MOCHA_HI = ['안녕! 나 옆집 사는 모카야. 앞으로 종종 놀러 올게!', '또 왔어~ 문 열어 줘서 고마워.', '헤헤, 이제 네 방이 우리 집처럼 편해.', '단짝 왔다! 오늘도 네 무대 얘기 잔뜩 들려줘.'];
  const MOCHA_SECRET = ['사실 나, 네 첫 공연 때 맨 뒷줄에서 몰래 봤어. 그때부터 팬이야.', '나도 어릴 때 무대에 서고 싶었거든. 네가 대신 꿈을 이뤄 주는 것 같아.', '네가 연습하는 소리, 벽 너머로 다 들려. 근데 그게 우리 집 자장가야.'];
  const REPLY = [
    { id: 'cookie', label: '당근 쿠키 건네기', log: '당근 쿠키를 건넴', cost: 20, fx: { money: -20 }, ok: '"우와, 갓 구운 쿠키! 딱 이게 먹고 싶었어!"', meh: '"쿠키 고마워! 이따 집에서 먹을게~"' },
    { id: 'song', label: '노래 한 소절 불러 주기', log: '노래를 불러 줌', fx: {}, ok: '"꺄~ 라이브 공연이다! 이 노래 하루 종일 맴돌겠어!"', meh: '"오, 노래 좋다! 다음엔 끝까지 들려줘."' },
    { id: 'chat', label: '차 마시며 수다 떨기', log: '차 마시며 수다를 떪', fx: { stress: -3 }, ok: '"맞아 맞아! 나 이 얘기 진짜 하고 싶었어~"', meh: '"수다 떠니까 시간 가는 줄 몰랐네."' },
  ];
  const mochaHearts = (p) => { const n = Math.min(5, Math.floor(p / 2)); return `<span class="mhearts" title="호감도 ${p} / ${MOCHA_MAX}">${'♥'.repeat(n)}<i>${'♥'.repeat(5 - n)}</i></span>`; };
  const mochaTag = (p = mochaPts()) => `<span class="mtier">${esc(MOCHA_TIER[mochaTier(p)][1])}</span>${mochaHearts(p)}`;
  let visitNow = null;
  function maybeVisit() {
    if (!state || state.idx < 2 || state.idx >= TOTAL_TURNS || !roomScene.visible) return;
    if (state.idx - (state.flags.visitIdx ?? -9) < 4) return;
    if ([...document.querySelectorAll('.modal')].some((m) => !m.hidden) || !$('#ach-pop').hidden) { setTimeout(maybeVisit, 1500); return; } // 다른 창이 떠 있으면 기다렸다가
    const m = roomMonth(), v = VISIT[m]; if (!v) return;
    state.flags.visitIdx = state.idx;
    const rm = roomState(), hung = rm.sdeco === v.deco;
    const b = roomScene.bunny, mx = Math.max(roomScene.world.left + 16, Math.min(roomScene.world.right - 16, b.x + (b.x > (roomScene.world.left + roomScene.world.right) / 2 ? -30 : 30)));
    const mocha = { x: mx, frames: ['wave', 'idle0', 'cheer', 'idle0'], fps: 1.4, pal: FAN_PAL, palKey: 'fan', flip: mx > b.x, mocha: true };
    roomScene.extras = (roomScene.extras || []).filter((e) => !e.mocha).concat([mocha]);
    const changes = applyFx(state, { money: 30, stress: -4 });
    const tier = mochaTier(), talk = MOCHA_HI[tier] + ' ' + (hung ? v.has : v.no) + (tier >= 3 ? ' ' + pick(MOCHA_SECRET) : '');
    visitNow = v;
    $('#visit-body').innerHTML = `<div class="visit"><img class="vface" src="${faceURL('모카')}" alt=""><div class="vtext"><p>"${esc(talk)}"</p></div></div>
      <div class="visit-gift"><img src="${iconURL('balloon', 3)}" alt=""><span>모카가 <b>${esc(v.gift)}</b>${josa(v.gift, '을', '를').slice(v.gift.length)} 주고 갔어요</span>${changesHTML(changes)}</div>
      <div class="visit-reply" id="visit-reply"><p class="vhint">${esc(v.hint)} 무엇으로 답례할까요?</p><div class="vopts">${REPLY.map((r) => `<button class="btn" type="button" data-reply="${r.id}" ${r.cost && state.money < r.cost ? 'disabled' : ''}>${esc(r.label)}${r.cost ? `<small><img src="${iconURL('carrot', 3)}" alt="당근">-${r.cost}</small>` : ''}</button>`).join('')}</div></div>`;
    $('#visit-ok').hidden = true;
    renderHUD(); save();
    MiniGames.SFX.init(); [880, 1175].forEach((f, i) => setTimeout(() => MiniGames.SFX.tone(f, 0.08, 'triangle', 0.04), i * 90)); // 똑똑
    logEv('event', `옆집 모카가 ${v.gift}${josa(v.gift, '을', '를').slice(v.gift.length)} 들고 놀러 옴`);
    openModal('#mdl-visit'); $('#visit-ok').focus({ preventScroll: true });
  }
  $('#visit-body').addEventListener('click', (e) => {
    const bt = e.target.closest('[data-reply]'); if (!bt || !visitNow || !state) return;
    const r = REPLY.find((x) => x.id === bt.dataset.reply), fav = r.id === visitNow.fav;
    const before = mochaTier(), p = Math.min(MOCHA_MAX, mochaPts() + (fav ? 2 : 1)); state.flags.mocha = p;
    const ch = applyFx(state, r.fx), up = mochaTier(p) > before;
    $('#visit-reply').innerHTML = `<p class="vsay">${esc(fav ? r.ok : r.meh)}</p><p class="vup">${fav ? '모카가 정말 기뻐해요! 호감도 +2' : '호감도 +1'}${up ? ` · 이제 <b>${esc(MOCHA_TIER[mochaTier(p)][1])}</b>!` : ''} ${mochaHearts(p)}</p>${Object.keys(r.fx).length ? changesHTML(ch) : ''}`;
    logEv('event', `모카에게 답례로 ${r.log} (호감도 ${p}/${MOCHA_MAX})`);
    MiniGames.SFX.init(); (fav ? [784, 988, 1175] : [784, 988]).forEach((f, i) => setTimeout(() => MiniGames.SFX.tone(f, 0.09, 'triangle', 0.04), i * 90));
    if (fav) [0, 1, 2].forEach(() => roomScene.particles.icon('heart', roomScene.bunny.x + rand(-20, 20), roomScene.bunny.y - 40, '#ff6fa3', { vy: -14, vx: rand(-6, 6), life: 1.6, max: 1.6 }));
    renderHUD(); save(); achCheck();
    visitNow = null; $('#visit-ok').hidden = false; $('#visit-ok').focus({ preventScroll: true });
  });
  $('#visit-ok').addEventListener('click', () => {
    closeModal('#mdl-visit');
    roomScene.extras = (roomScene.extras || []).filter((e) => !e.mocha);
    say(pick(['모카 고마워! 다음엔 내가 놀러 갈게~', '선물 받았다! 오늘 간식은 이걸로 결정!', '이웃이 있어서 참 좋다.']));
  });

  // 연차가 쌓일 때마다: 가진 의상 중 아직 소품이 없는 것에 어울리는 소품 하나
  function yearProp() {
    state.costumeProps = state.costumeProps || {};
    const need = Object.keys(state.wardrobe || {}).filter((c) => COSTUME_PROP[c] && !state.costumeProps[c]);
    if (!need.length) return;
    const c = need[need.length - 1];
    state.costumeProps[c] = calendar(state.idx).year;
    const msg = `데뷔 ${calendar(state.idx).year}년차 기념! ${josa(COSTUME_NAME[c], '과', '와')} 어울리는 ${josa(COSTUME_PROP[c][1], '을', '를')} 받았어요`;
    logEv('event', `${COSTUME_PROP[c][1]} 소품 획득`);
    setTimeout(() => toast(msg + ' (의상실에서 들어 봐요)', 3600), 900);
  }

  // 막공 커튼콜: 작품이 끝나는 반기에 출연진이 함께 인사
  async function curtainStep(c, month) {
    const x = SHOW_BY_ID[c.id];
    dexFinish(c, x);
    runScene.play('perform', { month, rank: c.role, show: x, curtain: true });
    Bgm.play('awards');
    $('#run-step').textContent = '막공';
    $('#run-title').classList.remove('bad');
    $('#run-title').textContent = `〈${x.title}〉 막공 커튼콜`;
    setLine(pick([
      `${c.total * 6}개월의 여정이 끝났어요. 출연진 모두 손을 잡고 객석에 인사해요.`,
      `마지막 공연! 기립 박수 속에 ${ROLES[c.role].name} ${state.name}의 이름이 불려요.`,
      `꽃다발이 무대 위로 쏟아져요. 〈${x.title}〉, 정말 고마웠어!`,
    ]));
    const fx = { stress: -6, charm: c.role >= 2 ? 1 : 0, fans: Math.round(ROLES[c.role].fans * SIZES[x.size].fans * 0.6) };
    $('#run-result').innerHTML = changesHTML(applyFx(state, fx));
    if (c.role >= 2) logEv('show', `〈${x.title}〉 ${ROLES[c.role].name} 막공`);
    renderHUD();
    await waitNext('다음 ▶', 2600);
  }
  // 반기 결산: 이번 반기 동안 바뀐 것을 한 장으로
  // 결산 끝에 비비가 다음 반기에 딱 하나만 콕 집어 준다
  function bibiTip() {
    const s = state; if (s.idx + 1 >= TOTAL_TURNS) return '';
    const nextSeason = calendar(s.idx + 1).season;
    if (s.hp < s.hpMax * 0.35) return `체력 ${s.hp}. 다음 반기엔 '푹 쉬기' 한 칸은 무조건 넣어.`;
    if (s.stress >= 60) return `스트레스 ${s.stress}. '당근밭 여행' 한 번이면 25~35 내려가. 효율 최고야.`;
    if (s.money < livingCost(s) * 2) return `당근이 아슬아슬해. 일 한 칸 넣자. 방송·광고 촬영이 제일 남아.`;
    if (nextSeason === 1 && s.rank < 3) { // 다음은 하반기 = 오디션
      const lacks = rankLacks(s, s.rank + 1);
      if (lacks.length) return `하반기엔 오디션이야. ${RANKS[s.rank + 1].name} 조건 중에 ${lacks[0]}부터 채워.`;
      return `하반기 오디션, 조건은 다 채웠어. 실수만 안 하면 돼.`;
    }
    const low = ['vocal', 'dance', 'acting'].sort((a, b) => s.stats[a] - s.stats[b])[0];
    return `${josa(STAT_NAME[low], '이', '가')} 제일 약해(${s.stats[low]}). '${ACT_BY_ID[low].name}' 하나만 신경 써.`;
  }
  async function summaryStep(before, paid, month) {
    const { year, season } = calendar(state.idx);
    runScene.play('room', { month, deco: roomDeco() });
    Bgm.play('room');
    $('#run-step').textContent = '결산';
    try { MiniGames.SFX.init(); MiniGames.SFX.summary(); } catch (e) {}
    $('#run-title').classList.remove('bad');
    $('#run-title').textContent = `데뷔 ${year}년차 ${SEASONS[season]} 결산`;
    let banner = '';
    const ms = state.mission && state.mission.idx === state.idx ? state.mission : null;
    if (ms && !ms.judged) {
      ms.judged = true;
      if (missionDone(ms)) { ms.ok = true; applyFx(state, { money: ms.reward, stress: -3 }); state.flags.missions = (state.flags.missions || 0) + 1;
        banner = `<div class="mban ok"><img src="${iconURL('trophy', 4)}" alt=""><span><b>목표 달성!</b><small>${esc(ms.text)}</small></span><span class="mrew"><img src="${iconURL('carrot', 3)}" alt="">+${ms.reward}</span></div>`; }
      else banner = `<div class="mban no"><img src="${iconURL('board', 4)}" alt=""><span><b>목표 실패</b><small>${esc(ms.text)}</small></span></div>`;
    }
    const ch = [];
    if (state.rank !== before.rank) ch.push(['rank', state.rank]);
    for (const k of STAT_KEYS) { const d = state.stats[k] - before.stats[k]; if (d) ch.push([k, d]); }
    for (const k of ['fans', 'money', 'hp', 'stress']) { const d = state[k] - before[k]; if (d) ch.push([k, d]); }
    const ups = STAT_KEYS.map((k) => [k, state.stats[k] - before.stats[k]]).filter(([, d]) => d > 0);
    // 숫자는 아래 칩이 보여 주니, 글은 칩에 없는 이야기만
    const tip = bibiTip();
    const pre = ms && ms.judged && !ms.ok ? '다음 반기에 재계산하자. ' : ms && ms.ok ? '예측대로네. ' : '';
    setLine(pre || tip ? `비비: "${pre}${tip}"` : '이번 반기도 수고했어요!');
    $('#run-banner').innerHTML = banner; $('#run-banner').hidden = !banner;
    $('#run-result').innerHTML = changesHTML(ch);
    runScene.bunny.forced = { frames: ups.length ? ['cheer', 'idle0', 'wave'] : ['idle0', 'idle1'], fps: 1.4 };
    await waitNext(state.idx + 1 >= TOTAL_TURNS ? '20주년으로 ▶' : '다음 반기로 ▶', 2600);
  }

  // 팬 선물 · 팬레터: 선물은 체력, 편지는 스트레스 회복
  async function giftStep(gift, showTitle) {
    const b = runScene.bunny, P = runScene.particles;
    const { gifts, letters } = gift;
    $('#run-step').textContent = '팬의 마음';
    $('#run-title').classList.remove('bad');
    $('#run-title').textContent = gifts.length && letters ? '선물과 편지가 도착했어요!' : gifts.length ? '팬 선물 도착!' : '팬레터 도착!';
    b.forced = { frames: gifts.length ? ['hold', 'emoJoy', 'hold', 'cheer'] : ['hold', 'hold', 'emoJoy'], fps: 1.6 };
    b.prop = gifts.length ? 'gift' : 'letter';
    for (let i = 0; i < 10; i++) P.icon(i % 2 ? 'heart' : 'spark', b.x + rand(-22, 22), b.y - rand(10, 44), pick(['#ff8fab', '#ffd166', '#c9a3ff', '#fffaf4']), { vy: -14 });
    SFX_GIFT();
    let html = '';
    if (gifts.length) {
      html += `<span class="gift-row">${gifts.map((g) => `<span class="gift"><img src="${iconURL(g.icon, 3)}" alt="">${esc(g.name)}</span>`).join('')}</span>`;
      const food = gifts.filter((g) => g.id !== 'flower').length, flower = gifts.some((g) => g.id === 'flower'); // 꽃다발은 먹는 게 아니니까 대사를 따로
      html += esc(pick(!food ? ['향기로운 꽃다발! 대기실 화병에 예쁘게 꽂아 둬야지.', '"오늘 무대도 꽃처럼 빛났어요!" 꽃향기만 맡아도 기운이 나요.', '꽃다발에 작은 쪽지도 붙어 있어요. "늘 응원해요!"']
        : flower ? ['꽃다발은 대기실 화병에 꽂고, 나머지는 먹고 힘내야지!', '"공연하느라 지치셨죠? 꼭 챙겨 드세요!" 꽃다발까지 함께 왔어요.', '선물 상자에 작은 쪽지도 붙어 있어요. "늘 응원해요!"']
        : ['팬들이 정성껏 준비한 선물이에요. 먹고 힘내야지!', '"공연하느라 지치셨죠? 꼭 챙겨 드세요!"', '선물 상자에 작은 쪽지도 붙어 있어요. "늘 응원해요!"']));
    }
    if (letters) {
      const [body, sign] = pick(FAN_LETTERS)(state.name, showTitle || null);
      (state.letterBox = state.letterBox || []).push({ i: state.idx, body, sign, more: letters - 1, show: showTitle || '' });
      if (state.letterBox.length > 80) state.letterBox.shift();
      html += `<span class="fan-letter"><img src="${iconURL('letter', 3)}" alt=""><span>${esc(body)}<i>— ${esc(sign)}${letters > 1 ? ` 외 ${letters - 1}통` : ''}</i></span></span>`;
    }
    $('#run-line').innerHTML = html; $('#run-line').dataset.raw = $('#run-line').textContent; $('#run-pop').classList.remove('wait');
    state.counts.gifts = (state.counts.gifts || 0) + gifts.length;
    if (letters && !state.counts.letters) logEv('letter', '첫 팬레터를 받았어요');
    state.counts.letters = (state.counts.letters || 0) + letters;
    $('#run-result').innerHTML = changesHTML(applyFx(state, gift.fx));
    renderHUD();
    await waitNext('고마워요 ♥', letters ? 4200 : 1800);
  }
  function SFX_GIFT() {
    try { const S = MiniGames.SFX; S.init(); [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => S.tone(f, 0.09, 'triangle', 0.04), i * 70)); } catch (e) {}
  }

  function askChoices(labels, enabled) {
    return new Promise((res) => {
      $('#run-next').hidden = true;
      $('#run-choices').innerHTML = labels.map((l, i) =>
        `<button class="btn ${i === 0 ? 'primary' : ''}" data-i="${i}" ${enabled && !enabled[i] ? 'disabled' : ''}>${esc(l)}</button>`).join('');
      const done = (i) => { $('#run-choices').onclick = null; keyHandler = null; $('#run-choices').innerHTML = ''; $('#run-next').hidden = false; res(i); };
      $('#run-choices').onclick = (e) => { const b = e.target.closest('button'); if (b && !b.disabled) done(+b.dataset.i); };
      keyHandler = (e) => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); const b = $('#run-choices button:not([disabled])'); if (b) done(+b.dataset.i); } };
    });
  }

  async function runEvent(month) {
    for (const ev of pickEvents(state)) await runOneEvent(ev, month);
  }
  async function runOneEvent(ev, month) {
    const evOrig = ev;
    if (ev.useAlt && ev.useAlt(state)) ev = Object.assign({}, ev, ev.alt, { useAlt: null }); // 조건이 안 되면 받을 수 있는 다른 제안으로
    if (ev === AWARDS_EVENT) Bgm.play('awards');
    try { MiniGames.SFX.init(); MiniGames.SFX.pop(); } catch (e) {} // 이벤트 등장: 깡충깡충깡충
    const rv = rivalOf(state);
    runScene.play(ev.scene, { month, rank: state.rank, deco: roomDeco(), snow: ev === XMAS_EVENT, rival: ev === AWARDS_EVENT || (ev === AUDITION_EVENT && rv.rank === state.rank) });
    if (ev.rival) runScene.extras = [{ x: 156, frames: ['idle0', 'idle1', 'wave', 'idle0'], fps: 1.2, rival: true, flip: true }];
    if (ev.popo) runScene.extras = [{ x: 156, frames: ['dance0', 'dance1', 'cheer', 'dance1'], fps: 2, popo: true, flip: true }];
    if (ev.shasha) runScene.extras = [{ x: 156, frames: ['idle0', 'wave', 'idle1', 'act0'], fps: 1.2, shasha: true, flip: true }];
    $('#run-step').textContent = '이벤트!';
    $('#run-title').textContent = ev.title;
    $('#run-title').classList.remove('bad');
    $('#run-result').innerHTML = '';
    const text = typeof ev.text === 'function' ? ev.text(state) : ev.text;
    let out;
    if (ev.choices) {
      setLine(text);
      // 못 고르는 선택지: 당근이 드는 것은 '당근 부족'으로 잠그고, 그 밖의 조건(호감도 등)은 아예 숨김 (본문이 아직이라고 알려 줌)
      const vis = ev.choices.map((c, k) => ({ c, k, ok: !c.need || c.need(state) })).filter((x) => (!x.c.show || x.c.show(state)) && (x.ok || /\(-\d+\)/.test(x.c.label)));
      const pick = await askChoices(vis.map((x) => x.ok ? x.c.label : `${x.c.label} · 당근 부족`), vis.map((x) => x.ok));
      const i = vis[pick].k;
      out = await ev.choices[i].run(state, { mini: async (k) => { const r = await MiniGames.play(k, { level: miniLevel() }); if (r && r.grade === 'S') Ach.bump('miniS'); return r; } });
      out._choice = i;
      if (ev === XMAS_EVENT && i === 0) { // 산타 모자: 무대 위 토끼가 쓰고, 아직 없으면 의상실에 들어온다
        runScene.bunny.costume = 'santa';
        if (!basicOpen('santa') && !(state.wardrobe && state.wardrobe.santa)) { (state.wardrobe = state.wardrobe || {}).santa = 1; out.msg += '\n새 의상 획득: 산타 모자! 의상실에서 입을 수 있어요.'; achCheck(); }
      }
    } else {
      setLine(text || '');
      if (text) await sleep(900 * speedK());
      out = ev.auto(state);
      if (ev === AWARDS_EVENT && /후보|수상!/.test(out.msg)) await awardsBuildUp(out); // 두근두근 시상식 연출
    }
    if (ev === AUDITION_EVENT) { const rl = rivalAudition(state); if (rl) out.msg += '\n' + rl; state.flags.rivalAud = state.idx; }
    if (out.rivalLog) { logEv('rival', out.rivalLog); if (/승리/.test(out.rivalLog)) state.flags.rivalWins = (state.flags.rivalWins || 0) + 1; if (/듀엣/.test(out.rivalLog)) state.flags.duets = (state.flags.duets || 0) + 1; }
    if (ev.title === '팬레터 도착') (state.letterBox = state.letterBox || []).push({ i: state.idx, body: out.msg.replace(/^"|" .*$/g, '').split('" ')[0].replace(/^"/, ''), sign: '익명의 관객', more: 0, show: '' });
    if (out.bond) state.flags.laraBond = (state.flags.laraBond || 0) + out.bond;
    if (out.popo) { state.flags.popoBond = (state.flags.popoBond || 0) + out.popo; }
    if (out.shasha) { state.flags.shashaBond = (state.flags.shashaBond || 0) + out.shasha; }
    if (out.friendLog) logEv('event', out.friendLog);
    if (out.fanclub) { state.flags.fanclubName = out.fanclub; logEv('fans', `팬클럽 〈${out.fanclub}〉 탄생`); }
    if (out.ttokki) { const tk = ttokki(); tk.aff = Math.min(10, tk.aff + out.ttokki); if (ev.title === '비비의 생일') logEv('ttokki', '비비 생일 축하'); }
    if (ev === AWARDS_EVENT && /수상자는… 라라/.test(out.msg)) logEv('rival', '라라에게 아깝게 트로피를 내줌');
    if (out.flag) state.flags[out.flag] = true;
    if (out.rank !== undefined) { state.rank = out.rank; roomScene.setBackground(drawRoomScene, month, roomDeco()); logEv('rank', `오디션 합격 — ${RANKS[out.rank].name} 배우로!`); }
    if (out.fx && out.fx.awards) logEv('award', (out.msg.split(' 수상')[0] || '연말 어워즈') + ' 수상');
    else if (ev === AWARDS_EVENT && /후보/.test(out.msg)) logEv('nominee', '연말 어워즈 후보 지명');
    if (ev.chronicle !== false && Object.values(MILESTONES).includes(evOrig)) logEv('event', ev.title + (ev.choices ? ` — ${ev.choices[out._choice || 0].label.replace(/ \(.*\)$/, '')}` : ''));
    const ch = applyFx(state, out.fx || {});
    if (out.rank !== undefined) ch.unshift(['rank', out.rank]);
    const b = runScene.bunny;
    const good = ch.filter(([k, d]) => (k === 'stress' ? d < 0 : d > 0)).length >= ch.length / 2;
    if (out.rank !== undefined && runScene.world) runScene.world.cards = [1, 1, 1];          // 심사위원 하트 점수판
    if (out.fx && out.fx.awards) { b.prop = 'trophy'; runScene.celebrate = true; }            // 트로피 번쩍
    if (good) { b.forced = { frames: ['cheer', 'jump'], fps: 3 }; if (!(out.fx && out.fx.awards)) b.prop = null; runScene.particles.spot(b.x, b.y); } // 잘 해냈으면 토끼에게 스포트라이트
    setLine(out.msg);
    $('#run-result').innerHTML = changesHTML(ch);
    renderHUD();
    if (ev === AWARDS_EVENT && out.fx && out.fx.awards) await awardSpeech(ch);
    await waitNext('확인 ▶');
  }

  // ---------- 연말 어워즈: 후보 발표 → 봉투 열기 ----------
  async function awardsBuildUp(out) {
    const award = out.msg.split(/ 수상!| 후보에/)[0];
    const b = runScene.bunny, rv = rivalOf(state);
    setLine(`${/^올해의/.test(award) ? award : '올해의 ' + award}, 후보를 발표하겠습니다. ${state.name}${rv.rank === state.rank ? ', 라라' : ''}, 그리고…`);
    b.forced = { frames: ['idle0', 'idle1', 'emoFear', 'idle0'], fps: 1.4 };
    await sleep(1600 * speedK());
    setLine('두근두근… 수상자가 적힌 봉투를 엽니다!');
    try { MiniGames.SFX.init(); for (let i = 0; i < 10; i++) setTimeout(() => MiniGames.SFX.roll(i), i * 90 * speedK()); } catch (e) {}
    for (let i = 0; i < 6; i++) runScene.particles.icon('spark', rand(40, SCENE_W - 40), rand(10, 40), '#fff2a8', { vy: -4, life: 0.6, max: 0.6 });
    await sleep(1500 * speedK());
    if (out.fx && out.fx.awards) { state.flags.awardIdx = state.idx; try { [1047, 1319, 1568, 2093].forEach((f, i) => setTimeout(() => MiniGames.SFX.tone(f, 0.14, 'square', 0.05), i * 110)); } catch (e) {} }
  }
  // 수상 소감 고르기
  const SPEECHES = [
    ['"팬 여러분, 사랑해요!"', () => ({ line: '객석에서 응원봉이 일제히 흔들렸어요!', fx: { fans: 120 + Math.round(state.fans * 0.02) } })],
    ['"비비, 라라… 고마워!"', () => { state.flags.laraBond = (state.flags.laraBond || 0) + (state.flags.speechBond ? 0 : 1); state.flags.speechBond = 1; const tk = ttokki(); tk.aff = Math.min(10, tk.aff + 1); return { line: '객석의 비비가 안경을 고쳐 썼고, 라라는 고개를 돌렸어요. 둘 다 귀가 빨개요.', fx: { stress: -4 } }; }],
    ['"아쟈아쟈! 더 열심히 할게요!"', () => ({ line: '무대 위에서 깡충! 객석이 웃음바다가 됐어요.', fx: { charm: 1, fame: 1 } })],
  ];
  async function awardSpeech(ch) {
    await sleep(600 * speedK());
    setLine(getLine() + ' 수상 소감을 말해 주세요!');
    const k = await askChoices(SPEECHES.map((x) => x[0]));
    const r = SPEECHES[k][1]();
    logEv('award', `수상 소감: ${SPEECHES[k][0]}`);
    const ch2 = ch.concat(applyFx(state, r.fx));
    setLine(`${SPEECHES[k][0]} ${r.line}`);
    $('#run-result').innerHTML = changesHTML(ch2);
    renderHUD();
  }

  // =========================================================
  // 엔딩 (임시 결산)
  // =========================================================
  const END_KEY = 'bunnystar-endings-v2';
  function loadEndings() { try { return JSON.parse(localStorage.getItem(END_KEY)) || {}; } catch (e) { return {}; } }
  function unlockEnding(id, name, big, log, sum) {
    const rec = loadEndings();
    const d = new Date();
    rec[id] = { name, big, date: `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`, count: ((rec[id] && rec[id].count) || 0) + 1, log: log || (rec[id] && rec[id].log) || null, sum: sum || (rec[id] && rec[id].sum) || null, note: '' };
    try { localStorage.setItem(END_KEY, JSON.stringify(rec)); } catch (e) {}
    return rec;
  }

  // preview = 도감에서 다시 보기 { id, name }
  function showEnding(preview) {
    const id = preview ? preview.id : decideEnding(state);
    const e = ENDING_BY_ID[id];
    const name = preview ? preview.name : state.name;
    const big = preview ? preview.big : endingScores(state).business >= 1;
    let isNew = false;
    if (!preview) {
      clearSave();
      isNew = !loadEndings()[id];
      logEv('end', `데뷔 20주년 — ${e.title}`);
      setTimeout(() => achCheck({ end: true, endings: loadEndings() }), 2500);
      unlockEnding(id, name, big, state.log, { name: state.name, playId: state.playId, stats: Object.assign({}, state.stats), fans: state.fans, rank: state.rank,
        stage: state.counts.stage, awards: state.counts.awards, look: state.look || null });
    }
    BUNNY_LOOK.glasses = true;
    if (preview) { const lk = ((loadEndings()[id] || {}).sum || {}).look || {}; Object.assign(BUNNY_LOOK, { fur: lk.fur || 'white', ear: lk.ear || 'up', tie: lk.tie || 'red' }); }
    const scr = $('#scr-ending');
    scr.classList.toggle('true-end', !!e.true);
    $('#end-no').textContent = `ENDING ${e.no} / ${ENDINGS.length}`;
    $('#end-new').hidden = !isNew;
    $('#end-heading').textContent = e.title;
    const lines = e.story(name, big, preview ? null : state).slice();
    if (!preview) { // 동기들의 20년 뒤
      const pb = state.flags.popoBond || 0, sb = state.flags.shashaBond || 0;
      lines.push(`동기 소식 — 포포는 ${pb >= 2 ? `안무가가 되어 ${name}의 20주년 무대 안무를 직접 맡았어요. "역시 네 몸이 내 동작을 제일 잘 알아!"` : '댄스 학원 원장님이 됐어요. 매일 아침 아이들과 깡충깡충 탭을 밟아요.'} 샤샤는 ${sb >= 2 ? '국민 배우가 되어 20주년 축하 영상을 보내 왔어요. "커튼콜 박수, 내 몫까지 받아!"' : '예능 MC로 매일 TV에 나와요. 가끔 방송에서 학교 시절 얘기를 해요.'}`);
    }
    $('#end-story').innerHTML = lines.map((p, i) => `<p style="animation-delay:${1.2 + i * 1.1}s">${esc(p)}</p>`).join('');
    const statBlock = $('#end-statblock');
    if (preview) statBlock.hidden = true;
    else {
      statBlock.hidden = false;
      $('#end-stats').innerHTML = ALL_STATS.map((s) => bar(s.name, state.stats[s.key], STAT_CAP, s.color)).join('');
      $('#end-record').textContent = `팬 ${fmtFans(state.fans)}명 · 최종 배역 ${RANKS[state.rank].name} · 무대 ${state.counts.stage}회 · 수상 ${state.counts.awards}회 · 방송 ${state.counts.screen}회 · 강의 ${state.counts.teach}회`;
    }
    const recNow = loadEndings()[id] || {};
    curEnd = { id, e, name, preview: !!preview, sum: recNow.sum, log: preview ? recNow.log : state.log, date: recNow.date };
    $('#end-note').value = recNow.note || ''; $('#end-note-saved').textContent = recNow.note ? '저장된 소감이에요.' : '';
    $('#end-note-count').textContent = `${$('#end-note').value.length} / 80`;
    $('#end-card').hidden = !curEnd.sum;
    const chronLog = curEnd.log;
    $('#end-chron').hidden = !(chronLog && chronLog.length);
    if (chronLog && chronLog.length) $('#end-chron-list').innerHTML = chronicleHTML(chronLog);
    endScene.play(e.scene);
    const intro = $('#end-intro');
    intro.textContent = preview ? e.title : '그리고 데뷔 20주년…';
    intro.hidden = false; intro.classList.remove('go'); void intro.offsetWidth; intro.classList.add('go');
    clearTimeout(showEnding._t); showEnding._t = setTimeout(() => { intro.hidden = true; }, 2200);
    scr.scrollTop = 0; window.scrollTo(0, 0);
    show('scr-ending');
  }

  const CHRON_ICON = { start: 'carrot', show: 'mask', rank: 'bolt', award: 'star', nominee: 'star', fans: 'heart', concert: 'mic', fanmeet: 'camera',
    event: 'book', letter: 'letter', rival: 'shoe', ttokki: 'cup', end: 'star' };
  function chronicleHTML(log) {
    const byYear = new Map();
    for (const e of log) { const y = Math.min(20, Math.floor(e.i / 2) + 1); if (!byYear.has(y)) byYear.set(y, []); byYear.get(y).push(e); }
    return [...byYear].map(([y, list]) => `<li><span class="cy">${y}년차</span><span class="ce">${list.map((e) =>
      `<span class="ci ${e.t}"><img src="${iconURL(CHRON_ICON[e.t] || 'star', 2)}" alt="">${esc(e.x)}</span>`).join('')}</span></li>`).join('');
  }

  // ---------- 소감 + 엔딩 카드 ----------
  let curEnd = null;
  $('#end-note').addEventListener('input', () => { $('#end-note-count').textContent = `${$('#end-note').value.length} / 80`; $('#end-note-saved').textContent = ''; });
  $('#end-note').addEventListener('keydown', (e) => e.stopPropagation());
  $('#end-note-save').addEventListener('click', () => {
    if (!curEnd) return;
    const note = $('#end-note').value.replace(/\s+/g, ' ').trim().slice(0, 80);
    const rec = loadEndings();
    if (rec[curEnd.id]) { rec[curEnd.id].note = note; try { localStorage.setItem(END_KEY, JSON.stringify(rec)); } catch (e) {} }
    $('#end-note-saved').textContent = note ? '소감을 남겼어요! 엔딩 카드에도 들어가요.' : '소감을 지웠어요.';
  });
  function cardHighlights(log) {
    if (!log) return [];
    const pri = (e) => /대표작/.test(e.x) ? 1 : e.t === 'end' ? 0 : e.t === 'award' ? 1 : e.t === 'rank' ? 2 : /주연|타이틀롤/.test(e.x) && e.t === 'show' ? 3 : e.t === 'concert' ? 4 : e.t === 'fans' ? 5 : e.t === 'rival' ? 6 : 9;
    const seen = new Set();
    const cand = log.filter((e) => pri(e) < 9).filter((e) => { const k = e.t === 'show' ? 'lead' : e.t === 'fans' ? 'fans' + e.i : e.x; if (e.t === 'show' && seen.has('lead')) return false; if (seen.has(k)) return false; seen.add(k); return true; });
    return cand.map((e, n) => ({ e, n })).sort((a, b) => pri(a.e) - pri(b.e) || a.n - b.n).slice(0, 5)
      .sort((a, b) => a.e.i - b.e.i || a.n - b.n).map(({ e }) => `${Math.min(20, Math.floor(e.i / 2) + 1)}년차 · ${e.x}`);
  }
  let cardURL = null, cardBlob = null, cardName = 'bunny-star-ending.png';
  const DL_MSG = { declined: '저장을 취소했어요.', rate_limited: '잠시 후 다시 눌러 주세요.', host_unavailable: '이 앱에서는 저장할 수 없어요. 이미지를 길게 눌러 저장하거나 브라우저에서 열어 주세요.' };
  $('#card-dl').addEventListener('click', async () => {
    if (!cardBlob) return;
    const dl = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('downloads').catch(() => null) : null;
    if (dl) {
      try { await dl.save({ filename: cardName, data: cardBlob }); toast('엔딩 카드를 저장했어요!'); }
      catch (e) { toast(DL_MSG[e && e.code] || '여기서는 저장할 수 없어요. 이미지를 길게 눌러 저장해 주세요.'); }
      return;
    }
    const a = document.createElement('a'); a.href = cardURL; a.download = cardName; document.body.appendChild(a); a.click(); a.remove(); // claude.ai 밖(파일로 연 경우)
  });
  $('#end-card').addEventListener('click', async () => {
    if (!curEnd || !curEnd.sum) return;
    const btn = $('#end-card'); btn.disabled = true; btn.textContent = '그리는 중…';
    const sm = curEnd.sum, note = $('#end-note').value.replace(/\s+/g, ' ').trim().slice(0, 80);
    const canvas = await EndingCard.make({
      name: sm.name, no: curEnd.e.no, total: ENDINGS.length, title: curEnd.e.title, trueEnd: !!curEnd.e.true,
      scene: $('#cv-end'), date: `데뷔 20주년 · ${curEnd.date || ''}`,
      stats: ALL_STATS.map((x) => ({ name: x.name, val: sm.stats[x.key] || 0, color: x.color })),
      record: `팬 ${fmtFans(sm.fans)}명 · ${RANKS[sm.rank].name} 배우 · 무대 ${sm.stage}회 · 수상 ${sm.awards}회`,
      highlights: cardHighlights(curEnd.log), note,
    });
    btn.disabled = false; btn.textContent = '엔딩 카드 저장';
    await openShare(canvas, { title: '엔딩 카드', file: `토끼는뮤지컬스타_${sm.name}_${curEnd.e.title.replace(/[\s,]/g, '')}.png`,
      text: `${sm.name}의 20년 끝에 '${curEnd.e.title}' 엔딩을 봤어요! 🐰🎭` });
  });
  function closeShare() { closeModal('#mdl-card'); document.body.classList.remove('shotting'); MiniGames.setPaused(false); }
  $('#card-close').addEventListener('click', () => closeShare());
  // 이미지 공유 창 (엔딩 카드 · 스크린샷 공용)
  async function openShare(canvas, { title, file, text }) {
    if (cardURL) URL.revokeObjectURL(cardURL);
    cardBlob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    cardURL = URL.createObjectURL(cardBlob);
    cardName = file;
    $('#card-title').textContent = title;
    $('#card-img').src = cardURL;
    const f = new File([cardBlob], 'bunny-star.png', { type: 'image/png' });
    $('#card-share').hidden = !(navigator.canShare && navigator.canShare({ files: [f] }));
    $('#card-share').onclick = () => navigator.share({ files: [f], text: text + ' #토끼는뮤지컬스타' }).catch(() => {});
    $('#card-tweet').href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&hashtags=${encodeURIComponent('토끼는뮤지컬스타')}`;
    document.body.classList.add('shotting');
    openModal('#mdl-card');
    const prevKey = keyHandler;
    keyHandler = (e) => { if (e.code === 'Escape') { closeShare(); keyHandler = prevKey; } };
  }

  // ---------- 스크린샷: 지금 보이는 장면 ----------
  const vis = (sel) => { const el = $(sel); return !!el && !el.hidden; };
  function shotContext() {
    const st = state, info = st ? (() => { const c = calendar(Math.min(st.idx, TOTAL_TURNS - 1)); return `${st.name} · ${c.year}년차 ${SEASONS[c.season]} · ${RANKS[st.rank].name} · 팬 ${fmtFans(st.fans)}명`; })() : '';
    const t = (sel) => ($(sel) && $(sel).textContent.trim()) || '';
    if (vis('#ovl-mini')) return { scene: $('#cv-mini'), title: `미니게임 · ${t('#mini-title')}`, lines: [t('#mini-caption'), t('#mini-hud')].filter(Boolean), info };
    if (vis('#mdl-friend')) return { scene: $('#cv-friend'), title: '비비네 작업실', lines: [t('#fr-line') ? `비비: ${t('#fr-line')}` : ''].filter(Boolean), info };
    if (vis('#ovl-run')) return { scene: $('#cv-run'), title: t('#run-title'), lines: [t('#run-line')].filter(Boolean), info };
    if (vis('#mdl-shop')) return { scene: $('#cv-shop'), title: shopMode === 'closet' ? '의상실' : '방 꾸미기', lines: [], info };
    if ($('#scr-ending').classList.contains('on')) return { scene: $('#cv-end'), title: `ENDING · ${t('#end-heading')}`, lines: [($('#end-story p') || {}).textContent || ''], info: curEnd ? curEnd.name : info };
    if ($('#scr-home').classList.contains('on')) return { scene: $('#cv-room'), title: '내 방', lines: [!$('#bubble').hidden ? `${state.name}: ${t('#bubble')}` : ''].filter(Boolean), info };
    return { scene: $('#cv-title'), title: '토끼는 뮤지컬스타', lines: ['데뷔 1년차 토끼의 20년 무대 인생'], info: '' };
  }
  async function takeShot() {
    if (!$('#mdl-card').hidden) return;
    const ctx = shotContext();
    MiniGames.setPaused(true);
    const snap = document.createElement('canvas'); snap.width = ctx.scene.width; snap.height = ctx.scene.height;
    snap.getContext('2d').drawImage(ctx.scene, 0, 0); // 누른 순간을 바로 찍는다
    try { MiniGames.SFX.init(); MiniGames.SFX.tone(1800, 0.05, 'square', 0.05); } catch (e) {}
    const flash = document.createElement('div'); flash.className = 'shot-flash'; document.body.append(flash); setTimeout(() => flash.remove(), 350);
    const canvas = await EndingCard.shot(Object.assign({}, ctx, { scene: snap }));
    const stamp = new Date(), p2 = (n) => String(n).padStart(2, '0');
    await openShare(canvas, { title: '스크린샷', file: `토끼는뮤지컬스타_${stamp.getFullYear()}${p2(stamp.getMonth() + 1)}${p2(stamp.getDate())}_${p2(stamp.getHours())}${p2(stamp.getMinutes())}${p2(stamp.getSeconds())}.png`,
      text: ctx.info ? `${ctx.info} | ${ctx.title}` : '토끼는 뮤지컬스타 🐰🎭' });
  }
  $('#shot-btn').addEventListener('click', takeShot);
  window.__takeShot = takeShot;
  $('#mini-shot').addEventListener('click', takeShot);
  $('#dk-shot').addEventListener('click', takeShot);
  $('#hud-goal').addEventListener('click', () => $('#dk-mission').click());
  $('#dk-mission').addEventListener('click', () => { renderMission(); state.missionSeen = state.idx; $('#dk-mission').classList.remove('dot'); openModal('#mdl-mission'); });
  $('#mission-close').addEventListener('click', () => closeModal('#mdl-mission'));
  $('#mdl-mission').addEventListener('click', (e) => { if (e.target.id === 'mdl-mission') closeModal('#mdl-mission'); });
  $('#dk-stats').addEventListener('click', () => { renderHUD(); openModal('#mdl-stats'); });
  $('#stats-close').addEventListener('click', () => closeModal('#mdl-stats'));
  $('#dk-book').addEventListener('click', () => { renderEndingBook(); openModal('#mdl-book'); });
  $('#dk-letters').addEventListener('click', () => { if (state && ((state.counts.letters || 0) > 0 || (state.letterBox || []).length)) openLetters(); else toast('아직 받은 팬레터가 없어요. 퇴근길·팬미팅에서 팬들이 건네줘요!'); });

  // ---------- 모바일 가로 화면 ----------
  // 게임에 들어가면 세로 화면의 모바일은 가로로 돌리도록 안내한다 (타이틀은 그대로)
  const coarse = matchMedia('(pointer: coarse)');
  function wantLandscape() {
    if (!coarse.matches) return;
    const el = document.documentElement;
    try {
      const go = () => {}; // 화면 방향은 강제로 고정하지 않는다
      if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(go).catch(() => {}); else go();
    } catch (e) {}
  }
  $('#rot-skip').addEventListener('click', () => document.body.classList.add('rot-skip'));

  window.addEventListener('keydown', (e) => { if (e.code === 'KeyP' && !/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '') && !e.repeat) { e.preventDefault(); e.stopPropagation(); takeShot(); } }, true);

  // 엔딩을 많이 볼수록 못 본 엔딩의 힌트가 구체적으로
  const hintOf = (e, got) => (got >= 4 && e.hint3 ? e.hint3 : got >= 2 && e.hint2 ? e.hint2 : e.hint);
  const hintLv = (got) => (got >= 4 ? 3 : got >= 2 ? 2 : 1);
  function renderEndingBook() {
    const rec = loadEndings();
    const got = ENDINGS.filter((e) => rec[e.id]).length;
    $('#book-count').textContent = `${got} / ${ENDINGS.length}`;
    $('#book-list').innerHTML = ENDINGS.map((e) => {
      const r = rec[e.id];
      return r
        ? `<button class="card book ${e.true ? 'star' : ''}" data-end="${e.id}">
             <span class="bno">ENDING ${e.no}</span><span class="cn">${esc(e.title)}</span>
             <span class="cd">${esc(r.name)} · ${esc(r.date)} · 자세히 ▶</span></button>`
        : `<button class="card book locked" data-end="${e.id}"><span class="bno">ENDING ${e.no} · 힌트 Lv.${hintLv(got)}</span><span class="cn">???</span><span class="cd">${esc(hintOf(e, got))}</span></button>`;
    }).join('');
  }
  // ---------- 출연작 도감 ----------
  const THEME_COL = { noir: '#3f2a5e', gat: '#7a4a3a', crown: '#b8862b', epic: '#b02a40', show: '#e9476d', romance: '#ff8fab', fantasy: '#7c6cd6', drama: '#5a8fbf' };
  function renderDex() {
    const d = ShowDex.load(), got = SHOWS.filter((x) => d[x.id]).length;
    $('#dex-count').textContent = `${got} / ${SHOWS.length}`;
    $('#dex-list').innerHTML = ['large', 'mid', 'small'].map((z) => {
      const list = SHOWS.filter((x) => x.size === z), n = list.filter((x) => d[x.id]).length;
      return `<h4>${SIZES[z].name} ${n} / ${list.length}</h4><div class="dex-grid">${list.map((x) => {
        const r = d[x.id];
        return r ? `<div class="dex ${r.n >= 3 ? 'rep' : ''}" data-dex="${x.id}" role="button" tabindex="0" title="${esc(x.genre)}" style="--pc:${THEME_COL[showTheme(x)]}"><i></i><span><b>〈${esc(x.title)}〉</b><small>${ROLES[r.role].name} · ${r.n}번${r.n >= 3 ? ' · 대표작' : ''}</small></span></div>`
          : `<div class="dex no" data-dex="${x.id}" role="button" tabindex="0"><i></i><span><b>???</b><small>${esc(x.genre)}</small></span></div>`;
      }).join('')}</div>`;
    }).join('');
  }
  function openDexInfo(id) {
    const x = SHOW_BY_ID[id]; if (!x) return;
    const r = ShowDex.load()[id], body = $('#info-body'); body.innerHTML = '';
    const cv = document.createElement('canvas'); cv.className = 'info-scene'; cv.width = SCENE_W; cv.height = SCENE_H;
    const g = cv.getContext('2d'); g.drawImage(showPoster(id), 0, 0);
    if (!r) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(40,28,60,.92)'; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; }
    // 줄거리로 그린 포스터 (무대 그림 옆): 배경 그림 + 제목
    const pc = document.createElement('div'); pc.className = 'poster-card' + (r ? '' : ' locked');
    const pv = document.createElement('canvas'); pv.width = Posters.W; pv.height = Posters.H; pv.getContext('2d').drawImage(Posters.draw(id), 0, 0);
    pc.append(pv); const pt = document.createElement('div'); pt.className = 'poster-title'; pt.textContent = r ? x.title : '???'; pc.append(pt);
    const vis = document.createElement('div'); vis.className = 'dex-vis'; vis.append(cv, pc);
    const left = document.createElement('div'); left.className = 'dex-left'; left.append(vis); body.append(left);
    const d = document.createElement('div');
    const meta = `<span>${esc(SIZES[x.size].name)}</span><span>${esc(x.genre)}</span><span>${x.seasons * 6}개월 공연</span>`;
    if (r) {
      const runs = (r.runs || []).slice().reverse().map((u) => `<li><b>${esc(u.name)}</b> · ${esc(u.from || '')}${u.to && u.to !== u.from ? ` ~ ${esc(u.to)}` : u.to ? '' : ' ~ 공연 중'} · ${esc(ROLES[u.role] ? ROLES[u.role].name : '')}${u.debut ? ' · 데뷔작' : ''}
        ${u.ev && u.ev.length ? `<ul class="dex-ev">${u.ev.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}</li>`).join('');
      d.innerHTML = `<div class="info-meta">${r.n >= 3 ? '<span>★ 대표작</span>' : ''}${meta}<span>최고 배역 ${esc(ROLES[r.role].name)}</span><span>${r.n}번 출연</span></div>
        <p class="info-text">${esc(x.synopsis)}</p>
        ${runs ? `<h4 class="dex-h">출연 기록</h4><ul class="dex-runs">${runs}</ul>` : '<p class="card-help">출연 기간은 최근에 출연한 무대부터 기록돼요.</p>'}`;
    } else {
      d.innerHTML = `<div class="info-meta">${meta}</div>
        <p class="info-text">아직 출연하지 않은 작품이에요. 작품 제안이 오면 도전해 보세요!</p>`;
    }
    const mt = d.querySelector('.info-meta'); if (mt) left.append(mt); // 태그는 그림 밑에
    d.className = 'dex-right'; body.append(d);
    $('#info-go').hidden = true; infoEnd = null;
    openInfo();
  }
  $('#dex-list').addEventListener('click', (e) => { const b = e.target.closest('[data-dex]'); if (b) openDexInfo(b.dataset.dex); });
  // 출연작 도감은 업적 도감 창의 두 번째 탭
  function achTab(t) {
    document.querySelectorAll('#mdl-ach .btab').forEach((b) => b.classList.toggle('on', b.dataset.btab === t));
    $('#ach-wrap').hidden = t !== 'ach'; $('#dex-wrap').hidden = t !== 'dex'; $('#set-wrap').hidden = t !== 'set';
    if (t === 'dex') renderDex();
    if (t === 'set') renderSets();
  }
  $('#mdl-ach .book-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-btab]'); if (b) achTab(b.dataset.btab); }); // 도움말 탭과 섞이지 않게 이 창의 탭으로 지정
  $('#btn-book').addEventListener('click', () => { renderEndingBook(); openModal('#mdl-book'); });
  $('#end-book').addEventListener('click', () => { renderEndingBook(); openModal('#mdl-book'); });
  $('#book-close').addEventListener('click', () => closeModal('#mdl-book'));
  $('#book-list').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-end]'); if (b) openEndingInfo(b.dataset.end);
  });

  // ---------- 도감 상세 창 ----------
  // 엔딩 장면을 한 장 그려 둔다 (못 본 엔딩은 실루엣)
  function endingThumb(e, look, locked) {
    const cv = document.createElement('canvas'), sc = new ActivityScene(cv);
    const saved = Object.assign({}, BUNNY_LOOK);
    Object.assign(BUNNY_LOOK, { glasses: true, fur: (look && look.fur) || 'white', ear: (look && look.ear) || 'up', tie: (look && look.tie) || 'red' });
    try { sc.play(e.scene); for (let i = 0; i < 6; i++) sc.update(0.1); sc.draw(); } catch (err) {}
    Object.assign(BUNNY_LOOK, saved);
    if (locked) { const g = sc.ctx; g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(40,28,60,.95)'; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#fff'; g.font = '400 28px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', cv.width / 2, cv.height / 2 - 8); }
    cv.className = 'info-scene'; return cv;
  }
  let infoEnd = null;
  function openInfo() { $('#mdl-info').hidden = false; syncShotBtn(); }
  function closeInfo() { $('#mdl-info').hidden = true; infoEnd = null; syncShotBtn(); }
  function openEndingInfo(id) {
    const e = ENDING_BY_ID[id], r = loadEndings()[id];
    const gotN = ENDINGS.filter((x) => loadEndings()[x.id]).length;
    const body = $('#info-body'); body.innerHTML = '';
    body.append(endingThumb(e, r && r.sum && r.sum.look, !r));
    const d = document.createElement('div');
    if (r) {
      const sum = r.sum || {};
      d.innerHTML = `<div class="info-no">ENDING ${e.no} / ${ENDINGS.length}${e.true ? ' · ★ 트루 엔딩' : ''}</div>
        <h3 class="info-title ${e.true ? 'star' : ''}">${esc(e.title)}</h3>
        <div class="info-meta"><span>주인공 ${esc(r.name)}</span><span>${esc(r.date)}</span><span>${r.count || 1}번 봤어요</span>
          ${sum.fans != null ? `<span>팬 ${fmtFans(sum.fans)}명</span>` : ''}${sum.awards != null ? `<span>수상 ${sum.awards}회</span>` : ''}</div>
        <p class="info-text">${esc(e.story(r.name, r.big, null)[0])}</p>
        ${r.note ? `<div class="info-note">“${esc(r.note)}”</div>` : ''}`;
      infoEnd = { id, name: r.name, big: !!r.big };
    } else {
      d.innerHTML = `<div class="info-no">ENDING ${e.no} / ${ENDINGS.length}</div><h3 class="info-title">???</h3>
        <p class="info-text">아직 보지 못한 엔딩이에요.</p><div class="info-tip">💡 힌트 Lv.${hintLv(gotN)} · ${esc(hintOf(e, gotN))}</div>
        ${hintLv(gotN) < 3 ? `<p class="card-help">엔딩을 ${hintLv(gotN) === 1 ? 2 : 4}개 보면 힌트가 더 자세해져요.</p>` : ''}`;
    }
    body.append(d);
    $('#info-go').hidden = !r || document.body.classList.contains('at-home'); // 게임 중에는 다시 보기 X (진행 화면을 벗어나지 않게)
    openInfo();
  }
  function openAchInfo(id) {
    const a = Ach.LIST.find((x) => x.id === id); if (!a) return;
    const d = Ach.load(), got = d.got[a.id];
    let progress = '';
    if (!got && a.prog) {
      try {
        const [cur, goal, label, global] = a.prog(state || { contracts: [], counts: {}, flags: {} }, d.c, loadEndings());
        if (global || state) {
          const v = Math.min(cur || 0, goal), pct = Math.round(v / goal * 100);
          progress = `<div class="info-bar"><i style="width:${pct}%"></i></div><div class="info-bar-t">${global ? '' : '이번 회차 · '}${esc(label)} ${goal >= 1000 ? fmtFans(cur || 0) : cur || 0} / ${goal >= 1000 ? fmtFans(goal) : goal}</div>`;
        } else progress = '<div class="info-bar-t">게임을 진행하면 여기서 진행도를 볼 수 있어요.</div>';
      } catch (e) {}
    }
    $('#info-body').innerHTML = `<div class="info-ach ${got ? '' : 'locked'}"><img src="${iconURL(a.icon, 6)}" alt="">
        <div><div class="info-no">${got ? '달성한 업적' : '아직 달성하지 못했어요'}</div><h3 class="info-title">${got ? esc(a.name) : '???'}</h3></div></div>
      <p class="info-text">${esc(a.desc)}</p>
      ${got ? `<div class="info-meta"><span>🏆 ${esc(got)} 달성</span>${d.at && d.at[a.id] ? `<span>🎭 ${esc(d.at[a.id])}</span>` : ''}</div>` : progress}
      ${ACH_REWARD[a.id] ? `<div class="info-rw ${got ? 'got' : ''}"><img src="${outfitThumb(ACH_REWARD[a.id], 3)}" alt=""><span><small>${got ? '받은 상품 · 의상실에서 입어 봐요' : '달성하면 받는 상품'}</small><b>${esc(SPECIAL_NAME[ACH_REWARD[a.id]])}</b></span></div>` : ''}
      ${!got && a.tip ? `<div class="info-tip">💡 비비의 팁 · ${esc(a.tip)}</div>` : ''}`;
    $('#info-go').hidden = true; infoEnd = null;
    openInfo();
  }
  $('#info-close').addEventListener('click', closeInfo);
  $('#mdl-info').addEventListener('click', (ev) => { if (ev.target.id === 'mdl-info') closeInfo(); });
  $('#info-go').addEventListener('click', () => { const t = infoEnd; closeInfo(); closeModal('#mdl-book'); if (t) showEnding(t); });
  window.addEventListener('keydown', (ev) => { if (ev.code === 'Escape' && !$('#mdl-info').hidden) { ev.stopImmediatePropagation(); closeInfo(); } }, true);
  $('#end-title').addEventListener('click', () => { BUNNY_LOOK.glasses = false; goTitle(); });

  // =========================================================
  // 모달 / 메뉴
  // =========================================================
  // 메뉴형 창이 열려 있으면 스샷 버튼을 숨긴다 (장면이 보이는 창은 예외)
  const SHOT_OK = ['#mdl-shop', '#mdl-card'];
  const syncShotBtn = () => document.body.classList.toggle('menu-open', [...document.querySelectorAll('.modal')].some((m) => !m.hidden && !SHOT_OK.includes('#' + m.id) && !['ovl-run', 'ovl-mini', 'mdl-friend'].includes(m.id)));
  // 진행·미니게임·비비 창이 떠 있을 땐 떠 있는 스샷 버튼을 보여 준다 (방 화면에선 독의 스크린샷 버튼)
  { const OV = ['#ovl-run', '#ovl-mini', '#mdl-friend'].map((q) => $(q));
    const syncOv = () => document.body.classList.toggle('ovl-on', OV.some((m) => !m.hidden));
    const mo = new MutationObserver(syncOv); OV.forEach((m) => mo.observe(m, { attributes: true, attributeFilter: ['hidden'] })); }
  function openModal(sel) { $(sel).hidden = false; keyHandler = (e) => { if (e.code === 'Escape') closeModal(sel); }; syncShotBtn(); }
  function closeModal(sel) { $(sel).hidden = true; keyHandler = null; syncShotBtn(); }

  // ---------- 숫자·아이콘 칩 설명: PC는 마우스를 올리면, 폰은 꾹 누르면 "체력 8 감소"처럼 ----------
  {
    const chipOf = (t) => { const img = t && t.closest && (t.matches('img.si') ? t : t.querySelector && t.querySelector(':scope > img.si')); if (!img) return null; const el = img.closest('span, i, b, button, div'); return el && el.textContent.trim().length <= 16 ? el : null; };
    const explain = (el) => {
      const name = el.querySelector('img.si').alt || '', num = el.textContent.replace(/[▲▼→]/g, ' ').trim();
      const m = num.match(/^([+-]?)([\d,]+(?:~[+-]?[\d,]+)?)\s*(?:→\s*([\d,]+))?/);
      if (!m) return name;
      if (m[3] != null) return `${name} ${m[2]} → ${m[3]} (예상)`;
      const neg = m[1] === '-', bad = name === '스트레스' ? !neg : neg;
      return `${name} ${m[2].replace(/^[+-]/, '')} ${neg ? '감소' : '증가'}${bad ? ' (조심)' : ''}`;
    };
    document.addEventListener('mouseover', (e) => { const el = chipOf(e.target.closest('span, i, b, div, button') || e.target); if (el && !el.dataset.tipDone) { el.title = explain(el); el.dataset.tipDone = 1; } });
    let tipT = 0, tipEl = null, eat = false;
    const hide = () => { clearTimeout(tipT); if (tipEl) { tipEl.remove(); tipEl = null; } };
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return; hide();
      const el = chipOf(e.target.closest('span, i, b, div') || e.target); if (!el) return;
      tipT = setTimeout(() => {
        const r = el.getBoundingClientRect(); tipEl = document.createElement('div'); tipEl.className = 'chip-tip'; tipEl.textContent = explain(el);
        document.body.append(tipEl); const w = tipEl.offsetWidth;
        tipEl.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; tipEl.style.top = Math.max(6, r.top - tipEl.offsetHeight - 6) + 'px';
        eat = true; // 꾹 눌러 설명을 봤으면 손을 뗄 때 버튼이 눌리지 않게
      }, 450);
    }, true);
    for (const t of ['pointerup', 'pointercancel', 'scroll']) document.addEventListener(t, () => { clearTimeout(tipT); if (tipEl) setTimeout(hide, 1200); if (eat) setTimeout(() => { eat = false; }, 350); }, true);
    document.addEventListener('click', (e) => { if (eat && e.isTrusted) { eat = false; e.preventDefault(); e.stopPropagation(); } }, true); // 꾹 누른 손을 뗄 때의 클릭 한 번만 막는다
  }

  // ---------- 빨간 점의 뜻: 마우스를 올리면 무엇이 새로 생겼는지 ----------
  {
    const DOT_MSG = { 'dk-mission': '새 반기 목표가 생겼어요', 'btn-talk': '비비에게 새로 들을 이야기가 있어요', 'btn-closet': '새 의상이 생겼어요', 'dk-ach': '새 업적을 달성했어요', 'dk-letters': '새 팬레터가 왔어요', 'btn-shop': '새 소식이 있어요' };
    for (const [id, msg] of Object.entries(DOT_MSG)) {
      const el = document.getElementById(id); if (!el) continue;
      const sync = () => { const base = (el.title || '').replace(` · ${msg}`, ''); const t = el.classList.contains('dot') ? `${base} · ${msg}` : base; if (el.title !== t) el.title = t; };
      new MutationObserver(sync).observe(el, { attributes: true, attributeFilter: ['class'] }); sync();
    }
  }

  // ---------- 폰 '뒤로' 버튼: 페이지를 떠나지 않고 맨 위 창을 닫는다 ----------
  {
    const NOT = new Set(['ovl-run', 'ovl-mini', 'ovl-pro', 'mdl-debut']); // 진행 중인 장면은 뒤로로 닫지 않음
    const arm = () => { try { history.pushState({ bunnyBack: 1 }, ''); } catch (e) {} };
    const topModal = () => [...document.querySelectorAll('.modal')].filter((m) => !m.hidden && !NOT.has(m.id))
      .sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0) || (a.compareDocumentPosition(b) & 4 ? -1 : 1)).pop();
    addEventListener('popstate', () => {
      const m = topModal();
      if (m) { const x = m.querySelector('.wb-x') || m.querySelector('.dup-close'); if (x) x.click(); else m.hidden = true; syncShotBtn(); }
      else if (!$('#off-detail').hidden) $('#off-detail').hidden = true;
      if (document.body.classList.contains('in-game') || m) arm(); // 게임 중엔 뒤로 눌러도 게임을 벗어나지 않게
    });
    arm();
  }

  // ---------- 업적 ----------
  const achQ = [];
  function achCheck(opts) {
    for (const a of Ach.check(state, opts || {})) achQ.push(a);
    if (achQ.length && !achCheck.busy) achNext();
  }
  function achNext() {
    const a = achQ.shift(), el = $('#ach-pop');
    if (state) syncDots();
    if (!a) { achCheck.busy = false; el.hidden = true; return; }
    achCheck.busy = true;
    el.innerHTML = `<img src="${iconURL(a.icon, 3)}" alt=""><span><small>업적 달성!</small>${esc(a.name)}</span>`;
    { // 게임 중이면 기본 게임 영역(방 화면) 위쪽 가운데 기준
      const st = $('#home-stage'), r = document.body.classList.contains('in-game') && st && st.offsetParent ? st.getBoundingClientRect() : null;
      Object.assign(el.style, r && r.width ? { left: (r.left + r.width / 2) + 'px', top: (r.top + Math.max(8, r.height * 0.03)) + 'px', maxWidth: (r.width - 24) + 'px' } : { left: '', top: '', maxWidth: '' });
    }
    el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
    try { MiniGames.SFX.init(); [1047, 1319, 1568].forEach((f, i) => setTimeout(() => MiniGames.SFX.tone(f, 0.1, 'square', 0.03), i * 80)); } catch (e) {}
    setTimeout(achNext, 2600);
  }
  function renderAch() {
    achTab('ach'); renderSets(); $('#dex-count').textContent = `${SHOWS.filter((x) => ShowDex.load()[x.id]).length} / ${SHOWS.length}`;
    const d = Ach.load();
    $('#ach-count').textContent = `${Object.keys(d.got).length} / ${Ach.LIST.length}`;
    $('#ach-list').innerHTML = Ach.LIST.map((a) => {
      const got = d.got[a.id];
      const rw = ACH_REWARD[a.id];
      return `<button class="card ach ${got ? 'got' : 'locked'}${rw ? ' has-rw' : ''}" data-ach="${a.id}">${rw ? `<span class="ach-rw" title="상품: ${esc(SPECIAL_NAME[rw])}"><img src="${outfitThumb(rw)}" alt=""><small>상품</small></span>` : ''}<img src="${iconURL(a.icon)}" alt=""><span class="cn">${got ? esc(a.name) : '???'}${got && achNewIds.has(a.id) ? ' <i class="newb">NEW</i>' : ''}</span><span class="cd">${esc(a.desc)}${got ? ` · ${esc(got)}` : ''}</span>${got && d.at && d.at[a.id] ? `<span class="cd ach-at">🎭 ${esc(d.at[a.id])}</span>` : ''}</button>`;
    }).join('');
  }
  $('#ach-list').addEventListener('click', (ev) => { const b = ev.target.closest('[data-ach]'); if (b) openAchInfo(b.dataset.ach); });
  $('#btn-ach').addEventListener('click', () => { renderAch(); openModal('#mdl-ach'); });
  $('#dk-ach').addEventListener('click', () => { try { achNewIds = new Set(Object.keys(Ach.load().got).filter((id) => !JSON.parse(localStorage.getItem('bunnystar-ach-seen-ids') || '[]').includes(id))); localStorage.setItem('bunnystar-ach-seen-ids', JSON.stringify(Object.keys(Ach.load().got))); localStorage.setItem(achSeenKey, Object.keys(Ach.load().got).length); } catch (e) {} $('#dk-ach').classList.remove('dot'); renderAch(); openModal('#mdl-ach'); });
  $('#ach-close').addEventListener('click', () => closeModal('#mdl-ach'));

  // 알림: 한 모양 — 게임 중엔 토끼 방 화면 가운데, 그 밖에선 화면 가운데 큰 카드. 여러 개면 차례로 (누르면 바로 다음)
  // (예전엔 창이 열려 있으면 위쪽 작은 알림이었는데, 창 제목줄을 가려서 한 모양으로 합쳤다)
  const anyWindowOpen = () => [...document.querySelectorAll('.modal')].some((m) => !m.hidden);
  // 타이틀에서 연 창도 게임 중과 같은 16:9 큰 창으로 (작은 창 · 작은 글자 대신)
  const syncTitleWin = () => {
    const b = document.body, on = b.classList.contains('at-title') && anyWindowOpen();
    if (on) { if (!b.classList.contains('title-win') || !b.classList.contains('in-game')) b.classList.add('title-win', 'in-game'); } // 이미 있으면 건드리지 않기 (class 감시가 무한 반복되지 않게)
    else if (b.classList.contains('title-win')) { b.classList.remove('title-win'); if (b.classList.contains('at-title')) b.classList.remove('in-game'); }
  };
  new MutationObserver(syncTitleWin).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(syncTitleWin).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  const toastQ = [];
  function toast(t, ms = 1800) {
    const el = $('#toast');
    if (!el.hidden) { if (!toastQ.some((q) => q[0] === t) && el.textContent !== t) toastQ.push([t, ms]); return; }
    showToast(t, ms);
  }
  function showToast(t, ms) {
    const el = $('#toast'), st = $('#home-stage'), onStage = document.body.classList.contains('in-game') && st && st.offsetParent;
    const r = onStage ? st.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    const fs = onStage ? Math.max(15, Math.round(r.height * 0.05)) : Math.max(15, Math.min(22, Math.round(r.height * 0.04)));
    el.textContent = t; el.hidden = false; el.classList.add('big');
    Object.assign(el.style, { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height * 0.45) + 'px', maxWidth: Math.max(160, r.width * 0.72) + 'px', fontSize: fs + 'px' });
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    ms = Math.max(ms, anyWindowOpen() ? 2000 : 2600);
    clearTimeout(toast._t); toast._t = setTimeout(nextToast, ms);
  }
  function nextToast() {
    const el = $('#toast'); el.hidden = true; el.classList.remove('big');
    const n = toastQ.shift(); if (n) setTimeout(() => showToast(n[0], n[1]), 180);
  }
  $('#toast').addEventListener('click', () => { clearTimeout(toast._t); nextToast(); });


  // =========================================================
  // 친구 토끼 '비비'네 놀러 가기 (대화)
  // =========================================================
  const fr = { queue: [], typing: 0, full: '', timers: [] };
  {
    const c = document.createElement('canvas'); c.width = 12; c.height = 14;
    const g = c.getContext('2d'); g.drawImage(getFriendFrame('idle0'), 3, 2, 12, 14, 0, 0, 12, 14);
    $('#fr-ico').src = c.toDataURL();
  }
  function frRenderOpts() {
    const busy = fr.queue.length > 0 || fr.typing;
    $('#fr-opts').innerHTML = Friend.TOPICS.map((t) => `<button class="btn ask" data-topic="${t.id}" ${busy ? 'disabled' : ''}>${esc(t.label)}</button>`).join(''); // 닫기는 창 위쪽 X 버튼으로
  }
  function frType(page) {
    const el = $('#fr-line');
    fr.full = page.t; el.textContent = ''; el.classList.add('typing');
    clearInterval(fr.typing);
    let i = 0;
    fr.typing = setInterval(() => {
      i += 1; el.textContent = fr.full.slice(0, i);
      if (i >= fr.full.length) frDoneTyping();
    }, 28 * speedK());
    friendScene.friendPose = [page.pose || 'act0', 'idle0'];
    friendScene.friendTalk = Math.min(3.2, 0.6 + page.t.length * 0.03);
    if (page.pose === 'cheer' || page.pose === 'wave') friendScene.particles.icon('heart', 156, SCENE_FLOOR - 36, '#c9b8f4');
    if (page.pose === 'emoAngry') friendScene.particles.icon('drop', 162, SCENE_FLOOR - 32, '#8be9fd');
    $('#fr-more').hidden = true;
    frRenderOpts();
  }
  function frDoneTyping() {
    clearInterval(fr.typing); fr.typing = 0;
    $('#fr-line').textContent = fr.full; $('#fr-line').classList.remove('typing');
    $('#fr-more').hidden = fr.queue.length === 0;
    frRenderOpts();
  }
  function frAdvance() {
    if (fr.typing) { frDoneTyping(); return; }
    if (fr.queue.length) frType(fr.queue.shift());
  }
  function frSay(pages) { fr.queue = pages.slice(1); frType(pages[0]); }
  function ttokki() { return state.ttokki || (state.ttokki = { aff: 0, seen: -1 }); }
  // 비비 창: 아래 닫기 버튼이 빠진 만큼 무대 그림을 창 높이까지 키운다 (오른쪽 대화 칸은 최소 260px)
  function fitFriendStage() {
    const m = $('#mdl-friend'), P = m.querySelector('.panel'), f = P.querySelector(':scope > .frame'), w = P.querySelector(':scope > .wcol'), op = $('#fr-opts');
    if (!f) return; f.style.width = '';
    // 대화 버튼은 일단 오른쪽 칸으로 되돌려 놓고 잰다
    if (w && op.parentElement !== w) { w.append(op); } P.classList.remove('fr-under');
    if (m.hidden || !w || !P.classList.contains('colwrap') || !document.body.classList.contains('in-game')) return;
    const cv = f.querySelector('canvas'), cs = getComputedStyle(P);
    const exH = f.offsetHeight - cv.offsetHeight, exW = f.offsetWidth - cv.offsetWidth;
    const availH = w.offsetHeight + (parseFloat(getComputedStyle(w).marginTop) || 0);
    const contentW = P.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - (parseFloat(cs.columnGap) || 0);
    const want = Math.min((availH - exH) * 224 / 126 + exW, contentW - 260);
    if (want > f.offsetWidth) f.style.width = Math.floor(want) + 'px';
    // 넓은 화면(PC 등): 무대 아래 빈 칸에 대화 버튼 6개가 3×2로 들어가면 그리로 옮기고, 오른쪽 칸은 비비 대사만
    const oc = getComputedStyle(op), rowH = parseFloat(oc.gridAutoRows) || 36, gap = parseFloat(oc.rowGap) || 6, needH = rowH * 2 + gap + 10;
    if (availH - f.offsetHeight >= needH) { P.classList.add('fr-under'); P.insertBefore(op, w); }
  }
  addEventListener('resize', () => requestAnimationFrame(fitFriendStage));
  function openFriend(tutorialPages) {
    Bgm.play('lab');
    const tk = ttokki();
    if (tk.seen !== state.idx) { tk.seen = state.idx; tk.aff = Math.min(10, tk.aff + 1); save(); achCheck(); } // 반기마다 첫 방문 = 친밀도 +1
    $('#btn-talk').classList.remove('dot');
    if (state.offerIdx !== state.idx) { state.offers = makeOffers(); state.offerIdx = state.idx; state.offerDone = -1; save(); }
    friendScene.play('study'); friendScene.visible = true; friendScene.friendTalk = 0; friendScene.bunny.costume = myCostume(); friendScene.bunny.prop = propFor(myCostume());
    roomScene.visible = false;
    fr.queue = []; $('#fr-line').textContent = '똑똑…'; $('#fr-more').hidden = true;
    $('#fr-opts').innerHTML = '';
    $('#mdl-friend').hidden = false; fitFriendStage(); requestAnimationFrame(fitFriendStage);
    keyHandler = (e) => {
      if (e.code === 'Escape') { closeFriend(); return; }
      if (e.code === 'Space' || e.code === 'Enter') { if (fr.typing || fr.queue.length) { e.preventDefault(); frAdvance(); } else return false; }
    };
    fr.timers.push(setTimeout(() => frSay(Array.isArray(tutorialPages) ? tutorialPages : [Friend.greet(state)]), 1700));
  }
  function closeFriend() {
    fr.timers.forEach(clearTimeout); fr.timers = [];
    clearInterval(fr.typing); fr.typing = 0; fr.queue = [];
    $('#mdl-friend').hidden = true; keyHandler = null;
    friendScene.visible = false; roomScene.visible = true; Bgm.play('room');
    say(pick(['비비 말은 차갑지만… 늘 맞는 말이야.', '숫자로 혼났다… 그래도 힘이 나!', '비비 덕분에 머리가 맑아졌어!', '다음엔 당근 케이크 사 가야지.']), 3.5);
    if (!coachDone()) setTimeout(() => runCoach(), 400); // 첫 튜토리얼 뒤 아이콘 안내
  }

  // 게임 중 전체화면 창은 '가로 화면 폰' 크기(높이 약 430)로 짜고, 큰 화면에선 통째로 확대한다
  { const fit = () => document.body.style.setProperty('--mz', Math.max(1, Math.min(2.2, Math.min(vpH() / 430, vpW() / 760))).toFixed(3));
    fit(); addEventListener('resize', fit); }

  // ---------- 미니게임 버튼 양옆 배치 (게임 중 + 가로 화면) ----------
  { const pad = $('#mini-pad'), panel = $('#ovl-mini > .panel'), land = matchMedia('(orientation: landscape), (orientation: portrait) and (pointer: coarse)');
    const layout = () => {
      const on = document.body.classList.contains('in-game'); // 미니게임은 화면 모양과 상관없이 같은 16:9 창 + 양옆 버튼
      document.body.classList.toggle('mini-split', on);
      const btns = [...pad.children];
      if (!on) { btns.forEach((b) => { b.style.gridColumn = b.style.gridRow = ''; }); panel.style.alignContent = panel.style.padding = ''; const hd = panel.querySelector(':scope > .run-head'); if (hd) hd.style.removeProperty('margin-bottom'); return; }
      // 방 화면처럼: 위 막대 + [왼쪽 버튼 | 무대 | 오른쪽 버튼]. 버튼은 모두 같은 높이, 개수가 적은 쪽은 가운데 정렬
      const n = btns.length, left = n <= 1 ? 0 : Math.ceil(n / 2), right = n - left;
      const M = Math.max(2, left, right), R = M * 2; // 반 칸 단위 줄 수 (버튼 1개 = 2줄)
      // 창 크기(줌 전 CSS px)로 직접 계산: u = 창 높이의 1%
      if (!panel.clientHeight || $('#ovl-mini').hidden) { requestAnimationFrame(() => { if (!$('#ovl-mini').hidden) layout(); }); return; } // 창이 보인 뒤에 잰다
      const cw = panel.clientWidth, ch = panel.clientHeight, u = ch / 100;
      const side = n ? 24 * u : 0, gap = n ? 2 * u : 0, padX = 2.2 * u;
      const PT = 14, head = panel.querySelector(':scope > .run-head'), hh = head ? head.offsetHeight : 0;
      const noHead = !hh; // 상단바 없음: 점수·버튼은 무대 위 모서리에 겹쳐 있다
      const sw = Math.max(50, Math.min(cw - 2 * padX - 2 * side - 2 * gap, (ch - (noHead ? 6 : 15) * u) * 224 / 126, (ch - PT - hh - 6 * u) * 224 / 126)), sh = sw * 126 / 224;
      panel.style.setProperty('--sw', sw + 'px'); panel.style.setProperty('--sh', sh + 'px');
      panel.style.gridTemplateColumns = n ? `minmax(${side}px, ${30 * u}px) ${sw}px minmax(${side}px, ${30 * u}px)` : `0 ${sw}px 0`;
      panel.style.columnGap = gap + 'px';
      // 위 막대는 다른 창과 같은 높이(위 여백 14px)에 고정하고, 무대는 남는 공간 가운데에
      panel.style.padding = `${noHead ? Math.max(3 * u, (ch - sh) / 2) : PT}px ${padX}px 0`; panel.style.alignContent = 'start';
      if (head) head.style.setProperty('margin-bottom', Math.max(2 * u, (ch - PT - hh - sh) / 2) + 'px', 'important');
      panel.style.gridTemplateRows = `auto repeat(${R}, ${sh / R}px)`;
      const st = panel.querySelector(':scope > .frame'); if (st) st.style.gridRow = `2 / span ${R}`;
      const solo = left === 1 && right === 1 && !btns.some((b) => (b.dataset.id || '').startsWith('__')); // 양쪽에 버튼 하나씩(탭댄스·음정): 세로로 꽉 차게
      btns.forEach((b, i) => {
        const L = i < left, j = L ? i : i - left, cnt = L ? left : right;
        b.style.gridColumn = L ? '1' : '3'; b.style.gridRow = solo ? `2 / span ${R}` : `${2 + (M - cnt) + j * 2} / span 2`;
      });
    };
    new MutationObserver(layout).observe(pad, { childList: true });
    land.addEventListener ? land.addEventListener('change', layout) : land.addListener(layout);
    new MutationObserver(layout).observe($('#ovl-mini'), { attributes: true, attributeFilter: ['hidden'] });
    addEventListener('resize', () => { if (!$('#ovl-mini').hidden) layout(); }); }

  // ---------- 가로 스와이프 목록: 넘길 내용이 남은 쪽에 떠 있는 화살표 ----------
  function swipeArrows(sel) {
    const arrows = {};
    const host = () => { const el = $(sel); return el && el.offsetParent; };
    const make = (dir) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'swipe-arrow ' + dir; b.setAttribute('aria-label', dir === 'prev' ? '이전' : '다음');
      b.innerHTML = '<span aria-hidden="true"></span>';
      b.addEventListener('click', (e) => { e.stopPropagation(); const el = $(sel); const card = el.querySelector(':scope > :not([hidden])');
        const step = card ? card.getBoundingClientRect && (card.offsetWidth + 12) : el.clientWidth * 0.8;
        el.scrollBy({ left: dir === 'prev' ? -step : step, behavior: 'smooth' }); });
      return b;
    };
    const sync = () => {
      const el = $(sel); if (!el) return;
      // 스케줄 활동 목록은 지금 보이는 분류 칸만
      const box = el.matches('#sch-acts') ? el.querySelector('.sch-pane:not([hidden])') : el;
      for (const dir of ['prev', 'next']) {
        if (!arrows[dir]) arrows[dir] = make(dir);
        const a = arrows[dir], par = box && box.offsetParent;
        if (!box || !par || getComputedStyle(box).overflowX === 'visible' || box.scrollWidth <= box.clientWidth + 4) { if (!a.hidden) a.hidden = true; continue; }
        if (a.parentNode !== par) par.append(a);
        const more = dir === 'prev' ? box.scrollLeft > 4 : box.scrollLeft + box.clientWidth < box.scrollWidth - 4;
        if (a.hidden !== !more) a.hidden = !more;
        // 창이 zoom으로 확대돼 있어도 맞도록 실제 화면 위치로 잰다 (목록 가장자리 안쪽에 붙임)
        const br = box.getBoundingClientRect(), pr = par.getBoundingClientRect(), z = (pr.width / par.offsetWidth) || 1;
        const t = Math.round((br.top + br.height / 2 - pr.top) / z + par.scrollTop) + 'px';
        const l = Math.round((dir === 'prev' ? br.left + 2 - pr.left : br.right - 2 - pr.left) / z + par.scrollLeft) + 'px';
        if (a.style.top !== t) a.style.top = t; if (a.style.left !== l) a.style.left = l;
        a.onclick = null; a._box = box;
      }
    };
    const el0 = () => $(sel);
    document.addEventListener('scroll', (e) => { const el = el0(); if (el && (e.target === el || el.contains(e.target))) sync(); }, true);
    addEventListener('resize', sync);
    let queued = false;
    new MutationObserver((ms) => { if (queued || ms.every((m) => m.target.closest && m.target.closest('.swipe-arrow'))) return; queued = true; requestAnimationFrame(() => { queued = false; sync(); }); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    // 화살표가 누를 때 실제로 넘길 목록 (스케줄은 지금 보이는 분류 칸)
    for (const dir of ['prev', 'next']) {
      arrows[dir] = make(dir);
      arrows[dir].addEventListener('click', (e) => { e.stopImmediatePropagation(); }, true);
    }
    const realScroll = (dir) => { const el = $(sel); const box = el.matches('#sch-acts') ? el.querySelector('.sch-pane:not([hidden])') : el; if (!box) return;
      const card = box.querySelector(':scope > *'); const step = card ? card.offsetWidth + 10 : box.clientWidth * 0.8;
      box.scrollBy({ left: dir === 'prev' ? -step : step, behavior: 'smooth' }); setTimeout(sync, 350); };
    for (const dir of ['prev', 'next']) { const old = arrows[dir]; const b = old.cloneNode(true); b.addEventListener('click', (e) => { e.stopPropagation(); realScroll(dir); }); arrows[dir] = b; }
    sync();
  }
  ['#off-list', '#debut-list', '#sch-acts'].forEach(swipeArrows);
  // ---------- 돌린 화면의 슬라이더(볼륨): 화면 방향 대신 게임 방향으로 값 계산 ----------
  { let rng = null;
    const setV = (el, e) => { const r = localRect(el), pt = localPoint(e.clientX, e.clientY), k = Math.max(0, Math.min(1, (pt.x - r.left) / r.width));
      const min = +el.min || 0, max = +el.max || 100, step = +el.step || 1, v = Math.round((min + k * (max - min)) / step) * step;
      if (+el.value !== v) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } };
    document.addEventListener('pointerdown', (e) => { if (!isRot() || !e.target.matches || !e.target.matches('input[type=range]')) return; e.preventDefault(); rng = e.target; setV(rng, e); try { rng.setPointerCapture(e.pointerId); } catch (er) {} }, true);
    document.addEventListener('pointermove', (e) => { if (rng) { e.preventDefault(); setV(rng, e); } }, true);
    const done = () => { if (rng) { rng.dispatchEvent(new Event('change', { bubbles: true })); rng = null; } };
    document.addEventListener('pointerup', done, true); document.addEventListener('pointercancel', done, true); }

  // ---------- 끌어서 스크롤 (직접 처리) ----------
  // · 가로 목록(데뷔작·작품 제안·스케줄 활동): 언제나 직접 처리 + 놓으면 가까운 카드에 멈춤
  // · 돌린 세로 화면: 브라우저 기본 스크롤이 실제 화면 방향을 따라가서 엇갈리므로, 세로 스크롤도 전부 직접 처리
  { const HSEL = '#off-list, #debut-list, #sch-acts .sch-pane';
    let drag = null;
    const canScroll = (el, axis) => { const cs = getComputedStyle(el), ov = axis === 'x' ? cs.overflowX : cs.overflowY;
      return (ov === 'auto' || ov === 'scroll') && (axis === 'x' ? el.scrollWidth > el.clientWidth + 2 : el.scrollHeight > el.clientHeight + 2); };
    const findScroller = (start, axis) => { for (let e = start; e && e !== document.body; e = e.parentElement) if (canScroll(e, axis)) return e; return null; };
    document.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || (e.target.closest && e.target.closest('input[type=range], textarea, canvas, .pad'))) return;
      const hbox = e.target.closest && e.target.closest(HSEL);
      const rotTouch = e.pointerType === 'touch' && isRot();
      if (!hbox && !rotTouch) return; // 그 밖은 브라우저 기본 스크롤
      const pt = localPoint(e.clientX, e.clientY);
      drag = { x0: pt.x, y0: pt.y, lx: pt.x, ly: pt.y, t: performance.now(), vx: 0, vy: 0, id: e.pointerId, hbox, start: e.target, axis: null, box: null, moved: false };
    }, true);
    document.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const pt = localPoint(e.clientX, e.clientY), dx = pt.x - drag.x0, dy = pt.y - drag.y0;
      if (!drag.axis) {
        if (Math.hypot(dx, dy) < 7) return;
        const ax = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        let box = ax === 'x' && drag.hbox ? drag.hbox : (isRot() && e.pointerType === 'touch' ? findScroller(drag.start, ax) : null);
        if (!box && ax === 'y' && drag.hbox && isRot()) box = findScroller(drag.hbox.parentElement, 'y');
        if (!box) { drag = null; return; }
        drag.axis = ax; drag.box = box; drag.s0 = ax === 'x' ? box.scrollLeft : box.scrollTop; drag.moved = true;
        if (drag.hbox === box) box.classList.add('drag-x');
        try { box.setPointerCapture(e.pointerId); } catch (er) {}
      }
      const now = performance.now(), dt = Math.max(1, now - drag.t);
      drag.vx = (pt.x - drag.lx) / dt; drag.vy = (pt.y - drag.ly) / dt; drag.lx = pt.x; drag.ly = pt.y; drag.t = now;
      if (drag.axis === 'x') drag.box.scrollLeft = drag.s0 - dx; else drag.box.scrollTop = drag.s0 - dy;
      e.preventDefault();
    }, true);
    const end = (e) => {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      const d = drag; drag = null;
      if (!d.moved) return;
      const box = d.box;
      const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; // 끌기 끝의 클릭은 누른 것으로 치지 않음
      document.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', stop, true), 60);
      if (d.hbox === box) { // 가로 목록: 가까운 카드로 (빨리 밀면 한 장 더)
        const cards = [...box.children].filter((k) => !k.hidden && k.offsetWidth), base = cards.length ? cards[0].offsetLeft : 0;
        let target = box.scrollLeft + (-d.vx * 160);
        if (cards.length) { const lefts = cards.map((k) => k.offsetLeft - base); target = lefts.reduce((a, l) => (Math.abs(l - target) < Math.abs(a - target) ? l : a), lefts[0]); }
        box.scrollTo({ left: Math.max(0, Math.min(target, box.scrollWidth - box.clientWidth)), behavior: 'smooth' });
        setTimeout(() => box.classList.remove('drag-x'), 380);
      } else { // 세로: 손을 떼도 조금 더 미끄러지듯
        let v = -(d.axis === 'x' ? d.vx : d.vy) * 16;
        const glide = () => { if (Math.abs(v) < 0.5) return; if (d.axis === 'x') box.scrollLeft += v; else box.scrollTop += v; v *= 0.92; requestAnimationFrame(glide); };
        requestAnimationFrame(glide);
      }
    };
    document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true); }

  // ---------- 도움말 (? 버튼) ----------
  const ic = (n, s = 3) => `<img src="${iconURL(n, s)}" alt="">`;
  const HELP = {
    how: () => `<div class="hsec"><h3>목표</h3><ul><li>데뷔 1년차 토끼로 시작해 <b>20년(40번의 반기)</b>을 보내요. 20주년에 어떤 배우가 됐는지에 따라 엔딩이 달라져요.</li></ul></div>
      <div class="hsec"><h3>한 반기의 흐름</h3><ol>
        <li>${ic('board', 2)} 반기 시작: 비비가 <b>목표</b>를 하나 정해 줘요. 이루면 당근 보상.</li>
        <li>${ic('ticket', 2)} <b>작품 제안</b>: 출연할 작품을 골라요. 작품을 누르면 줄거리 전체가 보여요. 최대 3작품까지 겹칠 수 있지만 그만큼 힘들어요.</li>
        <li>${ic('calendar', 2)} <b>스케줄</b>: 초반·중반·후반 칸을 눌러 분류 탭에서 활동을 골라요. 시작 전까지는 칸을 다시 눌러 바꿀 수 있어요.</li>
        <li>${ic('star', 2)} 진행: 결과 창의 탭(결과 · 변화 · 목표)으로 내용을 확인하고 [다음 ▶].</li>
        <li>${ic('trophy', 2)} 하반기 끝: <b>시즌 오디션</b>(배역 승급)과 <b>연말 어워즈</b>(2년에 한 번, 홀수 해). 어워즈가 없는 해엔 연말 이벤트가 있어요.</li></ol></div>
      <div class="hsec"><h3>배역 등급</h3><ul><li>앙상블 → 조연 → 주연 → 간판 스타. 오디션에서 노래·춤·연기 평균, 인기, 무대 경력, 팬 수 조건을 채우면 올라가요. 간판 스타가 되려면 <b>매력</b>도 필요해요.</li><li>같은 작품에 다시 출연하면 비중있는 배역을 맡을 수 있고, 3번이면 <b>대표작</b>이 돼요.</li></ul></div>
      <div class="hsec"><h3>나이와 체력</h3><ul><li>젊을 땐 체력이 넘쳐서 활동과 공연에 체력이 덜 들어요. 연차가 쌓일수록 체력은 조금 더 들지만, 살림 요령이 붙어 레슨비·생활비 같은 당근은 덜 나가요.</li></ul></div>
      <div class="hsec"><h3>방에서</h3><ul><li>방을 누르면 토끼가 걸어가고, 토끼를 누르면 말을 걸며 점프해요. 가끔 스플릿·공중제비·텀블링!</li><li>토끼의 모습으로 상태를 알 수 있어요: 꾸벅꾸벅(체력 부족) · 눈물(스트레스) · 트로피 만세(수상 직후).</li><li>코르크판을 누르면 팬레터를 다시 읽어요.</li></ul></div>
      <div class="hsec"><h3>키보드 (PC)</h3><ul><li>← → / A D 이동 · Space / ↑ / W 점프 · P 스크린샷</li><li>S 스케줄 · B 비비 · C 능력치 · G 목표 · R 꾸미기 · O 의상실 · L 팬레터 · T 업적 · E 도감 · K 저장 · M 설정</li></ul></div>`,
    ico: () => {
      const g = (title, list) => `<div class="hsec"><h3>${title}</h3><div class="hgrid">${list.map(([i, n, d]) => `<div class="hico">${ic(i)}<span><b>${n}</b><small>${d}</small></span></div>`).join('')}</div></div>`;
      return g('능력치', [['mic', '노래', '보컬 실력'], ['shoe', '춤', '댄스 실력'], ['mask', '연기', '연기 실력'], ['flower', '매력', '무대 매력'], ['star', '인기', '지금의 화제성'], ['book', '교양', '공부·강의'], ['megaphone', '연출', '연출 감각'], ['coin', '사업', '사업 감각']])
        + g('상태와 자원', [['bolt', '체력', '바닥나면 쓰러져요'], ['dumbbell', '최대 체력', '체력 상한'], ['moon', '스트레스', '높으면 활동을 빼먹어요'], ['heart', '팬', '팬 수'], ['carrot', '당근', '돈 · 생활비'], ['calendar', '기간', '공연 개월 수']])
        + g('방 화면 아이콘', [['calendar', '스케줄', '반기 시작'], ['board', '목표', '이번 반기 목표'], ['star', '능력치', '재능·경력·컨디션'], ['cup', '비비', '조언 · 대화'], ['balloon', '꾸미기', '당근으로 방 꾸미기'], ['dress', '의상실', '모은 공연 의상 입기'], ['letter', '팬레터', '받은 편지'], ['trophy', '업적', '업적 · 출연작 도감'], ['book', '도감', '엔딩 도감'], ['camera', '사진', '사진 찍기'], ['coin', '저장', '지금 저장']])
        + g('결과 글', [['star', '좋은 결과', '호평 · 합격 · 수상'], ['moon', '아쉬운 결과', '혹평 · 탈락'], ['bolt', '실수', '공연 중 실수'], ['mask', '새 의상', '의상 · 소품 획득'], ['trophy', '미니게임', '등급 보너스'], ['heart', '참고', '컨디션 · 안내']]);
    },
    qna: () => [
      ['저장은 어떻게 해요?', '이 브라우저에 자동 저장돼요(반기마다). 다른 기기나 브라우저로 옮기려면 설정 → 저장 코드 만들기로 코드를 복사해 두세요.'],
      ['체력과 스트레스는 어떻게 관리해요?', '푹 쉬기는 체력, 당근밭 여행은 스트레스를 크게 줄여요. 위쪽 바의 번개·달 칸이 빨개지면 쉬어 주세요.'],
      ['미니게임은 꼭 해야 해요?', '아니요. 하면 효과가 최대 1.6배가 되고, 설정에서 "미니게임 물어보기"를 끌 수 있어요.'],
      ['라라는 누구예요?', '같은 해 데뷔한 라이벌이에요. 함께 노래하고 겨루며 우정을 쌓으면 숨은 이야기가 열려요.'],
      ['엔딩은 몇 개예요?', '9개(숨은 엔딩 3개 포함)예요. 엔딩을 볼수록 도감의 힌트가 자세해져요.'],
      ['당근이 모자라요.', '작품 출연, 방송·광고 촬영, 거리 공연, 특강 강사, 연출부 보조, 부업·투자로 당근을 벌어요. 반기가 끝나면 생활비가 나가요.'],
      ['당근이 너무 많이 남아요.', '방 꾸미기 상점에서 소품을 사 보세요. 8년차부터는 후배 후원, 모교 장학금, 팬 감사 공연처럼 당근을 크게 쓰는 이벤트도 생겨요. 당근이 넉넉할수록 자주 찾아와요.'],
      ['작품을 그만두고 싶어요.', '스케줄의 공연 칸에서 [중도 하차]를 두 번 누르면 돼요. 위약금과 인기·팬 감소가 있어요.'],
      ['결과를 다시 보고 싶어요.', '결과 창 위쪽 탭(결과 · 변화 · 목표)을 누르면 바꿔 볼 수 있어요.'],
    ].map(([q, a]) => `<details class="hqa"><summary>${q}</summary><p>${a}</p></details>`).join(''),
  };
  function openHelp(tab = 'how') {
    document.querySelectorAll('#help-tabs .btab').forEach((b) => b.classList.toggle('on', b.dataset.ht === tab));
    $('#help-body').innerHTML = HELP[tab](); $('#help-body').scrollTop = 0;
    const m = $('#mdl-help'); if (m.hidden) { m.hidden = false; }
  }
  window.__openHelp = () => openHelp('how');
  // 탭 줄 고정 위치 = 상단바 높이 + 간격 (창마다 실제 높이로)
  const setTabsTop = (m) => { const wb = m.querySelector('.panel > .winbar'); if (wb) m.style.setProperty('--tabs-top', (wb.offsetHeight + 12) + 'px'); };
  new MutationObserver(() => ['#mdl-help', '#mdl-ach'].forEach((q) => { const m = $(q); if (!m.hidden) setTabsTop(m); })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  $('#help-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-ht]'); if (b) openHelp(b.dataset.ht); });
  $('#help-close').addEventListener('click', () => { $('#mdl-help').hidden = true; });
  window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !$('#mdl-help').hidden) { e.stopImmediatePropagation(); $('#mdl-help').hidden = true; } }, true);

  // ---------- PC 단축키 (방 화면에서, 다른 창이 없을 때) ----------
  const HOTKEYS = { KeyS: '#btn-schedule', KeyB: '#btn-talk', KeyC: '#dk-stats', KeyG: '#dk-mission', KeyR: '#btn-shop', KeyO: '#btn-closet',
    KeyL: '#dk-letters', KeyT: '#dk-ach', KeyE: '#dk-book', KeyK: '#dk-save', KeyM: '#btn-menu' };
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return;
    if (!$('#scr-home').classList.contains('on') || document.querySelector('.coach') || [...document.querySelectorAll('.modal')].some((m) => !m.hidden)) return;
    const sel = HOTKEYS[e.code]; if (!sel) return;
    e.preventDefault(); $(sel).click();
  });
  for (const [code, sel] of Object.entries(HOTKEYS)) { const el = $(sel); el.dataset.key = code.slice(3); el.title = `${el.title || ''} (${code.slice(3)})`.trim(); }
  $('#dk-shot').dataset.key = 'P';

  // ---------- 아이콘 안내 (처음 한 번, 설정에서 다시 보기) ----------
  const COACH_KEY = 'bunnystar-coach-v1';
  function coachDone() { try { return !!localStorage.getItem(COACH_KEY); } catch (e) { return true; } }
  const COACH = [
    ['#btn-schedule', '스케줄', '반기마다 여기서 할 일 세 칸을 채워요. 이 버튼을 눌러야 게임이 진행돼요!'],
    ['#dk-mission', '목표', '비비가 정해 주는 이번 반기 목표. 이루면 당근 보상!'],
    ['#dk-stats', '능력치', '재능·경력·컨디션을 아이콘과 이름으로 자세히 봐요.'],
    ['#btn-talk', '비비', '막히면 비비에게! 작품 고르기, 승급 조건, 라라 소식까지.'],
    ['#btn-shop', '꾸미기', '당근으로 벽지·가구를 사서 방을 꾸며요.'],
    ['#btn-closet', '의상실', '출연한 작품에서 모은 공연 의상을 입어 봐요.'],
    ['#dk-letters', '팬레터', '팬들이 보낸 편지를 다시 읽어요.'],
    ['.stage169 .hud', '위쪽 바', '번개 = 체력, 달 = 스트레스, 하트 = 팬, 가면 = 지금 하는 공연, 당근 = 돈.'],
    ['#btn-menu', '설정', '진행 속도·소리·저장 코드. 이 안내도 여기서 다시 볼 수 있어요.'],
    ['#btn-talk', '잘 모르겠다면?', '언제든 비비를 찾아가 보세요! 지금 뭘 하면 좋을지, 다음 승급까지 뭐가 모자란지 알려 줘요.'],
  ];
  // 화면 위 요소를 하나씩 짚어 주는 안내 (list = [[선택자, 제목, 설명], ...])
  function coachTour(list, onDone) {
    if (document.querySelector('.coach')) return;
    let i = 0;
    const ov = document.createElement('div'); ov.className = 'coach';
    ov.innerHTML = '<div class="coach-ring"></div><div class="coach-tip"><b></b><p></p><small>화면을 누르면 다음 ▶</small></div>';
    document.body.append(ov);
    const step = () => {
      while (i < list.length && !($(list[i][0]) && $(list[i][0]).getClientRects().length)) i++;
      if (i >= list.length) { ov.remove(); if (onDone) onDone(); return; }
      const [sel, name, text] = list[i], el = $(sel), r = localRect(el), pad = 6;
      const ring = ov.querySelector('.coach-ring'), tip = ov.querySelector('.coach-tip');
      Object.assign(ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
      tip.querySelector('b').textContent = `${name}  (${i + 1}/${list.length})`; tip.querySelector('p').textContent = text;
      const W = vpW(), H = vpH(), big = r.width > W * 0.5 && r.height > H * 0.45;
      // 옆자리: 짚은 칸을 가리지 않도록, 넓은 쪽에 두고 자리가 좁으면 말풍선을 줄인다
      const roomL = r.left - 26, roomR = W - r.right - 26, side = roomR >= roomL ? 'r' : 'l';
      let tw = Math.min(320, W - 24);
      if (!big && r.width <= W * 0.5) tw = Math.max(190, Math.min(tw, Math.max(roomL, roomR)));
      tip.style.width = tw + 'px';
      const th = tip.offsetHeight;
      let x, y;
      if (big) { x = (W - tw) / 2; y = (H - th) / 2; } // 화면 대부분을 짚을 때는 가운데
      else if (r.width > W * 0.5) { x = r.left + 40; y = r.bottom + 14; if (y + th > H - 12) y = r.top - th - 14; }
      else { x = side === 'r' ? r.right + 14 : r.left - tw - 14; y = r.top + r.height / 2 - th / 2; }
      x = Math.max(12, Math.min(W - tw - 12, x)); y = Math.max(12, Math.min(H - th - 12, y));
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
      i++;
    };
    ov.addEventListener('click', step); step();
  }
  function runCoach(tries = 0) {
    if (!$('#scr-home').classList.contains('on') || document.querySelector('.coach')) return;
    if ([...document.querySelectorAll('.modal')].some((m) => !m.hidden)) { if (tries < 30) setTimeout(() => runCoach(tries + 1), 1000); return; }
    coachTour(COACH, () => { try { localStorage.setItem(COACH_KEY, '1'); } catch (e) {} });
  }
  $('#menu-coach').addEventListener('click', () => { closeModal('#mdl-menu'); setTimeout(() => runCoach(), 200); });

  // 능력치 아이콘을 누르면 이름이 잠깐 뜬다 (모바일엔 마우스 오버가 없어서)
  { let tipEl = null, tmo = 0;
    document.addEventListener('pointerdown', (e) => {
      const im = e.target.closest && e.target.closest('img.si'); if (!im) return;
      if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'si-tip'; document.body.append(tipEl); }
      const r = localRect(im);
      tipEl.textContent = im.alt; tipEl.hidden = false;
      tipEl.style.left = r.left + r.width / 2 + 'px'; tipEl.style.top = r.top - 6 + 'px';
      clearTimeout(tmo); tmo = setTimeout(() => { tipEl.hidden = true; }, 1400);
    }, true); }
  $('#mdl-friend').addEventListener('click', (e) => { if (e.target.closest('.wb-x')) closeFriend(); }); // 제목줄 × (아래쪽 '집에 가기' 버튼은 없앴음)
  $('#fr-opts').addEventListener('click', (e) => {
    const b = e.target.closest('[data-topic]'); if (!b || b.disabled) return;
    const t = Friend.TOPICS.find((x) => x.id === b.dataset.topic);
    friendScene.ctrl.jumpEdge = true;
    frSay(t.fn(state).concat(t.warm === false ? [] : Friend.warmTail(state)));
  });
  $('#fr-more').addEventListener('click', frAdvance);
  $('#fr-line').addEventListener('click', frAdvance);
  $('#cv-friend').addEventListener('pointerdown', frAdvance);

  $('#btn-talk').addEventListener('click', () => openFriend());

  // ---------- 코르크판 = 팬레터함: 받은 편지 다시 읽기 ----------
  function openLetters() {
    if (!state) return;
    let box = state.letterBox || [];
    if (!box.length && (state.counts.letters || 0) > 0) { // 편지 내용을 기록하기 전에 받은 편지
      box = state.letterBox = Array.from({ length: Math.min(6, state.counts.letters) }, (_, k) => { const [body, sign] = FAN_LETTERS[k % FAN_LETTERS.length](state.name, null); return { i: -1, body, sign, more: 0, show: '' }; });
    }
    // 예전 저장의 '알아봐 줬다 · 손 흔들어 줬다' 같은 편지는 응원 편지로 바꿔 둔다
    box.forEach((l, k) => { if (/손 흔들어|이름 불러|KTX|펑펑 울었|친구 따라|힘을 얻었어요/.test(l.body || '')) { const [body, sign] = FAN_LETTERS[(k * 7 + 3) % FAN_LETTERS.length](state.name, l.show || null); l.body = body; l.sign = sign; } });
    $('#letters-count').textContent = `${state.counts.letters || box.length}통`;
    $('#letters-list').innerHTML = box.length ? box.slice().reverse().map((l, li) => {
      const when = l.i >= 0 ? (() => { const c = calendar(Math.min(l.i, TOTAL_TURNS - 1)); return `데뷔 ${c.year}년차 ${SEASONS[c.season]}`; })() : '예전에 받은 편지';
      return `<div class="fan-letter"><img src="${iconURL('letter', 3)}" alt=""><span><small class="lw">${esc(when)}${l.show ? ` · 〈${esc(l.show)}〉` : ''}</small>${esc(l.body)}<i>— ${esc(l.sign)}${l.more > 0 ? ` 외 ${l.more}통` : ''}</i></span></div>`;
    }).join('') : '<p class="card-help">아직 받은 편지가 없어요. 퇴근길·팬미팅·콘서트에서 팬들이 편지를 건네줘요.</p>';
    openModal('#mdl-letters');
    state.letterSeen = state.counts.letters || 0; $('#dk-letters').classList.remove('dot');
    $('#letters-list').scrollTop = 0;
    try { MiniGames.SFX.init(); [659, 880].forEach((f, i) => setTimeout(() => MiniGames.SFX.tone(f, 0.08, 'triangle', 0.04), i * 70)); } catch (e) {}
  }
  $('#letters-close').addEventListener('click', () => closeModal('#mdl-letters'));
  { // 방 캔버스 길이를 화면 칸에 맞춘다 (높이 126 고정, 가로 224~340)
    const fr = $('#cv-room').parentNode;
    const fit = () => { const w = fr.clientWidth, h = fr.clientHeight; if (w > 0 && h > 0) roomScene.resize(Math.max(SCENE_W, Math.min(340, Math.round(SCENE_H * w / h)))); };
    if (window.ResizeObserver) new ResizeObserver(fit).observe(fr); window.addEventListener('resize', fit);
  }
  // ---------- 방 조이스틱 + 가구 살펴보기 ----------
  // 왼쪽 아래 반투명 조이스틱: 좌우로 끌면 걷기(멀리 끌수록 빠르게), 위로 튕기면 점프
  {
    const joy = $('#joy'), knob = joy.querySelector('.joy-knob'); let pid = null, jumped = false;
    roomScene.joy = { on: false, dir: 0, speed: 0 };
    const move = (e) => {
      const r = joy.getBoundingClientRect(), R = r.width / 2;
      let nx = (e.clientX - r.left - R) / R, ny = (e.clientY - r.top - R) / R; const d = Math.hypot(nx, ny); if (d > 1) { nx /= d; ny /= d; }
      knob.style.transform = `translate(${nx * 42}%, ${ny * 42}%)`; joy.classList.toggle("max", Math.hypot(nx, ny) > 0.95);
      const J = roomScene.joy; J.on = true;
      J.dir = Math.abs(nx) < 0.22 ? 0 : Math.sign(nx); J.speed = PHYS.MAX_SPEED * Math.min(1, Math.max(0.45, Math.abs(nx) * 1.15));
      if (ny < -0.62 && !jumped) { jumped = true; roomScene.jump(); } else if (ny > -0.3) jumped = false;
    };
    const end = () => { pid = null; jumped = false; Object.assign(roomScene.joy, { on: false, dir: 0 }); knob.style.transform = ''; joy.classList.remove('on', 'max'); };
    joy.addEventListener('pointerdown', (e) => { e.preventDefault(); pid = e.pointerId; joy.setPointerCapture(pid); joy.classList.add('on'); move(e); });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === pid) move(e); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) joy.addEventListener(ev, (e) => { if (e.pointerId === pid) end(); });
  }
  // 토끼가 가구 앞에 서면 오른쪽 아래에 '살펴보기' 버튼 (PC: F · Enter)
  const SEASON_LINES = { spring: ['벚꽃잎이 날려! 봄 공연 시즌이다~', '창밖 햇살 좋다. 오늘도 깡충깡충!'], summer: ['매미 소리… 여름 공연은 땀이 비 오듯!', '아이스크림 먹고 싶다… 연습 끝나고!'],
    autumn: ['단풍이 빨갛게 물들었네. 감성 충전 완료!', '가을바람 솔솔~ 발라드 부르기 딱 좋은 날.'], winter: ['눈이다! 연말 공연 준비해야지.', '입김이 하얗게… 따뜻한 코코아 생각나.'] };
  const ROOM_SPOTS = [
    { cx: 12, r: 14, label: '의상실 열기', fn: () => $('#btn-closet').click() },
    { cx: 40, r: 16, label: () => (canWish() ? '소원 빌기 ★' : '창밖 보기'), fn: () => { if (canWish()) return makeWish(); const w = roomWeather(), n = roomNight();
      say(pick(n ? ['별이 반짝반짝… 내일 무대도 잘할 수 있겠지?', '달님, 오늘도 수고했어요. 잘 자요!', w === 'rain' ? '밤비 소리 좋다… 토독토독.' : '조용한 밤. 대사 한 번만 더 외우고 잘까?']
        : w === 'rain' ? ['비가 와… 우산 챙겨야지. 토독토독 소리 좋다.', '비 오는 날엔 발라드 연습이 잘 돼!'] : w === 'rainbow' ? ['와, 무지개! 오늘은 좋은 일이 생길 것 같아!', '무지개 끝에 당근밭이 있을까?'] : SEASON_LINES[seasonOf(roomMonth())])); } },
    { cx: 86, r: 11, label: '포스터 보기', fn: () => say(`별 포스터! 지금은 ${RANKS[state.rank].name} 배우. 다음 별까지 아쟈아쟈!`) },
    { cx: 125, r: 15, label: () => ((state.counts.letters || 0) > 0 ? '팬레터 읽기' : '게시판 보기'), fn: () => ((state.counts.letters || 0) > 0 ? openLetters() : say('아직 꽂을 편지가 없네… 첫 팬레터, 두근두근!')) },
    { cx: 177, r: 9, label: '액자 보기', fn: () => openAlbum() },
    { cx: 205, r: 13, label: () => (roomNight() ? '잠자기' : '누워 보기'), fn: () => { roomScene.startNap(7);
      if (roomNight() && state.flags.napIdx !== state.idx) { // 밤잠은 반기에 한 번 체력 +6
        state.flags.napIdx = state.idx; const g = Math.min(6, state.hpMax - state.hp); state.hp += g; renderHUD(); save();
        say(g > 0 ? `밤엔 푹 자야지… 쿨쿨. (체력 +${g})` : '밤엔 푹 자야지… 쿨쿨. (체력은 이미 가득!)');
      } else say(pick(roomNight() ? ['오늘은 벌써 푹 잤어. 그래도 이불 속은 좋아…', '별 보다가 잠들 것 같아…'] : ['폭신폭신… 5분만 더…', '이불 속이 최고야. 쿨쿨…', '잠깐 눈만 붙일게…'])); } },
    { cx: 157, r: 7, on: () => (state.counts.awards || 0) > 0, label: '트로피 보기', fn: () => { const n = state.counts.awards || 0;
      say(pick([`트로피가 ${n}개! 하나하나 다 소중한 무대야.`, `반짝반짝 닦아 줘야지. 벌써 ${n}개나 모였네!`, n >= 5 ? `선반이 꽉 차 간다… 새 선반 사야 하나?` : `다음 시상식엔 더 큰 트로피를!`])); } },
    { cx: 70, r: 6, on: () => !(state.room && state.room.on && state.room.on.monstera), label: () => (plantWatered() ? '꽃 보기' : '물 주기'), fn: waterPlant },
  ];
  // 밤 창가: 별똥별이 지나간 뒤 몇 초 안에 소원을 빌면 반기에 한 번 작은 선물
  function canWish() { return roomNight() && roomScene.wishT > 0 && state.flags.wishIdx !== state.idx; }
  function makeWish() {
    state.flags.wishIdx = state.idx; roomScene.wishT = 0;
    Ach.bump('wish'); setTimeout(achCheck, 1800);
    const k = rand(0, 2);
    if (k === 0) { const v = Math.min(8, state.stress); state.stress -= v; say(`(두 손 모아) 다음 무대도 즐겁게 해 주세요! …마음이 편해졌어. (스트레스 -${v})`); }
    else if (k === 1) { state.money += 30; say('(두 손 모아) 당근 부자 되게 해 주세요! …어? 주머니에 당근이! (당근 +30)'); }
    else { state.fans += 20; say('(두 손 모아) 더 많은 사람이 제 노래를 듣게 해 주세요! (팬 +20)'); }
    for (let i = 0; i < 8; i++) roomScene.particles.icon(i % 2 ? 'star' : 'spark', 40 + roomScene.roomDX + rand(-14, 14), rand(20, 50), pick(['#fff2a8', '#ffd166', '#ffffff']), { vy: -8 });
    renderHUD(); save(); actSpot = null;
  }
  function plantWatered() { const p = state.room && state.room.plant; return !!(p && p.at === state.idx); }
  function waterPlant() {
    const rm = roomState(); rm.plant = rm.plant || { stage: 1, at: -1 };
    if (rm.plant.at === state.idx) { say(pick(['흙이 아직 촉촉해. 다음 반기에 또 줄게!', ['새싹아 힘내!', '꽃 한 송이! 귀여워.', '세 송이나 폈어!', '활짝 폈다! 나비도 놀러 왔어.'][rm.plant.stage]])); return; }
    rm.plant.at = state.idx;
    if (rm.plant.stage < 3) { rm.plant.stage++; say(['', '꽃봉오리가 톡! 첫 꽃이 폈어.', '물 줬더니 꽃이 세 송이로 늘었어!', '와, 활짝 폈다! 나비가 날아왔어.'][rm.plant.stage]); }
    else say(pick(['꽃들이 싱싱해. 고마워~ 하는 것 같아.', '오늘도 물 듬뿍! 꽃밭이 됐네.']));
    for (let i = 0; i < 6; i++) roomScene.particles.icon(i % 2 ? 'spark' : 'heart', 70 + roomScene.roomDX + rand(-6, 6), 80 + rand(-6, 4), i % 2 ? '#bfe3ff' : '#ff9ec4', { vy: -10 });
    save(); refreshRoom(); actSpot = null;
  }
  let actSpot = null;
  roomScene.onShoot = () => { if (!state || anyWindowOpen() || state.flags.wishIdx === state.idx) return; const x = roomScene.bunny.x - roomScene.roomDX;
    say(Math.abs(x - 40) <= 16 ? '앗, 별똥별! 지금 소원 빌어야 해!' : '앗, 창밖에 별똥별! 창가로 가서 소원 빌자!'); };
  function syncAct() {
    const btn = $('#act-btn'); if (!state || !roomScene.visible) { if (!btn.hidden) btn.hidden = true; return; }
    const x = roomScene.bunny.x - roomScene.roomDX; let best = null, bd = 1e9;
    if (roomScene.nap) { if (!btn.hidden) btn.hidden = true; actSpot = null; return; }
    for (const s of ROOM_SPOTS) { const d = Math.abs(x - s.cx); if (d <= s.r && d < bd && (!s.on || s.on())) { best = s; bd = d; } }
    if (best !== actSpot) { actSpot = best; btn.hidden = !best; }
    if (best) { const L = typeof best.label === 'function' ? best.label() : best.label, el = $('#act-label'); if (el.textContent !== L) el.textContent = L; btn.classList.toggle('wish', L.includes('★')); }
  }
  $('#act-btn').addEventListener('click', () => { if (actSpot) actSpot.fn(); });
  $('#act-btn').dataset.key = 'F';
  window.addEventListener('keydown', (e) => {
    if ((e.code !== 'KeyF' && e.code !== 'Enter') || e.repeat || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|BUTTON/.test((e.target && e.target.tagName) || '')) return;
    if (!$('#scr-home').classList.contains('on') || anyWindowOpen() || document.querySelector('.coach') || $('#act-btn').hidden) return;
    e.preventDefault(); $('#act-btn').click();
  });
  roomScene.hotspots = [{ get x() { return 102 + roomScene.roomDX; }, y: 53, w: 46, h: 27, on: () => state && (state.counts.letters || 0) > 0, fn: openLetters },
    { get x() { return 164 + roomScene.roomDX; }, y: 37, w: 26, h: 17, on: () => !!state, fn: openAlbum }]; // 사진 액자
  $('#album-close').addEventListener('click', () => closeModal('#mdl-album'));
  $('#album-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-poster]'); if (!b) return;
    state.room = state.room || roomState(); state.room.poster = b.dataset.poster; save();
    const t = SHOW_BY_ID[b.dataset.poster].title;
    closeModal('#mdl-album'); refreshRoom(); say(pick([`〈${t}〉 포스터를 걸었어! 그때 무대가 생각나.`, `〈${t}〉… 볼 때마다 힘이 나!`]));
  });
  $('#album-clear').addEventListener('click', () => { if (state.room) delete state.room.poster; save(); refreshRoom(); renderAlbum(); });

  // =========================================================
  // 방 꾸미기 (당근 상점)
  // =========================================================
  const SHOP = [
    { cat: '벽지', key: 'wall', items: [['pink', '딸기우유 벽지', 0], ['mint', '민트 벽지', 120], ['lavender', '라벤더 벽지', 120], ['sky', '하늘 벽지', 120], ['cream', '바닐라 벽지', 120]] },
    { cat: '러그', key: 'rug', items: [['heart', '하트 러그', 0], ['star', '별 러그', 80], ['carrot', '당근 러그', 80]] },
    { cat: '이불', key: 'bed', items: [['pink', '분홍 이불', 0], ['lavender', '라벤더 이불', 100], ['mint', '민트 이불', 100]] },
    { cat: '소품', key: 'on', items: [['lights', '반짝이 전구 줄', 80], ['monstera', '큰 몬스테라', 100], ['mic', '금빛 마이크 스탠드', 120],
      ['cushion', '거대 당근 쿠션', 150], ['plush', '대형 토끼 인형', 200], ['spotlight', '무대 조명 스탠드', 250], ['mirrorball', '미러볼', 300]] },
    { cat: '귀여운 가구·소품', key: 'on', items: [['cactus', '창턱 미니 선인장', 70], ['fishbowl', '금붕어 어항', 110], ['wallshelf', '꼬마 장식 선반', 120], ['clock', '토끼 벽시계', 120],
      ['bookstack', '알록달록 책 더미', 90], ['teatable', '동그란 티 테이블', 160], ['balloons', '풍선 다발', 100], ['neon', '하트 네온사인', 180], ['musicstand', '악보 보면대', 200],
      ['slippers', '토끼 슬리퍼', 90], ['vase', '꽃다발 화병', 110], ['mirror', '하트 벽거울', 130]] },
    { cat: '방 양옆 (넓은 방 왼쪽·오른쪽 끝에 놓여요)', key: 'on', items: [['shelf', '대본 책장', 140], ['rack', '의상 행거', 180], ['piano', '업라이트 피아노', 260]] },
    { cat: '계절 한정 창가 장식 · 그 계절에만 살 수 있어요 (한 번 사면 언제든 걸 수 있어요)', key: 'sdeco', items: [['none', '장식 없음', 0], ['sakura', '봄 · 벚꽃 가랜드', 120], ['chime', '여름 · 유리 풍경', 120], ['maple', '가을 · 단풍잎 리스', 120], ['snow', '겨울 · 눈송이 모빌', 120]] },
  ];
  const COSTUME_PROP = { cape: ['mask', '가면'], tophat: ['cane', '지팡이'], gat: ['fan', '대나무 접이부채'], crown: ['scepter', '홀'], beret: ['flag', '당근 깃발'], rose: ['bouquet', '꽃다발'], tiara: ['wand', '요술봉'], scarf: ['script', '대본'] };
  const COSTUME_NAME = { cape: '스릴러 망토', tophat: '쇼 실크햇', gat: '사극 갓', crown: '시대극 왕관', beret: '혁명 베레모', rose: '로맨스 장미', tiara: '판타지 티아라', scarf: '드라마 스카프' };
  const COSTUME_HINT = { cape: '스릴러·미스터리', tophat: '코미디·쇼', gat: '사극', crown: '역사·시대극', beret: '혁명·전쟁', rose: '로맨스', tiara: '판타지·동화', scarf: '드라마' };
  SHOP.push({ cat: '출연한 작품에서 의상을 모아요 · 년차가 쌓이면 어울리는 소품도 생겨요', key: 'costume', items: [['none', '기본 목걸이', 0]].concat(Object.keys(COSTUME_NAME).map((k) => [k, COSTUME_NAME[k], 0])) });
  SHOP.push({ cat: '기본 의상 · 반기마다 하나씩 새로 열려요', key: 'costume', items: BASIC_COSTUMES.map(([id, name]) => [id, name, 0]) });
  SHOP.push({ cat: '특별 의상 · 업적을 달성하면 열려요', key: 'costume', items: Object.keys(SPECIAL_NAME).map((k) => [k, SPECIAL_NAME[k], 0]) });
  const SWATCH = { wall: (id) => ROOM_WALLS[id][2], rug: (id) => ROOM_RUGS[id][3], bed: (id) => ROOM_BEDS[id][0] };
  let shopScene = null, draft = null, shopMode = 'room', closetNew = new Set(); // closetNew = 의상실을 열 때 새로 생긴 의상 (NEW) // room = 방 꾸미기, closet = 의상실 // draft = 미리보기 중인 방 (구매 전)
  const SDECO_MONTH = { sakura: 4, chime: 7, maple: 10, snow: 12 }, MONTH_SEASON = { 4: '봄', 7: '여름', 10: '가을', 12: '겨울' }; // 계절 한정: 방 창밖 계절(roomMonth)과 같을 때만 살 수 있음
  const PRICE = {}; SHOP.forEach((sec) => sec.items.forEach(([id, name, price]) => { PRICE[id + '@' + sec.key] = { price, name }; }));
  const ownedOf = (rm, key, id) => !PRICE[id + '@' + key].price || !!rm.owned[id + '@' + key];
  function cartOf() { // 미리보기 중이지만 아직 안 산 것들
    const rm = roomState(), out = [];
    for (const key of ['wall', 'rug', 'bed', 'sdeco']) if (!ownedOf(rm, key, draft[key])) out.push(draft[key] + '@' + key);
    for (const [id, v] of Object.entries(draft.on)) if (v && !ownedOf(rm, 'on', id)) out.push(id + '@on');
    return out;
  }
  function renderShop() {
    const rm = roomState();
    $('#shop-money').textContent = state.money;
    if (!shopScene) { shopScene = $('#cv-shop'); shopScene.full = document.createElement('canvas'); shopScene.full.width = 320; shopScene.full.height = SCENE_H; }
    // 의상실은 토끼 쪽을 2배로 당겨 보여 준다 (같은 2.5:1 비율)
    const BX = 172; // 화분(왼쪽)과 침대(오른쪽) 사이 빈 바닥에 토끼를 세운다
    const crop = shopMode === 'closet' ? [BX - 80, 50, 160, 64] : [0, 0, 320, SCENE_H];
    shopScene.width = crop[2]; shopScene.height = crop[3]; shopScene.style.aspectRatio = `${crop[2]} / ${crop[3]}`;
    const g = shopScene.full.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 320, SCENE_H);
    drawRoomScene(g, 320, SCENE_H, SCENE_FLOOR, roomMonth(), Object.assign(roomDeco(), { room: draft }));
    const cs = draft.costume && draft.costume !== 'none' ? draft.costume : null;
    if (cs) drawCostume(g, cs, 'cheer', BX - SPRITE_W / 2, SCENE_FLOOR - SPRITE_H, 'back');
    g.drawImage(getBunnyFrame('cheer', { happy: true }), BX - SPRITE_W / 2, SCENE_FLOOR - SPRITE_H);
    if (cs) drawCostume(g, cs, 'cheer', BX - SPRITE_W / 2, SCENE_FLOOR - SPRITE_H, 'front');
    const pp = propFor(cs);
    if (pp) { const [hx, hy] = bunnyHand('cheer'), pr = PROPS[pp]; drawPixelMap(g, pr.map, BX - SPRITE_W / 2 + hx - pr.hx, SCENE_FLOOR - SPRITE_H + hy - pr.hy, PROP_PAL); }
    { const sg = shopScene.getContext('2d'); sg.imageSmoothingEnabled = false; sg.drawImage(shopScene.full, crop[0], crop[1], crop[2], crop[3], 0, 0, crop[2], crop[3]); }
    $('#shop-list').innerHTML = SHOP.filter((sec) => (sec.key === 'costume') === (shopMode === 'closet')).map((sec) => `<h3>${sec.cat}</h3><div class="shop-row">${sec.items.map(([id, name, price]) => {
      if (sec.key === 'costume') {
        const basic = BASIC_NAME[id];
        const got = id === 'none' || (state.wardrobe && state.wardrobe[id]) || basicOpen(id) || specialOpen(id);
        const on = (draft.costume || 'none') === id;
        const pr = COSTUME_PROP[id], hasProp = pr && state.costumeProps && state.costumeProps[id];
        const propTxt = !pr || !got ? '' : hasProp ? ` · 소품: ${pr[1]}` : ' · 소품은 년차가 쌓이면 생겨요';
        return `<button class="shop-item ${on ? 'on' : ''}" data-key="costume" data-id="${id}" ${got ? '' : 'disabled'}><b>${got ? esc(name) : '???'}${got && closetNew.has(id) ? ' <i class="newb">NEW</i>' : ''}</b><span>${got ? (on ? '✓ 입는 중' : '입혀 보기') + propTxt : (SPECIAL_COSTUME[id] ? (() => { const n = (Ach.LIST.find((x) => x.id === SPECIAL_COSTUME[id]) || {}).name || ''; return `업적 '${n}'${josa(n, '을', '를').slice(n.length)} 달성하면 열려요`; })() : basic ? (() => { const k = BASIC_COSTUMES.findIndex((b) => b[0] === id), c = calendar(k); return `데뷔 ${c.year}년차 ${SEASONS[c.season]}에 열려요`; })() : `${COSTUME_HINT[id]} 작품에 출연하면 얻어요`)}</span></button>`;
      }
      const owned = ownedOf(rm, sec.key, id);
      if (sec.key === 'sdeco' && !owned && SDECO_MONTH[id] !== roomMonth()) // 철 지난(또는 아직 안 온) 계절 장식은 그 계절에만
        return `<button class="shop-item off-season" data-key="sdeco" data-id="${id}" disabled><b>${esc(name)}</b><span>${MONTH_SEASON[SDECO_MONTH[id]]}에만 살 수 있어요 · 지금은 ${MONTH_SEASON[roomMonth()]}</span></button>`;
      const active = sec.key === 'on' ? !!draft.on[id] : draft[sec.key] === id;
      const label = active
        ? (owned ? (sec.key === 'on' ? '✓ 놓여 있음 (치우기)' : '✓ 사용 중') : `미리보기 중 · <img class="si" src="${iconURL('carrot', 3)}" alt="당근">${price}`)
        : owned ? (sec.key === 'on' ? '보관 중 · 놓기' : '보관 중 · 바꾸기') : `<img class="si" src="${iconURL('carrot', 3)}" alt="당근">${price} · 미리보기`;
      const sw = SWATCH[sec.key] ? `<i class="sw" style="background:${SWATCH[sec.key](id)}"></i>` : '';
      return `<button class="shop-item ${active ? (owned ? 'on' : 'preview') : ''}" data-key="${sec.key}" data-id="${id}"><b>${sw}${esc(name)}</b><span>${label}</span></button>`;
    }).join('')}</div>`).join('');
    // 장바구니 + 구매 버튼
    const cart = cartOf(), total = cart.reduce((n, k) => n + PRICE[k].price, 0);
    $('#shop-cart').innerHTML = shopMode === 'closet' ? '의상을 누르면 토끼가 바로 입어요. 창을 닫아도 입은 채로 있어요.' : cart.length
      ? `새 아이템 ${cart.length}개 미리보기 중`
      : '아이템을 누르면 위 방에 먼저 미리보기로 놓여요.';
    const buy = $('#shop-buy');
    buy.hidden = !cart.length;
    buy.disabled = total > state.money;
    buy.textContent = total > state.money ? `당근 부족 (${total}개 필요)` : `구매하기 · 당근 ${total}개`;
    $('#shop-reset').hidden = !cart.length;
  }
  function closeShop() {
    // 산 것만 남기고, 미리보기는 되돌린다
    const prevSet = roomSet();
    const rm = roomState();
    for (const key of ['wall', 'rug', 'bed', 'sdeco']) if (ownedOf(rm, key, draft[key])) rm[key] = draft[key];
    for (const [id, v] of Object.entries(draft.on)) if (ownedOf(rm, 'on', id)) rm.on[id] = v;
    rm.costume = draft.costume || 'none';
    closeModal('#mdl-shop');
    { const z = roomSet(); if (z && z !== prevSet) { const first = markSet(z); setTimeout(() => toast(`세트 효과 '${z.name}'! ${first ? '세트 도감에 새로 기록했어요' : '방 꾸미기와 옷이 딱 어울려요'}`, 3200), 300); } }
    roomScene.setBackground(drawRoomScene, roomMonth(), roomDeco());
    save(); renderHUD();
  }
  function openShop(mode) {
    shopMode = mode;
    if (mode === 'closet') {
      const have = (id) => id === 'none' || (state.wardrobe && state.wardrobe[id]) || basicOpen(id) || specialOpen(id);
      const all = SHOP.filter((x) => x.key === 'costume').flatMap((x) => x.items.map((it) => it[0])).filter(have);
      const seen = new Set(state.closetSeenIds || all.filter((id) => !basicOpen(id) || BASIC_COSTUMES.findIndex((b) => b[0] === id) < state.idx)); // 처음엔 이번 반기에 열린 것만 NEW
      closetNew = new Set(all.filter((id) => !seen.has(id)));
      state.closetSeenIds = all;
      state.shopSeen = wardCount(); $('#btn-closet').classList.remove('dot');
    }
    $('#shop-title').textContent = mode === 'closet' ? '의상실' : '방 꾸미기';
    if (window.setWinTitle) window.setWinTitle('#mdl-shop .panel', mode === 'closet' ? 'CLOSET' : 'DECO SHOP');
    $('#mdl-shop .shop-money').hidden = mode === 'closet';
    draft = JSON.parse(JSON.stringify(roomState()));
    renderShop(); openModal('#mdl-shop');
    const sl = $('#mdl-shop .wcol-main'); if (sl) sl.scrollTop = 0;
    keyHandler = (e) => { if (e.code === 'Escape') closeShop(); };
  }
  $('#btn-shop').addEventListener('click', () => openShop('room'));
  $('#btn-closet').addEventListener('click', () => openShop('closet'));
  $('#shop-close').addEventListener('click', closeShop);
  $('#shop-reset').addEventListener('click', () => {
    const rm = roomState();
    for (const key of ['wall', 'rug', 'bed', 'sdeco']) if (!ownedOf(rm, key, draft[key])) draft[key] = rm[key];
    for (const id of Object.keys(draft.on)) if (!ownedOf(rm, 'on', id)) delete draft.on[id];
    renderShop();
  });
  $('#shop-buy').addEventListener('click', () => {
    const rm = roomState(), cart = cartOf(), total = cart.reduce((n, k) => n + PRICE[k].price, 0);
    if (!cart.length || total > state.money) return;
    state.money -= total;
    for (const k of cart) rm.owned[k] = true;
    rm.wall = draft.wall; rm.rug = draft.rug; rm.bed = draft.bed; rm.sdeco = draft.sdeco || 'none'; rm.on = Object.assign({}, draft.on); rm.costume = draft.costume || 'none';
    if (!state.flags.logShop) { state.flags.logShop = 1; logEv('event', '내 방을 처음으로 꾸몄어요'); }
    MiniGames.SFX.init(); [784, 988, 1319].forEach((f, i) => setTimeout(() => MiniGames.SFX.tone(f, 0.08, 'triangle', 0.04), i * 70));
    toast(`구매 완료! 당근 -${total}`); achCheck();
    save(); renderShop(); renderHUD();
  });
  $('#shop-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const { key, id } = b.dataset;
    if (key === 'on') draft.on[id] = !draft.on[id]; else draft[key] = id;
    if (key === 'costume') { MiniGames.SFX.init(); MiniGames.SFX.tone(1175, 0.06, 'triangle', 0.04); renderShop(); return; }
    MiniGames.SFX.init(); MiniGames.SFX.tone(988, 0.06, 'triangle', 0.04);
    renderShop();
  });
  $('#btn-menu').addEventListener('click', () => openModal('#mdl-menu'));
  $('#menu-close').addEventListener('click', () => closeModal('#mdl-menu'));
  const setSwitch = (sel, on) => { const b = $(sel); if (b) b.setAttribute('aria-checked', on ? 'true' : 'false'); };
  // 3칸 선택 버튼 (진행 속도 · 글자 크기)
  function segment(sel, names, get, set) {
    const box = $(sel); box.innerHTML = names.map((n, i) => `<button type="button" role="radio" data-v="${i}">${n}</button>`).join('');
    const sync = () => box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', +b.dataset.v === get() ? 'true' : 'false'));
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; set(+b.dataset.v); sync(); });
    sync(); return sync;
  }
  function syncMiniToggle() { setSwitch('#menu-mini', !(state && state.flags.noMini)); }
  $('#btn-menu').addEventListener('click', syncMiniToggle);
  $('#menu-mini').addEventListener('click', () => { state.flags.noMini = !state.flags.noMini; syncMiniToggle(); save(); });
  // 글자 크기 (설정)
  const FONT_SIZES = [['보통', 1], ['크게', 1.12], ['아주 크게', 1.25]];
  let fontIdx = (() => { try { const v = +localStorage.getItem('bunnystar-font'); return v >= 0 && v < 3 ? v : 0; } catch (e) { return 0; } })();
  function applyFont() { document.documentElement.style.setProperty('--fsk', FONT_SIZES[fontIdx][1]); }
  applyFont();
  segment('#menu-font', FONT_SIZES.map((f) => f[0]), () => fontIdx, (v) => { fontIdx = v; try { localStorage.setItem('bunnystar-font', fontIdx); } catch (e) {} applyFont(); });
  const syncSpeed = segment('#menu-speed', SPEEDS.map((x) => x[0]), () => speedIdx, (v) => { speedIdx = v; try { localStorage.setItem('bunnystar-speed', speedIdx); } catch (e) {} });
  $('#btn-menu').addEventListener('click', syncSpeed);
  // 터치 조작 (폰·태블릿): 0 조이스틱 / 1 버튼(예전 방식: 방은 화면 터치, 미니게임은 버튼)
  let ctrlIdx = (() => { try { return +localStorage.getItem('bunnystar-ctrl') === 1 ? 1 : 0; } catch (e) { return 0; } })();
  const applyCtrl = () => document.body.classList.toggle('ctrl-btn', ctrlIdx === 1);
  applyCtrl();
  segment('#menu-ctrl', ['조이스틱', '버튼'], () => ctrlIdx, (v) => { ctrlIdx = v; try { localStorage.setItem('bunnystar-ctrl', v); } catch (e) {} applyCtrl(); });
  function syncBgm() { setSwitch('#menu-bgm', Bgm.on); }
  const VOL_KEY = 'bunnystar-vol';
  const vol = (() => { try { return Object.assign({ sfx: 0.5, bgm: 0.5 }, JSON.parse(localStorage.getItem(VOL_KEY)) || {}); } catch (e) { return { sfx: 0.5, bgm: 0.5 }; } })();
  // 스크롤을 막아 둔 창(작품 제안 등)이 포커스 이동으로 살짝 밀려 올라가는 것 되돌리기
  document.addEventListener('scroll', (e) => { const el = e.target; if (el && el.classList && el.classList.contains('panel') && el.parentElement && el.parentElement.classList.contains('modal') && getComputedStyle(el).overflowY === 'hidden' && el.scrollTop) el.scrollTop = 0; }, true);
  // ---------- 전체 화면 (모바일 웹) ----------
  // 안드로이드 크롬 등: 화면 전체로 + 가로 고정. 아이폰 사파리는 웹 페이지 전체 화면을 지원하지 않아 '홈 화면에 추가'를 안내한다
  const Full = {
    el: () => document.fullscreenElement || document.webkitFullscreenElement,
    can: () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled),
    standalone: () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true,
    async enter() {
      const d = document.documentElement;
      try { if (d.requestFullscreen) await d.requestFullscreen({ navigationUI: 'hide' }); else if (d.webkitRequestFullscreen) d.webkitRequestFullscreen(); } catch (e) { return false; }
      try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) {} // 지원하는 기기만
      return true;
    },
    exit() { try { if (document.exitFullscreen) document.exitFullscreen(); else if (document.webkitExitFullscreen) document.webkitExitFullscreen(); } catch (e) {} },
    async toggle() {
      if (Full.el()) { Full.exit(); return; }
      if (Full.standalone()) { toast('이미 전체 화면으로 열려 있어요.'); return; }
      if (!Full.can() || !(await Full.enter())) {
        const ios = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        toast(ios ? '아이폰은 사파리 [공유] → [홈 화면에 추가]로 열면 전체 화면이 돼요!' : '여기서는 전체 화면을 쓸 수 없어요. 게임 주소를 브라우저에서 바로 열거나 홈 화면에 추가해 주세요.', 4200);
      }
    },
    sync() {
      const on = !!Full.el() || Full.standalone();
      document.body.classList.toggle('is-full', on);
      const b = document.getElementById('menu-full'); if (b) b.setAttribute('aria-checked', on ? 'true' : 'false');
    },
  };
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, () => { Full.sync(); setTimeout(() => window.dispatchEvent(new Event('resize')), 120); }));
  for (const id of ['#full-btn', '#menu-full', '#rot-full']) { const b = $(id); if (b) b.addEventListener('click', () => Full.toggle()); }
  Full.sync();
  { // 아이폰·아이패드 사파리로 처음 들어오면 한 번만: 홈 화면에 추가하면 전체 화면
    const ios = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let seen = true; try { seen = !!localStorage.getItem('bunnystar-ios-hint'); } catch (e) {}
    if (ios && !Full.standalone() && window.top === window && !seen) {
      try { localStorage.setItem('bunnystar-ios-hint', '1'); } catch (e) {}
      setTimeout(() => toast('아이폰·아이패드는 사파리 [공유] → [홈 화면에 추가]로 열면 전체 화면으로 즐길 수 있어요!', 5200), 900);
    }
  }

  // 버튼을 누르면 작게 '뿅'
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button')) { try { MiniGames.SFX.init(); MiniGames.SFX.click(); } catch (er) {} } }, true);
  function applyVol() { MiniGames.SFX.gain = vol.sfx * 2; Bgm.setVolume(vol.bgm * 2); $('#vol-sfx').value = vol.sfx * 100; $('#vol-bgm').value = vol.bgm * 100; }
  for (const k of ['sfx', 'bgm']) $(`#vol-${k}`).addEventListener('input', (e) => {
    vol[k] = +e.target.value / 100; applyVol();
    try { localStorage.setItem(VOL_KEY, JSON.stringify(vol)); } catch (er) {}
    if (k === 'sfx') { MiniGames.SFX.init(); MiniGames.SFX.tone(988, 0.06, 'triangle', 0.05); }
  });
  applyVol();
  $('#btn-menu').addEventListener('click', syncBgm);
  $('#menu-bgm').addEventListener('click', () => { Bgm.setOn(!Bgm.on); syncBgm(); });

  // 미니게임 연습 (타이틀)
  function renderPractice() { // 카드마다 내 최고 등급·점수 (모든 회차·연습 합계)
    const best = MiniGames.best();
    $('#practice-list').innerHTML = MiniGames.INFO.map((m) => { const b = best[m.id];
      return `<button class="card" data-mini="${m.id}"><img src="${iconURL(m.icon)}" alt=""><span class="cn">${esc(m.name)}</span><span class="cd">${esc(m.act)}</span>${b ? `<span class="cbest grade-${b.g}" title="최고 기록">${window.pxSpan ? window.pxSpan(b.g) : b.g}<small>${Math.round(b.s * 100)}점</small></span>` : '<span class="cbest none">기록 없음</span>'}</button>`; }).join('');
    const nS = MiniGames.INFO.filter((m) => best[m.id] && best[m.id].g === 'S').length;
    $('.practice-note').textContent = `연습 모드는 능력치에 영향을 주지 않아요. S등급 ${nS} / ${MiniGames.INFO.length} — 모두 S면 업적 '연습벌레'!`;
  }
  renderPractice();
  $('#btn-practice').addEventListener('click', () => { renderPractice(); openModal('#mdl-practice'); });
  $('#practice-close').addEventListener('click', () => closeModal('#mdl-practice'));
  $('#practice-list').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-mini]'); if (!b) return;
    closeModal('#mdl-practice');
    titleScene.visible = false;
    document.body.classList.add('in-game'); // 연습도 게임 중과 같은 전체화면 배치
    await MiniGames.play(b.dataset.mini, { practice: true });
    document.body.classList.remove('in-game');
    titleScene.visible = true;
    renderPractice(); achCheck();
    openModal('#mdl-practice');
  });
  $('#dk-save').addEventListener('click', () => {
    toast(save() ? '저장했어요! (이 브라우저에 저장돼요. 다른 기기로 옮기려면 저장 코드를 만들어 두세요)' : '이 브라우저에선 저장할 수 없어요', 3200);
  });
  $('#menu-title').addEventListener('click', () => { save(); closeModal('#mdl-menu'); goTitle(); });

  // =========================================================
  // 타이틀 / 시작
  // =========================================================
  function goTitle() {
    Object.assign(BUNNY_LOOK, { glasses: false, fur: 'white', ear: 'up', tie: 'red' });
    $('#btn-continue').disabled = !anySave();
    show('scr-title');
  }
  // ---------- 회차 특전 (본 엔딩마다 하나씩) ----------
  const PERKS = [
    { end: 'none', name: '특전 없이', desc: '처음 그대로 시작해요', apply: () => {} },
    { end: 'business', name: '사업가의 비상금', desc: '시작 당근 +300', apply: (s) => { s.money += 300; } },
    { end: 'screen', name: '카메라 마스터', desc: '시작 매력 +8 · 인기 +5', apply: (s) => { s.stats.charm += 8; s.stats.fame += 5; } },
    { end: 'director', name: '연출가의 눈', desc: '시작 연출 +10 · 연기 +4', apply: (s) => { s.stats.direct += 10; s.stats.acting += 4; } },
    { end: 'professor', name: '교수님의 노트', desc: '시작 교양 +12 · 노래 +3', apply: (s) => { s.stats.intellect += 12; s.stats.vocal += 3; } },
    { end: 'veteran', name: '터줏대감의 체력', desc: '시작 최대 체력 +15', apply: (s) => { s.hpMax += 15; s.hp += 15; } },
    { end: 'troupe', name: '극단 당근노트의 대본', desc: '시작 연출 +6 · 비비 호감도 +4', apply: (s) => { s.stats.direct += 6; s.ttokki = { aff: 4, seen: -1 }; } },
    { end: 'duo', name: '라라의 듀엣 악보', desc: '시작 노래 +6 · 라라와의 우정 +1', apply: (s) => { s.stats.vocal += 6; s.flags.laraBond = 1; } },
    { end: 'star', name: '스타의 재능', desc: '시작 노래·춤·연기 +5 · 비비 호감도 +3', apply: (s) => { s.stats.vocal += 5; s.stats.dance += 5; s.stats.acting += 5; s.ttokki = { aff: 3, seen: -1 }; } },
  ];
  let perkPick = 'none';
  function renderPerks() {
    const rec = loadEndings();
    const open = PERKS.filter((p) => p.end === 'none' || rec[p.end]);
    $('#perk-box').hidden = open.length <= 1;
    if (!open.find((p) => p.end === perkPick)) perkPick = 'none';
    $('#perk-list').innerHTML = PERKS.map((p) => {
      const ok = p.end === 'none' || rec[p.end];
      const en = p.end !== 'none' && ENDING_BY_ID[p.end];
      return `<button type="button" class="perk ${p.end === perkPick ? 'on' : ''} ${ok ? '' : 'locked'}" data-perk="${p.end}" ${ok ? '' : 'disabled'}>
        <b>${ok ? esc(p.name) : '???'}</b><span>${ok ? esc(p.desc) : `'${esc(en.title)}' 엔딩을 보면 열려요`}</span></button>`;
    }).join('');
  }
  $('#perk-list').addEventListener('click', (e) => { const b = e.target.closest('[data-perk]'); if (!b || b.disabled) return; perkPick = b.dataset.perk; renderPerks(); });

  // =========================================================
  // 프롤로그: 뮤지컬 스타를 꿈꾸게 된 이야기 (건너뛰기 가능)
  // =========================================================
  const proScene = new ActivityScene($('#cv-pro'));
  const PROLOGUE = [
    { scene: 'pro_theater', chap: '1 · 꿈을 만난 날', lines: (n) => ['어린 시절, 처음으로 뮤지컬을 보러 간 날이었어요.', '무대 위 배우의 노래가 극장을 가득 채웠어요. 숨 쉬는 것도 잊을 만큼 매료되었어요.', `${n}: "나도… 언젠가 저 무대에 서고 싶어!"`] },
    { scene: 'pro_school', chap: '2 · 뮤지컬학과', lines: (n) => [`몇 년 뒤, ${josa(n, '은', '는')} 뮤지컬학과에 합격했어요.`, '옆자리엔 안경 쓴 동기 비비. "출석률 100%면 졸업 확률이 올라가." 첫마디부터 범상치 않았죠.'] },
    { scene: 'pro_practice', chap: '2 · 뮤지컬학과', lines: () => ['발이 퉁퉁 붓도록 춤을 추고, 넘어지면 다시 일어났어요.', '동기 라라는 늘 한 박자 먼저 앞서 나갔어요. 라라는 타고난 뮤지컬배우였어요.'] },
    { scene: 'pro_night', chap: '2 · 뮤지컬학과', lines: () => ['열심히 노력하는 것 말고는 할 수 있는 게 없었어요. 목이 쉴 만큼 노래하고, 밤새 대본을 외웠어요.', '연습실 불이 꺼지는 건 늘 새벽이었어요.'] },
    { scene: 'pro_grad', chap: '3 · 졸업', lines: (n) => ['드디어 졸업식 날.', `비비와 라라, 그리고 ${n}. 학사모가 하늘로 날아올랐어요.`, `${n}: "이제 무대로 갈 시간이야. 내 연기를 지켜봐 줘!"`] },
  ];
  function runPrologue() {
    return new Promise((resolve) => {
      const ov = $('#ovl-pro'), line = $('#pro-line');
      let si = 0, li = 0, typing = 0, timer = 0, ended = false;
      const finish = () => {
        if (ended) return; ended = true;
        clearInterval(typing); clearTimeout(timer);
        ov.hidden = true; proScene.visible = false; keyHandler = null; document.body.classList.remove('in-prologue');
        resolve();
      };
      const nextLine = () => {
        clearTimeout(timer);
        if (typing) { clearInterval(typing); typing = 0; line.textContent = line.dataset.full; line.classList.remove('typing'); schedule(); return; }
        li++;
        if (li >= PROLOGUE[si].lines(state.name).length) { si++; li = 0; if (si >= PROLOGUE.length) return finish(); playScene(); }
        typeLine();
      };
      const schedule = () => { clearTimeout(timer); timer = setTimeout(nextLine, 2400 * speedK()); };
      const typeLine = () => {
        const t = PROLOGUE[si].lines(state.name)[li];
        line.dataset.full = t; line.textContent = ''; line.classList.add('typing');
        let i = 0;
        typing = setInterval(() => { i++; line.textContent = t.slice(0, i); if (i >= t.length) { clearInterval(typing); typing = 0; line.classList.remove('typing'); schedule(); } }, 45 * speedK());
        $('#pro-step').textContent = `${si + 1} / ${PROLOGUE.length}`;
      };
      const playScene = () => {
        const sc = PROLOGUE[si];
        proScene.play(sc.scene, { month: 4 });
        $('#pro-chap').textContent = `PROLOGUE ${sc.chap}`;
        const fr = $('#pro-frame'); fr.classList.remove('fadein'); void fr.offsetWidth; fr.classList.add('fadein');
      };
      $('#pro-skip').onclick = finish;
      $('#pro-frame').onclick = nextLine;
      keyHandler = (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); nextLine(); } if (e.code === 'Escape') finish(); };
      ov.hidden = false; proScene.visible = true; document.body.classList.add('in-prologue');
      Bgm.play('prologue');
      playScene(); typeLine();
    });
  }

  // =========================================================
  // 데뷔작 고르기: 대극장 앙상블 / 소·중극장 / 다른 작품 오디션
  // =========================================================
  const MINI_FOR = { vocal: 'rhythm', dance: 'dance', acting: 'acting' };
  const withRo = (w) => { const c = w.charCodeAt(w.length - 1), j = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0; return w + (j === 0 || j === 8 ? '로' : '으로'); }; // ㄹ받침은 '로'
  const topStat = (x) => Object.entries(x.w).sort((a, b) => b[1] - a[1])[0][0];
  function debutCard(kind, o, extra) {
    const x = SHOW_BY_ID[o.id];
    const label = { large: '대극장 작품', small: '소·중극장 작품', aud: '오디션' }[kind];
    return `<button class="debut-card ${kind}" data-kind="${kind}" ${o.idx !== undefined ? `data-idx="${o.idx}"` : ''}>
      <span class="dk">${label}</span><b>〈${esc(x.title)}〉 ${ROLES[o.role].name}${kind === 'aud' ? ' 오디션' : ''}</b>
      <span class="dm">${esc(x.genre)} · ${SIZES[x.size].name} · ${x.seasons * 6}개월 공연</span>
      <span class="ds">${esc(x.synopsis.length > 70 ? x.synopsis.slice(0, 68) + '…' : x.synopsis)}</span>
      <span class="chips">${extra}</span></button>`;
  }
  // 데뷔 오디션 합격선 (0.4~0.7): 지금 실력보다 요구치가 높을수록 올라감
  function passLine(o) { const x = SHOW_BY_ID[o.id]; const gap = ROLES[o.role].need + SIZES[x.size].need - showSkill(state, x); return Math.max(0.4, Math.min(0.7, 0.4 + gap / 150)); }
  const DEBUT_COACH_KEY = 'bunnystar-coach-debut';
  const DEBUT_COACH1 = [
    ['#debut-list [data-kind=large]', '대극장 작품', '큰 무대의 앙상블(여러 명이 함께 서는 배역)로 바로 데뷔해요. 팬은 천천히 늘지만 당근과 능력치가 꾸준히 올라요. 처음이라면 추천!'],
    ['#debut-list [data-kind=small]', '소·중극장 작품', '작은 무대의 조연으로 바로 데뷔해요. 관객과 가까워서 팬이 빨리 늘지만, 공연마다 당근·능력치가 들쭉날쭉해요.'],
    ['#debut-list [data-kind=aud-list]', '오디션', '작품 3개 중 하나를 골라 미니게임으로 오디션을 봐요. 합격하면 처음부터 더 큰 배역! 떨어지면 다른 작품의 앙상블로 데뷔해요.'],
    ['#debut-list', '카드를 누르면 바로 결정!', '대극장·소극장 카드는 누르는 순간 데뷔작이 정해져요. 천천히 읽어 보고 골라 주세요. 이 안내는 오른쪽 위 ? 버튼에서도 볼 수 있어요.'],
  ];
  const DEBUT_COACH2 = [
    ['#debut-list .debut-card .chips', '카드 아래를 확인하세요', '작품마다 오디션 미니게임이 달라요. 미니게임 이름, 난이도, 합격선을 보고 고르세요. 처음이라면 "해볼 만함"을 추천해요.'],
    ['#debut-list', '누르면 바로 오디션 시작', '카드를 누르면 미니게임이 시작돼요. 시작 전에 하는 방법이 먼저 나와요. 합격선 점수를 넘으면 합격!'],
    ['#debut-back', '마음이 바뀌었다면', '◀ 뒤로를 누르면 대극장·소극장 작품으로 돌아가요.'],
  ];
  const debutCoachSeen = (k) => { try { return (JSON.parse(localStorage.getItem(DEBUT_COACH_KEY)) || {})[k]; } catch (e) { return true; } };
  const debutCoachMark = (k) => { try { const d = JSON.parse(localStorage.getItem(DEBUT_COACH_KEY)) || {}; d[k] = 1; localStorage.setItem(DEBUT_COACH_KEY, JSON.stringify(d)); } catch (e) {} };
  function chooseDebut() {
    return new Promise((resolve) => {
      const opts = debutOptions(state);
      const list = $('#debut-list'), row = $('#debut-row');
      const done = (c, msg, tag) => {
        const x = SHOW_BY_ID[c.id];
        state.contracts = [{ id: c.id, role: c.role, left: x.seasons, total: x.seasons, mode: c.mode }];
        state.played = { [c.id]: { n: 1, role: c.role } }; ShowDex.add(c.id, c.role, 1, Object.assign(dexRun(c.role), { debut: true }));
        state.counts.shows = (state.counts.shows || 0) + 1;
        state.debut = { title: x.title, role: ROLES[c.role].name };
        state.offers = []; state.offerIdx = state.idx; state.offerDone = state.idx; // 첫 반기는 데뷔작으로 시작
        if (state.log && state.log[0]) state.log[0].x = `〈${x.title}〉 ${withRo(ROLES[c.role].name)} 데뷔`;
        if (tag) logEv('rank', tag);
        $('#debut-title').textContent = '데뷔 확정!';
        $('#debut-help').textContent = '';
        list.innerHTML = `<div class="debut-result">${msg}</div>`;
        row.innerHTML = '<button class="btn primary" id="debut-go">방으로 가기 ▶</button>';
        $('#debut-go').onclick = () => { $('#mdl-debut').hidden = true; document.body.classList.remove('in-prologue'); resolve(); };
        save();
      };
      const step1 = () => {
        $('#debut-title').textContent = '데뷔작 고르기';
        $('#debut-help').textContent = '졸업 후 첫 무대! 어떤 작품으로 데뷔할까요? 데뷔작은 반년~1년 동안 공연해요.';
        list.innerHTML =
          (opts.large ? debutCard('large', opts.large, '<span>팬 조금씩</span><span class="up">당근·능력치 안정적</span><span>앙상블</span>') : '') +
          (opts.small ? debutCard('small', opts.small, '<span class="up">팬 많이</span><span class="warn">당근·능력치 들쭉날쭉</span><span>조연</span>') : '') +
          `<button class="debut-card aud" data-kind="aud-list"><span class="dk">다른 작품 오디션</span><b>오디션 보러 가기</b>
            <span class="dm">작품 3개 중 하나를 골라 오디션</span><span class="ds">붙으면 처음부터 더 큰 배역! 작품마다 중요한 재능과 미니게임이 달라요. 떨어지면 다른 작품 앙상블로 데뷔해요.</span>
            <span class="chips"><span class="up">더 큰 배역</span><span class="warn">미니게임으로 합격 결정</span><span>작품마다 달라요</span></span></button>`;
        row.innerHTML = '';
        if (!debutCoachSeen('s1')) setTimeout(() => coachTour(DEBUT_COACH1, () => debutCoachMark('s1')), 450);
      };
      const step2 = () => {
        $('#debut-title').textContent = '오디션 볼 작품 고르기';
        $('#debut-help').textContent = '작품마다 가장 중요한 재능으로 미니게임 오디션을 봐요. 지금 실력보다 요구치가 높을수록 합격선이 높아져요.';
        list.innerHTML = opts.auds.map((o, i) => {
          const x = SHOW_BY_ID[o.id], k = topStat(x), need = ROLES[o.role].need + SIZES[x.size].need, gap = need - showSkill(state, x);
          const diff = gap > 38 ? ['어려움', 'warn'] : gap > 22 ? ['보통', ''] : ['해볼 만함', 'up'];
          return debutCard('aud', Object.assign({ idx: i }, o), `<span>${STAT_NAME[k]} 중심</span><span>미니게임: ${MiniGames.INFO.find((m) => m.id === MINI_FOR[k]).name}</span><span class="${diff[1]}">난이도 ${diff[0]}</span><span>합격선 ${Math.round(passLine(o) * 100)}점</span>`);
        }).join('');
        row.innerHTML = '<button class="btn" id="debut-back">◀ 뒤로</button>';
        $('#debut-back').onclick = step1;
        if (!debutCoachSeen('s2')) setTimeout(() => coachTour(DEBUT_COACH2, () => debutCoachMark('s2')), 350);
      };
      list.onclick = async (e) => {
        const b = e.target.closest('[data-kind]'); if (!b) return;
        const kind = b.dataset.kind;
        if (kind === 'aud-list') return step2();
        if (kind === 'large') return done(opts.large, `대극장 〈${SHOW_BY_ID[opts.large.id].title}〉 앙상블로 데뷔해요! 큰 무대에서 차근차근 실력을 쌓아요. 팬은 천천히, 대신 출연료와 성장은 늘 고르게.`);
        if (kind === 'small') return done(opts.small, `${SIZES[SHOW_BY_ID[opts.small.id].size].name} 〈${SHOW_BY_ID[opts.small.id].title}〉 조연으로 데뷔해요! 관객과 가까운 무대라 팬은 빨리 늘지만, 출연료와 성장은 공연마다 들쭉날쭉해요.`);
        if (kind === 'aud') {
          const o = opts.auds[+b.dataset.idx], x = SHOW_BY_ID[o.id], k = topStat(x);
          const pass = passLine(o);
          $('#mdl-debut').hidden = true;
          const r = await MiniGames.play(MINI_FOR[k], { short: true });
          $('#mdl-debut').hidden = false;
          if (r && r.score >= pass) {
            applyFx(state, { fame: 3, stress: -5 });
            return done(o, `합격!! 〈${x.title}〉 ${withRo(ROLES[o.role].name)} 데뷔해요! 심사위원이 "신인답지 않다"며 웃었어요. (인기 +3)`, `데뷔 오디션 합격 — 〈${x.title}〉 ${ROLES[o.role].name}`);
          }
          const pool = SHOWS.filter((y) => y.size === 'mid' && y.minRank === 0 && y.fixedRole === undefined && y.id !== o.id);
          const fb = pool[Math.floor(Math.random() * pool.length)];
          applyFx(state, { stress: 6 });
          return done({ id: fb.id, role: 0 }, `${r ? `아쉽게 불합격… (${Math.round(r.score * 100)}점, 합격선 ${Math.round(pass * 100)}점)` : '오디션장을 나와 버렸어요…'}\n그래도 ${josa(state.name, '은', '는')} "괜찮아, 아쟈아쟈!" 하고 웃었어요.\n마침 소식을 들은 〈${fb.title}〉에서 앙상블 자리를 제안해 줬어요. 여기서부터 시작!`);
        }
      };
      step1();
      // 이 창의 ? 버튼은 게임 도움말 대신 지금 화면의 카드 안내를 다시 보여 줌
      const q = $('#mdl-debut .wb-help');
      if (q && !q.dataset.debutCoach) { q.dataset.debutCoach = '1'; q.title = '카드 설명 다시 보기';
        q.addEventListener('click', (e) => { e.stopImmediatePropagation(); coachTour($('#debut-back') ? DEBUT_COACH2 : DEBUT_COACH1); }, true); }
      $('#mdl-debut').hidden = false; document.body.classList.add('in-prologue');
      Bgm.play('room');
    });
  }

  // ---------- 나의 토끼 만들기: 외형 + 롤모델 ----------
  const mk = { fur: 'white', ear: 'up', tie: 'red' };
  function renderMaker() {
    const sw = (id, list, cur, color) => { $(id).innerHTML = Object.entries(list).map(([k, v]) => color
      ? `<button type="button" class="c ${k === cur ? 'on' : ''}" data-k="${k}" title="${esc(v.name)}" aria-label="${esc(v.name)}" style="background:${v.c[0]}"></button>`
      : `<button type="button" class="${k === cur ? 'on' : ''}" data-k="${k}">${esc(v)}</button>`).join(''); };
    sw('#mk-fur', LOOK_FUR, mk.fur, true); sw('#mk-ear', LOOK_EAR, mk.ear, false); sw('#mk-tie', LOOK_TIE, mk.tie, true);
    const cv = $('#mk-bunny'); cv.width = SPRITE_W; cv.height = SPRITE_H;
    const g = cv.getContext('2d'); g.clearRect(0, 0, SPRITE_W, SPRITE_H);
    g.drawImage(getBunnyFrame('cheer', { happy: true, look: { fur: mk.fur, ear: mk.ear, tie: mk.tie, glasses: false } }), 0, 0);
  }
  for (const [id, key] of [['#mk-fur', 'fur'], ['#mk-ear', 'ear'], ['#mk-tie', 'tie']]) {
    $(id).addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; mk[key] = b.dataset.k; renderMaker(); });
  }
  $('#btn-new').addEventListener('click', () => openSlots('new', () => {
    $('#name-input').value = '토끼';
    Object.assign(mk, { fur: 'white', ear: 'up', tie: 'red' });
    renderMaker();
    renderPerks();
    openModal('#mdl-name');
    setTimeout(() => $('#name-input').select(), 50);
  }));
  $('#name-cancel').addEventListener('click', () => closeModal('#mdl-name'));
  const TAKEN_NAMES = ['비비', '라라', '포포', '샤샤', '모카'];
  $('#name-form').addEventListener('submit', (e) => {
    e.preventDefault(); wantLandscape();
    const name = $('#name-input').value.trim().slice(0, 6) || '토끼';
    if (TAKEN_NAMES.includes(name.replace(/\s+/g, ''))) { // 게임 속 다른 캐릭터 이름은 못 쓴다
      toast(`'${name}'은(는) 게임에 나오는 친구 이름이에요. 다른 이름을 지어 주세요.`, 2400); $('#name-input').select(); return;
    }
    closeModal('#mdl-name');
    state = newState(name);
    state.log = [{ i: 0, t: 'start', x: '〈달토끼의 노래〉 앙상블로 데뷔' }];
    state.look = { fur: mk.fur, ear: mk.ear, tie: mk.tie };
    const perk = PERKS.find((p) => p.end === perkPick);
    if (perk && perk.end !== 'none') { perk.apply(state); state.perk = perk.end; state.log.push({ i: 0, t: 'event', x: `회차 특전: ${perk.name}` }); }
    state.playId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    syncLook();
    runPrologue().then(chooseDebut).then(() => startHome(true));
  });
  $('#btn-continue').addEventListener('click', () => openSlots('load', (n) => {
    const s = loadSave(n); if (!s) return;
    wantLandscape(); state = s; startHome(false);
  }));

  function startHome(fresh) {
    syncLook();
    roomScene.setBackground(drawRoomScene, roomMonth(), roomDeco());
    roomScene.bunny.x = 110 + roomScene.roomDX; roomScene.bunny.y = SCENE_FLOOR;
    renderHUD();
    show('scr-home');
    save();
    say(fresh ? `나는 데뷔 1년차 뮤지컬 배우 ${state.name}! 20주년엔 꼭 스타가 될 거야! 아쟈아쟈!` : '다시 왔구나! 오늘도 무대로 가자! 아쟈아쟈!', 4);
    if (fresh) setTimeout(() => { if (state && state.idx === 0 && $('#mdl-friend').hidden) openFriend(Friend.tutorial(state)); }, 1600);
  }

  goTitle();
  window.__game = { get state() { return state; }, set state(v) { state = v; }, runTurn: (a) => runTurn(a), event: (ev, m) => runOneEvent(ev, m), visit: () => maybeVisit(), refreshRoom: () => refreshRoom(), roomWeather: () => roomWeather(), roomNight: () => roomNight(), roomScene, friendScene, titleScene, runScene, showEnding, newState };
})();
