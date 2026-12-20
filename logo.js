// 타이틀 로고 "토끼는 뮤지컬스타" — 글꼴 없이 도트로 그린다.
// 각 글자는 2px 굵기 획(시작점·끝점)으로 정의하고, 테두리·그림자·하이라이트를 얹는다.
const TitleLogo = (() => {
  // [x0, y0, x1, y1] : 2x2 붓으로 긋는 선
  const BIG = { // 14 x 17
    뮤: [[1, 0, 11, 0], [1, 5, 11, 5], [1, 0, 1, 5], [11, 0, 11, 5], [0, 9, 12, 9], [3, 9, 3, 15], [9, 9, 9, 15]],
    지: [[0, 1, 7, 1], [4, 2, 0, 13], [4, 6, 8, 13], [11, 0, 11, 15]],
    컬: [[0, 0, 6, 0], [6, 0, 6, 6], [1, 3, 6, 3], [11, 0, 11, 7], [8, 3, 11, 3], [1, 9, 10, 9], [10, 9, 10, 12], [1, 12, 10, 12], [1, 12, 1, 15], [1, 15, 11, 15]],
    스: [[6, 1, 1, 9], [6, 3, 11, 9], [0, 13, 12, 13]],
    타: [[0, 1, 6, 1], [0, 1, 0, 12], [0, 6, 5, 6], [0, 12, 7, 12], [10, 0, 10, 15], [11, 7, 13, 7]],
  };
  const SMALL = { // 12 x 13
    토: [[1, 0, 8, 0], [1, 0, 1, 6], [1, 3, 7, 3], [1, 6, 8, 6], [5, 7, 5, 9], [0, 10, 10, 10]],
    끼: [[0, 1, 3, 1], [3, 1, 2, 9], [6, 1, 9, 1], [9, 1, 8, 9], [12, 0, 12, 11]],
    는: [[1, 0, 1, 3], [1, 3, 9, 3], [0, 6, 10, 6], [1, 8, 1, 11], [1, 11, 10, 11]],
  };

  function line(set, x0, y0, x1, y1, B) { // 브레젠험 + BxB 붓
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) set(x0 + i, y0 + j);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  // 글자들을 한 줄의 비트맵으로
  function layout(word, font, gap, k = 1.5, B = 3) {
    const cells = new Map();
    let x = 0, h = 0;
    for (const ch of word) {
      const strokes = font[ch];
      let w = 0;
      for (const s of strokes) {
        const [a, b, c, d] = s.map((v) => Math.round(v * k));
        line((px, py) => { cells.set(`${x + px},${py}`, 1); w = Math.max(w, px + 1); h = Math.max(h, py + 1); }, a, b, c, d, B);
      }
      x += w + gap;
    }
    return { cells, w: x - gap, h };
  }

  // 색: 채움(위→아래), 하이라이트, 테두리(크림), 그림자(자두색)
  const STYLE = {
    big: { top: '#ff9ec4', bottom: '#e9679b', hi: '#ffd3e4', edge: '#fff6e0', shadow: '#8a4a6c' },
    small: { top: '#c9b8f4', bottom: '#a993e6', hi: '#ece6ff', edge: '#fff6e0', shadow: '#8a4a6c' },
  };

  function paint(g, lay, ox, oy, st) {
    const has = (x, y) => lay.cells.has(`${x},${y}`);
    const near = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.abs(i) + Math.abs(j) <= r + 1 && has(x + i, y + j)) return true; return false; };
    // 그림자 → 테두리 → 채움 순서
    for (const [pass, off, color, r] of [['shadow', 3, st.shadow, 3], ['line', 0, st.shadow, 3], ['edge', 0, st.edge, 2]]) {
      g.fillStyle = color;
      for (let y = -4; y < lay.h + 4; y++) for (let x = -4; x < lay.w + 4; x++) {
        if (near(x, y, r)) g.fillRect(ox + x + off, oy + y + off, 1, 1);
      }
    }
    for (let y = 0; y < lay.h; y++) {
      const t = y / Math.max(1, lay.h - 1);
      for (let x = 0; x < lay.w; x++) {
        if (!has(x, y)) continue;
        g.fillStyle = t < 0.5 ? st.top : st.bottom;
        g.fillRect(ox + x, oy + y, 1, 1);
        if (!has(x, y - 1) || !has(x - 1, y)) { g.fillStyle = st.hi; g.fillRect(ox + x, oy + y, 1, 1); }
      }
    }
  }

  const DECO = { // 작은 장식
    star: ['..o..', '.oyo.', 'oyyyo', '.oyo.', 'o.o.o'],
    note: ['..oo', '..oP', '..o.', 'ooo.', 'oPo.', 'ooo.'],
    heart: ['oo.oo', 'oPoPo', 'oPPPo', '.oPo.', '..o..'],
  };
  const DPAL = { o: '#8a4a6c', y: '#ffe08a', P: '#ff9ec4' };
  function deco(g, name, x, y, k = 2) {
    DECO[name].forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') { g.fillStyle = DPAL[ch]; g.fillRect(x + i * k, y + j * k, k, k); } }));
  }

  function draw(canvas) {
    const big = layout('뮤지컬스타', BIG, 5), small = layout('토끼는', SMALL, 4, 1.5, 3);
    const W = big.w + 16, H = small.h + big.h + 22;
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    const sx = Math.round((W - small.w) / 2) - 6, bx = 5;
    paint(g, small, sx, 5, STYLE.small);
    paint(g, big, bx + 2, small.h + 14, STYLE.big);
    // 토끼 얼굴 (게임 속 토끼의 머리) + 장식
    if (typeof getBunnyFrame === 'function') {
      const f = getBunnyFrame('idle0');
      g.drawImage(f, 3, 1, 12, 16, sx + small.w + 6, 1, 18, 24);
    }
    deco(g, 'star', 4, 4);
    deco(g, 'note', W - 14, small.h + 0);
    deco(g, 'heart', sx - 16, 10);
    deco(g, 'star', W - 22, 2, 1);
    return canvas;
  }

  return { draw, layout, BIG, SMALL };
})();
