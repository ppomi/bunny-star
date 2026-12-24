// ---------- 모바일 세로 = 화면 전체를 90° 돌려 가로처럼 쓴다: 크기·좌표 도우미 ----------
const ROT_MQ = { matches: false }; // 화면 돌리기는 쓰지 않음 (세로 모바일은 가로로 돌려 달라는 안내로 막음)
const isRot = () => ROT_MQ.matches;
const vpW = () => (isRot() ? innerHeight : innerWidth);   // 게임이 보는 화면 가로
const vpH = () => (isRot() ? innerWidth : innerHeight);   // 게임이 보는 화면 세로
function localPoint(cx, cy) { return isRot() ? { x: cy, y: innerWidth - cx } : { x: cx, y: cy }; }
function localRect(el) {
  const r = el.getBoundingClientRect();
  if (!isRot()) return r;
  return { left: r.top, top: innerWidth - r.right, width: r.height, height: r.width, right: r.bottom, bottom: innerWidth - r.left };
}
if (typeof document !== 'undefined') {
  const setRot = () => { const d = document.documentElement.style; d.setProperty('--rot-w', innerWidth + 'px'); d.setProperty('--rot-h', innerHeight + 'px'); };
  setRot(); addEventListener('resize', setRot); if (ROT_MQ.addEventListener) ROT_MQ.addEventListener('change', setRot);
}
// 화면용 데이터: 능력치 표시, 활동 대사, 아이콘, 엔딩 이야기 (규칙은 rules.js)
const STATS = [
  { key: 'vocal', name: '노래', color: '#ff8fab' },
  { key: 'dance', name: '춤', color: '#6fd0f5' },
  { key: 'acting', name: '연기', color: '#ffc94d' },
  { key: 'charm', name: '매력', color: '#c9a3ff' },
];
const CAREER_STATS = [
  { key: 'fame', name: '인기', color: '#ff9a3c' },
  { key: 'intellect', name: '교양', color: '#7fc8a9' },
  { key: 'direct', name: '연출', color: '#9fa8ff' },
  { key: 'biz', name: '사업', color: '#e0b04a' },
];
const ALL_STATS = STATS.concat(CAREER_STATS);
const STAT_NAME = { vocal: '노래', dance: '춤', acting: '연기', charm: '매력', fame: '인기', intellect: '교양', direct: '연출', biz: '사업',
  hp: '체력', hpMax: '최대 체력', stress: '스트레스', money: '당근', fans: '팬' };
// 진행 화면에선 글자 대신 아이콘으로 (능력치 창에서는 아이콘 + 이름)
const STAT_ICON = { vocal: 'mic', dance: 'shoe', acting: 'mask', charm: 'flower', fame: 'star', intellect: 'book', direct: 'megaphone', biz: 'coin',
  hp: 'bolt', hpMax: 'dumbbell', stress: 'moon', money: 'carrot', fans: 'heart' };
function statIco(k) { const n = STAT_NAME[k] || k; return STAT_ICON[k] ? `<img class="si" src="${iconURL(STAT_ICON[k], 3)}" alt="${n}" title="${n}">` : n + ' '; }

const ACT_LINES = {
  vocal: ['고음이 반음 더 올라갔어요!', '호흡이 훨씬 안정됐어요.', '코치가 "오늘 소리 좋다!"래요.', '아쟈아쟈! 고음도 무섭지 않아요!'],
  dance: ['스텝! 스텝! 턴!', '거울 속 내가 꽤 멋져 보여요.', '발끝까지 쭉!', '넘어져도 다시! 아쟈아쟈!'],
  acting: ['인물의 마음을 조금 더 이해했어요.', '눈물 연기 성공!', '이 장면, 이제 어떻게 연기할지 알 것 같아요!', '힘!!!내자! 대사 한 줄 더 외웠어요.'],
  gym: ['후욱 후욱… 한 바퀴 더!', '공연 3시간도 끄떡없을 체력!', '땀이 송골송골.', '힘!!!내자! 스쿼트 열 개 더!'],
  stage: ['막이 내리자 커튼콜 박수가 쏟아졌어요!', '오늘 공연도 무사히 끝!', '객석의 눈빛이 반짝반짝.', '무대 뒤에서 다 같이 외쳤어요. "아쟈아쟈, 파이팅!"'],
  screen: ['"컷! 오케이!" 한 번에 통과!', '카메라 앞은 무대랑 또 달라요.', '광고 촬영장 간식이 맛있었어요.'],
  busk: ['지나가던 사람들이 멈춰 섰어요!', '팬들이 떼창을 해 줬어요!', '기타 케이스에 당근이 쏙.'],
  teach: ['학생들이 눈을 반짝이며 들었어요.', '가르치다 보니 나도 배워요.', '"선생님 최고!" 소리를 들었어요.'],
  assist: ['리허설 동선을 같이 짰어요.', '무대 뒤에서 본 공연은 또 달라요.', '연출가 노트를 몰래 훔쳐봤어요.'],
  side: ['당근 카페 매출이 쑥!', '투자 공부는 어렵지만 재밌어요.', '장부 정리 완료!'],
  study: ['뮤지컬의 역사를 정리했어요.', '논문 한 편을 다 읽었어요.', '작품 분석 노트가 두꺼워졌어요.'],
  stageDoor: ['"오늘 공연 최고였어요!" 편지를 한가득 받았어요.', '추운 데서 기다려 준 팬들에게 핫팩을 나눠 줬어요.', '한 명 한 명 눈 맞추며 하이 파이브 했어요.'],
  fanmeet: ['팬들과 퀴즈 대결! 내 프로필을 나보다 잘 알아요.', '포토타임 줄이 끝이 안 보여요!', '"평생 응원할게요"라는 말에 울컥했어요.'],
  concert: ['응원봉 불빛이 바다처럼 일렁였어요!', '앙코르 떼창에 감동감동.', '나만의 무대, 나만의 객석. 꿈같은 밤!'],
  acro: ['스플릿 점프 성공! 다리가 일자로 쫙!', '공중제비 한 바퀴, 착지까지 완벽!', '스타 점프로 무대를 가득 채웠어요.'],
  english: ['"Hello, Broadway!" 발음이 점점 자연스러워요.', '영어 가사로 한 곡 완창! 아쟈아쟈!', '선생님이 "Wonderful!"이래요.', '영어 대본을 사전 없이 읽었어요.'],
  watch: ['객석에서 숨죽이고 봤어요. 저 장면, 나도 해 보고 싶다!', '커튼콜에서 제일 크게 박수 쳤어요.', '선배 배우의 호흡을 몰래 따라 해 봤어요.', '인터미션에 굿즈까지 샀어요. 이~~야호~~~'],
  broadway: ['타임스스퀘어 전광판 아래에서 깡충! 꿈만 같아요.', '본고장 무대의 쇼스토퍼에 소름이 쫙!', '공연 끝나고 스테이지 도어에서 배우에게 사인을 받았어요.', '"언젠가 여기 설 거야!" 극장 간판 앞에서 다짐했어요.'],
  rest: ['쿨쿨… 좋은 꿈.', '푹 자고 일어났어요.', '이불 속이 최고야.'],
  trip: ['당근밭에서 갓 뽑은 당근을 와작와작!', '밭 주인 할머니가 당근을 한 아름 안겨 줬어요.', '분홍 지붕 오두막에서 낮잠을 잤어요.', '흙냄새 맡으며 마음껏 깡충깡충!'],
};

const ICON_PAL = {
  o: '#4a3047', g: '#cfc6dd', k: '#7b6f8c', G: '#6cc04a', a: '#ff9a3c', y: '#ffd166',
  r: '#e8435a', w: '#fffaf4', s: '#d9d0e6', c: '#a0623c', p: '#ff8fab', b: '#8be9fd', v: '#c9a3ff', d: '#3d4a3a',
};
const ICONS = {
  mic: ['...oooo...', '..oggggo..', '..ogwggo..', '..oggggo..', '...oooo...', '....oo....', '..o.ko.o..', '...oooo...', '....oo....', '..oooooo..'],
  shoe: ['..........', '......oo..', '.....oppo.', '....opppo.', 'ooooopppo.', 'oppppppppo', 'opwpppppppo', '.ooooooooo.'],
  mask: ['.oooooooo.', 'oyyyyyyyyo', 'oyooyyooyo', 'oyyyyyyyyo', 'oyoyyyyoyo', 'oyyooooyyo', '.oyyyyyyo.', '..oooooo..'],
  dumbbell: ['.oo....oo.', 'oggo..oggo', 'oggooooggo', 'oggkkkkggo', 'oggooooggo', 'oggo..oggo', '.oo....oo.'],
  cup: ['..s..s....', '...s..s...', 'oooooooo..', 'owwwwwwooo', 'owccccwo.o', 'owwwwwwooo', '.owwwwo...', '..oooo....'],
  guitar: ['........oo', '.......oko', '......oko.', '..ooooko..', '.oyyyyo...', 'oyyoooyo..', 'oyyoooyo..', 'oyyyyyyo..', '.oyyyyo...', '..oooo....'],
  broom: ['.......oo.', '......oco.', '.....oco..', '....oco...', '..ooooo...', '.oyyyyyo..', 'oyyyyyyyo.', 'oyoyoyoyo.', 'ooooooooo.'],
  moon: ['...ooo....', '..oyyo....', '.oyyo.....', '.oyo...o..', '.oyo..oyo.', '.oyyo..o..', '..oyyoooo.', '...oyyyyo.', '....oooo..'],
  dress: ['..o....o..', '..oo..oo..', '..ovvvvo..', '..ovwvvo..', '...ovvo...', '..ovvvvo..', '.ovvvvvvo.', 'ovvvwvvvvo', 'oooooooooo'],
  balloon: ['..oooo..', '.orrrro.', 'orwrrrro', 'orrrrrro', 'orrrrrro', '.orrrro.', '..oooo..', '...oo...', '....o...', '...o....'],
  globe: ['..oooooo..', '.obbgbbbo.', 'obgggbbbbo', 'obbgggbgbo', 'obbbggbbbo', 'obbbbgggbo', 'obgbbbggbo', '.obbbbbbo.', '..oooooo..'],
  ticket: ['oooooooooo', 'oyyyoyyyyo', '.yryoyrryo', '.yyyoyyyyo', '.yryoyrry.', 'oyyyoyyyyo', 'oooooooooo'],
  plane: ['......oo...', '.....obo...', 'oo..obbo...', 'obooobbooo.', 'obbbbbbbbwo', 'ooooobbooo.', '....obbo...', '....obo....', '.....oo....'],
  calendar: ['oooooooooo', 'orrrrrrrro', 'orwrrrrwro', 'oooooooooo', 'owwwwwwwwo', 'owowowowwo', 'owwwwwwwwo', 'owowowrrwo', 'owwwwwrrwo', 'oooooooooo'],
  trophy: ['oooooooooo', 'oyyyyyyyyo', 'oywyyyyyyo', '.oyyyyyyo.', '..oyyyyo..', '...oyyo...', '....oo....', '...oyyo...', '..oooooo..'],
  carrot: ['.....GG.', '....GGG.', '..ooooG.', '.oaaaao.', 'oaaaao..', 'oaaao...', 'oaao....', '.oo.....'],
  heart: ['.oo.oo.', 'oppopppo', 'opwppppo', 'oppppppo', '.oppppo.', '..oppo..', '...oo...'],
  star: ['....o....', '...oyo...', 'oooyyyooo', 'oyyyyyyyo', '.oyyyyyo.', '.oyyoyyo.', 'oyoo.ooyo', 'oo.....oo'],
  sound: ['...oo.....', '..oko..o..', 'ooooko..o.', 'okkkko.o.o', 'okkkko.o.o', 'ooooko..o.', '..oko..o..', '...oo.....'],
  mute: ['...oo.....', '..oko.....', 'ooooko.r.r', 'okkkko..r.', 'okkkko.r.r', 'ooooko....', '..oko.....', '...oo.....'],
  camera: ['..oooo....', '.okkkko...', 'oooooooooo', 'okkkoookko', 'okkobbokko', 'okkobbokko', 'okkkoookko', 'oooooooooo'],
  board: ['oooooooooo', 'oddddddddo', 'odwwdddddo', 'odddwwwddo', 'oddddddddo', 'oooooooooo', '..o....o..', '.o......o.'],
  megaphone: ['......oo..', '....ooyo..', 'oo.oyyyo..', 'owooyyyyo.', 'owooyyyyo.', 'oo.oyyyo..', '....ooyo..', '......oo..'],
  coin: ['..oooo..', '.oyyyyo.', 'oyyoyyyo', 'oyoyyyyo', 'oyyoyyyo', 'oyyyoyyo', '.oyyyyo.', '..oooo..'],
  book: ['.ooooooo.', 'oppppppwo', 'opwwwwpwo', 'oppppppwo', 'opwwwppwo', 'oppppppwo', 'oppppppwo', '.ooooooo.'],
  acro: ['....oo....', '....oo....', 'oo.oooo.oo', '.oooooooo.', '....oo....', '...oooo...', '..oo..oo..', 'ooo....ooo'],
  cake: ['....Ga....', '...oooo...', '..owwwwo..', '.oppppppo.', '.owwwwwwo.', '.oaaaaaao.', '.owwwwwwo.', '..oooooo..'],
  pill: ['..........', '.oooooooo.', 'oppppwwwwo', 'opwppwwwwo', 'oppppwwwwo', '.oooooooo.', '..........'],
  ginseng: ['.oooooooo.', 'orrrrrrrro', 'oryyyyyyro', 'orrrrrrrro', 'orrwrrwrro', 'orrrrrrrro', 'oryyyyyyro', '.oooooooo.'],
  juice: ['...oo...', '...oo...', '..oaao..', '.oaaaao.', '.owwwwo.', '.oaGaao.', '.oaaaao.', '..oooo..'],
  flower: ['..oo.oo..', '.oppovvo.', '.oppovvo.', '..oooooo.', '...oGo...', '..owGwo..', '..owwwo..', '...ooo...'],
  letter: ['oooooooooo', 'oowwwwwwoo', 'owowwwwowo', 'owwoppowwo', 'owwwppwwwo', 'owwwwwwwwo', 'oooooooooo'],
  bolt: ['....ooo', '...oyyo', '..oyyo.', '.oyyyyo', 'ooooyo.', '..oyo..', '..oo...', '.oo....'],
};
const _iconURL = {};
function iconURL(name, scale = 4) {
  const key = name + scale;
  if (_iconURL[key]) return _iconURL[key];
  const rows = ICONS[name];
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const c = document.createElement('canvas');
  c.width = w * scale; c.height = h * scale;
  const g = c.getContext('2d');
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    g.fillStyle = ICON_PAL[ch]; g.fillRect(i * scale, j * scale, scale, scale);
  }));
  return (_iconURL[key] = c.toDataURL());
}


// ---------- 엔딩 ----------
const ENDINGS = [
  {
    id: 'business', no: 1, title: '새로운 꿈, 사업가', scene: 'end_business',
    hint: '무대 밖에서 더 큰 가능성을 찾았다면…', hint2: '부업·투자를 꾸준히 하면 사업 감각이 자라요.', hint3: '사업 55 이상 + 부업·투자 5번 이상이면 이 길이에요.',
    story: (n, big, s) => big ? [
      `20년 차 어느 봄, ${josa(n, '은', '는')} 조용히 무대를 내려왔어요. 그리고 오래 키워 온 당근 카페를 전국 50개 매장의 브랜드로 키워 냈죠.`,
      '매장마다 작은 무대가 있어서, 꿈꾸는 신인 배우들이 누구나 노래할 수 있어요.',
      '"배우 시절 배운 건 결국 사람을 웃게 하는 법이었어요." 경제 신문 인터뷰의 한 줄이에요.',
    ] : [
      `20년 차 어느 봄, ${josa(n, '은', '는')} 무대를 내려와 작은 당근 카페를 열었어요.`,
      '오후 세 시가 되면 손님들을 위해 한 곡씩 불러요. 박수는 크지 않지만 따뜻해요.',
      `카페 벽에는 아직도 데뷔작${s && s.debut ? ` 〈${s.debut.title}〉` : ''} 포스터가 붙어 있답니다.`,
    ],
  },
  {
    id: 'screen', no: 2, title: '스크린 배우로', scene: 'end_screen',
    hint: '무대 밖 카메라 앞에도 자주 섰다면…', hint2: '방송·광고 촬영과 연기, 인기를 함께 챙겨 보세요.', hint3: '방송 4번 이상 · 연기 65 · 인기 40 · 팬 2,000명 이상이에요.',
    story: (n) => [
      `무대에서 다진 연기력으로 ${josa(n, '은', '는')} 드라마와 영화의 얼굴이 되었어요.`,
      '영화 〈달빛 아래 토끼〉로 영화제 연기상을 받던 날, 수상 소감은 이랬죠. "제 연기의 고향은 무대입니다."',
      '지금도 1년에 한 번은 꼭 뮤지컬 무대에 돌아와요. 그 공연은 늘 1분 만에 매진이에요.',
    ],
  },
  {
    id: 'director', no: 3, title: '무대를 짓는 연출가', scene: 'end_director',
    hint: '무대 뒤에서 더 많은 걸 보았다면…', hint2: '연출부 보조로 무대 뒤를 배워 보세요.', hint3: '연출 40 이상 + 연출부 보조 5번 이상이에요.',
    story: (n) => [
      `배우로 20년, ${josa(n, '은', '는')} 이제 객석 맨 뒤에서 무대 전체를 바라보는 연출가가 되었어요.`,
      '직접 연출한 창작 뮤지컬 〈토끼굴 너머〉가 개막 첫 주에 전 회차 매진!',
      '"배우의 마음을 아는 연출가." 배우들이 가장 함께하고 싶은 연출가 1위래요.',
    ],
  },
  {
    id: 'professor', no: 4, title: '뮤지컬학과 교수', scene: 'end_professor',
    hint: '배우면서 가르치는 일도 게을리하지 않았다면…', hint2: '특강 강사와 대학원 공부로 교양을 쌓아 보세요.', hint3: '교양 45 이상 + 특강 7번 이상이에요.',
    story: (n) => [
      `${josa(n, '은', '는')} 모교 뮤지컬학과의 교수가 되었어요.`,
      '첫 수업 날, 칠판에 이렇게 썼어요. "무대는 거짓말을 못 한다."',
      `해마다 졸업 공연이 끝나면, 무대 위 제자들이 객석의 ${n}에게 제일 먼저 인사해요.`,
    ],
  },
  {
    id: 'veteran', no: 5, title: '무대의 터줏대감', scene: 'end_veteran',
    hint: '누구보다 많은 무대에 섰다면…', hint2: '작품을 쉬지 않고 이어 가면 닿는 길이에요.', hint3: '무대 38회 이상 + 노래·춤·연기 평균 55 이상이에요.',
    story: (n, _, s) => [
      `20년 동안 ${s ? s.counts.stage + '번' : '수없이'} 무대에 선 ${n}. 주인공은 아니어도 이 바닥에서 모르는 사람이 없어요.`,
      '신인들은 무대 뒤에서 늘 묻죠. "선배님, 이 장면은 어떻게 해요?"',
      `관객 게시판엔 오늘도 같은 글이 올라와요. "${n} 나오는 날로 예매했어요."`,
    ],
  },
  {
    id: 'star', no: 6, title: '뮤지컬 스타', scene: 'end_star', true: true,
    hint: '간판 스타 자리에 올라, 수많은 팬과 함께라면…', hint2: '배역 등급을 끝까지 올리고 팬을 아주 많이 모아야 해요.', hint3: '간판 스타 등급 + 인기 60 + 팬 7만 6천 명 이상이에요.',
    story: (n, _, s) => [
      `데뷔 20주년. ${josa(n, '은', '는')} ${s && s.debut ? `데뷔작 〈${s.debut.title}〉의 주인공으로` : '가장 큰 극장의 주인공으로'} 무대 한가운데 섰어요.`,
      `20년 전 ${s && s.debut ? `${josa(s.debut.role, '으로', '로')} 처음 무대에 섰을 때` : '처음 무대에 섰을 때'} 꿈꾸던 바로 그 자리. 마지막 넘버가 끝나자 삼천 명의 관객이 한꺼번에 일어났어요.`,
      `커튼콜은 열 번이나 이어졌어요. 객석을 가득 메운 ${s ? fmtFans(s.fans) + '명의 ' : ''}팬들이 외쳐요. 뮤지컬 스타, ${n}!`,
    ],
  },
  {
    id: 'troupe', no: 7, title: '비비와 우리 극단', scene: 'end_troupe', hidden: true,
    hint: '히든 · 비비의 꿈을 끝까지 함께했다면…', hint2: '비비와 자주 대화하고, 비비의 꿈 이야기에 함께해 보세요.', hint3: '13년차 극단 이야기를 함께하고, 비비 호감도 7 · 연출 25 이상이에요.',
    story: (n) => [
      `데뷔 20주년, ${josa(n, '은', '는')} 대극장 대신 골목 끝 작은 소극장에 섰어요. 간판에는 〈극단 당근노트〉.`,
      '객석 맨 뒤에는 안경을 쓴 연출가 비비가 앉아 있어요. 막이 내리자, 비비가 처음으로 계산 없이 박수를 쳤어요.',
      `"무대는 계산이라고 했지. 근데 네가 서면 늘 계산이 틀려. 그래서 좋아." — 비비가 ${n}에게`,
    ],
  },
  {
    id: 'duo', no: 8, title: '라라와 듀오 콘서트', scene: 'end_duo', hidden: true,
    hint: '히든 · 라이벌과 서로를 인정했다면…', hint2: '라라를 외면하지 말고, 함께 노래하거나 겨뤄 보세요.', hint3: '15년차 라라의 제안을 받고, 듀엣이나 승부 2번 이상 · 팬 8,000명 이상이에요.',
    story: (n) => [
      `20주년 기념 공연의 제목은 〈${n} & 라라〉. 20년 동안 서로를 이기려고 달려온 두 토끼가 한 무대에 섰어요.`,
      `첫 소절은 라라, 다음 소절은 ${n}. 마지막 넘버에서 두 목소리가 겹치자 객석에서 울음소리가 터졌어요.`,
      `앙코르가 끝나고 라라가 마이크를 내렸어요. "다음 20년도 라이벌 해 줄 거지?" ${josa(n, '은', '는')} 웃으며 고개를 끄덕였어요.`,
    ],
  },
  {
    id: 'broadway', no: 9, title: '브로드웨이 뮤지컬스타', scene: 'end_broadway', hidden: true, true: true,
    hint: '히든 · 바다 건너 본고장 무대를 꿈꾸며 준비했다면…', hint2: '자기계발의 브로드웨이 견학과 레슨의 영어가 열쇠예요.', hint3: '견학 2번 · 영어 레슨 8번 · 노래·춤·연기 평균 62 · 주연급 · 팬 8,000명 이상이에요.',
    story: (n) => [
      `데뷔 20주년, ${josa(n, '은', '는')} 뉴욕 브로드웨이 극장 간판에 이름을 올렸어요. 영어 대사도, 가사도 이제는 술술.`,
      '첫 공연 커튼콜. 객석이 모두 일어나 박수를 쳤어요. "Bravo!" 소리가 극장을 가득 채웠어요.',
      `한국에서 온 팬들이 든 현수막에는 이렇게 적혀 있었어요. "아쟈아쟈, ${n}! 세계가 당신의 무대예요."`,
    ],
  },
];
const ENDING_BY_ID = Object.fromEntries(ENDINGS.map((e) => [e.id, e]));

// 팬레터 (t = 출연 중인 작품 제목, 없으면 null)
const FAN_LETTERS = [
  (n, t) => [`${n} 배우님, ${t ? `〈${t}〉` : '이번 공연'} 준비하느라 많이 힘드시죠? 밥은 꼭 챙겨 드세요! 당근도요!`, '걱정 많은 팬'],
  (n) => [`회사에서 힘든 날이면 ${n} 배우님 노래를 들어요. 배우님 덕분에 버티고 있어요. 그러니까 배우님도 아프지 마세요.`, '야근하는 토끼'],
  (n) => [`${n} 님, 오늘도 반짝반짝 빛나 주셔서 고마워요. 내일도 모레도 쭉 응원할게요! 뿅!`, '응원봉 든 토끼'],
  (n) => [`실수해도 괜찮아요. 넘어져도 괜찮아요. ${n} 님은 다시 깡충 일어나는 토끼니까요!`, '늘 같은 마음으로'],
  (n) => [`당근밭에서 키운 당근으로 케이크 구웠어요. 맛없으면 버리셔도 돼요… 아니 그래도 한 입만 드셔 주세요!`, '당근밭 사는 팬'],
  (n) => [`요즘 날씨가 쌀쌀해요. ${n} 님 목 감기 조심하세요! 따뜻한 당근차 한 잔 보내요 ♨`, '목도리 뜨는 팬'],
  (n) => [`${n} 님! 저도 커서 뮤지컬 배우 될 거예요! 그때까지 건강하게 노래해 주세요!!`, '초등학생 토끼 팬 올림'],
  (n) => [`${n} 님의 노래는 제 마음의 비타민이에요. 하루 한 곡씩 꼭꼭 챙겨 먹고 있어요♪`, '비타민 충전 완료'],
  (n, t) => [`${t ? `〈${t}〉` : '이번 작품'} 연습하느라 잠 못 자는 건 아니죠? 푹 자야 귀도 쫑긋 서요!`, '잠꾸러기 팬'],
  (n) => [`무대 위 ${n} 님을 보면 저도 내일을 열심히 살고 싶어져요. 고마워요, 진심으로.`, '익명의 관객'],
  (n) => [`힘든 일 있으면 혼자 끙끙 앓지 말아요. 여기 ${n} 님 편이 아주아주 많아요! 하나, 둘, … 셀 수가 없어요!`, '편들어 주는 토끼'],
  (n) => [`${n} 님이 웃으면 저도 웃게 돼요. 그러니까 오늘도 많이 웃기로 약속해요! 새끼손가락 걸었어요 ☆`, '약속하는 팬'],
  (n) => [`꿈을 향해 깡충깡충 뛰어가는 ${n} 님, 정말 멋져요. 천천히 가도 괜찮아요. 저는 계속 기다릴게요.`, '느긋한 거북이 팬'],
  (n) => [`네잎클로버 찾아서 넣었어요🍀 ${n} 님한테 좋은 일만 가득하기를!`, '행운 배달부'],
  (n) => [`오늘도 수고 많았어요, ${n} 님. 따뜻한 물로 씻고 이불 속에 쏙 들어가서 푹 쉬어요. 토닥토닥.`, '토닥토닥 팬'],
  (n) => [`${n} 님 화이팅! 아자아자! 귀 쫑긋! 꼬리 살랑! 오늘도 최고예요!`, '꼬리 흔드는 팬'],
];


// 장르 → 무대 테마·의상
function showTheme(x) {
  const g = x.genre;
  if (/스릴러|미스터리|고딕|심리극|블랙 코미디/.test(g)) return 'noir';
  if (/사극/.test(g)) return 'gat';
  if (/역사|시대극/.test(g)) return 'crown';
  if (/대서사|혁명|전쟁/.test(g)) return 'epic';
  if (/코미디|쇼|주크박스|재즈/.test(g)) return 'show';
  if (/로맨/.test(g)) return 'romance';
  if (/판타지|동화|댄스|발레/.test(g)) return 'fantasy';
  return 'drama';
}
const THEME_COSTUME = { noir: 'cape', gat: 'gat', crown: 'crown', epic: 'beret', show: 'tophat', romance: 'rose', fantasy: 'tiara', drama: 'scarf' };
