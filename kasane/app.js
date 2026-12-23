'use strict';
const $ = (s) => document.querySelector(s);
const el = (cls, parent, tag = 'div') => { const e = document.createElement(tag); e.className = cls; parent && parent.append(e); return e; };
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* つかえなくても うごく */ } } };
const K = KASANE;
const HOLD = 3200; // ひんとで かさねて みせる じかん
const PER = 5;     // 1かいに だす もんだいの かず（20もん つくって、そこから 5もん）
const LIVES = 5;   // まちがえて いい かいすう。これだけ まちがえたら おしまい

/* ───────── おと ───────── */
let soundOn = store.get('kasane-sound') !== 'off', ac = null, voice = null, hiss = null;
function unlock() {
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); }
  if (ac && ac.state !== 'running') ac.resume();
}
function tone(f0, t, d, { type = 'sine', vol = .2, to = f0 } = {}) {
  if (!ac || !soundOn) return;
  const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(to, s + d);
  g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + .012); g.gain.exponentialRampToValueAtTime(.0001, s + d);
  o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d + .03);
}
// しゅっ という かぜの おと（ふぃるむが うごく）
function swoosh(t, d, f0, f1, vol) {
  if (!ac || !soundOn) return;
  if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = hiss.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const s = ac.currentTime + t, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = hiss; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(f0, s); f.frequency.exponentialRampToValueAtTime(f1, s + d);
  g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + d * .35); g.gain.exponentialRampToValueAtTime(.0001, s + d);
  src.connect(f).connect(g).connect(ac.destination); src.start(s); src.stop(s + d + .02);
}
const sfx = {
  tap: () => tone(620, 0, .09, { vol: .12, to: 880 }),
  swish: () => swoosh(0, .3, 700, 3400, .22),
  whoosh: () => swoosh(0, .55, 300, 2600, .28),
  drop: () => { tone(240, 0, .13, { type: 'triangle', vol: .16, to: 120 }); swoosh(0, .08, 2200, 900, .08); },
  pen: (k) => tone(900 + k * 90, 0, .06, { vol: .035, to: 1300 + k * 90 }),
  pita: (k = 0) => { tone(880 * 2 ** (k / 12), 0, .08, { vol: .16, to: 1320 * 2 ** (k / 12) }); tone(1568 * 2 ** (k / 12), .06, .22, { type: 'triangle', vol: .12 }); },
  ready: () => [523, 659, 784].forEach((f, i) => tone(f, i * .07, .16, { vol: .11 })),
  good: () => { tone(988, 0, .28, { vol: .22 }); tone(784, .2, .55, { vol: .22 }); [523, 659, 784, 1047].forEach((f, i) => tone(f, .7 + i * .1, i === 3 ? .6 : .15, { type: 'triangle', vol: .22 })); },
  bad: () => { tone(330, 0, .22, { type: 'triangle', vol: .2, to: 300 }); tone(262, .24, .45, { type: 'triangle', vol: .2, to: 196 }); },
  fan: () => [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * .14, i === 7 ? .9 : .16, { type: 'triangle', vol: .22 })),
  // でんしゃが くる：がたん ごとん と、ぷぁーん
  train: () => { for (let i = 0; i < 6; i++) { tone(150, i * .27, .09, { type: 'triangle', vol: .2, to: 90 }); tone(130, i * .27 + .1, .09, { type: 'triangle', vol: .16, to: 80 }); }
    [[466, 1.75], [554, 1.75]].forEach(([f]) => { tone(f, 1.75, .75, { type: 'sawtooth', vol: .06 }); tone(f * 1.5, 1.75, .75, { type: 'square', vol: .025 }); }); },
  over: () => [392, 349, 311, 262].forEach((f, i) => tone(f, i * .3, i === 3 ? .8 : .26, { type: 'triangle', vol: .18, to: i === 3 ? 220 : f })),
};
const synth = window.speechSynthesis;
const pickVoice = () => { const v = synth.getVoices().filter((x) => /^ja/i.test(x.lang)); voice = v.find((x) => /kyoko|o-?ren|nanami|google/i.test(x.name)) || v[0] || null; };
if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); }
function say(text) {
  if (!synth || !soundOn) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; if (voice) u.voice = voice; u.rate = .95; u.pitch = 1.25; synth.speak(u);
}

/* ───────── え を かく ───────── */
const LINE = ['#1d6fd8', '#e8336b', '#23a046'];
const star = (() => { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? .13 : .31, a = -Math.PI / 2 + i * Math.PI / 5; p.push((r * Math.cos(a)).toFixed(3) + ' ' + (r * Math.sin(a)).toFixed(3)); } return 'M' + p.join('L') + 'Z'; })();
const SYM = {
  heart: '<path d="M0 .3C-.62-.08-.36-.52 0-.2.36-.52.62-.08 0 .3Z" fill="#ec2f5b"/>',
  diamond: '<path d="M0-.34.25 0 0 .34-.25 0Z" fill="#f26b1d"/>',
  spade: '<path d="M0-.33C-.6.06-.36.42-.04.16L-.13.33H.13L.04.16C.36.42.6.06 0-.33Z" fill="#2b2f4a"/>',
  club: '<g fill="#2b7a3d"><circle cy="-.15" r=".125"/><circle cx="-.15" cy=".07" r=".125"/><circle cx=".15" cy=".07" r=".125"/><path d="M-.035.04-.12.33H.12L.035.04Z"/></g>',
  star: `<path d="${star}" fill="#ffbf00" stroke="#c98a00" stroke-width=".025" stroke-linejoin="round"/>`,
  circle: '<circle r=".2" fill="#1d8ce8"/>',
};
const VB = 'viewBox="-.13 -.13 2.26 2.26"';
const seg = ([a, b]) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
const symbol = ([p, k], d = 0) => { const [x, y] = K.SPOTS[p]; return `<g class="sy" transform="translate(${x} ${y})"><g class="pp" style="animation-delay:${d}s">${SYM[k]}</g></g>`; };
// すけた かーど（なんまいめ か で いろが かわる）
function cardSvg(c, i, t0 = 0) {
  let s = `<svg ${VB}><rect x="0" y="0" width="2" height="2" rx=".05" fill="url(#f${i})"/><path class="sheen" d="M.12 0h.32L0 .44V.12Q0 0 .12 0ZM.62 0h.12L0 .74V.62Z"/>`;
  c.st.forEach((si, k) => { const S = K.STROKES[si]; s += `<path class="ln" pathLength="1" stroke="${LINE[i]}" style="animation-delay:${(t0 + k * .22).toFixed(2)}s" d="${seg([S.a, S.b])}"/>`; });
  c.sy.forEach((y, k) => { s += symbol(y, t0 + c.st.length * .22 + k * .12); });
  return s + '<rect class="edge" x="0" y="0" width="2" height="2" rx=".05"/></svg>';
}
// こたえの え（しろい かみに くろい せん）
function picSvg(e) {
  let s = `<svg ${VB}><rect x="0" y="0" width="2" height="2" rx=".05" fill="#fff"/>`;
  for (const k of e.atoms) s += `<path class="ln" pathLength="1" stroke="#3a2d22" d="${seg(K.ATOMS.get(k))}"/>`;
  for (const y of e.sy) s += symbol(y);
  return s + '<rect class="edge" x="0" y="0" width="2" height="2" rx=".05"/></svg>';
}

/* ───────── うごき ───────── */
const tf = (m) => `translate(${m.x}px,${m.y}px) scale(${m.s}) rotate(${m.r || 0}deg)`;
const HOME = { x: 0, y: 0, s: 1, r: 0 };
// ふぃるむを うごかす（lift：とちゅうで ふわっと うく）
async function move(f, to, { dur = 650, ease = 'cubic-bezier(.3,1.35,.5,1)', lift = 0, spin = 0 } = {}) {
  const from = f.m || HOME; f.m = to;
  const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - lift, s: (from.s + to.s) / 2 * (lift ? 1.08 : 1), r: spin };
  const a = f.e.animate(lift ? [{ transform: tf(from) }, { transform: tf(mid), offset: .5 }, { transform: tf(to) }] : [{ transform: tf(from) }, { transform: tf(to) }], { duration: dur, easing: ease, fill: 'forwards' });
  try { await a.finished; } catch { /* とちゅうで とめた */ }
  f.e.style.transform = tf(to); a.cancel();
}
function sparkle(x, y, n = 10, parent = $('#stage')) {
  if (!parent.animate) return;
  for (let i = 0; i < n; i++) {
    const s = el('spk', parent), a = (i / n) * Math.PI * 2 + Math.random() * .4, d = 50 + Math.random() * 45, c = ['#ffd400', '#ff6fae', '#6fc3ff', '#7ee08a'][i % 4];
    s.style.background = c;
    s.animate([{ transform: `translate(${x}px,${y}px) scale(.3)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d}px) scale(1.2) rotate(120deg)`, opacity: 0 }], { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => s.remove();
  }
}

/* ───────── がめん ───────── */
const show = (id) => { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); $('#bad').classList.remove('on', 'last'); };
const quiz = $('#quiz'), stage = $('#stage'), tray = $('#tray');
let level = 'easy', list = [], at = 0, run = 0, phase = 'title', Q = null, films = [], opts = [], miss = 0, prize = null;
const ASK = 'かさねると、どうなる？';
const setPhase = (p) => { phase = p; quiz.classList.toggle('hint', p === 'hint'); quiz.classList.toggle('wow', p === 'wow' || p === 'good'); quiz.classList.toggle('intro', p === 'intro'); };

function title() {
  run++; synth && synth.cancel(); setPhase('title'); show('title');
  // たいとるの おてほん：2まいが よってきて かさなる
  const sk = (k) => K.STROKES.findIndex((s) => s.key === k), d = $('#demo'), a = { st: [sk('0022'), sk('0121')], sy: [[4, 'heart']] }, b = { st: [sk('0220')], sy: [[7, 'star']] };
  d.innerHTML = ''; [a, b].forEach((c, i) => { const f = el('film', d); f.innerHTML = `<div class="in st">${cardSvg(c, i)}</div>`; });
}

// 20もん つくって、ばらばらに 5もん えらぶ（やさしい じゅんは そのまま）
function pick5(lv) { const all = K.list(lv); return shuffle(all.map((_, i) => i)).slice(0, PER).sort((a, b) => a - b).map((i) => all[i]); }
// ごほうびの でんしゃ（まえと おなじ でんしゃは なるべく ださない。さきに よみこんで おく）
function pickTrain() {
  const T = window.DENSHA || []; if (!T.length) return null;
  const last = store.get('kasane-train'), c = T.filter((t) => t.id !== last), t = (c.length ? c : T)[rnd(c.length || T.length)];
  t.src = '../densha/img/' + t.id + '.webp'; new Image().src = t.src; return t;
}
function paintLives() { $('#lives').innerHTML = Array.from({ length: LIVES }, (_, i) => `<i class="${i < LIVES - miss ? '' : 'lost'}"><svg viewBox="-1 -1 2 2"><path d="M0 .78C-1.2-.05-.72-.95 0-.36.72-.95 1.2-.05 0 .78Z"/></svg></i>`).join(''); $('#lives').setAttribute('aria-label', `あと ${LIVES - miss}かい まちがえても だいじょうぶ`); }
function start(lv) { level = lv; list = pick5(lv); at = 0; miss = 0; prize = pickTrain(); $('#dots').innerHTML = '<i></i>'.repeat(list.length); paintLives(); show('quiz'); question(); }

async function question() {
  const my = ++run; Q = list[at]; setPhase('intro');
  [...$('#dots').children].forEach((d, i) => { d.className = i < at ? 'done' : i === at ? 'now' : ''; });
  $('#dots').setAttribute('aria-label', `${list.length}もんちゅう ${at + 1}もんめ`);
  stage.querySelectorAll('.film,.plus,.qmark,.spk').forEach((e) => e.remove()); tray.textContent = ''; $('#win').hidden = true; $('#stamp').classList.remove('on');
  films = Q.cards.map((c, i) => {
    const e = el('film', stage), t0 = .55 + i * .28; e.innerHTML = `<div class="in">${cardSvg(c, i, t0)}</div>`; e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${i + 1}まいめの かーど`);
    const f = { e, i, m: HOME, in: e.firstChild }; e.onclick = () => flutter(f); return f;
  });
  films.slice(1).forEach(() => { const p = el('plus', stage); p.innerHTML = '<svg viewBox="0 0 30 30"><path d="M15 5v20M5 15h20" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>'; });
  layout();
  // うえから ひらひら おちてくる → せんが ひとりでに かける
  films.forEach((f, i) => {
    f.in.animate?.([{ transform: 'translateY(-160%) rotate(-16deg)', opacity: 0 }, { transform: 'translateY(5%) rotate(3deg)', opacity: 1, offset: .72 }, { transform: 'none' }], { duration: 720, delay: i * 280, easing: 'ease-out', fill: 'backwards' });
    setTimeout(() => { if (my === run) sfx.drop(); }, i * 280 + 520);
    const n = Q.cards[i].st.length; for (let k = 0; k < n; k++) setTimeout(() => { if (my === run) sfx.pen(k); }, (550 + i * 280 + k * 220));
  });
  say(ASK);
  await wait(900 + films.length * 300); if (my !== run) return;
  answer();
}
function answer() {
  setPhase('answer'); sfx.ready(); tray.textContent = '';
  opts = Q.opts.map((e, k) => { const b = el('opt', tray, 'button'); b.style.animationDelay = k * .08 + 's'; b.innerHTML = picSvg(e); b.setAttribute('aria-label', `${k + 1}ばんの え`); b.onclick = () => choose(k, b); return b; });
  layout();
}

// ならべかた（ふぃるむは すてーじ、こたえは したの とれい）
function layout() {
  const w = stage.clientWidth, H = stage.clientHeight, land = innerWidth > innerHeight * 1.15 && innerHeight < 560;
  const m = Q ? Q.opts.length : 4, cols = land ? 2 : m === 3 ? 3 : 2, rows = Math.ceil(m / cols), gap = 10;
  const qh = quiz.clientHeight, tw = land ? Math.min(innerWidth * .34, 330) : Math.min(stage.clientWidth || innerWidth, 640);
  const o = Math.floor(Math.min((tw - gap * (cols - 1) - 8) / cols, ((land ? qh - 70 : qh * .4) - gap * (rows - 1)) / rows, 170));
  tray.style.setProperty('--o', o + 'px'); tray.style.setProperty('--c', cols); tray.style.setProperty('--g', gap + 'px');
  if (!films.length || !w) return;
  const n = films.length, g = n === 3 ? 24 : 38, h = H - 50, s = Math.max(60, Math.min((w - g * (n - 1) - 8) / n, h - 6, 260));
  const x0 = (w - (n * s + (n - 1) * g)) / 2, y = Math.max(2, (h - s) / 2 + 4);
  films.forEach((f, i) => { f.home = { x: x0 + i * (s + g), y, s }; Object.assign(f.e.style, { left: f.home.x + 'px', top: y + 'px', width: s + 'px', height: s + 'px' }); });
  stage.querySelectorAll('.plus').forEach((p, i) => { Object.assign(p.style, { left: x0 + (i + 1) * (s + g) - g / 2 + 'px', top: y + s / 2 + 'px' }); });
}

// かーどを さわると ひらひら
function flutter(f) {
  if (!['answer', 'intro', 'bad'].includes(phase) || !f.in.animate) return;
  unlock(); sfx.swish();
  f.in.animate([{ transform: 'none' }, { transform: 'perspective(600px) rotateY(28deg) rotate(-5deg) translateY(-6%)', offset: .3 }, { transform: 'perspective(600px) rotateY(-18deg) rotate(4deg)', offset: .62 }, { transform: 'none' }], { duration: 620, easing: 'ease-in-out' });
}

/* ───────── ひんと：よこから すーっと ちかづいて、そのまま かさなる ───────── */
async function hint() {
  if (phase !== 'answer') return;
  const my = run, n = films.length; unlock(); setPhase('hint'); clearWiggle();
  // かさねる 2まいは となりどうし（ほかの かーどを とびこえない）。のこりの 1まいは うごく きょりが みじかい がわに おく
  const pair = n === 2 ? [0, 1] : rnd(2) ? [0, 1] : [1, 2], rest = films.filter((f) => !pair.includes(f.i)), restLeft = n === 3 && pair[0] === 1;
  say(n === 2 ? 'かさねて みるよ！' : '2まい だけ、かさねて みるよ！');
  const w = stage.clientWidth, h = stage.clientHeight - 20, S = Math.min(w * (n === 2 ? .62 : .52), h - 24, 280), cy = Math.max(18, (h - S) / 2 + 10);
  // 3まいの ときは、のこりの 1まいを まっすぐ（かたむけずに）よこに おく。かさねた 2まいと ならべて そうぞう しやすく
  const gap = 12, sz = n === 2 ? 0 : Math.max(60, Math.min(S * .74, w - S - gap - 12)), x0 = n === 2 ? (w - S) / 2 : Math.max(6, (w - S - gap - sz) / 2);
  const cx = restLeft ? x0 + sz + gap : x0, rx = restLeft ? x0 : x0 + S + gap;
  const spot = (f, x, y, size) => ({ x: x - f.home.x, y: y - f.home.y, s: size / f.home.s, r: 0 });
  const glide = { dur: 1500, ease: 'cubic-bezier(.42,0,.25,1)' }; // はねない、まわらない、うかない
  stage.querySelectorAll('.plus').forEach((p) => p.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }));
  const [A, B] = pair.map((i) => films[i]); B.e.classList.add('up'); swoosh(0, 1.4, 260, 900, .12);
  await Promise.all([move(A, spot(A, cx, cy, S), glide), move(B, spot(B, cx, cy, S), glide), ...rest.map((f) => move(f, spot(f, rx, cy + (S - sz) / 2, sz), glide))]); if (my !== run) return;
  sfx.pita();
  const qs = rest.map((f) => { const q = el('qmark', stage); q.textContent = '？'; const r = f.e.getBoundingClientRect(), sr = stage.getBoundingClientRect(); Object.assign(q.style, { left: r.left - sr.left + r.width / 2 + 'px', top: r.top - sr.top - 8 + 'px' }); return q; });
  const bar = $('#clock i'); bar.getAnimations?.().forEach((a) => a.cancel()); bar.animate?.([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: HOLD, easing: 'linear', fill: 'forwards' });
  await wait(HOLD); if (my !== run) return;
  // もとに もどる（きた みちを すーっと もどる）
  qs.forEach((q) => q.remove());
  await Promise.all(films.map((f) => move(f, HOME, { ...glide, dur: 1100 }))); if (my !== run) return;
  B.e.classList.remove('up'); stage.querySelectorAll('.plus').forEach((p) => p.getAnimations?.().forEach((a) => a.cancel()));
  setPhase('answer');
}
function clearWiggle() { $('#hintBtn').classList.remove('wiggle'); }

/* ───────── こたえる ───────── */
function choose(k, b) {
  if (phase !== 'answer' || b.classList.contains('no')) return; unlock(); // いちど まちがえた えは もう かぞえない
  if (k === Q.correct) return correct(b);
  setPhase('bad'); const my = run; b.classList.add('shake', 'no'); sfx.bad(); miss++; paintLives();
  const heart = $('#lives').children[LIVES - miss]; heart && heart.classList.add('pop');
  clearTimeout(choose.t);
  if (miss >= LIVES) { $('#bad').classList.add('on', 'last'); say('ざんねん。'); choose.t = setTimeout(() => { if (my === run) over(); }, 1700); return; }
  $('#bad').classList.add('on'); say('ざんねん。もういっかい、やってみよう！');
  choose.t = setTimeout(() => closeBad(my), 1800);
}
function closeBad(my) {
  if (my !== run || phase !== 'bad') return;
  $('#bad').classList.remove('on'); document.querySelectorAll('.opt.shake').forEach((c) => c.classList.remove('shake'));
  setPhase('answer'); const h = $('#hintBtn'); h.classList.remove('wiggle'); void h.offsetWidth; h.classList.add('wiggle'); setTimeout(clearWiggle, 2000);
}
async function correct(b) {
  const my = run; setPhase('wow'); clearWiggle();
  b.classList.add('ok'); opts.forEach((o) => o !== b && o.classList.add('out'));
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ring.setAttribute('viewBox', '0 0 100 100'); ring.setAttribute('class', 'maru'); ring.innerHTML = '<circle cx="50" cy="50" r="44" pathLength="100"/>'; b.append(ring);
  sfx.good(); say('せいかい！'); $('#stamp').classList.add('on'); $('#dots').children[at].className = 'done'; confetti();
  await wait(1250); if (my !== run) return; $('#stamp').classList.remove('on');
  // かーどが 1まいずつ とんで、こたえの えに ぴったり かさなる
  stage.querySelectorAll('.plus').forEach((p) => p.animate?.([{ opacity: 1 }, { opacity: 0, transform: 'scale(0)' }], { duration: 250, fill: 'forwards' }));
  b.classList.add('fly'); const r = b.querySelector('svg').getBoundingClientRect(), sr = stage.getBoundingClientRect();
  for (const f of films) {
    if (my !== run) return; f.e.classList.add('up'); sfx.whoosh();
    await move(f, { x: r.left - sr.left - f.home.x, y: r.top - sr.top - f.home.y, s: r.width / f.home.s, r: 0 }, { dur: 720, lift: 80, spin: f.i % 2 ? 14 : -14 }); if (my !== run) return;
    f.e.classList.add('landed'); sfx.pita(f.i * 3); b.animate?.([{ transform: 'scale(.92)' }, { transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    sparkle(r.left - sr.left + r.width / 2, r.top - sr.top + r.height / 2, 8);
  }
  if (my !== run) return;
  $('#win').hidden = false; say('ぴったり！'); setPhase('good');
}
function next() { if (phase !== 'good') return; setPhase('idle'); sfx.tap(); at++; if (at < list.length) question(); else finish(); }
function finish() {
  run++; setPhase('end'); show('end');
  const perfect = miss === 0 && prize; $('#end').classList.toggle('perfect', !!perfect);
  $('#parade').innerHTML = '';
  if (perfect) {
    // ごほうび：1かいも まちがえずに 5もん できたら、でんしゃが はしって くる
    store.set('kasane-train', prize.id);
    $('#prizeImg').src = prize.src; $('#prizeImg').alt = prize.name; $('#prizeName').textContent = prize.name;
    const card = $('#prize'); card.classList.remove('go'); void card.offsetWidth; card.classList.add('go');
    sfx.train(); setTimeout(() => { if (phase === 'end') { sfx.fan(); confetti(true); } }, 2100);
    say('おめでとう！　いちども まちがえずに できたね！　' + (prize.yomi || prize.name) + ' だよ！');
  } else {
    sfx.fan(); say('ぜんぶ、できた！　すごい、すごい！'); confetti(true);
    list.forEach((q, k) => { const m = el('mini', $('#parade')); m.style.animationDelay = `${k * .06}s,${k * .1}s`; m.innerHTML = picSvg(q.answer); });
  }
}
// 5かい まちがえたら おしまい
function over() {
  run++; setPhase('over'); show('over'); sfx.over(); say('ざんねん。また、ちょうせん してね！');
}

/* ───────── かみふぶき ───────── */
function confetti(end) {
  const c = $('#confetti'); if (end) $('#end').append(c); else quiz.append(c);
  const x = c.getContext('2d'), w = (c.width = c.clientWidth), h = (c.height = c.clientHeight), col = ['#f0382e', '#ffb400', '#35b34a', '#1d8ce8', '#f0388a', '#a044d8'];
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const ps = Array.from({ length: 90 }, (_, i) => ({ x: w / 2 + (Math.random() - .5) * 60, y: h * .42, a: (Math.random() - .5) * 900, b: -Math.random() * 900 - 150, r: Math.random() * 6, s: 6 + Math.random() * 8, c: col[i % 6] })); let t0 = 0;
  (function f(t) { const dt = Math.min(.03, (t - t0) / 1000 || .016); t0 = t; x.clearRect(0, 0, w, h); if (!['wow', 'good', 'end'].includes(phase)) return; let live = false;
    for (const p of ps) { p.b += 1100 * dt; p.a *= .985; p.x += p.a * dt; p.y += Math.min(p.b, 330) * dt; p.r += dt * 6; if (p.y < h + 20) live = true; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.sin(p.r * 1.7)); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); x.restore(); }
    if (live) requestAnimationFrame(f); else x.clearRect(0, 0, w, h); })(0);
}

/* ───────── ぼたん ───────── */
document.querySelectorAll('.lv').forEach((b) => { b.onclick = () => { unlock(); sfx.tap(); start(b.dataset.lv); }; });
$('#home').onclick = () => { sfx.tap(); title(); };
document.querySelectorAll('.toTitle').forEach((b) => { b.onclick = () => { sfx.tap(); title(); }; });
document.querySelectorAll('.again').forEach((b) => { b.onclick = () => { unlock(); sfx.tap(); start(level); }; });
$('#ask').onclick = () => { unlock(); say(ASK); };
$('#hintBtn').onclick = () => { sfx.tap(); hint(); };
$('#next').onclick = next;
$('#bad').onclick = () => { if ($('#bad').classList.contains('last')) return; clearTimeout(choose.t); closeBad(run); };
const paintSound = () => { $('#sound').classList.toggle('off', !soundOn); $('#sound').setAttribute('aria-pressed', soundOn); };
$('#sound').onclick = () => { soundOn = !soundOn; store.set('kasane-sound', soundOn ? 'on' : 'off'); if (!soundOn && synth) synth.cancel(); unlock(); sfx.tap(); paintSound(); };
paintSound();
addEventListener('pointerdown', unlock, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { synth && synth.cancel(); ac && ac.suspend(); } else ac && ac.resume(); });
// うごいている とちゅうは ならべなおさない（かーどが ずれるから）
const relayout = () => { if (['intro', 'answer', 'bad', 'title'].includes(phase) || !films.length) { films.forEach((f) => { if (f.m !== HOME) { f.m = HOME; f.e.style.transform = ''; } }); layout(); } };
new ResizeObserver(relayout).observe(stage); addEventListener('resize', relayout);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
// てすと よう
window.__t = { get Q() { return Q; }, get phase() { return phase; }, get list() { return list; }, get miss() { return miss; }, get prize() { return prize; }, films: () => films, start, finish, next, go(lv, i = 0) { level = lv; list = pick5(lv); at = i; miss = 0; prize = pickTrain(); $('#dots').innerHTML = '<i></i>'.repeat(list.length); paintLives(); show('quiz'); return question(); }, correct: () => correct(opts[Q.correct]), choose: (k) => choose(k, opts[k]), wrong: () => choose(Q.correct ? 0 : 1, opts[Q.correct ? 0 : 1]), hint };
title();
