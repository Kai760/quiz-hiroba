'use strict';
const $ = (s) => document.querySelector(s);
const el = (cls, parent, tag = 'div') => { const e = document.createElement(tag); e.className = cls; parent && parent.append(e); return e; };
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* つかえなくても うごく */ } } };
const K = KASANE;
const HOLD = 3200; // ひんとで かさねて みせる じかん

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
/* ぬりの かさね（3×3） */
const GREEN = '#2e9b3e';
const GRID3 = '<path class="gl" d="M.667 0V2M1.333 0V2M0 .667H2M0 1.333H2"/>';
const cells3 = (cells, t0 = -1) => [...cells].map((c, k) => `<rect class="cel${t0 < 0 ? ' st' : ''}" style="animation-delay:${(Math.max(0, t0) + k * .1).toFixed(2)}s" x="${(c % 3) * 2 / 3}" y="${Math.floor(c / 3) * 2 / 3}" width=".667" height=".667" fill="${GREEN}"/>`).join('');
/* おる かーど：ますの なかの しるし */
const ITEM = {
  dot: '<circle r=".25" fill="#2e9b3e" stroke="#1b5e27" stroke-width=".04"/>',
  sq: '<rect x="-.21" y="-.21" width=".42" height=".42" fill="#1d5fc4" stroke="#123c7c" stroke-width=".04"/>',
  maru: '<circle r=".23" fill="none" stroke="#2e9b3e" stroke-width=".085"/>',
  batsu: '<path d="M-.21-.21L.21.21M.21-.21L-.21.21" fill="none" stroke="#e0322b" stroke-width=".09" stroke-linecap="round"/>',
  tri: (d) => `<path d="M-.19-.25L.27 0L-.19.25Z" fill="#f59a23" stroke="#3a2d22" stroke-width=".045" stroke-linejoin="round"${d === 'l' ? ' transform="scale(-1 1)"' : ''}/>`,
};
const FILLC = { r: '#e8382f', b: '#3ab0e6' };
function items(cells, t0 = -1) {
  let f = '', m = '';
  cells.forEach((it, i) => {
    if (!it) return; const x = i % 2, y = Math.floor(i / 2), d = t0 < 0 ? '' : ` style="animation-delay:${(t0 + i * .1).toFixed(2)}s"`;
    if (it.k === 'f') f += `<rect class="cel${t0 < 0 ? ' st' : ''}"${d} x="${x}" y="${y}" width="1" height="1" fill="${FILLC[it.c]}"/>`;
    else m += `<g transform="translate(${x + .5} ${y + .5})"><g class="pp${t0 < 0 ? ' st' : ''}"${d}>${it.k === 'tri' ? ITEM.tri(it.d) : ITEM[it.k]}</g></g>`;
  });
  return f + m;
}
// はんぶんの かーど（0〜2）。dash：おりめの へん（'l' か 'r'）
const half = (cells, bg, dash, t0) => `<svg viewBox="0 0 2 2"><rect width="2" height="2" fill="${bg}"/>${items(cells, t0)}<path class="gl" d="M1 0V2M0 1H2"/><path class="edge" d="${dash === 'l' ? 'M0 0H2V2H0' : 'M2 0H0V2H2'}"/><path class="fold" d="${dash === 'l' ? 'M0 0V2' : 'M2 0V2'}"/></svg>`;
/* ななめに おる せんの え（0〜4） */
const lines4 = (atoms, color, t0 = -1) => [...atoms].map((k, j) => `<path class="ln${t0 < 0 ? ' st' : ''}" pathLength="1" stroke="${color}" style="stroke-width:.15${t0 < 0 ? '' : `;animation-delay:${(t0 + j * .06).toFixed(2)}s`}" d="M${k[0]} ${k[1]}L${k[2]} ${k[3]}"/>`).join('');
const TRI_K = 'M0 0H4L0 4Z', TRI_M = 'M4 0V4H0Z';
// ふぃるむ（おる もんだい）：.keep と .mov（.mov が おりめで ぱたんと おれる）
function foldFilm(c) {
  const rot = `transform:rotate(${c.r * 90}deg)`, ah = '<path d="M0 0L-7 -4.5L-5.6 0L-7 4.5Z" fill="#1d7fe0"/>';
  if (c.t === 'fold') {
    return `<div class="rot" style="${rot}"><div class="half keep" style="left:50%;top:27%">${half(c.kep, 'url(#f0)', 'l', .55)}</div>` +
      `<div class="half mov" style="left:4%;top:27%;transform-origin:100% 50%">${half(c.mov, 'url(#f0)', 'r', .75)}</div>` +
      `<svg class="arw" viewBox="0 0 100 100"><path d="M31 21Q50 4 68 20" fill="none" stroke="#1d7fe0" stroke-width="3.4" stroke-linecap="round"/><g transform="translate(69 21) rotate(40)">${ah}</g></svg></div>`;
  }
  const lay = (cls, tri, atoms, t0, dash) => `<div class="half ${cls}" style="left:12%;top:12%;width:76%;height:76%;transform-origin:50% 50%"><svg viewBox="0 0 4 4"><path d="${tri}" fill="url(#f0)"/>${lines4(atoms, '#f08a1c', t0)}<path class="edge" style="stroke-width:.11" d="${cls === 'keep' ? 'M0 4V0H4' : 'M4 0V4H0'}"/>${dash ? '<path class="fold" style="stroke-width:.11" d="M4 0L0 4"/>' : ''}</svg></div>`;
  return `<div class="rot" style="${rot}">${lay('keep', TRI_K, c.kep, .55, 1)}${lay('mov', TRI_M, c.mov, .8, 1)}` +
    `<svg class="arw" viewBox="0 0 100 100"><path d="M98 27Q100 0 73 2" fill="none" stroke="#1d7fe0" stroke-width="3.4" stroke-linecap="round"/><g transform="translate(72 2) rotate(185)">${ah}</g></svg></div>`;
}
// すけた かーど（なんまいめ か で いろが かわる）
function cardSvg(c, i, t0 = 0) {
  if (c.t === 'fill') return `<svg ${VB}><rect x="0" y="0" width="2" height="2" rx=".05" fill="url(#f${i})"/><path class="sheen" d="M.12 0h.32L0 .44V.12Q0 0 .12 0ZM.62 0h.12L0 .74V.62Z"/>${cells3(c.cells, t0)}${GRID3}<rect class="edge" x="0" y="0" width="2" height="2" rx=".05"/></svg>`;
  let s = `<svg ${VB}><rect x="0" y="0" width="2" height="2" rx=".05" fill="url(#f${i})"/><path class="sheen" d="M.12 0h.32L0 .44V.12Q0 0 .12 0ZM.62 0h.12L0 .74V.62Z"/>`;
  c.st.forEach((si, k) => { const S = K.STROKES[si]; s += `<path class="ln" pathLength="1" stroke="${LINE[i]}" style="animation-delay:${(t0 + k * .22).toFixed(2)}s" d="${seg([S.a, S.b])}"/>`; });
  c.sy.forEach((y, k) => { s += symbol(y, t0 + c.st.length * .22 + k * .12); });
  return s + '<rect class="edge" x="0" y="0" width="2" height="2" rx=".05"/></svg>';
}
// こたえの え（しろい かみに くろい せん）
function picSvg(e) {
  if (e.t === 'fill') return `<svg ${VB}><rect x="0" y="0" width="2" height="2" rx=".05" fill="#fff"/>${cells3(e.cells)}${GRID3}<rect class="edge" x="0" y="0" width="2" height="2" rx=".05"/></svg>`;
  if (e.t === 'fold') return `<svg ${VB}><g transform="rotate(${e.r * 90} 1 1)"><rect width="2" height="2" fill="#fff"/>${items(e.cells)}<path class="gl" d="M1 0V2M0 1H2"/><path class="edge" d="M0 0H2V2H0"/><path class="fold" d="M0 0V2"/></g></svg>`;
  if (e.t === 'dfold') return `<svg viewBox="-.26 -.26 4.52 4.52"><g transform="rotate(${e.r * 90} 2 2)"><path d="${TRI_K}" fill="#fff"/>${lines4(e.atoms, '#3a2d22')}<path class="edge" style="stroke-width:.11" d="M0 4V0H4"/><path class="fold" style="stroke-width:.11" d="M4 0L0 4"/></g></svg>`;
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
const show = (id) => { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); $('#bad').classList.remove('on'); };
const quiz = $('#quiz'), stage = $('#stage'), tray = $('#tray');
let level = 'easy', list = [], at = 0, run = 0, phase = 'title', Q = null, films = [], opts = [];
const ASK = 'かさねると、どうなる？', ASK_F = 'てんせんで おって かさねると、どうなる？';
const isFold = () => Q && (Q.t === 'fold' || Q.t === 'dfold');
const ask = () => (isFold() ? ASK_F : ASK);
const setPhase = (p) => { phase = p; quiz.classList.toggle('hint', p === 'hint'); quiz.classList.toggle('wow', p === 'wow' || p === 'good'); quiz.classList.toggle('intro', p === 'intro'); };

function title() {
  run++; synth && synth.cancel(); setPhase('title'); show('title');
  // たいとるの おてほん：2まいが よってきて かさなる
  const sk = (k) => K.STROKES.findIndex((s) => s.key === k), d = $('#demo'), a = { st: [sk('0022'), sk('0121')], sy: [[4, 'heart']] }, b = { st: [sk('0220')], sy: [[7, 'star']] };
  d.innerHTML = ''; [a, b].forEach((c, i) => { const f = el('film', d); f.innerHTML = `<div class="in st">${cardSvg(c, i)}</div>`; });
}

const deck = (lv) => (lv === 'hard' ? K.hard() : GAME.pick(K.list(lv)));
function start(lv) { level = lv; list = deck(lv); at = 0; $('#dots').innerHTML = '<i></i>'.repeat(list.length); GAME.begin(); show('quiz'); question(); }

async function question() {
  const my = ++run; Q = list[at]; setPhase('intro');
  [...$('#dots').children].forEach((d, i) => { d.className = i < at ? 'done' : i === at ? 'now' : ''; });
  $('#dots').setAttribute('aria-label', `${list.length}もんちゅう ${at + 1}もんめ`);
  stage.querySelectorAll('.film,.plus,.qmark,.spk').forEach((e) => e.remove()); tray.textContent = ''; $('#win').hidden = true; $('#stamp').classList.remove('on');
  $('#ask').textContent = isFold() ? 'おると どうなる？' : 'かさねると どうなる？';
  films = Q.cards.map((c, i) => {
    const e = el('film', stage), t0 = .55 + i * .28; e.innerHTML = `<div class="in">${isFold() ? foldFilm(c) : cardSvg(c, i, t0)}</div>`; if (isFold()) e.classList.add('ff'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${i + 1}まいめの かーど`);
    const f = { e, i, m: HOME, in: e.firstChild }; e.onclick = () => flutter(f); return f;
  });
  films.slice(1).forEach(() => { const p = el('plus', stage); p.innerHTML = '<svg viewBox="0 0 30 30"><path d="M15 5v20M5 15h20" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>'; });
  layout();
  // うえから ひらひら おちてくる → せんが ひとりでに かける
  films.forEach((f, i) => {
    f.in.animate?.([{ transform: 'translateY(-160%) rotate(-16deg)', opacity: 0 }, { transform: 'translateY(5%) rotate(3deg)', opacity: 1, offset: .72 }, { transform: 'none' }], { duration: 720, delay: i * 280, easing: 'ease-out', fill: 'backwards' });
    setTimeout(() => { if (my === run) sfx.drop(); }, i * 280 + 520);
    const n = (Q.cards[i].st || Q.cards[i].cells || Q.cards[i].kep || []).length; for (let k = 0; k < n; k++) setTimeout(() => { if (my === run) sfx.pen(k); }, (550 + i * 280 + k * 220));
  });
  say(ask());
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
  const n = films.length, g = n === 3 ? 24 : 38, h = H - 50, s = Math.max(60, Math.min((w - g * (n - 1) - 8) / n, h - 6, n === 1 ? 340 : 260));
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

/* ───────── おる：.mov が おりめで ぱたんと おれる（うらから みえるので しぜんに かがみうつし）───────── */
async function fold(f, on, dur = 1100) {
  const m = f.e.querySelector('.mov'), ax = (d) => (Q.t === 'fold' ? `rotateY(${d}deg)` : `rotate3d(1,-1,0,${d}deg)`), A = `perspective(1200px) ${ax(0)}`, B = `perspective(1200px) ${ax(180)}`;
  m.classList.toggle('folded', on); swoosh(0, dur / 1000 * .8, 300, 1400, .14);
  const a = m.animate([{ transform: on ? A : B }, { transform: on ? B : A }], { duration: dur, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' });
  try { await a.finished; } catch { /* とちゅうで とめた */ }
  m.style.transform = on ? B : ''; a.cancel();
}
async function foldHint(my) {
  const f = films[0]; say('おって みるよ！');
  await fold(f, true); if (my !== run) return; sfx.pita();
  const bar = $('#clock i'); bar.getAnimations?.().forEach((a) => a.cancel()); bar.animate?.([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: HOLD, easing: 'linear', fill: 'forwards' });
  await wait(HOLD); if (my !== run) return;
  await fold(f, false, 900); if (my !== run) return;
  setPhase('answer');
}
/* ───────── ひんと：よこから すーっと ちかづいて、そのまま かさなる ───────── */
async function hint() {
  if (phase !== 'answer') return;
  if (isFold()) { unlock(); setPhase('hint'); clearWiggle(); return foldHint(run); }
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
  setPhase('bad'); const my = run; b.classList.add('shake', 'no'); sfx.bad();
  if (GAME.wrong()) { run++; setPhase('over'); return; } // 5かいめ：おしまい
  $('#bad').classList.add('on'); say('ざんねん。もういっかい、やってみよう！');
  clearTimeout(choose.t); choose.t = setTimeout(() => closeBad(my), 1800);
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
  if (isFold()) { // おってから、のこった はんぶんが こたえの えに ぴったり かさなる
    const f = films[0]; await fold(f, true, 800); if (my !== run) return; sfx.pita(2);
    const k = f.e.querySelector('.keep').getBoundingClientRect(), fr = f.e.getBoundingClientRect(), pad = Q.t === 'fold' ? .13 / 2.26 : .26 / 4.52;
    const tx = r.left + r.width * pad, ty = r.top + r.height * pad, ts = r.width * (1 - 2 * pad), s = ts / k.width;
    f.e.classList.add('up'); sfx.whoosh();
    await move(f, { x: tx - sr.left - f.home.x - (k.left - fr.left) * s, y: ty - sr.top - f.home.y - (k.top - fr.top) * s, s, r: 0 }, { dur: 760, lift: 60 }); if (my !== run) return;
    f.e.classList.add('landed'); sfx.pita(5); sparkle(r.left - sr.left + r.width / 2, r.top - sr.top + r.height / 2, 10);
    $('#win').hidden = false; say('ぴったり！'); setPhase('good'); return;
  }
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
  if (GAME.finish()) return; // ノーミス：でんしゃの ごほうび
  sfx.fan(); say('ぜんぶ、できた！　すごい、すごい！'); confetti(true);
  $('#parade').innerHTML = ''; shuffle(list).slice(0, 10).forEach((q, k) => { const m = el('mini', $('#parade')); m.style.animationDelay = `${k * .06}s,${k * .1}s`; m.innerHTML = picSvg(q.answer); });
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
$('#toTitle').onclick = () => { sfx.tap(); title(); };
$('#again').onclick = () => { sfx.tap(); start(level); };
$('#ask').onclick = () => { unlock(); say(ask()); };
$('#hintBtn').onclick = () => { sfx.tap(); hint(); };
GAME.init({ key: 'kasane', say, sound: () => soundOn, again: () => start(level), title, level: () => level });
$('#next').onclick = next;
$('#bad').onclick = () => { clearTimeout(choose.t); closeBad(run); };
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
window.__t = { get Q() { return Q; }, get phase() { return phase; }, get list() { return list; }, films: () => films, go(lv, i = 0) { level = lv; list = deck(lv); at = i; GAME.begin(); $('#dots').innerHTML = '<i></i>'.repeat(list.length); show('quiz'); return question(); }, correct: () => correct(opts[Q.correct]), choose: (k) => choose(k, opts[k]), wrong: () => { const k = opts.findIndex((o, i) => i !== Q.correct && !o.classList.contains('no')); return choose(k, opts[k]); }, finish, start, hint, only(q) { list = [q]; at = 0; GAME.begin(); $('#dots').innerHTML = '<i></i>'; show('quiz'); return question(); } };
title();
