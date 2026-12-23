// 파스텔 도트 UI: 배경 장식 스프라이트 + 창마다 .exe 제목줄
(() => {
  const PAL = {
    o: '#8a4a6c', w: '#ffffff', p: '#ff9fc4', P: '#e9679b', y: '#ffe08a', Y: '#f5c242',
    l: '#c9b8f4', L: '#a993e6', b: '#cfe0ff', g: '#8fd18a', G: '#5fae5a', r: '#f05a7a', R: '#c93d5e', c: '#fff3d6', a: '#ff9a3c',
  };
  const SPR = {
    sparkle: ['...y...', '...y...', '..yYy..', 'yyYwYyy', '..yYy..', '...y...', '...y...'],
    sparkleP: ['...p...', '...p...', '..pPp..', 'ppPwPpp', '..pPp..', '...p...', '...p...'],
    sparkleL: ['..l..', '..l..', 'llwll', '..l..', '..l..'],
    heart: ['.oo.oo.', 'oppoppo', 'opwpppo', 'oppppPo', '.oppPo.', '..oPo..', '...o...'],
    cloud: ['.....oooo.......', '....owwwwo.oo....', '..ooowwwwwowwo...', '.owwwwwwwwwwwwo..', 'owwwwwwwwwwwwwwo.', 'owbbwwwwwwwwbbwo.', '.oooooooooooooo..'],
    mic: ['..ooo..', '.olwlo.', 'olwlllo', 'ollllLo', '.oLLLo.', '..oYo..', '..oPo..', '..oPo..', '..oPo..', '...o...'],
    star: ['....o....', '...oyo...', '...oyo...', 'oooyyyooo', 'oyyyyyyyo', '.oyywyyo.', '..oyyyo..', '.oyyoyyo.', 'oyyo.oyyo', 'ooo...ooo'],
    starP: ['...o...', '..opo..', 'oooppoo', 'oppwppo', '.opppo.', 'opo.opo', 'oo...oo'],
    carrot: ['......GG', '.....GgG', '...oooG.', '..oaaao.', '.oaawao.', '.oaaao..', 'oaaao...', 'oaao....', '.oo.....'],
    note: ['...oooo', '...oLLo', '...oooo', '...o..o', '...o..o', '.ooo.oo', 'oLLooLo', 'oLLoooo', '.ooo...'],
    noteP: ['...oo', '...oPo', '...o.o', '...o..', '.ooo..', 'oPPo..', 'oPPo..', '.oo...'],
  };
  const cache = {};
  function sprite(name, scale) {
    const key = name + scale;
    if (cache[key]) return cache[key];
    const rows = SPR[name], w = Math.max(...rows.map((r) => r.length));
    const c = document.createElement('canvas');
    c.width = w * scale; c.height = rows.length * scale;
    const g = c.getContext('2d');
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === '.') return;
      g.fillStyle = PAL[ch]; g.fillRect(i * scale, j * scale, scale, scale);
    }));
    return (cache[key] = c.toDataURL());
  }

  // ---------- 배경 장식 ----------
  const deco = document.createElement('div');
  deco.id = 'deco'; deco.setAttribute('aria-hidden', 'true');
  const ITEMS = [ // [스프라이트, left %, top %, 배율, 애니메이션] — 화면 가장자리를 따라 같은 종류가 이웃하지 않게 고르게 둔다
    // 위쪽 (가운데 로고 자리는 비운다)
    ['cloud', 2, 4, 5, 'fl'], ['sparkleP', 14, 14, 3, 'tw'], ['noteP', 60, 3, 4, 'fl'], ['cloud', 72, 6, 4, 'fl'], ['star', 89, 3, 5, 'tw'],
    // 왼쪽 세로줄
    ['carrot', 2, 28, 5, 'fl'], ['sparkleL', 5, 42, 4, 'tw'], ['heart', 2, 54, 4, 'fl'], ['note', 4, 67, 4, 'fl'], ['mic', 2, 80, 5, 'fl'],
    // 오른쪽 세로줄
    ['heart', 95, 18, 3, 'fl'], ['note', 94, 32, 5, 'fl'], ['starP', 96, 46, 4, 'tw'], ['sparkle', 94, 60, 4, 'tw'], ['carrot', 95, 74, 5, 'fl'], ['sparkleP', 92, 88, 3, 'tw'],
    // 아래쪽 (가운데 안내문 자리는 비운다)
    ['starP', 9, 95, 3, 'tw'], ['noteP', 69, 92, 4, 'fl'], ['heart', 80, 95, 3, 'fl'],
  ];
  ITEMS.forEach(([n, x, y, s, a], i) => {
    const img = document.createElement('img');
    img.src = sprite(n, s); img.alt = '';
    img.style.left = x + '%'; img.style.top = y + '%';
    if (a) { img.className = a; img.style.animationDelay = (i * 0.37 % 2.4).toFixed(2) + 's'; }
    deco.appendChild(img);
  });
  document.body.prepend(deco);

  // ---------- .exe 제목줄 ----------
  const ICON = (() => { // 창 아이콘: 토끼 얼굴
    const c = document.createElement('canvas'); c.width = 12; c.height = 14;
    c.getContext('2d').drawImage(getBunnyFrame('idle0', { plain: true }), 3, 2, 12, 14, 0, 0, 12, 14);
    return c.toDataURL();
  })();
  const SHOT_WINDOWS = ['stage.exe', 'today.exe', 'ending.exe', 'bibi_lab.exe', 'deco_shop.exe', 'prologue.exe'];
  const WRAP_MODALS = ['mdl-stats', 'mdl-mission', 'mdl-name', 'mdl-menu', 'mdl-practice', 'mdl-book', 'mdl-ach', 'mdl-letters', 'mdl-album', 'mdl-info', 'mdl-slot', 'mdl-code', 'mdl-help'];
  const COL_MODALS = { 'mdl-shop': '#shop-list', 'mdl-friend': '#fr-opts', 'mdl-card': '.card-wrap' };
  // 제목줄 글자: 5x7 도트 영어 (창 이름)
  const WIN_TITLES = { 'stage.exe': 'STAGE', 'status.exe': 'STATUS', 'goal.exe': 'GOALS', 'schedule.exe': 'SCHEDULE', 'offer.exe': 'OFFERS', 'today.exe': 'TODAY',
    'hello.exe': 'NEW BUNNY', 'menu.exe': 'SETTINGS', 'minigame.exe': 'PRACTICE', 'play.exe': 'MINIGAME', 'endings.exe': 'ENDINGS', 'bibi_lab.exe': "BIBI'S LAB",
    'deco_shop.exe': 'DECO SHOP', 'share.exe': 'SHARE', 'trophy.exe': 'TROPHIES', 'detail.exe': 'DETAIL', 'fan_letters.exe': 'FAN LETTERS', 'poster_frame.exe': 'ALBUM',
    'prologue.exe': 'PROLOGUE', 'debut.exe': 'DEBUT', 'save_slot.exe': 'SAVE SLOT', 'save_code.exe': 'SAVE CODE', 'help.exe': 'HELP', 'visitor.exe': 'VISITOR', 'ending.exe': 'ENDING' };
  const PXF = {
    A: ['.xxx.', 'x...x', 'x...x', 'xxxxx', 'x...x', 'x...x', 'x...x'], B: ['xxxx.', 'x...x', 'x...x', 'xxxx.', 'x...x', 'x...x', 'xxxx.'],
    C: ['.xxx.', 'x...x', 'x....', 'x....', 'x....', 'x...x', '.xxx.'], D: ['xxxx.', 'x...x', 'x...x', 'x...x', 'x...x', 'x...x', 'xxxx.'],
    E: ['xxxxx', 'x....', 'x....', 'xxxx.', 'x....', 'x....', 'xxxxx'], F: ['xxxxx', 'x....', 'x....', 'xxxx.', 'x....', 'x....', 'x....'],
    G: ['.xxx.', 'x...x', 'x....', 'x.xxx', 'x...x', 'x...x', '.xxxx'], H: ['x...x', 'x...x', 'x...x', 'xxxxx', 'x...x', 'x...x', 'x...x'],
    I: ['xxx', '.x.', '.x.', '.x.', '.x.', '.x.', 'xxx'], J: ['..xxx', '...x.', '...x.', '...x.', '...x.', 'x..x.', '.xx..'],
    K: ['x...x', 'x..x.', 'x.x..', 'xx...', 'x.x..', 'x..x.', 'x...x'], L: ['x....', 'x....', 'x....', 'x....', 'x....', 'x....', 'xxxxx'],
    M: ['x...x', 'xx.xx', 'x.x.x', 'x.x.x', 'x...x', 'x...x', 'x...x'], N: ['x...x', 'xx..x', 'x.x.x', 'x..xx', 'x...x', 'x...x', 'x...x'],
    O: ['.xxx.', 'x...x', 'x...x', 'x...x', 'x...x', 'x...x', '.xxx.'], P: ['xxxx.', 'x...x', 'x...x', 'xxxx.', 'x....', 'x....', 'x....'],
    Q: ['.xxx.', 'x...x', 'x...x', 'x...x', 'x.x.x', 'x..x.', '.xx.x'], R: ['xxxx.', 'x...x', 'x...x', 'xxxx.', 'x.x..', 'x..x.', 'x...x'],
    S: ['.xxxx', 'x....', 'x....', '.xxx.', '....x', '....x', 'xxxx.'], T: ['xxxxx', '..x..', '..x..', '..x..', '..x..', '..x..', '..x..'],
    U: ['x...x', 'x...x', 'x...x', 'x...x', 'x...x', 'x...x', '.xxx.'], V: ['x...x', 'x...x', 'x...x', 'x...x', 'x...x', '.x.x.', '..x..'],
    W: ['x...x', 'x...x', 'x...x', 'x.x.x', 'x.x.x', 'x.x.x', '.x.x.'], X: ['x...x', 'x...x', '.x.x.', '..x..', '.x.x.', 'x...x', 'x...x'],
    Y: ['x...x', 'x...x', '.x.x.', '..x..', '..x..', '..x..', '..x..'], Z: ['xxxxx', '....x', '...x.', '..x..', '.x...', 'x....', 'xxxxx'],
    "'": ['x', 'x', '.', '.', '.', '.', '.'], '.': ['.', '.', '.', '.', '.', '.', 'x'], ' ': ['..', '..', '..', '..', '..', '..', '..'],
  };
  Object.assign(PXF, {
    0: ['.xxx.', 'x...x', 'x..xx', 'x.x.x', 'xx..x', 'x...x', '.xxx.'], 1: ['.x.', 'xx.', '.x.', '.x.', '.x.', '.x.', 'xxx'],
    2: ['.xxx.', 'x...x', '....x', '...xx', '..xx.', '.xx..', 'xxxxx'], 3: ['xxxx.', '....x', '....x', '.xxxx', '....x', '....x', 'xxxx.'],
    4: ['x..x.', 'x..x.', 'x..x.', 'xxxxx', '...x.', '...x.', '...x.'], 5: ['xxxxx', 'x....', 'xxxx.', '....x', '....x', 'x...x', '.xxx.'],
    6: ['..xx.', '.x...', 'x....', 'xxxx.', 'x...x', 'x...x', '.xxx.'], 7: ['xxxxx', '....x', '...xx', '..xx.', '..x..', '..x..', '..x..'],
    8: ['.xxx.', 'x...x', 'x...x', '.xxx.', 'x...x', 'x...x', '.xxx.'], 9: ['.xxx.', 'x...x', 'x...x', '.xxxx', '....x', '...xx', '.xxx.'],
    '!': ['x', 'x', 'x', 'x', 'x', '.', 'x'], '+': ['.....', '..x..', '..x..', 'xxxxx', '..x..', '..x..', '.....'],
  });
  // 큰 도트 글자 (미니게임 숫자·등급·판정): 글자색은 CSS(currentColor), 그림은 마스크로 — 크게 키워도 또렷하게 1칸=10px로 그림
  const pxMaskCache = {};
  window.pxOK = (str) => /^[A-Z0-9 !.'+]+$/.test(String(str));
  window.pxSpan = (str) => {
    str = String(str);
    if (!pxMaskCache[str]) {
      const gl = [...str].map((ch) => PXF[ch] || PXF[' ']), K = 10;
      const w = gl.reduce((n, g) => n + g[0].length + 1, 0) - 1;
      const c = document.createElement('canvas'); c.width = w * K; c.height = 7 * K; const g = c.getContext('2d'); g.fillStyle = '#000'; let x = 0;
      for (const m of gl) { m.forEach((row, j) => [...row].forEach((v, i) => { if (v === 'x') g.fillRect((x + i) * K, j * K, K, K); })); x += m[0].length + 1; }
      pxMaskCache[str] = { url: c.toDataURL(), ar: w / 7 };
    }
    const m = pxMaskCache[str], esc = str.replace(/[&"<>]/g, '');
    return `<span class="pxw" role="img" aria-label="${esc}"><span class="pxt" style="aspect-ratio:${m.ar};-webkit-mask-image:url(${m.url});mask-image:url(${m.url})"></span></span>`;
  };
  const pxTitleCache = {};
  function pxTitle(str) { // 글자 1칸 = 1px, 흰 그림자(오른쪽 아래 1px)까지 그린 그림
    if (pxTitleCache[str]) return pxTitleCache[str];
    const gl = [...str.toUpperCase()].map((ch) => PXF[ch] || PXF[' ']);
    const w = gl.reduce((n, g) => n + g[0].length + 1, 0);
    const c = document.createElement('canvas'); c.width = w; c.height = 8; const g = c.getContext('2d');
    for (const [col, d] of [['#ffffff', 1], ['#d4588c', 0]]) {
      g.fillStyle = col; let x = 0;
      for (const m of gl) { m.forEach((row, j) => [...row].forEach((v, i) => { if (v === 'x') g.fillRect(x + i + d, j + d, 1, 1); })); x += m[0].length + 1; }
    }
    return (pxTitleCache[str] = { src: c.toDataURL(), w, h: 8 });
  }
  function setWinTitle(target, label) { // 창 이름 바꾸기 (예: 방 꾸미기 ↔ 의상실)
    const im = target && target.querySelector(':scope > .winbar .wt-px'); if (!im) return;
    const t = pxTitle(label); im.src = t.src; im.alt = label; im.style.setProperty('--pw', t.w); im.style.setProperty('--ph', t.h);
  }
  window.setWinTitle = (sel, label) => setWinTitle(document.querySelector(sel), label);
  function winbar(target, title, closeSel) {
    if (!target || target.querySelector(':scope > .winbar')) return;
    const bar = document.createElement('div');
    bar.className = 'winbar';
    const t = document.createElement('span');
    t.className = 'wt';
    t.innerHTML = `<img src="${ICON}" alt="">`;
    // 제목줄 = 창 이름 (도트 영어 그림). 창 안의 큰 제목(h2)은 창 안에 그대로 둔다
    const label = WIN_TITLES[title] || title.replace(/\.exe$/, '').replace(/_/g, ' ');
    const px = document.createElement('img'); px.className = 'wt-px'; t.append(px);
    const btns = document.createElement('span');
    btns.className = 'wb';
    if (title !== 'help.exe') { // 모든 창: 게임 방법 · 아이콘 설명 (?)
      const q = document.createElement('button'); q.type = 'button'; q.className = 'wb-help'; q.textContent = '?'; q.title = '게임 방법 · 아이콘 설명'; q.setAttribute('aria-label', '도움말');
      q.addEventListener('click', (e) => { e.stopPropagation(); if (window.__openHelp) window.__openHelp(); });
      btns.prepend(q);
    }
    if (SHOT_WINDOWS.includes(title)) { // 장면이 있는 창: 최소화 버튼 바로 앞에 스크린샷
      const cam = document.createElement('button'); cam.type = 'button'; cam.className = 'wb-shot'; cam.title = '스크린샷 (P)'; cam.setAttribute('aria-label', '스크린샷');
      cam.innerHTML = `<img src="${iconURL('camera', 2)}" alt="">`;
      cam.addEventListener('click', (e) => { e.stopPropagation(); if (window.__takeShot) window.__takeShot(); });
      btns.prepend(cam);
    }
    { const q = btns.querySelector('.wb-help'); if (q) btns.prepend(q); } // 순서: ? · 스샷 · ×
    if (closeSel) {
      const x = document.createElement('button');
      x.type = 'button'; x.textContent = '×'; x.className = 'wb-x'; x.setAttribute('aria-label', '닫기'); x.title = '닫기';
      if (closeSel !== '#pro-skip') { const dup = document.querySelector(closeSel); if (dup) dup.classList.add('dup-close'); } // 제목줄 ×가 같은 일을 하니 아래쪽 닫기 버튼은 숨김
      x.addEventListener('click', () => { const c = document.querySelector(closeSel); if (c) c.click(); });
      btns.appendChild(x);
    }
    bar.append(t, btns);
    target.prepend(bar);
    setWinTitle(target, label);
    // 이름뿐인 큰 제목(h2.wb-only)은 숨기고, 개수·당근 같은 정보(small)만 제목줄 이름 옆으로
    const h2o = target.querySelector(':scope > h2.wb-only');
    if (h2o) { h2o.querySelectorAll('small').forEach((sm) => { sm.classList.add('wt-info'); t.append(sm); }); h2o.hidden = true; }
    // 일반 창: 상단바 아래 내용만 스크롤 (상단바 둘레에 가림막이 필요 없게)
    const m = target.closest('.modal');
    if (m && target.classList.contains('panel') && WRAP_MODALS.includes(m.id)) {
      const body = document.createElement('div'); body.className = 'wscroll';
      while (bar.nextSibling) body.appendChild(bar.nextSibling);
      target.append(body); target.classList.add('wrapped');
    }
    // 장면(그림) + 내용 창: 그림은 고정, 오른쪽 내용 중 목록 칸만 스크롤
    if (m && target.classList.contains('panel') && COL_MODALS[m.id]) {
      const frame = target.querySelector(':scope > .frame'), col = document.createElement('div'); col.className = 'wcol';
      [...target.children].filter((k) => k !== bar && k !== frame).forEach((k) => col.appendChild(k));
      target.append(col); target.classList.add('colwrap');
      const main = col.querySelector(COL_MODALS[m.id]); if (main) main.classList.add('wcol-main');
      const ft = col.querySelector(':scope > .shop-foot'); if (ft) target.append(ft); // 꾸미기 버튼 줄은 방 그림 아래(왼쪽)로
    }
  }
  const $ = (s) => document.querySelector(s);
  if (typeof TitleLogo !== 'undefined') TitleLogo.draw(document.getElementById('cv-logo'));
  winbar($('#scr-title .frame'), 'stage.exe');
  winbar($('#mdl-stats .panel'), 'status.exe', '#stats-close');
  winbar($('#mdl-mission .panel'), 'goal.exe', '#mission-close');
  winbar($('#mdl-sched .panel'), 'schedule.exe', '#sch-close');
  winbar($('#mdl-offer .panel'), 'offer.exe', '#off-close');
  winbar($('#ovl-run .panel'), 'today.exe');
  winbar($('#mdl-name .panel'), 'hello.exe', '#name-cancel');
  winbar($('#mdl-menu .panel'), 'menu.exe', '#menu-close');
  winbar($('#mdl-practice .panel'), 'minigame.exe', '#practice-close');
  winbar($('#ovl-mini .panel'), 'play.exe', '#mini-close');
  winbar($('#mdl-book .panel'), 'endings.exe', '#book-close');
  winbar($('#mdl-friend .panel'), 'bibi_lab.exe', '#fr-close');
  winbar($('#mdl-shop .panel'), 'deco_shop.exe', '#shop-close');
  winbar($('#mdl-card .panel'), 'share.exe', '#card-close');
  winbar($('#mdl-ach .panel'), 'trophy.exe', '#ach-close');
  winbar($('#mdl-info .panel'), 'detail.exe', '#info-close');
  winbar($('#mdl-letters .panel'), 'fan_letters.exe', '#letters-close');
  winbar($('#mdl-album .panel'), 'poster_frame.exe', '#album-close');
  winbar($('#ovl-pro .panel'), 'prologue.exe', '#pro-skip');
  winbar($('#mdl-debut .panel'), 'debut.exe');
  winbar($('#mdl-slot .panel'), 'save_slot.exe', '#slot-cancel');
  winbar($('#mdl-code .panel'), 'save_code.exe', '#code-close');
  winbar($('#mdl-help .panel'), 'help.exe', '#help-close');
  winbar($('#mdl-visit .panel'), 'visitor.exe');
  winbar($('#scr-ending .end-card'), 'ending.exe');
  // 타이틀 버튼: 왼쪽 위 모서리에 작은 도트 영어 꼬리표
  const TITLE_TAGS = { 'btn-new': 'NEW GAME', 'btn-continue': 'CONTINUE', 'btn-practice': 'PRACTICE', 'btn-book': 'ENDINGS', 'btn-ach': 'TROPHIES', 'btn-import': 'LOAD CODE' };
  Object.entries(TITLE_TAGS).forEach(([id, tag]) => { const b = document.getElementById(id); if (b && !b.querySelector('.ttag')) b.insertAdjacentHTML('afterbegin', `<span class="ttag" aria-hidden="true">${window.pxSpan(tag)}</span>`); });
})();
