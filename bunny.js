// 도트 토끼 스프라이트 — 슬림 체형.
// 머리/귀/몸은 도트 지도로, 팔다리는 "어깨→손", "엉덩이→발" 선으로 그려서 포즈를 자유롭게 만든다.
const BUNNY_PAL = {
  o: '#4a3047', // 외곽선
  w: '#fffaf4', // 털
  s: '#e6d6d8', // 그늘진 털 (뒤쪽 팔다리)
  p: '#ffb3c7', // 귀 안쪽
  q: '#ff9bb5', // 볼터치
  e: '#2b1d2f', // 눈
  r: '#e8435a', // 목걸이
  k: '#a82a40', // 목걸이 펜던트
  n: '#f27a99', // 코
  c: '#fff0e0', // 배
  b: '#8be9fd', // 눈물
};

const PARTS = {
  earsUp: [
    '...o...o..',
    '..owo.owo.',
    '..opo.opo.',
    '..opo.opo.',
    '..opo.opo.',
    '..opo.opo.',
    '..owo.owo.',
  ],
  earsBent: [
    '...o......',
    '..owo..oo.',
    '..opo.owwo',
    '..opo.opoo',
    '..opo.opo.',
    '..opo.opo.',
    '..owo.owo.',
  ],
  head: [
    '..oooooo..',
    '.owwwwwwo.',
    'owwwwwwwwo',
    'owwewwwewo',
    'owwewwwewo',
    'owqwwnwwqo',
    '.owwwwwwo.',
    '..oooooo..',
  ],
  headBlink: [
    '..oooooo..',
    '.owwwwwwo.',
    'owwwwwwwwo',
    'owwwwwwwwo',
    'owwewwwewo',
    'owqwwnwwqo',
    '.owwwwwwo.',
    '..oooooo..',
  ],
  headHappy: [
    '..oooooo..',
    '.owwwwwwo.',
    'owwwwwwwwo',
    'owwwwwwwwo',
    'oweewweewo',
    'owqwwnwwqo',
    '.owwwwwwo.',
    '..oooooo..',
  ],
  headSing: [ // 눈 감고 입 벌림
    '..oooooo..',
    '.owwwwwwo.',
    'owwwwwwwwo',
    'owwwwwwwwo',
    'oweewweewo',
    'owqwwnwwqo',
    '.owwwoowo.',
    '..oooooo..',
  ],
  headShy: [ // 설렘: 하트 눈 + 빨개진 볼
    '..oooooo..',
    '.owwwwwwo.',
    'owwwwwwwwo',
    'owrrwwrrwo',
    'owwrwwrwwo',
    'oqqwwnwqqo',
    '.owwwwwwo.',
    '..oooooo..',
  ],
  headSad: [
    '..oooooo..',
    '.owwwwwwo.',
    'owwwwwwwwo',
    'owwwwwwwwo',
    'oweewweewo',
    'owqbwnwbqo',
    '.owwwwwwo.',
    '..oooooo..',
  ],
  headAngry: [
    '..oooooo..',
    '.owwwwwwo.',
    'oweewweewo',
    'owwewwwewo',
    'owwewwwewo',
    'owrwwnwwro',
    '.owwooowo.',
    '..oooooo..',
  ],
  headSurprise: [
    '..oooooo..',
    '.owwwwwwo.',
    'owwwwwwwwo',
    'owwewwwewo',
    'owwewwwewo',
    'owqwwnwwqo',
    '.owwoowwo.',
    '..oooooo..',
  ],
  headPuff: [ // 오른쪽 볼만 빵빵 (밖으로 1칸 볼록)
    '..oooooo...',
    '.owwwwwwo..',
    'owwwwwwwwo.',
    'owwwwwwwwo.',
    'oweewweewwo',
    'owqwwnwqqqo',
    '.owwwwwqqqo',
    '..oooooooo.',
  ],
  headFear: [
    '..oooooo..',
    '.owwwwwwo.',
    'owwwwwwwbo',
    'owwewwwewo',
    'owwewwwewo',
    'owqwwnwwqo',
    '.owowowwo.',
    '..oooooo..',
  ],
  body: [ // 목에 V자 목걸이 + 펜던트
    'orwwro',
    'owkkwo',
    'owccwo',
    'owccwo',
    'owccwo',
    'owwwwo',
    'owwwwo',
  ],
  tail: [
    '.oo.',
    'owwo',
    'owwo',
    '.oo.',
  ],
};

const SPRITE_W = 18;
const SPRITE_H = 32; // 발바닥 외곽선이 31번째 줄

// 기본 포즈 (스프라이트 안의 절대 좌표). armL/legL = 뒤쪽, armR/legR = 앞쪽
const BASE_POSE = {
  ears: 'earsUp', earY: 0, head: 'head', up: 0,
  armL: [4, 26], armR: [13, 26],
  legL: [7, 30], legR: [10, 30],
};

const POSES = {
  idle0: {},
  idle1: { earY: 1 },
  walk0: { up: 1, legL: [5, 30], legR: [12, 30], armL: [5, 26], armR: [14, 25] },
  walk1: { earY: 1, legL: [8, 28], legR: [9, 30], armR: [13, 26] },
  walk2: { up: 1, legL: [12, 30], legR: [5, 30], armL: [3, 25], armR: [12, 26] },
  walk3: { earY: 1, legL: [8, 30], legR: [10, 28], armR: [13, 26] },
  jump: { earY: 1, armL: [2, 12], armR: [15, 12], legL: [6, 28], legR: [11, 27] },
  fall: { earY: -1, armL: [1, 20], armR: [16, 20], legL: [6, 30], legR: [11, 29] },
  land: { up: 1, earY: 2, armL: [3, 26], armR: [14, 26], legL: [5, 30], legR: [12, 30] },
  // 활동용 포즈
  sing: { head: 'headSing', armR: [14, 15], armL: [3, 24] },
  sing2: { head: 'headSing', earY: 1, armR: [14, 15], armL: [1, 19] },
  dance0: { armL: [1, 12], armR: [14, 26], legL: [5, 30], legR: [12, 28] },
  dance1: { up: 1, earY: 1, armL: [4, 26], armR: [16, 12], legL: [6, 28], legR: [13, 30] },
  act0: { armR: [16, 19], armL: [2, 14], legL: [5, 30], legR: [12, 30] },
  act1: { head: 'headBlink', earY: 1, armR: [15, 24], armL: [2, 18], legL: [6, 30], legR: [11, 30] },
  hold: { armR: [15, 22], armL: [3, 25] },
  wave: { head: 'headHappy', armR: [15, 11] },
  cheer: { head: 'headHappy', armL: [2, 11], armR: [15, 11] },
  sleep: { head: 'headBlink', earY: 2, up: 1 },
  emoJoy: { head: 'headHappy', armL: [2, 11], armR: [15, 11] },
  emoSad: { head: 'headSad', earY: 2, up: 1, armL: [6, 27], armR: [11, 27] },
  emoAngry: { head: 'headAngry', armL: [3, 22], armR: [14, 22], legL: [5, 30], legR: [12, 30] },
  emoSurprise: { head: 'headSurprise', earY: -1, armL: [2, 15], armR: [15, 15] },
  emoShy: { head: 'headShy', earY: 1, armL: [4, 17], armR: [13, 17], legL: [6, 30], legR: [11, 30] },
  emoFear: { head: 'headFear', earY: 2, up: 1, armL: [4, 21], armR: [13, 21], legL: [8, 30], legR: [9, 30] },
  // 아크로바틱
  split: { head: 'headHappy', earY: -1, armL: [2, 11], armR: [15, 11], legL: [1, 25], legR: [15, 24] },
  starJump: { head: 'headHappy', earY: -1, armL: [1, 13], armR: [16, 13], legL: [2, 30], legR: [15, 30] },
  tuck: { head: 'headBlink', earY: 1, armL: [4, 21], armR: [13, 21], legL: [5, 26], legR: [12, 26] },
  bow: { up: 3, earY: 3, head: 'headBlink', armL: [5, 26], armR: [12, 26] },
  // 포토타임 포즈
  photoHeart: { head: 'headHappy', earY: -1, armL: [4, 7], armR: [13, 7] },          // 머리 위로 큰 하트
  cheekPoke: { head: 'headHappy', armL: [2, 17], armR: [15, 17], pokes: true },      // 볼콕: 검지로 양 볼 콕
  aegyoPuff: { head: 'headPuff', earY: 1, armL: [5, 26], armR: [15, 19], paw: [14, 15], legL: [8, 30], legR: [10, 29] }, // 아궁빵: 한 손으로 볼 감싸기
  catEars: { head: 'headHappy', earY: 1, armL: [3, 9], armR: [14, 9], legL: [6, 30], legR: [11, 30] },   // 고양이귀
};

function _stamp(ctx, rows, x, y, remap) {
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j];
    for (let i = 0; i < row.length; i++) {
      let ch = row[i];
      if (ch === '.') continue;
      if (remap && remap[ch]) ch = remap[ch];
      ctx.fillStyle = BUNNY_PAL[ch];
      ctx.fillRect(x + i, y + j, 1, 1);
    }
  }
}

function _line(x0, y0, x1, y1) {
  const pts = [];
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    pts.push([x0, y0]);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
  return pts;
}

// 3픽셀 두께(외곽선 포함) 팔다리
function _limb(g, pts, fill) {
  g.fillStyle = BUNNY_PAL.o;
  for (const [x, y] of pts) g.fillRect(x - 1, y - 1, 3, 3);
  g.fillStyle = BUNNY_PAL[fill];
  for (const [x, y] of pts) g.fillRect(x, y, 1, 1);
}

function getPose(name) {
  return Object.assign({}, BASE_POSE, POSES[name] || {});
}

const _frameCache = new Map();
const BUNNY_LOOK = { glasses: false, fur: 'white', ear: 'up', tie: 'red' }; // 플레이어가 고른 외형 + 나이에 따라 바뀌는 모습
// 외형 고르기: 털색 [털, 그늘 털, 배] / 넥타이 [색, 매듭]
const LOOK_FUR = {
  white: { name: '하양', c: ['#fffaf4', '#e6d6d8', '#fff0e0'] },
  cream: { name: '크림', c: ['#fff1d2', '#ead0a8', '#fff8e6'] },
  gray: { name: '회색', c: ['#dcdbe4', '#b9b6c6', '#efeef4'] },
  brown: { name: '갈색', c: ['#d8a577', '#b4825a', '#f2d3b3'] },
  pink: { name: '분홍', c: ['#ffd9e6', '#efb3c8', '#ffeef4'] },
  choco: { name: '초코', c: ['#8c6650', '#6f4e3c', '#c4a58a'] },
};
const LOOK_TIE = {
  red: { name: '빨강', c: ['#e8435a', '#a82a40'] }, blue: { name: '파랑', c: ['#4a8ee8', '#2d5fa8'] },
  yellow: { name: '노랑', c: ['#f5c242', '#b8862b'] }, green: { name: '초록', c: ['#5fbf7a', '#3a8a52'] },
  purple: { name: '보라', c: ['#a77be8', '#6d48a8'] }, pink: { name: '분홍', c: ['#ff8fb8', '#d0507e'] },
};
const LOOK_EAR = { up: '쫑긋 귀', bent: '한쪽 접힌 귀' };
function _lookMap(look) { // 기본색 → 고른 색
  const m = {}, f = LOOK_FUR[look.fur] || LOOK_FUR.white, t = LOOK_TIE[look.tie] || LOOK_TIE.red;
  LOOK_FUR.white.c.forEach((c, i) => { if (c !== f.c[i]) m[c] = f.c[i]; });
  LOOK_TIE.red.c.forEach((c, i) => { if (c !== t.c[i]) m[c] = t.c[i]; });
  return m;
}
function _recolor(c, map) {
  if (!Object.keys(map).length) return;
  const g = c.getContext('2d'), img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const to = map['#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')];
    if (to) { d[i] = parseInt(to.slice(1, 3), 16); d[i + 1] = parseInt(to.slice(3, 5), 16); d[i + 2] = parseInt(to.slice(5, 7), 16); }
  }
  g.putImageData(img, 0, 0);
}

function getBunnyFrame(poseName, opts = {}) {
  const look = opts.plain ? { fur: 'white', ear: 'up', tie: 'red', glasses: BUNNY_LOOK.glasses } : (opts.look || BUNNY_LOOK);
  const key = poseName + '|' + (opts.blink ? 'b' : '') + (opts.bent ? 'e' : '') + (opts.happy ? 'h' : '') + (look.glasses ? 'g' : '') + '|' + look.fur + look.ear + look.tie;
  if (_frameCache.has(key)) return _frameCache.get(key);

  const p = getPose(poseName);
  if (opts.bent || (look.ear === 'bent' && p.ears === 'earsUp')) p.ears = 'earsBent';
  if (opts.blink && p.head === 'head') p.head = 'headBlink';
  if (opts.happy && p.head === 'head') p.head = 'headHappy';

  const c = document.createElement('canvas');
  c.width = SPRITE_W; c.height = SPRITE_H;
  const g = c.getContext('2d');
  const u = p.up;

  _stamp(g, PARTS.tail, 3, 21 + u, { w: 's' });
  _limb(g, _line(7, 19 + u, p.armL[0], p.armL[1] + u), 's');             // 팔 (몸 뒤)
  _limb(g, _line(10, 19 + u, p.armR[0], p.armR[1] + u), 'w');
  for (const [leg, fill, hx] of [[p.legL, 's', 7], [p.legR, 'w', 10]]) { // 다리 (+발)
    const [fx, fy] = leg;
    const pts = _line(hx, 23 + u, fx, fy);
    pts.push([fx + 1, fy]);
    _limb(g, pts, fill);
  }
  _stamp(g, PARTS.body, 6, 17 + u);
  if (p.earY < 0) _stamp(g, PARTS[p.ears], 4, 2 + u); // 귀를 쫑긋 올려도 머리와 사이가 뜨지 않게 아래를 이어 그린다
  _stamp(g, PARTS[p.ears], 4, 2 + u + p.earY);
  _stamp(g, PARTS[p.head], 4, 9 + u);
  if (p.paw) { // 얼굴 위로 올라오는 손 (볼 감싸기)
    const [px, py] = p.paw;
    g.fillStyle = BUNNY_PAL.o; g.fillRect(px - 1, py - 1 + u, 4, 5);
    g.fillStyle = BUNNY_PAL.w; g.fillRect(px, py + u, 2, 3);
  }
  if (p.pokes) { // 주먹 + 검지로 양 볼 콕 (얼굴 위에 그림)
    const O = BUNNY_PAL.o, Wc = BUNNY_PAL.w, y = 14 + u;
    // 왼손: 주먹 x2~3, 검지 x4~5 / 오른손: 주먹 x14~15, 검지 x12~13
    for (const [fx, f0] of [[2, 4], [14, 12]]) {
      g.fillStyle = O; g.fillRect(fx - 1, y - 1, 4, 4); g.fillRect(f0, y + 1, 2, 1);
      g.fillStyle = Wc; g.fillRect(fx, y, 2, 2); g.fillRect(f0, y, 2, 1); g.fillRect(f0 === 4 ? 5 : 12, y - 1, 1, 1);
    }
    g.fillStyle = O; g.fillRect(6, y, 1, 1); g.fillRect(11, y, 1, 1); // 손끝
    g.fillStyle = BUNNY_PAL.q; g.fillRect(6, y + 1, 1, 1); g.fillRect(11, y + 1, 1, 1); // 콕 눌린 볼
  }
  if (look.glasses) { // 연륜의 동그란 안경
    g.fillStyle = '#7a4a2a';
    for (const gx of [6, 10]) { g.fillRect(gx, 11 + u, 3, 1); g.fillRect(gx, 14 + u, 3, 1); g.fillRect(gx - 1, 12 + u, 1, 2); g.fillRect(gx + 3, 12 + u, 1, 2); }
  }

  _recolor(c, _lookMap(look));
  _frameCache.set(key, c);
  return c;
}

// 앞쪽 손 위치 (소품을 쥐여줄 때)
function bunnyHand(poseName) {
  const p = getPose(poseName);
  return [p.armR[0], p.armR[1] + p.up];
}

// ---------- 친구 토끼 '비비' : 회색빛 라벤더 털, 접힌 귀, 네모 뿔테 안경, 남색 넥타이 ----------
const FRIEND_PAL = {
  '#fffaf4': '#ddd6ec', // 털
  '#e6d6d8': '#bdb3d3', // 그늘 털
  '#fff0e0': '#efeaf7', // 배
  '#ffb3c7': '#c9b8f4', // 귀 안쪽
  '#ff9bb5': '#f4b6cf', // 볼
  '#e8435a': '#4d6bb3', // 넥타이
  '#a82a40': '#2f4580', // 매듭
};
const _friendCache = new Map();
function getFriendFrame(poseName, opts = {}) {
  const key = poseName + (opts.blink ? 'b' : '');
  if (_friendCache.has(key)) return _friendCache.get(key);
  const g0 = BUNNY_LOOK.glasses; BUNNY_LOOK.glasses = false;
  const base = getBunnyFrame(poseName, { bent: true, blink: opts.blink, plain: true });
  BUNNY_LOOK.glasses = g0;
  const c = document.createElement('canvas');
  c.width = SPRITE_W; c.height = SPRITE_H;
  const g = c.getContext('2d');
  g.drawImage(base, 0, 0);
  const img = g.getImageData(0, 0, SPRITE_W, SPRITE_H), d = img.data;
  const hex = (i) => '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const to = FRIEND_PAL[hex(i)];
    if (to) { d[i] = parseInt(to.slice(1, 3), 16); d[i + 1] = parseInt(to.slice(3, 5), 16); d[i + 2] = parseInt(to.slice(5, 7), 16); }
  }
  g.putImageData(img, 0, 0);
  // 네모 뿔테 안경 (눈을 감싸는 4x4 테 두 개 + 다리)
  const u = getPose(poseName).up;
  const rim = '#2b1d2f';
  for (const gx of [5, 10]) {
    g.fillStyle = 'rgba(200,230,255,0.55)'; g.fillRect(gx + 1, 12 + u, 2, 2);
    g.fillStyle = rim;
    g.fillRect(gx, 11 + u, 4, 1); g.fillRect(gx, 14 + u, 4, 1); g.fillRect(gx, 11 + u, 1, 4); g.fillRect(gx + 3, 11 + u, 1, 4);
  }
  g.fillRect(9, 12 + u, 1, 1);
  // 눈은 렌즈 안에서 다시 또렷하게
  const p = getPose(poseName); const head = opts.blink && p.head === 'head' ? 'headBlink' : p.head;
  PARTS[head].forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'e') { g.fillStyle = BUNNY_PAL.e; g.fillRect(4 + i, 9 + u + j, 1, 1); } }));
  g.fillStyle = '#ffffff'; g.fillRect(6, 12 + u, 1, 1); g.fillRect(12, 12 + u, 1, 1); // 렌즈 반짝
  _friendCache.set(key, c);
  return c;
}

// 털 색만 바꾼 토끼 (팬 캐릭터 등). pal: { 원래색: 새색 }
const _recolorCache = new Map();
function getRecolorFrame(poseName, pal, key) {
  const k = key + '|' + poseName;
  if (_recolorCache.has(k)) return _recolorCache.get(k);
  const g0 = BUNNY_LOOK.glasses; BUNNY_LOOK.glasses = false;
  const base = getBunnyFrame(poseName, { plain: true });
  BUNNY_LOOK.glasses = g0;
  const c = document.createElement('canvas'); c.width = SPRITE_W; c.height = SPRITE_H;
  const g = c.getContext('2d'); g.drawImage(base, 0, 0);
  const img = g.getImageData(0, 0, SPRITE_W, SPRITE_H), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const to = pal['#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')];
    if (to) { d[i] = parseInt(to.slice(1, 3), 16); d[i + 1] = parseInt(to.slice(3, 5), 16); d[i + 2] = parseInt(to.slice(5, 7), 16); }
  }
  g.putImageData(img, 0, 0);
  _recolorCache.set(k, c);
  return c;
}
const FAN_PAL = { '#fffaf4': '#ffdcc2', '#e6d6d8': '#f0bfa0', '#fff0e0': '#fff1e4', '#e8435a': '#5fbf9a', '#a82a40': '#3f8f70' };
// 동기 포포 (춤꾼): 노란 털 + 초록 목걸이 + 빨간 땀밴드 / 동기 샤샤 (방송인): 하늘색 털 + 금 목걸이 + 별 선글라스
const POPO_PAL = { '#fffaf4': '#ffe39a', '#e6d6d8': '#f0c86a', '#fff0e0': '#fff4cf', '#e8435a': '#3fbf7f', '#a82a40': '#2f8f5f' };
const SHASHA_PAL = { '#fffaf4': '#c6e8f5', '#e6d6d8': '#94c9db', '#fff0e0': '#eaf7fc', '#ffb3c7': '#ffc6e0', '#e8435a': '#f5c242', '#a82a40': '#c99a2e' };
const RIVAL_PAL = { '#fffaf4': '#8a76a6', '#e6d6d8': '#6d5b88', '#fff0e0': '#b3a3c9', '#ffb3c7': '#ff9ec4', '#e8435a': '#ffd166', '#a82a40': '#c99a2e' };

const STAR_PAL = { '#fffaf4': '#fff3d6', '#e6d6d8': '#efd6a8', '#fff0e0': '#fffaf0', '#e8435a': '#f5c242', '#a82a40': '#b8862b' }; // 프롤로그 속 스타 배우
