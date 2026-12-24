// 출연작 도감: 모든 회차에 걸쳐, 출연한 작품과 가장 높은 배역을 기록
const ShowDex = (() => {
  const KEY = 'bunnystar-shows-v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  // run = { name, i, role, from, date } : 출연 한 번의 기록 (최근 8번까지)
  function add(id, role, year, run) {
    const d = load(), r = d[id] || { n: 0, role: -1, year };
    r.n++; r.role = Math.max(r.role, role); if (run) r.runs = (r.runs || []).concat(run).slice(-8); d[id] = r;
    save(d);
  }
  // 막공 때: 그 출연 기록에 끝난 시기와 있었던 일을 채운다
  function finish(id, name, info) {
    const d = load(), r = d[id]; if (!r || !r.runs) return null;
    const run = r.runs.slice().reverse().find((x) => x.name === name && !x.to); if (!run) return null;
    Object.assign(run, info); save(d); return run;
  }
  function openRun(id, name) { const r = load()[id]; return r && r.runs ? r.runs.slice().reverse().find((x) => x.name === name && !x.to) : null; }
  return { load, add, finish, openRun, count: () => Object.keys(load()).length };
})();
// 업적 도감: 모든 회차에 걸쳐 쌓인다 (브라우저 저장)
const Ach = (() => {
  const KEY = 'bunnystar-ach-v1';
  // c = 회차를 넘는 누적 카운터, e = 엔딩 기록
  const LIST = [
    { id: 'lead', icon: 'mask', name: '첫 주연', desc: '주연 이상 배역으로 캐스팅되기', tip: '조연이 되면 소극장 작품에서, 주연 등급이 되면 어느 작품에서든 주연 제안이 와요. 했던 작품을 다시 하면 배역이 한 단계 올라가요.', test: (s) => s.contracts.some((k) => k.role >= 2) || (s.log || []).some((l) => /주연|타이틀롤/.test(l.x) && l.t === 'show') },
    { id: 'titlerole', icon: 'star', name: '이름이 곧 제목', desc: '타이틀롤로 캐스팅되기', tip: '간판급 실력과 인기가 쌓이면 타이틀롤 제안이 와요.', test: (s) => s.contracts.some((k) => k.role >= 3) || (s.log || []).some((l) => /타이틀롤/.test(l.x)) },
    { id: 'triple', icon: 'bolt', name: '세 작품 동시 출연', desc: '3작품 겹치기 해내기', prog: (s) => [s.contracts.length, 3, '동시 출연 작품'], tip: '체력이 넉넉할 때 작품 제안을 여러 개 받아 보세요.', test: (s) => s.contracts.length >= 3 },
    { id: 'rank3', icon: 'star', name: '간판 스타', desc: '간판 스타 등급 달성', prog: (s) => [s.rank, 3, '배역 등급'], tip: '하반기 끝 오디션에서 노래·춤·연기 평균, 인기, 무대 경력, 매력, 팬 수 조건을 채우면 올라가요. 모자란 건 비비가 알려 줘요.', test: (s) => s.rank >= 3 },
    { id: 'award1', icon: 'star', name: '첫 트로피', desc: '연말 어워즈에서 첫 수상', prog: (s) => [s.counts.awards, 1, '이번 회차 수상'], tip: '연말 어워즈 전에 공연을 많이 하고 실력을 올려 두세요.', test: (s) => s.counts.awards >= 1 },
    { id: 'award5', icon: 'star', name: '트로피 진열장', desc: '한 회차에 트로피 4개', prog: (s) => [s.counts.awards, 4, '이번 회차 수상'], tip: '실력과 인기를 둘 다 높게 유지해야 해요.', test: (s) => s.counts.awards >= 4 },
    { id: 'fans10k', icon: 'heart', name: '팬 1만 명', desc: '팬 1만 명 모으기', prog: (s) => [s.fans, 10000, '팬'], tip: '팬미팅·방송·큰 극장 공연이 팬을 많이 모아요.', test: (s) => s.fans >= 10000 },
    { id: 'fans100k', icon: 'heart', name: '국민 배우', desc: '팬 10만 명 모으기', prog: (s) => [s.fans, 100000, '팬'], tip: '방송과 콘서트, 큰 작품의 주연이 지름길이에요.', test: (s) => s.fans >= 100000 },
    { id: 'concert', icon: 'mic', name: '나만의 객석', desc: '첫 단독 콘서트 열기', prog: (s) => [s.counts.concerts || 0, 1, '단독 콘서트'], tip: '팬 3,000명 · 노래 50이 되면 스케줄의 팬 활동에서 단독 콘서트를 열 수 있어요.', test: (s) => (s.counts.concerts || 0) >= 1 },
    { id: 'stage60', icon: 'shoe', name: '무대가 집', desc: '한 회차에 무대 60회', prog: (s) => [s.counts.stage, 60, '이번 회차 무대'], tip: '공연 스케줄을 쉬지 않고 이어 가 보세요.', test: (s) => s.counts.stage >= 60 },
    { id: 'letters', icon: 'letter', name: '편지함이 넘쳐요', desc: '팬레터 30통 받기', prog: (s) => [s.counts.letters || 0, 30, '받은 팬레터'], tip: '공연과 팬미팅을 하면 팬레터가 도착해요. 상으로 하트 우편 가방이 생겨요.', test: (s) => (s.counts.letters || 0) >= 30 },
    { id: 'rival5', icon: 'shoe', name: '라이벌 킬러', desc: '라라와의 승부에서 5번 이기기', prog: (s) => [(s.flags && s.flags.rivalWins) || 0, 5, '라라에게 이긴 횟수'], tip: '2년차부터 라라가 가끔 커튼콜 내기를 걸어 와요. 실력과 인기가 높을수록 이기기 쉬워요.', test: (s) => ((s.flags && s.flags.rivalWins) || 0) >= 5 },
    { id: 'ttokki', icon: 'cup', name: '비비의 절친', desc: '비비 호감도 최대로', prog: (s) => [(s.ttokki && s.ttokki.aff) || 0, 10, '비비 호감도'], tip: '비비와 자주 대화하고 조언을 따라 보세요. 상으로 비비네 실험 가운이 생겨요.', test: (s) => (s.ttokki && s.ttokki.aff) >= 10 },
    { id: 'room', icon: 'balloon', name: '인테리어 장인', desc: '소품 8개 갖기', prog: (s) => [s.room ? Object.keys(s.room.owned || {}).filter((k) => k.endsWith('@on')).length : 0, 8, '모은 소품'], tip: '당근으로 방 꾸미기 상점의 소품을 8개 사 보세요.', test: (s) => s.room && Object.keys(s.room.owned || {}).filter((k) => k.endsWith('@on')).length >= 8 },
    { id: 'season4', icon: 'balloon', name: '사계절 창가', desc: '계절 한정 창가 장식 4종 모두 갖기', prog: (s) => [s.room && s.room.owned ? ['sakura', 'chime', 'maple', 'snow'].filter((k) => s.room.owned[k + '@sdeco']).length : 0, 4, '모은 창가 장식'], tip: '계절마다 꾸미기 상점에서 그 계절에만 파는 창가 장식을 사 보세요. 상으로 사계절 화관이 생겨요.', test: (s) => !!(s.room && s.room.owned && ['sakura', 'chime', 'maple', 'snow'].every((k) => s.room.owned[k + '@sdeco'])) },
    { id: 'mochaBff', icon: 'balloon', name: '옆집 단짝', desc: '옆집 모카와 단짝 되기 (호감도 10)', prog: (s) => [Math.min(10, (s.flags && s.flags.mocha) || 0), 10, '모카 호감도'], tip: '모카가 놀러 오면 답례를 골라 보세요. 모카가 흥얼거리거나 배고파하는 모습이 힌트예요.', test: (s) => ((s.flags && s.flags.mocha) || 0) >= 10 },
    { id: 'wardrobe', icon: 'mask', name: '의상 수집가', desc: '공연 의상 8벌 모두 모으기', prog: (s) => [s.wardrobe ? Object.keys(s.wardrobe).length : 0, 8, '모은 의상'], tip: '여러 장르의 작품에 출연하면 의상이 모여요.', test: (s) => s.wardrobe && Object.keys(s.wardrobe).length >= 8 },
    { id: 'miniS', icon: 'acro', name: '미니게임 고수', desc: '미니게임 S등급 10번 (모든 회차 합계)', prog: (s, c) => [c.miniS || 0, 10, 'S등급 (모든 회차)', true], tip: '연습 메뉴에서 미니게임을 반복해 보세요.', test: (s, c) => (c.miniS || 0) >= 10 },
    { id: 'miniAll', icon: 'acro', name: '연습벌레', desc: '모든 미니게임에서 S등급 받아 보기 (연습 포함)', prog: () => { const b = typeof MiniGames !== 'undefined' ? MiniGames.best() : {}, L = typeof MiniGames !== 'undefined' ? MiniGames.INFO : []; return [L.filter((m) => b[m.id] && b[m.id].g === 'S').length, L.length, 'S등급 받은 미니게임', true]; }, tip: '미니게임 연습 목록에서 아직 S가 아닌 게임을 골라 도전해 보세요. 상으로 연습벌레 땀밴드와 수건이 생겨요.', test: () => typeof MiniGames !== 'undefined' && MiniGames.INFO.every((m) => { const b = MiniGames.best()[m.id]; return b && b.g === 'S'; }) },
    { id: 'wish10', icon: 'moon', name: '별을 세는 토끼', desc: '별똥별에 소원 10번 빌기 (모든 회차 합계)', prog: (s, c) => [c.wish || 0, 10, '빈 소원 (모든 회차)', true], tip: '밤인 반기에 방 창가에서 기다리다 별똥별이 지나가면 소원을 빌어요. 상으로 별무늬 잠옷이 생겨요.', test: (s, c) => (c.wish || 0) >= 10 },
    { id: 'healthy', icon: 'moon', name: '건강이 최고', desc: '한 번도 쓰러지거나 땡땡이치지 않고 20년', tip: '체력과 스트레스를 잘 관리하며 20년을 버텨 보세요.', test: (s, c, end) => end && !(s.flags && s.flags.trouble) },
    { id: 'dex10', icon: 'ticket', name: '무대 여행자', desc: '서로 다른 작품 10편 출연 (모든 회차)', prog: (s, c) => [ShowDex.count(), 10, '출연 작품', true], tip: '여러 작품 제안을 골고루 받아 보세요. 출연작 도감에 쌓여요.', test: () => ShowDex.count() >= 10 },
    { id: 'dex30', icon: 'ticket', name: '레퍼토리 부자', desc: '서로 다른 작품 30편 출연 (모든 회차)', prog: (s, c) => [ShowDex.count(), 30, '출연 작품', true], tip: '회차를 거듭하며 안 해 본 작품에 도전해 보세요.', test: () => ShowDex.count() >= 30 },
    { id: 'rep', icon: 'star', name: '나의 대표작', desc: '같은 작품에 3번 출연해 대표작 만들기', prog: (s) => [Math.max(0, ...Object.values(s.played || {}).map((p) => p.n)), 3, '한 작품 최다 출연'], tip: '했던 작품이 다시 제안되면 받아 보세요. 재연마다 배역이 올라가요.', test: (s) => Object.values(s.played || {}).some((p) => p.n >= 3) },
    { id: 'allend', icon: 'book', name: '모든 길을 걸어 본 토끼', desc: '엔딩 6개 보기', prog: (s, c, e) => [Object.keys(e || {}).length, 6, '본 엔딩', true], tip: '엔딩 도감의 힌트를 참고해 다른 길을 걸어 보세요. 상으로 엔딩 도감 책과 깃펜이 생겨요.', test: (s, c, end, e) => e && Object.keys(e).length >= 6 },
  ];
  // 어디서 달성했는지: 그 순간의 작품·이벤트를 한 줄로 (토끼 이름 · 연차 · 계기)
  function where(a, s, c, opts) {
    if (!s || !s.contracts) return '';
    const title = (id) => { const x = typeof SHOW_BY_ID !== 'undefined' && SHOW_BY_ID[id]; return x ? `〈${x.title}〉` : ''; };
    const role = (k) => (typeof ROLES !== 'undefined' && ROLES[k.role] ? ROLES[k.role].name : '');
    const lastLog = (re, t) => { const L = (s.log || []).filter((l) => (!t || l.t === t) && (!re || re.test(l.x))); return L.length ? L[L.length - 1].x : ''; };
    const best = (min) => s.contracts.filter((k) => k.role >= min).sort((x, y) => y.role - x.role)[0];
    let why = '';
    switch (a.id) {
      case 'lead': { const k = best(2); why = k ? `${title(k.id)} ${role(k)} 캐스팅` : lastLog(/주연|타이틀롤/, 'show'); break; }
      case 'titlerole': { const k = best(3); why = k ? `${title(k.id)} 타이틀롤 캐스팅` : lastLog(/타이틀롤/); break; }
      case 'triple': why = s.contracts.map((k) => title(k.id)).join(' · ') + ' 동시 출연'; break;
      case 'rank3': why = lastLog(null, 'rank') || '간판 스타 승급'; break;
      case 'award1': case 'award5': why = lastLog(null, 'award') || '연말 어워즈 수상'; break;
      case 'concert': why = lastLog(null, 'concert') || '첫 단독 콘서트'; break;
      case 'fans10k': case 'fans100k': why = lastLog(null, 'fans') || `팬 ${Number(s.fans).toLocaleString()}명 돌파`; break;
      case 'rival5': why = lastLog(null, 'rival') || '라라와의 승부'; break;
      case 'ttokki': why = '비비와의 대화'; break;
      case 'letters': why = lastLog(null, 'letter') || '팬레터 30통째'; break;
      case 'rep': { const top = Object.entries(s.played || {}).sort((x, y) => y[1].n - x[1].n)[0]; why = top ? `${title(top[0])} ${top[1].n}번째 출연` : ''; break; }
      case 'dex10': case 'dex30': { const k = s.contracts[s.contracts.length - 1]; why = k ? `${title(k.id)} 출연` : ''; break; }
      case 'healthy': case 'allend': why = lastLog(null, 'end') || '엔딩'; break;
      case 'miniS': why = '미니게임 S등급'; break;
      default: { const k = s.contracts[0]; why = lastLog(null, null) || (k ? `${title(k.id)} 공연 중` : ''); }
    }
    let when = '';
    try { const cal = calendar(Math.min(s.idx || 0, TOTAL_TURNS - 1)); when = `데뷔 ${cal.year}년차 ${SEASONS[cal.season]}`; } catch (e) {}
    return [s.name, when, why].filter(Boolean).join(' · ');
  }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { got: {}, c: {} }; } catch (e) { return { got: {}, c: {} }; } }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  // 새로 달성한 업적 목록을 돌려준다
  function check(s, opts = {}) {
    const d = load(), fresh = [];
    for (const a of LIST) {
      if (d.got[a.id]) continue;
      let ok = false;
      try { ok = !!a.test(s || { contracts: [], counts: {}, flags: {} }, d.c, opts.end, opts.endings); } catch (e) {}
      if (ok) { const t = new Date(); d.got[a.id] = `${t.getFullYear()}.${t.getMonth() + 1}.${t.getDate()}`; d.at = d.at || {}; try { d.at[a.id] = where(a, s, d.c, opts); } catch (e) {} fresh.push(a); }
    }
    if (fresh.length) store(d);
    return fresh;
  }
  function bump(name, n = 1) { const d = load(); d.c[name] = (d.c[name] || 0) + n; store(d); }
  return { LIST, load, check, bump };
})();
