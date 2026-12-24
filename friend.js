// 친구 토끼 '비비' (INTJ) — 숫자로 말하는 조언가.
// 모든 조언은 rules.js의 실제 공식으로 계산한다. 반환값은 대사 페이지 배열.
// 각 페이지: { t: 대사, pose: 비비 동작(선택) }
const Friend = (() => {
  const NAME = '비비';
  const MBTI = 'INTJ';
  const pickF = (a) => a[Math.floor(Math.random() * a.length)];
  const T = (t, pose) => ({ t, pose });
  const W = (k) => STAT_NAME[k];

  // ---------- 작품 분석 ----------
  function rateOffer(s, o, nAfter) {
    const x = SHOW_BY_ID[o.id], role = ROLES[o.role], size = SIZES[x.size];
    const skill = Math.round(showSkill(s, x)), need = showNeed(s, role, size), margin = skill - need;
    const review = margin >= 12 ? 'great' : margin >= 0 ? 'good' : 'bad';
    const rm = { great: 1.4, good: 1, bad: 0.6 }[review];
    const fans = Math.round(role.fans * size.fans * rm * (1 + s.stats.fame / 50) * TURN_K);
    const pay = showPay(o);
    const top = Object.entries(x.w).sort((a, b) => b[1] - a[1])[0][0];
    const hpCost = Math.round(x.hp * (1 + 0.35 * (nAfter - 1)));
    // 가치 = 팬 + 출연료 + (등급 오르는 데 필요한 무대 경력) - 혹평 위험
    const value = fans * 1.2 + pay * 0.8 + (review === 'bad' ? -120 : 0) + (margin > 20 ? -20 : 0);
    return { o, x, skill, need, margin, review, fans, pay, top, hpCost, value };
  }

  function offers(s) {
    const out = [];
    if (s.offerDone === s.idx) {
      out.push(T('이번 반기 작품은 이미 정했잖아. 계약서에 도장 찍은 걸 내가 어떻게 바꿔.', 'act0'));
      if (s.contracts.length) {
        const n = s.contracts.length;
        const lines = s.contracts.map((c) => { const r = rateOffer(s, c, n); return `〈${SHOW_BY_ID[c.id].title}〉 요구치 ${r.need}, 네 실력 ${r.skill} → ${r.review === 'great' ? '호평 거의 확정' : r.review === 'good' ? '무난' : '혹평 위험'}`; });
        out.push(T(lines.join(' / ') + '.', 'hold'));
      }
      out.push(T('다음 반기에 제안 오면 그때 다시 와. 데이터 정리해 놓을게.'));
      return out;
    }
    const cur = s.contracts.length;
    const rated = s.offers.map((o) => rateOffer(s, o, cur + 1)).sort((a, b) => (a.review === 'bad') - (b.review === 'bad') || (a.review === 'bad' ? b.margin - a.margin : b.value - a.value));
    if (!rated.length) return [T('이번엔 제안이 하나도 없네. 그럼 레슨에 올인해. 선택지가 적으면 고민할 시간도 아끼고 좋지.')];
    out.push(T(pickF(['결론부터 말할게.', '감정은 빼고 숫자만 보자.', '제안서 다 읽어 봤어. 세 번씩.']), 'act0'));
    const best = rated[0];
    if (cur >= MAX_SHOWS) return [T(`지금 ${cur}작품 하고 있어. 최대치야. 더 받을 수가 없어. 고민할 필요도 없네.`)];
    const req = RANK_REQ[s.rank + 1];
    const needStage = req && s.counts.stage < req.stage;
    if (best.review === 'bad' && (needStage || cur === 0)) {
      out.push(T(`솔직히 지금 들어온 건 다 네 실력보다 요구치가 높아. 제일 가까운 〈${best.x.title}〉도 ${-best.margin}점 모자라.`, 'hold'));
      out.push(T(needStage
        ? `그래도 받아. 무대 경력 ${s.counts.stage}/${req.stage}회가 승급 조건이고, 경력은 출연으로만 쌓여. 혹평이어도 출연료는 90% 나와.`
        : `그래도 하나는 받아. 혹평이면 팬 증가가 60%로 깎이지만, 0보다는 커. 대신 남는 칸은 ${W(best.top)} 레슨으로 채워.`, 'act0'));
      return out;
    }
    if (best.review === 'bad') {
      out.push(T(`들어온 건 전부 요구치보다 높아. 제일 가까운 〈${best.x.title}〉도 ${-best.margin}점 모자라.`, 'hold'));
      out.push(T(`이미 출연 중인 작품이 있으니까 이번엔 거절해. 혹평이면 팬 증가가 60%로 깎여. 그 시간에 ${W(best.top)} 레슨이 이득이야.`));
      return out;
    } else {
      out.push(T(`추천은 〈${best.x.title}〉 ${ROLES[best.o.role].name}. 요구치 ${best.need}, 네 실력 ${best.skill}. ${best.review === 'great' ? '여유 있게 넘어서 호평 거의 확정이야.' : '넘기긴 하는데 아슬아슬해. 컨디션 관리 필수.'}`, 'act0'));
      out.push(T(`예상 팬 +${fmtFans(best.fans)}명, 출연료 당근 ${best.pay}개. ${josa(W(best.top), '이', '가')} 제일 중요한 작품이라 공연하면서 ${W(best.top)}도 같이 올라.`, 'hold'));
    }
    const worst = rated[rated.length - 1];
    if (rated.length > 1 && worst.review === 'bad' && worst !== best) out.push(T(`〈${worst.x.title}〉${josa(worst.x.title, '은', '는').slice(worst.x.title.length)} 비추. 요구치보다 ${-worst.margin}점 모자라. 무대에서 망신당하는 확률을 굳이 살 필요 없어.`));
    else if (rated.length > 1) out.push(T(`2순위는 〈${rated[1].x.title}〉. 나쁘진 않은데 기대값이 1등보다 낮아.`));
    // 겹치기 경고
    const n2 = cur + 1;
    const mp = Math.round((0.04 + 0.13 * (n2 - 1) + (s.stress >= 70 ? 0.12 : 0) + (s.hp < 20 ? 0.12 : 0)) * 100);
    if (cur >= 1) out.push(T(`참고로 지금 ${cur}작품 출연 중이야. 하나 더 얹으면 실수 확률 ${mp}%, 체력 소모 ×${(1 + 0.35 * cur).toFixed(2)}. 욕심이 실력을 이기진 못해.`, 'emoAngry'));
    else if (rated.filter((r) => r.review !== 'bad').length >= 2) out.push(T(`두 작품 겹치면 실수 확률이 ${Math.round((0.04 + 0.13) * 100)}%로 올라. 체력 ${s.hpMax} 넘게 버틸 자신 있으면 해 봐.`));
    if (s.hp < 30 && best.hpCost >= 14) out.push(T(`그리고 체력 ${s.hp}. 공연 한 번에 ${best.hpCost} 빠져. 계산해 봐.`));
    if (cur >= 2 && (s.hp < s.hpMax * 0.35 || s.stress >= 70)) out.push(T('정 버거우면 스케줄 창에서 중도 하차도 돼. 위약금이랑 평판 손해는 있지만, 쓰러지는 것보단 싸.', 'hold'));
    return out;
  }

  // ---------- 컨디션 / 재능 ----------
  function status(s) {
    const out = [];
    const st = s.stats;
    if (s.hp < s.hpMax * 0.3) out.push(T(`체력 ${s.hp}/${s.hpMax}. 20 아래로 떨어지면 공연 실수 확률 +12%p야. 이번 반기에 한 칸은 '푹 쉬기'로 비워.`, 'emoAngry'));
    if (s.stress >= 70) out.push(T(`스트레스 ${s.stress}. 70 넘으면 레슨 효과 떨어지고, 85 넘으면 너 땡땡이쳐. 당근밭 여행이 -25~-35로 효율 제일 좋아.`, 'hold'));
    if (s.money < livingCost(s)) out.push(T(`당근 ${s.money}개, 생활비 ${livingCost(s)}개. 모자라. 방송·광고 촬영이 위험 없이 제일 많이 벌어.`));
    const tal = ['vocal', 'dance', 'acting'].sort((a, b) => st[a] - st[b]);
    const lo = tal[0], hi = tal[2];
    out.push(T(`재능 정리: 노래 ${st.vocal}, 춤 ${st.dance}, 연기 ${st.acting}, 매력 ${st.charm}.`, 'act0'));
    if (st[hi] - st[lo] >= 8) out.push(T(`${josa(W(lo), '이', '가')} 제일 낮아. 스탯은 낮을수록 잘 오르니까, 평균 올리려면 ${W(lo)}부터 하는 게 수학적으로 제일 싸.`, 'hold'));
    else out.push(T('세 재능 차이는 크지 않아. 균형은 좋아. 이제 오디션 조건이랑 팬 쪽을 봐.'));
    if (st.fame < 20 && s.idx >= 4) out.push(T(`인기 ${st.fame}. 실력이 아무리 좋아도 모르면 못 뽑아. 공연이랑 거리 공연으로 얼굴 알려.`));
    if (s.idx >= 4 && !Object.values(s.fanHeat).some((v) => v > 0) && s.fans < 1000) out.push(T('팬 활동은 한 번도 안 했지? 팬 수가 간판 스타 조건이야. 퇴근길부터 해.'));
    if (out.length <= 2 && s.hp >= s.hpMax * 0.6 && s.stress < 50) out.push(T('컨디션은 괜찮아. 지금이 레슨 몰아서 할 타이밍이야.', 'wave'));
    return out;
  }

  // ---------- 승급 ----------
  function rank(s) {
    const { season } = calendar(s.idx);
    if (s.rank >= 3) {
      const need = [];
      if (s.stats.fame < ENDING_RULE.starFame) need.push(`인기 ${ENDING_RULE.starFame} (지금 ${s.stats.fame})`);
      if (s.fans < ENDING_RULE.starFans) need.push(`팬 ${fmtFans(ENDING_RULE.starFans)}명 (지금 ${fmtFans(s.fans)}명)`);
      return [T('간판 스타. 이제 오디션은 끝이야.', 'cheer'),
        T(need.length ? `20주년에 '뮤지컬 스타'로 남으려면 ${need.join(', ')}. 이게 더 필요해. 유지하는 게 올라가는 것보다 어려워.` : '스타 엔딩 조건은 지금 다 채웠어. 20주년까지 떨어뜨리지만 마. 인기는 안 쓰면 줄어.')];
    }
    const next = s.rank + 1, lacks = rankLacks(s, next);
    const when = season === 1 ? '이번 하반기 끝' : '다음 하반기';
    const out = [T(`다음 등급은 ${RANKS[next].name}. 오디션은 매년 하반기 끝에 있어. 다음은 ${when}.`, 'act0')];
    if (!lacks.length) {
      out.push(T('서류 조건은 전부 통과. 남은 건 오디션 미니게임이야. 점수 45% 아래면 떨어져. 연습해 둬.', 'wave'));
    } else {
      out.push(T(`모자란 거 ${lacks.length}개: ${lacks.join(', ')}.`, 'hold'));
      const r = RANK_REQ[next];
      if (s.counts.stage < r.stage) out.push(T('무대 경력은 작품 출연으로만 쌓여. 작은 역이라도 받아. 횟수가 곧 경력이야.'));
      else if (avg3(s) < r.avg) out.push(T('평균은 제일 낮은 재능부터 올리는 게 빨라. 감으로 말하는 거 아니야. 성장 공식이 그래.'));
      else if (s.fans < (r.fans || 0)) out.push(T('팬은 퇴근길, 팬미팅. 단, 같은 걸 연달아 하면 효과가 반토막 나. 번갈아 해.'));
    }
    return out;
  }

  // ---------- 엔딩 ----------
  const ROUTE = {
    professor: { name: '뮤지컬학과 교수', parts: (s) => [`교양 ${s.stats.intellect}/${ENDING_RULE.prof[0]}`, `특강 ${s.counts.teach}/${ENDING_RULE.prof[1]}회`], tip: '대학원 공부랑 특강 강사' },
    director: { name: '무대를 짓는 연출가', parts: (s) => [`연출 ${s.stats.direct}/${ENDING_RULE.director[0]}`, `연출부 보조 ${s.counts.assist}/${ENDING_RULE.director[1]}회`], tip: '연출부 보조' },
    screen: { name: '스크린 배우', parts: (s) => [`촬영 ${s.counts.screen}/${ENDING_RULE.screen[0]}회`, `연기 ${s.stats.acting}/${ENDING_RULE.screen[1]}`, `인기 ${s.stats.fame}/${ENDING_RULE.screen[2]}`], tip: '방송·광고 촬영이랑 연기 워크숍' },
    veteran: { name: '무대의 터줏대감', parts: (s) => [`무대 ${s.counts.stage}/${ENDING_RULE.veteran[0]}회`, `재능 평균 ${avg3(s)}/${ENDING_RULE.veteran[1]}`], tip: '쉬지 않고 작품 출연' },
    business: { name: '새로운 꿈, 사업가', parts: (s) => [`사업 ${s.stats.biz}/${ENDING_RULE.business[0]}`, `부업 ${s.counts.side}/${ENDING_RULE.business[1]}회`], tip: '부업·투자' },
  };
  function ending(s) {
    const left = (TOTAL_TURNS - s.idx) / 2;
    const sc = endingScores(s);
    const ranked = Object.entries(sc).sort((a, b) => b[1] - a[1]);
    const [bestId, bestV] = ranked[0];
    const out = [T(`20주년까지 ${left}년 남았어. 지금 데이터로 예측해 볼게.`, 'act0')];
    const starOK = s.rank >= 3 && s.stats.fame >= ENDING_RULE.starFame && s.fans >= ENDING_RULE.starFans;
    if (starOK) out.push(T('지금 끝나면 뮤지컬 스타야. 확률이 아니라 확정. 축하는 20주년에 할게.', 'cheer'));
    else if (bestV < 0.15) {
      out.push(T('아직 데이터가 부족해. 예측 신뢰도 낮음. 어느 길이든 열려 있다는 뜻이기도 하지.', 'hold'));
      out.push(T(`참고로 보이는 길은 여섯 개야. 무대·연출·강의·카메라·사업, 그리고 뮤지컬 스타. 숨은 길도 세 개 있는데, 그건 아직 데이터 수집 중. 스타 조건은 간판 스타 등급 + 인기 ${ENDING_RULE.starFame} + 팬 ${fmtFans(ENDING_RULE.starFans)}명.`, 'act0'));
    } else {
      out.push(T(`이대로 가면 '${ROUTE[bestId].name}' 쪽이야. 달성도 ${Math.min(100, Math.round(bestV * 100))}% (${ROUTE[bestId].parts(s).join(', ')}).`, 'hold'));
      const second = ranked[1];
      if (second[1] > 0.25) out.push(T(`2순위 '${ROUTE[second[0]].name}' ${Math.min(100, Math.round(second[1] * 100))}%. 바꾸고 싶으면 ${josa(ROUTE[second[0]].tip, '을', '를')} 늘려.`));
      const starPct = Math.round(Math.min(s.rank / 3, s.stats.fame / ENDING_RULE.starFame, s.fans / ENDING_RULE.starFans) * 100);
      out.push(T(`뮤지컬 스타는 간판 스타 등급 + 인기 ${ENDING_RULE.starFame} + 팬 ${fmtFans(ENDING_RULE.starFans)}명. 지금 ${starPct}%. ${starPct < 30 && left < 8 ? '냉정하게 말하면 어려워. 다른 길도 나쁘지 않아.' : '불가능한 숫자는 아니야.'}`, starPct >= 60 ? 'wave' : 'act0'));
    }
    const c = s.counts || {}, B = ENDING_RULE.broadway;
    if ((c.broadway || 0) + (c.english || 0) > 0) // 숨은 길 힌트: 견학이나 영어를 한 번이라도 했을 때만
      out.push(T(`그리고… 브로드웨이 견학 ${c.broadway || 0}/${B.trips}번, 영어 레슨 ${c.english || 0}/${B.english}번. 바다 건너 무대를 노리는 거면 노래·춤·연기 평균 ${B.skill}에 주연급 이상까지 필요해. 기록은 하고 있어.`, 'hold'));
    return out;
  }

  // ---------- 라이벌 분석 ----------
  function rival(s) {
    const r = rivalOf(s);
    const out = [T('라라? 데이터 있어. 당연히.', 'act0')];
    out.push(T(`라라: ${RANKS[r.rank].name}, 인기 ${r.fame}, 팬 ${fmtFans(r.fans)}명, 트로피 ${r.awards}개. 너: ${RANKS[s.rank].name}, 인기 ${s.stats.fame}, 팬 ${fmtFans(s.fans)}명, 트로피 ${s.counts.awards}개.`, 'hold'));
    const score = (x) => x.rank * 30 + x.fame + Math.log10(x.fans + 1) * 8;
    const me = score({ rank: s.rank, fame: s.stats.fame, fans: s.fans }), her = score(r);
    if (me > her + 12) out.push(T('종합하면 네가 앞서. 근데 방심하지 마. 라라는 하반기마다 꾸준히 올라와.', 'wave'));
    else if (her > me + 12) out.push(T(`종합하면 라라가 앞서. 차이는 대부분 ${r.rank > s.rank ? '등급' : r.fame > s.stats.fame ? '인기' : '팬 수'}에서 나와. 거기부터 메워.`, 'emoAngry'));
    else out.push(T('거의 동률이야. 이런 라이벌은 귀해. 서로 덕분에 둘 다 빨리 크고 있어.', 'act0'));
    out.push(T(pickF(['참고로 라라가 너한테 내 연락처 물어보더라. 안 알려 줬어.', '라라도 네 공연 보러 왔었어. 2층 맨 뒷줄. 모자 쓰고.', '경쟁은 효율적인 동기 부여 장치야. 감정 소모만 빼면.'])));
    return out;
  }

  // ---------- 그냥 수다 ----------
  const CHAT = [
    ['위로가 필요해, 해결책이 필요해? …둘 다 줄게. 일단 쉬어. 그게 해결책이야.', 'hold'],
    ['공감 못 한다고? 공감은 해. 표현을 안 할 뿐이지.', 'act0'],
    ['어제 네 공연 봤어. 2막 대사 한 번 틀렸지? 세어 봤어. …그래도 커튼콜은 좋았어.', 'act0'],
    ['당근은 감정이 아니라 자산이야. 기분 좋다고 다 쓰지 마.', 'hold'],
    ['MBTI? INTJ. 그건 왜? 그게 이 대화에 필요한 정보야?', 'idle0'],
    ['안경? 멋 부린 거 아니야. 악보 오선 간격이 1.8mm라서 그래.', 'act0'],
    ['"열심히 했는데 왜 안 돼"는 질문이 틀렸어. "뭘 바꿔야 돼"로 물어봐.', 'emoAngry'],
    ['칭찬은 구체적이어야 의미가 있어. 그래서 말할게. 너 지난 무대 고음, 반음 올라갔더라. 잘했어.', 'wave'],
    ['감동은 계획 밖에서 나온대. 그러니까 계획은 내가 짤게. 감동은 네가 해.', 'cheer'],
    ['너 요즘 연습 일지 안 쓰지? 기록 없는 노력은 재현이 안 돼.', 'hold'],
    ['내가 차갑다고? 차가운 게 아니라 정확한 거야. …차 한 잔 줄까?', 'idle0'],
    ['나도 무대 서 봤어. 한 번. 분석하느라 박자를 놓쳤지. 그래서 지금 이 일 해.', 'emoSad'],
  ];
  const CHAT_WARM = [
    ['너 오는 날은 작업이 잘 돼. …상관관계일 뿐이야. 인과는 아니고.', 'idle0'],
    ['내 노트 마지막 장에 네 데뷔 날짜 적혀 있어. 기념일 관리 차원에서.', 'hold'],
    ['힘들면 그냥 와. 분석 안 하고 차만 줄게. 이번만.', 'wave'],
    ['네 공연, 사실 다 봤어. 표는 내 돈으로 샀고.', 'act0'],
    ['20주년에 무대 위에 서 있는 너, 그 확률 내가 꽤 높게 잡아 놨어.', 'cheer'],
  ];
  function aff(s) { return (s.ttokki && s.ttokki.aff) || 0; }
  function chat(s) { const pool = aff(s) >= 5 ? CHAT.concat(CHAT_WARM, CHAT_WARM) : CHAT; const [t, p] = pickF(pool); return [T(t, p)]; }
  // 친해질수록 조언 끝에 한마디 덧붙인다
  function warmTail(s) {
    const a = aff(s);
    if (a >= 8 && Math.random() < 0.6) return [T(pickF(['…그래도 너라면 해낼 거야. 데이터상으로도, 내 생각에도.', '무리하지 마. 네가 쓰러지면 내 분석도 의미 없어.', '응원한다는 말은 비효율적이라 안 하는데. 오늘은 할게. 응원해.']), 'wave')];
    if (a >= 4 && Math.random() < 0.35) return [T(pickF(['참고로 이건 다른 사람한텐 안 해 주는 분석이야.', '궁금한 거 생기면 또 와. 시간 내 줄게.']), 'idle0')];
    return [];
  }
  // 첫 반기 안내
  function tutorial(s) {
    return [
      T(`처음이지? 난 비비. ${s.name}의 친구고, 데이터 담당이야. 3분만 들어.`, 'wave'),
      T('1년은 상반기·하반기 두 번. 20년이면 40번. 매번 오른쪽 아래 분홍 달력, "스케줄"을 눌러서 칸 세 개를 채우면 돼.', 'act0'),
      T('반기 시작마다 작품 제안이 와. 받으면 그 작품이 스케줄 한 칸을 차지해. 지금 하는 공연은 위쪽 바에 떠. 겹치기는 최대 3개. 대신 실수 확률이 올라가.', 'hold'),
      T('위쪽 바의 번개는 체력, 달은 스트레스, 하트는 팬, 당근은 돈. 체력이 바닥나거나 스트레스가 넘치면 쓰러지거나 땡땡이쳐. 빨갛게 변하면 쉬어.', 'act0'),
      T('하반기 끝엔 오디션, 그리고 2년에 한 번 연말 어워즈. 조건을 채우면 배역 등급이 올라가. 앙상블 → 조연 → 주연 → 간판 스타. 자세한 숫자는 왼쪽 "능력치".', 'hold'),
      T('20주년에 어떤 배우가 됐는지에 따라 엔딩이 갈려. 숨은 엔딩도 있어. 정답은 없어. 대신 효율은 있지.', 'act0'),
      T('아, 너랑 같은 해 데뷔한 라라라는 애가 있어. 신경 쓰일 거야. 그것도 내가 분석해 줄게.', 'emoAngry'),
      T('잘 모르겠으면 언제든 왼쪽 "비비"를 눌러서 나를 찾아와. 반기마다 "목표"도 하나 정해 줄게. 아이콘은 지금 한 번 짚어 줄게. …이상.', 'wave'),
    ];
  }

  // ---------- 인사 ----------
  function greet(s) {
    if (aff(s) >= 8 && Math.random() < 0.5) return T(pickF(['왔구나. …기다렸던 건 아니야. 마침 차가 두 잔 있었을 뿐이야.', '오늘은 좀 늦었네. 아니, 세고 있었던 건 아니고.']), 'wave');
    if (s.hp < s.hpMax * 0.25) return T(`왔어? 얼굴 보니까 체력 ${Math.round(s.hp / s.hpMax * 100)}% 남았네. 앉아.`, 'hold');
    if (s.stress >= 70) return T('또 스트레스 70 넘었지. 표정 보면 수치가 보여.', 'act0');
    if (s.offerDone !== s.idx && s.offers && s.offers.length) return T(`왔어? 작품 제안 ${s.offers.length}개 들어온 거 알아. 분석 다 해 놨어.`, 'wave');
    return T(pickF(['왔어? 용건부터 말해.', '응, 들어와. 3분 정도 시간 있어.', '마침 네 데이터 정리하고 있었어.', '문 두드리는 박자 보니까 너구나.']), 'wave');
  }

  const TOPICS = [
    { id: 'offers', label: '작품 뭐 고를까?', fn: offers },
    { id: 'status', label: '나 지금 어때?', fn: status },
    { id: 'rank', label: '다음 승급 하려면?', fn: rank },
    { id: 'ending', label: '내 미래는?', fn: ending },
    { id: 'rival', label: '라라는 요즘?', fn: rival },
    { id: 'chat', label: '그냥 수다', fn: chat, warm: false },
  ];
  return { NAME, MBTI, TOPICS, greet, rateOffer, tutorial, warmTail, aff };
})();
