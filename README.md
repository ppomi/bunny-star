# 🐰 토끼는 뮤지컬스타

데뷔 1년차 토끼의 20년 무대 인생 육성 게임.
연습하고, 오디션 보고, 무대에 서면서 작은 토끼를 뮤지컬 스타로 키워 보세요.

- 픽셀 도트 그래픽 · 브라우저에서 바로 실행 · 설치 없이 홈 화면에 추가 가능(PWA)
- 리듬·대본 외우기 등 미니게임, 라이벌·친구 이야기, 의상실, 방 꾸미기, 여러 엔딩과 업적

## 실행하기

`index.html`을 브라우저로 열면 바로 플레이할 수 있어요.

## 빌드

```bash
npm install --no-save typescript@6   # 또는 npm install -g typescript@6
node tools/build.js
```

- `dist/index.html` — JS·CSS를 한 파일로 합친 배포본
- `dist/web/` — 웹 호스팅용 묶음 (index.html, manifest, 서비스 워커, 아이콘, .htaccess)

`main` 브랜치에 올리면 GitHub Actions가 빌드해서 GitHub Pages에 자동으로 배포해요
(저장소 Settings → Pages → Source를 **GitHub Actions**로 설정).

## 폴더 구조

| 경로 | 내용 |
|---|---|
| `index.html` | 게임 화면 뼈대 |
| `main.js` | 게임 진행·화면 전환 |
| `rules.js` · `data.js` | 규칙·밸런스 / 공연·이벤트 데이터 |
| `bunny.js` · `actor.js` · `scenes.js` | 토끼 도트·움직임 / 장면 그리기 |
| `minigames.js` · `friend.js` · `ach.js` | 미니게임 / 친구 / 업적 |
| `css/` | 화면별 스타일 ([UI.md](UI.md) 참고) |
| `tools/` | 빌드 스크립트, PWA 파일 |
| `promo/` | 티저 영상 |
