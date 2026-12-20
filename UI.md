# UI 가이드 — 토끼는 뮤지컬스타

화면을 고칠 때 **어느 파일의 무엇을 바꾸면 되는지** 정리한 문서예요.
빌드(`node tools/build.js`)를 돌리면 `css/` 파일들이 순서대로 합쳐져 `dist/index.html` 한 파일 안에 들어가요.

## 1. 스타일 파일 — 컴포넌트·화면별 (위에서 아래 순서로 적용)

**고치고 싶은 것의 이름으로 파일을 찾으면 돼요.** 같은 우선순위면 아래 파일이 이겨요. `index.html`의 `<link>` 순서는 유지하세요.

| 묶음 | 파일 | 내용 |
|---|---|---|
| 토큰 | `css/tokens.css` | 색 · 두께 · 모서리 · 여백 · 높이 · 글자 크기 **변수**. **제일 먼저 여기부터** |
| 기본 | `base.css` · `motion.css` | 리셋·body·글꼴 / 애니메이션(@keyframes) |
| 컴포넌트 | `window.css` | 창: `.modal` `.panel` 제목줄 `.winbar` 장면 틀 `.frame` |
| | `button.css` | 버튼 `.btn` (`.primary` 등), 버튼 줄 `.row` |
| | `chip.css` · `card.css` · `tabs.css` | 칩·뱃지 / 카드 / 폴더 탭 |
| | `swipe.css` · `toast.css` · `rotate.css` | 가로 스와이프 / 알림·툴팁 / 세로 화면 안내 |
| 화면 | `screen-title.css` | 타이틀 (로고·무대·메뉴·전체 화면 버튼) |
| | `screen-name.css` · `screen-save.css` · `screen-prologue.css` | 토끼 만들기 / 저장 칸·코드 / 프롤로그·데뷔 |
| | `screen-home.css` | 방: 상단바 `.hud`, 양옆 아이콘 `.ib`, 말풍선 |
| | `screen-stats.css` · `screen-mission.css` · `screen-friend.css` | 능력치 / 목표 / 비비네 작업실 |
| | `screen-shop.css` · `screen-letters.css` | 방 꾸미기·의상실 / 팬레터·선물 |
| | `screen-schedule.css` · `screen-offer.css` · `screen-run.css` | 스케줄 / 작품 제안 / 진행 화면 |
| | `screen-minigame.css` | 미니게임 (연습 목록·플레이 창·버튼 패드) |
| | `screen-book.css` · `screen-ending.css` | 도감·상세·액자 / 엔딩·엔딩 카드 |
| | `screen-menu.css` · `screen-help.css` | 설정 / 도움말 |

> 몇몇 화면 파일(특히 엔딩·도움말)에는 다른 컴포넌트 규칙이 조금 섞여 있어요. 앞 규칙을 덮어쓰는 순서를 지키느라 그 자리에 남긴 것이라, 옮기면 화면이 바뀔 수 있어요.

## 2. 디자인 토큰 (`css/tokens.css`)

| 종류 | 변수 | 값 | 쓰임 |
|---|---|---|---|
| 글자색 | `--ink` | #5e3550 | 본문 글자 |
| 테두리 | `--line` | #8a4a6c | 모든 테두리 + 아래 입체 그림자 |
| 창 바탕 | `--cream` / `--cream2` | #fff5fa / #fbdfeb | 창 · 칸 |
| 주 버튼 | `--pink` | #f27aa5 | `.btn.primary` |
| 강조 글자 | `--hot` | #d4588c | 제목 · 강조 · 알림 글자 |
| 보상 | `--gold` | #ffe08a | 당근 · 목표 |
| 제목줄 | `--win` / `--win2` | #f7c6d9 / #fbe0eb | 창 위 .exe 막대 |
| 테두리 두께 | `--bw` / `--bw-em` | 2px / 3px | 일반 / 창 바깥 틀·장면 틀 |
| 모서리 | `--r-s` `--r-m` `--r-l` `--r-pill` | 8 / 12 / 16 / 999 | 작은 버튼 / 버튼·카드 / 창 / 알약 |
| 입체 그림자 | `--lip` / `--lip-l` | 3px / 5px | 버튼·카드 / 창 |
| 여백 | `--s1`…`--s5` | 4 · 8 · 12 · 16 · 24 | 4의 배수만 |
| 높이 | `--h-s` `--h-m` `--h-l` | 28 · 40 · 48 | 칩·작은 버튼 / 버튼 / 큰 버튼 |
| 글자 | `--t-xs`…`--t-xl` | 12 · 14 · 16 · 20 · 26 (× `--fs`) | 설명 / 칩 / 본문 / 소제목 / 창 제목 |
| 글자 배율 | `--fs` | .9 (작은 화면 .82) × `--fsk` | `--fsk` = 설정 > 글자 크기 (1 · 1.12 · 1.25) |

게임 중 창 안에서는 크기가 **화면 높이(cqh)** 비례라서 px 토큰 대신 `cqh` 값이 쓰인 곳이 많아요 (`window.css`, 각 화면 파일).

## 3. 컴포넌트

| 컴포넌트 | 클래스 | 모양 규칙 | 파일 |
|---|---|---|---|
| 창 | `.modal > .panel` | 바깥 틀 3px · 모서리 16 · 그림자 5px. 게임 중·타이틀 모두 16:9 상자(`--mz` 배율) | window |
| 창 제목줄 | `.winbar` (`.wt` 제목 · `.wb` 안에 ? · 📷 · ×) | 높이 `--wh`, 위에 고정. **제목은 한글**: 창의 `h2`를 제목줄로 옮겨 씀 (`ui.js` `winbar()`) | window |
| 장면 틀 | `.frame` (canvas.pix) | 3px · 모서리 12 · 16:9 | window |
| 버튼 | `.btn`, `.btn.primary` | 높이 40 · 모서리 12 · 아래 3px 입체, 누르면 2px 내려감 | button |
| 스위치 · 3칸 선택 | `.set-row` + `.sw` / `.seg` | 켬/끔은 스위치(`aria-checked`), 단계 값은 3칸 | screen-menu |
| 칩/뱃지 | `.showchip` `.fx` `.rank` `.run-step` … | 높이 28 · 알약 · 글자 14 | chip |
| 폴더 탭 | `.btab` (`.book-tabs`) | 위 모서리만 둥글게 | tabs |
| 카드 | `.card` `.offer` `.slot` `.dex` `.mission` … | 2px · 모서리 12 · 입체 3px | card (+각 화면) |
| 아이콘 버튼 | `.ib` | 정사각 · 아래 작은 이름 | screen-home |
| 말풍선 | `.say .sb`, `.face` | 얼굴 + 이름 알약 + 말칸 | screen-friend |
| 알림 | `#toast.big` | **한 모양**: 화면 가운데 큰 카드, 누르면 다음 (`main.js` `toast()`) | toast |
| 플로팅 메시지 | `#run-floats`, `.run-pop` | 장면 위 카드, 누르면 하나씩 | screen-run |
| 미니게임 버튼 | `#mini-pad` (`.pad-sys` = 닫기/시작!) | 플레이 중엔 양옆 큰 버튼, 설명·결과 때는 장면 아래 가운데 보통 버튼 | screen-minigame |

## 4. 화면 지도 (화면 → HTML id → 여는 함수)

| 화면 | id | 비고 |
|---|---|---|
| 타이틀 | `#scr-title` | 무대 + 오른쪽 메뉴 |
| 미니게임 연습 목록 / 플레이 | `#mdl-practice` / `#ovl-mini` | 플레이 창은 16:9, 양옆 큰 버튼 |
| 엔딩 도감 · 업적/출연작 도감 · 상세 | `#mdl-book` · `#mdl-ach` · `#mdl-info` | 폴더 탭 |
| 저장 칸 · 저장 코드 | `#mdl-slot` · `#mdl-code` | |
| 토끼 만들기 | `#mdl-name` | 낮은 화면은 라벨 왼쪽 배치 |
| 프롤로그 · 데뷔 | `#ovl-pro` · `#mdl-debut` | |
| 방(홈) | `#scr-home`, `#home-stage` | 상단 `.hud`, 양옆 `.ib` |
| 목표 · 능력치 · 비비 · 꾸미기 · 의상실 · 팬레터 | `#mdl-mission` · `#mdl-stats` · `#mdl-friend` · `#mdl-shop` (의상실도 같은 창) · `#mdl-letters` | |
| 스케줄 · 작품 제안 | `#mdl-sched` · `#mdl-offer` | 가로: 왼쪽 칸 · 오른쪽 활동 카드 |
| 진행(하루하루) | `#ovl-run` | 장면 + 결과 탭 + 다음 ▶ |
| 설정 · 도움말 | `#mdl-menu` · `#mdl-help` | |
| 엔딩 · 엔딩 카드 | `#scr-ending` · `#mdl-card` | |

## 5. 고칠 때 약속

1. **색·크기는 토큰부터**: 새 색/숫자를 직접 쓰기 전에 `tokens.css`에 있는지 확인.
2. **새 규칙은 해당 컴포넌트/화면 파일 맨 아래에**, `/* 무엇을 왜 */` 주석과 함께. 한 화면에만 쓰이면 `#mdl-…`처럼 창 id로 범위를 좁히기.
3. `!important`는 새로 쓰지 않기 (지금 약 180줄 — 예전 규칙을 이기려고 쌓인 것).
4. 바꾼 뒤엔 폰 가로(844×390), 세로 PC 창(845×955), PC(1280×800) 세 크기에서 확인.

## 6. 남은 정리 거리

- `!important` 줄이기: 이제 규칙이 컴포넌트별로 모여 있으니, 파일 하나씩 덮어쓰기 관계를 정리하며 걷어낼 수 있어요.
- 어느 화면에서도 안 쓰이던 규칙 59개(예전 홈 하단 버튼, 옛 진행 화면 등)는 이번에 지웠어요.
