// =========================================================
// 작품 포스터: 줄거리를 토대로 그린 배경(72×102 도트) — 제목은 HTML로 위에 얹는다
// 배경색(하늘) + 장면 조각(모티프) 2~3개를 작품마다 골라 조합
// =========================================================
const Posters = (() => {
  const PW = 72, PH = 102;
  const SKY = {
    night: ['#120c2e', '#1b1440', '#261b55', '#33246a'], dusk: ['#3b1f5a', '#7a2f6e', '#d45a6a', '#f39a6b'],
    dawn: ['#9fb8ff', '#c9b8f4', '#ffc6da', '#ffe0b8'], day: ['#7ec8f0', '#9ed6f5', '#bfe5fa', '#dff2ff'],
    noir: ['#0c0a10', '#1a1420', '#2a2030', '#3a2a3e'], blood: ['#2a0610', '#4a0d1a', '#6e1426', '#8e1d32'],
    gothic: ['#140a24', '#24123a', '#361a52', '#4a2266'], sepia: ['#3a2618', '#5a3c24', '#7a5434', '#9a6e46'],
    sea: ['#1e3a6e', '#2f5a9a', '#4a7cc0', '#78a8e0'], gold: ['#3a2a10', '#6a4a18', '#a87a28', '#e0b04a'],
    pink: ['#ff8fb8', '#ffa8c8', '#ffc0d8', '#ffd6e6'], snow: ['#4a5a7a', '#6a7a9a', '#8f9fbb', '#b8c6da'],
    green: ['#173a2e', '#245a40', '#3a7a50', '#62a06a'], red: ['#5a0a16', '#8a1424', '#b82434', '#e0404c'],
    desert: ['#e8803a', '#f19c4c', '#f6bc70', '#fadc9e'], purple: ['#22104a', '#3c1c74', '#5a2c9e', '#7c42c2'],
    smoke: ['#2e2e3e', '#47475c', '#62627a', '#83839c'],
  };
  const O = '#1a1020', W = '#fffaf4', Y = '#ffd166', P = '#ff8fab', RD = '#e8435a', K = '#2a1d30';
  let g;
  const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); R(c, cx - w, cy + y, w * 2 + 1, 1); } };
  const map = (rows, x0, y0, pal) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.' && pal[ch]) R(pal[ch], x0 + i, y0 + j, 1, 1); }));
  const rnd = (s) => () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const ground = (c, y = 70) => R(c, 0, y, PW, 78 - y);
  const roof = (x, w, y) => { // 처마 끝이 살짝 올라간 기와지붕
    R('#4a3636', x + 2, y - 2, w - 4, 2); R('#3a2a2a', x - 2, y, w + 4, 2); R('#2e2020', x - 4, y + 2, w + 8, 3);
    R('#2e2020', x - 6, y + 1, 2, 2); R('#2e2020', x + w + 4, y + 1, 2, 2); for (let i = x; i < x + w; i += 3) R('#5a4646', i, y + 2, 1, 2);
  };

  const M = {
    // ── 하늘·날씨 ──
    moon: () => { disc(54, 14, 7, '#fff3b8'); disc(57, 12, 6, 'rgba(0,0,0,0)'); R('#f5e08a', 50, 16, 3, 2); },
    bigmoon: () => { disc(36, 26, 15, '#fff3c8'); disc(31, 22, 3, '#f2e2a4'); disc(42, 31, 2, '#f2e2a4'); },
    sun: () => { disc(16, 16, 6, '#ffd84d'); for (const [dx, dy] of [[-10, 0], [10, 0], [0, -10], [0, 10], [-7, -7], [7, 7], [-7, 7], [7, -7]]) R('#ffe58a', 16 + dx, 16 + dy, 2, 2); },
    stars: () => { const r = rnd(7); for (let i = 0; i < 26; i++) R(i % 4 ? '#fff3c8' : '#c9b8f4', Math.floor(r() * PW), Math.floor(r() * 50), 1, 1); },
    swirl: () => { const r = rnd(3); for (let i = 0; i < 9; i++) { const cx = 8 + Math.floor(r() * 56), cy = 6 + Math.floor(r() * 30); disc(cx, cy, 3, '#ffe58a'); disc(cx, cy, 1, '#fff8d0'); } for (let x = 0; x < PW; x += 2) R('#4a6ac0', x, 38 + Math.round(Math.sin(x / 5) * 3), 2, 2); },
    snow: () => { const r = rnd(11); for (let i = 0; i < 40; i++) R('#ffffff', Math.floor(r() * PW), Math.floor(r() * 78), 1, 1); },
    rain: () => { const r = rnd(5); for (let i = 0; i < 34; i++) { const x = Math.floor(r() * PW), y = Math.floor(r() * 70); R('rgba(200,220,255,.75)', x, y, 1, 3); } },
    fog: () => { for (let y = 46; y < 78; y += 6) R('rgba(220,220,240,.18)', 0, y, PW, 3); },
    lightning: () => map(['..y', '.y.', 'yy.', '.yy', '.y.', 'y..'], 52, 6, { y: '#fff3a0' }),
    spot: () => { for (let y = 0; y < 78; y++) { const w = 4 + Math.floor(y / 3); R('rgba(255,250,220,.13)', 36 - w, y, w * 2, 1); } disc(36, 74, 10, 'rgba(255,250,220,.2)'); },
    // ── 땅·풍경 ──
    sea: () => { R('#2a4f8c', 0, 58, PW, 20); for (let x = 0; x < PW; x += 6) { R('#7ab0e8', x, 58 + (x % 12 ? 0 : 1), 4, 1); R('#5a8ad0', x + 2, 66, 3, 1); } },
    desert: () => { R('#e8b060', 0, 62, PW, 16); disc(18, 74, 18, '#dc9c4c'); disc(58, 78, 20, '#e4a858'); },
    city: () => { const r = rnd(4); for (let x = 0; x < PW; x += 9) { const h = 14 + Math.floor(r() * 22); R(K, x, 78 - h, 8, h); for (let y = 78 - h + 3; y < 76; y += 4) for (let wx = x + 1; wx < x + 7; wx += 3) if (r() > 0.4) R('#ffd166', wx, y, 1, 2); } },
    school: () => { R('#c9b8a0', 14, 44, 44, 34); R(O, 14, 44, 44, 1); map(['....oo....', '...oooo...', '..oooooo..'], 31, 37, { o: '#8a5a4a' }); for (let x = 18; x < 56; x += 7) for (let y = 50; y < 74; y += 8) R('#ffe58a', x, y, 4, 5); R('#6a4a3a', 33, 66, 6, 12); },
    hanok: () => { R('#8a5a3a', 18, 56, 36, 22); for (let x = 22; x < 52; x += 8) R('#c0402a', x, 58, 2, 20); roof(18, 36, 51); R('#ffd166', 26, 62, 4, 6); R('#ffd166', 42, 62, 4, 6); },
    palace: () => { M.hanok(); R('#8a5a3a', 26, 41, 20, 10); R('#c0402a', 30, 42, 2, 9); R('#c0402a', 40, 42, 2, 9); roof(26, 20, 36); },
    castle: () => { R('#3a2e4a', 12, 40, 48, 38); for (const x of [8, 30, 54]) { R('#2e2440', x, 26, 10, 52); for (let i = 0; i < 10; i += 4) R('#2e2440', x + i, 23, 2, 3); } for (const [x, y] of [[33, 34], [12, 46], [58, 46], [22, 56], [46, 56]]) R('#ffd166', x, y, 3, 4); R(O, 32, 64, 8, 14); },
    cathedral: () => { R('#5a4a5a', 10, 30, 52, 48); R('#4a3a4a', 10, 18, 14, 60); R('#4a3a4a', 48, 18, 14, 60); disc(36, 44, 7, '#2a1a3a'); disc(36, 44, 5, '#c94a8a'); disc(36, 44, 2, '#ffd166'); R(O, 31, 62, 10, 16); for (const x of [13, 18, 51, 56]) R('#ffd166', x, 26, 2, 6); },
    house: () => { R('#f6e6d2', 18, 48, 36, 30); map(['.........oooooooooooooooooo.........', '......oooooooooooooooooooooooo......', '...oooooooooooooooooooooooooooooo...', 'oooooooooooooooooooooooooooooooooooo'], 18, 44, { o: '#c0504a' }); R('#7ab0e8', 23, 54, 8, 8); R('#7ab0e8', 41, 54, 8, 8); R('#8a5a3a', 33, 62, 6, 16); },
    greekhouse: () => { for (const [x, w, h] of [[6, 18, 18], [26, 20, 24], [48, 18, 16]]) { R('#ffffff', x, 78 - h, w, h); R('#3a7ad0', x + 3, 78 - h + 4, 4, 5); } disc(36, 54, 5, '#3a7ad0'); R('#ffffff', 31, 54, 11, 6); },
    island: () => { R('#2a4f8c', 0, 64, PW, 14); disc(36, 72, 18, '#f0d08a'); R('#2a4f8c', 0, 74, PW, 4); R('#8a5a3a', 35, 40, 3, 28); map(['..GG...GG..', '.GGGG.GGGG.', 'GG..GGG..GG', 'G....G....G'], 31, 36, { G: '#4caf50' }); },
    rooftop: () => { R('#9a8a7a', 0, 60, PW, 18); R('#c0a890', 40, 40, 28, 20); R('#6a5a4a', 46, 46, 6, 14); R(K, 4, 30, 1, 30); R(K, 36, 30, 1, 30); R('#d8d0c8', 4, 30, 33, 1); for (const [x, c] of [[7, '#ff8fab'], [14, '#7ab0e8'], [21, '#ffd166'], [28, '#ffffff']]) R(c, x, 31, 5, 9); },
    mine: () => { R('#2a2420', 0, 50, PW, 28); map(['....oooooooooo....', '..oo..........oo..', '.o..............o.', 'o................o'], 27, 50, { o: '#8a6a4a' }); R('#0e0a08', 29, 54, 14, 24); disc(36, 66, 3, '#ffd166'); },
    tree: () => { R('#6a4a3a', 34, 50, 4, 28); disc(36, 40, 14, '#3a8a4a'); disc(28, 46, 8, '#4caf50'); disc(46, 44, 9, '#4caf50'); },
    xmastree: () => { for (let i = 0; i < 24; i++) R('#2e7a40', 36 - Math.floor(i / 2), 34 + i, Math.floor(i / 2) * 2 + 1, 1); R('#6a4a3a', 34, 58, 4, 6); R('#ffd166', 35, 31, 3, 3); for (const [x, y] of [[33, 42], [40, 48], [30, 52], [38, 55]]) R(RD, x, y, 2, 2); },
    // ── 탈것 ──
    ship: () => { map(['............oo..........', 'oooooooooooooooooooooooo', '.oooooooooooooooooooooo.', '..oooooooooooooooooooo..'], 12, 56, { o: '#6a3a2a' }); R('#4a2a1a', 23, 26, 2, 31); for (let i = 0; i < 14; i++) R(W, 25, 28 + i, 12 - Math.floor(i * 0.6), 1); for (let i = 0; i < 10; i++) R('#f0e6d8', 13 + Math.floor(i * 0.9), 32 + i, 9 - Math.floor(i * 0.9), 1); R(RD, 23, 23, 6, 3); },
    train: () => { R('#3a3a4a', 6, 50, 50, 20); R('#2a2a3a', 46, 40, 10, 10); R('#4a4a5a', 52, 34, 4, 6); for (let x = 10; x < 44; x += 9) R('#ffd166', x, 54, 6, 5); for (const x of [12, 26, 40]) disc(x, 71, 4, '#1a1a24'); R('#6a6a7a', 0, 76, PW, 2); R('rgba(255,255,255,.4)', 54, 26, 6, 6); },
    helicopter: () => { R(K, 10, 14, 52, 1); R(K, 28, 15, 2, 4); map(['....oooooooo...........', '..oooooooooooo.........', '.ooowwoooooooooooooooooo', '..oooooooooooo......ooo.', '....oooooooo...........'], 18, 19, { o: K, w: '#7ab0e8' }); },
    chariot: () => { disc(36, 60, 14, '#c9962a'); disc(36, 60, 11, '#5a3a1a'); for (let a = 0; a < 8; a++) R('#c9962a', 36 + Math.round(Math.cos(a * 0.785) * 8), 60 + Math.round(Math.sin(a * 0.785) * 8), 2, 2); disc(36, 60, 3, '#ffd166'); },
    // ── 물건 ──
    piano: () => { map(['..oooooooooooooooooo....', '.ooooooooooooooooooooo..', 'oooooooooooooooooooooooo', 'oooooooooooooooooooooooo', 'wkwkwwkwkwkwwkwkwwkwkwkw', 'oooooooooooooooooooooooo'], 24, 54, { o: '#0e0a12', w: '#ffffff', k: '#0e0a12' }); R('#0e0a12', 27, 60, 2, 18); R('#0e0a12', 43, 60, 2, 18); R('#0e0a12', 26, 40, 20, 14); },
    mask: () => { map(['..oooooooo..', '.owwwwwwwwo.', 'owwwwwwwwwwo', 'owwkkwwkkwwo', 'owwwwwwwwwwo', '.owwwwwwwwo.', '..owwwwwwo..', '...oooooo...'], 24, 26, { o: '#b9aecb', w: '#ffffff', k: '#1a1020' }); R('#ffffff', 22, 28, 2, 6); },
    smile: () => { M.mask(); R(RD, 26, 32, 20, 1); R(RD, 27, 33, 18, 1); },
    rose: () => { map(['.rrr.', 'rRrrr', 'rrRrr', '.rrr.'], 46, 44, { r: RD, R: '#9a1a2a' }); R('#4caf50', 48, 48, 1, 14); R('#4caf50', 46, 54, 2, 2); },
    potion: () => { R('#d8d0e0', 33, 30, 6, 8); map(['...oooooo...', '..oggggggo..', '.oggggggggo.', 'oggwggggggo', 'oggggggggggo', '.oggggggggo.', '..oooooooo..'], 30, 38, { o: '#d8d0e0', g: '#6cff8a', w: '#ffffff' }); disc(36, 30, 2, 'rgba(110,255,140,.5)'); },
    crown: () => map(['o..o..o..o..o', 'oyoyoyoyoyoyo', 'oyyyyyyyyyyyo', 'oyryyyRyyyryo', 'oyyyyyyyyyyyo', 'ooooooooooooo'], 30, 30, { o: '#8a5a10', y: Y, r: RD, R: '#5fa8ff' }),
    witchhat: () => map(['.........oo', '........oko', '.......okko', '......okkko', '.....okkkko', '....okkkkko', '...ovvvvvvo..', 'okkkkkkkkkkkkko', 'ooooooooooooooo'], 28, 24, { o: O, k: '#1a2a1a', v: '#8b5fd6' }),
    heart: () => map(['.rrr...rrr.', 'rrwrr.rrrrr', 'rrrrrrrrrrr', 'rrrrrrrrrrr', '.rrrrrrrrr.', '..rrrrrrr..', '...rrrrr...', '....rrr....', '.....r.....'], 31, 28, { r: '#ff5a7a', w: '#ffd0dc' }),
    letter: () => { for (const [x, y] of [[14, 34], [44, 26], [34, 48]]) { R('#f6ead8', x, y, 14, 9); R('#c9a080', x, y, 14, 1); for (let i = 0; i < 7; i++) R('#c9a080', x + i, y + i * 0.6, 1, 1), R('#c9a080', x + 13 - i, y + i * 0.6, 1, 1); R(RD, x + 6, y + 4, 2, 2); } },
    paper: () => { for (const [x, y] of [[10, 40], [30, 30], [48, 44]]) { R('#f6f0e4', x, y, 13, 17); for (let l = y + 3; l < y + 15; l += 3) R('#9a8a7a', x + 2, l, 9, 1); } },
    pen: () => { for (let i = 0; i < 16; i++) R(i < 3 ? '#e8e0d0' : '#ffffff', 50 - i, 24 + i, 2, 1); R('#3a3a4a', 34, 40, 2, 2); },
    book: () => map(['oooooooo.oooooooo', 'owwwwwwwowwwwwwwo', 'owkkkkkwowkkkkkwo', 'owwwwwwwowwwwwwwo', 'owkkkkkwowkkkkkwo', 'owwwwwwwowwwwwwwo', 'oooooooooooooooo'], 28, 44, { o: '#6a3a2a', w: '#f6ead8', k: '#a08a7a' }),
    notebook: () => { R('#0e0a12', 26, 32, 20, 26); R('#3a3040', 26, 32, 2, 26); R('#ffffff', 30, 40, 12, 1); R('#ffffff', 30, 42, 10, 1); },
    apple: () => { disc(46, 50, 5, '#c42a3a'); R('#ffb0b8', 44, 48, 2, 1); R('#5a3a1a', 46, 43, 1, 3); R('#4caf50', 47, 43, 3, 2); },
    telescope: () => { for (let i = 0; i < 20; i++) R(i < 4 ? '#c9962a' : '#8a7a9a', 18 + i, 54 - Math.floor(i * 0.7), 5, 4); R('#5a4a6a', 26, 52, 2, 22); R('#5a4a6a', 20, 74, 14, 2); },
    robot: () => { for (const [x, c] of [[18, '#9ab0c8'], [40, '#c8b09a']]) { R(c, x, 46, 14, 14); R('#2a3a4a', x + 2, 50, 10, 4); R('#7ae8ff', x + 3, 51, 2, 2); R('#7ae8ff', x + 9, 51, 2, 2); R(c, x + 2, 60, 10, 12); R(c, x + 6, 42, 2, 4); disc(x + 7, 41, 1, RD); } },
    wig: () => { disc(36, 40, 16, '#ffd84d'); disc(36, 46, 10, '#3a2a4a'); const r = rnd(9); for (let i = 0; i < 18; i++) R('#ffffff', 22 + Math.floor(r() * 28), 26 + Math.floor(r() * 28), 1, 1); },
    mic: () => { R('#5a5a6a', 52, 40, 2, 38); R('#5a5a6a', 46, 76, 14, 2); disc(53, 38, 3, '#cfc6dd'); R('#9a90aa', 52, 37, 2, 1); },
    guitar: () => { disc(30, 60, 8, '#c0602a'); disc(36, 54, 6, '#c0602a'); disc(32, 59, 2, '#2a1a1a'); for (let i = 0; i < 18; i++) R('#5a3a1a', 38 + Math.floor(i * 0.8), 50 - i, 2, 1); },
    violin: () => { disc(36, 58, 7, '#a0481a'); disc(36, 46, 5, '#a0481a'); R('#2a1a1a', 35, 50, 2, 3); R('#2a1a1a', 35, 24, 2, 20); for (let i = 0; i < 26; i++) R('#e0c8a0', 22 + i, 30 + i, 1, 1); },
    notes: () => { for (const [x, y] of [[12, 24], [52, 18], [58, 40], [8, 46]]) { R('#ffffff', x, y, 1, 7); disc(x - 1, y + 7, 1, '#ffffff'); R('#ffffff', x, y, 3, 1); } },
    candle: () => { R('#f6ead8', 34, 46, 5, 20); R(K, 36, 43, 1, 3); disc(36, 41, 2, '#ffd84d'); disc(36, 40, 1, '#fff3a0'); R('rgba(255,220,120,.12)', 22, 30, 28, 30); },
    clock: () => { disc(36, 38, 12, '#f6ead8'); disc(36, 38, 10, '#ffffff'); R(K, 36, 30, 1, 8); R(K, 36, 38, 6, 1); for (let a = 0; a < 12; a++) R(K, 36 + Math.round(Math.cos(a * 0.524) * 9), 38 + Math.round(Math.sin(a * 0.524) * 9), 1, 1); },
    teacup: () => { map(['oooooooooo..', 'owwwwwwwwooo', 'owwppwwwwo.o', 'owwwwwwwwooo', '.owwwwwwo...', '..oooooo....'], 14, 58, { o: '#8a6a7a', w: '#ffffff', p: P }); R('#cfc6dd', 10, 64, 22, 2); },
    tophat: () => { R(K, 40, 50, 22, 3); R(K, 44, 34, 14, 17); R(RD, 44, 46, 14, 3); },
    skull: () => map(['..oooooo..', '.owwwwwwo.', 'owwwwwwwwo', 'owkkwwkkwo', 'owkkwwkkwo', 'owwwkkwwwo', '.owwwwwwo.', '..owkwko..'], 31, 30, { o: '#cfc6dd', w: '#f6f0e4', k: '#1a1020' }),
    sword: () => { R('#d8dce8', 35, 18, 3, 38); R('#ffffff', 35, 18, 1, 38); R('#c9962a', 30, 54, 13, 3); R('#6a3a2a', 35, 57, 3, 8); disc(36, 66, 2, '#c9962a'); R('#7a7a8a', 24, 66, 24, 12); R('#9a9aaa', 26, 64, 20, 3); },
    blade: () => { for (let i = 0; i < 18; i++) R('#e8ecf4', 20 + i, 30 + Math.floor(i / 3), 1, 2); R(K, 38, 36, 8, 3); },
    painting: () => { R('#c9962a', 22, 22, 28, 36); R('#5a3a4a', 25, 25, 22, 30); disc(36, 36, 5, '#e0c0b0'); R('#3a2a3a', 31, 41, 10, 14); R('#7a2a5a', 33, 42, 6, 12); },
    mirror: () => { disc(36, 40, 13, '#c9962a'); disc(36, 40, 11, '#cfe8ff'); R('#ffffff', 30, 34, 3, 8); R('#c9962a', 34, 52, 4, 14); },
    sunflower: () => { for (const [x, y, s] of [[22, 40, 7], [48, 34, 8], [36, 54, 6]]) { R('#3a8a3a', x, y, 1, 78 - y); disc(x, y, s, '#ffd84d'); disc(x, y, Math.floor(s / 2), '#6a3a1a'); } },
    flower: () => { const r = rnd(2); for (let i = 0; i < 12; i++) { const x = 6 + Math.floor(r() * 60), y = 66 + Math.floor(r() * 10); R(['#ff8fab', '#ffd166', '#c9a3ff'][i % 3], x, y, 2, 2); R('#4caf50', x, y + 2, 1, 2); } },
    umbrella: () => { map(['....oooooooo....', '..oorrrrrrrroo..', '.orrrrrrrrrrrro.', 'orrrrrrrrrrrrrro', 'o.o.o.o.o.o.o.o.'], 28, 30, { o: '#5a1a2a', r: RD }); R(K, 35, 35, 1, 22); R(K, 33, 56, 3, 1); },
    boot: () => map(['....oooo..', '....orro..', '....orro..', '....orro..', '....orrro.', '...orrrrro', 'oooorrrrro', 'orrrrrrrro', 'oooooooooo', 'o.......o.', 'o.........'], 30, 36, { o: '#5a0a1a', r: '#e8233a' }),
    slipper: () => map(['......oo..', '....owwo..', 'oooowwwwo.', 'owwwwwwwwo', '.oooooooo.'], 22, 56, { o: '#7ab0e8', w: '#dff2ff' }),
    balletshoes: () => { for (const [x, y] of [[20, 50], [38, 46]]) { map(['...ooo...', '..oPPPo..', '.oPpppPo.', 'oPpppppPo', 'oPpppppPo', 'oPpppppPo', '.oPpppPo.', '..oPPPo..', '...ooo...'], x, y, { o: '#9a3a6a', P: '#ff6fa0', p: '#ffc6da' }); R('#ff6fa0', x + 2, y - 10, 1, 10); R('#ff6fa0', x + 6, y - 12, 1, 12); } }, // 리본 달린 토슈즈 한 켤레
    dancer: () => { for (let i = 0; i < 6; i++) { const x = 6 + i * 11; R(K, x, 52, 3, 22); R(K, x + 4, 52 - (i % 2) * 6, 3, 22 + (i % 2) * 6); R(RD, x - 1, 48, 9, 5); } },
    bunny: () => { for (const [x, sz] of [[20, 1], [36, 1.25], [52, 1]]) { const h = Math.round(14 * sz), top = 74 - h; R('#fffaf4', x - 4, top, 9, h); disc(x, top - 3, 4, '#fffaf4'); R('#fffaf4', x - 3, top - 13, 2, 8); R('#fffaf4', x + 2, top - 13, 2, 8); R('#ffb3c7', x - 3, top - 11, 1, 5); R('#ffb3c7', x + 3, top - 11, 1, 5); R(K, x - 2, top - 3, 1, 1); R(K, x + 2, top - 3, 1, 1); } },
    cat: () => { R(K, 46, 56, 12, 16); disc(52, 52, 5, K); map(['o...o', 'oo.oo'], 50, 46, { o: K }); R('#ffd166', 50, 52, 1, 1); R('#ffd166', 54, 52, 1, 1); R(K, 57, 62, 6, 2); },
    cat2: () => { for (const x of [18, 44]) { R(K, x, 52, 10, 20); disc(x + 5, 48, 5, K); map(['o...o', 'oo.oo'], x + 3, 42, { o: K }); R('#ffd166', x + 3, 48, 1, 1); R('#ffd166', x + 7, 48, 1, 1); } },
    bars: () => { for (let x = 2; x < PW; x += 12) R('rgba(20,20,30,.6)', x, 0, 2, 78); R('rgba(20,20,30,.6)', 0, 6, PW, 2); },
    flag: () => { R('#5a4a3a', 50, 14, 2, 50); for (let y = 0; y < 12; y++) R(RD, 52, 15 + y, 16 - Math.round(Math.sin(y / 2) * 2), 1); },
    barricade: () => { const r = rnd(8); for (let i = 0; i < 16; i++) { const x = Math.floor(r() * 60), y = 52 + Math.floor(r() * 22); R(['#5a3a2a', '#6a4a3a', '#4a3a3a'][i % 3], x, y, 6 + Math.floor(r() * 8), 4 + Math.floor(r() * 4)); } },
    fire: () => { for (let x = 0; x < PW; x += 4) { const h = 10 + ((x * 7) % 13); R('#e8432a', x, 78 - h, 4, h); R('#ffb03a', x + 1, 78 - h + 4, 2, h - 4); } },
    treasure: () => { R('#8a5a2a', 26, 56, 22, 14); R('#6a3a1a', 26, 50, 22, 6); R('#ffd166', 26, 55, 22, 2); R('#ffd166', 35, 58, 4, 4); for (const [x, y] of [[28, 48], [33, 46], [40, 47], [45, 49]]) R('#ffe58a', x, y, 2, 2); },
    windmill: (c = '#8a7a6a') => { R(c, 30, 40, 12, 38); map(['...oo...', '..oooo..', '.oooooo.'], 28, 34, { o: c }); for (let i = 0; i < 16; i++) { R('#e8dcc8', 36 + i, 36 - i, 2, 2); R('#e8dcc8', 36 - i, 36 + i, 2, 2); R('#e8dcc8', 36 + i, 36 + i, 2, 2); R('#e8dcc8', 36 - i, 36 - i, 2, 2); } },
    redmill: () => { M.windmill('#c42a3a'); R('#ffd166', 33, 54, 6, 3); },
    hoop: () => { R('#e8e8f0', 40, 22, 22, 14); R(RD, 46, 30, 10, 4); R('#e8e8f0', 50, 36, 2, 42); for (let i = 0; i < 6; i++) R('#ffffff', 47 + i * 1.5, 34 + (i % 2), 1, 5); disc(24, 56, 6, '#e8782a'); R('#5a2a1a', 18, 56, 13, 1); R('#5a2a1a', 24, 50, 1, 13); },
    bats: () => { for (const [x, y] of [[12, 12], [26, 8], [44, 16], [60, 10]]) map(['o.....o', 'oo.o.oo', '.ooooo.'], x, y, { o: '#0a0610' }); },
    butterfly: () => { for (const [x, y, c] of [[14, 20, '#ffd166'], [52, 14, '#ff8fab'], [58, 36, '#c9a3ff'], [10, 44, '#ffffff']]) map(['oo.oo', 'oo.oo', '.ooo.', 'o.o.o'], x, y, { o: c }); },
    bell: () => { map(['...ooo...', '..oyyyo..', '.oyyyyyo.', '.oyyyyyo.', 'oyyyyyyyo', 'ooooooooo', '....o....'], 32, 12, { o: '#8a5a10', y: '#e0b04a' }); },
  };
  // 작품별 레시피: [하늘, 모티프...]  (줄거리 속 장면)
  const ART = {
    thrill: ['noir', 'spot', 'piano', 'cat2'], boots: ['pink', 'spot', 'boot'], hare: ['dusk', 'stars', 'school'], pungwol: ['gold', 'moon', 'hanok'],
    lesmis: ['red', 'barricade', 'flag'], phantom: ['gothic', 'mask', 'rose', 'candle'], jekyll: ['noir', 'moon', 'potion', 'fog'], rabbits: ['night', 'stars', 'bigmoon', 'bunny'],
    mamma: ['day', 'sun', 'sea', 'greekhouse'], wicked: ['green', 'castle', 'witchhat'], laundry: ['dusk', 'city', 'rooftop'], chicago: ['noir', 'spot', 'dancer', 'bars'],
    bunnyelliot: ['snow', 'snow', 'mine', 'balletshoes'], elisa: ['purple', 'stars', 'castle', 'crown'], kimcarrot: ['pink', 'heart', 'letter'], blackrabbit: ['noir', 'fire', 'book'],
    sidereto: ['night', 'stars', 'telescope', 'letter'], maybehop: ['dawn', 'heart', 'robot'], daddylong: ['pink', 'tree', 'letter'], hairwig: ['purple', 'spot', 'wig', 'mic'],
    deathsong: ['night', 'moon', 'sea', 'ship'], fanletter: ['sepia', 'letter', 'pen'], redbook: ['dawn', 'book', 'pen'], gentleguide: ['gold', 'castle', 'skull'],
    goddess: ['day', 'sea', 'island'], marie: ['night', 'potion', 'clock'], miafam: ['noir', 'city', 'tophat', 'mic'], arangga: ['blood', 'moon', 'sea', 'hanok'],
    bungee: ['dawn', 'rain', 'umbrella'], longnight: ['night', 'stars', 'moon', 'sea'], smoke: ['smoke', 'sea', 'fog', 'pen'], fiction: ['noir', 'moon', 'paper', 'blade'],
    rimbaud: ['desert', 'sun', 'desert', 'pen'], paganini: ['blood', 'candle', 'violin'], basketball: ['dusk', 'hoop'], gonetomorrow: ['sepia', 'sea', 'ship', 'blade'],
    dorian: ['gothic', 'painting', 'rose'], gwangyeom: ['blood', 'fire', 'piano'], midnight: ['snow', 'snow', 'clock', 'city'], mozart: ['red', 'notes', 'piano'],
    rebecca: ['gothic', 'fog', 'sea', 'castle'], montecristo: ['night', 'moon', 'sea', 'treasure'], notredame: ['dusk', 'cathedral', 'bell'], hero: ['snow', 'snow', 'train', 'flag'],
    franken: ['gothic', 'lightning', 'castle', 'potion'], laughingman: ['purple', 'stars', 'smile'], matahari: ['red', 'moon', 'dancer'], excalibur: ['dawn', 'castle', 'sword'],
    dracula: ['blood', 'bigmoon', 'bats', 'castle'], deathnote: ['noir', 'notebook', 'apple'], sweeney: ['noir', 'moon', 'city', 'blade'], nexttonormal: ['purple', 'house', 'heart'],
    rent: ['night', 'city', 'candle'], grease: ['dusk', 'school', 'heart'], werther: ['dawn', 'sunflower'], karamazov: ['noir', 'candle', 'book'],
    brothers: ['day', 'hanok', 'treasure'], ludwig: ['night', 'moon', 'notes', 'piano'], whilesleep: ['snow', 'snow', 'xmastree'], rainlove: ['smoke', 'rain', 'umbrella', 'heart'],
    rach: ['dusk', 'notes', 'piano'], interview: ['noir', 'rain', 'book'], charmy: ['pink', 'stars', 'mirror'], vangogh: ['night', 'swirl', 'tree'],
    pirate: ['sea', 'sun', 'sea', 'ship'], moonshot: ['night', 'stars', 'bigmoon', 'pen'], afterlife: ['purple', 'fire', 'clock'], gutenbunny: ['gold', 'spot', 'tophat', 'mic'],
    madrabbit: ['green', 'clock', 'teacup', 'tophat'], lostcarrot: ['sepia', 'moon', 'palace'], lamancha: ['desert', 'sun', 'windmill'], saigon: ['red', 'city', 'helicopter'],
    street42: ['gold', 'spot', 'dancer'], hades: ['smoke', 'mine', 'flower'], moulin: ['night', 'stars', 'redmill'], gwanghwamun: ['snow', 'snow', 'palace'],
    diaghilev: ['purple', 'spot', 'balletshoes'], underwheel: ['green', 'school', 'chariot'], traceu: ['noir', 'spot', 'guitar', 'mic'], dwarfs: ['pink', 'castle', 'apple', 'slipper'],
    catdog: ['dusk', 'city', 'cat'], island: ['day', 'sun', 'island'], midsummer: ['snow', 'snow', 'book'], benhur: ['desert', 'sun', 'desert', 'chariot'],
    pan: ['sepia', 'hanok', 'book'], thedays: ['dusk', 'city', 'heart'],
    agatha: ['noir', 'snow', 'paper', 'cat'],
    swag: ['red', 'palace', 'notes'], hope: ['sepia', 'paper', 'pen'], darwin: ['night', 'moon', 'city', 'fog'],
    devil: ['blood', 'city', 'lightning', 'guitar'], navillera: ['dusk', 'spot', 'butterfly', 'balletshoes'], dontcry: ['blood', 'bigmoon', 'bats', 'clock'],
  };
  const cache = {};
  function draw(id) { // 72×102 포스터 배경 캔버스 (제목은 따로 얹는다)
    if (cache[id]) return cache[id];
    const c = document.createElement('canvas'); c.width = PW; c.height = PH; g = c.getContext('2d');
    const art = ART[id] || ['night', 'stars', 'spot'], sky = SKY[art[0]] || SKY.night;
    for (let i = 0; i < 4; i++) R(sky[i], 0, Math.floor(i * 78 / 4), PW, Math.ceil(78 / 4) + 1);
    for (const m of art.slice(1)) if (M[m]) M[m]();
    R('#1a1020', 0, 78, PW, PH - 78); R(sky[3], 0, 78, PW, 1); // 제목 띠
    return (cache[id] = c);
  }
  return { draw, W: PW, H: PH, has: (id) => !!ART[id] };
})();
