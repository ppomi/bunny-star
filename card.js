// 엔딩 카드 이미지 (공유용 PNG). 도트 장면 + 엔딩 제목 + 능력치 + 20년 하이라이트 + 소감
const EndingCard = (() => {
  const W = 1080, PAD = 64;
  const C = { bg: '#fff0f6', bg2: '#ffe3ee', line: '#8a4a6c', ink: '#4a3047', sub: '#9a7c92', hot: '#e9679b', gold: '#f5c242', cream: '#fffaf4' };
  const F = (px, bold = true) => `400 ${px}px Jua, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif`;

  function rr(g, x, y, w, h, r, fill, stroke, lw = 6) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
  }
  function wrap(g, text, maxW) {
    const out = []; let line = '';
    for (const ch of String(text)) {
      if (ch === '\n') { out.push(line); line = ''; continue; }
      if (g.measureText(line + ch).width > maxW && line) { out.push(line); line = ch.trim() ? ch : ''; } else line += ch;
    }
    if (line) out.push(line);
    return out;
  }
  function star(g, x, y, k, c) { // 작은 도트 별
    ['..x..', '.xxx.', 'xxxxx', '.xxx.', '.x.x.'].forEach((r, j) => [...r].forEach((ch, i) => { if (ch === 'x') { g.fillStyle = c; g.fillRect(x + i * k, y + j * k, k, k); } }));
  }

  // d: { name, no, total, title, trueEnd, scene(canvas), date, stats:[{name,val,color}], record, highlights:[str], note }
  async function make(d) {
    // 웹폰트는 글자 묶음별로 따로 내려받는다: 카드에 쓰는 글자를 굵기별로 미리 전부 불러 둔다
    const allText = ['토끼는 뮤지컬스타', `ENDING ${d.no} / ${d.total}`, d.title, `${d.name}의 20년`, d.date, d.record, '★ 20년의 하이라이트 ★', `— ${d.name}의 소감 —`,
      ...d.stats.map((x) => x.name + x.val), ...d.highlights, d.note ? `“${d.note}”` : '', '0123456789'].join('');
    try { await Promise.all([document.fonts.load(F(60), allText), document.fonts.load(F(40, false), allText)]); } catch (e) {}
    const tmp = document.createElement('canvas').getContext('2d');
    const innerW = W - PAD * 2;
    tmp.font = F(40, false);
    const noteLines = d.note ? wrap(tmp, `“${d.note}”`, innerW - 80) : [];
    const hl = d.highlights.slice(0, 5);
    const H = 300 + 504 + 40 + 130 + 70 + Math.ceil(d.stats.length / 2) * 58 + 60 + (hl.length ? 70 + hl.length * 50 : 0) + (noteLines.length ? 90 + noteLines.length * 48 : 0) + 80;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;

    // 배경: 파스텔 체크 + 큰 둥근 카드
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    g.fillStyle = C.bg2; for (let y = 0; y < H; y += 48) for (let x = (y / 48 % 2) * 48; x < W; x += 96) g.fillRect(x, y, 48, 48);
    rr(g, 24, 24, W - 48, H - 48, 36, d.trueEnd ? '#fffbe8' : C.cream, C.line, 8);
    for (const [x, y, col] of [[54, 52, C.gold], [W - 94, 60, C.hot], [60, H - 96, '#c9b8f4'], [W - 100, H - 100, C.gold]]) star(g, x, y, 7, col);

    // 머리: 게임 이름 + 엔딩 번호 + 제목
    let y = 84;
    g.textAlign = 'center'; g.textBaseline = 'top';
    g.font = F(40); g.fillStyle = C.sub; g.fillText('토끼는 뮤지컬스타', W / 2, y); y += 52;
    g.font = F(34); const tag = `ENDING ${d.no} / ${d.total}`; const tw = g.measureText(tag).width + 44;
    rr(g, W / 2 - tw / 2, y, tw, 46, 23, C.hot); g.fillStyle = '#fff'; g.fillText(tag, W / 2, y + 4); y += 62;
    g.font = F(88); g.fillStyle = C.line; g.fillText(d.title, W / 2 + 4, y + 4); g.fillStyle = d.trueEnd ? '#d99a1e' : C.hot; g.fillText(d.title, W / 2, y); y += 104;

    // 장면 (224x126 → 4배)
    const sw = 896, sh = 504, sx = (W - sw) / 2;
    rr(g, sx - 12, y - 12, sw + 24, sh + 24, 20, C.line);
    if (d.scene) g.drawImage(d.scene, 0, 0, d.scene.width, d.scene.height, sx, y, sw, sh);
    y += sh + 40;

    // 이름 + 날짜
    g.font = F(56); g.fillStyle = C.ink; g.fillText(`${d.name}의 20년`, W / 2, y); y += 64;
    g.font = F(34, false); g.fillStyle = C.sub; g.fillText(d.date, W / 2, y); y += 66;

    // 능력치 (2열 막대)
    g.textAlign = 'left';
    const colW = (innerW - 40) / 2;
    d.stats.forEach((s, i) => {
      const cx = PAD + (i % 2) * (colW + 40), cy = y + Math.floor(i / 2) * 58;
      g.font = F(38); g.fillStyle = C.ink; g.fillText(s.name, cx, cy);
      const bx = cx + 90, bw = colW - 160;
      rr(g, bx, cy + 10, bw, 26, 13, '#f3e6ee', C.line, 4);
      if (s.val > 0) rr(g, bx + 3, cy + 13, Math.max(20, (bw - 6) * Math.min(1, s.val / 100)), 20, 10, s.color);
      g.textAlign = 'right'; g.font = F(36, false); g.fillStyle = C.ink; g.fillText(String(s.val), cx + colW, cy); g.textAlign = 'left';
    });
    y += Math.ceil(d.stats.length / 2) * 58 + 10;
    g.textAlign = 'center'; g.font = F(34, false); g.fillStyle = C.sub; g.fillText(d.record, W / 2, y); y += 60;

    // 하이라이트
    if (hl.length) {
      g.font = F(40); g.fillStyle = C.hot; g.fillText('★ 20년의 하이라이트 ★', W / 2, y); y += 60;
      g.textAlign = 'left'; g.font = F(36, false); g.fillStyle = C.ink;
      for (const h of hl) { star(g, PAD + 30, y + 10, 4, C.gold); g.fillStyle = C.ink; g.fillText(h, PAD + 66, y); y += 50; }
      y += 10;
    }
    // 소감 말풍선
    if (noteLines.length) {
      g.textAlign = 'center';
      const bh = noteLines.length * 48 + 44;
      rr(g, PAD, y, innerW, bh, 28, '#fff', C.line, 6);
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(W / 2 - 18, y + bh - 3); g.lineTo(W / 2 + 18, y + bh - 3); g.lineTo(W / 2, y + bh + 22); g.fill();
      g.strokeStyle = C.line; g.lineWidth = 6; g.beginPath(); g.moveTo(W / 2 - 20, y + bh); g.lineTo(W / 2, y + bh + 24); g.lineTo(W / 2 + 20, y + bh); g.stroke();
      g.font = F(40, false); g.fillStyle = C.ink;
      noteLines.forEach((l, i) => g.fillText(l, W / 2, y + 22 + i * 48));
      y += bh + 40;
    }
    g.textAlign = 'center'; g.font = F(32); g.fillStyle = C.sub;
    g.fillText(noteLines.length ? `— ${d.name}의 소감 —` : '— 토끼는 뮤지컬스타 —', W / 2, Math.min(y, H - 90));
    return c;
  }
  // 게임 화면 스크린샷: 지금 보이는 도트 장면 + 아래 정보 띠
  // d: { scene(canvas), title, lines:[문장], info, extra(canvas|null) }
  async function shot(d) {
    try { const t = [d.title, d.info, ...(d.lines || []), '토끼는 뮤지컬스타'].join(''); await Promise.all([document.fonts.load(F(44), t), document.fonts.load(F(34, false), t)]); } catch (e) {}
    const sc = d.scene, k = Math.max(1, Math.floor(896 / sc.width)), sw = sc.width * k, sh = sc.height * k;
    const tmp = document.createElement('canvas').getContext('2d'); tmp.font = F(34, false);
    const lines = (d.lines || []).flatMap((l) => wrap(tmp, l, sw - 40)).slice(0, 3);
    const W2 = sw + 64, H2 = 32 + sh + 24 + 56 + lines.length * 42 + 50 + 30;
    const c = document.createElement('canvas'); c.width = W2; c.height = H2;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = C.bg; g.fillRect(0, 0, W2, H2);
    g.fillStyle = C.bg2; for (let y = 0; y < H2; y += 32) for (let x = (y / 32 % 2) * 32; x < W2; x += 64) g.fillRect(x, y, 32, 32);
    rr(g, 12, 12, W2 - 24, H2 - 24, 28, C.cream, C.line, 6);
    rr(g, 26, 26, sw + 12, sh + 12, 14, C.line);
    g.drawImage(sc, 0, 0, sc.width, sc.height, 32, 32, sw, sh);
    let y = 32 + sh + 22;
    g.textAlign = 'left'; g.textBaseline = 'top';
    g.font = F(44); g.fillStyle = C.hot; g.fillText(d.title || '', 40, y);
    g.textAlign = 'right'; g.font = F(30, false); g.fillStyle = C.sub; g.fillText(d.info || '', W2 - 40, y + 10);
    y += 56; g.textAlign = 'left'; g.font = F(34, false); g.fillStyle = C.ink;
    for (const l of lines) { g.fillText(l, 40, y); y += 42; }
    g.textAlign = 'right'; g.font = F(28); g.fillStyle = C.sub; g.fillText('#토끼는뮤지컬스타', W2 - 40, H2 - 62);
    star(g, 40, H2 - 58, 5, C.gold);
    g.textAlign = 'left'; g.font = F(28); g.fillText('토끼는 뮤지컬스타', 76, H2 - 62);
    return c;
  }
  return { make, shot };
})();
