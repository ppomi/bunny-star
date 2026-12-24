// 게임 규칙 (화면 코드 없음) — 브라우저와 시뮬레이터(Node)가 같이 쓴다.
// 데뷔 1년차 뮤지컬 배우 토끼의 20년: 1년 = 상반기·하반기 2턴, 턴마다 스케줄 3칸 → 총 40턴
// 한 칸은 약 2개월치 활동이라, 칸당 성장·수입·비용은 TURN_K배로 계산한다.

const TOTAL_YEARS = 20;
const TURNS_PER_YEAR = 2;
const TOTAL_TURNS = TOTAL_YEARS * TURNS_PER_YEAR;
const TURN_K = 2;                            // 한 칸 = 2개월치
const SEASONS = ['상반기', '하반기'];
const SEASON_MONTH = [4, 10];                // 방 창밖 풍경용 (봄, 가을)
const SLOT_NAMES = ['초반', '중반', '후반'];
const STAT_CAP = 100;
const TALENTS = ['vocal', 'dance', 'acting', 'charm'];
const STAT_KEYS = ['vocal', 'dance', 'acting', 'charm', 'fame', 'intellect', 'direct', 'biz'];

// 배역 등급: 공연 출연 수입·인기가 등급에 따라 달라진다
const RANKS = [
  { name: '앙상블', pay: [35, 50], fame: [1, 3] },
  { name: '조연', pay: [70, 95], fame: [2, 3] },
  { name: '주연', pay: [130, 170], fame: [3, 5] },
  { name: '간판 스타', pay: [220, 280], fame: [4, 6] },
];
// 다음 등급 오디션 조건 (avg = 노래·춤·연기 평균)
const RANK_REQ = [null,
  { avg: 36, fame: 10, stage: 2, fans: 100 },
  { avg: 55, fame: 40, stage: 7, fans: 1500 },
  { avg: 70, fame: 72, stage: 22, charm: 52, fans: 15000 },
];
// 엔딩 판정 수치 (시뮬레이션으로 맞춤: 스타 ≈ 10%)
const ENDING_RULE = { broadway: { trips: 2, english: 8, skill: 62, fans: 8000 }, starFans: 76000, screenFans: 2000, starFame: 60, prof: [45, 7], director: [40, 5], screen: [4, 65, 40], veteran: [38, 55], business: [55, 5] };

function josa(word, a, b) { // 받침 있으면 a, 없으면 b
  const c = word.charCodeAt(word.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return word + b;
  const jong = (c - 0xac00) % 28;
  if (a === '으로' && jong === 8) return word + b; // ㄹ 받침 뒤엔 '로' (앙상블로)
  return word + (jong ? a : b);
}
const pickR = (arr, rnd = Math.random) => arr[Math.floor(rnd() * arr.length)];
const randR = (a, b, rnd = Math.random) => a + Math.floor(rnd() * (b - a + 1));

function calendar(idx) { return { year: Math.floor(idx / TURNS_PER_YEAR) + 1, season: idx % TURNS_PER_YEAR }; }
function avg3(s) { return Math.round((s.stats.vocal + s.stats.dance + s.stats.acting) / 3); }

function newState(name) {
  return {
    v: 4, name, idx: 0, money: 200, hp: 70, hpMax: 70, stress: 5, rank: 0, fans: 30,
    stats: { vocal: 22, dance: 20, acting: 18, charm: 15, fame: 5, intellect: 5, direct: 0, biz: 0 },
    counts: { stage: 0, screen: 0, teach: 0, assist: 0, side: 0, english: 0, broadway: 0, watch: 0, awards: 0, yearStage: 0, mistakes: 0, fanEvents: 0, concerts: 0, shows: 0, gifts: 0, letters: 0 },
    contracts: [],             // 출연 중인 작품 { id, role, left, total }
    offers: [], offerIdx: -1,  // 이번 계절 작품 제안
    fanHeat: { stageDoor: 0, fanmeet: 0, concert: 0 }, // 팬 활동을 자주 하면 쌓이는 '식상함'
    seasonFan: false,
    flags: {},
    rival: { name: '라라', rank: 0, fame: 6, fans: 40, awards: 0 }, // 같은 해 데뷔한 라이벌
  };
}

// ---------- 스케줄 활동 ----------
// fx: [최소, 최대] 무작위 / 숫자 = 고정 / 'pay' = 배역 등급 출연료 / 'rankFame' = 등급별 인기 / 'busk' = 거리 공연 수입
const ACTIVITIES = [
  { id: 'vocal', cat: 'lesson', name: '보컬 트레이닝', icon: 'mic', cost: 30, scene: 'vocal',
    fx: { vocal: [4, 7], hp: -8, stress: [6, 9] }, desc: '고음과 호흡을 다듬어요' },
  { id: 'dance', cat: 'lesson', name: '댄스 클래스', icon: 'shoe', cost: 30, scene: 'dance',
    fx: { dance: [4, 7], hp: -12, stress: [6, 9] }, desc: '탭댄스부터 재즈까지' },
  { id: 'acting', cat: 'lesson', name: '연기 워크숍', icon: 'mask', cost: 35, scene: 'acting',
    fx: { acting: [4, 7], charm: [0, 1], hp: -6, stress: [7, 10] }, desc: '배역 분석과 장면 연습' },
  { id: 'gym', cat: 'lesson', name: '체력 관리', icon: 'dumbbell', cost: 0, scene: 'gym',
    fx: { hpMax: [2, 4], dance: [0, 1], hp: -14, stress: [3, 6] }, desc: '공연을 버틸 체력 만들기' },
  { id: 'english', cat: 'lesson', name: '영어 레슨', icon: 'globe', cost: 30, scene: 'classroom', count: 'english',
    fx: { intellect: [2, 4], charm: [0, 1], vocal: [0, 1], hp: -5, stress: [5, 8] }, desc: '영어 대사·가사 발음 연습' },

  { id: 'screen', cat: 'work', name: '방송·광고 촬영', icon: 'camera', cost: 0, scene: 'shoot', count: 'screen',
    fx: { money: [60, 90], fame: [1, 3], acting: [0, 2], charm: [1, 2], hp: -10, stress: [6, 9] }, desc: '카메라 앞 연기도 경험' },
  { id: 'busk', cat: 'work', name: '거리 공연', icon: 'guitar', cost: 0, scene: 'busk',
    fx: { money: 'busk', vocal: [1, 3], fame: [1, 3], hp: -8, stress: [3, 6] }, desc: '팬들과 가까이서 노래해요' },
  { id: 'teach', cat: 'work', name: '특강 강사', icon: 'board', cost: 0, scene: 'classroom', count: 'teach',
    fx: { money: [30, 45], intellect: [2, 4], charm: [0, 1], hp: -6, stress: [4, 7] }, desc: '후배들에게 노하우 전수' },
  { id: 'assist', cat: 'work', name: '연출부 보조', icon: 'megaphone', cost: 0, scene: 'director', count: 'assist',
    fx: { money: [15, 25], direct: [3, 5], acting: [0, 1], hp: -8, stress: [6, 9] }, desc: '무대 뒤에서 연출을 배워요' },
  { id: 'side', cat: 'work', name: '부업·투자', icon: 'coin', cost: 0, scene: 'cafe', count: 'side',
    fx: { money: [-30, 90], biz: [3, 5], hp: -4, stress: [4, 8] }, desc: '당근 카페 운영, 투자 공부' },

  // 팬 활동: 팬 수가 늘어나는 활동. 자주 하면 효과가 줄어든다 (fanHeat)
  { id: 'stageDoor', cat: 'fan', name: '퇴근길', icon: 'heart', cost: 0, scene: 'stagedoor', fan: 90,
    need: (s) => s.contracts.length > 0, needText: '작품에 출연 중일 때만',
    fx: { charm: [0, 1], hp: -5, stress: [1, 3] }, desc: '공연 끝나고 기다린 팬들과 인사' },
  { id: 'fanmeet', cat: 'fan', name: '팬미팅', icon: 'camera', cost: 80, scene: 'fanmeet', fan: 350, ticket: 0.03,
    need: (s) => s.fans >= 300, needText: '팬 300명부터',
    fx: { charm: [1, 2], hp: -10, stress: [3, 6] }, desc: '팬들과 게임하고 사진 찍는 시간' },
  { id: 'concert', cat: 'fan', name: '단독 콘서트', icon: 'star', cost: 300, scene: 'concert', fan: 2200, ticket: 0.05,
    need: (s) => s.fans >= 3000 && s.stats.vocal >= 50, needText: '팬 3,000명 · 노래 50부터',
    fx: { vocal: [1, 3], fame: [2, 4], hp: -24, stress: [8, 12] }, desc: '나만의 무대, 나만의 객석' },

  { id: 'study', cat: 'rest', name: '대학원 공부', icon: 'book', cost: 40, scene: 'classroom',
    fx: { intellect: [4, 6], direct: [0, 2], hp: -6, stress: [6, 9] }, desc: '뮤지컬 이론과 역사 공부' },
  { id: 'acro', cat: 'lesson', name: '아크로바틱 수업', icon: 'acro', cost: 40, scene: 'acro',
    fx: { dance: [3, 5], hpMax: [1, 2], charm: [0, 1], hp: -14, stress: [5, 8] }, desc: '스플릿 점프, 공중제비 배우기' },
  { id: 'watch', cat: 'rest', name: '공연 보러 가기', icon: 'ticket', cost: 40, scene: 'pro_theater', count: 'watch',
    fx: { acting: [1, 3], vocal: [1, 2], hp: -3, stress: [-12, -8] }, desc: '객석에서 보는 무대는 최고의 수업' },
  { id: 'broadway', cat: 'rest', name: '브로드웨이 견학', icon: 'plane', cost: 140, scene: 'broadway', count: 'broadway',
    need: (s) => s.idx >= 4, needText: '데뷔 3년차부터',
    fx: { acting: [2, 4], vocal: [2, 4], dance: [1, 3], intellect: [1, 2], hp: -14, stress: [-14, -8] }, desc: '뉴욕 브로드웨이에서 본고장 무대 보기' },
  { id: 'rest', cat: 'rest', name: '푹 쉬기', icon: 'moon', cost: 0, scene: 'rest',
    fx: { hp: 30, stress: [-18, -12] }, desc: '체력 회복, 스트레스 감소' },
  { id: 'trip', cat: 'rest', name: '당근밭 여행', icon: 'carrot', cost: 40, scene: 'carrotfield',
    fx: { hp: 10, stress: [-35, -25], charm: [1, 3] }, desc: '시골 당근밭에서 힐링' },
];
// 한 칸 = 2개월치: 성장·수입 범위와 비용을 TURN_K배로 (체력·스트레스는 한 번의 활동 기준 그대로)
for (const a of ACTIVITIES) {
  for (const [k, v] of Object.entries(a.fx)) {
    // 인기(fame)는 '지금의 화제성'이라 누적 배율을 주지 않는다
    if (Array.isArray(v) && k !== 'fame' && (STAT_KEYS.includes(k) || k === 'money' || k === 'hpMax')) a.fx[k] = v.map((x) => x * TURN_K);
  }
  a.cost *= TURN_K;
  if (a.fan) a.fan *= TURN_K;
}
const ACT_BY_ID = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]));
const CAT_NAMES = { lesson: '레슨', work: '일', fan: '팬 활동', rest: '자기계발·휴식' };

// ---------- 작품 ----------
// 실제 명작을 살짝 비튼 제목들. w = 이 작품에서 중요한 재능 비율, hp = 공연 1회 체력 소모
const SIZES = {
  small: { name: '소극장', pay: 0.7, fans: 0.7, need: -5 },
  mid: { name: '중극장', pay: 1.0, fans: 1.0, need: 0 },
  large: { name: '대극장', pay: 1.4, fans: 1.5, need: 6 },
};
const ROLES = [
  { name: '앙상블', pay: 40, fame: 1, fans: 15, need: 28 },
  { name: '조연', pay: 80, fame: 2, fans: 60, need: 42 },
  { name: '주연', pay: 150, fame: 3, fans: 180, need: 58 },
  { name: '타이틀롤', pay: 250, fame: 5, fans: 450, need: 72 },
];
const SHOWS = [
  { id: 'thrill', title: '쓰릴묘', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 14, genre: '2인극 · 스릴러',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '1924년 시카고. 서로에게 집착하는 두 토끼 청년이 "완벽한 범죄"를 위한 위험한 계약을 맺는다. 피아노 한 대와 배우 둘이 채우는 숨 막히는 심리극.' },
  { id: 'boots', title: '래빗부츠', size: 'large', seasons: 2, minRank: 0, hp: 18, genre: '코미디 · 쇼뮤지컬',
    w: { dance: 0.5, vocal: 0.3, acting: 0.2 },
    synopsis: '망해 가는 구두 공장을 물려받은 토끼 찰리. 화려한 드래그 퀸 롤라를 만나 20센티 굽의 빨간 부츠를 만들며 "있는 그대로의 너"를 받아들이는 법을 배운다.' },
  { id: 'hare', title: '버니 더 뮤지컬', size: 'mid', seasons: 1, minRank: 0, hp: 14, genre: '청춘 · 드라마',
    w: { vocal: 0.4, acting: 0.4, dance: 0.2 },
    synopsis: '엄격한 기숙학교의 졸업반 토끼들. 셰익스피어 연극을 준비하던 두 소년은 누구에게도 말할 수 없는 마음을 숨긴 채 졸업 무도회를 맞는다.' },
  { id: 'pungwol', title: '풍월묘', size: 'mid', seasons: 1, minRank: 0, hp: 13, genre: '사극 · 로맨스',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '신라 시대, 귀족 여인들의 시름을 달래 주는 풍월 "열". 그를 사랑하게 된 여왕과, 곁을 지키던 동료 "사담"의 엇갈린 마음이 비극으로 치닫는다.' },
  { id: 'lesmis', title: '레미제라빗', size: 'large', seasons: 2, minRank: 0, hp: 17, genre: '대서사 · 혁명',
    w: { vocal: 0.6, acting: 0.3, dance: 0.1 },
    synopsis: '당근 한 개를 훔친 죄로 19년을 갇혀 지낸 장 발장. 새 삶을 살려는 그를 끝까지 쫓는 경감 자베르, 그리고 바리케이드 위에서 노래하는 젊은이들.' },
  { id: 'phantom', title: '오페라의 토령', size: 'large', seasons: 2, minRank: 1, hp: 16, genre: '로맨스 · 고딕',
    w: { vocal: 0.7, acting: 0.2, dance: 0.1 },
    synopsis: '파리 오페라 하우스 지하에 숨어 사는 가면 쓴 천재 토끼음악가. 무명 가수 크리스틴을 프리마돈나로 키워 내지만, 그 사랑은 점점 집착이 되어 간다.' },
  { id: 'jekyll', title: '토킬 앤 하이드', size: 'large', seasons: 1, minRank: 1, hp: 17, genre: '스릴러 · 드라마',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '인간의 선과 악을 분리하는 약을 만든 토킬 박사. 스스로 실험대에 오른 밤, 그의 안에서 잔혹한 하이드가 깨어난다.' },
  { id: 'rabbits', title: '래빗츠', size: 'large', seasons: 2, minRank: 0, hp: 19, genre: '댄스 · 판타지',
    w: { dance: 0.6, vocal: 0.3, acting: 0.1 },
    synopsis: '1년에 단 하룻밤, 토끼들이 달빛 아래 모여 춤추는 무도회. 새 삶을 얻을 단 한 마리는 누구일까? 늙은 토끼 그리자벨라의 노래가 밤하늘에 울린다.' },
  { id: 'mamma', title: '당근마미아', size: 'large', seasons: 1, minRank: 0, hp: 15, genre: '코미디 · 주크박스',
    w: { dance: 0.4, vocal: 0.4, acting: 0.2 },
    synopsis: '그리스의 작은 섬. 결혼을 앞둔 소피는 엄마의 옛 일기장을 몰래 읽고, 아빠일지도 모르는 세 남자를 결혼식에 초대한다.' },
  { id: 'wicked', title: '위키토', size: 'large', seasons: 2, minRank: 1, hp: 16, genre: '판타지 · 우정',
    w: { vocal: 0.6, acting: 0.3, dance: 0.1 },
    synopsis: '초록색 털을 가진 외톨이 엘파바와 인기 만점 글린다. 마법 학교에서 앙숙으로 만난 둘은, 세상이 모르는 "나쁜 마녀"의 진짜 이야기를 써 내려간다.' },
  { id: 'laundry', title: '깡충빨래', size: 'small', seasons: 1, minRank: 0, hp: 11, genre: '휴먼 · 소극장',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '서울 달동네 옥탑방. 꿈을 안고 상경한 토끼 나영과 이주 노동 토끼 솔롱고가 빨래를 널며 서로의 상처를 보듬는다.' },
  { id: 'chicago', title: '토카고', size: 'mid', seasons: 1, minRank: 0, hp: 16, genre: '재즈 · 풍자',
    w: { dance: 0.6, acting: 0.3, vocal: 0.1 },
    synopsis: '1920년대 재즈의 도시. 살인 혐의로 수감된 록시는 언론을 쥐락펴락하는 변호사 빌리와 손잡고, 감옥을 무대 삼아 "스타"가 되려 한다.' },
  { id: 'bunnyelliot', title: '버니 엘리어트', size: 'large', seasons: 2, minRank: 0, hp: 19, genre: '성장 · 발레',
    w: { dance: 0.7, acting: 0.2, vocal: 0.1 },
    synopsis: '1984년, 파업으로 얼어붙은 탄광 마을. 권투 수업에 가던 소년 토끼 버니는 우연히 발레 교실에 들어섰다가 춤에 빠져 버린다. 반대하던 아빠와 형 앞에서 마침내 날아오르는 버니의 꿈.' },
  { id: 'elisa', title: '엘리자래빗', size: 'large', seasons: 2, minRank: 2, hp: 17, genre: '역사 · 판타지',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '자유를 꿈꾼 오스트리아의 황후 엘리자래빗. 황실의 굴레 속에서 평생 그녀 곁을 맴돈 존재는 다름 아닌 "죽음"이었다.' },
  // --- 소극장 ---
  { id: 'kimcarrot', title: '김토끼 찾기', size: 'small', seasons: 1, minRank: 0, hp: 12, genre: '로맨틱 코미디 · 3인극',
    w: { acting: 0.5, vocal: 0.3, dance: 0.2 },
    synopsis: '인도 여행에서 스친 첫사랑 "김토끼"를 잊지 못한 그녀. "첫사랑 찾기 사무소"를 차린 소심한 토끼와 함께 전국의 김토끼를 찾아 나선다.' },
  { id: 'blackrabbit', title: '블랙래빗포핀스', size: 'small', seasons: 1, minRank: 0, hp: 13, genre: '미스터리 · 심리극',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '12년 전 화재 사건 이후 뿔뿔이 흩어진 네 남매. 사라진 보모의 일기장을 단서로, 그날 밤 자신들이 지워 버린 기억의 조각을 하나씩 맞춰 간다.' },
  { id: 'sidereto', title: '시데레빗스', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 12, genre: '2인극 · 과학',
    w: { vocal: 0.5, acting: 0.5 },
    synopsis: '"지구가 돈다"는 걸 증명해 버린 늙은 천문학자와 젊은 수학자. 금지된 진실을 편지로 주고받던 두 토끼는, 망원경 너머 별빛을 지키기 위해 위험한 선택을 한다.' },
  { id: 'maybehop', title: '어쩌면 깡충엔딩', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 11, genre: '2인극 · SF 로맨스',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '가까운 미래, 주인에게 버려진 구형 헬퍼봇 두 대가 같은 아파트에서 만난다. 충전기를 빌리러 갔다가 시작된 여행, 로봇도 사랑을 할 수 있을까?' },
  { id: 'dontcry', title: '래빗돈크라이', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 13, genre: '고딕 록 · 2인극',
    w: { vocal: 0.6, acting: 0.3, dance: 0.1 },
    synopsis: '사랑에 서툰 물리학 교수 토끼가 타임머신으로 과거를 바꾸려다 400년 묵은 뱀파이어 "드라큘래빗"과 마주친다. 영원한 밤을 얻은 대가로 잃어버린 것은? 록 비트에 실은 2인극.' },
  { id: 'daddylong', title: '키다리 토끼아저씨', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 11, genre: '2인극 · 서간체',
    w: { vocal: 0.6, acting: 0.4 },
    synopsis: '고아원에서 자란 제루샤에게 이름 모를 후원자가 대학 학비를 대 준다. 조건은 단 하나, 매달 편지를 쓸 것. 답장 없는 편지 속에 피어나는 비밀스러운 마음.' },
  { id: 'hairwig', title: '래빗드윅', size: 'small', seasons: 1, minRank: 2, fixedRole: 3, hp: 17, genre: '록 · 1인극',
    w: { vocal: 0.6, acting: 0.3, dance: 0.1 },
    synopsis: '베를린 장벽 아래서 태어난 록 가수 래빗드윅. 잘못된 수술, 떠나간 사랑, 빼앗긴 노래까지. 반짝이 가발을 쓰고 객석을 향해 자신의 "반쪽"을 찾는 이야기를 쏟아낸다.' },
  { id: 'deathsong', title: '사의 찬토', size: 'small', seasons: 1, minRank: 0, hp: 12, genre: '시대극 · 3인극',
    w: { acting: 0.5, vocal: 0.5 },
    synopsis: '1926년, 현해탄을 건너는 연락선. 조선 최초의 소프라노와 극작가 연인 앞에 정체 모를 "사내"가 나타나, 두 사람의 마지막 밤을 자꾸만 다시 쓰려 한다.' },
  // --- 중극장 ---
  { id: 'fanletter', title: '토끼레터', size: 'mid', seasons: 1, minRank: 0, hp: 14, genre: '시대극 · 문학',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '1930년대 경성. 작가 지망생 세훈은 존경하는 소설가에게 "히카루"라는 가명의 여성 작가인 척 팬레터를 보낸다. 편지가 오갈수록 거짓말은 걷잡을 수 없이 커져 간다.' },
  { id: 'redbook', title: '당근북', size: 'mid', seasons: 1, minRank: 0, hp: 14, genre: '코미디 · 시대극',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '"숙녀는 그런 글을 쓰지 않아요!" 빅토리아 시대 런던, 솔직한 글을 쓰고 싶은 토끼 안나가 여성 문학회 "로렐라이 언덕"에 들어가며 벌어지는 유쾌한 반란.' },
  { id: 'gentleguide', title: '젠틀래빗 가이드', size: 'mid', seasons: 1, minRank: 0, hp: 15, genre: '블랙 코미디',
    w: { acting: 0.6, vocal: 0.3, dance: 0.1 },
    synopsis: '자신이 백작 가문의 9순위 상속자라는 걸 알게 된 가난한 청년. 앞 순위 친척들이 하나둘 "우연히" 사라지는데…' },
  { id: 'goddess', title: '토끼님이 보고계셔', size: 'mid', seasons: 1, minRank: 0, hp: 15, genre: '휴먼 · 전쟁',
    w: { acting: 0.4, vocal: 0.4, dance: 0.2 },
    synopsis: '한국전쟁 중 무인도에 표류한 남과 북의 병사들. 섬을 탈출하려면 함께 배를 고쳐야 한다. 전쟁에 지친 병사들을 달래려 만든 상상 속 "토끼님"이 서로를 잇는 다리가 된다.' },
  { id: 'marie', title: '마리 래빗', size: 'mid', seasons: 1, minRank: 1, hp: 14, genre: '역사 · 드라마',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '라듐을 발견해 세상을 밝힌 과학자 마리 래빗. 그러나 라듐 시계 공장의 노동자들이 하나둘 쓰러지고, 마리는 자신의 발견이 낳은 그림자와 마주한다.' },
  { id: 'agatha', title: '묘가사', size: 'mid', seasons: 1, minRank: 1, hp: 14, genre: '미스터리 · 드라마',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '1926년 겨울, 추리 소설의 여왕 토끼 "묘가사"가 감쪽같이 사라진 11일. 실종의 비밀을 쫓던 신인 작가 토끼는 어느새 그녀가 쓴 가장 위험한 소설 속 용의자가 되어 있다.' },
  // --- 한국 창작 뮤지컬 패러디 (중극장) ---
  { id: 'swag', title: '스웨그래빗: 외쳐, 조선!', size: 'mid', seasons: 1, minRank: 1, hp: 15, genre: '사극 · 코미디',
    w: { vocal: 0.5, dance: 0.3, acting: 0.2 },
    synopsis: '시조를 읊는 것이 금지된 조선. 답답한 세상에 지친 젊은 토끼들이 몰래 모여 랩 배틀하듯 시조를 외치며 맞선다. 국악 장단과 힙합이 어우러진 신나는 조선 청춘 반란기.' },
  { id: 'hope', title: '호프: 읽히지 않은 당근', size: 'mid', seasons: 1, minRank: 1, hp: 14, genre: '휴먼 · 드라마',
    w: { acting: 0.5, vocal: 0.5 },
    synopsis: '스승이 남긴 미발표 당근을 둘러싼 30년 소송. 일흔여덟의 에바 호프 곁에 "당근"이 사람이 되어 나타난다.' },
  { id: 'darwin', title: '다윈 래빗의 악의 기원', size: 'mid', seasons: 1, minRank: 1, hp: 14, genre: '미스터리 · SF',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '계급으로 나뉜 미래 도시의 1지구 모범생 다윈. 30년 전 강에서 죽은 한 소년의 사건을 파고들수록, 존경하던 아버지와 할아버지가 숨겨 온 비밀이 드러난다.' },
  { id: 'devil', title: '더 데빌래빗', size: 'mid', seasons: 1, minRank: 1, hp: 15, genre: '고딕 · 록',
    w: { vocal: 0.6, acting: 0.3, dance: 0.1 },
    synopsis: '1987년 월스트리트, 파산 직전의 증권 브로커 존. 정체불명의 "X"가 내미는 달콤한 유혹 앞에서 그는 영혼을 걸고 거래를 시작한다. 파우스트를 모티프로 한 강렬한 록 뮤지컬.' },
  { id: 'navillera', title: '나빌래빗', size: 'mid', seasons: 1, minRank: 1, hp: 15, genre: '휴먼 · 발레',
    w: { dance: 0.5, acting: 0.3, vocal: 0.2 },
    synopsis: '일흔 살 할아버지 토끼 덕출은 평생 가슴에 품어 온 꿈, 발레를 시작한다. 꿈 앞에서 방황하던 스물셋 발레리노 채록이 그의 선생님이 되고, 두 사람은 함께 나비처럼 날아오른다.' },
  // --- 추가 라인업 ---
  { id: 'miafam', title: '미아 파밀리토', size: 'small', seasons: 1, minRank: 0, hp: 13, genre: '블랙 코미디 · 3인극',
    w: { acting: 0.5, vocal: 0.3, dance: 0.2 },
    synopsis: '1930년대 뉴욕. 한물간 보드빌 듀오에게 마피아 솔져 스티비가 찾아와 마피아 보스의 자서전 〈미아 파밀리토〉 공연을 하라고 협박한다.' },
  { id: 'arangga', title: '토랑가', size: 'mid', seasons: 1, minRank: 1, hp: 15, genre: '사극 · 비극',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '백제의 왕은 목수 도미의 아내 토랑을 탐내 시험에 든다. 두 눈을 잃고 강에 떠밀린 도미, 끝까지 그를 기다리는 토랑.' },
  { id: 'bungee', title: '깡충점프를 하다', size: 'mid', seasons: 1, minRank: 0, hp: 14, genre: '로맨스 · 환생',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '1983년, 우산 속으로 뛰어든 태희와 첫눈에 반한 인우. 17년 뒤 교사가 된 인우는 한 제자의 작은 버릇에서 사라진 태희를 다시 만난다.' },
  { id: 'longnight', title: '긴긴토끼', size: 'small', seasons: 1, minRank: 0, hp: 12, genre: '동화 · 로드',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '세상에 마지막 남은 흰토끼 노든과, 버려진 어린 토끼. 서로 다른 둘이 바다를 찾아 걷고 또 걷는 길고 긴 토끼들의 이야기.' },
  { id: 'smoke', title: '스모크 래빗', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 13, genre: '3인극 · 시',
    w: { vocal: 0.5, acting: 0.5 },
    synopsis: '바다를 그리워하는 시인 "초", 그림을 그리는 "해", 그리고 납치된 여인 "홍". 한 천재 시인의 마음속에서 서로를 찾아 헤맨다.' },
  { id: 'fiction', title: '더 픽토', size: 'small', seasons: 1, minRank: 0, hp: 13, genre: '미스터리 · 3인극',
    w: { acting: 0.6, vocal: 0.3, dance: 0.1 },
    synopsis: '1930년대 신문 연재 소설 속 연쇄 살인이 현실에서 똑같이 벌어진다. 작가는 사라지고 원고만 남았다. 형사와 작가의 친구는 소설의 마지막 장을 쫓기 시작한다.' },
  { id: 'rimbaud', title: '랭토', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 12, genre: '3인극 · 시인',
    w: { vocal: 0.5, acting: 0.5 },
    synopsis: '천재 시인 랭토와 그를 사랑한 시인 베를렌, 그리고 랭토의 마지막 흔적을 좇는 친구. 시를 버리고 사막으로 떠난 소년의 짧고 뜨거운 생애.' },
  { id: 'paganini', title: '파가래빗', size: 'mid', seasons: 1, minRank: 1, hp: 15, genre: '음악 · 법정',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '"악마에게 영혼을 팔았다"는 소문 속 천재 바이올리니스트. 교회는 그의 장례를 거부하고, 아들은 아버지의 명예를 되찾기 위해 재판정에 선다.' },
  { id: 'basketball', title: '전설의 리틀 깡충단', size: 'mid', seasons: 1, minRank: 0, hp: 17, genre: '청춘 · 스포츠',
    w: { dance: 0.5, vocal: 0.3, acting: 0.2 },
    synopsis: '해체 직전의 구청 농구부에 모인 네 명의 소년. 저마다의 상처를 안고 코트에 선 그들은 승리보다 소중한 무언가를 향해 다시 공을 던진다.' },
  { id: 'gonetomorrow', title: '곤 투모래빗', size: 'large', seasons: 2, minRank: 1, hp: 17, genre: '역사 · 드라마',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '사흘 만에 끝난 혁명이 끝나고, 혁명가는 일본으로 망명한다. 그리고 그를 노리는 자객과 망국의 왕.' },
  { id: 'dorian', title: '도리안 래빗의 초상', size: 'large', seasons: 2, minRank: 1, hp: 16, genre: '고딕 · 드라마',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '"이 그림이 나 대신 늙어 준다면." 아름다운 청년 도리안의 소원은 이루어진다. 그가 죄를 지을수록 다락방의 초상화만 추하게 변해 간다.' },
  { id: 'gwangyeom', title: '광염소나토', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 13, genre: '스릴러 · 3인극',
    w: { vocal: 0.5, acting: 0.5 },
    synopsis: '영감이 말라 버린 작곡가 J. 우연한 죽음 앞에서 피아노 선율이 쏟아지고, 그 곁에는 그의 재능을 탐하는 친구가 있다. 예술을 위해 어디까지 갈 수 있을까.' },
  { id: 'midnight', title: '미드나이토', size: 'small', seasons: 1, minRank: 0, hp: 13, genre: '스릴러 · 3인극',
    w: { acting: 0.6, vocal: 0.3, dance: 0.1 },
    synopsis: '1937년 겨울, 자정을 알리는 종소리와 함께 한 부부의 아파트에 비지터가 찾아온다. 비지터는 부부의 비밀을 하나씩 꺼내 놓으며 묻는다.' },
  // --- 재연 3회 이상 명작 패러디 (대극장) ---
  { id: 'mozart', title: '모차르토!', size: 'large', seasons: 2, minRank: 1, hp: 17, genre: '음악 · 드라마',
    w: { vocal: 0.6, acting: 0.3, dance: 0.1 },
    synopsis: '빨간 코트를 입은 천재 음악가 토끼 볼프강. 자유롭게 살고 싶은 그의 곁에는 언제나 하얀 가발을 쓴 어린 "재능"이 따라다니며 쉬지 않고 악보를 써 내려간다.' },
  { id: 'rebecca', title: '레베캐럿', size: 'large', seasons: 2, minRank: 1, hp: 16, genre: '미스터리 · 고딕',
    w: { vocal: 0.6, acting: 0.4 },
    synopsis: '바닷가 저택 맨덜리에 새 안주인으로 들어온 "나". 저택 곳곳에는 죽은 전 부인 레베캐럿의 흔적이, 그리고 그녀를 숭배하는 집사 댄버스 부인의 차가운 눈빛이 남아 있다.' },
  { id: 'montecristo', title: '몬테크리스토끼', size: 'large', seasons: 2, minRank: 1, hp: 17, genre: '복수 · 대서사',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '결혼식 날 누명을 쓰고 감옥섬에 갇힌 젊은 선원 토끼. 14년 만에 탈출해 막대한 보물을 손에 넣은 그는 백작이 되어, 자신을 배신한 이들 앞에 돌아온다.' },
  { id: 'notredame', title: '노트르담 드 래빗', size: 'large', seasons: 2, minRank: 0, hp: 18, genre: '대서사 · 로맨스',
    w: { vocal: 0.6, dance: 0.3, acting: 0.1 },
    synopsis: '15세기 파리, 대성당의 종지기 콰지모도와 아름다운 집시 에스메랄다. 그녀를 사랑한 세 남자의 엇갈린 욕망이 성당의 종소리와 함께 울려 퍼진다.' },
  { id: 'hero', title: '영웅토', size: 'large', seasons: 2, minRank: 1, hp: 17, genre: '역사 · 대서사',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '1909년 하얼빈 역. 조국을 위해 단지 동맹을 맺은 청년 토끼와 동지들의 마지막 1년. "누가 죄인인가"를 묻는 뜨거운 외침이 무대를 가득 채운다.' },
  { id: 'franken', title: '프랑켄래빗', size: 'large', seasons: 2, minRank: 1, hp: 18, genre: '고딕 · 드라마',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '죽음을 이기려 한 천재 과학자 빅터와, 그의 실험으로 다시 태어난 "괴물". 창조주와 피조물은 서로를 증오하면서도 끝내 서로를 놓지 못한다.' },
  { id: 'laughingman', title: '웃는 토끼', size: 'large', seasons: 2, minRank: 1, hp: 16, genre: '휴먼 · 시대극',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '17세기 영국, 입이 찢겨 영원히 웃는 얼굴이 된 토끼 그윈플렌. 유랑 극단의 광대가 된 그는 어느 날 자신이 귀족의 후계자라는 사실을 알게 된다.' },
  { id: 'matahari', title: '마타래빗', size: 'large', seasons: 1, minRank: 1, hp: 17, genre: '첩보 · 로맨스',
    w: { dance: 0.4, vocal: 0.4, acting: 0.2 },
    synopsis: '1차 대전의 파리를 사로잡은 신비로운 무희. 스파이가 되라는 협박과 젊은 조종사와의 사랑 사이에서, 그녀는 자신의 마지막 춤을 고른다.' },
  { id: 'excalibur', title: '엑스칼래빗', size: 'large', seasons: 1, minRank: 0, hp: 18, genre: '대서사 · 판타지',
    w: { vocal: 0.5, dance: 0.3, acting: 0.2 },
    synopsis: '바위에 꽂힌 전설의 검을 뽑아 버린 평범한 소년 토끼. 마법사 멀린과 함께 왕이 되는 길에 선 그 앞에, 운명과 사랑과 배신이 차례로 찾아온다.' },
  { id: 'dracula', title: '드라큘토', size: 'large', seasons: 1, minRank: 2, hp: 18, genre: '고딕 · 로맨스',
    w: { vocal: 0.7, acting: 0.3 },
    synopsis: '400년을 홀로 살아온 백작. 잃어버린 연인을 꼭 닮은 미나를 만난 그는 영원한 생보다 단 한 번의 사랑을 택하려 한다.' },
  { id: 'deathnote', title: '데스노토', size: 'large', seasons: 1, minRank: 1, hp: 16, genre: '스릴러 · 판타지',
    w: { vocal: 0.6, acting: 0.4 },
    synopsis: '이름을 적으면 죽는 노트를 주운 천재 고교생 토끼. 정의를 꿈꾸던 그는 신이 되려 하고, 정체를 숨긴 명탐정 L이 그 앞을 가로막는다. 두 천재의 숨 막히는 두뇌 게임.' },
  { id: 'sweeney', title: '스위니 토끼', size: 'large', seasons: 1, minRank: 1, hp: 16, genre: '스릴러 · 블랙 코미디',
    w: { vocal: 0.5, acting: 0.5 },
    synopsis: '누명을 쓰고 15년 만에 런던으로 돌아온 이발사. 아래층 파이 가게 주인 러빗 부인과 손잡은 그의 복수는 점점 끔찍하고 이상한 방향으로 흘러간다.' },
  // --- 재연 3회 이상 명작 패러디 (중극장) ---
  { id: 'nexttonormal', title: '넥스트 투 래빗', size: 'mid', seasons: 1, minRank: 1, hp: 15, genre: '가족 · 록',
    w: { vocal: 0.6, acting: 0.4 },
    synopsis: '겉보기엔 평범한 교외의 토끼 가족. 16년째 마음의 병과 싸우는 엄마 다이애나와, 그녀를 지키려는 가족들이 "평범함 바로 옆"에서 서로를 다시 찾아간다.' },
  { id: 'rent', title: '렌토', size: 'mid', seasons: 1, minRank: 0, hp: 16, genre: '청춘 · 록',
    w: { vocal: 0.6, dance: 0.2, acting: 0.2 },
    synopsis: '1990년대 뉴욕 이스트빌리지. 월세조차 못 내는 가난한 예술가 토끼들이 사랑하고 싸우고 노래한다.' },
  { id: 'grease', title: '그리스토', size: 'mid', seasons: 1, minRank: 0, hp: 17, genre: '청춘 · 쇼뮤지컬',
    w: { dance: 0.5, vocal: 0.4, acting: 0.1 },
    synopsis: '1950년대 라이델 고등학교. 여름방학에 사랑에 빠진 대니와 샌디가 개학 날 다시 만난다. 가죽 재킷과 포니테일, 로큰롤로 가득한 신나는 청춘 스토리.' },
  { id: 'werther', title: '베르테토', size: 'mid', seasons: 1, minRank: 0, hp: 13, genre: '로맨스 · 고전',
    w: { vocal: 0.5, acting: 0.5 },
    synopsis: '발하임 마을에서 만난 롯데에게 첫눈에 반한 청년 베르테토. 그러나 그녀에게는 이미 약혼자가 있었다.' },
  { id: 'karamazov', title: '브라더스 까라토조프', size: 'mid', seasons: 1, minRank: 1, hp: 15, genre: '미스터리 · 문학',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '탐욕스러운 아버지가 살해된 밤, 성격이 전혀 다른 까라토조프가의 형제들이 모두 용의자가 된다. 범인은 누구이며, 신은 정말 존재하는가.' },
  { id: 'brothers', title: '형제는 깡충했다', size: 'mid', seasons: 1, minRank: 0, hp: 14, genre: '코미디 · 가족',
    w: { acting: 0.5, vocal: 0.3, dance: 0.2 },
    synopsis: '안동의 종갓집 장례식에 오랜만에 모인 앙숙 형제. 아버지가 숨겨 둔 "보물"을 찾다 보니 몰랐던 가족의 비밀이 하나둘 드러난다.' },
  { id: 'ludwig', title: '루드윅: 베토끼 더 피아노', size: 'mid', seasons: 1, minRank: 1, hp: 14, genre: '음악 · 드라마',
    w: { vocal: 0.6, acting: 0.4 },
    synopsis: '청력을 잃어 가는 작곡가 루드윅과, 그를 찾아온 젊은 수녀 마리. 어린 루드윅, 청년 루드윅, 노년 루드윅이 한 무대에 서서 운명 같은 피아노 선율을 들려준다.' },
  // --- 재연 3회 이상 명작 패러디 (소극장) ---
  { id: 'whilesleep', title: '오! 당근이 잠든 사이', size: 'small', seasons: 1, minRank: 0, hp: 12, genre: '휴먼 · 판타지',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '크리스마스이브 밤, 기억을 잃은 채 병원에 실려 온 남자 토끼. 그의 곁을 지키는 엉뚱한 간호사와 의사 사이에서, 잊고 지낸 소중한 이름 하나가 떠오른다.' },
  { id: 'rainlove', title: '사랑은 당근을 타고', size: 'small', seasons: 1, minRank: 0, hp: 12, genre: '가족 · 코미디',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '여동생의 결혼식 날, 동생들 뒷바라지에 청춘을 바친 노총각 큰형 앞에 웨딩 이벤트 업체 직원이 찾아온다. 비 오는 날 꺼내 보는 형제들의 오래된 사랑 이야기.' },
  { id: 'rach', title: '라흐마니토프', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 11, genre: '음악 · 2인극',
    w: { vocal: 0.5, acting: 0.5 },
    synopsis: '교향곡 1번의 실패 뒤 3년째 한 음도 쓰지 못한 작곡가 라흐마니토프. 그를 찾아온 정신과 의사 달은 "다시 쓰고 싶다"는 마음을 천천히 꺼내 준다.' },
  { id: 'interview', title: '인터뷰토', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 13, genre: '심리극 · 2인극',
    w: { acting: 0.6, vocal: 0.4 },
    synopsis: '비 오는 밤, 추리 소설가의 집에 작가 지망생 청년이 찾아온다. 원고를 봐 달라던 인터뷰는 곧 10년 전 사건에 대한 심문으로 바뀌고, 둘의 정체가 서서히 드러난다.' },
  { id: 'charmy', title: '차토미', size: 'small', seasons: 1, minRank: 0, hp: 12, genre: '판타지 · 코미디',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: 'SNS 속 "완벽한 나" 차토미가 화면을 뚫고 현실로 튀어나왔다!' },
  { id: 'vangogh', title: '빈센트 반 고토', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 11, genre: '예술 · 2인극',
    w: { vocal: 0.5, acting: 0.5 },
    synopsis: '형이 떠난 뒤 유작전을 준비하는 동생 테오. 형이 남긴 수백 통의 편지를 읽어 내려가자, 캔버스 속 별이 빛나는 밤 아래 빈센트가 다시 걸어 나온다.' },
  { id: 'pirate', title: '깡충해적', size: 'small', seasons: 1, minRank: 0, hp: 13, genre: '모험 · 2인극',
    w: { acting: 0.4, vocal: 0.4, dance: 0.2 },
    synopsis: '18세기 카리브해, 해적선에 오른 두 여성 해적 메리와 앤. 거친 바다 위에서 칼을 맞대고 등을 맞댄 둘의 우정이 시간을 넘어 다시 노래가 된다.' },
  // --- 추가 ---
  { id: 'moonshot', title: '토끼, 달을 쏘다', size: 'mid', seasons: 1, minRank: 0, hp: 15, genre: '시대극 · 드라마',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '일제강점기, 시를 사랑한 청년 토끼 "동주". 부끄럼 없는 삶을 꿈꾸며 별 하나에 이름 하나씩을 불러 보던 그는, 빼앗긴 말과 글을 지키려다 차가운 감옥에 갇힌다.' },
  { id: 'afterlife', title: '토끼와 함께, 저승편', size: 'large', seasons: 2, minRank: 0, hp: 17, genre: '판타지 · 휴먼',
    w: { acting: 0.4, vocal: 0.4, dance: 0.2 },
    synopsis: '평범한 회사원 토끼 "자홍"이 갑자기 저승에 도착했다! 국선 변호사 "진기한"과 함께 49일 동안 일곱 지옥의 재판을 통과해야 한다.' },
  { id: 'gutenbunny', title: '구텐버니', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 14, genre: '코미디 · 2인극',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '브로드웨이 진출을 꿈꾸는 무명 작가 토끼 둘. 제작자들 앞에서 직접 쓴 뮤지컬 〈구텐버니〉를 낭독한다!' },
  { id: 'madrabbit', title: '매드래빗', size: 'mid', seasons: 1, minRank: 0, hp: 16, genre: '판타지 · 미스터리',
    w: { acting: 0.4, vocal: 0.4, dance: 0.2 },
    synopsis: '시계가 멈춘 이상한 나라의 티파티. 매일 같은 오후 6시에 갇힌 모자 장수 토끼 "매드래빗" 앞에 길 잃은 소녀가 나타난다.' },
  { id: 'lostcarrot', title: '잃어버린 당근 1895', size: 'mid', seasons: 1, minRank: 1, hp: 15, genre: '사극 · 역사',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '1895년, 사진 한 장 남기지 않은 조선의 왕비 토끼. 그녀의 얼굴을 기억하는 이들의 엇갈린 증언 속에서, 나라를 지키려 했던 한 여인의 진짜 얼굴이 조금씩 드러난다.' },
  // --- 대극장 추가 ---
  { id: 'lamancha', title: '래빗 오브 라만차', size: 'large', seasons: 2, minRank: 1, hp: 16, genre: '고전 · 모험',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '종교재판을 기다리며 감옥에 갇힌 작가 토끼 "세르반토". 죄수들 앞에서 극중극을 시작한다. 늙은 기사 "돈키호토"가 되어 풍차를 거인이라 믿고 돌진하는 그는 말한다. "이룰 수 없는 꿈을 꾸고, 이길 수 없는 적과 싸우고…"' },
  { id: 'saigon', title: '미스 래빗공', size: 'large', seasons: 2, minRank: 1, hp: 17, genre: '전쟁 · 비극',
    w: { vocal: 0.6, acting: 0.4 },
    synopsis: '1975년, 함락 직전의 도시. 클럽에서 일하게 된 소녀 토끼 "킴"과 젊은 병사 "크리스"가 사랑에 빠진다. 헬리콥터 소리와 함께 엇갈린 두 사람, 3년 뒤 킴의 품에는 작은 아이가 안겨 있다.' },
  { id: 'street42', title: '당근웨이 42번가', size: 'large', seasons: 1, minRank: 0, hp: 19, genre: '쇼뮤지컬 · 탭댄스',
    w: { dance: 0.6, vocal: 0.3, acting: 0.1 },
    synopsis: '시골에서 올라온 코러스걸 토끼 "페기". 개막 직전 주연 배우가 다치자, 연출가는 무명의 그녀에게 무대 한가운데를 맡긴다.' },
  { id: 'hades', title: '하데스래빗', size: 'large', seasons: 1, minRank: 1, hp: 16, genre: '신화 · 판타지',
    w: { vocal: 0.6, acting: 0.3, dance: 0.1 },
    synopsis: '가난한 가수 토끼 "오르페우스"는 세상을 봄으로 바꿀 노래를 쓰고 있다. 그러나 사랑하는 "에우리디케"는 배고픔 끝에 지하 광산 도시 하데스래빗으로 내려가 버렸다.' },
  { id: 'moulin', title: '물랑래빗!', size: 'large', seasons: 1, minRank: 1, hp: 18, genre: '쇼뮤지컬 · 로맨스',
    w: { vocal: 0.5, dance: 0.4, acting: 0.1 },
    synopsis: '1899년 파리, 붉은 풍차가 도는 클럽 물랑래빗. 가난한 작곡가 토끼 "크리스티앙"과 클럽 최고의 스타 "사틴"이 사랑에 빠진다.' },
  { id: 'gwanghwamun', title: '광화문 깡충연가', size: 'large', seasons: 1, minRank: 0, hp: 15, genre: '주크박스 · 드라마',
    w: { vocal: 0.6, acting: 0.3, dance: 0.1 },
    synopsis: '죽음을 앞둔 작곡가 토끼 "명우" 앞에 기억의 안내자 "월하"가 나타난다.' },
  // --- 중극장 추가 ---
  { id: 'diaghilev', title: '디아길래빗', size: 'mid', seasons: 1, minRank: 1, hp: 17, genre: '예술 · 발레',
    w: { dance: 0.5, acting: 0.3, vocal: 0.2 },
    synopsis: '20세기 초 파리를 뒤흔든 발레단의 단장 토끼 "디아길래빗". 천재 무용수와 작곡가, 화가를 한 무대에 모아 예술의 혁명을 일으킨다.' },
  { id: 'underwheel', title: '당근바퀴 아래서', size: 'mid', seasons: 1, minRank: 0, hp: 14, genre: '청춘 · 문학',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '엄격한 신학교 기숙사에 들어간 모범생 토끼 "한스"와 자유로운 시인 "하일너". 쉼 없이 굴러가는 당근바퀴 같은 경쟁 속에서, 두 소년은 처음으로 "나답게 사는 것"을 꿈꾼다.' },
  // --- 소극장 추가 ---
  { id: 'traceu', title: '트레이스 버니', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 15, genre: '록 · 2인극',
    w: { vocal: 0.6, acting: 0.4 },
    synopsis: '홍대 앞 작은 록 클럽 무대에 서는 두 보컬 토끼. 날카로운 "본하"와 순한 신입 "우빈". 함께 노래할수록, 지워 버린 줄 알았던 과거의 흔적이 하나씩 떠오른다.' },
  { id: 'dwarfs', title: '깡충이들', size: 'small', seasons: 1, minRank: 0, hp: 13, genre: '코미디 · 동화',
    w: { acting: 0.5, vocal: 0.3, dance: 0.2 },
    synopsis: '동화 속 공주와 결혼하면 진짜 왕자가 될 수 있다! 키 작은 토끼 셋이 왕자 오디션에 도전한다.' },
  { id: 'catdog', title: '토끼와 고양이의 시간', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 12, genre: '휴먼 · 2인극',
    w: { acting: 0.5, vocal: 0.5 },
    synopsis: '재개발로 모두 떠난 텅 빈 동네. 주인을 기다리는 늙은 토끼와, 그 곁을 서성이는 길고양이가 만난다. 티격태격하던 둘은 철거 날이 다가올수록 서로의 마지막 친구가 되어 간다.' },
  { id: 'island', title: '무인도 탈출토끼', size: 'small', seasons: 1, minRank: 0, hp: 14, genre: '코미디 · 3인극',
    w: { acting: 0.5, vocal: 0.3, dance: 0.2 },
    synopsis: '여행 중 배가 뒤집혀 무인도에 떨어진 청년 토끼 셋. 구조 신호 대신 섬에서 뮤지컬을 만들기로 한다?!' },
  { id: 'midsummer', title: '스토리 오브 마이 래빗', size: 'small', seasons: 1, minRank: 1, fixedRole: 2, hp: 13, genre: '우정 · 2인극',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '베스트셀러 작가 토끼 "토마스"가 어린 시절 단짝 "앨빈"의 송덕문을 써야 한다.' },
];
// 목록에서 내린 작품: 더는 제안되지 않지만, 예전 저장 기록이 깨지지 않게 남겨 둔다
const RETIRED_SHOWS = [
  { id: 'benhur', title: '벤래빗', size: 'large', seasons: 1, minRank: 1, hp: 19, genre: '대서사 · 스펙터클',
    w: { acting: 0.4, vocal: 0.4, dance: 0.2 },
    synopsis: '친구의 배신으로 노예선에 끌려간 유대 귀족 토끼. 살아남아 로마 최고의 전차 경주에 선 그는, 복수와 용서 사이에서 마지막 고삐를 쥔다.' },
  { id: 'pan', title: '판토', size: 'mid', seasons: 1, minRank: 0, hp: 13, genre: '풍자 · 사극',
    w: { acting: 0.5, vocal: 0.4, dance: 0.1 },
    synopsis: '조선 후기, 양반집 도련님 토끼가 이야기꾼 "전기수"에게 홀딱 빠진다. 소설 속 세상을 들려주던 판이 어느새 세상을 비트는 풍자판이 되어 버리는데….' },
  { id: 'thedays', title: '그 깡충들', size: 'mid', seasons: 1, minRank: 1, hp: 16, genre: '미스터리 · 드라마',
    w: { vocal: 0.5, acting: 0.4, dance: 0.1 },
    synopsis: '대통령의 딸과 경호원이 함께 사라진 날. 20년 전 같은 날 사라진 또 다른 두 사람의 이야기가 겹치며, 경호실장은 그날의 진실을 마주한다.' },
];
const SHOW_BY_ID = Object.fromEntries(SHOWS.concat(RETIRED_SHOWS).map((x) => [x.id, x]));
const MAX_SHOWS = 3;

function offerRole(show, rank, s) {
  if (show.fixedRole !== undefined) return show.fixedRole;
  const base = Math.min(3, rank + (show.size === 'small' ? 1 : 0));
  const p = s && s.played && s.played[show.id]; // 재연: 예전에 했던 작품이면 배역이 한 단계 위로
  return p ? Math.max(base, Math.min(3, p.role + 1)) : base;
}

// 계절 시작마다 작품 제안 2~4개
function genOffers(s, rnd = Math.random) {
  const running = new Set(s.contracts.map((c) => c.id));
  const pool = SHOWS.filter((x) => !running.has(x.id) && x.minRank <= s.rank);
  const n = Math.min(pool.length, 2 + (s.stats.fame >= 35 ? 1 : 0) + (s.rank >= 2 ? 1 : 0));
  const out = [];
  const again = pool.filter((x) => s.played && s.played[x.id]); // 예전에 했던 작품은 재연 제안이 가끔 온다
  while (out.length < n) {
    const x = again.length && out.length === 0 && rnd() < 0.3 ? pickR(again, rnd) : pickR(pool, rnd);
    if (!out.find((o) => o.id === x.id)) out.push({ id: x.id, role: offerRole(x, s.rank, s) });
  }
  return out;
}
function showPay(c) { const x = SHOW_BY_ID[c.id]; return Math.round(ROLES[c.role].pay * SIZES[x.size].pay * TURN_K); }
// 작품 요구치. 신인 보정: 1년차 -10, 2년차 -6, 3년차 -2 (첫 무대부터 혹평만 받지 않게)
function showNeed(s, role, size) { const y = calendar(s.idx).year; return role.need + size.need - Math.max(0, 14 - 4 * y); }
function showSkill(s, x) { return Object.entries(x.w).reduce((t, [k, w]) => t + s.stats[k] * w, 0); }

// 작품 공연 1회. n = 이번 계절 겹친 작품 수
function showFx(s, c, n, rnd = Math.random) {
  const x = SHOW_BY_ID[c.id], size = SIZES[x.size], role = ROLES[c.role];
  const tired = s.hp < 20, stressed = s.stress >= 70;
  const mistakeP = 0.04 + 0.13 * (n - 1) + (stressed ? 0.12 : 0) + (tired ? 0.12 : 0);
  const mistake = rnd() < mistakeP;
  const quality = showSkill(s, x) * (stressed || tired ? 0.85 : 1) + randR(-8, 8, rnd) - (mistake ? 15 : 0);
  const need = showNeed(s, role, size);
  const review = quality >= need + 12 ? 'great' : quality >= need ? 'good' : 'bad';
  const rm = { great: 1.4, good: 1, bad: 0.6 }[review];
  const fx = {};
  fx.money = Math.round(role.pay * size.pay * (review === 'bad' ? 0.9 : 1) * TURN_K);
  const fame = (role.fame + 1 + rnd()) * size.fans * rm * Math.max(0.35, 1 - s.stats.fame / 120) * 1.5; // 반년 공연이라 조금 더
  fx.fame = mistake ? -1 : Math.round(fame);
  fx.fans = Math.round(role.fans * size.fans * rm * (1 + s.stats.fame / 50) * (mistake ? 0.5 : 1) * TURN_K);
  // 데뷔작 성격: stable(대극장) = 팬은 조금, 당근·능력치는 늘 고르게 / wild(소·중극장) = 팬은 많이, 당근·능력치는 들쭉날쭉
  const mode = c.mode;
  if (mode === 'stable') { fx.money = Math.round(role.pay * size.pay * TURN_K); fx.fans = Math.round(fx.fans * 0.75); }
  if (mode === 'wild') { fx.money = Math.round(fx.money * (0.5 + rnd() * 1.1)); fx.fans = Math.round(fx.fans * 1.4); }
  for (const [k, w] of Object.entries(x.w)) {
    const swing = mode === 'stable' ? 2 : mode === 'wild' ? randR(1, 3, rnd) * (0.4 + rnd() * 1.4) : randR(1, 3, rnd);
    const g = w * swing * growthCurve(s.stats[k]) * TURN_K;
    fx[k] = mode === 'stable' ? Math.round(g) : Math.floor(g) + (rnd() < g - Math.floor(g) ? 1 : 0);
  }
  fx.hp = -showHpCost(s, x, n);
  fx.stress = Math.round(randR(8, 11, rnd) * (1 + 0.3 * (n - 1))) + (mistake ? 8 : 0);
  fx.stage = 1; fx.yearStage = 1;
  if (mistake) fx.mistakes = 1;
  return { fx, review, mistake, mistakeP };
}

// ---------- 데뷔작 고르기 ----------
// 대극장 앙상블(안정) / 소·중극장(들쭉날쭉) / 다른 작품 오디션(작품마다 다름: 미니게임으로 합격 판정)
function debutOptions(s, rnd = Math.random) {
  const pool = SHOWS.filter((x) => x.minRank === 0 && x.fixedRole === undefined);
  const shuffle = (a) => a.map((v) => [rnd(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const large = shuffle(pool.filter((x) => x.size === 'large'))[0];
  const small = shuffle(pool.filter((x) => x.size !== 'large' && x.id !== (large && large.id)))[0];
  const used = new Set([large && large.id, small && small.id]);
  const auds = shuffle(SHOWS.filter((x) => !used.has(x.id) && x.fixedRole === undefined && x.minRank <= 1)).slice(0, 3).map((x) => ({
    id: x.id, role: x.size === 'small' ? 2 : 1, // 소극장은 주연, 중·대극장은 조연 오디션
  }));
  return { large: large && { id: large.id, role: 0, mode: 'stable' }, small: small && { id: small.id, role: 1, mode: 'wild' }, auds };
}

// 작품 중도 하차: 위약금 + 인기·팬·매력 하락 + 마음의 짐. (다음 반기 제안이 하나 줄어드는 건 main.js)
function quitShowFx(s, c) {
  const x = SHOW_BY_ID[c.id];
  const fee = Math.round(showPay(c) * 0.6);
  const fame = c.role >= 2 ? 5 : 3;
  const fans = Math.round(s.fans * 0.04 + ROLES[c.role].fans * SIZES[x.size].fans);
  return { fee, fame, fans, fx: { money: -fee, fame: -fame, fans: -fans, charm: -1, stress: 6 } };
}

// 팬 활동 효과: 인기가 높을수록 잘 모이고, 자주 할수록 덜 모인다
function heatMult(s, id) { return 1 / (1 + 0.6 * (s.fanHeat[id] || 0)); }
function fanEventFx(s, act, bonus, rnd = Math.random) {
  const { fx, cond } = activityFx(s, act, bonus, rnd);
  const bm = bonus ? bonus.mult : 1;
  fx.fans = Math.round(act.fan * (1 + s.stats.fame / 40) * heatMult(s, act.id) * bm * (cond < 1 ? 0.8 : 1) * (0.85 + rnd() * 0.3));
  if (act.ticket) fx.money = (fx.money || 0) + Math.round(s.fans * act.ticket * bm * TURN_K);
  fx.fanEvents = 1;
  if (act.id === 'concert') fx.concerts = 1;
  return { fx, cond, heat: heatMult(s, act.id) };
}
function markFan(s, id) { if (id) s.fanHeat[id] = (s.fanHeat[id] || 0) + 1; s.seasonFan = true; }
function fmtFans(n) { if (n >= 99995000) return `${(n / 1e8).toFixed(1).replace(/\.0$/, '')}억`; return n >= 10000 ? `${(n / 10000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '')}만` : n.toLocaleString('ko-KR'); }

// ---------- 효과 적용 ----------
function applyFx(s, fx) {
  const out = [];
  for (const [k, v0] of Object.entries(fx)) {
    const v = Math.round(v0);
    if (!v) continue;
    let before, after;
    if (k in s.stats) { before = s.stats[k]; after = Math.max(0, Math.min(STAT_CAP, before + v)); s.stats[k] = after; }
    else if (k === 'hp') { before = s.hp; after = Math.max(0, Math.min(s.hpMax, before + v)); s.hp = after; }
    else if (k === 'hpMax') { before = s.hpMax; after = Math.max(40, Math.min(150, before + v)); s.hpMax = after; s.hp = Math.min(s.hp, s.hpMax); }
    else if (k === 'stress') { before = s.stress; after = Math.max(0, Math.min(100, before + v)); s.stress = after; }
    else if (k === 'money') { before = s.money; after = Math.max(0, before + v); s.money = after; }
    else if (k === 'fans') { before = s.fans; after = Math.max(0, before + v); s.fans = after; }
    else if (k in s.counts || ['english', 'broadway', 'watch'].includes(k)) { s.counts[k] = (s.counts[k] || 0) + v; continue; }
    else continue;
    if (after !== before) out.push([k, after - before]);
  }
  return out;
}

// 능력치가 높을수록 성장 폭이 줄어드는 곡선 (22 → 0.71배, 50 → 0.4배, 70 → 0.22배, 90 → 0.08배)
function growthCurve(v) { return Math.max(0.08, Math.pow(Math.max(0, 1 - v / 115), 1.6)); }

// 계절이 끝날 때: 생활비, 인기는 조금씩 식는다
const LIVING_COST = [30, 50, 80, 120].map((v) => v * TURN_K); // 반년치
// 나이에 따른 난이도: 젊을 땐 체력이 넘쳐 덜 닳고, 나이가 들면 조금 더 닳는다 (1년차 ×0.6 → 10년차 ×0.88 → 20년차 ×1.2)
// 대신 살림 요령이 붙어 당근은 덜 든다 (1년차 ×1 → 20년차 ×0.7)
function ageYear(s) { return Math.min(20, calendar(s.idx || 0).year); }
function ageHpK(s) { return 0.6 + (ageYear(s) - 1) * 0.6 / 19; }
function ageCostK(s) { return 1 - (ageYear(s) - 1) * 0.3 / 19; }
function hpLoss(s, v) { return v < 0 ? Math.min(-1, Math.round(v * ageHpK(s))) : v; } // 음수(소모)에만 적용
function actCost(s, a) { return a.cost ? Math.max(1, Math.round(a.cost * ageCostK(s))) : 0; }
function livingCost(s) { return Math.round(LIVING_COST[s.rank] * ageCostK(s)); }
function showHpCost(s, x, n) { return -hpLoss(s, -Math.round(x.hp * (1 + 0.35 * (n - 1)))); } // 공연 1회 체력 소모(양수)
function seasonEndFx(s) {
  // 공연도 팬 활동도 없던 계절엔 팬이 더 빨리 떠난다
  return { money: -livingCost(s), fame: s.seasonFan ? -1 : -3, fans: -Math.round(s.fans * (s.seasonFan ? 0.04 : 0.12)) };
}
// 계절 마무리: 계약 기간 줄이기, 식상함 줄이기. 끝난 작품 목록을 돌려준다
function seasonEnd(s) {
  const finished = [];
  for (const c of s.contracts) c.left--;
  s.contracts = s.contracts.filter((c) => { if (c.left <= 0) { finished.push(c); return false; } return true; });
  for (const k in s.fanHeat) s.fanHeat[k] *= 0.16; // 반년이면 식상함이 꽤 풀린다
  s.seasonFan = false;
  return finished;
}
function acceptOffer(s, o) {
  const x = SHOW_BY_ID[o.id];
  if (s.contracts.length >= MAX_SHOWS || s.contracts.find((c) => c.id === o.id)) return false;
  s.contracts.push({ id: o.id, role: o.role, left: x.seasons, total: x.seasons });
  s.counts.shows++;
  s.played = s.played || {};
  const p = s.played[o.id] || { n: 0, role: -1 };
  p.n++; p.role = Math.max(p.role, o.role); s.played[o.id] = p;
  return true;
}

// 몸살 / 땡땡이 판정
function troubleCheck(s, rnd = Math.random) {
  if (s.hp <= 0) return { kind: 'sick', fx: { hp: 25, money: -20, stress: -5 } };
  if (s.stress >= 85 && rnd() < 0.45) return { kind: 'runaway', fx: { stress: -15 } };
  return null;
}

// 활동 수행 → { fx, cond } (bonus = 미니게임 결과 { mult })
// 방 창밖 날씨·밤: 반기마다 정해짐 (같은 반기엔 늘 같음). 창밖 계절은 해마다 번갈아 (상반기 봄·여름, 하반기 가을·겨울)
function roomMonthOf(s) { const { year, season } = calendar(s.idx); return season === 0 ? (year % 2 ? 4 : 7) : (year % 2 ? 10 : 12); }
function dayHashOf(s, k) { let h = Math.imul((s.idx + 1) | 0, 2654435761 | 0) ^ Math.imul(k, 40503) ^ Math.imul(((s.name || '').length + 1), 977); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) % 100; }
function weatherOf(s) { if (typeof seasonOf === 'function' && seasonOf(roomMonthOf(s)) === 'winter') return ''; const r = dayHashOf(s, 1); return r < 18 ? 'rain' : r < 28 ? 'rainbow' : ''; }
function isNightOf(s) { return dayHashOf(s, 2) < 25; }
// 날씨가 활동에 주는 영향: 비 → 거리 공연 ×0.7, 레슨 ×1.1 / 무지개 → 거리 공연 ×1.25
function weatherMult(s, act) { const w = weatherOf(s); if (w === 'rain') return act.id === 'busk' ? 0.7 : act.cat === 'lesson' ? 1.1 : 1; if (w === 'rainbow') return act.id === 'busk' ? 1.25 : 1; return 1; }
function activityFx(s, act, bonus, rnd = Math.random) {
  const { year } = calendar(s.idx);
  const cond = s.stress >= 70 ? 0.6 : s.stress <= 25 ? 1.2 : 1;
  const bm = bonus ? bonus.mult : 1, wm = weatherMult(s, act);
  const fx = {};
  for (const [k, v] of Object.entries(act.fx)) {
    let val;
    if (v === 'pay') val = Math.round(randR(...RANKS[s.rank].pay, rnd) * bm);
    else if (v === 'rankFame') val = randR(...RANKS[s.rank].fame, rnd);
    else if (v === 'busk') val = Math.round((10 + s.stats.vocal * 0.5 + s.stats.charm * 0.3 + s.stats.fame * 0.3 + randR(0, 10, rnd)) * bm * wm * TURN_K);
    else val = Array.isArray(v) ? randR(v[0], v[1], rnd) : v;
    if (STAT_KEYS.includes(k) && val > 0) {
      let m = cond * bm * wm * (k === 'fame' ? Math.max(0.35, 1 - s.stats.fame / 120) : growthCurve(s.stats[k])); // 높을수록 오르기 어려움
      if (year >= 13 && k === 'dance') m *= 0.75;    // 나이가 들면 춤은 어렵고
      if (year >= 13 && k === 'acting') m *= 1.15;   // 연기는 깊어진다
      const x = val * m;
      val = Math.floor(x) + (rnd() < x - Math.floor(x) ? 1 : 0);
    } else if (k === 'hpMax' && val > 0) val = Math.max(1, Math.round(val * cond * bm));
    fx[k] = val;
  }
  if (fx.hp < 0) fx.hp = hpLoss(s, fx.hp);
  if (act.cost) fx.money = (fx.money || 0) - actCost(s, act);
  if (act.count) { fx[act.count] = 1; if (act.count === 'stage') fx.yearStage = 1; }
  return { fx, cond };
}

// ---------- 팬 선물 · 팬레터 ----------
// 선물은 체력을, 편지는 스트레스를 조금 덜어 준다. 팬이 많을수록 조금 더 자주·많이.
const GIFTS = [
  { id: 'cake', name: '당근 케이크', icon: 'cake', hp: [2, 4], stress: -2 },
  { id: 'vitamin', name: '비타민', icon: 'pill', hp: [3, 5] },
  { id: 'ginseng', name: '홍삼 스틱', icon: 'ginseng', hp: [5, 7] },
  { id: 'juice', name: '당근 주스', icon: 'juice', hp: [2, 3] },
  { id: 'syrup', name: '도라지 배즙', icon: 'juice', hp: [2, 4] },
  { id: 'coldkit', name: '감기약·목캔디 세트', icon: 'pill', hp: [3, 5] },
  { id: 'flower', name: '꽃다발', icon: 'flower', hp: [1, 2], stress: -4 },
];
const GIFT_ODDS = { // [선물 확률, 선물 개수, 편지 확률]
  stageDoor: [0.6, 1, 0.4], fanmeet: [1, 2, 0.75], concert: [1, 3, 0.9], show: [0.2, 1, 0.14],
};
function fanGifts(s, kind, rnd = Math.random) {
  const [pg, n0, pl] = GIFT_ODDS[kind];
  const out = { gifts: [], letters: 0, fx: {} };
  if (s.fans < 30) return out;
  const more = s.fans >= 5000 ? 1 : 0;
  if (rnd() < pg) for (let i = 0; i < n0 + (kind === 'show' ? 0 : more); i++) {
    const pool = GIFTS.filter((x) => !out.gifts.some((o) => o.id === x.id));
    const g = pickR(pool, rnd);
    const hp = randR(g.hp[0], g.hp[1], rnd);
    out.gifts.push({ id: g.id, name: g.name, icon: g.icon, hp });
    out.fx.hp = (out.fx.hp || 0) + hp;
    if (g.stress) out.fx.stress = (out.fx.stress || 0) + g.stress;
  }
  if (rnd() < pl) {
    out.letters = 1 + (kind === 'concert' || (kind === 'fanmeet' && more) ? 1 : 0);
    out.fx.stress = (out.fx.stress || 0) - out.letters * randR(4, 6, rnd);
  }
  return out;
}

// ---------- 오디션 (등급 승급) ----------
function rankLacks(s, next) {
  const r = RANK_REQ[next], out = [];
  if (avg3(s) < r.avg) out.push(`노래·춤·연기 평균 ${r.avg} (지금 ${avg3(s)})`);
  if (s.stats.fame < r.fame) out.push(`인기 ${r.fame} (지금 ${s.stats.fame})`);
  if (s.counts.stage < r.stage) out.push(`무대 경력 ${r.stage}회 (지금 ${s.counts.stage}회)`);
  if (r.charm && s.stats.charm < r.charm) out.push(`매력 ${r.charm} (지금 ${s.stats.charm})`);
  if (r.fans && s.fans < r.fans) out.push(`팬 ${fmtFans(r.fans)}명 (지금 ${fmtFans(s.fans)}명)`);
  return out;
}
function auditionResult(s, score) {
  const next = s.rank + 1, lacks = rankLacks(s, next);
  if (lacks.length) return { msg: `아쉽게 탈락… 심사평: "아직 준비가 덜 됐어요." 부족한 점 — ${lacks.join(', ')}\n${josa(s.name, '은', '는')} 씩씩하게 외쳤어요. "다음엔 꼭 붙을 거야! 힘내자!!!"`, fx: { stress: 8 } };
  if (score < 0.45) return { msg: '실력은 충분했지만 오디션 무대에서 실수를 했어요… 내년에 다시!', fx: { stress: 10, fame: 1 } };
  return { msg: `합격! 이제 ${josa(RANKS[next].name, '으로', '로')} 무대에 서요!`, fx: { fame: 4 + Math.round(score * 4), stress: -5 }, rank: next };
}

// ---------- 라이벌 '라라' ----------
// 플레이어와 상관없이 무난한 배우의 속도로 성장한다.
function rivalOf(s) { return s.rival || (s.rival = { name: '라라', rank: 0, fame: 6, fans: 40, awards: 0 }); }
function rivalSkill(s) { const r = rivalOf(s), { year } = calendar(s.idx); return Math.round(28 + r.rank * 11 + year * 1.4 + r.fame * 0.15); }
function rivalTick(s, rnd = Math.random) {
  const r = rivalOf(s), { year } = calendar(s.idx);
  const target = Math.min(86, 6 + year * 4.2);
  r.fame = Math.max(0, Math.min(100, Math.round(r.fame + (target - r.fame) * 0.35 + randR(-2, 3, rnd))));
  r.fans = Math.round(r.fans * (1.05 + r.rank * 0.015) + [30, 120, 350, 800][r.rank] + randR(0, 60, rnd));
}
// 하반기 오디션: 같은 등급이면 함께 지원. 반환: 라라의 결과 문장
function rivalAudition(s, rnd = Math.random) {
  const r = rivalOf(s), { year } = calendar(s.idx);
  if (r.rank >= 3) return '';
  const needYear = [2, 7, 13][r.rank];
  const pass = year >= needYear && rnd() < (r.rank === 2 ? 0.07 : 0.45 + (year - needYear) * 0.08);
  const same = r.rank === s.rank;
  if (pass) r.rank++;
  if (!same) return pass ? `소식: 라라가 ${RANKS[r.rank].name} 배우가 됐대요.` : '';
  return pass ? `같은 오디션을 본 라라도 합격! ${RANKS[r.rank].name} 무대에서 다시 만나겠네요.` : '같은 오디션을 본 라라는 이번엔 떨어졌대요. 대기실에서 어깨를 토닥여 줬어요.';
}

// ---------- 이벤트 ----------
const AUDITION_EVENT = {
  title: '시즌 오디션', scene: 'audition',
  text: (s) => {
    const next = s.rank + 1, r = RANK_REQ[next];
    return `다음 시즌 ${RANKS[next].name} 배역 오디션이 열려요! 조건: 노래·춤·연기 평균 ${r.avg}, 인기 ${r.fame}, 무대 경력 ${r.stage}회, 팬 ${fmtFans(r.fans)}명${r.charm ? `, 매력 ${r.charm}` : ''}.`;
  },
  choices: [
    { label: '오디션 도전!', run: async (s, api) => {
        const r = await api.mini('audition');
        if (!r) return { msg: '오디션 도중에 무대를 내려왔어요… 이번 시즌은 포기. 내년에 다시 도전!', fx: { stress: 4 } };
        return auditionResult(s, r.score);
      } },
    { label: '이번엔 패스', run: () => ({ msg: '이번 시즌은 지금 배역에 집중하기로 했어요.', fx: { stress: -4 } }) },
  ],
};

const AWARD_NAMES = ['신인상', '조연상', '주연상', '올해의 배우상'];
const AWARDS_EVENT = {
  title: '연말 뮤지컬 어워즈', scene: 'awards',
  auto: (s, rnd = Math.random) => {
    const { year } = calendar(s.idx);
    const score = s.stats.fame * 0.5 + s.rank * 12 + avg3(s) * 0.3 + s.counts.yearStage * 4 + Math.log10(s.fans + 1) * 3 + randR(0, 10, rnd);
    const award = s.rank === 0 && year > 3 ? '앙상블 특별상' : AWARD_NAMES[s.rank];
    let msg, fx;
    const r = rivalOf(s), rivalUp = r.rank === s.rank && rnd() < 0.5;
    if (s.counts.yearStage > 0 && score >= 75) { msg = `${award} 수상! 트로피를 들고 펑펑 울었어요.` + (rivalUp ? ' 같은 후보였던 라라가 제일 먼저 박수를 쳐 줬어요.' : ''); fx = { fame: 6, stress: -10, awards: 1 }; }
    else if (s.counts.yearStage > 0 && score >= 58) {
      if (rivalUp) { r.awards++; msg = `${award} 후보에 올랐지만… 수상자는 라라! 진심으로 축하해 줬어요.`; fx = { fame: 2, stress: 3 }; }
      else { msg = `${award} 후보에 올랐어요! 아쉽지만 이름이 불린 것만으로도 영광.`; fx = { fame: 2 }; }
    }
    else { msg = '객석에서 동료들의 수상을 축하했어요. 언젠가 나도!'; fx = { stress: -3 }; }
    return yearEnd(s, { msg, fx });
  },
};
// 한 해 마무리: 공연을 쉬면 인기가 식고, 나이가 들면 몸이 무거워진다 (어워즈가 없는 해에도 똑같이)
function yearEnd(s, out) {
  const fx = out.fx = Object.assign({}, out.fx || {});
  fx.fame = (fx.fame || 0) - (s.counts.yearStage === 0 ? 6 : 3);
  if (calendar(s.idx).year >= 13) { fx.dance = (fx.dance || 0) - 2; fx.hpMax = (fx.hpMax || 0) - 2; out.msg += '\n(해가 갈수록 몸이 조금씩 무거워져요)'; }
  fx.yearStage = -s.counts.yearStage;
  return out;
}
// 어워즈는 홀수 해와 마지막 해에만. 나머지 해의 연말엔 이 중 하나
const isAwardsYear = (year) => year % 2 === 1 || year === TOTAL_YEARS;
const YE = (run) => (s, api) => Promise.resolve(run(s, api)).then((out) => yearEnd(s, out));
const YEAR_END_EVENTS = [
  { title: '극단 송년회', scene: 'cafe', text: '올해 함께한 배우·스태프들이 모인 송년회! 다들 한 해 수고했다며 잔을 부딪쳐요.',
    choices: [
      { label: '끝까지 함께 논다', run: YE(() => ({ msg: '노래방에서 넘버 메들리를 부르다 목이 쉬었어요. 그래도 동료들과 한층 가까워졌어요.', fx: { charm: 2, stress: -8, hp: -5 } })) },
      { label: '일찍 들어가 쉰다', run: YE(() => ({ msg: '인사만 하고 먼저 나왔어요. 따뜻한 이불 속에서 푹 잤어요.', fx: { hp: 8, stress: -4 } })) },
    ] },
  { title: '팬들과 연말 파티', scene: 'fanmeet', text: '팬카페에서 작은 연말 파티를 열어 줬어요. 직접 가 볼까요?',
    choices: [
      { label: '깜짝 방문한다', run: YE((s) => ({ msg: '문을 열고 들어서자 비명 같은 환호! 팬들과 케이크를 나눠 먹고 사진도 잔뜩 찍었어요.', fx: { fans: 40 + Math.round(s.fans * 0.015), charm: 1, hp: -4, stress: -4 } })) },
      { label: '영상 편지를 보낸다', run: YE(() => ({ msg: '"올해도 고마웠어요!" 짧은 영상 하나에 팬카페가 밤새 들썩였대요.', fx: { fans: 20, stress: -3 } })) },
    ] },
  { title: '송년 갈라 콘서트', scene: 'concert', text: '여러 작품의 배우들이 모이는 송년 갈라 콘서트에 초대받았어요. 한 곡을 불러 달래요.',
    choices: [
      { label: '무대에 선다', run: YE(() => ({ msg: '다른 작품 배우들과 듀엣으로 부른 넘버에 기립 박수가 터졌어요.', fx: { vocal: 2, fame: 2, hp: -6, stress: 2 } })) },
      { label: '객석에서 응원한다', run: YE(() => ({ msg: '객석에서 다른 배우들의 무대를 보며 많이 배웠어요.', fx: { acting: 1, stress: -5 } })) },
    ] },
  { title: '한 해 돌아보기', scene: 'outing',
    auto: (s) => yearEnd(s, { msg: s.counts.yearStage > 0
      ? `올해 무대에 ${s.counts.yearStage}번 섰어요. 당근밭 언덕에서 한 해를 돌아보며 내년 다짐을 적었어요.`
      : '올해는 무대에 서지 못했어요. 당근밭 언덕에서 내년엔 꼭 무대에 서자고 다짐했어요.', fx: { stress: -6 } }) },
];

const XMAS_EVENT = {
  title: '크리스마스 특별 공연', scene: 'concert', text: (s) => `${isAwardsYear(calendar(s.idx).year) ? '연말 어워즈가 끝나고' : '한 해를 마무리하며'}, 크리스마스 이브 특별 공연에 초대받았어요!`,
  choices: [
    { label: '산타 모자 쓰고 출연!', run: (s) => ({ msg: '캐럴 메들리에 객석이 함께 노래했어요. 하얀 종이 눈이 무대 위로 펑펑!', fx: { fans: 60 + Math.round(s.fans * 0.02), charm: 1, hp: -8, stress: -3 } }) },
    { label: '집에서 쉬며 보낸다', run: () => ({ msg: '따뜻한 당근 수프와 함께 조용한 크리스마스. 한 해를 돌아봤어요.', fx: { hp: 10, stress: -6 } }) },
  ],
};

const MILESTONES = {
  '1-0': { title: '데뷔 1년차의 봄', scene: 'perform',
    text: (s) => `${s.debut ? `〈${s.debut.title}〉 ${s.debut.role}${s.debut.role === '앙상블' ? '' : '으'}` : '〈달토끼의 노래〉 앙상블'}로 데뷔한 ${josa(s.name, '이', '가')} 맞는 첫 봄. 진짜 배우 인생이 지금부터 시작이에요!`,
    auto: () => ({ msg: '"20년 뒤엔 꼭 이 극장 한가운데 서 있을 거야."', fx: { stress: -5 } }) },
  '3-0': { title: '첫 팬미팅', scene: 'busk', text: '작은 카페에서 첫 팬미팅을 열자는 제안이 왔어요.',
    choices: [
      { label: '열어 볼래!', run: (s) => s.fans >= 200
        ? { msg: `${fmtFans(s.fans)}명의 팬 중 백 명이 찾아왔어요! 손편지를 한가득 받았어요.`, fx: { fame: 5, charm: 3, hp: -10, fans: 120 } }
        : { msg: '팬은 열 명뿐이었지만, 그래서 더 오래 이야기했어요.', fx: { charm: 2, hp: -6, fans: 30 } } },
      { label: '아직 이르다', run: () => ({ msg: '조금 더 유명해지면 열기로 했어요.', fx: { stress: -3 } }) },
    ] },
  '4-0': { title: '비비의 노트', scene: 'study', ttokki: true,
    text: '비비네 작업실 책상 위에 낡은 노트가 펼쳐져 있어요. 빼곡한 무대 동선과 조명 큐… "보고 싶으면 봐. 별거 아니야."',
    choices: [
      { label: '같이 넘겨 본다', run: () => ({ msg: '비비가 한 장 한 장 설명해 줬어요. "무대는 계산이야. 근데 마지막 한 칸은 늘 비워 둬. 배우 몫이거든."', fx: { direct: 4, intellect: 2 }, ttokki: 1, story: '비비의 무대 노트를 함께 봤어요' }) },
      { label: '다음에 볼게', run: () => ({ msg: '"그래, 다음에." 비비가 노트를 조용히 덮었어요.', fx: { stress: -2 } }) },
    ] },
  '6-0': { title: '라라의 슬럼프', scene: 'acting', rival: true,
    text: '늘 당당하던 라라가 오디션에서 연달아 떨어졌대요. 연습실 구석에서 혼자 악보만 보고 있어요.',
    choices: [
      { label: '같이 연습하자고 한다', run: () => ({ msg: '"…동정은 사양이야." 그러면서도 라라는 밤늦게까지 함께 화음을 맞췄어요.', fx: { vocal: 2, hp: -6 }, bond: 1, story: '슬럼프에 빠진 라라와 밤새 연습' }) },
      { label: '모른 척 지나간다', run: () => ({ msg: '지금은 혼자 있고 싶을 거라 생각했어요. 다음 날 라라는 아무렇지 않은 척 인사했어요.', fx: { stress: -2 } }) },
    ] },
  '8-0': { title: '비비의 꿈', scene: 'study', ttokki: true,
    text: (s) => ((s.ttokki && s.ttokki.aff) >= 4
      ? '비비가 처음으로 망설이며 말했어요. "…나, 언젠가 작은 극단을 만들고 싶어. 배우는 네가 해 줬으면 하고. 확률은 계산 안 해 봤어. 처음으로."'
      : '비비가 뭔가 말하려다 그만뒀어요. "…아니야. 나중에." (비비와 더 친해지면 들을 수 있을지도)'),
    choices: [
      { label: '같이 하자!', need: (s) => (s.ttokki && s.ttokki.aff) >= 4, run: () => ({ msg: '비비가 안경을 고쳐 쓰며 웃었어요. "…좋아. 그럼 이제부터 이건 계획이야."', fx: { stress: -6 }, ttokki: 2, flag: 'tkDream', story: '비비의 꿈: 우리만의 극단' }) },
      { label: '응원만 할게', run: (s) => ({ msg: (s.ttokki && s.ttokki.aff) >= 4 ? '"응. 그것도 충분해." 비비가 노트에 뭔가를 적었어요.' : '비비는 다시 노트북 화면으로 눈을 돌렸어요.', fx: { stress: -2 }, ttokki: 1 }) },
    ] },
  '11-0': { title: '라라의 재기', scene: 'acting', rival: true,
    text: '슬럼프를 털어낸 라라가 새 작품 주연으로 돌아왔어요. 오늘이 첫 공연이래요.',
    choices: [
      { label: '꽃다발을 보낸다', run: () => ({ msg: '커튼콜 때 라라가 꽃다발을 높이 들어 보였어요. 객석 어딘가의 나를 향해서.', fx: { charm: 1, stress: -4 }, bond: 1, story: '라라의 재기 무대에 꽃다발' }) },
      { label: '객석에서 조용히 본다', run: () => ({ msg: '라라의 고음이 객석을 꽉 채웠어요. 멋있었어요.', fx: { acting: 1, stress: -2 } }) },
    ] },
  '13-0': { title: '극단의 첫 걸음', scene: 'study', ttokki: true,
    text: (s) => (s.flags.tkDream
      ? '비비가 소극장 대관 계약서를 내밀어요. "대관비가 조금 모자라. 같이 내 줄래? 거절해도 계산엔 영향 없어. …아마도."'
      : '비비가 혼자 소극장 앞을 서성이는 걸 봤어요. 무슨 일일까요?'),
    choices: [
      { label: '대관비 보태기 (-150)', show: (s) => !!s.flags.tkDream, need: (s) => s.flags.tkDream && s.money >= 150, run: () => ({ msg: '작은 소극장 문 위에 비비가 직접 쓴 간판이 걸렸어요. 〈극단 당근노트〉.', fx: { money: -150, direct: 5 }, ttokki: 2, flag: 'troupe', story: '〈극단 당근노트〉 창단 준비' }) },
      { label: '지금은 무리야', run: () => ({ msg: '"그래, 무리할 필요는 없어." 비비는 계약서를 서랍에 넣었어요.', fx: { stress: -2 } }) },
    ] },
  '15-0': { title: '라라의 제안', scene: 'concert', rival: true,
    text: (s) => ((s.flags.laraBond || 0) >= 2
      ? '라라가 먼저 찾아왔어요. "20주년에… 같이 무대 서지 않을래? 듀오 콘서트. 너 아니면 재미없어서."'
      : '라라가 멀리서 손을 흔들고 지나갔어요. 우리는 아직 라이벌이에요.'),
    choices: [
      { label: '좋아, 같이 서자!', need: (s) => (s.flags.laraBond || 0) >= 2, run: () => ({ msg: '"약속이다. 연습 빼먹으면 가만 안 둬." 라라가 새끼손가락을 내밀었어요.', fx: { fame: 2, stress: -5 }, flag: 'duo', story: '라라와 20주년 듀오 콘서트 약속' }) },
      { label: '각자의 무대에서 만나자', run: () => ({ msg: '라이벌은 라이벌답게. 그래도 서로의 공연은 꼭 보러 가기로 했어요.', fx: { stress: -3 } }) },
    ] },
  '5-0': { title: '대학원 진학', scene: 'classroom', text: '뮤지컬 대학원에서 장학 입학 제안이 왔어요. 등록금은 당근 150개.',
    choices: [
      { label: '진학한다 (-150)', need: (s) => s.money >= 150, run: () => ({ msg: '낮엔 무대, 밤엔 논문! 뮤지컬을 보는 눈이 넓어졌어요.', fx: { money: -150, intellect: 10, stress: 8 }, flag: 'grad' }) },
      { label: '무대가 먼저야', run: () => ({ msg: '공부는 나중에. 지금은 무대에 집중!', fx: { stress: -3 } }) },
    ] },
  '7-0': { title: '조연출 제안', scene: 'director', text: '존경하는 연출가가 다음 작품 조연출을 해 보지 않겠냐고 물어요.',
    choices: [
      { label: '해 볼게요', run: () => ({ msg: '배우일 땐 몰랐던 무대 뒤의 세상! 연출의 재미에 눈을 떴어요.', fx: { direct: 10, assist: 2, stress: 10 } }) },
      { label: '배우에 집중할래요', run: () => ({ msg: '정중히 거절했어요. 연출가는 "언제든 환영"이래요.', fx: { acting: 1 } }) },
    ] },
  '9-0': { title: '드라마 캐스팅', scene: 'shoot', text: '주말 드라마 〈당근밭의 봄〉에서 출연 제의가 왔어요!',
    // 인기가 모자라면 주연급 제의 대신 단역 제의가 온다
    useAlt: (s) => s.stats.fame < 30,
    alt: { title: '드라마 단역 제의', text: '주말 드라마 〈당근밭의 봄〉 제작진이 "작은 역이지만 한 회 나와 줄 수 있어요?" 하고 연락했어요.',
      choices: [
        { label: '단역으로 출연한다', run: () => ({ msg: '대사는 두 줄뿐이었지만, 방송 다음 날 "그 토끼 누구야?" 하는 글이 올라왔어요.', fx: { screen: 1, fame: 2, money: 60, stress: 4 } }) },
        { label: '무대를 지킬래', run: () => ({ msg: '"제 자리는 무대예요." 팬들이 더 좋아해 줬어요.', fx: { charm: 2 } }) },
      ] },
    choices: [
      { label: '출연한다', need: (s) => s.stats.fame >= 30, run: () => ({ msg: '첫 드라마가 대박! 길에서 알아보는 사람이 확 늘었어요.', fx: { screen: 3, fame: 8, money: 200, acting: 3, stress: 10 } }) },
      { label: '무대를 지킬래', run: () => ({ msg: '"제 자리는 무대예요." 팬들이 더 좋아해 줬어요.', fx: { charm: 2 } }) },
    ] },
  '10-0': { title: '데뷔 10주년', scene: 'perform',
    auto: (s) => ({ msg: `벌써 데뷔 10년! 지금은 ${RANKS[s.rank].name} 배우, 무대 경력 ${s.counts.stage}회. 동료들이 깜짝 파티를 열어 줬어요.`, fx: { fame: 3, stress: -10 } }) },
  '12-0': { title: '친구의 사업 제안', scene: 'cafe', text: '오랜 친구 다람이가 당근 카페 2호점을 같이 내자고 해요. 투자금은 당근 200개.',
    choices: [
      { label: '투자한다 (-200)', need: (s) => s.money >= 200, run: () => ({ msg: '2호점이 문전성시! 사업 보는 눈이 생겼어요.', fx: { money: -200, biz: 12, side: 3 } }) },
      { label: '거절한다', run: () => ({ msg: '응원만 하기로 했어요. 오픈 날 화환을 보냈어요.', fx: { charm: 1 } }) },
    ] },
  '14-0': { title: '겸임교수 제의', scene: 'classroom', text: '뮤지컬학과에서 겸임교수로 강의해 달라는 제의가 왔어요.',
    // 교양이 모자라면 교수 제의 대신 받을 수 있는 특강 제의가 온다
    useAlt: (s) => s.stats.intellect < 40,
    alt: { title: '모교 특강 제의', text: '모교 뮤지컬학과에서 특강을 한 번 해 달라는 연락이 왔어요. "교양을 더 쌓으시면 정식 교수로 모시고 싶어요."',
      choices: [
        { label: '특강을 한다', run: () => ({ msg: '떨리는 첫 특강! 질문이 쏟아져서 시간이 모자랐어요. 공부를 더 해 보고 싶어졌어요.', fx: { teach: 1, intellect: 3, stress: 3 } }) },
        { label: '다음에 할게요', run: () => ({ msg: '"그럼 다음 학기에 다시 연락드릴게요!"', fx: { stress: -2 } }) },
      ] },
    choices: [
      { label: '수락한다', need: (s) => s.stats.intellect >= 40, run: () => ({ msg: '첫 강의 날, 학생들의 반짝이는 눈을 보고 가슴이 뛰었어요.', fx: { teach: 4, intellect: 6, stress: 5 } }) },
      { label: '아직은 배우로', run: () => ({ msg: '가르치는 건 조금 더 나중에.', fx: { stress: -3 } }) },
    ] },
  '16-0': { title: '몸이 예전 같지 않아', scene: 'rest',
    auto: () => ({ msg: '점프 한 번에 무릎이 시큰… 대신 대사 한 줄의 무게는 그 어느 때보다 깊어졌어요.', fx: { dance: -3, hpMax: -4, acting: 3 } }) },
  '18-0': { title: '후배들의 롤모델', scene: 'classroom',
    auto: (s) => (s.rank >= 2
      ? { msg: '신인 배우 인터뷰마다 롤모델로 내 이름이 나와요!', fx: { fame: 3, charm: 3 } }
      : { msg: '후배들이 연기 상담을 하러 찾아와요. 어느새 든든한 선배가 됐어요.', fx: { charm: 3, teach: 1 } }) },
  '17-0': { title: '데뷔작 재연 제안', scene: 'perform',
    text: (s) => `${s.debut ? `데뷔작 〈${s.debut.title}〉` : '데뷔작'}이 다시 무대에 오른대요! 제작사에서 "이번엔 주인공의 스승 역으로 와 달라"고 연락이 왔어요.`,
    choices: [
      { label: '출연한다', run: () => ({ msg: '16년 전 앙상블 끝자리에 서 있던 그 무대. 이번엔 한가운데서 후배들의 등을 밀어 줬어요. 커튼콜에 눈물이 왈칵.', fx: { acting: 3, fame: 3, fans: 300, hp: -10, stress: -4 }, story: '데뷔작 재연 무대에 스승 역으로 출연' }) },
      { label: '객석에서 응원한다', run: () => ({ msg: '맨 뒷줄에 앉아 데뷔 때의 나를 닮은 신인을 바라봤어요. 다 괜찮을 거야, 아쟈아쟈!', fx: { stress: -10, charm: 2 } }) },
    ] },
  '19-0': { title: '20주년을 앞두고', scene: 'study', ttokki: true,
    text: (s) => `20주년이 1년 남았어요. 비비가 노트를 펼쳤어요. "기념 무대, 뭘 하고 싶어? 숫자로 말해 줄 테니까 고르기만 해."${s.flags.duo ? ' 라라에게서도 "연습 시작할까?" 문자가 왔어요.' : ''}`,
    choices: [
      { label: '비비와 기념 공연 기획', run: () => ({ msg: '밤새 비비와 셋리스트를 짰어요. "20년 치 데이터 중에 제일 좋은 장면만 골랐어." 비비가 처음으로 먼저 웃었어요.', fx: { direct: 3, stress: -4 }, ttokki: 1, story: '비비와 20주년 기념 무대 기획' }) },
      { label: '라라에게 연락한다', run: (s) => ({ msg: '"늦었어. 나는 벌써 연습 중이거든?" 라라의 목소리가 들떠 있었어요. 마지막 1년, 둘 다 진심이에요.', fx: { vocal: 2, stress: -3 }, bond: 1, rivalLog: '20주년을 앞두고 라라와 다시 손잡음' }) },
      { label: '20년 회고록을 쓴다', run: () => ({ msg: '첫 오디션, 첫 커튼콜, 첫 트로피… 쓰다 보니 공책 세 권이 됐어요. 다 소중한 기록이에요.', fx: { intellect: 3, charm: 1, stress: -6 } }) },
    ] },
  '20-0': { title: '마지막 봄', scene: 'room',
    text: (s) => `데뷔 20년차의 봄. 방 안을 둘러보니 트로피 ${s.counts.awards}개, 무대 ${s.counts.stage}회, 팬레터 ${s.counts.letters || 0}통이 쌓여 있어요.`,
    auto: (s) => ({ msg: `"${s.name}, 20년 동안 수고했어. 마지막 1년도 힘!!!내자!" 거울 속 내가 웃었어요.`, fx: { stress: -8, hp: 10 } }) },
};

const RANDOM_EVENTS = [
  // ---------- 동기 포포 (춤만 잘 추는 친구) ----------
  { title: '포포의 댄스 배틀', scene: 'busk', popo: true, cond: (s) => calendar(s.idx).year >= 2 && !s.flags.evPopo1,
    text: '동기 포포가 길거리 댄스 배틀에 도전장을 내밀었어요. "노래는 몰라도 춤은 내가 1등이지!"',
    choices: [
      { label: '배틀에 응한다 (탭댄스)', run: async (s, ctx) => { const r = await ctx.mini('tap'); const win = r && r.score >= 0.6;
        return win ? { msg: '탁! 탁! 마지막 탭에 포포가 엄지를 척. "인정! 너 춤도 되는구나?"', fx: { dance: 3, fame: 1 }, popo: 1, flag: 'evPopo1', friendLog: '포포와의 댄스 배틀에서 승리' }
          : { msg: '포포의 발이 번개처럼 빨랐어요. "다음에 또 붙자!" 포포가 웃으며 손을 내밀었어요.', fx: { dance: 2, stress: 3 }, popo: 1, flag: 'evPopo1', friendLog: '포포와 댄스 배틀' }; } },
      { label: '구경만 할래', run: () => ({ msg: '포포의 헤드스핀에 거리가 들썩! 영상 조회수가 10만을 넘었대요.', fx: { stress: -4 }, flag: 'evPopo1' }) },
    ] },
  { title: '포포의 고민', scene: 'dance', popo: true, cond: (s) => calendar(s.idx).year >= 6 && s.flags.evPopo1 && !s.flags.evPopo2,
    text: '노래 오디션에서 또 떨어진 포포가 시무룩해요. "역시 난 춤밖에 없나 봐…"',
    choices: [
      { label: '노래 연습을 도와준다', run: () => ({ msg: '둘이서 밤새 화음을 맞췄어요. 포포의 고음이 조금 덜 떨려요. "고마워, 진짜로."', fx: { vocal: 1, charm: 1, hp: -6 }, popo: 1, flag: 'evPopo2' }) },
      { label: '"춤도 엄청난 재능이야!"', run: () => ({ msg: '"…그치? 내 춤 멋있지?" 포포가 그 자리에서 공중제비를 돌았어요.', fx: { stress: -4 }, popo: 1, flag: 'evPopo2' }) },
    ] },
  { title: '포포의 안무 부탁', scene: 'dance', popo: true, cond: (s) => calendar(s.idx).year >= 10 && s.flags.evPopo2 && !s.flags.evPopo3,
    text: '안무가로 데뷔한 포포가 새 작품 안무를 내 몸으로 먼저 맞춰 보고 싶대요. "너라면 내 동작 다 소화할걸?"',
    choices: [
      { label: '같이 맞춰 본다', run: () => ({ msg: '땀범벅이 될 때까지 연습실을 굴렀어요. 포포의 안무 노트 첫 장에 내 이름이 적혔어요.', fx: { dance: 3, hp: -10 }, popo: 1, flag: 'evPopo3', friendLog: '포포의 첫 안무를 함께 맞춤' }) },
      { label: '바빠서 다음에', run: () => ({ msg: '"알았어, 대신 첫 공연은 꼭 보러 와!" 포포가 티켓을 두 장 건넸어요.', fx: { stress: -2 }, flag: 'evPopo3' }) },
    ] },
  // ---------- 동기 샤샤 (방송 쪽으로 간 친구) ----------
  { title: '샤샤의 카메오 제안', scene: 'shoot', shasha: true, cond: (s) => calendar(s.idx).year >= 3 && !s.flags.evSha1,
    text: '드라마 주연으로 뜬 동기 샤샤에게서 연락이 왔어요. "내 드라마에 카메오로 한 장면만 나와 줘! 제발~"',
    choices: [
      { label: '출연한다', run: (s) => ({ msg: '한 장면이었는데 "그 토끼 누구야?"가 실시간 검색어에 올랐어요! 샤샤가 하이파이브를 했어요.', fx: { fame: 2, fans: 200 + Math.round(s.fans * 0.02), screen: 1, hp: -8 }, shasha: 1, flag: 'evSha1', friendLog: '샤샤의 드라마에 카메오 출연' }) },
      { label: '무대가 먼저야', run: () => ({ msg: '"역시 넌 무대 체질이야." 샤샤가 응원 커피차를 보내 줬어요.', fx: { stress: -3 }, flag: 'evSha1' }) },
    ] },
  { title: '샤샤의 예능 초대', scene: 'filmset', shasha: true, cond: (s) => calendar(s.idx).year >= 7 && s.flags.evSha1 && !s.flags.evSha2,
    text: '샤샤가 진행하는 예능 〈토끼네 식탁〉에 게스트로 초대받았어요. 학교 다닐 때 흑역사가 나올지도…?',
    choices: [
      { label: '나간다', run: (s) => ({ msg: '졸업 공연 때 넘어진 영상이 공개됐어요! 그래도 스튜디오가 웃음바다. 다음 날 팬이 확 늘었어요.', fx: { charm: 2, fans: 300 + Math.round(s.fans * 0.02) }, shasha: 1, flag: 'evSha2' }) },
      { label: '정중히 사양', run: () => ({ msg: '"아쉽다~ 그럼 다음 시즌엔 꼭!" 샤샤가 사인 앨범을 보내 줬어요.', fx: { stress: -2 }, flag: 'evSha2' }) },
    ] },
  { title: '샤샤의 전화', scene: 'room', shasha: true, cond: (s) => calendar(s.idx).year >= 12 && s.flags.evSha2 && !s.flags.evSha3,
    text: '밤늦게 샤샤에게서 전화가 왔어요.',
    auto: () => ({ msg: '"가끔 무대가 그리워. 카메라 앞에선 커튼콜이 없거든. …너는 끝까지 무대에 있어 줘." 한참 동안 학교 얘기를 했어요.', fx: { stress: -5, acting: 1 }, shasha: 1, flag: 'evSha3', friendLog: '샤샤와 밤새 학교 시절 이야기' }) },
  // ---------- 후반부(14년차~) 이벤트 ----------
  { title: '후배 토끼의 부탁', scene: 'classroom', cond: (s) => calendar(s.idx).year >= 14,
    text: '오디션을 앞둔 후배 토끼 "토리"가 찾아왔어요. "선배님, 한 번만 봐 주세요!" 귀가 바들바들 떨려요.',
    choices: [
      { label: '레슨해 준다', run: () => ({ msg: '"떨려도 괜찮아. 떨리는 건 진심이라는 뜻이야." 토리가 합격 소식을 들고 다시 찾아왔어요!', fx: { charm: 2, intellect: 1, teach: 1, hp: -6, stress: -3 }, story: '후배 토리의 오디션을 도와줌' }) },
      { label: '바빠서 다음에', run: () => ({ msg: '미안한 마음에 응원 쪽지를 써서 보냈어요. "아쟈아쟈! 너는 할 수 있어."', fx: { stress: 2 } }) },
    ] },
  { title: '선배의 은퇴 공연', scene: 'perform', cond: (s) => calendar(s.idx).year >= 14,
    text: '신인 시절 나를 챙겨 주던 선배가 은퇴 공연을 해요. 무대 위로 한 소절만 같이 불러 달래요.',
    choices: [
      { label: '함께 무대에 선다', run: () => ({ msg: '선배의 손을 잡고 마지막 넘버를 불렀어요. "이제 네 차례야." 무대를 넘겨받은 기분이에요.', fx: { vocal: 2, fame: 2, fans: 200, hp: -8, stress: -2 }, story: '선배의 은퇴 공연에서 마지막 넘버를 함께 부름' }) },
      { label: '꽃다발을 들고 객석에', run: () => ({ msg: '맨 앞줄에서 제일 큰 꽃다발을 건넸어요. 선배가 울면서 웃었어요.', fx: { charm: 2, stress: -6 } }) },
    ] },
  { title: '첫 팬의 편지', scene: 'room', cond: (s) => calendar(s.idx).year >= 15,
    auto: (s) => ({ msg: `"데뷔 1년차 때 앙상블 끝자리의 ${s.name} 배우님을 처음 봤어요. 그때부터 지금까지, 저는 계속 1호 팬이에요." 편지를 꼭 안았어요.`, fx: { stress: -10, charm: 1, letters: 1 } }) },
  { title: '인생 인터뷰', scene: 'shoot', cond: (s) => calendar(s.idx).year >= 14,
    text: '잡지 인터뷰 마지막 질문. "배우 인생을 한 단어로 말한다면?"',
    choices: [
      { label: '"깡충!"', run: () => ({ msg: '"넘어져도 다시 뛰었으니까요." 기사 제목이 됐어요. 〈깡충, 20년〉.', fx: { fame: 3, charm: 1 } }) },
      { label: '"커튼콜"', run: () => ({ msg: '"매일 끝나는 순간이 제일 행복했어요." 독자 투표 \'올해의 인터뷰\' 1위!', fx: { fame: 2, fans: 150 } }) },
      { label: '"당근"', run: () => ({ msg: '기자가 빵 터졌어요. "역시 토끼다워요!" 당근 광고 섭외가 들어왔어요.', fx: { money: 120, charm: 2 } }) },
    ] },
  { title: '오디션 심사위원 제의', scene: 'audition', cond: (s) => calendar(s.idx).year >= 15,
    text: '신인 오디션 심사위원을 맡아 달라는 제안이 왔어요. 20년 전 내가 섰던 그 자리예요.',
    choices: [
      { label: '심사위원석에 앉는다', run: () => ({ msg: '떨리는 지원자를 보니 20년 전 내가 생각났어요. 제일 따뜻한 심사평을 남겼어요.', fx: { direct: 2, intellect: 2, fame: 1 }, story: '신인 오디션 심사위원으로 참여' }) },
      { label: '아직은 무대가 좋아', run: () => ({ msg: '"저는 아직 지원자 쪽이 좋아요!" 정중히 사양하고 연습실로 향했어요.', fx: { acting: 2, stress: 2 } }) },
    ] },
  { title: '벚꽃 버스킹', scene: 'busk', text: '공원에 벚꽃이 활짝 폈어요. 꽃잎 아래서 노래해 볼까요?',
    choices: [
      { label: '노래한다', run: (s) => ({ msg: '꽃잎이 흩날리는 무대! 지나가던 사람들이 하나둘 멈춰 섰어요.', fx: { vocal: 1, fans: 40 + s.stats.fame * 4, stress: -4 } }) },
      { label: '꽃구경만 할래', run: () => ({ msg: '벤치에 앉아 꽃잎 비를 맞았어요. 마음이 말랑해졌어요.', fx: { stress: -7 } }) },
    ] },
  { title: '공연 중 정전!', scene: 'acting', cond: (s) => s.contracts.length > 0, text: '2막 한가운데, 극장 전체가 깜깜해졌어요! 객석이 술렁여요.',
    choices: [
      { label: '아카펠라로 이어 부른다', run: () => ({ msg: '어둠 속에서 목소리만으로 넘버를 끝까지! 불이 들어오자 기립 박수가 터졌어요.', fx: { vocal: 2, fame: 2, stress: 4 } }) },
      { label: '침착하게 기다린다', run: () => ({ msg: '10분 뒤 공연이 재개됐어요. 관객들이 "괜찮아요!" 하고 박수를 쳐 줬어요.', fx: { stress: 2, charm: 1 } }) },
    ] },
  // ---- 후반 당근 쓰기: 당근이 넉넉할 때 자주 나온다 (rich) ----
  { title: '후배들의 창작 뮤지컬', scene: 'perform', rich: true, cond: (s) => calendar(s.idx).year >= 8 && s.money >= 800,
    text: '후배들이 직접 만든 창작 뮤지컬이 제작비가 모자라 막을 못 올릴 위기래요. 필요한 건 당근 800개.',
    choices: [
      { label: '제작비를 후원한다 (-800)', need: (s) => s.money >= 800, run: () => ({ msg: '첫 공연 날, 커튼콜에서 후배들이 객석의 나를 가리키며 고개를 숙였어요. "이 무대는 선배님 덕분이에요!"', fx: { money: -800, fame: 3, charm: 2, stress: -6 } }) },
      { label: '응원 메시지만 보낸다', run: () => ({ msg: '"꼭 올라갈 거야, 힘내!" 짧은 응원에도 후배들이 기운을 냈대요.', fx: { charm: 1 } }) },
    ] },
  { title: '모교 장학금', scene: 'classroom', rich: true, cond: (s) => calendar(s.idx).year >= 10 && s.money >= 1200,
    text: '모교 뮤지컬학과에서 연락이 왔어요. 형편이 어려운 신입생들이 레슨비 때문에 꿈을 접으려 한대요.',
    choices: [
      { label: '장학금을 만든다 (-1200)', need: (s) => s.money >= 1200, run: (s) => ({ msg: `〈${s.name} 장학금〉 첫 수여식. 무대에 오른 신입생이 말했어요. "저도 선배님처럼 될게요."`, fx: { money: -1200, intellect: 3, fame: 3, stress: -8 } }) },
      { label: '특강으로 돕는다', run: () => ({ msg: '하루 특강을 열었어요. 학생들 눈빛이 반짝반짝했어요.', fx: { intellect: 1, hp: -4 } }) },
    ] },
  { title: '팬 감사 무료 공연', scene: 'concert', rich: true, cond: (s) => calendar(s.idx).year >= 9 && s.fans >= 5000 && s.money >= 1000,
    text: '늘 응원해 준 팬들에게 보답하고 싶어요. 극장을 빌려 무료 공연을 열면 당근 1,000개가 들어요.',
    choices: [
      { label: '무료 공연을 연다 (-1000)', need: (s) => s.money >= 1000, run: (s) => ({ msg: '객석이 순식간에 가득 찼어요! 처음 온 관객들도 팬이 되어 돌아갔어요.', fx: { money: -1000, fans: Math.round(600 + s.fans * 0.06), charm: 2, hp: -8 } }) },
      { label: 'SNS로 감사 인사만 한다', run: () => ({ msg: '정성껏 쓴 손편지 사진에 팬들이 하트를 잔뜩 눌렀어요.', fx: { fans: 80 } }) },
    ] },
  { title: '낡은 소극장', scene: 'pro_theater', rich: true, cond: (s) => calendar(s.idx).year >= 12 && s.money >= 2000,
    text: '신인 시절 자주 서던 소극장이 낡아서 문을 닫는대요. 객석과 조명을 새로 고치려면 당근 2,000개가 필요해요.',
    choices: [
      { label: '극장을 고쳐 살린다 (-2000)', need: (s) => s.money >= 2000, run: (s) => ({ msg: `새 단장한 극장 입구에 작은 명판이 붙었어요. "이 무대를 지켜 준 배우 ${s.name}." 다시 신인들의 무대가 열렸어요.`, fx: { money: -2000, fame: 4, direct: 3, charm: 2, stress: -10 } }) },
      { label: '마지막 공연을 보러 간다', run: () => ({ msg: '마지막 공연 날, 맨 뒷줄에 앉아 오래오래 박수를 쳤어요.', fx: { stress: -4 } }) },
    ] },
  { title: '당근밭 별장', scene: 'carrotfield', rich: true, cond: (s) => calendar(s.idx).year >= 14 && s.money >= 3000 && !s.flags.villa,
    text: '언제든 쉬러 갈 수 있는 작은 당근밭 별장이 매물로 나왔어요. 값은 당근 3,000개.',
    choices: [
      { label: '별장을 산다 (-3000)', need: (s) => s.money >= 3000, run: () => ({ msg: '공연이 끝나면 당근밭 별장에서 푹 쉬어요. 몸이 한결 튼튼해졌어요! (최대 체력 +10)', fx: { money: -3000, hpMax: 10, hp: 20, stress: -20 }, flag: 'villa' }) },
      { label: '아직은 무대가 먼저', run: () => ({ msg: '별장 사진만 저장해 두었어요. 언젠가는!', fx: { stress: -2 } }) },
    ] },
  { title: '후배의 첫 무대', scene: 'perform', cond: (s) => calendar(s.idx).year >= 5,
    auto: () => ({ msg: '아끼던 후배가 첫 무대에 섰어요. 떨리는 손을 꼭 잡아 줬더니, 커튼콜 때 나를 보고 울먹였어요.', fx: { charm: 1, intellect: 1, stress: -3 } }) },
  { title: '팬클럽 이름 짓기', scene: 'fanmeet', cond: (s) => s.fans >= 1000 && !s.flags.fanclub, text: '팬들이 팬클럽 이름을 정해 달래요! 어떤 이름이 좋을까요?',
    choices: ['당근단', '반짝귀', '토실토실'].map((n) => ({ label: n, run: () => ({ msg: `오늘부터 우리 팬클럽은 〈${n}〉! 팬들이 응원봉을 흔들며 환호했어요.`, fx: { fans: 120, charm: 1 }, flag: 'fanclub', fanclub: n }) })) },
  { title: '객석에 고양이가!', scene: 'acting', cond: (s) => s.contracts.length > 0,
    auto: () => ({ msg: '극장에 길고양이가 들어와 무대를 가로질렀어요! 애드리브로 "어머, 손님이 오셨네요" 했더니 객석이 뒤집어졌어요.', fx: { fame: 1, charm: 1, stress: -2 } }) },
  { title: '인터뷰 요청', scene: 'shoot', cond: (s) => s.stats.fame >= 20, text: '뮤지컬 잡지에서 인터뷰를 하고 싶대요. 어떻게 대답할까요?',
    choices: [
      { label: '솔직하게 이야기한다', run: () => ({ msg: '실수담까지 털어놓았더니 "가장 토끼 같은 배우"라는 제목으로 실렸어요.', fx: { charm: 2, fame: 1 } }) },
      { label: '준비한 대로 또박또박', run: () => ({ msg: '배역 분석을 차분히 설명했어요. "준비된 배우"라는 평이 붙었어요.', fx: { intellect: 1, acting: 1 } }) },
    ] },
  { title: '목이 칼칼해', scene: 'room', cond: (s) => s.stress >= 40, text: '아침부터 목이 칼칼해요. 오늘 연습, 어떻게 할까요?',
    choices: [
      { label: '도라지차 마시고 쉰다', run: () => ({ msg: '따뜻한 도라지차 한 잔. 목소리가 금세 돌아왔어요.', fx: { hp: 8, stress: -4 } }) },
      { label: '그래도 연습한다', run: () => ({ msg: '목을 아끼며 조심조심 연습했어요. 조금은 늘었지만 지쳤어요.', fx: { vocal: 2, hp: -10, stress: 5 } }) },
    ] },
  { title: '비 오는 퇴근길', scene: 'stagedoor', cond: (s) => s.fans >= 300,
    auto: () => ({ msg: '비가 쏟아지는데도 팬들이 기다리고 있었어요. 오히려 팬들이 내 머리 위로 우산을 씌워 줬어요.', fx: { stress: -6, fans: 40 } }) },
  { title: '비비의 잔소리', scene: 'study', ttokki: true, cond: (s) => s.stress >= 55 && calendar(s.idx).year >= 2,
    auto: (s) => ({ msg: `비비가 문자를 보냈어요. "스트레스 ${s.stress}. 임계치 근접. 오늘은 아무것도 하지 마. 이건 명령이야." …왠지 웃음이 났어요.`, fx: { stress: -8 }, ttokki: 1 }) },
  { title: '라라의 문자', scene: 'room', rival: true, cond: (s) => calendar(s.idx).year >= 3 && s.contracts.length > 0,
    auto: () => ({ msg: '라라에게서 문자가 왔어요. "어제 공연 봤어. 2막 괜찮더라. …이건 비밀이야."', fx: { stress: -4, acting: 1 } }) },
  { title: '비비의 생일', scene: 'study', ttokki: true, cond: (s) => calendar(s.idx).year >= 2 && !s.flags['tb' + calendar(s.idx).year] && !s.flags.tbRecent,
    text: '오늘은 비비 생일! 본인은 "생일은 지구 공전 1회 완료일 뿐"이라는데… 뭘 선물할까?',
    choices: [
      { label: '당근 케이크 (-20)', need: (s) => s.money >= 20, run: (s) => ({ msg: '"당 섭취는 비효율적인데." …그러면서 두 조각 먹었어요. 촛불 끄는 데 0.4초 망설였어요.', fx: { money: -20, stress: -6 }, ttokki: 2, flag: 'tb' + calendar(s.idx).year }) },
      { label: '손편지 쓰기', run: (s) => ({ msg: '비비가 편지를 읽더니 안경을 벗고 한참 닦았어요. "…렌즈에 뭐가 묻어서."', fx: { stress: -8 }, ttokki: 3, flag: 'tb' + calendar(s.idx).year }) },
      { label: '실용적인 안경닦이', run: (s) => ({ msg: '"합리적인 선택이야. 마음에 들어." 비비가 드물게 웃었어요.', fx: { stress: -4 }, ttokki: 2, flag: 'tb' + calendar(s.idx).year }) },
    ] },
  { title: '비비의 관람 후기', scene: 'study', ttokki: true, cond: (s) => s.contracts.length > 0 && calendar(s.idx).year >= 2,
    auto: (s) => {
      const c = s.contracts[0], x = SHOW_BY_ID[c.id], margin = showSkill(s, x) - showNeed(s, ROLES[c.role], SIZES[x.size]);
      return margin >= 8
        ? { msg: `비비가 〈${x.title}〉 후기를 보내왔어요. "2막 고음, 반 박자 길게 끌었더라. 좋았어. …이건 칭찬이야."`, fx: { stress: -6 }, ttokki: 1 }
        : { msg: `비비의 〈${x.title}〉 후기: "1막 동선에서 3번 늦었어. 표정은 좋았고. 고칠 점 정리해서 보낼게." 빼곡한 메모가 도착했어요.`, fx: { acting: 2, stress: 3 }, ttokki: 1 };
    } },
  { title: '라라의 도발', scene: 'acting', rival: true, cond: (s) => calendar(s.idx).year >= 2,
    text: (s) => `라이벌 라라가 다가와요. "이번 시즌, 누가 커튼콜 박수 더 많이 받나 내기할래?"`,
    choices: [
      { label: '좋아, 승부다!', run: (s, api, rnd = Math.random) => (avg3(s) + s.stats.fame * 0.3 + randR(-6, 6, rnd) >= rivalSkill(s) + 4
        ? { msg: '커튼콜 박수 소리가 더 컸어요! 라라가 "…다음엔 안 져" 하고 웃었어요.', fx: { fame: 2, stress: -4 }, rivalLog: '라라와의 커튼콜 내기에서 승리' }
        : { msg: '이번엔 라라가 한 수 위였어요. 더 성장하기 위해 밤새 대본을 봤어요.', fx: { acting: 2, stress: 5 }, rivalLog: '라라와의 커튼콜 내기에서 패배' }) },
      { label: '내 무대에 집중할래', run: () => ({ msg: '"승부보다 오늘 공연." 라라는 재미없다며 투덜댔어요.', fx: { stress: -2 } }) },
    ] },
  { title: '라라와 듀엣 제안', scene: 'concert', rival: true, cond: (s) => s.rank >= 1 && rivalOf(s).rank >= 1,
    text: '자선 콘서트에서 라라와 듀엣 무대를 해 달라는 제안이 왔어요.',
    choices: [
      { label: '함께한다', run: (s) => ({ msg: '티격태격하던 두 목소리가 만나 기립박수!', fx: { vocal: 2, charm: 1, fans: Math.round(150 + rivalOf(s).fans * 0.04), hp: -8 }, rivalLog: '라라와 자선 콘서트 듀엣' }) },
      { label: '정중히 사양', run: () => ({ msg: '라라는 "흥, 아쉽네" 하면서도 공연 꽃다발을 보내 왔어요.', fx: { stress: -2 } }) },
    ] },
  { title: '라라의 몰래 응원', scene: 'room', rival: true, cond: (s) => s.stress >= 55 && calendar(s.idx).year >= 2,
    auto: () => ({ msg: '분장실 거울 앞에 쪽지와 비타민이 놓여 있어요. "쓰러지면 내 라이벌 자격 박탈이야. — 라라"', fx: { hp: 8, stress: -5 } }) },
  { title: '당근 발견!', scene: 'carrotfield', auto: () => ({ msg: '길에서 반짝이는 당근 다발을 주웠어요!', fx: { money: 30 } }) },
  { title: '감기 기운', scene: 'clinic', auto: () => ({ msg: '공연 시즌에 감기라니… 따뜻하게 쉬어야겠어요.', fx: { hp: -15, stress: 4 } }) },
  { title: '팬레터 도착', scene: 'room', cond: (s) => s.stats.fame >= 15,
    auto: () => ({ msg: '"아프지 말고 늘 행복하세요! 언제나 응원해요!" 손편지에 마음이 몽글몽글.', fx: { charm: 2, stress: -8 } }) },
  { title: '선배의 조언', scene: 'acting', auto: (s, rnd = Math.random) => {
      const k = pickR(['vocal', 'dance', 'acting'], rnd);
      return { msg: '대선배가 분장실에서 요령 하나를 알려줬어요.', fx: { [k]: 3 } };
    } },
  { title: '동료와 수다', scene: 'cafe', auto: () => ({ msg: '공연 끝나고 동료들과 당근 케이크 파티!', fx: { stress: -10 } }) },
  { title: '무대 위 실수', scene: 'perform', cond: (s) => s.counts.stage > 0,
    auto: () => ({ msg: '공연 중 소품이 툭… 순발력으로 넘겼지만 등에 식은땀이.', fx: { stress: 8, acting: 1 } }) },
  { title: '광고 제안', scene: 'shoot', cond: (s) => s.stats.charm >= 30, text: '당근 주스 광고 모델 제안이 왔어요!',
    choices: [
      { label: '찍을래요', run: () => ({ msg: '광고가 전국에 나갔어요!', fx: { money: 90, fame: 4, screen: 1, stress: 6 } }) },
      { label: '공연에 집중', run: () => ({ msg: '이번 시즌은 무대에만 집중하기로 했어요.', fx: { stress: -3 } }) },
    ] },
  { title: '밤샘 연습', scene: 'dance', cond: (s) => s.stress < 50, text: '연습실 열쇠를 맡게 됐어요. 오늘 밤 몰래 연습해 볼까요?',
    choices: [
      { label: '밤새 연습!', run: () => ({ msg: '눈은 퀭하지만 실력이 늘었어요.', fx: { dance: 3, vocal: 2, hp: -15, stress: 10 } }) },
      { label: '일찍 잘래', run: () => ({ msg: '잘 자는 것도 실력이에요.', fx: { hp: 10 } }) },
    ] },
  { title: '악플 소동', scene: 'room', cond: (s) => s.stats.fame >= 40, text: '인터넷에 근거 없는 악플이 퍼지고 있어요…',
    choices: [
      { label: '실력으로 보여준다', run: () => ({ msg: '다음 공연에서 더 빛났어요. 악플은 금세 사라졌어요.', fx: { stress: 10, acting: 2, fame: 2 } }) },
      { label: '잠시 쉬어 간다', run: () => ({ msg: 'SNS를 끄고 산책을 했어요. 마음이 한결 편해졌어요.', fx: { stress: -8, fame: -2 } }) },
    ] },
  { title: '후배의 상담', scene: 'classroom', cond: (s) => calendar(s.idx).year >= 4,
    auto: () => ({ msg: '고민 많은 후배에게 밤새 조언해 줬어요. 가르치는 재미가 쏠쏠!', fx: { intellect: 2, teach: 1, stress: 3 } }) },
];

// 이번 턴이 끝날 때 일어날 이벤트들: 상반기 = 기념일 또는 랜덤, 하반기 = 시즌 오디션 → 연말 어워즈(홀수 해·마지막 해) 또는 연말 이벤트
function pickEvents(s, rnd = Math.random) {
  const { year, season } = calendar(s.idx);
  if (season === TURNS_PER_YEAR - 1) {
    let end = AWARDS_EVENT;
    if (!isAwardsYear(year)) { const pool = YEAR_END_EVENTS.filter((e) => e.title !== s.flags.lastYE); end = pickR(pool.length ? pool : YEAR_END_EVENTS, rnd); s.flags.lastYE = end.title; }
    return (s.rank < 3 ? [AUDITION_EVENT] : []).concat([end], rnd() < 0.3 ? [XMAS_EVENT] : []);
  }
  const m = MILESTONES[`${year}-${season}`];
  const out = m ? [m] : [];
  // 이야기 이벤트가 있는 반기에도 가끔 일상 이벤트가 하나 더 (후반부엔 더 자주)
  if (rnd() < (m ? (year >= 14 ? 0.7 : 0.35) : (year >= 14 ? 0.85 : 0.6))) { // 후반부엔 이벤트가 더 자주, 그리고 후반부 이벤트 위주로
    const seen = (s.flags.evSeen = s.flags.evSeen || []); // 이번 회차에 이미 본 일상 이벤트는 되도록 다시 안 나오게
    const ok = RANDOM_EVENTS.filter((e) => !e.cond || e.cond(s)), fresh = ok.filter((e) => !seen.includes(e.title)), all = fresh.length ? fresh : ok;
    const late = all.filter((e) => /후배|은퇴|첫 팬|인생 인터뷰|심사위원/.test(e.title));
    const rich = all.filter((e) => e.rich);
    const pool = rich.length && s.money >= 1500 && rnd() < 0.5 ? rich : year >= 14 && late.length && rnd() < 0.55 ? late : all;
    const ev = pickR(pool, rnd); if (!seen.includes(ev.title)) seen.push(ev.title);
    out.push(ev);
  }
  return out;
}

// ---------- 엔딩 ----------
function endingScores(s) {
  const T = ENDING_RULE, st = s.stats, c = s.counts;
  return {
    professor: Math.min(st.intellect / T.prof[0], c.teach / T.prof[1]),
    director: Math.min(st.direct / T.director[0], c.assist / T.director[1]),
    screen: Math.min(c.screen / T.screen[0], st.acting / T.screen[1], st.fame / T.screen[2], s.fans / T.screenFans),
    veteran: Math.min(c.stage / T.veteran[0], avg3(s) / T.veteran[1]),
    business: Math.min(st.biz / T.business[0], c.side / T.business[1]),
  };
}
function decideEnding(s) {
  if (s.rank >= 3 && s.stats.fame >= ENDING_RULE.starFame && s.fans >= ENDING_RULE.starFans) return 'star';
  // 히든 엔딩: 브로드웨이 견학 + 영어 레슨을 꾸준히 한 실력파
  const B = ENDING_RULE.broadway, c0 = s.counts || {};
  if ((c0.broadway || 0) >= B.trips && (c0.english || 0) >= B.english && avg3(s) >= B.skill && s.fans >= B.fans && s.rank >= 2) return 'broadway';
  // 히든 엔딩: 이야기를 끝까지 함께한 경우
  const f = s.flags || {}, aff = (s.ttokki && s.ttokki.aff) || 0;
  if (f.troupe && aff >= 7 && s.stats.direct >= 25) return 'troupe';
  if (f.duo && (f.rivalWins || 0) + (f.duets || 0) >= 2 && s.fans >= 8000) return 'duo';
  const sc = endingScores(s);
  const best = Object.keys(sc).reduce((a, b) => (sc[a] >= sc[b] ? a : b));
  return best; // 조건을 다 못 채워도, 가장 가까이 간 길의 엔딩
}

if (typeof module !== 'undefined') {
  module.exports = { showNeed, ageHpK, ageCostK, hpLoss, actCost, livingCost, showHpCost, debutOptions, quitShowFx, rivalTick, rivalAudition, rivalSkill, rivalOf, fanGifts, GIFTS, markFan, SHOWS, SHOW_BY_ID, ROLES, SIZES, MAX_SHOWS, genOffers, acceptOffer, showFx, showPay, fanEventFx, heatMult, seasonEnd, fmtFans, seasonEndFx, LIVING_COST, growthCurve, TOTAL_TURNS, RANKS, RANK_REQ, ENDING_RULE, ACTIVITIES, ACT_BY_ID, calendar, avg3, newState, applyFx, troubleCheck,
    activityFx, auditionResult, pickEvents, endingScores, decideEnding, AUDITION_EVENT, AWARDS_EVENT };
}
