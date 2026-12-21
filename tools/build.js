// 배포용 빌드: 모든 JS를 index.html 한 파일에 넣고 주석·공백을 걷어 낸다.
// 원본 파일은 그대로 두고 dist/index.html 만 새로 만든다.  실행: node tools/build.js
const fs = require('fs'), path = require('path');
const ts = (() => { // 프로젝트에 설치된 typescript가 있으면 그걸, 없으면 전역 설치본을 쓴다
  try { return require('typescript'); } catch (e) { return require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'typescript')); }
})();
const SRC = path.join(__dirname, '..'), OUT = path.join(SRC, 'dist');

function minifyJS(code, name) {
  const sf = ts.createSourceFile(name, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  if (sf.parseDiagnostics && sf.parseDiagnostics.length) throw new Error(name + ': ' + sf.parseDiagnostics[0].messageText);
  const leaves = [];
  (function walk(n) {
    if (n.kind >= ts.SyntaxKind.FirstJSDocNode && n.kind <= ts.SyntaxKind.LastJSDocNode) return;
    const kids = n.getChildren(sf);
    if (!kids.length) { leaves.push(n); return; }
    kids.forEach(walk);
  })(sf);
  const word = /[A-Za-z0-9_$\u0080-￿]/;
  let out = '';
  for (const t of leaves) {
    const start = t.getStart(sf), trivia = code.slice(t.pos, start), text = code.slice(start, t.end);
    if (out && text) {
      const a = out[out.length - 1], b = text[0];
      if (/\n/.test(trivia)) out += '\n';
      else if (trivia && ((word.test(a) && word.test(b)) || (a === '+' && b === '+') || (a === '-' && b === '-') || (a === '/' && (b === '/' || b === '*')) || (/\d/.test(a) && b === '.'))) out += ' ';
    }
    out += text;
  }
  return out.replace(/\n+/g, '\n');
}
const minifyCSS = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}').trim();

let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
// 1) 구글 폰트는 화면을 막지 않게: 먼저 기본 글꼴로 그리고, 받아지면 주아로 바꾼다
html = html.replace(/<link href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)" rel="stylesheet">/,
  '<script>(function(){var l=document.createElement("link");l.rel="stylesheet";l.href="$1";document.head.appendChild(l)})()</script><noscript><link rel="stylesheet" href="$1"></noscript>');
// 1.5) css/ 폴더의 스타일 파일들을 순서 그대로 한 <style> 로 합친다
html = html.replace(/(?:<link rel="stylesheet" href="(css\/[\w.-]+\.css)">\s*)+/, (block) => {
  const css = [...block.matchAll(/href="(css\/[\w.-]+\.css)"/g)].map((m) => fs.readFileSync(path.join(SRC, m[1]), 'utf8')).join('\n');
  return '<style>' + css + '</style>\n';
});
// 2) CSS 압축
html = html.replace(/<style>([\s\S]*?)<\/style>/g, (m, css) => '<style>' + minifyCSS(css) + '</style>');
// 3) 각 스크립트를 순서 그대로 인라인 (파일마다 따로 둬서 전역 동작은 원본과 같다)
let total = 0;
html = html.replace(/<script src="([\w.-]+\.js)"><\/script>/g, (m, f) => {
  const src = fs.readFileSync(path.join(SRC, f), 'utf8'), min = minifyJS(src, f);
  total += src.length - min.length;
  return '<script>' + min.replace(/<\/script/gi, '<\\/script') + '</script>';
});
// 4) HTML 들여쓰기 제거
html = html.split(/(<script>[\s\S]*?<\/script>)/).map((part, i) => i % 2 ? part : part.split('\n').map((l) => l.trim()).filter(Boolean).join('\n')).join('');
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), html);
// 호스팅용 (dist/web): 홈 화면에 설치 + 오프라인 (PWA). 아티팩트용 dist/index.html 에는 넣지 않는다
{
  const WEB = path.join(OUT, 'web'), PWA = path.join(__dirname, 'pwa'), ver = Date.now().toString(36);
  fs.mkdirSync(WEB, { recursive: true });
  const head = '<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#ffb3cf">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="뮤지컬스타">\n<link rel="apple-touch-icon" href="icon-180.png">\n<link rel="icon" type="image/png" href="icon-192.png">';
  const reg = '<script>if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) addEventListener("load", function () { var had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (r) { document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") r.update().catch(function () {}); }); }).catch(function () {}); navigator.serviceWorker.addEventListener("controllerchange", function () { if (had && !(window.__game && window.__game.state) && !sessionStorage.getItem("bs-sw-rl")) { sessionStorage.setItem("bs-sw-rl", "1"); location.reload(); } }); });</script>';
  const web = html.replace('<title>', head + '\n<title>').replace('</body>', reg + '\n</body>');
  fs.writeFileSync(path.join(WEB, 'index.html'), web);
  for (const f of ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png', '.htaccess']) fs.copyFileSync(path.join(PWA, f), path.join(WEB, f));
  fs.writeFileSync(path.join(WEB, 'sw.js'), fs.readFileSync(path.join(PWA, 'sw.js'), 'utf8').replace('__VER__', ver));
  console.log('dist/web (PWA)', fs.readdirSync(WEB).join(', '));
}
console.log('dist/index.html', (html.length / 1024).toFixed(0) + 'KB', 'JS saved', (total / 1024).toFixed(0) + 'KB');
