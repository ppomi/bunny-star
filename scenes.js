// 배경 그리기: 타이틀 무대, 토끼 방, 활동 장면들. 모두 224x126, 바닥 y=104
const SCENE_W = 224, SCENE_H = 126, SCENE_FLOOR = 104;
const OL = '#4a3047';

function R(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function box(g, x, y, w, h, fill, top) { // 외곽선 상자
  R(g, OL, x, y, w, h); R(g, fill, x + 1, y + 1, w - 2, h - 2);
  if (top) R(g, top, x + 1, y + 1, w - 2, 1);
}

function woodFloor(g, W, H, F, cols = ['#a8693f', '#9c6039', '#a8693f', '#93583a'], edge = '#e0a56e', seam = '#7a4729') {
  R(g, edge, 0, F, W, 1);
  for (let r = 0; r * 4 + 1 < H - F; r++) {
    const y0 = F + 1 + r * 4;
    R(g, cols[r % cols.length], 0, y0, W, 4);
    R(g, seam, 0, y0 + 3, W, 1);
    for (let x = (r * 23) % 40; x < W; x += 40) R(g, seam, x, y0, 1, 3);
  }
}

const RED_CLOTH = { cloth: ['#7d1529', '#a51d35', '#c92a45', '#e04a62', '#c92a45', '#a51d35'], dark: '#4e0d1a', top: '#7d1529', side: '#a51d35', mid: '#c92a45', trim: '#f2c14e', trimDark: '#b8862b' };
const PINK_CLOTH = { cloth: ['#d0679a', '#e483b0', '#f2a0c4', '#ffc1da', '#f2a0c4', '#e483b0'], dark: '#a84a7a', top: '#d0679a', side: '#e483b0', mid: '#f2a0c4', trim: '#fff2a8', trimDark: '#e8b85a' };
function curtains(g, W, F, cw, P = RED_CLOTH) {
  const red = P.cloth;
  const tie = Math.round(F * 0.6);
  for (let y = 0; y < F + 1; y++) {
    let w = y < tie ? cw - (y / tie) ** 2 * cw * 0.55 : cw * 0.45 + ((y - tie) / (F - tie)) * cw * 0.32;
    w = Math.round(w);
    for (let x = 0; x < w; x++) {
      g.fillStyle = red[Math.floor((x / w) * 12) % red.length];
      g.fillRect(x, y, 1, 1); g.fillRect(W - 1 - x, y, 1, 1);
    }
    R(g, P.dark, w, y, 1, 1); R(g, P.dark, W - 1 - w, y, 1, 1);
  }
  const tw = Math.round(cw * 0.55);
  for (const side of [0, 1]) {
    for (let i = 0; i < tw; i++) {
      const x = side ? W - 1 - i : i;
      const y = tie - 2 + Math.round(Math.sin(i / (tw - 1) * Math.PI) * 2);
      R(g, P.trim, x, y, 1, 3); R(g, P.trimDark, x, y + 3, 1, 1);
    }
    const tx = side ? W - tw - 3 : tw - 1;
    R(g, P.trim, tx, tie, 4, 7); R(g, P.trimDark, tx, tie + 5, 4, 2);
  }
}

function valance(g, W, P = RED_CLOTH) {
  for (let x = 0; x < W; x++) {
    const k = (x % 24) / 24;
    const depth = 8 + Math.round(Math.sin(k * Math.PI) * 4);
    for (let y = 0; y < depth; y++) {
      g.fillStyle = y < 2 ? P.top : (x % 24 < 2 || x % 24 > 21 ? P.side : P.mid);
      g.fillRect(x, y, 1, 1);
    }
    R(g, P.trim, x, depth, 1, 1); R(g, P.trimDark, x, depth + 1, 1, 1);
    if (x % 24 === 12) R(g, P.trim, x - 1, depth + 1, 3, 3);
  }
}

function bulbs(g, x0, x1, y0, amp) {
  const colors = ['#ffd166', '#ff8fab', '#8be9fd', '#c3f584'];
  const humps = Math.max(1, Math.round((x1 - x0) / 60));
  for (let x = x0; x <= x1; x++) {
    const t = (x - x0) / (x1 - x0);
    const y = Math.round(y0 + Math.sin(t * Math.PI * humps) ** 2 * amp);
    R(g, '#4b3560', x, y, 1, 1);
    if ((x - x0) % 12 === 6) {
      R(g, colors[((x - x0) / 12 | 0) % 4], x - 1, y + 1, 3, 3);
      R(g, 'rgba(255,255,255,0.7)', x - 1, y + 1, 1, 1);
    }
  }
}

function crate(g, r) {
  R(g, '#4a2a17', r.x, r.y, r.w, r.h);
  R(g, '#c98a4b', r.x + 1, r.y + 1, r.w - 2, r.h - 2);
  R(g, '#a86c35', r.x + 3, r.y + 3, r.w - 6, r.h - 6);
  const n = r.h - 6;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    R(g, '#d99c5c', Math.round(r.x + 3 + t * (r.w - 8)), r.y + 3 + i, 2, 1);
    R(g, '#d99c5c', Math.round(r.x + r.w - 5 - t * (r.w - 8)), r.y + 3 + i, 2, 1);
  }
  R(g, '#e8b47a', r.x + 1, r.y + 1, r.w - 2, 1);
}

// 파스텔 도우미
function checker(g, x, y, w, h, size, c1, c2) {
  for (let j = 0; j < h; j += size) for (let i = 0; i < w; i += size)
    R(g, ((i / size + j / size) % 2) ? c2 : c1, x + i, y + j, Math.min(size, w - i), Math.min(size, h - j));
}
function twinkle(g, x, y, c = '#fff2a8') { R(g, c, x - 1, y, 3, 1); R(g, c, x, y - 1, 1, 3); }
function bands(g, x, y, w, h, cols) { for (let j = 0; j < h; j++) R(g, cols[Math.min(cols.length - 1, Math.floor(j / h * cols.length))], x, y + j, w, 1); }
function pxCloud(g, x, y, k = 1) {
  const rows = ['....oooo....', '..oowwwwoo..', '.owwwwwwwwo.', 'owwwwwwwwwwo', '.oooooooooo.'];
  rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(g, c === 'o' ? '#d9cff5' : '#ffffff', x + i * k, y + j * k, k, k); }));
}
// 3x5 도트 글자 (현수막용)
const PX_FONT = {
  A: ['.x.', 'x.x', 'xxx', 'x.x', 'x.x'], U: ['x.x', 'x.x', 'x.x', 'x.x', 'xxx'], D: ['xx.', 'x.x', 'x.x', 'x.x', 'xx.'],
  I: ['xxx', '.x.', '.x.', '.x.', 'xxx'], T: ['xxx', '.x.', '.x.', '.x.', '.x.'], O: ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'],
  N: ['x.x', 'xxx', 'xxx', 'xxx', 'x.x'], W: ['x.x', 'x.x', 'xxx', 'xxx', 'x.x'], R: ['xx.', 'x.x', 'xx.', 'x.x', 'x.x'],
  S: ['xxx', 'x..', 'xxx', '..x', 'xxx'], '.': ['...', '...', '...', '...', '.x.'], ' ': ['...', '...', '...', '...', '...'],
  0: ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'], 1: ['.x.', 'xx.', '.x.', '.x.', 'xxx'], 2: ['xxx', '..x', 'xxx', 'x..', 'xxx'],
  7: ['xxx', '..x', '.x.', '.x.', '.x.'], 9: ['xxx', 'x.x', 'xxx', '..x', 'xxx'],
};
function pxText(g, str, x, y, c, k = 1) {
  for (const ch of String(str)) {
    const m = PX_FONT[ch] || PX_FONT[' '];
    m.forEach((row, j) => [...row].forEach((v, i) => v === 'x' && R(g, c, x + i * k, y + j * k, k, k)));
    x += 4 * k;
  }
}
function pxTextW(str, k = 1) { return String(str).length * 4 * k - k; }
// 심사위원석 (앞 레이어): 고양이·곰·토끼 심사위원 뒷모습 + 이름표, 물병, 서류
function judgesTable(g, W, H, cards) {
  R(g, OL, 0, H - 15, W, 15); R(g, '#fffafd', 0, H - 14, W, 4); R(g, '#ff9ec4', 0, H - 10, W, 10);
  for (let x = 4; x < W; x += 10) R(g, '#ffc6da', x, H - 10, 4, 10);
  const judges = [[46, 'cat'], [112, 'bear'], [178, 'bunny']];
  judges.forEach(([x, kind], i) => {
    const c = '#5e3550', y = H - 26;
    R(g, c, x - 9, y + 6, 18, 6); R(g, c, x - 6, y - 2, 12, 9);                   // 어깨·머리
    if (kind === 'cat') { R(g, c, x - 6, y - 5, 3, 3); R(g, c, x + 3, y - 5, 3, 3); }
    if (kind === 'bear') { R(g, c, x - 7, y - 4, 4, 4); R(g, c, x + 3, y - 4, 4, 4); R(g, '#8a4a6c', x - 6, y - 3, 2, 2); R(g, '#8a4a6c', x + 4, y - 3, 2, 2); }
    if (kind === 'bunny') { R(g, c, x - 4, y - 11, 3, 10); R(g, c, x + 1, y - 11, 3, 10); }
    box(g, x - 8, H - 13, 16, 5, '#fff6e0'); R(g, OL, x - 5, H - 11, 10, 1);       // 이름표
    box(g, x + 12, H - 21, 4, 8, '#bfe3ff'); R(g, '#ffffff', x + 13, H - 20, 1, 5); // 물병
    R(g, '#ffffff', x - 18, H - 15, 8, 2); R(g, '#d9cff5', x - 17, H - 15, 6, 1);   // 서류
    if (cards && cards[i]) { // 하트 점수판 번쩍!
      R(g, OL, x - 1, y - 24, 2, 14); box(g, x - 8, y - 34, 16, 12, '#fffafd');
      R(g, '#ff6f9f', x - 5, y - 31, 3, 2); R(g, '#ff6f9f', x + 1, y - 31, 3, 2); R(g, '#ff6f9f', x - 5, y - 29, 9, 2); R(g, '#ff6f9f', x - 3, y - 27, 5, 1); R(g, '#ff6f9f', x - 1, y - 26, 1, 1);
    }
  });
}
function giftBox(g, r) { // 리본 달린 선물 상자
  R(g, '#8a4a6c', r.x, r.y, r.w, r.h);
  R(g, '#fffafc', r.x + 1, r.y + 1, r.w - 2, r.h - 2);
  R(g, '#fde3ee', r.x + 1, r.y + r.h - 4, r.w - 2, 3);
  const cx = r.x + (r.w >> 1);
  R(g, '#f27aa5', cx - 1, r.y + 1, 3, r.h - 2); R(g, '#f27aa5', r.x + 1, r.y + 5, r.w - 2, 3);
  R(g, '#f27aa5', cx - 5, r.y - 3, 4, 3); R(g, '#f27aa5', cx + 2, r.y - 3, 4, 3); R(g, '#d0679a', cx - 1, r.y - 2, 3, 3);
}
function stars(g, W, pts, dim = '#6f5a92', bright = '#b9a6e0') {
  pts.forEach(([fx, y], i) => {
    const x = Math.round(fx * W);
    if (i % 3 === 1) { R(g, bright, x - 1, y, 3, 1); R(g, bright, x, y - 1, 1, 3); }
    else R(g, dim, x, y, 1, 1);
  });
}

// ---------- 타이틀 무대 ----------
// 타이틀 무대: 파스텔 (분홍 커튼, 라벤더 벽, 체크무늬 바닥)
// 타이틀 무대 뒷벽: 피날레 금빛 대계단 + 하트 아치
function stageBack(g, W, F) {
  const gold = true;
  const tread = gold ? '#fff4d6' : '#fff3fa', riser = gold ? ['#f2c96b', '#e8b858'] : ['#f2bfdc', '#e9aed0'], edge = gold ? '#c98a2e' : '#c87aa6';
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const x of [64, 160]) { g.fillStyle = 'rgba(255,240,210,0.07)'; g.beginPath(); g.moveTo(x - 3, 18); g.lineTo(x + 3, 18); g.lineTo(x + 26, F); g.lineTo(x - 26, F); g.fill(); }
  g.restore();
  const n = 7; let y = F; const rows = [];
  for (let i = 0; i < n; i++) { const h = Math.round(9 - i * 0.7), w = Math.round(128 - i * 10); rows.push({ y: y - h, h, w }); y -= h; }
  const topY = y;
  if (gold) { // 하트 아치
    const HEART = ['.xx...xx.', 'xxxx.xxxx', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '...xxx...', '....x....'], S = 3, hx = 112 - 13, hy = topY - 26;
    for (let a = 0; a <= Math.PI; a += 0.03) { const ax = Math.round(112 + Math.cos(a) * 30), ay = Math.round(topY - Math.sin(a) * 24); R(g, '#e8b858', ax - 1, ay - 1, 3, 3); }
    for (let a = 0; a <= Math.PI; a += 0.2) { const ax = Math.round(112 + Math.cos(a) * 30), ay = Math.round(topY - Math.sin(a) * 24); R(g, '#fff2a8', ax, ay, 1, 1); }
    HEART.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'x') R(g, '#ff8fb8', hx + i * S, hy + j * S, S, S); }));
    R(g, '#ffffff', hx + 3, hy + 3, 2, 2);
  }
  rows.slice().reverse().forEach((r, k) => {
    const x = 112 - r.w / 2, i = n - 1 - k;
    R(g, edge, x - 1, r.y, r.w + 2, r.h + 1);
    R(g, tread, x, r.y, r.w, 2);                         // 발판 윗면 (밝게)
    R(g, riser[i % 2], x, r.y + 2, r.w, r.h - 2);       // 챌판 (그늘)
    R(g, 'rgba(0,0,0,0.08)', x, r.y + 2, r.w, 1);
    for (let bx = x + 3; bx < x + r.w - 2; bx += 6) R(g, (Math.round(bx / 6) + i) % 2 ? '#fff2a8' : '#ffffff', Math.round(bx), r.y + Math.max(3, r.h - 3), 2, 1);
  });
  // 양옆 난간: 계단 가장자리를 따라 비스듬히
  for (const sg of [-1, 1]) {
    let prev = null;
    rows.forEach((r) => { const x = Math.round(112 + sg * (r.w / 2 + 2)), yy = r.y; R(g, gold ? '#c98a2e' : '#b48ad0', x, yy - 7, 1, 7); if (prev) { const [px, py] = prev, m = Math.max(Math.abs(x - px), Math.abs(yy - py)); for (let t = 0; t <= m; t++) R(g, gold ? '#e8b858' : '#d8b8ee', Math.round(px + (x - px) * t / m), Math.round(py - 8 + (yy - py) * t / m), 1, 2); } prev = [x, yy]; });
    const [lx, ly] = [Math.round(112 + sg * (rows[0].w / 2 + 2)), rows[0].y]; R(g, '#fff2a8', lx - 1, ly - 10, 3, 3);
  }
}

// 타이틀 무대 소품 (밟고 올라설 수 있는 자리): 별 스티커 트렁크 + 무대 재킷 마네킹 + 왕관
function stageProp(g, r, i) {
  const O = '#8a4a6c', fy = r.y + r.h;
  const col = ['#f7a9c6', '#c9b8f4', '#a8e6cf'][i];
  R(g, O, r.x, r.y, r.w, r.h); R(g, col, r.x + 1, r.y + 1, r.w - 2, r.h - 2);
  R(g, 'rgba(255,255,255,0.35)', r.x + 1, r.y + 1, r.w - 2, 2);
  R(g, '#c98a2e', r.x + 1, r.y + 5, r.w - 2, 1); R(g, '#c98a2e', r.x + 3, r.y + 1, 1, r.h - 2); R(g, '#c98a2e', r.x + r.w - 4, r.y + 1, 1, r.h - 2);
  R(g, O, r.x + (r.w >> 1) - 2, r.y - 2, 5, 2); R(g, '#ffd166', r.x + (r.w >> 1) - 1, r.y + 4, 3, 3);
  const sx = r.x + 7, sy = r.y + 9; R(g, '#fff2a8', sx, sy - 1, 1, 3); R(g, '#fff2a8', sx - 1, sy, 3, 1);
  if (i === 0) { // 마네킹: 금장 견장 달린 반짝이 무대 재킷 + 망토
    const x = 142, top = fy - 32, O = '#8a4a6c';
    R(g, O, x - 4, fy - 1, 9, 1); R(g, O, x, top + 22, 1, fy - top - 22);          // 받침대
    R(g, O, x - 1, top, 3, 3); R(g, '#e8d6c8', x, top + 1, 1, 1);                   // 머리 꼭지
    R(g, O, x - 8, top + 3, 17, 16); R(g, '#9d7fd6', x - 7, top + 4, 15, 14);        // 망토 (뒤)
    R(g, '#b9a0e6', x - 7, top + 4, 2, 14);
    R(g, O, x - 6, top + 3, 13, 18); R(g, '#f27aa5', x - 5, top + 4, 11, 16);        // 재킷
    R(g, '#ffffff', x - 2, top + 4, 2, 6); R(g, '#ffffff', x + 1, top + 4, 2, 6);    // 라펠
    R(g, '#ffe3f0', x - 1, top + 4, 3, 3);
    R(g, '#ffd166', x - 7, top + 3, 4, 2); R(g, '#ffd166', x + 4, top + 3, 4, 2);    // 금장 견장
    R(g, '#c98a2e', x - 7, top + 5, 1, 2); R(g, '#c98a2e', x - 5, top + 5, 1, 2); R(g, '#c98a2e', x + 5, top + 5, 1, 2); R(g, '#c98a2e', x + 7, top + 5, 1, 2);
    for (let k = 0; k < 4; k++) R(g, '#ffd166', x, top + 11 + k * 2, 1, 1);         // 금단추
    R(g, '#d0679a', x - 5, top + 13, 11, 1);                                         // 허리선
    R(g, '#ffd166', x - 1, top + 4, 3, 1); R(g, '#ff8fb8', x, top + 4, 1, 1);         // 나비넥타이
    for (const [dx, dy] of [[-4, 7], [3, 9], [-3, 16], [4, 15], [-1, 18]]) R(g, '#fff2a8', x + dx, top + dy, 1, 1); // 스팽글
  }
  if (i === 2) { // 맨 위 트렁크에 왕관
    const cx = r.x + (r.w >> 1), y = r.y - 5;
    R(g, '#8a4a6c', cx - 5, y, 11, 6); R(g, '#ffd166', cx - 4, y + 2, 9, 3);
    R(g, '#ffd166', cx - 4, y + 1, 1, 1); R(g, '#ffd166', cx, y + 1, 1, 1); R(g, '#ffd166', cx + 4, y + 1, 1, 1);
    R(g, '#ff8fb8', cx, y + 3, 1, 1); R(g, '#a8e6cf', cx - 3, y + 3, 1, 1); R(g, '#a8e6cf', cx + 3, y + 3, 1, 1);
  }
}

// 스탠딩 마이크 (빈티지 은색 마이크 + 분홍 리본)
function standMic(g, x, F) {
  const O = '#4a3047', top = F - 22;
  R(g, O, x - 4, F - 2, 9, 2); R(g, '#9d8ddc', x - 3, F - 2, 7, 1);            // 둥근 받침
  R(g, O, x - 1, top + 6, 3, F - top - 7); R(g, '#d9d2ee', x, top + 6, 1, F - top - 7); // 봉
  R(g, O, x - 2, top + 12, 5, 2); R(g, '#c9b8f4', x - 1, top + 12, 3, 1);      // 조임 나사
  R(g, O, x - 2, top - 1, 5, 8); R(g, '#e9e4f6', x - 1, top, 3, 6);            // 마이크 머리
  for (let y = top + 1; y < top + 6; y += 2) R(g, '#b9b0d6', x - 1, y, 3, 1);  // 그릴
  R(g, '#ffffff', x - 1, top, 1, 2);
  R(g, '#f27aa5', x - 3, top + 7, 7, 1); R(g, '#f27aa5', x - 3, top + 8, 2, 2); R(g, '#f27aa5', x + 2, top + 8, 2, 2); R(g, '#d0679a', x, top + 7, 1, 2); // 리본
}

function drawStageScene(g, W, H, F) {
  const wall = ['#b9a8ec', '#c3b3f0', '#cdbff4', '#d7cbf6', '#e1d7f9'];
  for (let y = 0; y < F; y++) R(g, wall[Math.min(4, Math.floor(y / F * 5))], 0, y, W, 1);
  stageBack(g, W, F);
  stars(g, W, [[.2, 32], [.35, 24], [.5, 40], [.62, 28], [.8, 38], [.4, 56], [.68, 58], [.88, 26]], '#ffffff', '#fff2a8');
  bulbs(g, 26, W - 26, 16, 6);
  // 체크무늬 무대 바닥
  R(g, '#fff0f6', 0, F, W, 1);
  for (let y = F + 1; y < H; y += 5) for (let x = (((y - F - 1) / 5) % 2) * 8; x < W; x += 16) { R(g, '#f7c6d9', x, y, 8, 5); R(g, '#fde3ee', x + 8, y, 8, 5); }
  R(g, '#d993b6', 0, H - 2, W, 2);
  for (let x = 14; x < W; x += 24) { R(g, '#d993b6', x - 3, H - 4, 7, 3); R(g, '#fff2a8', x - 2, H - 4, 5, 1); }
  curtains(g, W, F, 30, PINK_CLOTH);
  valance(g, W, PINK_CLOTH);
  const solids = [
    { x: 0, y: F, w: W, h: H - F },
    { x: 46, y: F - 16, w: 18, h: 16 },
    { x: 160, y: F - 15, w: 20, h: 15 },
    { x: 162, y: F - 30, w: 16, h: 15 },
  ];
  standMic(g, 86, F);
  solids.slice(1).forEach((s, i) => stageProp(g, s, i));
  return { solids, left: 30, right: W - 30 };
}

// ---------- 토끼 방 ----------
const SEASON_SKY = {
  spring: ['#bfe6ff', '#ffc8dd'], summer: ['#8fd3ff', '#7fd17a'],
  autumn: ['#ffd9a8', '#f08a3c'], winter: ['#cdd7ef', '#ffffff'],
};
function seasonOf(month) {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

// 하늘을 나는 토끼의 초상화 — 이 토끼의 또 다른 꿈
function flyingBunnyPortrait(g, x, y, w, h) {
  R(g, OL, x, y, w, h);
  R(g, '#ffd98a', x + 1, y + 1, w - 2, h - 2); R(g, '#e8b85a', x + 3, y + 3, w - 6, h - 6);
  R(g, '#fff2c4', x + 1, y + 1, w - 2, 1); R(g, '#fff2c4', x + 1, y + 1, 1, h - 2);
  for (const [cx, cy] of [[x + 2, y + 2], [x + w - 4, y + 2], [x + 2, y + h - 4], [x + w - 4, y + h - 4]]) R(g, '#ff9ec4', cx, cy, 2, 2);
  const ix = x + 4, iy = y + 4, iw = w - 8, ih = h - 8;
  bands(g, ix, iy, iw, ih, ['#a9d8ff', '#bfe3ff', '#d4edff', '#e8f6ff']);
  R(g, '#fff2a8', ix + iw - 8, iy + 3, 4, 4); R(g, '#ffe08a', ix + iw - 7, iy + 4, 2, 2);      // 햇님
  pxCloud(g, ix + 1, iy + ih - 7, 1); pxCloud(g, ix + iw - 15, iy + ih - 9, 1); pxCloud(g, ix + 3, iy + 4, 1);
  const cx = ix + Math.round(iw / 2) + 1, cy = iy + Math.round(ih / 2) + 1;
  // 분홍 망토 (펄럭)
  for (let i = 0; i < 15; i++) { const yy = cy + 1 + Math.round(Math.sin(i / 2.2) * 1.5); R(g, i % 4 === 0 ? '#e9679b' : '#ff9ec4', cx - 2 - i, yy, 1, 3 + Math.min(4, i >> 2)); }
  // 하얀 날개 두 장
  const wing = ['....oooo.', '..oowwwwo', '.owwwwwwo', 'owwwwwwo.', 'owwwwoo..', '.oooo....'];
  for (const [wx, wy] of [[cx - 9, cy - 13], [cx - 3, cy - 14]]) wing.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(g, c === 'o' ? '#a993e6' : '#ffffff', wx + i, wy + j, 1, 1); }));
  // 토끼 (팔을 앞으로 쭉 뻗고 나는 자세 = 'jump' 포즈를 90도 회전)
  if (typeof getBunnyFrame === 'function') {
    const f = getBunnyFrame('jump');
    g.save(); g.translate(cx, cy); g.rotate(Math.PI / 2); g.drawImage(f, -9, -16); g.restore();
  }
  for (const [sx, sy] of [[ix + 4, iy + 14], [ix + iw - 5, iy + 16], [ix + 20, iy + 3]]) twinkle(g, sx, sy, '#ffffff');
  // 이름표
  box(g, x + (w >> 1) - 9, y + h - 2, 18, 5, '#ffd98a'); R(g, OL, x + (w >> 1) - 5, y + h, 10, 1);
}

// 방 꾸미기 색 세트
const ROOM_WALLS = {
  pink: ['#ffeef5', '#ffd9e7', '#ffc1d8', '#d8e6ff', '#c6d6f7'],
  mint: ['#e8f7f0', '#cdeee0', '#9fd8bf', '#ffe3ee', '#f6cddd'],
  lavender: ['#f3edff', '#e0d4fb', '#c4b2f2', '#fff0d6', '#f2dcb4'],
  sky: ['#e8f3ff', '#cfe3fb', '#a3c4f0', '#ffe3ee', '#f6cddd'],
  cream: ['#fff7e2', '#ffeac4', '#ffcf8a', '#d8f0e3', '#bfe3d0'],
};
const ROOM_RUGS = { heart: ['#c9a0d8', '#e6d4ff', '#ffd3e4', '#ff9ec4'], star: ['#9fb8ff', '#dbe6ff', '#fff2a8', '#f5c242'], carrot: ['#e0a06a', '#ffe0c2', '#ffd0a0', '#ff9a3c'] };
const ROOM_BEDS = { pink: ['#ff9ec4', '#ffc8dd'], lavender: ['#b9a6ee', '#ddd2fb'], mint: ['#8fd1b3', '#c9f0dc'] };

// 창밖 풍경 (계절마다): 유리 안쪽 38×34칸 (x 21~58, y 17~50)
function windowView(g, season, accent, dim = 0) {
  const X = 21, Y = 17;
  g.save(); g.globalAlpha = 1 - dim;
  if (season === 'spring') { // 벚꽃 가지 + 언덕
    R(g, '#a8e6a0', X, Y + 28, 38, 6); R(g, '#c4f0b8', X + 4, Y + 27, 14, 1);
    R(g, '#9b6b5a', X, Y + 4, 14, 1); R(g, '#9b6b5a', X + 10, Y + 5, 8, 1); R(g, '#9b6b5a', X + 6, Y + 2, 1, 2);
    for (const [bx, by] of [[X + 2, Y + 2], [X + 8, Y + 1], [X + 13, Y + 3], [X + 17, Y + 5], [X + 5, Y + 6]]) { R(g, '#ffc8dd', bx, by, 3, 3); R(g, '#ff9ec4', bx + 1, by + 1, 1, 1); }
  } else if (season === 'summer') { // 해 + 뭉게구름 + 초록 나무
    R(g, '#fff2a8', X + 28, Y + 3, 6, 6); R(g, '#ffd166', X + 29, Y + 4, 4, 4);
    R(g, '#ffffff', X + 3, Y + 6, 10, 3); R(g, '#ffffff', X + 5, Y + 4, 5, 2);
    R(g, '#5fae5a', X + 24, Y + 20, 14, 10); R(g, '#7fd17a', X + 26, Y + 18, 9, 4); R(g, '#8c6a4f', X + 30, Y + 30, 2, 4);
    R(g, '#7fd17a', X, Y + 31, 38, 3);
  } else if (season === 'autumn') { // 단풍나무 + 낙엽 쌓인 땅
    R(g, '#e8a25a', X, Y + 30, 38, 4); R(g, '#f08a3c', X + 2, Y + 30, 6, 1); R(g, '#d9643a', X + 20, Y + 31, 5, 1);
    R(g, '#8c6a4f', X + 8, Y + 20, 2, 10);
    R(g, '#f08a3c', X + 2, Y + 10, 14, 10); R(g, '#e85a3c', X + 4, Y + 8, 9, 3); R(g, '#ffc04a', X + 5, Y + 13, 3, 2); R(g, '#e85a3c', X + 11, Y + 16, 3, 2);
  } else { // 겨울: 눈 덮인 땅 + 작은 눈사람
    R(g, '#ffffff', X, Y + 28, 38, 6); R(g, '#e8eefc', X + 6, Y + 28, 10, 1);
    R(g, '#ffffff', X + 27, Y + 19, 6, 5); R(g, '#ffffff', X + 26, Y + 23, 8, 6); R(g, OL, X + 29, Y + 21, 1, 1); R(g, OL, X + 31, Y + 21, 1, 1); R(g, '#ff9a3c', X + 30, Y + 22, 2, 1);
    R(g, '#e9679b', X + 26, Y + 24, 8, 1);
  }
  void accent; g.restore();
}
// 창밖 날씨 애니메이션 (방 그림 위에 매 프레임): 꽃잎 · 반짝 햇살 · 낙엽 · 눈송이
function windowWeather(c, season, t, X, Y, wx = '') {
  c.save(); c.beginPath(); c.rect(X, Y, 18, 16); c.rect(X + 20, Y, 18, 16); c.rect(X, Y + 18, 18, 16); c.rect(X + 20, Y + 18, 18, 16); c.clip();
  if (wx === 'rain') { // 빗줄기 + 유리창 물방울
    c.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 12; i++) { const x = (i * 29 % 38 + t * 4) % 38, y = (i * 17 % 36 + t * 60 * (0.8 + (i % 3) * 0.15)) % 38 - 2; c.fillRect(X + Math.round(x), Y + Math.round(y), 1, 3); }
    c.fillStyle = 'rgba(220,235,255,0.9)';
    for (let i = 0; i < 4; i++) { const x = 3 + i * 9 + (i % 2) * 2, y = (i * 11 + t * (3 + i)) % 34; c.fillRect(X + x, Y + Math.round(y), 1, 2); }
    c.restore(); return;
  }
  if (wx === 'rainbow' && season !== 'winter') { if (Math.floor(t * 2) % 4 === 0) { c.fillStyle = '#ffffff'; c.fillRect(X + 9, Y + 12, 1, 1); c.fillRect(X + 28, Y + 9, 1, 1); } }
  if (season === 'summer') { // 구름이 천천히 흘러가고, 해가 반짝
    const cx = X - 12 + ((t * 3) % 52); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(Math.round(cx), Y + 11, 9, 2); c.fillRect(Math.round(cx) + 2, Y + 10, 4, 1);
    if (Math.floor(t * 1.5) % 3 === 0) { c.fillStyle = '#fff2a8'; c.fillRect(X + 31, Y + 1, 1, 1); c.fillRect(X + 26, Y + 6, 1, 1); c.fillRect(X + 36, Y + 6, 1, 1); }
  } else {
    const N = season === 'winter' ? 9 : 6, col = { spring: ['#ffc8dd', '#ff9ec4'], autumn: ['#f08a3c', '#e85a3c', '#ffc04a'], winter: ['#ffffff'] }[season];
    const vy = season === 'winter' ? 5 : season === 'spring' ? 6 : 8, vx = season === 'autumn' ? -3 : 3;
    for (let i = 0; i < N; i++) {
      const sx = (i * 37 % 38), sy = (i * 23 % 34), sp = 0.7 + (i % 3) * 0.25;
      const y = (sy + t * vy * sp) % 36, x = ((sx + t * vx * sp + Math.sin(t * 1.3 + i) * 2) % 38 + 38) % 38;
      c.fillStyle = col[i % col.length]; c.fillRect(X + Math.round(x), Y + Math.round(y) - 1, season === 'winter' ? 1 : 2, 1);
    }
  }
  c.restore();
}
function drawRoomScene(g, W, H, F, month = 3, deco = {}) {
  const WAIN = F - 22, rm = deco.room || {}, on = rm.on || {};
  const WC = ROOM_WALLS[rm.wall] || ROOM_WALLS.pink;
  // 벽지: 물방울 + 작은 하트
  R(g, WC[0], 0, 0, W, WAIN);
  for (let y = 6, r = 0; y < WAIN; y += 10, r++) for (let x = (r % 2) * 8 + 3; x < W; x += 16) {
    if ((x + y) % 48 === 3) { R(g, WC[2], x, y, 1, 1); R(g, WC[2], x + 2, y, 1, 1); R(g, WC[2], x, y + 1, 3, 1); R(g, WC[2], x + 1, y + 2, 1, 1); }
    else R(g, WC[1], x, y, 2, 2);
  }
  // 천장 가랜드
  for (let x = 0; x < W; x++) { const yy = 3 + Math.round(Math.sin(x / 22) * 2); R(g, '#c9a0b8', x, yy, 1, 1);
    if (x % 12 === 4) { const c = ['#ff9ec4', '#c9b8f4', '#fff2a8', '#a8e6cf', '#bfe3ff'][(x / 12 | 0) % 5]; for (let i = 0; i < 4; i++) R(g, c, x - 3 + i, yy + 1 + i, 7 - i * 2, 1); } }
  // 아랫벽: 하늘빛 판벽 + 하얀 물결 테두리
  R(g, WC[3], 0, WAIN, W, 22);
  for (let x = 3; x < W; x += 7) R(g, WC[4], x, WAIN + 4, 1, 18);
  for (let x = 0; x < W; x += 8) { R(g, '#ffffff', x, WAIN, 8, 2); R(g, '#ffffff', x + 2, WAIN + 2, 4, 1); }
  R(g, '#b9a8d8', 0, F - 1, W, 1);
  // 바닥: 밝은 마루
  woodFloor(g, W, H, F, ['#f6dcc7', '#efd2bb', '#f6dcc7', '#ebcdb4'], '#fff3e6', '#dcb99c');
  // 화면이 넓으면 방이 양옆으로 늘어난다: 가구는 가운데 224칸 기준으로 그린다
  const W0 = W, dx = Math.max(0, Math.floor((W0 - 224) / 2));
  W = 224; g.save(); g.translate(dx, 0);

  // 창문 (계절) + 레이스 커튼과 리본
  const [sky, accent] = SEASON_SKY[seasonOf(month)];
  box(g, 18, 14, 44, 40, '#ffffff');
  const season = seasonOf(month), wx = deco.weather || '', night = !!deco.night;
  R(g, night ? '#2b2a5e' : wx === 'rain' ? '#a9b6cf' : sky, 21, 17, 38, 34);
  if (night) { // 밤하늘: 달 + 별
    R(g, '#3a3878', 21, 41, 38, 10);
    ['.xxx..', 'xx....', 'x.....', 'x.....', 'xx....', '.xxx..'].forEach((r, j) => [...r].forEach((v, i) => v === 'x' && R(g, '#fff2c0', 48 + i, 19 + j, 1, 1))); // 초승달
    for (const [x, y] of [[24, 20], [30, 26], [36, 19], [26, 31], [44, 29], [55, 31], [33, 38], [52, 40]]) R(g, '#fff6d0', x, y, 1, 1);
  }
  windowView(g, season, accent, night ? 0.45 : wx === 'rain' ? 0.25 : 0);
  if (wx === 'rainbow' && !night) [['#ff9ec4', 0], ['#ffd166', 1], ['#a8e6cf', 2], ['#bfe3ff', 3], ['#c9b8f4', 4]].forEach(([c, k]) => { // 무지개
    for (let a = 0; a <= 32; a++) { const t = Math.PI * a / 32, r = 16 - k; R(g, c, Math.round(40 + Math.cos(t) * r * 1.1), Math.round(46 - Math.sin(t) * r), 1, 1); } });
  R(g, '#ffffff', 39, 17, 2, 34); R(g, '#ffffff', 21, 33, 38, 2);
  R(g, 'rgba(255,255,255,0.45)', 24, 20, 6, 2); R(g, 'rgba(255,255,255,0.45)', 45, 24, 8, 2);
  box(g, 15, 53, 50, 4, '#ffffff');
  R(g, OL, 12, 10, 56, 2);
  for (const cx of [12, 60]) {
    for (let y = 12; y < 58; y++) { const w = y < 30 ? 7 : 5 + Math.round(Math.sin(y / 3) * 1); R(g, '#ffc6da', cx, y, w, 1); R(g, '#ff9ec4', cx + w - 2, y, 2, 1); }
    for (let x = cx; x < cx + 8; x += 2) R(g, '#ffffff', x, 58, 1, 1);
    R(g, '#e9679b', cx + 1, 31, 6, 2); R(g, '#e9679b', cx - 1, 29, 3, 2); R(g, '#e9679b', cx + 6, 29, 3, 2);   // 리본
  }

  // 별 포스터 (등급에 따라 바탕색)
  box(g, 72, 12, 28, 38, ['#5e4f98', '#3f6aa8', '#a8467a', '#b8862b'][deco.rank || 0]);
  R(g, '#fff2a8', 75, 15, 22, 1); R(g, '#fff2a8', 75, 46, 22, 1);
  const st = ['....x....', '...xxx...', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '.xxx.xxx.', 'xx.....xx'];
  st.forEach((row, j) => [...row].forEach((c, i) => c === 'x' && R(g, '#ffd166', 77 + i * 2, 19 + j * 2, 2, 2)));
  R(g, '#ff8fab', 77, 36, 18, 2); R(g, '#c9b8f4', 80, 40, 12, 2);

  // 하늘을 나는 토끼의 초상화
  flyingBunnyPortrait(g, 106, 8, 54, 44);

  // 당근 액자
  box(g, 168, 16, 18, 18, '#fff6e0'); R(g, '#ffd3e4', 169, 17, 16, 1);
  R(g, '#7fd17a', 176, 19, 2, 3); R(g, '#ff9a3c', 175, 22, 4, 3); R(g, '#ff9a3c', 176, 25, 2, 3); R(g, '#e87a1e', 176, 27, 1, 2);
  twinkle(g, 196, 22);
  // 작품 액자 (당근 액자 아래): 출연했던 작품 포스터, 비어 있으면 카메라 그림
  box(g, 164, 37, 26, 17, '#fffaf4'); R(g, '#ffd3e4', 165, 38, 24, 1);
  if (deco.photo) g.drawImage(deco.photo, 166, 39);
  else { R(g, '#efe6f5', 166, 39, 22, 13); ['..x..', 'xxxxx', '.xxx.', 'x...x'].forEach((r, j) => [...r].forEach((c, i) => c === 'x' && R(g, '#c9b8f4', 175 + i, 42 + j * 2, 1, 2))); } // 빈 액자: 별
  twinkle(g, 194, 44, '#c9b8f4');

  // 하얀 서랍장 + 분홍 스탠드 + 인형
  box(g, 2, 72, 20, 32, '#fffafd', '#ffffff');
  for (const yy of [80, 91]) { R(g, '#f3d6e3', 4, yy, 16, 1); R(g, '#ff9ec4', 11, yy + 4, 2, 2); }
  R(g, OL, 11, 62, 2, 10); box(g, 5, 54, 14, 9, '#ff9ec4'); R(g, '#ffd3e4', 6, 55, 12, 2);
  R(g, 'rgba(255,242,168,0.35)', 2, 63, 20, 9);
  if (on.monstera) { // 큰 몬스테라 화분
    box(g, 65, 92, 12, 12, '#f4f0ff', '#ffffff'); R(g, '#c9b8f4', 66, 96, 10, 2);
    for (const [lx, ly, w] of [[58, 70, 12], [70, 64, 11], [64, 78, 10], [74, 76, 10]]) { box(g, lx, ly, w, 9, '#4fa04a', '#6cc04a'); R(g, '#e8f7f0', lx + (w >> 1), ly + 3, 1, 5); }
    R(g, '#3f8f3a', 70, 80, 2, 12);
  } else { // 화분 (데이지)
    // 물 줄 때마다 자란다 (0 새싹 · 1 꽃 하나 · 2 세 송이 · 3 활짝 + 나비)
    const ps = rm.plant ? Math.max(0, Math.min(3, rm.plant.stage | 0)) : 1;
    box(g, 66, 92, 10, 12, '#c9d0f6', '#e2e7ff');
    const stemH = [5, 8, 10, 12][ps];
    R(g, '#5fae5a', 70, 92 - stemH, 2, stemH); R(g, '#7fd17a', 66, 88 - Math.min(2, ps), 4, 2); R(g, '#7fd17a', 72, 87 - Math.min(3, ps), 4, 2);
    const FL = [[70, 92 - stemH - 3], [65, 83], [75, 81], [63, 77], [77, 75]];
    const nF = [0, 1, 3, 5][ps];
    if (ps === 0) { R(g, '#7fd17a', 69, 84, 2, 2); R(g, '#7fd17a', 71, 83, 2, 2); } // 새싹 떡잎
    if (ps >= 3) { R(g, '#5fae5a', 66, 79, 1, 6); R(g, '#5fae5a', 76, 77, 1, 6); }
    for (let i = 0; i < nF; i++) { const [fx, fy] = FL[i]; R(g, '#ffffff', fx - 1, fy, 4, 2); R(g, '#ffffff', fx, fy - 1, 2, 4); R(g, i % 2 ? '#ffb3d1' : '#ffd166', fx, fy, 2, 2); }
    if (ps === 1) { R(g, '#7fd17a', 65, 84, 2, 2); R(g, '#ffd3e4', 65, 83, 2, 1); } // 꽃봉오리
    if (ps === 3) { R(g, '#c9b8f4', 80, 70, 2, 2); R(g, '#c9b8f4', 83, 70, 2, 2); R(g, OL, 82, 70, 1, 3); } // 나비
  }

  // 팬 선물 더미: 받은 선물이 연차에 맞춰 조금씩 쌓인다 (서랍장과 화분 사이)
  const pile = Math.min(14, deco.gifts || 0, (deco.year || 1) * 2 - 1);
  const GIFT_SPOTS = [ // [x, y(바닥 기준 위로), w, h, 상자색, 리본색, 종류]
    [26, 0, 12, 9, '#ff9ec4', '#fff2a8'], [39, 0, 10, 7, '#c9b8f4', '#ffffff'], [50, 0, 12, 10, '#a8e6cf', '#ff9ec4'],
    [28, 9, 9, 7, '#fff2a8', '#e9679b'], [40, 7, 10, 8, '#bfe3ff', '#ff9ec4'], [51, 10, 9, 6, '#ffc6da', '#a993e6'],
    [0, 0, 0, 0, 'juice'], [33, 16, 10, 7, '#ffd3e4', '#7fc8a9'], [45, 15, 8, 6, '#e6d4ff', '#ffd166'],
    [0, 0, 0, 0, 'bear'], [37, 23, 9, 6, '#fff6e0', '#e9679b'], [0, 0, 0, 0, 'flower'], [48, 21, 7, 5, '#a8e6cf', '#ffffff'], [40, 29, 7, 5, '#ff9ec4', '#fff2a8'],
  ];
  for (let i = 0; i < pile; i++) {
    const [x, up, w, h, c, rb] = GIFT_SPOTS[i];
    if (c === 'juice') { box(g, 61, F - 9, 4, 9, '#ff9a3c'); R(g, '#ffffff', 62, F - 6, 2, 2); R(g, OL, 62, F - 11, 2, 2); continue; }
    if (c === 'bear') { // 곰 인형
      const bx = 18, by = F - 10; R(g, OL, bx + 6, by - 2, 3, 3); R(g, OL, bx + 13, by - 2, 3, 3);
      box(g, bx + 6, by, 10, 7, '#e0b48a'); box(g, bx + 5, by + 6, 12, 4, '#e0b48a'); R(g, OL, bx + 9, by + 3, 1, 1); R(g, OL, bx + 12, by + 3, 1, 1); R(g, '#ff9ec4', bx + 10, by + 5, 2, 1);
      continue;
    }
    if (c === 'flower') { // 선반 위 꽃다발
      R(g, '#7fd17a', 18, 66, 1, 6); R(g, '#7fd17a', 20, 65, 1, 7);
      [[15, 64, '#ff9ec4'], [18, 62, '#fff2a8'], [21, 64, '#c9b8f4']].forEach(([fx, fy, fc]) => { R(g, fc, fx, fy, 3, 3); R(g, '#ffffff', fx + 1, fy + 1, 1, 1); });
      continue;
    }
    const y = F - up - h;
    box(g, x, y, w, h, c); R(g, rb, x + (w >> 1) - 1, y, 2, h); R(g, rb, x, y + (h >> 1), w, 1);
    R(g, rb, x + (w >> 1) - 3, y - 2, 2, 2); R(g, rb, x + (w >> 1) + 1, y - 2, 2, 2);
  }
  // 팬레터 게시판 (받은 편지만큼 핀으로 꽂힘)
  // 코르크판: 지금 출연 중인 작품 포스터(왼쪽부터) + 받은 팬레터(오른쪽 끝 칸)
  const posters = (deco.shows || []).slice(0, 3), nP = posters.length;
  const nLet = Math.min(nP ? 6 : 12, deco.letters || 0, (deco.year || 1) * 2);
  if (nLet || nP) {
    box(g, 104, 55, 42, 23, '#e8c49c', '#f2d4b0');
    posters.forEach((pc, i) => { // 작은 포스터 (10×14) + 핀
      const px = 106 + i * 11, py = 59;
      R(g, OL, px - 1, py - 1, 12, 16); g.drawImage(pc, 0, 0, pc.width, pc.height, px, py, 10, 14);
      R(g, '#e9679b', px + 4, py - 2, 2, 2); R(g, '#ffffff', px + 4, py - 2, 1, 1);
    });
    const cols = nP >= 3 ? [140] : nP ? [134, 140] : null; // 포스터가 있으면 편지는 오른쪽 끝 칸에
    const letN = cols ? Math.min(nLet, cols.length * 3) : nLet;
    for (let i = 0; i < letN; i++) {
      const lx = cols ? cols[i % cols.length] : 107 + (i % 6) * 6 + (i >= 6 ? 3 : 0);
      const ly = cols ? 58 + Math.floor(i / cols.length) * 6 + (i % 2) : 58 + Math.floor(i / 6) * 9 + (i % 2);
      R(g, OL, lx - 1, ly - 1, 6, 6); R(g, ['#fffaf4', '#ffe3ee', '#e6f0ff', '#fff6c8'][i % 4], lx, ly, 4, 4);
      R(g, '#ff6f9f', lx + 1, ly + 1, 2, 1); R(g, '#e9679b', lx + 2, ly - 2, 1, 2);
    }
  }

  // 침대 (오른쪽, 올라설 수 있음): 하얀 프레임 + 하트 헤드보드 + 분홍 이불
  const bed = { x: 168, y: F - 18, w: 52, h: 18, oneWay: true };
  box(g, 212, F - 38, 10, 38, '#fffafd', '#ffffff');
  R(g, '#ff9ec4', 214, F - 33, 2, 2); R(g, '#ff9ec4', 217, F - 33, 2, 2); R(g, '#ff9ec4', 214, F - 31, 5, 1); R(g, '#ff9ec4', 215, F - 30, 3, 1); R(g, '#ff9ec4', 216, F - 29, 1, 1);
  box(g, bed.x, bed.y, bed.w, 18, '#fffafd');
  R(g, '#ffffff', bed.x + 1, bed.y + 1, bed.w - 2, 5);
  const BC = ROOM_BEDS[rm.bed] || ROOM_BEDS.pink;
  box(g, bed.x, bed.y - 2, 38, 12, BC[0], BC[1]);
  for (let x = bed.x + 4; x < bed.x + 36; x += 8) { R(g, '#ffffff', x, bed.y + 3, 2, 1); R(g, '#ffffff', x + 3, bed.y + 3, 2, 1); R(g, '#ffffff', x, bed.y + 4, 5, 1); R(g, '#ffffff', x + 1, bed.y + 5, 3, 1); }
  box(g, 199, bed.y - 7, 13, 8, '#ffffff', '#ffffff');
  // 침대 위 토끼 인형
  R(g, OL, 203, bed.y - 15, 2, 6); R(g, OL, 207, bed.y - 15, 2, 6); R(g, '#ffc6da', 203, bed.y - 14, 1, 4); R(g, '#ffc6da', 207, bed.y - 14, 1, 4);
  box(g, 201, bed.y - 10, 10, 8, '#ffffff'); R(g, OL, 203, bed.y - 7, 1, 1); R(g, OL, 208, bed.y - 7, 1, 1); R(g, '#ff9ec4', 205, bed.y - 6, 2, 1);
  R(g, '#d9b5c6', bed.x + 2, F - 3, 3, 3); R(g, '#d9b5c6', bed.x + bed.w - 5, F - 3, 3, 3);

  // 트로피 선반 (수상 횟수만큼)
  if (deco.awards) {
    R(g, OL, 150, 64, 56, 3); R(g, '#fffafd', 150, 64, 56, 2);
    for (let i = 0; i < Math.min(7, deco.awards); i++) {
      const x = 153 + i * 7;
      R(g, '#b8862b', x, 62, 5, 2); R(g, '#ffd166', x + 1, 57, 3, 5); R(g, '#ffd166', x, 55, 5, 2); R(g, '#fff6c8', x + 1, 56, 1, 1);
    }
  }
  // 둥근 러그
  const RC = ROOM_RUGS[rm.rug] || ROOM_RUGS.heart;
  for (let y = 0; y < 9; y++) {
    const inset = Math.round(Math.abs(4 - y) * Math.abs(4 - y) * 0.9);
    R(g, y === 0 || y === 8 ? RC[0] : (y % 2 ? RC[1] : RC[2]), 80 + inset, F + 3 + y, 66 - inset * 2, 1);
  }
  if (rm.rug === 'star') ['..x..', '.xxx.', 'xxxxx', '.x.x.'].forEach((r, j) => [...r].forEach((c, i) => c === 'x' && R(g, RC[3], 108 + i * 2, F + 4 + j * 1.5 | 0, 2, 2)));
  else if (rm.rug === 'carrot') { R(g, '#6cc04a', 112, F + 4, 2, 2); R(g, RC[3], 108, F + 6, 9, 2); R(g, RC[3], 110, F + 8, 5, 1); R(g, RC[3], 112, F + 9, 2, 1); }
  else { R(g, RC[3], 109, F + 5, 2, 2); R(g, RC[3], 113, F + 5, 2, 2); R(g, RC[3], 109, F + 7, 6, 1); R(g, RC[3], 110, F + 8, 4, 1); R(g, RC[3], 111, F + 9, 2, 1); }

  // ---------- 상점에서 산 소품 ----------
  if (on.lights) for (let x = -dx; x < W0 - dx; x++) { // 반짝이 전구 줄
    const y = 11 + Math.round(Math.sin(x / 14) * 2); R(g, '#8a7a96', x, y, 1, 1);
    if ((x + 900) % 9 === 4) { const c = ['#fff2a8', '#ffb3c7', '#bfe3ff', '#c9f0dc'][((x + 900) / 9 | 0) % 4]; R(g, c, x - 1, y + 1, 3, 3); R(g, 'rgba(255,250,220,0.35)', x - 2, y, 5, 5); }
  }
  if (on.mirrorball) { // 미러볼
    R(g, '#8a7a96', 216, 0, 1, 4); R(g, OL, 211, 4, 11, 11);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) if ((i - 4) ** 2 + (j - 4) ** 2 <= 20) R(g, (i + j) % 2 ? '#dfe6f2' : '#b9c6dc', 212 + i, 5 + j, 1, 1);
    R(g, '#ffffff', 214, 7, 2, 2);
    for (const [x, y, c] of [[150, 30, '#bfe3ff'], [176, 48, '#ffb3c7'], [206, 40, '#fff2a8'], [120, 20, '#c9f0dc'], [186, 64, '#bfe3ff']]) R(g, c, x, y, 2, 2);
  }
  if (false && on.poster) { // (판매 종료) 뮤지컬 포스터 액자
    const px = 190, py = 22;
    box(g, px, py, 18, 17, '#3f2a5e'); R(g, '#ffd166', px + 2, py + 2, 14, 1); R(g, '#ffd166', px + 2, py + 14, 14, 1);
    R(g, '#ff9ec4', px + 6, py + 5, 6, 5); R(g, '#fffaf4', px + 7, py + 4, 1, 3); R(g, '#fffaf4', px + 10, py + 4, 1, 3); R(g, '#fffaf4', px + 7, py + 7, 4, 3);
    R(g, '#e9476d', px + 5, py + 11, 8, 1);
  }
  if (on.mic) { // 금빛 마이크 스탠드
    R(g, OL, 86, 76, 1, 28); R(g, '#e8b85a', 87, 76, 1, 28); R(g, OL, 82, 102, 10, 2);
    box(g, 83, 69, 8, 8, '#6f6390'); for (let i = 0; i < 3; i++) R(g, '#9a8fbd', 85 + i * 2, 71, 1, 4); R(g, '#ffd166', 83, 75, 8, 2); R(g, '#ffffff', 84, 70, 2, 1);
  }
  if (on.spotlight) { // 무대 조명 스탠드
    R(g, OL, 153, 78, 2, 26); R(g, OL, 148, 102, 12, 2); // 코르크판·트로피 선반과 안 겹치게 아래로
    box(g, 148, 70, 12, 9, '#5e4f98'); R(g, '#fff2a8', 148, 72, 2, 5);
    g.fillStyle = 'rgba(255,242,168,0.16)'; g.beginPath(); g.moveTo(148, 72); g.lineTo(148, 77); g.lineTo(108, 102); g.lineTo(100, 84); g.fill();
  }
  if (on.cushion) { // 거대 당근 쿠션
    box(g, 150, 92, 17, 12, '#ff9a3c', '#ffb86b'); R(g, '#e87a1e', 154, 96, 8, 1); R(g, '#e87a1e', 156, 99, 6, 1);
    R(g, '#6cc04a', 164, 86, 3, 7); R(g, '#8fd18a', 161, 88, 3, 5);
  }
  // ---- 귀여운 가구·소품 (빈자리에 맞춰 배치) ----
  const MP = (rows, x0, y0, pal) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.' && pal[ch]) R(g, pal[ch], x0 + i, y0 + j, 1, 1); }));
  if (false && on.glowstars) for (const [x, y] of [[76, 54], [92, 58], [152, 60], [206, 30], [214, 46], [3, 46], [140, 8], [60, 62]]) { R(g, '#fff3a0', x, y, 1, 3); R(g, '#fff3a0', x - 1, y + 1, 3, 1); } // 야광 별 스티커
  if (on.cactus) MP(['..g..', '.ggg.', 'gGggg', '.ggg.', 'ooooo', '.opo.', '.ooo.'], 47, 46, { g: '#6cc04a', G: '#ff8fab', o: OL, p: '#e0a06a' }); // 창턱 미니 선인장 (분홍 꽃)
  { // 계절 한정 창가 장식 (창문 위쪽에 걸림, 한 번에 하나)
    const sd = rm.sdeco || 'none';
    if (sd === 'sakura') { // 봄: 벚꽃 가랜드 (창 위쪽을 가로질러 살짝 처진 줄 + 꽃송이)
      for (let x = 22; x <= 60; x++) { const y = 19 + Math.round(3 * Math.sin((x - 22) / 38 * Math.PI)); R(g, '#8a5a6a', x, y, 1, 1); }
      for (const x of [25, 31, 37, 43, 49, 55]) { const y = 19 + Math.round(3 * Math.sin((x - 22) / 38 * Math.PI)) + 1; MP(['.p.', 'pwp', '.p.'], x - 1, y, { p: '#ff9ec4', w: '#fff3a0' }); }
    } else if (sd === 'chime') { // 여름: 유리 풍경 (가운데 매달린 종 + 빨간 종이 띠)
      R(g, '#8a5a6a', 41, 17, 1, 5);
      MP(['..ooo..', '.obbbo.', 'obbwbbo', 'obbbbbo', 'ooooooo'], 38, 22, { o: OL, b: '#9fd8f5', w: '#ffffff' });
      R(g, '#8a5a6a', 41, 27, 1, 2); MP(['rr', 'rr', 'rr', 'rr', 'r.'], 41, 29, { r: '#e8435a' });
    } else if (sd === 'maple') { // 가을: 단풍잎 리스 (동그란 고리에 빨강·주황·노랑 잎)
      R(g, '#8a5a6a', 41, 17, 1, 3);
      const LC = ['#d8433a', '#ff9a3c', '#f5c242'];
      for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const d = Math.hypot(dx, dy); if (d >= 3.6 && d <= 5.9) R(g, d > 5.2 || d < 4 ? '#8a3a2a' : LC[((dx * 7 + dy * 3) % 3 + 3) % 3], 41 + dx, 26 + dy, 1, 1); } // 두꺼운 잎 고리 (바깥·안쪽 테두리는 진한 색)
      MP(['r.r', '.r.', 'r.r'], 40, 31, { r: '#e8435a' }); // 아래 리본
    } else if (sd === 'snow') { // 겨울: 눈송이 모빌 (길이가 다른 세 줄)
      R(g, '#8a5a6a', 26, 17, 30, 1);
      for (const [x, len] of [[29, 5], [41, 9], [53, 4]]) { R(g, '#b9aecb', x, 18, 1, len); MP(['..c..', 'c.w.c', '.www.', 'c.w.c', '..c..'], x - 2, 18 + len, { c: '#6f9fd8', w: '#ffffff' }); }
    }
  }
  if (on.fishbowl) { // 창턱 금붕어 어항
    MP(['..ooooo..', '.obbbbbo.', 'obbbbbbbo', 'obbffbbbo', 'obbbbbbbo', '.obbbbbo.', '..ooooo..'], 24, 46, { o: OL, b: '#bfe3ff', f: '#ff9a3c' });
    R(g, '#ffffff', 26, 48, 1, 2); R(g, '#7ab8e8', 26, 51, 5, 1);
  }
  if (on.wallshelf) { // 별 포스터 아래 벽 선반 + 작은 장식들
    box(g, 73, 60, 26, 3, '#e0b48a'); R(g, '#c9962a', 75, 63, 2, 3); R(g, '#c9962a', 95, 63, 2, 3);
    MP(['.y.', 'yyy', '.y.', 'ooo'], 76, 56, { y: '#ffd166', o: '#c9962a' }); // 작은 트로피
    MP(['oo..oo', 'owoowo', 'owwwwo', 'oowwoo'], 82, 56, { o: OL, w: '#ffffff' }); // 토끼 피규어
    MP(['ppp', 'pPp', 'ppp', '.g.'], 91, 57, { p: '#ff9ec4', P: '#ffd166', g: '#4caf50' }); // 미니 꽃
  }
  if (on.clock) { // 토끼 벽시계 (작품 액자 오른쪽, 트로피 선반이 있으면 그 위로)
    const cy = deco.awards ? -8 : 0;
    R(g, OL, 199, 46 + cy, 2, 4); R(g, OL, 205, 46 + cy, 2, 4); R(g, '#ffc6da', 200, 47 + cy, 1, 2); R(g, '#ffc6da', 206, 47 + cy, 1, 2);
    box(g, 196, 50 + cy, 14, 12, '#ffffff', '#fff0f6'); R(g, OL, 203, 53 + cy, 1, 4); R(g, OL, 203, 56 + cy, 3, 1); R(g, '#ff9ec4', 198, 58 + cy, 2, 1); R(g, '#ff9ec4', 206, 58 + cy, 2, 1);
  }
  if (on.neon) { // 침대 바로 위 하트 네온사인 (빛 번짐). 트로피 선반이 생기면 당근 액자 오른쪽 위 벽으로
    const nx = deco.awards ? 16 : 0, ny = deco.awards ? -30 : 0;
    g.save(); g.translate(nx, ny);
    R(g, 'rgba(255,111,159,.22)', 181, 54, 15, 11);
    MP(['.ppp...ppp.', 'pwwwp.pwwwp', 'pw..ppp..wp', 'pw.......wp', '.pw.....wp.', '..pw...wp..', '...pw.wp...', '....pwp....', '.....p.....'], 183, 55, { p: '#ff6f9f', w: '#ffd0e0' }); // 침대 한가운데 위
    g.restore();
  }
  if (on.balloons) { // 침대 발치에 묶은 풍선 다발
    const BL = deco.awards ? [[165, 76, '#ff8fab'], [172, 72, '#ffd166'], [178, 77, '#c9a3ff']] : [[156, 62, '#ff8fab'], [163, 58, '#ffd166'], [168, 65, '#c9a3ff']]; // 트로피 선반이 있으면 선반 아래로
    for (const [x, y, c] of BL) { R(g, OL, x - 3, y - 4, 7, 8); R(g, c, x - 2, y - 3, 5, 6); R(g, '#ffffff', x - 1, y - 2, 1, 2); R(g, OL, x, y + 4, 1, 1); }
    if (deco.awards) for (const [x, y] of BL) for (let yy = y + 5; yy < 86; yy++) R(g, '#8a7a96', x + Math.round((yy - y - 5) * (169 - x) / Math.max(1, 86 - y - 5)), yy, 1, 1); // 침대 발치에 묶은 줄
    else for (let i = 0; i < 18; i++) { R(g, '#8a7a96', 156 + Math.round(i * 0.55), 67 + i, 1, 1); R(g, '#8a7a96', 163 + Math.round(i * 0.2), 63 + i, 1, 1); }
  }
  if (on.teatable) { // 동그란 티 테이블 + 찻잔
    box(g, 98, F - 13, 24, 3, '#fffaf4'); R(g, '#ffc6da', 99, F - 12, 22, 1); R(g, '#e0b48a', 109, F - 10, 2, 10); R(g, '#e0b48a', 104, F - 1, 12, 1);
    MP(['.oooo.o', 'owwwwoo', 'owpwwo.', '.oooo..'], 101, F - 17, { o: OL, w: '#ffffff', p: '#ff8fab' }); // 찻주전자
    MP(['oooo', 'owwo', '.oo.'], 113, F - 16, { o: OL, w: '#fff6e0' }); // 찻잔
  }
  if (on.bookstack) for (const [i, c] of ['#5fa8ff', '#ff8fab', '#ffd166', '#7fd17a', '#c9a3ff'].entries()) { const w = 12 - (i % 2) * 2; box(g, 128 + (i % 2), F - 4 - i * 4, w, 4, c); R(g, '#ffffff', 130 + (i % 2), F - 2 - i * 4, w - 5, 1); } // 알록달록 책 더미
  if (on.musicstand) { // 악보 보면대 (펼친 악보 + 삼각 다리)
    const x = 46, ft = F + 9;
    R(g, OL, x, F - 10, 1, ft - F + 8); R(g, '#9a8fbd', x + 1, F - 10, 1, ft - F + 8);     // 봉
    for (let k = 0; k < 6; k++) { R(g, OL, x - 1 - k, ft - 5 + k, 1, 1); R(g, OL, x + 2 + k, ft - 5 + k, 1, 1); } // 다리
    R(g, OL, x - 1, ft - 1, 3, 1);
    R(g, OL, x - 10, F - 24, 22, 13); R(g, '#6f6390', x - 9, F - 23, 20, 11);              // 받침판
    R(g, OL, x - 11, F - 12, 24, 2); R(g, '#9a8fbd', x - 10, F - 12, 22, 1);               // 아래 턱
    R(g, '#fffaf4', x - 8, F - 22, 9, 10); R(g, '#fffaf4', x + 1, F - 22, 9, 10); R(g, '#e6d6d8', x, F - 22, 1, 10); // 펼친 악보
    for (let j = 0; j < 3; j++) { R(g, '#c9b8f4', x - 7, F - 20 + j * 3, 7, 1); R(g, '#c9b8f4', x + 2, F - 20 + j * 3, 7, 1); }
    for (const [nx, ny, c] of [[x - 6, F - 19, '#e9679b'], [x - 3, F - 17, '#7a5fc8'], [x + 3, F - 18, '#e9679b'], [x + 6, F - 15, '#7a5fc8']]) { R(g, c, nx, ny, 2, 2); R(g, c, nx + 1, ny - 3, 1, 3); }
  }
  if (on.mirror) MP(['...o.o...', '..opopo..', '...opo...', '....o....', '.ooooooo.', 'oPPPPPPPo', 'oPbwbbbPo', 'oPbwbbbPo', 'oPbbwbbPo', 'oPbbbbbPo', 'oPbbbbbPo', '.oPbbbPo.', '..ooooo..'],
    3, 31, { o: OL, P: '#ff9ec4', p: '#ff6f9f', b: '#d8ecfa', w: '#ffffff' }); // 하트 벽거울 (서랍장 스탠드 위 벽)
  if (on.slippers) for (const [x, y] of [[56, F + 6], [66, F + 9]]) MP(['..o.o....', '.opopo...', '.opopo...', 'oooooooo.', 'owwwwwwwo', 'owkwwwwwo', 'owwrwwwwo', '.ooooooo.'], x, y, { o: OL, w: '#ffffff', p: '#ff9ec4', k: OL, r: '#ff9ec4' }); // 토끼 슬리퍼 (보면대 옆 바닥 · 휴대폰 이동 패드에 안 가리게)
  if (on.vase) MP(['.p..y.', 'pPpyYy', '.pgyy.', '..gg..', '..g...', 'oooooo', 'obwbbo', 'obbbbo', 'obbbbo', 'obbbbo', '.obbo.', '.oooo.'], 142, F - 12,
    { o: OL, p: '#ff8fab', P: '#e9476d', y: '#ffd166', Y: '#f5a623', g: '#5fae5a', b: '#c9b8f4', w: '#ffffff' }); // 꽃다발 화병 (책 더미와 조명 스탠드 사이)
  if (on.plush) { // 대형 토끼 인형 (침대 위)
    const px = 184, py = bed.y - 22, ek = deco.awards ? 4 : 0; // 트로피 선반이 있으면 귀를 살짝 접어 선반 아래에
    R(g, OL, px + 3, py + ek, 3, 9 - ek); R(g, OL, px + 10, py + ek, 3, 9 - ek); R(g, '#ffffff', px + 4, py + 1 + ek, 1, 7 - ek); R(g, '#ffffff', px + 11, py + 1 + ek, 1, 7 - ek);
    box(g, px, py + 8, 16, 13, '#ffffff'); R(g, OL, px + 4, py + 13, 2, 2); R(g, OL, px + 10, py + 13, 2, 2); R(g, '#ff9ec4', px + 7, py + 16, 2, 1);
    R(g, '#ffc6da', px + 2, py + 15, 2, 1); R(g, '#ffc6da', px + 12, py + 15, 2, 1); R(g, '#e8435a', px + 6, py + 19, 4, 2);
  }

  g.restore();

  // ---------- 방 양옆 (넓은 방에서만 보이는 자리) ----------
  const L0 = dx - 48, R0 = dx + 224;
  if (on.shelf) { // 대본 책장 (벽 선반): 연차만큼 대본이 쌓인다
    const n = Math.min(12, Math.max(2, deco.year || 1));
    for (const sy of [22, 44]) { R(g, OL, L0 + 4, sy, 40, 3); R(g, '#d9a77a', L0 + 5, sy, 38, 2); }
    for (let i = 0; i < n; i++) {
      const row = i < 6 ? 0 : 1, k = i % 6, bx = L0 + 7 + k * 6, h = 11 + ((i * 7) % 4), by = (row ? 44 : 22) - h;
      const c = ['#ff9ec4', '#c9b8f4', '#a8e6cf', '#fff2a8', '#bfe3ff', '#ffb38a'][i % 6];
      R(g, OL, bx, by, 5, h); R(g, c, bx + 1, by + 1, 3, h - 1); R(g, '#ffffff', bx + 2, by + 3, 1, 2);
    }
  }
  if (on.rack) { // 의상 행거: 모은 공연 의상이 걸린다
    const W8 = deco.wardrobe || [];
    R(g, OL, L0 + 6, 58, 2, F - 58); R(g, OL, L0 + 40, 58, 2, F - 58); R(g, OL, L0 + 6, 57, 36, 2); R(g, '#c9a0b8', L0 + 7, 57, 34, 1);
    R(g, OL, L0 + 3, F - 2, 8, 2); R(g, OL, L0 + 37, F - 2, 8, 2);
    const CC = { cape: '#3f2a5e', tophat: '#2b2140', gat: '#4a3a2a', crown: '#ffd166', beret: '#e8435a', rose: '#ff8fab', tiara: '#c9b8f4', scarf: '#ffb38a' };
    const list = W8.length ? W8 : [];
    list.slice(0, 6).forEach((k, i) => {
      const x = L0 + 10 + i * 5, c = CC[k] || '#bfe3ff';
      R(g, OL, x + 1, 59, 1, 2); R(g, OL, x - 1, 61, 6, 16); R(g, c, x, 62, 4, 14); R(g, 'rgba(255,255,255,0.35)', x, 62, 1, 13);
    });
    if (!list.length) { R(g, '#b9a8d8', L0 + 14, 59, 1, 3); R(g, '#b9a8d8', L0 + 22, 59, 1, 3); }
  }
  if (false && on.posterwall) { // (판매 종료) 출연작 포스터 벽
    const n = Math.min(6, Math.max(1, Math.ceil((deco.stage || 0) / 6)));
    for (let i = 0; i < n; i++) {
      const px = R0 + 4 + (i % 3) * 14, py = 12 + Math.floor(i / 3) * 19;
      const c = ['#5e4f98', '#e9476d', '#2f7a6a', '#b8862b', '#3f2a5e', '#ff8fab'][i];
      box(g, px, py, 12, 16, c); R(g, '#fff2a8', px + 2, py + 2, 8, 1); R(g, '#ffffff', px + 4, py + 5, 4, 5); R(g, '#fff2a8', px + 2, py + 12, 8, 1);
    }
  }
  if (on.piano) { // 업라이트 피아노
    const px = R0 + 6, py = F - 30;
    box(g, px, py, 38, 30, '#4a2f3f'); R(g, '#6b4458', px + 2, py + 2, 34, 6); R(g, '#ffd166', px + 16, py + 4, 6, 2);
    R(g, OL, px + 2, py + 12, 34, 7); R(g, '#fffaf4', px + 3, py + 13, 32, 5);
    for (let k = 0; k < 7; k++) R(g, OL, px + 5 + k * 4, py + 13, 2, 3);
    R(g, OL, px + 8, py + 4, 1, 1); R(g, '#c9b8f4', px + 26, py - 4, 4, 4); R(g, '#8fd18a', px + 27, py - 7, 2, 3); // 작은 화분
  }
  return {
    solids: [{ x: 0, y: F, w: W0, h: H - F }, Object.assign({}, bed, { x: bed.x + dx })],
    left: dx > 0 ? 12 : 24, right: W0 - 12,
    nap: { x: 190 + dx, y: bed.y - 4, head: 211 + dx, bed: bed.y + 1, blanket: [bed.x + dx, 31], cover: [bed.x + dx, bed.y - 2, 31, 12] }, // 누운 토끼: 머리 끝(베개)·등 높이·이불 범위 + 끌어올릴 배경 이불
    ambient: (c, t) => windowWeather(c, season, t, 21 + dx, 17, wx),
    night: night ? { lamp: [12 + dx, 62], window: [18 + dx, 14, 44, 40], lights: !!on.lights, w: W0, h: H } : null,
  };
}

// ---------- 활동 장면 ----------
// 장르별 공연 무대: kind = 'show:<테마>:<large|>'
function themeBackdrop(g, W, F, theme) {
  const cx = W / 2;
  switch (theme) {
    case 'noir': { // 안개 낀 밤 골목: 초승달, 가로등, 앙상한 나무
      bands(g, 0, 0, W, F, ['#2a1e3d', '#33264a', '#3d2e57', '#4a3866']);
      R(g, '#f2e9c9', 150, 18, 8, 8); R(g, '#33264a', 153, 18, 5, 6);
      for (const [x, y] of [[60, 20], [80, 12], [176, 30], [120, 16]]) R(g, '#cfc2ef', x, y, 1, 1);
      R(g, '#1c1429', 60, 30, 3, F - 30); for (let i = 0; i < 5; i++) R(g, '#1c1429', 52 + i * 3, 34 + i * 5, 14 - i * 2, 1); // 나무
      R(g, '#1c1429', 168, 40, 2, F - 40); R(g, '#1c1429', 164, 38, 10, 3); R(g, '#ffe9a8', 166, 41, 6, 3);                  // 가로등
      g.fillStyle = 'rgba(255,233,168,0.12)'; g.beginPath(); g.moveTo(166, 44); g.lineTo(172, 44); g.lineTo(186, F); g.lineTo(152, F); g.fill();
      for (let y = F - 16; y < F; y += 4) R(g, 'rgba(220,210,255,0.10)', 0, y, W, 3);                                             // 안개
      break;
    }
    case 'romance': { // 분홍 노을 + 하트 창 + 장미 넝쿨
      bands(g, 0, 0, W, F, ['#ffc9dc', '#ffd6e4', '#ffe2ea', '#fff0ea']);
      const hx = cx - 18, hy = 22;
      ['..xxx...xxx..', '.xxxxx.xxxxx.', 'xxxxxxxxxxxxx', 'xxxxxxxxxxxxx', '.xxxxxxxxxxx.', '..xxxxxxxxx..', '...xxxxxxx...', '....xxxxx....', '.....xxx.....', '......x......']
        .forEach((r, j) => [...r].forEach((c, i) => c === 'x' && R(g, j < 3 ? '#fff6f9' : '#ffe1ec', hx + i * 3, hy + j * 3, 3, 3)));
      for (let x = 40; x < W - 40; x += 9) { R(g, '#6cbf7a', x, 14 + (x % 3), 6, 1); R(g, '#e9476d', x + 2, 12 + (x % 4), 3, 3); }
      break;
    }
    case 'show': { // 쇼 뮤지컬: 큰 별 + 전구 간판 + 계단식 조명
      bands(g, 0, 0, W, F, ['#3b2a6b', '#4a3580', '#5a4196']);
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI; R(g, 'rgba(255,240,170,0.10)', cx + Math.cos(a) * 60 - 1, F - 10 - Math.sin(a) * 70, 3, 60); }
      box(g, cx - 34, 16, 68, 18, '#e9476d', '#ff7a9c');
      for (let x = cx - 31; x < cx + 32; x += 5) { R(g, '#fff2a8', x, 18, 2, 2); R(g, '#fff2a8', x, 30, 2, 2); }
      ['....x....', '...xxx...', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '.xx...xx.'].forEach((r, j) => [...r].forEach((c, i) => c === 'x' && R(g, '#ffd166', cx - 9 + i * 2, 21 + j * 1.5 | 0, 2, 2)));
      break;
    }
    case 'gat': case 'crown': { // 사극/시대극: 달밤의 궁궐 지붕 + 등롱
      bands(g, 0, 0, W, F, ['#1f2a4d', '#283660', '#334373', '#405089']);
      R(g, '#fff3c4', cx - 10, 12, 20, 20); R(g, '#fffbe6', cx - 7, 15, 6, 6);                       // 보름달
      for (let x = 34; x < W - 34; x++) { const d = Math.abs(x - cx); const y = 52 + Math.round(Math.pow(d / 80, 2) * -10); R(g, '#141b33', x, y, 1, F - y); }
      R(g, '#141b33', 34, 44, 18, 2); R(g, '#141b33', W - 52, 44, 18, 2);
      for (const x of [58, W - 62]) { R(g, OL, x + 1, 60, 1, 4); box(g, x - 2, 64, 8, 10, '#e9476d'); R(g, '#ffd166', x, 66, 4, 6); }
      break;
    }
    case 'epic': { // 혁명의 바리케이드 + 붉은 깃발
      bands(g, 0, 0, W, F, ['#4a2b3a', '#5e3446', '#7a4152', '#9a5560']);
      for (let i = 0; i < 6; i++) R(g, 'rgba(255,255,255,0.06)', 40 + i * 25, 20 + (i % 3) * 8, 30, 6);
      const base = F - 4;
      [[50, 16, 30, '#5b3a2a'], [76, 26, 40, '#6b4632'], [112, 34, 30, '#5b3a2a'], [138, 22, 40, '#6b4632']].forEach(([x, h, w, c]) => { box(g, x, base - h, w, h, c); R(g, '#3a2418', x + 3, base - h + 4, w - 6, 1); });
      R(g, '#3a2418', 120, 26, 2, base - 60); R(g, '#e0233d', 122, 26, 22, 12); R(g, '#a81830', 122, 34, 22, 4);
      break;
    }
    case 'fantasy': { // 별밤의 성 + 큰 달
      bands(g, 0, 0, W, F, ['#2b2f6b', '#383d80', '#4a4f99', '#6466b3']);
      R(g, '#fff6d6', 150, 14, 16, 16); R(g, '#fffbe9', 153, 17, 5, 5);
      for (let i = 0; i < 22; i++) R(g, i % 3 ? '#fff2a8' : '#ffffff', 36 + (i * 37) % 150, 8 + (i * 23) % 50, 1, 1);
      const cy0 = 46; R(g, '#232657', 70, cy0, 80, F - cy0);
      for (const [x, h] of [[70, 22], [96, 34], [120, 28], [140, 20]]) { R(g, '#232657', x, cy0 - h, 10, h); R(g, '#232657', x + 2, cy0 - h - 6, 6, 6); R(g, '#ffd166', x + 4, cy0 - h + 6, 2, 3); }
      break;
    }
    default: { // 드라마: 따뜻한 노을 + 창문 많은 마을
      bands(g, 0, 0, W, F, ['#ffb48a', '#ffc49a', '#ffd7ae', '#ffe7c4']);
      R(g, '#fff3c4', cx - 8, 40, 16, 16);
      [[40, 50, 28], [70, 40, 22], [96, 56, 26], [126, 44, 24], [154, 52, 30]].forEach(([x, y, w]) => { R(g, '#c97f6a', x, y, w, F - y); for (let yy = y + 5; yy < F - 8; yy += 9) for (let xx = x + 4; xx < x + w - 4; xx += 7) R(g, '#ffe7a8', xx, yy, 3, 4); });
    }
  }
}
function themeStairs(g, W, F) { // 대극장 세트: 가운데 하얀 대계단
  const cx = W / 2;
  for (let i = 0; i < 5; i++) {
    const w = 120 - i * 18, y = F - 5 - i * 5;
    R(g, OL, cx - w / 2 - 1, y - 1, w + 2, 6); R(g, '#fffaf4', cx - w / 2, y, w, 4); R(g, '#e8c8a8', cx - w / 2, y + 4, w, 1); R(g, '#f2c14e', cx - w / 2, y, w, 1);
  }
}

// ---------- 프롤로그 장면 ----------
function drawPrologueScene(g, W, H, F, kind) {
  const solid = { solids: [{ x: 0, y: F, w: W, h: H - F }], left: 20, right: W - 20 };
  if (kind === 'pro_theater') { // 객석에서 바라본 무대: 어두운 객석, 밝은 무대, 앞줄 의자 등받이
    R(g, '#1f1530', 0, 0, W, H);
    for (let i = 0; i < 26; i++) R(g, '#3a2a58', (i * 53) % W, (i * 29) % 40, 1, 1);
    box(g, 38, 8, 148, 64, '#3d2f66'); R(g, '#5a4796', 40, 10, 144, 40);           // 무대 안쪽 벽
    R(g, '#c98fb0', 40, 50, 144, 20); for (let x = 40; x < 184; x += 12) R(g, '#b57a9c', x, 50, 1, 20); // 무대 바닥
    R(g, '#f2c6dc', 40, 50, 144, 1);
    for (let y = 10; y < 70; y++) { const w = 22 - Math.round((y - 10) * 0.12); R(g, y % 3 ? '#e483b0' : '#d0679a', 40, y, w, 1); R(g, y % 3 ? '#e483b0' : '#d0679a', 184 - w, y, w, 1); }
    for (let x = 40; x < 184; x++) { const d = 4 + Math.round(Math.sin((x - 40) / 12 * Math.PI) * 2); R(g, '#d0679a', x, 10, 1, d); R(g, '#fff2a8', x, 10 + d, 1, 1); }
    g.fillStyle = 'rgba(255,240,190,0.18)'; g.beginPath(); g.moveTo(106, 10); g.lineTo(118, 10); g.lineTo(134, 70); g.lineTo(90, 70); g.fill(); // 핀 조명
    R(g, '#140d22', 0, 72, W, H - 72);                                                  // 객석
    solid.front = (g2) => { // 앞줄 사람들 뒷모습과 의자 등받이
      for (let x = -4; x < W; x += 22) { if (Math.abs(x + 9 - 120) < 14) continue; R(g2, '#2a1d40', x + 5, 80, 12, 10); R(g2, '#2a1d40', x + 7, 74, 3, 7); R(g2, '#2a1d40', x + 12, 74, 3, 7); }
      for (let x = 0; x < W; x += 22) { box(g2, x, 92, 20, 34, '#6b2a48', '#8a3a5e'); R(g2, '#4a1d33', x + 3, 98, 14, 1); }
    };
    solid.left = 120; solid.right = 120;
    return solid;
  }
  if (kind === 'pro_night') { // 밤늦은 연습실: 보컬실 + 어둠 + 창밖 달
    const w = drawActivityScene(g, W, H, F, 'vocal');
    g.fillStyle = 'rgba(30,20,70,0.55)'; g.fillRect(0, 0, W, H);
    box(g, 188, 40, 26, 24, '#2b2f6b'); R(g, '#fff3c4', 200, 44, 8, 8); R(g, '#2b2f6b', 203, 44, 5, 5); // 창문과 초승달
    for (const [x, y] of [[192, 58], [197, 46], [209, 60]]) R(g, '#fff2a8', x, y, 1, 1);
    g.fillStyle = 'rgba(255,236,170,0.22)'; g.beginPath(); g.moveTo(96, 0); g.lineTo(126, 0); g.lineTo(140, F); g.lineTo(82, F); g.fill(); // 스탠드 불빛
    return w;
  }
  if (kind === 'pro_grad') { // 졸업 공연장: 분홍 커튼 + 졸업 현수막 + 학사모 던지기
    const w = drawActivityScene(g, W, H, F, 'acting');
    box(g, 62, 18, 100, 16, '#ff9ec4', '#ffc8dd'); R(g, '#e9679b', 62, 32, 100, 2);
    // 현수막 위 학사모 + 별 장식
    for (const x of [74, 150]) { R(g, OL, x - 5, 23, 11, 2); R(g, OL, x - 3, 25, 7, 3); R(g, '#ffd166', x + 4, 24, 1, 5); }
    for (let i = 0; i < 5; i++) { const x = 92 + i * 9; R(g, '#fffaf4', x, 24, 5, 1); R(g, '#fffaf4', x + 2, 22, 1, 5); }
    return w;
  }
  return drawActivityScene(g, W, H, F, kind);
}

function drawActivityScene(g, W, H, F, kind, month = 3) {
  const solid = { solids: [{ x: 0, y: F, w: W, h: H - F }], left: 20, right: W - 20 };
  if (String(kind).startsWith('show:')) {
    const [, theme, big, id] = kind.split(':');
    if (id && SHOW_SETS[id]) SHOW_SETS[id](g, W, F);
    else { themeBackdrop(g, W, F, theme); if (big) themeStairs(g, W, F); }
    woodFloor(g, W, H, F, ['#c98fb0', '#bd82a4', '#c98fb0', '#b57a9c'], '#f2c6dc', '#9c6386');
    curtains(g, W, F, 34, PINK_CLOTH); valance(g, W, PINK_CLOTH);
    solid.left = 34; solid.right = W - 34;
    return solid;
  }
  switch (kind) {
    case 'vocal': { // 보컬 연습실 (파스텔)
      R(g, '#ffe3ee', 0, 0, W, F);
      for (let x = 0; x < W; x += 12) R(g, '#ffd6e6', x, 0, 5, F);
      R(g, '#eaa9c5', 0, F - 25, W, 1); R(g, '#f7c6d9', 0, F - 24, W, 24);
      for (let x = 6; x < W; x += 30) { R(g, '#eeb5ce', x, F - 20, 24, 1); R(g, '#eeb5ce', x, F - 20, 1, 15); R(g, '#ffd9e7', x + 23, F - 20, 1, 15); }
      box(g, 30, 6, 164, 30, '#fffaf4', '#ffffff');            // 악보 보드
      for (let i = 0; i < 5; i++) R(g, '#c9b8f4', 38, 12 + i * 4, 148, 1);
      [[48, 15, '#e9679b'], [66, 19, '#a993e6'], [84, 11, '#e9679b'], [104, 17, '#a993e6'], [124, 13, '#e9679b'], [146, 21, '#a993e6'], [168, 15, '#e9679b']]
        .forEach(([x, y, c]) => { R(g, c, x, y, 3, 3); R(g, c, x + 2, y - 7, 1, 7); });
      twinkle(g, 20, 14); twinkle(g, 206, 24, '#ffffff'); twinkle(g, 14, 44, '#ffffff');
      box(g, 152, 84, 58, 20, '#fffafd', '#ffffff');           // 하얀 피아노
      R(g, '#ffd3e4', 153, 85, 56, 3);
      for (let x = 156; x < 207; x += 5) R(g, '#5e3550', x, 89, 2, 5);
      R(g, '#e9679b', 152, 98, 58, 1);
      checker(g, 0, F, W, H - F, 8, '#fde3ee', '#f7c6d9'); R(g, '#fff0f6', 0, F, W, 1);
      break;
    }
    case 'dance': { // 거울 댄스실 (파스텔)
      R(g, '#e6dcfb', 0, 0, W, F);
      for (let y = 4; y < F; y += 10) for (let x = (y / 10 % 2) * 10 + 4; x < W; x += 20) R(g, '#f3eeff', x, y, 2, 2);
      bulbs(g, 0, W, 2, 3);
      for (let x = 8; x < W - 8; x += 52) {                     // 분홍 테 거울
        R(g, OL, x, 12, 50, 68); R(g, '#f7a9c6', x + 1, 13, 48, 66); R(g, '#d8eaff', x + 3, 15, 44, 62);
        R(g, 'rgba(255,255,255,0.7)', x + 9, 19, 3, 52); R(g, 'rgba(255,255,255,0.45)', x + 15, 19, 1, 52);
        R(g, '#ffd3e4', x + 22, 10, 6, 3);
      }
      R(g, OL, 0, 62, W, 4); R(g, '#ffffff', 0, 63, W, 2);      // 바(barre)
      for (let x = 20; x < W; x += 60) { R(g, OL, x, 66, 3, 16); R(g, '#fffafd', x + 1, 66, 1, 16); }
      woodFloor(g, W, H, F, ['#f6d7e6', '#efcde0', '#f6d7e6', '#e9c4da'], '#fff0f6', '#d9a9c4');
      break;
    }
    case 'acting': { // 작은 극장 무대
      const wall = ['#6f5fa8', '#8676bd'];
      R(g, wall[0], 0, 0, W, F); R(g, wall[1], 0, F / 2, W, F / 2);
      for (let y = 20; y < F; y += 12) for (let x = ((y / 12) % 2) * 12; x < W; x += 24) R(g, 'rgba(255,255,255,0.06)', x, y, 12, 12);
      woodFloor(g, W, H, F, ['#c98fb0', '#bd82a4', '#c98fb0', '#b57a9c'], '#f2c6dc', '#9c6386');
      curtains(g, W, F, 34, PINK_CLOTH); valance(g, W, PINK_CLOTH);
      solid.left = 34; solid.right = W - 34;
      break;
    }
    case 'gym': { // 공원 조깅
      R(g, '#a8dcff', 0, 0, W, F);
      R(g, '#ffffff', 30, 16, 20, 5); R(g, '#ffffff', 36, 12, 10, 4); R(g, '#ffffff', 150, 24, 24, 5); R(g, '#ffffff', 156, 20, 12, 4);
      for (let x = -10; x < W; x += 46) { // 나무
        R(g, '#8a5a3b', x + 14, 64, 5, 34);
        for (let j = 0; j < 4; j++) R(g, j % 2 ? '#4fa04a' : '#5fb35a', x + 4 + j, 40 + j * 7, 25 - j * 2, 8);
      }
      R(g, '#7fd17a', 0, 90, W, F - 90); R(g, '#6cc04a', 0, 90, W, 1);
      R(g, '#e6cfa3', 0, F, W, H - F); R(g, '#f3e2bd', 0, F, W, 1); R(g, '#c9ad7d', 0, F + 10, W, 1);
      break;
    }
    case 'study': { // 비비의 작업실: 모눈 벽, 화이트보드 그래프, 책장, 창밖 밤하늘, 노트북 책상
      R(g, '#e3f4ee', 0, 0, W, F);
      for (let x = 0; x < W; x += 6) R(g, '#d3ece3', x, 0, 1, F);
      for (let y = 0; y < F; y += 6) R(g, '#d3ece3', 0, y, W, 1);
      R(g, '#c7e3d8', 0, F - 18, W, 18); for (let x = 0; x < W; x += 8) R(g, '#ffffff', x, F - 18, 8, 1);
      // 책장
      box(g, 6, 14, 42, 90, '#b98a6a', '#d6a684');
      const BOOK = ['#ff9ec4', '#c9b8f4', '#8fd1c0', '#ffd166', '#9fb8ff', '#f4a582', '#e9679b', '#7fc8a9'];
      for (let r = 0; r < 4; r++) {
        const y = 18 + r * 21; R(g, '#8a5f45', 8, y + 18, 38, 2);
        for (let x = 10, i = r; x < 44; i++) {
          const w = 3 + (i * 7 % 3), h = 13 + (i * 5 % 5);
          if (r === 2 && x > 30) { box(g, x, y + 10, 10, 8, '#fff6e0'); R(g, '#ff9a3c', x + 4, y + 12, 2, 4); break; } // 당근 액자
          R(g, OL, x - 1, y + 18 - h - 1, w + 2, h + 1); R(g, BOOK[i % BOOK.length], x, y + 18 - h, w, h); R(g, 'rgba(255,255,255,0.45)', x, y + 20 - h, w, 1);
          x += w + 2;
        }
      }
      // 화이트보드: 막대그래프 + 오르는 꺾은선 + 체크리스트
      box(g, 58, 10, 76, 50, '#ffffff'); R(g, '#9fb8ff', 58, 58, 76, 2); R(g, OL, 62, 60, 68, 1);
      R(g, '#5e3550', 64, 16, 1, 34); R(g, '#5e3550', 64, 49, 46, 1);
      [[68, 8, '#c9b8f4'], [76, 13, '#c9b8f4'], [84, 11, '#c9b8f4'], [92, 19, '#ff9ec4'], [100, 26, '#ff9ec4']].forEach(([x, h, c]) => R(g, c, x, 49 - h, 5, h));
      const pts = [[67, 44], [75, 40], [83, 41], [91, 32], [99, 25], [107, 18]];
      for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; for (let k = 0; k <= 8; k++) R(g, '#e9679b', Math.round(x0 + (x1 - x0) * k / 8), Math.round(y0 + (y1 - y0) * k / 8), 1, 1); }
      R(g, '#e9679b', 105, 17, 4, 1); R(g, '#e9679b', 108, 17, 1, 4);
      for (let i = 0; i < 4; i++) { R(g, '#5e3550', 114, 18 + i * 8, 3, 3); if (i < 3) { R(g, '#3fae7a', 115, 19 + i * 8, 1, 1); } R(g, '#b6a6c8', 119, 19 + i * 8, 11 - (i % 2) * 3, 1); }
      R(g, '#ff5a7a', 70, 52, 8, 3); R(g, '#7fc8a9', 80, 52, 8, 3); // 보드마커
      // 시계 + 포스트잇
      box(g, 144, 10, 16, 16, '#fffaf4'); R(g, OL, 151, 13, 1, 6); R(g, OL, 151, 17, 4, 1);
      [[140, 32, '#fff2a8'], [152, 36, '#ffc6da'], [144, 44, '#c9f0dc']].forEach(([x, y, c]) => { box(g, x, y, 10, 9, c); R(g, '#b6a6c8', x + 2, y + 3, 6, 1); R(g, '#b6a6c8', x + 2, y + 5, 4, 1); });
      // 창문: 밤하늘
      box(g, 170, 10, 46, 42, '#ffffff');
      bands(g, 173, 13, 40, 36, ['#5e4f98', '#6f5fa8', '#8676bd', '#a38fd0']);
      R(g, '#ffffff', 191, 13, 2, 36); R(g, '#ffffff', 173, 29, 40, 2);
      R(g, '#fff6c8', 202, 16, 6, 6); R(g, '#5e4f98', 205, 16, 3, 3); // 초승달
      [[178, 18], [186, 23], [180, 38], [198, 40], [208, 34]].forEach(([x, y]) => twinkle(g, x, y, '#fff2a8'));
      // 책상 + 노트북 + 머그 + 화분
      box(g, 172, 76, 50, 6, '#d6a684', '#ecc3a2'); R(g, OL, 176, 82, 2, 22); R(g, OL, 214, 82, 2, 22);
      box(g, 182, 64, 20, 12, '#cfd6e8'); R(g, '#9fd8ff', 184, 66, 16, 8); R(g, '#ffffff', 186, 68, 6, 1); R(g, '#ffffff', 186, 70, 9, 1); R(g, '#ff9ec4', 186, 72, 4, 1);
      R(g, OL, 178, 75, 28, 1); R(g, '#e6e9f2', 179, 74, 26, 1);
      box(g, 208, 68, 7, 8, '#ff9ec4'); R(g, OL, 215, 70, 2, 3);
      box(g, 52, 90, 12, 14, '#f4a582'); for (let i = 0; i < 4; i++) R(g, i % 2 ? '#5fae5a' : '#8fd18a', 50 + i * 4, 78 + (i % 2) * 3, 4, 12 - (i % 2) * 3);
      woodFloor(g, W, H, F, ['#e7dcf6', '#ddd0f0', '#e7dcf6', '#d6c8ec'], '#f6f0ff', '#bfaedb');
      solid.left = 14; solid.right = W - 14;
      break;
    }
    case 'cafe': { // 당근 카페
      R(g, '#fff1dc', 0, 0, W, F);
      for (let y = 0; y < F; y += 10) R(g, '#f6e2c4', 0, y, W, 1);
      box(g, 120, 12, 64, 34, '#3d4a3a'); // 메뉴판
      for (let i = 0; i < 4; i++) { R(g, '#fffaf4', 126, 18 + i * 7, 30, 2); R(g, '#ffd166', 168, 18 + i * 7, 10, 2); }
      box(g, 30, 22, 14, 14, '#ff9a3c'); R(g, '#7fd17a', 35, 18, 4, 5); // 당근 간판
      // 카운터 (토끼 앞)
      solid.front = (g2) => {
        box(g2, 0, 90, W, 14, '#c48a5a', '#e1b07e');
        R(g2, '#a86c35', 0, 96, W, 1);
        box(g2, 20, 82, 18, 8, '#fffaf4'); R(g2, '#ff9a3c', 24, 83, 10, 3); // 케이크
        box(g2, 186, 78, 10, 12, '#cfc6dd'); R(g2, '#7b6f8c', 188, 80, 6, 2);
      };
      woodFloor(g, W, H, F, ['#c48a5a', '#b57d4f']);
      break;
    }
    case 'busk': { // 노을 진 저녁 거리 (파스텔)
      bands(g, 0, 0, W, F, ['#b9a8ec', '#c8b2f0', '#dbbbec', '#f2c2e2', '#ffcdd8', '#ffdccc']);
      R(g, '#fff6e0', 182, 12, 12, 12); R(g, '#fff6e0', 180, 14, 16, 8); R(g, '#ffe7b8', 186, 16, 3, 3); // 달
      [[14, 8], [40, 14], [70, 6], [120, 12], [150, 4]].forEach(([x, y]) => twinkle(g, x, y, '#ffffff'));
      const cols = ['#f7c6d9', '#c9d0f6', '#d3efdc', '#ffe3b8', '#e6dcfb'];
      let i = 0;
      for (let x = -4; x < W; x += 38) {
        const h = 34 + (i * 13) % 22, c = cols[i % cols.length], top = F - h;
        box(g, x, top, 34, h + 1, c); R(g, 'rgba(255,255,255,0.35)', x + 1, top + 1, 32, 2);
        R(g, OL, x - 1, top - 3, 36, 3);                        // 지붕 선
        for (let wy = top + 7; wy < F - 12; wy += 10) for (let wx = x + 5; wx < x + 30; wx += 9) {
          box(g, wx, wy, 6, 7, (wx + wy) % 3 ? '#fff2a8' : '#fffafd');
        }
        i++;
      }
      for (let x = 0; x < W; x++) { const y = 30 + Math.round(Math.sin(x / 35) * 4); R(g, '#8a4a6c', x, y, 1, 1);
        if (x % 10 === 5) { R(g, ['#ff9ec4', '#fff2a8', '#a8e6cf', '#c9b8f4'][(x / 10 | 0) % 4], x - 2, y + 1, 5, 2); R(g, ['#ff9ec4', '#fff2a8', '#a8e6cf', '#c9b8f4'][(x / 10 | 0) % 4], x - 1, y + 3, 3, 2); } }
      R(g, OL, 186, 34, 3, F - 34); R(g, '#ff9ec4', 181, 30, 13, 5); R(g, '#fff2a8', 183, 33, 9, 2); R(g, 'rgba(255,242,168,0.18)', 162, 36, 52, F - 36);
      R(g, '#e9d6ee', 0, F, W, H - F); R(g, '#fff0f6', 0, F, W, 1);
      for (let x = 0; x < W; x += 16) R(g, '#d6bfe0', x, F + 1, 1, H - F);
      R(g, '#c9b8f4', 0, H - 4, W, 4);
      box(g, 132, F - 6, 26, 7, '#e9679b'); R(g, '#ffd3e4', 134, F - 5, 22, 3); // 기타 케이스
      break;
    }
    case 'clean': { // 텅 빈 객석
      R(g, '#2a1838', 0, 0, W, F);
      for (let row = 0; row < 3; row++) for (let x = (row % 2) * 8; x < W; x += 16) {
        const y = 52 + row * 16;
        box(g, x, y, 14, 14, '#a51d35', '#c92a45');
      }
      R(g, '#3a2150', 0, F, W, H - F); R(g, '#57347a', 0, F, W, 1);
      for (let x = 0; x < W; x += 6) R(g, '#4a2a60', x, F + 3 + (x % 4), 3, 1);
      break;
    }
    case 'rest': { // 방에서 낮잠 (밤)
      const r = drawRoomScene(g, W, H, F, month);
      R(g, 'rgba(30,20,70,0.45)', 0, 0, W, H);
      return r;
    }
    case 'outing': { // 꽃밭 소풍
      R(g, '#bfe6ff', 0, 0, W, F); R(g, '#d8f0ff', 0, 0, W, 20);
      R(g, '#ffffff', 40, 18, 22, 5); R(g, '#ffffff', 170, 26, 18, 4);
      for (let x = 0; x < W; x++) R(g, '#9fd88f', x, 72 + Math.round(Math.sin(x / 30) * 6), 1, 40);
      R(g, '#7fd17a', 0, 88, W, F - 88);
      for (let i = 0; i < 40; i++) { const x = (i * 53) % W, y = 90 + (i * 17) % 12; R(g, ['#ff8fab', '#ffd166', '#ffffff', '#c9a3ff'][i % 4], x, y, 2, 2); }
      R(g, '#6cc04a', 0, F, W, H - F); R(g, '#8fe07a', 0, F, W, 1);
      box(g, 150, F - 4, 40, 5, '#ff9bb5'); for (let x = 152; x < 188; x += 6) R(g, '#ffffff', x, F - 3, 3, 3); // 돗자리
      break;
    }
    case 'concert': { // 파스텔 콘서트장 (응원봉 객석은 앞 레이어)
      bands(g, 0, 0, W, F, ['#5e4f98', '#6a5aa6', '#7766b2', '#8676bd']);
      for (let i = 0; i < 6; i++) { // 파스텔 조명 빔
        const x = 20 + i * 38, c = ['rgba(255,158,196,0.2)', 'rgba(201,208,246,0.2)', 'rgba(255,242,168,0.18)'][i % 3];
        g.fillStyle = c; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 6, 0); g.lineTo(x + 40 - i * 10, F); g.lineTo(x - 10 - i * 6, F); g.fill();
      }
      R(g, OL, 0, 0, W, 9); for (let x = 6; x < W; x += 14) { R(g, '#fffafd', x, 2, 8, 5); R(g, ['#ff9ec4', '#c9d0f6', '#fff2a8'][(x / 14 | 0) % 3], x + 2, 6, 4, 3); }
      box(g, 60, 16, 104, 30, '#3f3478');                         // 하트 전광판
      const heart = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'];
      heart.forEach((row, j) => [...row].forEach((c, i) => c === 'x' && R(g, '#ff9ec4', 98 + i * 4, 19 + j * 4, 3, 3)));
      for (const [x, y] of [[70, 22], [150, 32], [76, 36], [144, 20]]) twinkle(g, x, y);
      R(g, '#c9b8f4', 0, F, W, H - F); R(g, '#ff9ec4', 0, F, W, 1); R(g, '#a993e6', 0, F + 1, W, 2);
      solid.front = (g2) => {
        const t = performance.now() / 1000;
        for (let x = -4; x < W + 8; x += 9) {
          const y = H - 10 + ((x * 7) % 5);
          R(g2, '#4a3a7a', x, y, 8, 14); R(g2, '#4a3a7a', x + 1, y - 4, 6, 5);
          const up = Math.sin(t * 6 + x) > 0 ? 3 : 0;
          R(g2, ['#ff9ec4', '#c9d0f6', '#fff2a8', '#a8e6cf'][(x / 9 | 0) % 4], x + 6, y - 10 - up, 2, 6);
        }
      };
      break;
    }
    case 'filmset': { // 드라마 촬영장
      R(g, '#2b2433', 0, 0, W, F);
      box(g, 70, 14, 84, 70, '#f6d9a8'); R(g, '#e8c48c', 71, 15, 82, 4); // 세트 벽
      box(g, 92, 30, 24, 30, '#bfe6ff'); R(g, '#ffffff', 103, 31, 2, 28); // 세트 창문
      R(g, '#8a5a3b', 70, F - 20, 84, 20);
      // 조명 스탠드
      for (const x of [26, 196]) { R(g, '#4b4f63', x, 34, 2, F - 34); box(g, x - 7, 24, 16, 12, '#7b6f8c'); R(g, '#fff6c8', x - 5, 26, 12, 8); }
      // 카메라
      box(g, 168, 62, 26, 16, '#3a3a4a'); box(g, 158, 66, 12, 8, '#57576b'); R(g, '#8be9fd', 160, 68, 3, 3);
      R(g, '#2b2b38', 179, 78, 2, F - 78); R(g, '#2b2b38', 172, F - 2, 16, 2);
      R(g, '#e8435a', 189, 64, 2, 2);
      // 슬레이트
      box(g, 30, F - 14, 16, 12, '#2b1d2f'); for (let i = 0; i < 4; i++) R(g, '#ffffff', 31 + i * 4, F - 18 + (i % 2), 3, 3);
      R(g, '#57347a', 0, F, W, H - F); R(g, '#7a5a96', 0, F, W, 1);
      for (let x = 0; x < W; x += 16) R(g, '#4a2a60', x, F + 1, 1, H - F);
      break;
    }
    case 'classroom': { // 강의실
      R(g, '#f3e6cf', 0, 0, W, F); R(g, '#e8d6b8', 0, F - 26, W, 26); R(g, '#c9ab84', 0, F - 27, W, 1);
      box(g, 40, 12, 144, 54, '#3d4a3a'); R(g, '#8a5a3b', 38, 66, 148, 3);
      // 칠판 글씨 (오선 + 음표 + 낙서)
      for (let i = 0; i < 4; i++) R(g, 'rgba(255,255,255,0.55)', 52, 22 + i * 4, 60, 1);
      for (const [x, y] of [[58, 21], [72, 25], [86, 19], [100, 23]]) { R(g, '#fffaf4', x, y, 3, 3); R(g, '#fffaf4', x + 2, y - 7, 1, 7); }
      R(g, '#ffd6e4', 124, 22, 40, 2); R(g, '#fffaf4', 124, 30, 50, 2); R(g, '#fffaf4', 124, 38, 34, 2); R(g, '#bfe6ff', 52, 46, 70, 2); R(g, '#fffaf4', 52, 54, 46, 2);
      R(g, '#fffaf4', 170, 62, 6, 2);
      woodFloor(g, W, H, F, ['#b98a5e', '#ad7f54']);
      solid.front = (g2) => { // 학생들 뒷모습
        for (let i = 0; i < 6; i++) {
          const x = 14 + i * 38, y = H - 14;
          R(g2, '#5a4a6a', x, y, 16, 14); R(g2, '#6b5a7d', x + 2, y - 9, 12, 10);
          R(g2, '#6b5a7d', x + 4, y - 17, 3, 9); R(g2, '#6b5a7d', x + 9, y - 17, 3, 9); R(g2, '#c7a7b9', x + 5, y - 15, 1, 6); R(g2, '#c7a7b9', x + 10, y - 15, 1, 6);
          box(g2, x - 6, H - 6, 30, 6, '#c48a5a');
        }
      };
      break;
    }
    case 'director': { // 객석에서 본 무대 (연출석)
      R(g, '#150c1f', 0, 0, W, H);
      box(g, 46, 16, 132, 58, '#2a1838'); R(g, '#3a2150', 47, 17, 130, 56);   // 멀리 보이는 무대
      R(g, '#a51d35', 47, 17, 14, 56); R(g, '#a51d35', 163, 17, 14, 56); R(g, '#c92a45', 47, 17, 130, 6);
      R(g, 'rgba(255,236,190,0.18)', 90, 23, 44, 50); R(g, '#8a5a3b', 47, 66, 130, 7);
      for (const x of [80, 104, 128, 150]) { R(g, '#fffaf4', x, 54, 3, 10); R(g, '#fffaf4', x, 50, 1, 4); R(g, '#fffaf4', x + 2, 50, 1, 4); }
      for (let r = 0; r < 2; r++) for (let x = (r % 2) * 7; x < W; x += 14) box(g, x, 78 + r * 10, 12, 10, '#7d1529', '#a51d35'); // 객석
      R(g, '#2b1d2f', 0, F, W, H - F); R(g, '#4a3047', 0, F, W, 1);
      solid.front = (g2) => { // 연출 테이블 + 스탠드
        box(g2, 130, 92, 70, 12, '#8a5a3b', '#c48a5a'); R(g2, '#fffaf4', 140, 90, 18, 3); R(g2, '#ffd166', 164, 90, 12, 2);
        R(g2, '#4b4f63', 188, 78, 2, 14); R(g2, '#4b4f63', 186, 76, 8, 3); R(g2, 'rgba(255,224,138,0.25)', 172, 79, 28, 13);
        R(g2, '#6b4a2b', 134, 104, 3, 22); R(g2, '#6b4a2b', 193, 104, 3, 22);
      };
      break;
    }
    case 'stagedoor': { // 노을빛 극장 뒷문 (파스텔)
      bands(g, 0, 0, W, F, ['#c9b8f4', '#dcbff0', '#f2c6e0', '#ffd6d6']);
      [[.08, 8], [.6, 10], [.9, 6]].forEach(([fx, y]) => twinkle(g, Math.round(fx * W), y, '#ffffff'));
      R(g, OL, 18, 12, 124, F - 12); R(g, '#f2b6cc', 19, 13, 122, F - 13);   // 분홍 벽돌 벽
      for (let y = 16; y < F; y += 6) { R(g, '#e39bb8', 19, y, 122, 1); for (let x = 19 + ((y / 6) % 2) * 6; x < 141; x += 12) R(g, '#e39bb8', x, y - 5, 1, 5); }
      R(g, '#fff0f6', 19, 13, 122, 2);
      box(g, 58, 50, 32, 54, '#8a4a6c'); R(g, '#fff2a8', 60, 52, 28, 52); R(g, '#ffe08a', 74, 52, 1, 52); // 열린 문
      box(g, 52, 38, 44, 10, '#ffd3e4');                                      // 하트 간판
      for (const hx of [60, 84]) { R(g, '#e9679b', hx, 41, 2, 2); R(g, '#e9679b', hx + 3, 41, 2, 2); R(g, '#e9679b', hx, 43, 5, 1); R(g, '#e9679b', hx + 1, 44, 3, 1); R(g, '#e9679b', hx + 2, 45, 1, 1); }
      R(g, OL, 70, 41, 8, 4); R(g, '#ffffff', 71, 42, 6, 2);
      R(g, OL, 168, 26, 3, F - 26); R(g, '#ff9ec4', 163, 22, 13, 5); R(g, '#fff2a8', 165, 25, 9, 2); R(g, 'rgba(255,242,168,0.2)', 146, 28, 52, F - 28);
      R(g, '#e9d6ee', 0, F, W, H - F); R(g, '#fff0f6', 0, F, W, 1);
      for (let x = 0; x < W; x += 16) R(g, '#d6bfe0', x, F + 1, 1, H - F);
      solid.front = (g2) => { // 줄 서 있는 팬들 (분홍 피켓)
        const t = performance.now() / 1000;
        for (let i = 0; i < 7; i++) {
          const x = 108 + i * 17, y = H - 13 + (i % 2) * 2, c = '#8a4a6c';
          R(g2, c, x, y, 10, 14); R(g2, c, x + 1, y - 7, 8, 8); R(g2, c, x + 2, y - 12, 2, 6); R(g2, c, x + 6, y - 12, 2, 6);
          if (i % 2 === 0) { const up = Math.sin(t * 5 + i) > 0 ? 2 : 0; R(g2, '#fffafd', x + 9, y - 16 - up, 8, 6); R(g2, '#ff9ec4', x + 11, y - 14 - up, 4, 2); R(g2, c, x + 12, y - 10 - up, 1, 6); }
        }
      };
      solid.right = 100;
      break;
    }
    case 'fanmeet': { // 팬미팅 홀
      R(g, '#ffe9f1', 0, 0, W, F); for (let x = 0; x < W; x += 20) R(g, '#ffdbe8', x, 0, 10, F);
      box(g, 40, 8, 144, 22, '#ff8fab'); R(g, '#ffd6e4', 42, 10, 140, 2);                    // 현수막
      for (let i = 0; i < 9; i++) { R(g, '#fffaf4', 52 + i * 14, 15, 8, 8); R(g, '#ff8fab', 54 + i * 14, 17, 4, 4); }
      for (let i = 0; i < 14; i++) { const x = 6 + i * 16; R(g, ['#ffd166', '#8be9fd', '#c3f584', '#c9a3ff'][i % 4], x, 34 + (i % 2) * 3, 5, 6); R(g, '#c7a7b9', x + 2, 30, 1, 5 + (i % 2) * 3); } // 가랜드 풍선
      box(g, 150, 82, 56, 22, '#fffaf4', '#ffd6e4'); R(g, '#ffd166', 156, 76, 8, 6); R(g, '#8be9fd', 168, 74, 10, 8); R(g, '#ff8fab', 182, 77, 8, 5); // 선물 테이블
      woodFloor(g, W, H, F, ['#e7c19a', '#ddb48c']);
      solid.front = (g2) => {
        for (let i = 0; i < 9; i++) { const x = 4 + i * 26, y = H - 11; R(g2, '#3a2440', x, y, 12, 12); R(g2, '#3a2440', x + 2, y - 6, 8, 7); R(g2, '#3a2440', x + 3, y - 11, 2, 6); R(g2, '#3a2440', x + 7, y - 11, 2, 6); }
      };
      break;
    }
    case 'carrotfield': { // 당근밭 여행
      bands(g, 0, 0, W, F, ['#c6e4ff', '#d4ebff', '#e2f2ff', '#eef8ff']);
      pxCloud(g, 14, 8, 2); pxCloud(g, 150, 14, 2); pxCloud(g, 96, 4, 1);
      for (let x = 0; x < W; x++) { R(g, '#c8eab0', x, 50 + Math.round(Math.sin(x / 28) * 6), 1, 60); }       // 먼 언덕
      for (let x = 0; x < W; x++) { R(g, '#a8dc8f', x, 62 + Math.round(Math.sin(x / 20 + 2) * 4), 1, 60); }
      // 분홍 지붕 오두막
      box(g, 172, 46, 30, 22, '#fffafd'); R(g, OL, 168, 40, 38, 3); for (let i = 0; i < 9; i++) R(g, '#ff9ec4', 170 + i, 38 - i + 6, 34 - i * 2, 1);
      box(g, 183, 56, 8, 12, '#e9679b'); box(g, 175, 50, 6, 6, '#c9d0f6'); box(g, 194, 50, 6, 6, '#c9d0f6');
      // 흰 울타리
      for (let x = 2; x < W; x += 12) { box(g, x, 70, 4, 12, '#ffffff'); }
      R(g, OL, 0, 73, W, 3); R(g, '#ffffff', 0, 74, W, 1); R(g, OL, 0, 78, W, 2);
      // 당근밭 고랑 + 당근
      R(g, '#e8bf94', 0, 82, W, F - 82);
      for (let y = 84; y < F; y += 7) R(g, '#d9a878', 0, y + 4, W, 2);
      for (let y = 84, r = 0; y < F - 2; y += 7, r++) for (let x = 6 + (r % 2) * 8; x < W; x += 16) {
        R(g, '#ff9a3c', x, y + 2, 4, 3); R(g, '#e87a1e', x + 1, y + 4, 2, 1);
        R(g, '#5fae5a', x, y - 2, 1, 4); R(g, '#7fd17a', x + 1, y - 3, 2, 5); R(g, '#5fae5a', x + 3, y - 2, 1, 4);
      }
      // 당근 표지판
      R(g, OL, 26, 58, 2, 24); box(g, 16, 52, 22, 10, '#fff6e0');
      R(g, '#ff9a3c', 21, 56, 8, 3); R(g, '#7fd17a', 29, 55, 3, 2); R(g, '#7fd17a', 29, 58, 3, 2);
      // 흙길
      R(g, '#f3dcc0', 0, F, W, H - F); R(g, '#fff0e0', 0, F, W, 1);
      for (let i = 0; i < 18; i++) R(g, '#e3c4a2', (i * 37) % W, F + 4 + (i * 11) % (H - F - 6), 3, 2);
      break;
    }
    case 'audition': { // 시즌 오디션: 리허설 홀 + 심사위원석
      bands(g, 0, 0, W, F, ['#4d3f86', '#574894', '#6252a0', '#6c5cab']);
      for (let y = 14; y < F - 10; y += 14) for (let x = 2; x < W; x += 16) { R(g, '#5a4b94', x, y, 13, 11); R(g, '#6858a6', x, y, 13, 1); }
      R(g, OL, 0, 0, W, 6); for (let x = 4; x < W; x += 18) { R(g, '#3a2f6e', x, 6, 2, 4); box(g, x - 3, 9, 8, 5, '#fffafd'); R(g, ['#fff2a8', '#ff9ec4', '#bfe3ff'][(x / 18 | 0) % 3], x - 1, 13, 4, 2); }
      box(g, 62, 18, 100, 17, '#ff9ec4'); R(g, '#ffd3e4', 63, 19, 98, 2);       // AUDITION 현수막
      pxText(g, 'AUDITION', 112 - (pxTextW('AUDITION', 2) >> 1), 22, '#ffffff', 2);
      for (const x of [56, 166]) { R(g, OL, x, 18, 2, 17); }
      box(g, 178, 40, 30, 20, '#fff6e0'); pxText(g, 'NO.07', 181, 45, '#e9679b', 1); R(g, OL, 192, 36, 2, 4); // 번호표
      // 반주자 피아노 (왼쪽)
      box(g, 6, 70, 40, 34, '#3a2f6e'); R(g, '#4d3f86', 8, 72, 36, 4); box(g, 4, 78, 44, 6, '#fffafd');
      for (let x = 7; x < 46; x += 4) R(g, '#3a2f6e', x, 79, 2, 3);
      R(g, '#5e3550', 50, 70, 10, 12); R(g, '#5e3550', 52, 62, 6, 8); R(g, '#5e3550', 52, 55, 2, 7); R(g, '#5e3550', 56, 55, 2, 7); // 반주자
      // 대기석 의자
      for (const x of [170, 188, 206]) { box(g, x - 6, 88, 12, 4, '#ff9ec4'); R(g, OL, x - 5, 92, 2, 12); R(g, OL, x + 3, 92, 2, 12); box(g, x - 6, 76, 12, 12, '#ffc6da'); }
      // 무대 바닥 + 테이프 X 표시
      woodFloor(g, W, H, F, ['#c98fb0', '#bd82a4', '#c98fb0', '#b57a9c'], '#f2c6dc', '#9c6386');
      for (const x of [86, 112, 138]) { for (let i = -2; i <= 2; i++) { R(g, '#ffffff', x + i, F + 3 + i, 1, 1); R(g, '#ffffff', x + i, F + 3 - i, 1, 1); } }
      solid.front = (g2) => judgesTable(g2, W, H, solid.cards);
      break;
    }
    case 'awards': { // 연말 뮤지컬 어워즈: 황금 트로피 무대
      bands(g, 0, 0, W, F, ['#3f2766', '#4d2f74', '#5c3882', '#6b4290']);
      for (let i = 0; i < 40; i++) R(g, ['#fff2a8', '#ffffff', '#ffd3e4'][i % 3], (i * 53) % W, (i * 29) % 60, 1, 1);
      // 전구 아치
      for (let a = 0; a <= 40; a++) { const t = Math.PI * a / 40, x = Math.round(112 - Math.cos(t) * 86), y = Math.round(92 - Math.sin(t) * 78);
        R(g, '#b8862b', x, y, 2, 2); if (a % 2 === 0) R(g, a % 4 ? '#fff2a8' : '#ff9ec4', x, y, 2, 2); }
      // 거대한 황금 트로피
      const tx = 112, ty = 26;
      R(g, '#b8862b', tx - 20, ty, 40, 4); R(g, '#ffd98a', tx - 19, ty + 1, 38, 2);
      for (let j = 0; j < 22; j++) { const w = Math.round(17 - j * 0.45); R(g, '#e8b85a', tx - w, ty + 4 + j, w * 2, 1); R(g, '#ffd98a', tx - w + 2, ty + 4 + j, w * 2 - 8, 1); R(g, '#fff6c8', tx - w + 3, ty + 4 + j, 2, 1); }
      R(g, '#e8b85a', tx - 24, ty + 4, 4, 12); R(g, '#e8b85a', tx + 20, ty + 4, 4, 12); R(g, '#e8b85a', tx - 22, ty + 14, 5, 3); R(g, '#e8b85a', tx + 17, ty + 14, 5, 3);
      R(g, '#e8b85a', tx - 3, ty + 26, 6, 10); R(g, '#b8862b', tx - 12, ty + 36, 24, 4); R(g, '#e8b85a', tx - 9, ty + 34, 18, 3);
      twinkle(g, tx - 10, ty + 8, '#ffffff'); twinkle(g, tx + 26, ty - 4, '#fff2a8'); twinkle(g, tx - 30, ty + 2, '#fff2a8');
      // AWARDS 현수막
      box(g, 70, 4, 84, 13, '#e8b85a'); R(g, '#fff2c4', 71, 5, 82, 1);
      pxText(g, 'AWARDS', 112 - (pxTextW('AWARDS', 2) >> 1), 6, '#5e3550', 2);
      // 황금 커튼 + 풍선
      curtains(g, W, F, 30, { cloth: ['#b8862b', '#d9a441', '#f2c96a', '#ffe08a', '#f2c96a', '#d9a441'], dark: '#7a5a1a', top: '#b8862b', side: '#d9a441', mid: '#f2c96a', trim: '#ffffff', trimDark: '#e8d8a8' });
      for (const [bx0, by0] of [[34, 40], [186, 36]]) [[0, 0, '#ff9ec4'], [7, -4, '#c9b8f4'], [3, -10, '#bfe3ff'], [-5, -6, '#fff2a8']].forEach(([dx, dy, c]) => {
        const x = bx0 + dx, y = by0 + dy; R(g, OL, x - 1, y, 7, 8); R(g, c, x, y + 1, 5, 6); R(g, '#ffffff', x + 1, y + 2, 1, 2); R(g, '#d9cff5', x + 2, y + 8, 1, 14);
      });
      // 반짝이는 무대 바닥 + 분홍 레드카펫
      R(g, '#2f2050', 0, F, W, H - F); R(g, '#ffd98a', 0, F, W, 1);
      for (let x = 0; x < W; x += 12) R(g, 'rgba(255,255,255,0.08)', x, F + 2, 6, H - F);
      for (let y = F + 1; y < H; y++) { const w = 18 + (y - F) * 2; R(g, '#e9679b', 112 - w / 2, y, w, 1); R(g, '#ffd98a', 112 - w / 2, y, 1, 1); R(g, '#ffd98a', 112 + w / 2 - 1, y, 1, 1); }
      solid.left = 40; solid.right = W - 40;
      solid.front = (g2) => { // 객석: 응원봉 + 카메라 플래시
        const t = performance.now() / 1000;
        for (let x = -4; x < W + 8; x += 9) {
          if (x > 80 && x < 140) continue;
          const y = H - 9 + ((x * 7) % 4);
          R(g2, '#2a1a4a', x, y, 8, 12); R(g2, '#2a1a4a', x + 1, y - 4, 6, 5);
          const up = Math.sin(t * 6 + x) > 0 ? 2 : 0;
          R(g2, ['#ff9ec4', '#fff2a8', '#bfe3ff', '#c9b8f4'][(x / 9 | 0) % 4], x + 6, y - 9 - up, 2, 5);
        }
        for (let i = 0; i < 3; i++) { // 플래시
          const k = Math.floor(t * 3 + i * 7.3), fx = (k * 97) % W, fy = 76 + (k * 31) % 30;
          if (Math.sin(t * 9 + i * 2) > 0.85) { R(g2, '#ffffff', fx - 3, fy, 7, 1); R(g2, '#ffffff', fx, fy - 3, 1, 7); R(g2, 'rgba(255,255,255,0.5)', fx - 1, fy - 1, 3, 3); }
        }
      };
      break;
    }
    case 'broadway': { // 뉴욕 브로드웨이 밤거리: 빌딩 + 반짝이는 극장 간판
      bands(g, 0, 0, W, F, ['#2b2350', '#352a62', '#43327a', '#5a3f8e']);
      for (let i = 0; i < 30; i++) R(g, '#c9b8f4', (i * 47) % W, (i * 13) % 30, 1, 1);
      const B = [[0, 26, 30], [28, 14, 22], [52, 32, 26], [178, 20, 24], [200, 8, 24], [150, 36, 30]];
      for (const [x, y, w] of B) { R(g, '#1f1840', x, y, w, F - y); for (let yy = y + 4; yy < F - 30; yy += 6) for (let xx = x + 3; xx < x + w - 3; xx += 5) R(g, (xx * 7 + yy) % 3 ? '#ffe08a' : '#3a3070', xx, yy, 2, 3); }
      // 극장 건물 + 큰 간판
      box(g, 78, 18, 70, F - 18, '#6b2a48', '#8a3a5e');
      box(g, 70, 30, 86, 22, '#e9476d'); R(g, '#fff2a8', 74, 34, 78, 14);
      for (let x = 72; x < 154; x += 4) { R(g, '#ffd166', x, 31, 2, 2); R(g, '#ffd166', x, 49, 2, 2); }
      const txt = ['x.x.xx.x..xx', 'xxx.x.xx.x..', 'x.x.xx.x..xx']; // 장식 무늬 (글자 대신)
      txt.forEach((r, j) => [...r].forEach((c, i) => c === 'x' && R(g, '#b02a50', 89 + i * 4, 37 + j * 3, 3, 2)));
      ['..x..', '.xxx.', 'xxxxx', '.x.x.'].forEach((r, j) => [...r].forEach((c, i) => c === 'x' && R(g, '#ffd166', 111 + i, 22 + j, 1, 1))); // 별 장식
      box(g, 98, 66, 30, F - 66, '#3a1d33'); R(g, '#ffcf6b', 101, 69, 24, F - 72); R(g, '#e8a84a', 112, 69, 1, F - 72); // 극장 문 (불빛)
      for (const px of [82, 136]) { box(g, px, 60, 10, 16, '#2b2350'); R(g, '#ff8fab', px + 2, 62, 6, 6); R(g, '#fffaf4', px + 2, 70, 6, 4); } // 포스터
      // 노란 택시
      box(g, 6, F - 12, 30, 10, '#ffd166', '#ffe08a'); R(g, '#bfe3ff', 12, F - 11, 8, 3); R(g, '#bfe3ff', 22, F - 11, 8, 3); R(g, OL, 10, F - 2, 5, 3); R(g, OL, 26, F - 2, 5, 3); R(g, '#2b1d2f', 16, F - 15, 8, 3);
      R(g, '#4a4470', 0, F, W, H - F); for (let x = 0; x < W; x += 16) R(g, '#ffd166', x, F + 9, 8, 1); R(g, '#8a84b0', 0, F, W, 1);
      g.fillStyle = 'rgba(255,220,150,0.12)'; g.beginPath(); g.moveTo(98, F); g.lineTo(128, F); g.lineTo(140, H); g.lineTo(86, H); g.fill();
      break;
    }
    case 'clinic': { // 병원
      R(g, '#e8f6f3', 0, 0, W, F);
      box(g, 100, 20, 24, 24, '#ffffff'); R(g, '#e8435a', 109, 24, 6, 16); R(g, '#e8435a', 104, 29, 16, 6);
      box(g, 150, 78, 60, 26, '#ffffff', '#ffffff'); R(g, '#bfe6ff', 151, 80, 58, 6);
      R(g, '#cfe3df', 0, F, W, H - F); R(g, '#ffffff', 0, F, W, 1);
      break;
    }
  }
  return solid;
}
