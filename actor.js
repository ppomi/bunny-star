// 토끼 액터(이동·점프·애니메이션) + 파티클
const PHYS = {
  MAX_SPEED: 70, ACCEL: 800, AIR_ACCEL: 560, FRICTION: 1000,
  GRAVITY: 1000, JUMP_V: 300, MAX_FALL: 360,
};

class BunnyActor {
  constructor(x, y) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.hw = 4; this.h = 28; this.facing = 1; this.onGround = true;
    this.coyote = 0; this.jumpBuffer = 0; this.landTimer = 0; this.walkTimer = 0;
    this.blinkTimer = 2; this.blinking = 0; this.twitchTimer = 4; this.twitching = 0; this.idleTime = 0;
    this.forced = null;   // 활동 장면에서 포즈 고정 { frames:[..], fps, prop }
    this.trick = null;    // 공중 묘기 { type: 'split' | 'starJump' | 'flip', t }
    this.pendingTrick = null; this.pendingT = 0;
    this.prop = null;     // 손에 든 소품 이름
    this.onJump = null; this.onLand = null;
  }

  update(dt, ctrl, world) {
    if (!(dt > 0)) return; // 시간이 거꾸로 가면 충돌 계산이 뒤집혀 바닥 밑으로 빠진다
    const b = this;
    const dir = ctrl.dir || 0;
    if (dir !== 0) {
      const a = b.onGround ? PHYS.ACCEL : PHYS.AIR_ACCEL;
      b.vx += dir * a * dt;
      if (Math.sign(b.vx) !== dir && b.onGround) b.vx += dir * PHYS.FRICTION * dt;
      const max = ctrl.speed || PHYS.MAX_SPEED;
      b.vx = Math.max(-max, Math.min(max, b.vx));
      b.facing = dir;
    } else if (b.onGround) {
      const f = PHYS.FRICTION * dt;
      b.vx = Math.abs(b.vx) <= f ? 0 : b.vx - Math.sign(b.vx) * f;
    } else {
      b.vx *= Math.pow(0.2, dt);
    }

    if (ctrl.jumpEdge) b.jumpBuffer = 0.12;
    b.coyote = b.onGround ? 0.09 : b.coyote - dt;
    b.jumpBuffer -= dt;
    b.pendingT -= dt;
    if (b.pendingT <= 0) b.pendingTrick = null;
    if (b.jumpBuffer > 0 && b.coyote > 0) {
      b.vy = -PHYS.JUMP_V; b.onGround = false; b.coyote = 0; b.jumpBuffer = 0;
      if (b.pendingTrick) {
        b.trick = { type: b.pendingTrick, t: 0, y0: b.y }; b.pendingTrick = null;
        if (b.trick.type === 'tumble') { b.vy = -PHYS.JUMP_V * 0.82; b.vx = (b.facing || 1) * Math.max(Math.abs(b.vx), 95); } // 텀블링: 낮고 앞으로
      }
      if (b.onJump) b.onJump(b);
    }
    if (b.trick) b.trick.t += dt;
    if (!ctrl.jumpHeld && b.vy < -110) b.vy = -110;
    b.vy = Math.min(PHYS.MAX_FALL, b.vy + PHYS.GRAVITY * dt);

    b.x += b.vx * dt;
    for (const r of world.solids) {
      if (r.oneWay || !b._overlaps(r)) continue;
      if (b.vx > 0) b.x = r.x - b.hw; else if (b.vx < 0) b.x = r.x + r.w + b.hw;
      b.vx = 0;
    }
    if (b.x < world.left) { b.x = world.left; b.vx = 0; }
    if (b.x > world.right) { b.x = world.right; b.vx = 0; }

    const wasOnGround = b.onGround, fallSpeed = b.vy, prevY = b.y;
    b.y += b.vy * dt;
    b.onGround = false;
    for (const r of world.solids) {
      if (!b._overlaps(r)) continue;
      if (r.oneWay) {
        if (b.vy >= 0 && prevY <= r.y + 0.01) { b.y = r.y; b.vy = 0; b.onGround = true; }
        continue;
      }
      if (b.vy > 0) { b.y = r.y; b.onGround = true; } else { b.y = r.y + r.h + b.h; }
      b.vy = 0;
    }
    if (b.onGround && b.trick && b.trick.t > 0.05) b.trick = null; // 착지하면 묘기 끝
    if (!wasOnGround && b.onGround && fallSpeed > 120) {
      b.landTimer = 0.1;
      if (b.onLand) b.onLand(b);
    }

    b.landTimer -= dt;
    if (b.onGround && Math.abs(b.vx) > 8) b.walkTimer += dt * (0.5 + Math.abs(b.vx) / PHYS.MAX_SPEED);
    else b.walkTimer = 0;
    b.idleTime = (b.onGround && dir === 0 && Math.abs(b.vx) < 1) ? b.idleTime + dt : 0;

    b.blinkTimer -= dt;
    if (b.blinkTimer <= 0) { b.blinking = 0.12; b.blinkTimer = 2 + Math.random() * 3; }
    b.blinking -= dt;
    b.twitchTimer -= dt;
    if (b.twitchTimer <= 0) { b.twitching = 0.35; b.twitchTimer = 3 + Math.random() * 4; }
    b.twitching -= dt;
  }

  // 다음 점프를 묘기로 (type 생략 시 무작위)
  queueTrick(type) {
    this.pendingTrick = type || ['split', 'starJump', 'flip', 'tumble'][Math.floor(Math.random() * 4)];
    this.pendingT = 0.2;
  }
  // 점프할 때마다 굴리는 묘기 주사위: 절반은 그냥 점프, 가끔 스플릿·스타 점프·공중제비·텀블링
  static randomTrick() {
    const r = Math.random();
    return r < 0.48 ? null : r < 0.64 ? 'split' : r < 0.77 ? 'starJump' : r < 0.89 ? 'flip' : 'tumble';
  }

  _overlaps(r) {
    return this.x - this.hw < r.x + r.w && this.x + this.hw > r.x && this.y - this.h < r.y + r.h && this.y > r.y;
  }

  pose(time) {
    if (this.forced) {
      const f = this.forced;
      return f.frames[Math.floor(time * (f.fps || 2)) % f.frames.length];
    }
    if (!this.onGround && this.trick) {
      const tr = this.trick;
      if (tr.type === 'flip') return tr.t < 0.06 ? 'jump' : 'tuck';
      if (tr.type === 'tumble') return tr.t < 0.04 ? 'jump' : 'starJump';
      return tr.t < 0.1 ? 'jump' : this.vy < 170 ? tr.type : 'fall';
    }
    if (!this.onGround) return this.vy < 0 ? 'jump' : 'fall';
    if (this.landTimer > 0) return 'land';
    if (this.walkTimer > 0) return 'walk' + (Math.floor(this.walkTimer * 10) % 4);
    return 'idle' + (Math.floor(time * 1.6) % 2);
  }

  draw(ctx, time, solids) {
    const bx = Math.round(this.x), by = Math.round(this.y);
    // 그림자
    let gy = by;
    if (solids) {
      gy = 9999;
      for (const r of solids) if (this.x + 3 > r.x && this.x - 3 < r.x + r.w && r.y >= this.y - 0.5 && r.y < gy) gy = r.y;
      if (gy === 9999) gy = by;
    }
    const hgt = Math.max(0, gy - this.y);
    const sw = Math.max(4, 12 - Math.floor(hgt / 6));
    ctx.fillStyle = 'rgba(40,10,40,0.28)';
    ctx.fillRect(bx - (sw >> 1), gy, sw, 1);
    ctx.fillRect(bx - (sw >> 1) + 1, gy + 1, sw - 2, 1);

    const poseName = this.pose(time);
    const calm = this.onGround && !this.forced;
    const frame = getBunnyFrame(poseName, {
      blink: this.blinking > 0 && calm,
      bent: this.twitching > 0 && calm && this.walkTimer === 0,
      happy: calm && this.idleTime > 6 && (Math.floor(time * 0.5) % 2 === 0),
    });
    ctx.save();
    if (this.facing < 0) { ctx.translate(bx * 2, 0); ctx.scale(-1, 1); }
    const ox = bx - SPRITE_W / 2, oy = by - SPRITE_H;
    const spin = this.trick && !this.onGround && ((this.trick.type === 'flip' && this.trick.t >= 0.06) || (this.trick.type === 'tumble' && this.trick.t >= 0.04));
    if (spin) {
      // 공중제비(뒤로 웅크려 돌기)·텀블링(옆으로 재주넘기): 귀를 짧게 눌러 웅크린 몸을 90도씩 돌려 (도트가 깨지지 않게),
      // 점프 높이에 맞춰 착지 직전에 딱 한 바퀴를 마친다 (거꾸로 매달린 귀가 보이지 않게)
      const tr = this.trick, tum = tr.type === 'tumble', t0 = tum ? 0.04 : 0.06;
      if (tr.y0 == null) tr.y0 = this.y;
      const h = Math.max(0, tr.y0 - this.y), g = PHYS.GRAVITY;
      const left = (-this.vy + Math.sqrt(this.vy * this.vy + 2 * g * h)) / g; // 이륙 높이로 돌아올 때까지 남은 시간
      const run = Math.max(0, tr.t - t0), pr = Math.min(0.999, run / Math.max(0.05, run + left));
      const q = Math.floor(pr * 4), img = spinSprite(frame, poseName, this.costume, this.prop);
      ctx.translate(bx, by - 12); ctx.rotate((tum ? 1 : -1) * q * Math.PI / 2);
      ctx.drawImage(img.c, -img.cx, -img.cy);
      ctx.restore();
      return;
    }
    if (this.costume) drawCostume(ctx, this.costume, poseName, ox, oy, 'back');
    ctx.drawImage(frame, ox, oy);
    if (this.costume) drawCostume(ctx, this.costume, poseName, ox, oy, 'front', frame);
    if (this.prop && PROPS[this.prop]) {
      const [hx, hy] = bunnyHand(poseName);
      const pr = PROPS[this.prop];
      drawPixelMap(ctx, pr.map, ox + hx - pr.hx, oy + hy - pr.hy, PROP_PAL);
    }
    ctx.restore();
  }
}

// 공중제비용 몸: 의상·소품까지 한 장에 그리고, 귀는 뒤로 접어 웅크린 공 모양으로 (포즈·의상·소품별 캐시)
function spinSprite(frame, poseName, costume, prop) {
  const key = poseName + '|' + (costume || '') + '|' + (prop || '');
  const per = frame.__spin || (frame.__spin = {}); // 털색·귀 모양이 바뀌면 frame도 바뀌므로 frame마다 따로 둔다
  if (per[key]) return per[key];
  const S = 40, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const ox = (S - SPRITE_W) >> 1, oy = S - SPRITE_H - 4;
  if (costume) drawCostume(g, costume, poseName, ox, oy, 'back');
  g.drawImage(frame, ox, oy);
  if (costume) drawCostume(g, costume, poseName, ox, oy, 'front', frame);
  if (prop && PROPS[prop]) { const [hx, hy] = bunnyHand(poseName), pr = PROPS[prop]; drawPixelMap(g, pr.map, ox + hx - pr.hx, oy + hy - pr.hy, PROP_PAL); }
  // 귀 찾기: 위에서부터 두 갈래로 갈라진 줄(귀)이 끝나고 머리가 시작되는 줄
  const d = g.getImageData(0, 0, S, S).data;
  const runs = (y) => { let n = 0, on = false, px = 0; for (let x = 0; x < S; x++) { const a = d[(y * S + x) * 4 + 3] > 0; if (a) px++; if (a && !on) n++; on = a; } return [n, px]; };
  let top = 0; while (top < S && !runs(top)[1]) top++;
  let head = top; while (head < S && runs(head)[0] >= 2) head++;
  let cy = (top + S - 4) / 2;
  if (!costume && head - top >= 4 && head < S) {
    // 귀를 짧게 눌러 붙인다 (웅크린 공 모양 — 거꾸로 돌아도 귀가 늘어져 보이지 않게)
    const L = head - top, k = Math.max(2, Math.round(L * 0.4)), ear = document.createElement('canvas'); ear.width = S; ear.height = L;
    ear.getContext('2d').drawImage(c, 0, top, S, L, 0, 0, S, L);
    g.clearRect(0, top, S, L);
    g.drawImage(ear, 0, 0, S, L, 0, head - k, S, k);
    top = head - k; cy = (top + S - 4) / 2;
  }
  return (per[key] = { c, cx: S / 2, cy: Math.round(cy) });
}

// 손에 쥐는 소품 (hx, hy = 손잡이 위치)
const PROP_PAL = {
  o: '#4a3047', g: '#cfc6dd', k: '#7b6f8c', y: '#ffd166', w: '#fffafd', b: '#b07a43', w: '#fffaf4',
  c: '#a0623c', r: '#e8435a', p: '#ff8fab', s: '#e6d6d8', a: '#ff9a3c', G: '#6cc04a', B: '#5fa8ff', V: '#a874d8', P: '#ffd1e3', S: '#efe3c8', W: '#fff8e8',
};
const PROPS = {
  mic: { hx: 1, hy: 4, map: ['.oo.', 'oggo', 'oggo', '.oo.', '.ok.', '.ok.', '.oo.'] },
  cup: { hx: 1, hy: 1, map: ['.s.s', 'oooo', 'owwo', 'owwo', '.oo.'] },
  broom: { hx: 1, hy: 2, map: ['.o.', 'obo', 'obo', 'obo', 'obo', 'obo', 'obo', 'oyyo', 'oyyyo', 'oyoyo'] },
  balloon: { hx: 1, hy: 9, map: ['.ooo.', 'orrro', 'orwro', 'orrro', '.ooo.', '..o..', '.o...', '..o..', '.o...', '.o...'] },
  trophy: { hx: 3, hy: 8, map: ['o.oooo.o', 'oyyyyyyo', 'oyywyyyo', '.oyyyyo.', '..oyyo..', '...yy...', '..oyyo..', '.oooooo.', '.oyyyyo.'] },
  carrot: { hx: 1, hy: 4, map: ['.G.G', '..G.', '.oo.', 'oaao', 'oaao', '.oao', '..o.'] },
  script: { hx: 1, hy: 2, map: ['oooo', 'owwo', 'okwo', 'owko', 'oooo'] },
  diploma: { hx: 3, hy: 2, map: ['ooooooo', 'owwrwwo', 'owwrwwo', 'ooooooo'] },
  gift: { hx: 2, hy: 4, map: ['.r.r.', 'oorroo', 'oprrpo', 'oprrpo', 'oooooo'] },
  letter: { hx: 1, hy: 2, map: ['oooooo', 'owwwwo', 'owppwo', 'owwwwo', 'oooooo'] },
  // 의상과 어울리는 소품 (연차가 쌓이면 하나씩 생긴다)
  mask: { hx: 2, hy: 6, map: ['.oooo.', 'oyyyyo', 'owoowo', 'oyyyyo', '.oooo.', '..k...', '..k...', '..k...'] },
  cane: { hx: 3, hy: 4, map: ['.kkk', 'k..k', '...k', '...k', '...k', '...k', '...k', '...k', '...k'] },
  fan: { hx: 6, hy: 10, map: ['....ooooo....', '..ooWSWSWoo..', '.oWSWSWSWSWo.', 'oWSWSWSWSWSWo', 'obWSWSWSWSWbo', '.obSWSWSWSbo.', '..obSWSWSbo..', '...obbbbbo...', '....obbbo....', '.....obo.....', '......o......', '......r......', '.....rrr.....'] }, // 대나무 접이부채 (크림 한지 + 대나무 살 + 빨간 술)
  scepter: { hx: 1, hy: 5, map: ['.y.', 'yry', '.y.', '.y.', '.y.', '.y.', '.y.', '.y.'] },
  // 당근 깃발: 깃대 끝에 오른쪽을 가리키는 당근 천 (잎은 깃대 쪽)
  flag: { hx: 0, hy: 8, map: ['kG.G.....', 'k.GG.....', 'kooooo...', 'koaaaaoo.', 'koawaaaao', 'koaaaoo..', 'kooo.....', 'k........', 'k........', 'k........'] },
  bouquet: { hx: 2, hy: 5, map: ['.rpr.', 'prwrp', '.rpr.', '.GGG.', '..G..', '..G..'] },
  bat: { hx: 1, hy: 7, map: ['.oo', 'obo', 'obo', 'obo', 'obo', '.bo', '.bo', '.ko', '.oo'] }, // 야구 배트
  rifle: { hx: 1, hy: 10, map: ['.o.', '.k.', '.k.', '.k.', '.k.', '.k.', '.k.', '.k.', '.k.', 'okk', 'oko', 'obo', 'obbo', 'obbo', '.oo'] }, // 장총 (긴 총열)
  baton: { hx: 0, hy: 5, map: ['w', 'w', 'w', 'w', 'w', 'o', 'o'] }, // 지휘봉
  pillow: { hx: 2, hy: 2, map: ['oooooo', 'owwwwo', 'owwpwo', 'owwwwo', 'oooooo'] }, // 베개
  // 무지개 깃발: 깃대 끝에 여섯 빛깔 줄무늬 천
  rflag: { hx: 0, hy: 10, map: ['k........', 'koooooooo', 'korrrrrro', 'koaaaaaao', 'koyyyyyyo', 'koGGGGGGo', 'koBBBBBBo', 'koVVVVVVo', 'koooooooo', 'k........', 'k........', 'k........', 'k........'] },
  wand: { hx: 2, hy: 5, map: ['..y..', '.yyy.', 'yywyy', '.yyy.', '.y.y.', '..k..', '..k..', '..k..'] },
};

function drawPixelMap(ctx, rows, x, y, pal) {
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][i];
      if (ch === '.') continue;
      ctx.fillStyle = pal[ch];
      ctx.fillRect(x + i, y + j, 1, 1);
    }
}

// ---------- 파티클 ----------
const NOTE_COLORS = ['#ffd166', '#ff8fab', '#8be9fd', '#c3f584'];
const PSHAPES = {
  note: ['..xx', '..xx', '..x.', '..x.', 'xxx.', 'xxx.'],
  note2: ['.xxx', '.x.x', '.x.x', 'xx.x', 'xxxx', 'xx..'],
  heart: ['xx.xx', 'xxxxx', 'xxxxx', '.xxx.', '..x..'],
  star: ['..x..', '.xxx.', 'xxxxx', '.xxx.', '.x.x.'],
  spark: ['.x.', 'xxx', '.x.'],
  z: ['xxx', '..x', '.x.', 'xxx'],
  coin: ['.xx.', 'x..x', 'x..x', '.xx.'],
  drop: ['.x', 'xx', 'xx'],
  petal: ['.x', 'xx', 'x.'],
  leaf: ['.xx', 'xxx', 'xx.'],
  flake: ['x.x', '.x.', 'x.x'],
};

class Particles {
  constructor() { this.list = []; }
  add(o) { this.list.push(Object.assign({ vx: 0, vy: 0, life: 1, max: 1, wob: Math.random() * 6, grav: 0 }, o)); }
  note(x, y) {
    this.add({ shape: Math.random() < 0.5 ? 'note' : 'note2', x, y, vx: (Math.random() - 0.5) * 30, vy: -28 - Math.random() * 18,
      life: 1.1, max: 1.1, color: NOTE_COLORS[(Math.random() * 4) | 0], sway: 2 });
  }
  icon(shape, x, y, color, opts = {}) {
    this.add(Object.assign({ shape, x, y, color, vx: (Math.random() - 0.5) * 20, vy: -20 - Math.random() * 14, life: 1, max: 1, sway: 1.5 }, opts));
  }
  // 스포트라이트: 위에서 따뜻한 조명이 토끼에게 툭 떨어지고, 발밑에 무대 조명 원이 생겼다 서서히 꺼진다 (콤보·성공 축하)
  spot(x, footY, dur = 1.5) {
    this.list = this.list.filter((q) => q.shape !== 'spot'); // 겹치면 새 조명 하나만
    this.add({ shape: 'spot', x, y: footY, vx: 0, vy: 0, sway: 0, life: dur, max: dur });
    for (let i = 0; i < 4; i++) { // 발밑 조명 가장자리에서 반짝
      const a = (i / 4) * Math.PI * 2 + 0.4;
      this.add({ shape: 'spark', color: '#fff6d8', x: x + Math.cos(a) * 15 - 1, y: footY + Math.sin(a) * 3 - 2, vx: 0, vy: -5, sway: 0, life: 0.9, max: 0.9 });
    }
  }
  dust(x, y, n, spread) {
    for (let i = 0; i < n; i++) {
      const dir = i % 2 ? 1 : -1;
      this.add({ shape: null, x: x + dir * (2 + Math.random() * 3), y: y - 1, vx: dir * (15 + Math.random() * spread),
        vy: -8 - Math.random() * 14, life: 0.35 + Math.random() * 0.2, max: 0.55, color: '240,225,210', grav: 30, drag: 0.05 });
    }
  }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= dt;
      if (p.life <= 0) { this.list.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
      p.vx *= Math.pow(p.drag ?? 0.3, dt); p.wob += dt * 8;
    }
  }
  draw(ctx) {
    for (const p of this.list) {
      let a = Math.max(0, Math.min(1, p.life / p.max * (CUTE[p.shape] ? 2.2 : 1.5))); // 귀여운 효과는 끝까지 또렷하게, 마지막에 사르르
      if (!p.shape) {
        ctx.fillStyle = `rgba(${p.color},${a * 0.8})`;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        continue;
      }
      if (p.shape === 'spot') { drawSpot(ctx, p); continue; }
      const ox = Math.round(p.x + Math.sin(p.wob) * (p.sway || 0)), oy = Math.round(p.y);
      const cute = CUTE[p.shape];
      if (cute) {
        if ((p.shape === 'spark' || p.shape === 'star') && !p.steady) a *= 0.72 + 0.28 * Math.sin(p.wob * 1.6); // 반짝반짝
        const big = p.shape === 'spark' ? Math.sin(p.wob * 1.6) > 0.2 : (p.big ?? (p.big = Math.random() < 0.6));
        const sh = cute[big && cute.big ? 'big' : 'small'], pal = cutePal(p.color);
        ctx.globalAlpha = a;
        const dx = sh === cute.big && p.shape !== 'spark' ? -1 : sh === cute.big ? -1 : 0;
        for (let j = 0; j < sh.length; j++)
          for (let i = 0; i < sh[j].length; i++) {
            const c = sh[j][i]; if (c === '.') continue;
            ctx.fillStyle = pal[c]; ctx.fillRect(ox + i + dx, oy + j + (sh === cute.big ? -1 : 0), 1, 1);
          }
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      const sh = PSHAPES[p.shape];
      for (let j = 0; j < sh.length; j++)
        for (let i = 0; i < sh[j].length; i++)
          if (sh[j][i] === 'x') ctx.fillRect(ox + i, oy + j, 1, 1);
      ctx.globalAlpha = 1;
    }
  }
}
function drawSpot(ctx, p) {
  const age = p.max - p.life, k = Math.min(1, age / 0.12) * Math.min(1, p.life / 0.7); // 툭 켜졌다가 서서히 꺼짐
  if (k <= 0) return;
  const x = Math.round(p.x), fy = Math.round(p.y), drop = Math.min(1, age / 0.12); // 위에서 아래로 내려꽂힘
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const bottom = Math.round(fy * drop);
  for (let y = 0; y <= bottom; y++) { // 위는 좁고 아래는 넓은 빛기둥 (줄마다 1px)
    const w = Math.round(5 + (y / fy) * 13);
    ctx.fillStyle = `rgba(255,236,186,${0.09 * k})`; ctx.fillRect(x - w, y, w * 2, 1);
    ctx.fillStyle = `rgba(255,246,220,${0.05 * k})`; ctx.fillRect(x - Math.round(w * 0.45), y, Math.round(w * 0.9), 1);
  }
  if (drop >= 1) { // 발밑 무대 조명 원
    const ell = (rx, ry, c) => { ctx.fillStyle = c; for (let j = -ry; j <= ry; j++) { const hw = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); ctx.fillRect(x - hw, fy + j, hw * 2, 1); } };
    ell(18, 3, `rgba(255,232,170,${0.16 * k})`); ell(11, 2, `rgba(255,248,224,${0.16 * k})`);
  }
  ctx.restore();
}
// 귀여운 효과 모양: b 바탕 · d 아래쪽 그림자 · l 밝은 면 · w 흰 반짝 점 (진한 테두리 없이 몽글하게)
const CUTE = {
  heart: { small: ['bb.bb', 'blbwb', 'bbbbb', '.dbd.', '..d..'],
           big: ['.bb.bb.', 'bllbbwb', 'blbbbbb', 'bbbbbbb', '.dbbbd.', '..dbd..', '...d...'] },
  star: { small: ['..w..', '.blb.', 'bbbbb', '.bbb.', '.d.d.'],
          big: ['...w...', '...b...', '..blb..', 'bbbwbbb', '.bbbbb.', '..bbb..', '.bd.db.', '.d...d.'] },
  spark: { small: ['.l.', 'lwl', '.l.'], big: ['..l..', '..b..', 'lbwbl', '..b..', '..l..'] },
};
const _cutePal = {};
function cutePal(hex) {
  if (_cutePal[hex]) return _cutePal[hex];
  const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const mix = (t, k) => '#' + [r, g, b].map((v) => Math.round(v + (t - v) * k).toString(16).padStart(2, '0')).join('');
  return (_cutePal[hex] = { b: hex, d: '#' + [r, g, b].map((v) => Math.round(v * 0.84).toString(16).padStart(2, '0')).join(''), l: mix(255, 0.45), w: '#ffffff' });
}

// ---------- 공연 의상 (스프라이트 좌표 기준, back = 몸 뒤 / front = 몸 앞) ----------
// 머리에 쓰는 의상: 모자 모양은 그대로 두고, 키 큰 모자는 귀 윗부분만 '구멍을 뚫고 나온 것처럼' 다시 얹는다
// 귀 끝(0~4줄)보다 낮은 모자는 귀가 원래 모자 위로 보이므로 손대지 않는다
const HAT_X = { tophat: [6, 11], gat: [7, 10], gat2: [6, 12], crown: [5, 12], hook: [2, 16], santa: [5, 13], witch: [5, 12], regent: [3, 9], nightcap: [7, 13] }; // 귀 중간 줄에서 모자가 덮는 칸
const HEADWEAR = new Set(Object.keys(HAT_X));
const _earCols = new WeakMap();
function earCols(f, row) { // 그 줄에서 귀가 있는 칸들 (구멍 테두리 자리)
  let m = _earCols.get(f); if (!m) { m = {}; _earCols.set(f, m); }
  if (!m[row]) { const d = f.getContext('2d').getImageData(0, row, SPRITE_W, 1).data; m[row] = []; for (let x = 0; x < SPRITE_W; x++) if (d[x * 4 + 3] > 10) m[row].push(x); }
  return m[row];
}
function drawCostume(ctx, name, poseName, ox, oy, layer, frame) {
  drawCostumeBody(ctx, name, poseName, ox, oy, layer);
  if (layer !== 'back' && HEADWEAR.has(name)) {
    const up = getPose(poseName).up, cut = 5 + up; // 귀 끝 ~ 귀 중간
    if (cut <= 0) return;
    const f = frame || getBunnyFrame(poseName);
    const [x0, x1] = HAT_X[name], w = x1 - x0 + 1;
    ctx.drawImage(f, x0, 0, w, cut, ox + x0, oy, w, cut); // 모자가 덮은 칸의 귀 윗부분만 다시
    ctx.fillStyle = '#4a3047';
    for (const x of earCols(f, cut)) if (x >= x0 && x <= x1) ctx.fillRect(ox + x, oy + cut, 1, 1); // 모자에 난 구멍 테두리
  }
}
function drawCostumeBody(ctx, name, poseName, ox, oy, layer) {
  const p = getPose(poseName), u = p.up, R = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(ox + x, oy + y + u, w, h); };
  const O = '#4a3047';
  const MAP = (rows, x0, y0, pal) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.' && pal[c]) R(pal[c], x0 + i, y0 + j, 1, 1); }));
  if (layer === 'back') {
    if (name === 'tails') MAP(['.okkkkkkko.', 'okkkkkkkkko', 'okk.....kko', 'okk.....kko', 'okk.....kko', 'ok.......ko', 'oo.......oo'], 4, 21, { o: O, k: '#2a1d30' }); // 연미복 꼬리 (다리 양옆으로 길게)
    if (name === 'cattail') { // 길게 휘어 올라간 고양이 꼬리
      const pts = [[3, 26], [2, 26], [1, 25], [0, 24], [-1, 23], [-1, 22], [-1, 21], [-1, 20], [0, 19], [1, 18]];
      pts.forEach(([x, y]) => R(O, x - 1, y - 1, 3, 3));
      pts.forEach(([x, y], k) => R(k % 3 === 2 ? '#6e5a80' : '#a493b8', x, y, 1, 1));
    }
    if (name === 'goldcape') for (let y = 17; y < 31; y++) { const w = 6 + Math.floor((y - 17) / 2); R(O, 9 - w - 1, y, w * 2 + 2, 1); R(y > 28 ? '#c9962a' : (y % 3 === 0 ? '#ffe08a' : '#f5c242'), 9 - w, y, w * 2, 1); } // 긴 금빛 커튼콜 망토
    if (name === 'sweatband') MAP(['oooooooooooo', 'owwwwwwwwwwo', 'oooooooooooo'], 3, 15, { o: O, w: '#7cc6ee' }); // 목 뒤로 두른 수건 (가운데는 얼굴에 가려짐)
    if (name === 'prince') for (let y = 17; y < 25; y++) { const w = 5 + Math.floor((y - 17) / 2); R(O, 9 - w - 1, y, w * 2 + 2, 1); R(y > 22 ? '#2f4a8a' : '#3d63b8', 9 - w, y, w * 2, 1); } // 짧은 파란 망토
    if (name === 'wings') { // 하얀 날개: 어깨 뒤에서 위·바깥으로 펼친 깃털 (오른쪽은 좌우 반전)
      const WING = ['oo.......', 'owoo.....', 'owwwooo..', '.owwwwwoo', '.oswswswo', '..o.o.ooo']; // 작고 옆으로 긴 날개 (끝은 살짝 위로, 아래는 깃털 결)
      const pal = { o: O, w: '#ffffff', s: '#dcd6ee' };
      WING.forEach((r, j) => [...r].forEach((c, i) => { if (c === '.') return; R(pal[c], -3 + i, 15 + j, 1, 1); R(pal[c], 21 - i, 15 + j, 1, 1); }));
    }
    if (name === 'cape') { // 어깨에서 흘러내리는 보랏빛 망토
      for (let y = 17; y < 30; y++) { const w = 6 + Math.floor((y - 17) / 2); R(O, 8.5 - w - 1, y, w * 2 + 3, 1); R(y > 26 ? '#7a2d5a' : '#5b2a6e', 8.5 - w, y, w * 2 + 1, 1); }
    }
    return;
  }
  switch (name) {
    case 'cape': R('#5b2a6e', 5, 16, 2, 2); R('#5b2a6e', 11, 16, 2, 2); R('#e9b949', 8, 17, 2, 1); break;   // 높은 깃 + 금 브로치
    case 'tophat': R(O, 4, 9, 10, 2); R('#3a2440', 5, 9, 8, 1); R(O, 6, 5, 6, 4); R('#3a2440', 7, 6, 4, 2); R('#ff6f9f', 7, 7, 4, 1); break; // 머리에 눌러 쓴 실크햇 (귀 윗부분이 모자 위로)
    case 'gat2': { // 기본 의상: 밀짚모자와 분홍 리본 (저장 호환 위해 id는 gat2 유지)
      MAP(['......oooooo......', '.....oyYyyyyo.....', '.....oyyyyyYo.....', '.....oppwppppo....', 'ooyyyyyyyyyyyyyyoo', '.ooYyyyyyyyyyyYoo.', '...oooooooooooo...'], 0, 4, { o: O, y: '#f2cf74', Y: '#d9ae4e', p: '#ff7aa8', w: '#ffc6da' });
      [[14, 11], [15, 12], [14, 13]].forEach(([x, y]) => { R(O, x + 1, y, 1, 1); R('#ff7aa8', x, y, 1, 1); }); // 바람에 날리는 리본 끈
      break;
    }
    case 'gat': // 갓: 넓은 챙 + 작은 모자 + 갓끈
      R(O, 1, 9, 16, 1); R('rgba(40,26,46,0.75)', 2, 8, 14, 1); R(O, 7, 5, 4, 4); R('#3a2440', 8, 6, 2, 2);
      for (let y = 11; y < 18; y += 2) { R('#e9b949', 4, y, 1, 1); R('#e9b949', 13, y, 1, 1); }
      break;
    case 'crown': { // 낮은 왕관 (귀 사이에 쏙)
      const M = ['o..oo..o', 'oyoyyoyo', 'oyyyyyyo', 'oyryyryo', 'oooooooo'];
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(c === 'o' ? O : c === 'r' ? '#e9476d' : '#ffd166', 5 + i, 5 + j, 1, 1); }));
      break;
    }
    case 'tiara': R('#ffd166', 6, 8, 6, 1); R('#ffd166', 8, 6, 2, 2); R('#8be9fd', 8, 7, 2, 1); R('#ffffff', 6, 7, 1, 1); R('#ffffff', 11, 7, 1, 1); break;
    case 'beret': R(O, 4, 6, 9, 3); R('#d8233d', 5, 6, 7, 2); R('#ff5a6e', 6, 6, 3, 1); R(O, 12, 7, 2, 1); // 베레모 + 붉은 스카프
      R('#d8233d', 6, 17, 6, 1); R('#d8233d', 11, 18, 2, 3); break;
    case 'rose': R('#e9476d', 11, 18, 3, 2); R('#ff8fab', 12, 18, 1, 1); R('#5fae5a', 10, 20, 2, 1); R('#ff8fab', 5, 8, 2, 1); R('#e9476d', 6, 8, 1, 1); break; // 가슴 장미 + 귀 옆 꽃
    case 'gradcap': R(O, 3, 7, 12, 2); R('#3a2440', 4, 7, 10, 1); R(O, 6, 9, 6, 2); R('#ffd166', 13, 8, 1, 5); R('#ffd166', 12, 12, 3, 1); break; // 학사모
    // ---- 기본 의상 (반기마다 하나씩 열림) ----
    case 'shades': // 검은 선글라스
      R(O, 6, 12, 8, 1); R('#1a1220', 6, 12, 3, 2); R('#1a1220', 11, 12, 3, 2); R(O, 9, 12, 2, 1); R('#8a7fa0', 7, 12, 1, 1); R('#8a7fa0', 12, 12, 1, 1); break;
    case 'tutu': { // 발레 튜튜: 허리에서 바깥으로 퍼지는 분홍 치마
      const M = ['...ooooooooo...', '.oopppppppppoo.', 'oppwppppwppppwo', 'oPPPPPPPPPPPPPo', '.o.o.o.o.o.o.o.'];
      const pal = { o: O, p: '#ffc6da', P: '#ff9ec4', w: '#ffffff' };
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], 2 + i, 21 + j, 1, 1); }));
      break;
    }
    case 'hook': { // 후크 선장 모자: 검은 삼각모 + 금테 + 해골 + 붉은 깃털
      const M = ['o.....ooo.....o', 'oko..okkko..oko', 'okkookkwkkookko', 'okkkkkwwwkkkkko', '.okkkkkkkkkkko.', '..ooyyyyyyyoo..', '....ooooooo....'];
      const pal = { o: O, k: '#2a1d30', w: '#fffaf4', y: '#ffd166' };
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], 2 + i, 5 + j, 1, 1); }));
      R(O, 12, 2, 3, 3); R('#e8435a', 13, 2, 1, 3); R('#ff6f9f', 14, 3, 1, 1); break;
    }
    case 'santa': { // 산타 모자: 빨간 고깔 + 하얀 털 테 + 방울
      const M = ['...ooo.....', '..orrro....', '.orrrrroo..', '.orrrrrrro.', 'orrrrrrrro.', 'owwwwwwwwo.', '.oooooooo..'];
      const pal = { o: O, r: '#e8435a', w: '#ffffff' };
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], 4 + i, 5 + j, 1, 1); }));
      R('#ff8fa0', 6, 7, 2, 1);
      ['.oo.', 'owwo', 'owwo', '.oo.'].forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(c === 'o' ? O : '#ffffff', 13 + i, 6 + j, 1, 1); }));
      break;
    }
    case 'catband': { // 왕리본 (예전 고양이 귀 머리띠 자리): 왼쪽 귀에 비스듬히 묶은 분홍 리본
      MAP(['......oo.',
           '....ooqpo',
           '.oo.oRppo',
           'oqpoRRoo.',
           'oPpPoo...',
           '.ooo.....'], 2, 5, { o: O, p: '#ff6fa8', q: '#ffd1e3', P: '#e04f8c', R: '#c93a78' });
      break;
    }
    case 'starbag': { // 별 모양 크로스백: 오른 어깨 → 왼 허리 끈 + 노란 별 가방
      [[12, 17], [11, 18], [10, 19], [9, 20], [8, 21], [7, 22]].forEach(([x, y]) => R('#a0623c', x, y, 1, 1));
      const M = ['...o...', '..oyo..', 'ooyyyoo', '.oywyo.', '.oyyyo.', 'oyo.oyo', 'oo...oo'];
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(c === 'o' ? O : c === 'w' ? '#fff6c8' : '#ffd166', 2 + i, 21 + j, 1, 1); }));
      break;
    }
    case 'tie': // 하트 선글라스 (예전 넥타이 자리): 진분홍 하트 렌즈 + 반짝 하이라이트
      MAP(['Pp.pp.Pp.pp', 'pppppoppppp', '.ppp...ppp.', '..p.....p..'], 4, 11, { o: O, p: '#ff4f93', P: '#ffd1e3' }); break;
    case 'bucket': { // 버킷햇: 아래로 처진 챙
      const M = ['..oooooooo..', '.okkkkkkkko.', '.okkkwkkkko.', '.obbbbbbbbo.', 'okkkkkkkkkko', 'oooooooooooo'];
      const pal = { o: O, k: '#e8d3a8', w: '#f6ead0', b: '#b07a43' };
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], 4 + i, 5 + j, 1, 1); }));
      break;
    }
    case 'cap': { // 초록 볼캡: 챙이 오른쪽으로
      const M = ['..ooooo.....', '.oGGGGGo....', 'oGGwGGGGo...', 'oGGGGGGGGGGo', 'oooooooooooo'];
      const pal = { o: O, G: '#4caf50', w: '#9be08f' };
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], 5 + i, 6 + j, 1, 1); }));
      break;
    }
    case 'jacket': { // 야구 잠바 (남색 + 빨간 시보리 + 가슴 글자) — 배트는 소품으로
      const M = ['orwwro', 'oNyNNo', 'oNNNNo', 'oNNNNo', 'oNNNNo', 'oNNNNo', 'orrrro'];
      const pal = { o: O, r: '#e8435a', w: '#fffaf4', N: '#2f3d7a', y: '#ffd166' };
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], 7 + i, 17 + j, 1, 1); }));
      break;
    }
    case 'glasses': { // 빨간 동그란 안경 (눈을 둥글게 감싸는 테 + 콧등 다리)
      const C = '#e8435a', L = 'rgba(200,230,255,0.5)';
      for (const ox of [6, 10]) { R(C, ox + 1, 11, 2, 1); R(C, ox + 1, 14, 2, 1); R(C, ox, 12, 1, 2); R(C, ox + 3, 12, 1, 2); R(L, ox + 1, 12, 1, 1); }
      R(C, 9, 12, 1, 1); R(C, 5, 12, 1, 1); R(C, 14, 12, 1, 1); break;
    }
    case 'duck': { // 오리 튜브: 허리 노란 고리 + 왼쪽 오리 머리
      const H = ['.ooo..', 'oyyyo.', 'oyoyoo', 'oyyyaao', '.oyyoo.', '..oyo..'];
      const ring = ['...ooooooooo...', '.ooyyyyyyyyyoo.', 'oyyywyyyyyyyyyo', '.ooyyyyyyyyyoo.', '...ooooooooo...'];
      const pal = { o: O, y: '#ffd84d', a: '#ff9a3c', w: '#fff6c8' };
      H.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], -1 + i, 16 + j, 1, 1); }));
      ring.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], 2 + i, 21 + j, 1, 1); }));
      break;
    }
    case 'gunbelt': { // 건 벨트 (총알 + 버클 + 오른쪽 권총집) — 장총은 소품으로
      const M = ['ooooooooo', 'obybyybyo', 'ooooooooo'];
      const pal = { o: O, b: '#8b5a2b', y: '#ffd166' };
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], 5 + i, 22 + j, 1, 1); }));
      R(O, 12, 24, 3, 4); R('#8b5a2b', 13, 25, 1, 2); break;
    }
    case 'halfmask': { // 하얀 반가면: 얼굴 오른쪽 절반 (눈 자리는 뚫림)
      const M = ['owww', 'owww', 'ow.w', 'ow.w', 'owws', '.oos'];
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(c === 'o' ? '#b9aecb' : c === 's' ? '#e6e0ee' : '#ffffff', 10 + i, 10 + j, 1, 1); }));
      R('#2b1d2f', 12, 12, 1, 2); break; // 가면 구멍 사이로 보이는 눈
    }
    case 'wig': { // 노란 가발: 앞머리 + 어깨에서 바깥으로 뻗친 볼륨
      const M = ['...oooooooo...', '..oyyyyyyyyo..', '.oyyWyyyyWyyo.', 'oyyyyyyyyyyyyo', 'oyyo......oyyo', 'oyyo......oyyo', 'oyyo......oyyo', 'oyYo......oYyo', 'oyyYo....oYyyo', '.oyyo....oyyo.', 'oyyYo....oYyyo', 'oo.oo....oo.oo'];
      const pal = { o: O, y: '#ffd84d', W: '#fff3a0', Y: '#e8b020' };
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], 3 + i, 6 + j, 1, 1); }));
      break;
    }
    case 'regent': { // 리젠트 가발: 높이 솟은 앞머리 + 구레나룻
      const M = ['.oooo........', 'ohHHhoo......', 'ohhhHhhoooo..', '.ohhhhhhhhhoo', '..ohhhhhhhhho', '...ooooooooo.', '..oh......ho.', '..oh......ho.'];
      const pal = { o: O, h: '#3a2a2a', H: '#6b5050' };
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], 3 + i, 4 + j, 1, 1); }));
      break;
    }
    case 'bib': { // 턱받이: 하얀 천 + 분홍 테
      const M = ['.oooooo.', 'owwwwwwo', 'owwpwwwo', 'owwwwwwo', '.owwwwo.', '..pppp..'];
      const pal = { o: O, w: '#ffffff', p: '#ff9ec4' };
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], 6 + i, 16 + j, 1, 1); }));
      break;
    }
    case 'earrose': { // 귀 옆에 꽂은 장미 한 송이
      const M = ['.oo.', 'orRo', 'oRro', '.oo.', '.Go.', 'GG..'];
      const pal = { o: O, r: '#e9476d', R: '#b8234a', G: '#5fae5a' };
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], 13 + i, 6 + j, 1, 1); }));
      break;
    }
    case 'witch': { // 마녀의 검은 모자: 끝이 꺾인 고깔 + 보라 띠 + 넓은 챙
      const M = ['..........oo.....', '.........oko.....', '........okko.....', '.......okkko.....', '......okkkko.....', '.....okkkkkko....', '.....ovvyvvvo....', '....okkkkkkkko...', 'okkkkkkkkkkkkkkko', 'ooooooooooooooooo'];
      const pal = { o: O, k: '#2a1d30', v: '#8b5fd6', y: '#ffd166' };
      M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(pal[c], 0 + i, 1 + j, 1, 1); })); // 고깔 끝이 두 귀 사이로
      break;
    }
    case 'flowercrown': // 사계절 화관 (업적 '사계절 창가'): 초록 덩굴에 봄(분홍)·여름(하늘)·가을(주황)·겨울(눈빛) 꽃
      MAP(['.p..b..o..w.', 'pypbyboyowyw', 'gpggbggoggwg'], 3, 7, { p: '#ff8fb8', b: '#5fb8ea', o: '#ff9a3c', w: '#a9c8f0', y: '#ffd166', g: '#5fae5a' }); break;
    case 'endbook': // 엔딩 도감 책과 깃펜 (업적 '모든 길을 걸어 본 토끼'): 옆구리에 낀 보라색 책(금빛 별) + 귀 옆에 꽂은 깃펜
      MAP(['oooooooo', 'oVVVVVwo', 'oVVyVVwo', 'oyyyyywo', 'oVyyyVwo', 'oVyVyVwo', 'oVVVVVwo', 'oooooooo'], 0, 19, { o: O, V: '#7c5cc4', y: '#ffd166', w: '#fffaf4' });
      MAP(['...oo', '..owo', '.owso', '.owo.', 'owso.', 'owo..', 'oko..', 'k....'], 13, 3, { o: O, w: '#ffffff', s: '#dcd6ee', k: '#2a1d30' }); break;
    case 'sweatband': // 연습벌레 땀밴드와 수건 (업적 '연습벌레'): 이마의 빨간 땀밴드 + 목에 건 하얀 수건
      MAP(['ooooooooooo', 'oRRRRwRRRRo', 'ooooooooooo'], 4, 8, { o: O, R: '#e8435a', w: '#ffffff' });
      MAP(['oooo..oooo', 'owwo..owwo', 'obbo..obbo', 'owwo..owwo', 'oooo..oooo'], 5, 17, { o: O, w: '#7cc6ee', b: '#ffffff' }); break;
    case 'labcoat': // 비비네 실험 가운 (업적 '비비의 절친'): 하얀 가운 + 회색 옷깃 + 주머니 속 초록 물약
      MAP(['owggwo', 'owgwwo', 'owwwwo', 'owwwGo', 'owwwgo', 'owwwwo', 'oooooo'], 7, 17, { o: O, w: '#ffffff', g: '#cfc6dd', G: '#7fd17a' }); break;
    case 'letterbag': { // 우편 가방 (업적 '편지함이 넘쳐요'): 어깨끈 + 분홍 가방 + 하트 봉투
      [[12, 17], [11, 18], [10, 19], [9, 20], [8, 21], [7, 22]].forEach(([x, y]) => R('#c9963a', x, y, 1, 1));
      MAP(['.wwww.', 'owwwwo', 'oppppo', 'opPPpo', 'oppppo', 'oooooo'], 2, 21, { o: O, w: '#fffaf4', p: '#ff9ec4', P: '#e9476d' });
      break;
    }
    case 'starpj': { // 별무늬 잠옷 (업적 '별을 세는 토끼'): 남색 잠옷 + 노란 별 + 하얀 단추 · 머리엔 별 달린 수면 안대
      MAP(['oNNNyo', 'oyNNNo', 'oNNyNo', 'oNNNNo', 'oyNNyo', 'oNyNNo', 'oooooo'], 7, 17, { o: O, N: '#3a3878', y: '#ffd166', w: '#ffffff' });
      MAP(['.oooooooo.', 'oBBBBBBBBo', 'oBByBBBBBo', '.oooooooo.'], 4, 8, { o: O, B: '#3a3878', y: '#ffd166' }); // 이마에 올린 수면 안대
      break;
    }
    case 'sequin': { // 반짝이 스팽글 재킷 (반짝임이 자리를 바꿈)
      // 금색 재킷 + 가운데가 트인 흰 셔츠 + 빨간 나비넥타이, 진한 금색 점이 스팽글 무늬
      MAP(['oyRRyo', 'oywwyo', 'oYyyyo', 'oYyyyo', 'oYyyyo', 'oYyyyo', 'oooooo'], 7, 17, { o: O, y: '#f5c242', Y: '#d4932a', R: '#e8435a', w: '#fffaf4' });
      const ph = Math.floor(Date.now() / 260) % 4; // 반짝임 1~2개가 자리를 바꿔 가며 깜빡
      [[[10, 19]], [[9, 21], [11, 22]], [[11, 20]], [[9, 19], [10, 22]]][ph].forEach(([x, y]) => R('#fffbe0', x, y, 1, 1));
      break;
    }
    case 'boa': // 깃털 보아 목도리
      MAP(['pPpp....ppPp', 'PpPpPpPpPpPp', 'pp........pp', 'Pp........pP', 'pP........Pp', '.p........p.'], 4, 16, { p: '#ff9ec4', P: '#ffc6da' }); break;
    case 'headset': // 무대 헤드셋 마이크: 귀 옆 이어피스 + 입가까지 오는 가는 마이크
      R(O, 14, 11, 1, 3); R('#7b6f8c', 13, 14, 1, 1); R('#7b6f8c', 12, 14, 1, 1); R(O, 11, 14, 1, 1); break;
    case 'lei': // 커튼콜 꽃목걸이
      [[6, 16, '#ff8fab'], [7, 17, '#ffd166'], [8, 18, '#c9a3ff'], [9, 18, '#ffffff'], [10, 18, '#ff8fab'], [11, 18, '#ffd166'], [12, 17, '#c9a3ff'], [13, 16, '#ffffff']].forEach(([x, y, c]) => R(c, x, y, 1, 1));
      R('#ff6f9f', 9, 19, 2, 1); R('#ffd166', 9, 20, 2, 1); break;
    case 'tails': R('#fffaf4', 9, 18, 2, 4); R(O, 8, 17, 1, 1); R(O, 11, 17, 1, 1); break; // 연미복 흰 셔츠 앞섶 (꼬리는 뒤에, 지휘봉은 소품)
    case 'cattail': R(O, 8, 18, 4, 3); R('#ffd166', 9, 18, 2, 2); R(O, 9, 19, 2, 1); R('#fff3a0', 9, 18, 1, 1); break; // 방울 목걸이
    case 'redshoes': // 빨간 구두 (반짝)
      R(O, 7, 29, 4, 3); R('#e8435a', 8, 30, 2, 1); R('#ffb3c0', 8, 30, 1, 1); R(O, 10, 29, 4, 3); R('#e8435a', 11, 30, 2, 1); R('#ffb3c0', 11, 30, 1, 1); break;
    case 'eyepatch': // 해적 안대 + 머리를 가로지르는 끈
      R(O, 7, 11, 3, 4); R('#1a1220', 8, 12, 1, 2); [[10, 11], [11, 10], [12, 10], [13, 10], [14, 11]].forEach(([x, y]) => R(O, x, y, 1, 1)); break;
    case 'prince': // 작은 왕관 (망토는 뒤에)
      MAP(['o.oo.o', 'oyoyyo', 'oyryyo', 'oooooo'], 7, 6, { o: O, y: '#ffd166', r: '#5fa8ff' }); break;
    case 'halo': // 천사 링: 귀 위에 떠 있는 금빛 고리
      R('#ffd84d', 7, -2, 7, 1); R('#ffd84d', 6, -1, 1, 1); R('#ffd84d', 14, -1, 1, 1); R('#ffd84d', 7, 0, 7, 1); R('#fff3a0', 8, -2, 2, 1); break;
    case 'berrypin': MAP(['.GG.', 'orro', 'oryo', '.oo.'], 3, 7, { o: O, G: '#5fae5a', r: '#e8435a', y: '#fff3a0' }); break; // 딸기 머리핀
    case 'winter': // 목도리(빨강·하양 줄무늬) + 분홍 귀마개
      R(O, 6, 9, 8, 1); MAP(['ooo', 'opo', 'ooo'], 3, 10, { o: O, p: '#ff9ec4' }); MAP(['ooo', 'opo', 'ooo'], 14, 10, { o: O, p: '#ff9ec4' });
      MAP(['oooooooo', 'orwrwrwo', 'oooooooo'], 6, 16, { o: O, r: '#e8435a', w: '#ffffff' }); MAP(['oro', 'owo', 'oro', 'ooo'], 11, 18, { o: O, r: '#e8435a', w: '#ffffff' }); break;
    case 'rain': // 하늘색 우비 + 노란 장화
      MAP(['obbbbo', 'obwbbo', 'obbbbo', 'obwbbo', 'obbbbo', 'obbbbo', 'oooooo'], 7, 17, { o: O, b: '#7ec8f0', w: '#ffffff' });
      R(O, 7, 28, 4, 4); R('#ffd84d', 8, 29, 2, 2); R(O, 10, 28, 4, 4); R('#ffd84d', 11, 29, 2, 2); break;
    case 'carrotband': // 당근 머리띠: 귀 사이에 솟은 당근
      R('#e9679b', 6, 9, 8, 1); MAP(['.G.G.', '..G..', '.ooo.', '.oao.', '.oao.', '.oao.', '..o..'], 8, 2, { o: O, G: '#6cc04a', a: '#ff9a3c' }); break;
    case 'nightcap': { // 잠옷 고깔모자: 왼쪽으로 늘어진 별무늬 모자 + 방울 (베개는 소품)
      MAP(['.....ooo...', '....obbbo..', '...obbybbo.', '..obbbbbbo.', '.obbybbbbbo', 'owwwwwwwwwo', 'ooooooooooo'], 4, 5, { o: O, b: '#9fb8ff', y: '#fff3a0', w: '#ffffff' });
      MAP(['.oo.', 'owwo', 'owwo', '.oo.'], 1, 7, { o: O, w: '#ffffff' }); break;
    }
    case 'bday': // 생일 고깔모자: 두 귀 사이 틈으로 가늘게 솟은 고깔 + 방울, 귀 중간부터 넓어져 머리를 덮음
      MAP(['...wWw..', '....w...', '....p...', '....y...', '....p...', '...opo..', '..oyyyo.', '.opppppo', '.oyyyyyo', '.ooooooo'], 6, 0, { o: O, p: '#ff8fab', y: '#ffd166', w: '#ffffff', W: '#fff3a0' }); break;
    case 'brooch': MAP(['.oo.', 'oswo', 'osso', '.oo.', '..k.'], 8, 19, { o: O, s: '#cfc6dd', w: '#ffffff', k: '#8a7fa0' }); break; // 은빛 마이크 브로치
    case 'sash': // 20주년 리본 띠: 왼 어깨 → 오른 허리 + 금빛 장미 매듭
      [[7, 17], [8, 18], [8, 19], [9, 20], [10, 21], [10, 22], [11, 23]].forEach(([x, y]) => { R('#e8435a', x, y, 2, 1); R('#ffd166', x, y, 1, 1); });
      MAP(['.o.', 'oyo', '.o.'], 11, 23, { o: O, y: '#ffd166' }); break;
    case 'goldcape': R(O, 8, 17, 4, 2); R('#ffd166', 9, 17, 2, 1); R('#fff3a0', 9, 17, 1, 1); break; // 망토 금 브로치 (망토는 뒤, 꽃다발은 소품)
    case 'scarf': R('#ffd166', 6, 17, 6, 1); R('#f4a582', 6, 18, 6, 1); R('#ffd166', 11, 19, 2, 1); R('#f4a582', 11, 20, 2, 1); R('#ffd166', 11, 21, 2, 1); break;
  }
}
