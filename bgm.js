// 8비트 배경 음악: 방 · 무대 · 어워즈 · 엔딩. WebAudio로 직접 연주 (파일 없음)
const Bgm = (() => {
  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  const freq = (n) => { const m = /^([A-G][b#]?)(\d)$/.exec(n); return m ? 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12) : 0; };
  const seq = (str) => str.replace(/\|/g, ' ').trim().split(/\s+/);
  const TRACKS = {
    // 방: 우쿨렐레 & 휘파람 + 가끔 오르골 (2바퀴째 글로켄 겹침)
    room: { tempo: 104, lead: 'triangle', vol: 1, style: 'orgel',
      chords: ['C4 E4 G4', 'A3 C4 E4', 'F3 A3 C4', 'G3 B3 D4', 'C4 E4 G4', 'F3 A3 C4', 'G3 B3 D4', 'C4 E4 G4'].map((c) => c.split(' ').map(freq)),
      roots: ['C2', 'A1', 'F1', 'G1', 'C2', 'F1', 'G1', 'C2'].map(freq),
      mel: seq('E5 - G5 - C6 - G5 - | A5 - G5 - E5 - - - | F5 - A5 - D6 - A5 - | G5 - F5 - D5 - - - | E5 - G5 - C6 - E6 - | D6 - C6 - A5 - G5 - | F5 - E5 - D5 - G5 - | C5 - - - - - - -'),
      bass: seq('C3 - G3 - C3 - G3 - | A2 - E3 - A2 - E3 - | F2 - C3 - F2 - C3 - | G2 - D3 - G2 - D3 - | C3 - G3 - C3 - G3 - | F2 - C3 - F2 - C3 - | G2 - D3 - G2 - B2 - | C3 - G3 - C3 - - -') },
    // 무대: 우쿨렐레 밴드 — 메인 BGM 악기로 신나게 (반 마디씩 화음)
    stage: { tempo: 132, lead: 'square', vol: 0.8, style: 'band',
      chords: ['F3 A3 C4', 'F3 A3 C4', 'E3 G3 C4', 'E3 G3 Bb3', 'G3 Bb3 D4', 'G3 Bb3 D4', 'F3 A3 C4', 'F3 A3 C4', 'F3 A3 C4', 'F3 A3 C4', 'F3 Bb3 D4', 'E3 G3 C4', 'F3 Bb3 D4', 'E3 G3 C4', 'F3 A3 C4', 'F3 A3 C4'].map((c) => c.split(' ').map(freq)),
      roots: ['F2', 'F2', 'C3', 'C3', 'G2', 'G2', 'F2', 'F2', 'F2', 'F2', 'Bb2', 'C3', 'Bb2', 'C3', 'F2', 'F2'].map(freq),
      mel: seq('C5 C5 F5 - A5 - G5 F5 | G5 - - - C5 - - - | D5 D5 G5 - Bb5 - A5 G5 | A5 - - - F5 - - - | F5 G5 A5 - C6 - A5 - | Bb5 A5 G5 - E5 - C5 - | D5 - E5 - F5 - G5 - | F5 - - - - - - -'),
      bass: seq('F2 - F3 - F2 - F3 - | C3 - C3 - C3 - E3 - | G2 - G3 - G2 - G3 - | F2 - A2 - C3 - F3 - | F2 - F3 - A2 - C3 - | Bb2 - Bb2 - C3 - C3 - | Bb2 - Bb2 - C3 - C3 - | F2 - C3 - F2 - - -') },
    // 어워즈 · 커튼콜: 팡파르 오케스트라 (반 마디씩 화음)
    awards: { tempo: 112, lead: 'square', vol: 0.8, style: 'fanfare',
      chords: ['C4 E4 G4', 'C4 E4 G4', 'C4 E4 G4', 'C4 E4 G4', 'F3 A3 C4', 'F3 A3 C4', 'G3 B3 D4', 'G3 B3 D4', 'A3 C4 E4', 'A3 C4 E4', 'F3 A3 C4', 'G3 B3 D4', 'C4 E4 G4', 'G3 B3 D4', 'C4 E4 G4', 'C4 E4 G4'].map((c) => c.split(' ').map(freq)),
      roots: ['C2', 'C2', 'C2', 'C2', 'F1', 'F1', 'G1', 'G1', 'A1', 'A1', 'F1', 'G1', 'C2', 'G1', 'C2', 'C2'].map(freq),
      mel: seq('G4 - C5 - E5 - G5 - | - - E5 G5 C6 - - - | A5 - G5 - E5 - F5 - | G5 - - - - - - - | C6 - B5 - A5 - G5 - | F5 - E5 - D5 - G5 - | E5 - C5 - D5 - B4 - | C5 - - - - - - -'),
      bass: seq('C3 - - - G2 - - - | C3 - - - E3 - - - | F2 - - - A2 - - - | G2 - - - B2 - - - | A2 - - - E3 - - - | F2 - - - G2 - - - | C3 - - - G2 - - - | C3 - - - - - - -') },
    // 엔딩: 오케스트라 피날레 (반 마디씩 화음, 2바퀴부터 웅장하게)
    ending: { tempo: 76, lead: 'triangle', vol: 1, style: 'finale',
      chords: ['C4 E4 G4', 'C4 E4 G4', 'A3 C4 E4', 'A3 C4 E4', 'F3 A3 C4', 'F3 A3 D4', 'G3 B3 D4', 'G3 B3 D4', 'C4 E4 G4', 'C4 E4 G4', 'G3 B3 E4', 'G3 B3 E4', 'F3 A3 C4', 'G3 B3 D4', 'C4 E4 G4', 'C4 E4 G4'].map((c) => c.split(' ').map(freq)),
      roots: ['C2', 'C2', 'A1', 'A1', 'F1', 'D2', 'G1', 'G1', 'C2', 'C2', 'E2', 'E2', 'F1', 'G1', 'C2', 'C2'].map(freq),
      mel: seq('C5 - E5 - G5 - - - | A5 - G5 - E5 - - - | F5 - E5 - D5 - - - | G4 - B4 - D5 - - - | C5 - E5 - G5 - C6 - | B5 - A5 - G5 - - - | F5 - D5 - G5 - B4 - | C5 - - - - - - -'),
      bass: seq('C3 - - - - - - - | A2 - - - - - - - | F2 - - - - - - - | G2 - - - - - - - | C3 - - - - - - - | E2 - - - - - - - | F2 - - - G2 - - - | C3 - - - - - - -') },
    broadway: { tempo: 150, lead: 'square', vol: 0.75, style: 'bigband', // 브로드웨이: 빅밴드 스윙 + 워킹 베이스
      chords: ['A3 C4 E4 F4', 'Bb3 D4 F4 G4', 'A3 C4 E4 F4', 'Bb3 C4 E4 G4', 'A3 C4 E4 F4', 'Bb3 D4 F4 Ab4', 'Bb3 C4 E4 G4', 'A3 C4 E4 F4'].map((c) => c.split(' ').map(freq)),
      mel: seq('F5 - A5 C6 - A5 F5 - | G5 - Bb5 D6 - Bb5 G5 - | A5 - C6 F6 - C6 A5 - | G5 F5 E5 F5 - - - - | F5 - A5 C6 - A5 F5 - | D6 - C6 Bb5 - A5 G5 - | A5 - G5 F5 - E5 D5 - | F5 - - - C5 - - -'),
      bass: seq('F2 - A2 - C3 - D3 - | G2 - Bb2 - D3 - E3 - | F2 - A2 - C3 - A2 - | C3 - Bb2 - A2 - G2 - | F2 - A2 - C3 - D3 - | Bb2 - D3 - F3 - D3 - | C3 - E3 - G3 - E3 - | F2 - C3 - F2 - - -') },
    theater: { tempo: 92, lead: 'triangle', vol: 1, style: 'piano', // 객석에서: 피아노 독주 → 휘파람이 이어받는 서곡
      chords: ['C4 E4 G4', 'A3 C4 E4', 'F3 A3 C4', 'G3 B3 D4', 'C4 E4 G4', 'F3 A3 D4', 'G3 B3 D4', 'C4 E4 G4'].map((c) => c.split(' ').map(freq)),
      roots: ['C2', 'A1', 'F1', 'G1', 'C2', 'F1', 'G1', 'C2'].map(freq),
      mel: seq('C5 - - E5 G5 - - - | A5 - G5 - E5 - - - | F5 - - A5 C6 - - - | B5 - A5 - G5 - - - | E5 - - G5 C6 - - - | D6 - C6 - A5 - G5 - | F5 - E5 - D5 - G5 - | C5 - - - - - - -'),
      bass: seq('C3 - G3 - E3 - G3 - | A2 - E3 - C3 - E3 - | F2 - C3 - A2 - C3 - | G2 - D3 - B2 - D3 - | C3 - G3 - E3 - G3 - | F2 - C3 - A2 - C3 - | G2 - D3 - G2 - B2 - | C3 - G3 - C3 - - -') },
    // 비비네 작업실: 오르골 실험실 (A장조) — 1바퀴 오르골, 2바퀴 휘파람 + 보글보글
    lab: { tempo: 116, lead: 'square', vol: 0.6, style: 'potion',
      mel: seq('A4 - C#5 E5 - C#5 A4 - | B4 - D5 F#5 - D5 B4 - | C#5 E5 A5 - G#5 E5 C#5 - | B4 - - - E5 - - - | A4 - C#5 E5 - C#5 A4 - | D5 - F#5 A5 - F#5 D5 - | C#5 B4 A4 - G#4 - B4 - | A4 - - - - - - -'),
      bass: seq('A2 - A3 - A2 - A3 - | B2 - B3 - B2 - B3 - | A2 - A3 - C#3 - A2 - | E2 - E3 - E2 - G#2 - | A2 - A3 - A2 - A3 - | D2 - D3 - F#2 - D3 - | E2 - E3 - E2 - E3 - | A2 - E3 - A2 - - -'),
      chords: ['A3 C#4 E4', 'B3 D4 F#4', 'A3 C#4 E4', 'G#3 B3 E4', 'A3 C#4 E4', 'A3 D4 F#4', 'G#3 B3 E4', 'A3 C#4 E4'].map((c) => c.split(' ').map(freq)),
      roots: ['A1', 'B1', 'A1', 'E2', 'A1', 'D2', 'E2', 'A1'].map(freq) },
    prologue: { tempo: 84, lead: 'triangle', vol: 1, style: 'dream', // 프롤로그: 꿈을 만난 날 — 오르골 독주 → 휘파람 + 우쿨렐레 (방 BGM으로 이어짐)
      chords: ['C4 E4 G4', 'C4 E4 G4', 'F3 A3 C4', 'G3 B3 D4', 'C4 E4 G4', 'F3 A3 C4', 'G3 B3 D4', 'C4 E4 G4'].map((c) => c.split(' ').map(freq)),
      roots: ['C2', 'C2', 'F1', 'G1', 'C2', 'F1', 'G1', 'C2'].map(freq),
      mel: seq('G4 - C5 - E5 - D5 - | C5 - - - G4 - - - | A4 - C5 - F5 - E5 - | D5 - - - - - - - | E5 - G5 - C6 - B5 - | A5 - G5 - F5 - E5 - | D5 - C5 - D5 - G5 - | C5 - - - - - - -'),
      bass: seq('C3 - - - G2 - - - | C3 - - - E3 - - - | F2 - - - A2 - - - | G2 - - - B2 - - - | C3 - - - E3 - - - | F2 - - - C3 - - - | G2 - - - G2 - - - | C3 - - - - - - -') },
  };
  let volume = 1;
  let ctx = null, master = null, echo = null, on = true, cur = null, step = 0, nextT = 0, timer = 0, paused = false;
  try { on = localStorage.getItem('bunnystar-bgm') !== 'off'; } catch (e) {}

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.045 * volume; master.connect(ctx.destination);
      // 은은한 메아리
      echo = ctx.createDelay(1); const fb = ctx.createGain(), wet = ctx.createGain(); fb.gain.value = 0.28; wet.gain.value = 0.35;
      echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(master);
    } catch (e) { ctx = null; }
  }
  function note(f, t, dur, type, vol, opt) {
    if (!f) return;
    opt = opt || {};
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (opt.slide) { o.frequency.setValueAtTime(f * 0.96, t); o.frequency.linearRampToValueAtTime(f, t + 0.06); }
    if (opt.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(dur, 0.4)); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (opt.att || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); if (opt.echo && echo) g.connect(echo); o.start(t); o.stop(t + dur + 0.05);
  }
  // 오르골 종소리: 기음 + 맑은 배음
  function bell(f, t, dur, vol, ec) {
    note(f, t, dur, 'sine', vol, { att: 0.004, echo: ec });
    note(f * 4, t, dur * 0.35, 'sine', vol * 0.18, { att: 0.002 });
    note(f * 2, t, dur * 0.6, 'sine', vol * 0.25, { att: 0.003 });
  }
  function pluck(f, t, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = 'triangle'; o.frequency.setValueAtTime(f, t); lp.type = 'lowpass'; lp.frequency.value = 2400;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g); g.connect(lp); lp.connect(master); o.start(t); o.stop(t + 0.35);
  }
  let noiseBuf = null;
  function noiseReady() {
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  }
  function shake(t, vol) {
    noiseReady();
    const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; hp.type = 'highpass'; hp.frequency.value = 6000;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    s.connect(hp); hp.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + 0.08);
  }
  function orgel(tr, i, t, hold, sd) {
    const loop = Math.floor(step / tr.mel.length) % 2, bar = i >> 3, s8 = i % 8, f = freq(tr.mel[i]), c = tr.chords[bar];
    // 휘파람 멜로디: 살짝 미끄러져 들어오고, 긴 음은 살랑 떨린다
    if (f) {
      note(f, t, sd * hold * 0.92, 'sine', 0.4, { att: 0.03, slide: true, vib: hold >= 2, echo: true });
      if (loop) note(f * 2, t, 0.6, 'sine', 0.09, { att: 0.002, echo: true }); // 2바퀴째: 글로켄
    }
    // 우쿨렐레: 화음을 아래위로 긁는다 (쿵 · 짝짝 짝)
    const dir = { 0: 1, 3: -1, 4: 1, 6: -1, 7: 1 }[s8];
    if (dir) { const ns = [c[0] * 2, c[1] * 2, c[2] * 2, c[0] * 4]; (dir > 0 ? ns : ns.slice().reverse()).forEach((x, k) => pluck(x, t + k * 0.014, dir > 0 ? 0.075 : 0.05)); }
    // 부드러운 베이스
    if (s8 === 0 || s8 === 4) note(tr.roots[bar] * 4, t, sd * 1.8, 'triangle', 0.45);
    // 쉐이커: 사각사각
    shake(t, s8 % 2 ? 0.025 : 0.035);
    // 가끔 오르골: 멜로디가 쉬어 가는 마디 끝에 종소리가 또르르
    if ((bar === 1 || bar === 3 || bar === 7) && s8 >= 4) bell([c[0], c[1], c[2], c[0] * 2][s8 - 4] * 4, t, 1.1, 0.1, true);
  }
  function kick(t, v) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.1);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.18);
  }
  function hiss(t, d, v, f, band) {
    noiseReady();
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; fl.type = band ? 'bandpass' : 'highpass'; fl.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
  function clap(t, v) { [0, 0.012, 0.024].forEach((d) => hiss(t + d, 0.05, v * 0.6, 1200, true)); hiss(t + 0.03, 0.14, v, 1100, true); }
  function band(tr, i, t, hold, sd) {
    const loop = Math.floor(step / tr.mel.length) % 2, bar = i >> 3, s8 = i % 8, hb = bar * 2 + (s8 >> 2), c = tr.chords[hb], r = tr.roots[hb], f = freq(tr.mel[i]);
    // 휘파람 멜로디 + 마림바 겹침
    if (f) {
      note(f, t, sd * hold * 0.92, 'sine', 0.36, { att: 0.02, slide: hold >= 2, vib: hold >= 3, echo: true });
      note(f * 2, t, 0.35, 'sine', 0.1, { att: 0.002 }); note(f * 8, t, 0.06, 'sine', 0.03, { att: 0.001 });
    }
    // 우쿨렐레: 촘촘하게 위아래로
    const dir = { 0: 1, 2: -1, 3: 1, 5: -1, 6: 1, 7: -1 }[s8];
    if (dir) { const ns = [c[0] * 2, c[1] * 2, c[2] * 2, c[0] * 4]; (dir > 0 ? ns : ns.slice().reverse()).forEach((x, k) => pluck(x, t + k * 0.011, dir > 0 ? 0.075 : 0.05)); }
    if (s8 === 0 || s8 === 3 || s8 === 4) note(r, t, sd * 1.5, 'triangle', 0.5);
    if (s8 === 0 || s8 === 4) kick(t, 0.35);
    if (s8 === 2 || s8 === 6) clap(t, 0.13);
    shake(t, s8 % 2 ? 0.025 : 0.035);
    // 2바퀴째: 마디 끝에 가끔 오르골
    if (loop && (bar === 3 || bar === 7) && s8 >= 4) bell([c[0], c[1], c[2], c[0] * 2][s8 - 4] * 4, t, 1, 0.1, true);
  }
  function lpTone(f, t, dur, type, vol, lp, att, dry) {
    if (!f) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(f, t); fl.type = 'lowpass'; fl.frequency.value = lp;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (att || 0.02)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(fl); fl.connect(master); if (echo && !dry) fl.connect(echo); o.start(t); o.stop(t + dur + 0.05);
  }
  function bigband(tr, i, t0, hold, sd) {
    const loop = Math.floor(step / tr.mel.length) % 2, bar = i >> 3, s8 = i % 8, c = tr.chords[bar], f = freq(tr.mel[i]), b = freq(tr.bass[i]);
    const t = t0 + (s8 % 2 ? sd * 0.33 : 0); // 스윙
    // 금관 섹션: 멜로디 + 아래 화음
    if (f) {
      lpTone(f, t, sd * hold * 0.88, 'sawtooth', 0.09, 2200);
      const all = c.concat(c.map((x) => x * 2), c.map((x) => x * 4)).filter((x) => x < f * 0.89);
      if (all.length) lpTone(all[all.length - 1], t, sd * hold * 0.85, 'sawtooth', 0.055, 1600);
      if (loop) lpTone(f / 2, t, sd * hold * 0.85, 'square', 0.03, 1000);
    }
    // 워킹 베이스
    if (b) lpTone(b * 2, t, sd * 1.9, 'triangle', 0.55, 800, 0.003);
    // 엇박 브라스 '빰!'
    if (s8 === 7 && bar % 2 === 1) c.forEach((x) => lpTone(x * 2, t, 0.18, 'sawtooth', 0.035, 2000, 0.008));
    // 드럼: 라이드 · 하이햇 · 킥 · 스네어 · 필 · 심벌
    hiss(t, s8 % 2 ? 0.05 : 0.12, s8 % 2 ? 0.025 : 0.04, 7000);
    if (s8 === 2 || s8 === 6) { hiss(t, 0.04, 0.045, 3000); hiss(t, 0.1, 0.08, 1800); }
    if (s8 === 0) kick(t, 0.35);
    if ((bar === 3 || bar === 7) && s8 >= 5) hiss(t, 0.08, 0.1, 1500);
    if (i === 0) hiss(t, 1.2, 0.07, 5000);
  }
  function piano(tr, i, t, hold, sd) {
    const loop = Math.floor(step / tr.mel.length) % 2, bar = i >> 3, s8 = i % 8, c = tr.chords[bar], f = freq(tr.mel[i]);
    const key = (fr, v, d) => { note(fr, t, d, 'triangle', v, { att: 0.003 }); note(fr * 2, t, d * 0.4, 'sine', v * 0.3, { att: 0.002 }); };
    // 1바퀴: 피아노 독주 / 2바퀴: 휘파람이 멜로디를 이어받는다
    if (f) { if (!loop) key(f, 0.32, Math.max(0.8, sd * hold * 1.3)); else note(f, t, sd * hold * 0.95, 'sine', 0.36, { att: 0.03, slide: true, vib: hold >= 2, echo: true }); }
    // 왼손: 알베르티 반주 + 마디 첫 박 베이스
    if (s8 % 2 === 0) key([c[0], c[2], c[1], c[2]][s8 >> 1], 0.1, 0.6);
    if (s8 === 0) key(tr.roots[bar] * 2, 0.25, 1.6);
    // 2바퀴째: 마디 끝에 가끔 오르골
    if (loop && (bar === 3 || bar === 7) && s8 >= 4) bell([c[0], c[1], c[2], c[0] * 2][s8 - 4] * 4, t, 1.1, 0.1, true);
  }
  function timp(f, t, v) {
    note(f, t, 0.6, 'sine', v, { att: 0.004 }); note(f * 1.5, t, 0.25, 'sine', v * 0.2, { att: 0.004 });
    hiss(t, 0.05, v * 0.15, 300, true);
  }
  function fanfare(tr, i, t, hold, sd) {
    const loop = Math.floor(step / tr.mel.length) % 2, bar = i >> 3, s8 = i % 8, hb = bar * 2 + (s8 >> 2), c = tr.chords[hb], r = tr.roots[hb], f = freq(tr.mel[i]);
    // 금관 섹션: 멜로디 + 아래 화음 + 한 옥타브 아래
    if (f) {
      lpTone(f, t, sd * hold * 0.92, 'sawtooth', 0.13, 2400, 0.025);
      const all = c.concat(c.map((x) => x * 2), c.map((x) => x * 4)).filter((x) => x < f * 0.89);
      if (all.length) lpTone(all[all.length - 1], t, sd * hold * 0.9, 'sawtooth', 0.085, 1800, 0.025, true);
      lpTone(f / 2, t, sd * hold * 0.9, 'sawtooth', 0.05, 1000, 0.03, true);
      if (loop) bell(f * 2, t, 0.7, 0.09); // 2바퀴째: 글로켄
    }
    // 낮은 금관 + 현악 배경
    if (s8 % 4 === 0) { lpTone(r * 2, t, sd * 3.8, 'sawtooth', 0.1, 600, 0.05, true); c.forEach((x) => lpTone(x, t, sd * 3.8, 'sawtooth', 0.018, 1300, 0.15, true)); }
    // 팀파니: 마디 첫 박 + 두 마디마다 두구두구
    if (s8 === 0) timp(r * 2, t, 0.6);
    if (s8 === 6 && bar % 2 === 1) [0, 1, 2, 3].forEach((k) => timp(r * 2, t + k * sd / 2, 0.2 + k * 0.08));
    if (i === 0) hiss(t, 1.6, 0.09, 5000); // 심벌
  }
  function bubble(t, f0, v) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 2.2, t + 0.08);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.12);
  }
  function potion(tr, i, t, hold, sd) {
    const loop = Math.floor(step / tr.mel.length) % 2, bar = i >> 3, s8 = i % 8, c = tr.chords[bar], f = freq(tr.mel[i]);
    // 1바퀴: 오르골 멜로디 / 2바퀴: 휘파람이 이어받고 오르골이 살짝 겹친다
    if (f) {
      if (!loop) bell(f * 2, t, Math.max(0.8, sd * hold * 1.4), 0.32, true);
      else { note(f, t, sd * hold * 0.95, 'sine', 0.34, { att: 0.03, slide: true, vib: hold >= 2, echo: true }); bell(f * 2, t, 0.5, 0.06); }
    }
    // 오르골 분산화음
    if (s8 % 2 === 0) bell([c[0], c[2], c[1], c[2]][s8 >> 1] * 2, t, 0.7, 0.07);
    // 베이스 + 신비한 화음 배경
    if (s8 === 0) { note(tr.roots[bar] * 2, t, sd * 7.5, 'sine', 0.3, { att: 0.05 }); c.forEach((x) => note(x * 1.003, t, sd * 7.8, 'triangle', 0.025, { att: 0.5 })); }
    // 두 마디마다 비커에서 보글보글
    if (s8 === 4 && bar % 2 === 1) [0, 1, 2].forEach((k) => bubble(t + k * 0.09 + Math.random() * 0.03, 500 + Math.random() * 500, 0.09));
  }
  function dream(tr, i, t, hold, sd) {
    const later = step >= tr.mel.length, bar = i >> 3, s8 = i % 8, c = tr.chords[bar], r = tr.roots[bar], f = freq(tr.mel[i]);
    if (!later) { // 1바퀴: 오르골 독주
      if (f) bell(f * 2, t, Math.max(1, sd * hold * 1.5), 0.36, true);
      if (s8 % 2 === 0) bell([c[0], c[2], c[1], c[2]][s8 >> 1] * 2, t, 0.8, 0.07);
      if (s8 === 0) note(r * 4, t, sd * 7, 'sine', 0.25, { att: 0.05 });
      return;
    }
    // 그다음부터: 휘파람 + 살며시 우쿨렐레 · 쉐이커 + 가끔 오르골
    if (f) note(f, t, sd * hold * 0.95, 'sine', 0.36, { att: 0.03, slide: true, vib: hold >= 2, echo: true });
    const dir = { 0: 1, 3: -1, 4: 1, 6: -1 }[s8];
    if (dir) { const ns = [c[0] * 2, c[1] * 2, c[2] * 2, c[0] * 4]; (dir > 0 ? ns : ns.slice().reverse()).forEach((x, k) => pluck(x, t + k * 0.018, dir > 0 ? 0.06 : 0.04)); }
    if (s8 === 0 || s8 === 4) note(r * 2, t, sd * 3, 'triangle', 0.4);
    shake(t, s8 % 2 ? 0.015 : 0.022);
    if ((bar === 3 || bar === 7) && s8 >= 4) bell([c[0], c[1], c[2], c[0] * 2][s8 - 4] * 4, t, 1.1, 0.1, true);
  }
  function finale(tr, i, t, hold, sd) {
    const grand = step >= tr.mel.length, bar = i >> 3, s8 = i % 8, hb = bar * 2 + (s8 >> 2), c = tr.chords[hb], r = tr.roots[hb], f = freq(tr.mel[i]);
    // 현악 멜로디 + 호른
    if (f) {
      lpTone(f, t, sd * hold * 0.95, 'sawtooth', 0.1, 2200, 0.08);
      lpTone(f / 2, t, sd * hold * 0.95, 'sawtooth', 0.05, 1200, 0.1, true);
      if (grand) bell(f * 2, t, 1, 0.09);
    }
    // 하프
    note([c[0], c[1], c[2], c[1]][s8 % 4] * 2, t, 0.9, 'triangle', 0.07, { att: 0.002 });
    // 낮은 현 + 화음 배경 (2바퀴부터 금관 화음)
    if (s8 % 4 === 0) {
      lpTone(r * 2, t, sd * 3.9, 'sawtooth', 0.09, 600, 0.08, true);
      c.forEach((x) => { lpTone(x, t, sd * 4.2, 'sawtooth', 0.02, 1400, 0.5, true); lpTone(x * 1.003, t, sd * 4.2, 'sawtooth', 0.012, 1400, 0.6, true); });
      if (grand) c.forEach((x) => lpTone(x, t, sd * 3.8, 'sawtooth', 0.025, 1100, 0.15, true));
    }
    // 팀파니
    if (s8 === 0 && (bar % 2 === 0 || grand)) { note(r * 2, t, 0.9, 'sine', 0.4, { att: 0.004 }); hiss(t, 0.05, 0.05, 300, true); }
    // 마지막 음: 심벌 여운 + 큰 팀파니
    if (grand && i === tr.mel.length - 8) { hiss(t, 3, 0.07, 4000); note(r * 2, t, 0.9, 'sine', 0.6, { att: 0.004 }); }
  }
  function tick() {
    if (!ctx || !cur || paused || !on) return;
    const tr = TRACKS[cur], len = tr.mel.length, sd = 60 / tr.tempo / 2;
    while (nextT < ctx.currentTime + 0.25) {
      const i = step % len;
      // 이어지는 '-'만큼 음을 늘린다
      let hold = 1; while (hold < 4 && tr.mel[(i + hold) % len] === '-') hold++;
      if (tr.style) { ({ band, orgel, bigband, piano, fanfare, potion, dream, finale })[tr.style](tr, i, nextT, hold, sd); nextT += sd; step++; continue; }
      note(freq(tr.mel[i]), nextT, sd * hold * 0.9, tr.lead, 0.5 * tr.vol);
      let bh = 1; while (bh < 8 && tr.bass[(i + bh) % len] === '-') bh++;
      note(freq(tr.bass[i]), nextT, sd * bh * 0.85, 'triangle', 0.7);
      nextT += sd; step++;
    }
  }
  function play(name) {
    if (!TRACKS[name] || cur === name) return;
    cur = name; step = 0;
    if (ctx) nextT = ctx.currentTime + 0.08;
    if (!timer) timer = setInterval(tick, 60);
  }
  function setOn(v) {
    on = v;
    try { localStorage.setItem('bunnystar-bgm', v ? 'on' : 'off'); } catch (e) {}
    if (v) { init(); if (ctx) nextT = ctx.currentTime + 0.08; }
  }
  // 브라우저 정책: 첫 터치/클릭 뒤에 소리를 켤 수 있다
  const unlock = () => { if (on) { init(); if (ctx) nextT = Math.max(nextT, ctx.currentTime + 0.05); } };
  window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
  window.addEventListener('mini:start', () => { paused = true; });
  window.addEventListener('mini:end', () => { paused = false; if (ctx) nextT = ctx.currentTime + 0.1; });
  function setVolume(v) { volume = v; if (master) master.gain.value = 0.045 * volume; }
  // 방 배경 소리 (음악 밑에 아주 작게): 'rain' 빗소리 · 'night' 귀뚜라미 · null 없음
  let amb = null, rainSrc = null, rainGain = null, chirpT = 0;
  function setAmbient(k) { amb = k || null; ambTick(); }
  function ambTick() {
    const want = ctx && on && !paused && cur === 'room' ? amb : null;
    if (want === 'rain' && !rainSrc) {
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = last * 0.6 + w * 0.4; d[i] = last + (Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 2.5 : 0); } // 잔잔한 빗소리 + 가끔 톡
      rainSrc = ctx.createBufferSource(); rainSrc.buffer = buf; rainSrc.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 300;
      rainGain = ctx.createGain(); rainGain.gain.setValueAtTime(0.0001, ctx.currentTime); rainGain.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 1.5);
      rainSrc.connect(lp); lp.connect(hp); hp.connect(rainGain); rainGain.connect(master); rainSrc.start();
    } else if (want !== 'rain' && rainSrc) {
      const src = rainSrc; rainGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3); setTimeout(() => { try { src.stop(); } catch (e) {} }, 1500);
      rainSrc = null; rainGain = null;
    }
    if (want === 'night' && ctx.currentTime >= chirpT) { // 귀뚜라미: 찌르르 세 번
      const t0 = ctx.currentTime + 0.05;
      for (let i = 0; i < 3; i++) note(4300 + Math.random() * 200, t0 + i * 0.07, 0.04, 'sine', 0.18, { att: 0.005 });
      chirpT = t0 + 0.9 + Math.random() * 1.6;
    }
  }
  setInterval(() => { if (ctx) ambTick(); }, 200);
  // 다른 앱으로 가거나 화면을 끄면 음악도 멈춘다 (돌아오면 이어서)
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    try { if (document.hidden) ctx.suspend(); else ctx.resume(); } catch (e) {}
  });
  return { play, setOn, setVolume, setAmbient, get on() { return on; }, get track() { return cur; } };
})();
