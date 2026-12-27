'use strict';
const $ = (s) => document.querySelector(s);
const el = (cls, parent, tag = 'div') => { const e = document.createElement(tag); e.className = cls; parent && parent.append(e); return e; };
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* つかえなくても うごく */ } } };
const { SH, ANI, make, R } = KAKOMI;
const IMG = (a) => `../seesaw/img/${a}.webp`;
const NS = 'http://www.w3.org/2000/svg';
const KAZU = ['ぜろ', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう', 'じゅう', 'じゅういち', 'じゅうに', 'じゅうさん', 'じゅうよん'];

/* ───────── おと ───────── */
let soundOn = store.get('kakomi-sound') !== 'off', ac = null, voice = null;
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
const SCALE = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319, 1397, 1568, 1760, 1976];
const sfx = {
  tap: () => tone(620, 0, .09, { vol: .12, to: 880 }),
  pop: (i) => tone(480 + i * 50, 0, .09, { vol: .1, to: 820 + i * 60 }),
  mark: (on) => tone(on ? 880 : 560, 0, .08, { type: 'triangle', vol: .12, to: on ? 1320 : 420 }),
  count: (i) => { tone(SCALE[i % SCALE.length], 0, .2, { type: 'triangle', vol: .18 }); tone(SCALE[i % SCALE.length] * 2, 0, .1, { vol: .04 }); },
  ready: () => [523, 659, 784].forEach((f, i) => tone(f, i * .07, .16, { vol: .11 })),
  shine: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .09, .3, { vol: .08 })),
  snap: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, i * .06, .2, { type: 'triangle', vol: .12 })),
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
  const u = new SpeechSynthesisUtterance(text.replace(/、/g, '、 ')); u.lang = 'ja-JP'; if (voice) u.voice = voice; u.rate = .95; u.pitch = 1.25; synth.speak(u);
}

/* ───────── え ───────── */
// もんだいぶんの なかの ちいさい わく
const ICON = {
  maru: '<circle cx="12" cy="12" r="9"/>',
  sankaku: '<path d="M12 3.2 21.4 20H2.6z"/>',
  shikaku: '<rect x="3.5" y="3.5" width="17" height="17"/>',
};
const icon = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><g fill="${SH[k].col}" fill-opacity=".14" stroke="${SH[k].col}" stroke-width="3" stroke-linejoin="round">${ICON[k]}</g></svg>`;
function askHTML(q) {
  return q.parts.map((p) => (typeof p === 'string' ? `<span>${p}</span>` : p.br ? '<br>' : p.ani ? `<img class="ai" src="${IMG(p.ani)}" alt="${ANI[p.ani]}">` : `<b class="sh">${icon(p.k)}</b>`)).join('');
}
const svgEl = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); parent && parent.append(e); return e; };
// ばん：わくと いきもの。hl は きかれている ばしょ（ひんとと こたえあわせで ひかる）
function drawBoard(q, box, id = 'q') {
  box.textContent = '';
  const s = svgEl('svg', { viewBox: '-1 -1 102 102', class: 'bd' }, box), defs = svgEl('defs', {}, s);
  q.shapes.forEach((h) => { svgEl('path', { d: h.d }, svgEl('clipPath', { id: `${id}c${h.role}` }, defs)); });
  for (const h of q.shapes) svgEl('path', { d: h.d, fill: h.col, 'fill-opacity': '.07' }, s);
  const hl = svgEl('g', { class: 'hl' }, s);
  for (const b of q.askBits) {
    const m = svgEl('mask', { id: `${id}m${b}` }, defs); svgEl('rect', { x: -1, y: -1, width: 102, height: 102, fill: '#fff' }, m);
    q.roles.forEach((r, i) => { if (!(b & (1 << i))) svgEl('path', { d: q.shapes[i].d, fill: '#000' }, m); });
    let g = svgEl('g', { mask: `url(#${id}m${b})` }, hl);
    q.roles.forEach((r, i) => { if (b & (1 << i)) g = svgEl('g', { 'clip-path': `url(#${id}c${r})` }, g); });
    svgEl('rect', { x: -1, y: -1, width: 102, height: 102 }, g);
  }
  for (const h of q.shapes) svgEl('path', { d: h.d, fill: 'none', stroke: h.col, 'stroke-width': 1.25, 'stroke-linejoin': 'round' }, s);
  const cr = svgEl('g', { class: 'crs' }, s);
  q.pts.forEach((p, i) => {
    const g = svgEl('g', { class: 'cr', transform: `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})` }, cr); g.dataset.i = i;
    svgEl('circle', { r: R + .6, class: 'hit' }, g);
    const inn = svgEl('g', { class: 'in' }, g); inn.style.transform = `rotate(${p.r}deg) scaleX(${p.f ? -1 : 1})`;
    const im = svgEl('image', { x: -R, y: -R, width: 2 * R, height: 2 * R, preserveAspectRatio: 'xMidYMid meet' }, inn); im.setAttribute('href', IMG(p.a));
    const mk = svgEl('g', { class: 'mk', transform: `translate(${(R * .62).toFixed(2)} ${(-R * .62).toFixed(2)})` }, g);
    svgEl('circle', { r: 2.5 }, mk); svgEl('path', { d: 'M-1.3 0 -.3 1.1 1.4-1' }, mk);
  });
  return s;
}

/* ───────── がめん ───────── */
const show = (id) => { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); $('#bad').classList.remove('on'); };
const quiz = $('#quiz');
let level = 'easy', list = [], at = 0, run = 0, phase = 'idle', Q = null, hinted = false;

function title() { const my = ++run; synth && synth.cancel(); phase = 'title'; show('title'); titleDemo(my); }
// たいとる：まると さんかくの かさなりが ひかって、ちょうちょに ばんごうが つく
async function titleDemo(my) {
  const box = $('#titleDemo');
  const q = {
    roles: ['A', 'B'], askBits: [3],
    shapes: [{ role: 'A', k: 'maru', col: SH.maru.col, d: KAKOMI.path({ t: 'c', cx: 38, cy: 42, r: 30 }) }, { role: 'B', k: 'sankaku', col: SH.sankaku.col, d: KAKOMI.path({ t: 'p', pts: [[36, 46], [98, 46], [67, 98]] }) }],
    pts: [[20, 26, 1], [42, 20, 1], [17, 52, 1], [52, 55, 3], [61, 64, 3], [84, 54, 2], [70, 82, 2]].map(([x, y, b]) => ({ x, y, b, a: 'chou', r: rnd(20) - 10, f: Math.random() < .5 })),
  };
  const s = drawBoard(q, box, 't'), crs = [...s.querySelectorAll('.cr')];
  box.onclick = () => { unlock(); sfx.shine(); };
  while (my === run) {
    await wait(900); if (my !== run) return;
    s.classList.add('lit');
    const tgt = crs.filter((c) => q.pts[c.dataset.i].b === 3);
    for (let i = 0; i < tgt.length; i++) { await wait(500); if (my !== run) return; tgt[i].classList.add('pk'); }
    await wait(1800); if (my !== run) return;
    s.classList.remove('lit'); crs.forEach((c) => c.classList.remove('pk'));
    await wait(700);
  }
}

function start(lv) { level = lv; list = GAME.pick(make(lv)); at = 0; GAME.begin(); $('#dots').innerHTML = '<i></i>'.repeat(list.length); $('#dots').style.setProperty('--q', list.length); show('quiz'); question(); }

// ばんと こたえを がめんに いちばん おおきく
function layout() {
  const st = $('#stage'), W = st.clientWidth, H = st.clientHeight, land = W > H * 1.15;
  quiz.classList.toggle('land', land);
  const side = land ? Math.max(180, Math.min(300, W * .34)) : 0;
  const b = land ? Math.min(H - 8, W - side - 24) : Math.min(W - 4, H - 118, 840);
  st.style.setProperty('--bd', Math.max(160, b) + 'px');
}
const crs = () => [...document.querySelectorAll('#board .cr')];

async function question() {
  const my = ++run; Q = list[at]; phase = 'intro'; hinted = false;
  quiz.classList.remove('good', 'hinting', 'hinted'); $('#after').classList.remove('on'); $('#stamp').classList.remove('on'); $('#tip').classList.remove('off');
  [...$('#dots').children].forEach((d, i) => { d.className = i < at ? 'done' : i === at ? 'now' : ''; });
  $('#dots').setAttribute('aria-label', `${list.length}もんちゅう ${at + 1}もんめ`);
  $('#ask').innerHTML = askHTML(Q); $('#ask').classList.toggle('long', Q.parts.some((p) => p.br));
  layout();
  const s = drawBoard(Q, $('#board'));
  s.querySelectorAll('.cr').forEach((c, i) => {
    c.onclick = () => tapCreature(c);
    const d = 150 + i * 70; c.querySelector('.in').animate([{ opacity: 0, scale: .2 }, { opacity: 1, scale: 1.15, offset: .7 }, { opacity: 1, scale: 1 }], { duration: 360, delay: d, fill: 'backwards', easing: 'ease-out' });
    setTimeout(() => { if (my === run) sfx.pop(i % 8); }, d);
  });
  const opts = $('#opts'); opts.textContent = ''; opts.style.opacity = '';
  await wait(250 + Q.pts.length * 70); if (my !== run) return;
  say(Q.voice);
  Q.opts.forEach((n, i) => {
    const b = el('opt', opts, 'button'); b.textContent = n; b.setAttribute('aria-label', `${n}`);
    b.animate([{ transform: 'translateY(40px) scale(.6)', opacity: 0 }, { transform: 'translateY(-6px) scale(1.04)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 420, delay: i * 90, fill: 'backwards', easing: 'ease-out' });
    b.onclick = () => choose(n, b);
  });
  await wait(300); if (my !== run) return; sfx.ready(); phase = 'answer';
}

// かぞえる ときの しるし（ゆびで おさえる かわり）
function tapCreature(c) {
  if (phase !== 'answer' && phase !== 'bad') return; unlock();
  const on = c.classList.toggle('marked'); sfx.mark(on); $('#tip').classList.add('off');
  c.querySelector('.in').animate([{ scale: 1 }, { scale: 1.2 }, { scale: 1 }], { duration: 240 });
}

/* ───────── ひんと：きかれている ところを ひからせる（1かいだけ）───────── */
async function hint() {
  if (phase !== 'answer' || hinted) return; unlock();
  const my = run; hinted = true; phase = 'hint'; quiz.classList.add('hinting', 'hinted');
  sfx.shine(); say(Q.kind ? `ひかっている ところの、${Q.ani}だけを かぞえてね` : `ひかっている ところの ${Q.ani}を、かぞえてね`);
  const hl = $('#board .hl');
  await hl.animate([{ opacity: 0 }, { opacity: .62 }, { opacity: .2 }, { opacity: .62 }, { opacity: .2 }, { opacity: .62 }, { opacity: .34 }], { duration: 2400, easing: 'ease-in-out' }).finished.catch(() => {});
  if (my !== run) return;
  quiz.classList.remove('hinting'); phase = 'answer';
}
$('#hintBtn').onclick = () => { sfx.tap(); hint(); };

/* ───────── こたえる ───────── */
function choose(n, b) {
  if (phase !== 'answer' || b.classList.contains('no')) return; unlock(); // いちど まちがえた ものは かぞえない
  if (n === Q.ans) return correct(b);
  phase = 'bad'; const my = run; b.classList.add('shake', 'no'); sfx.bad();
  if (GAME.wrong()) { run++; phase = 'over'; return; } // 5かいめ：おしまい
  $('#bad').classList.add('on'); say('ざんねん。もういっかい、かぞえて みよう！');
  clearTimeout(choose.t); choose.t = setTimeout(() => closeBad(my), 1800);
}
function closeBad(my) {
  if (my !== run || phase !== 'bad') return;
  $('#bad').classList.remove('on'); document.querySelectorAll('.opt.shake').forEach((c) => c.classList.remove('shake'));
  phase = 'answer';
  if (!hinted) $('#hintBtn').animate([0, -10, 9, -7, 5, 0].map((d) => ({ transform: `rotate(${d}deg) scale(${1 + Math.abs(d) / 50})` })), { duration: 700 });
}
async function correct(b) {
  const my = run; phase = 'good'; quiz.classList.add('good'); quiz.classList.remove('hinting'); b.classList.add('ok');
  document.querySelectorAll('.opt').forEach((o) => { if (o !== b) o.classList.add('out'); });
  sfx.good(); say('せいかい！'); $('#stamp').classList.add('on'); $('#dots').children[at].className = 'done'; confetti();
  await wait(1200); if (my !== run) return; $('#stamp').classList.remove('on');
  // かぞえた いきものに じゅんばんに ばんごう（うえから じゅんに）
  const s = $('#board svg'); s.classList.add('check');
  const all = crs(); all.forEach((c) => c.classList.remove('marked'));
  const hit = all.filter((c) => { const p = Q.pts[c.dataset.i]; return Q.askBits.includes(p.b) && (!Q.kind || p.a === Q.kind); });
  all.forEach((c) => { if (!hit.includes(c)) c.classList.add('dim'); });
  const pos = (c) => Q.pts[c.dataset.i];
  hit.sort((a, c) => (Math.abs(pos(a).y - pos(c).y) < 8 ? pos(a).x - pos(c).x : pos(a).y - pos(c).y));
  await wait(500); if (my !== run) return;
  for (let i = 0; i < hit.length; i++) {
    const c = hit[i], n = svgEl('g', { class: 'num', transform: `translate(${(-R * .62).toFixed(2)} ${(-R * .62).toFixed(2)})` }, c);
    const ni = svgEl('g', { class: 'numi' }, n); svgEl('circle', { r: 3.3 }, ni); const t = svgEl('text', { y: 1.55 }, ni); t.textContent = i + 1;
    c.parentNode.append(c); sfx.count(i);
    c.querySelector('.in').animate([{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], { duration: 300 });
    await wait(480); if (my !== run) return;
  }
  sfx.snap(); $('#opts').style.opacity = '0';
  $('#total').innerHTML = `ぜんぶで <b>${Q.ans}</b>`; $('#after').classList.add('on');
  say(`ぜんぶで、${KAZU[Q.ans]}！`);
  phase = 'next';
}
function next() { if (phase !== 'next') return; phase = 'idle'; sfx.tap(); at++; if (at < list.length) question(); else finish(); }
$('#next').onclick = next;

function finish() {
  run++; phase = 'end'; show('end'); if (GAME.finish()) return; // ノーミス：でんしゃの ごほうび
  sfx.fan(); say('ぜんぶ、できた！　すごい、すごい！'); confetti();
  const box = $('#parade'); box.textContent = '';
  shuffle([...new Set(list.flatMap((q) => q.kinds))]).slice(0, 8).forEach((a) => { const i = el('', box, 'img'); i.src = IMG(a); i.alt = ''; });
}

/* ───────── かみふぶき ───────── */
function confetti() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const c = $('#confetti'), x = c.getContext('2d'), w = (c.width = c.clientWidth), h = (c.height = c.clientHeight), col = ['#f0382e', '#ffb400', '#35b34a', '#1d8ce8', '#f0388a', '#a044d8'];
  const ps = Array.from({ length: 90 }, (_, i) => ({ x: w / 2 + (Math.random() - .5) * 60, y: h * .42, a: (Math.random() - .5) * 900, b: -Math.random() * 900 - 150, r: Math.random() * 6, s: 6 + Math.random() * 8, c: col[i % 6] })); let t0 = 0, life = 0;
  (function f(t) {
    const dt = Math.min(.03, (t - t0) / 1000 || .016); t0 = t; life += dt; x.clearRect(0, 0, w, h); if (life > 3.2) return; let live = false;
    for (const p of ps) { p.b += 1100 * dt; p.a *= .985; p.x += p.a * dt; p.y += Math.min(p.b, 330) * dt; p.r += dt * 6; if (p.y < h + 20) live = true; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.sin(p.r * 1.7)); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); x.restore(); }
    if (live) requestAnimationFrame(f); else x.clearRect(0, 0, w, h);
  })(0);
}

/* ───────── はいけい：ふわふわ のぼる わく ───────── */
(function floaters() {
  const bg = $('#bg'), ks = Object.keys(ICON);
  for (let i = 0; i < 9; i++) {
    const f = el('', bg, 'i'), k = ks[i % 3];
    f.style.cssText = `left:${rnd(92)}%;--s:${40 + rnd(46)}px;--d:${20 + rnd(16)}s;--dl:-${rnd(30)}s;--t:${3 + rnd(4)}s`;
    f.innerHTML = icon(k);
  }
})();

/* ───────── ぼたん ───────── */
document.querySelectorAll('.lv').forEach((b) => { b.onclick = () => { unlock(); sfx.tap(); start(b.dataset.lv); }; });
$('#home').onclick = () => { sfx.tap(); title(); };
$('#toTitle').onclick = () => { sfx.tap(); title(); };
$('#again').onclick = () => { sfx.tap(); start(level); };
GAME.init({ key: 'kakomi', say, sound: () => soundOn, again: () => start(level), title, level: () => level });
$('#ask').onclick = () => { unlock(); if (Q) say(Q.voice); };
$('#bad').onclick = () => { clearTimeout(choose.t); closeBad(run); };
const paintSound = () => { $('#sound').classList.toggle('off', !soundOn); $('#sound').setAttribute('aria-pressed', soundOn); };
$('#sound').onclick = () => { soundOn = !soundOn; store.set('kakomi-sound', soundOn ? 'on' : 'off'); if (!soundOn && synth) synth.cancel(); unlock(); sfx.tap(); paintSound(); };
paintSound();
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (Q && quiz.classList.contains('on')) layout(); }, 120); });
addEventListener('pointerdown', unlock, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { synth && synth.cancel(); ac && ac.suspend(); } else ac && ac.resume(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

// てすと よう
window.__t = {
  get Q() { return Q; }, get phase() { return phase; }, get list() { return list; }, get hinted() { return hinted; },
  go(lv, i = 0) { level = lv; list = make(lv); at = i; $('#dots').innerHTML = '<i></i>'.repeat(list.length); $('#dots').style.setProperty('--q', list.length); show('quiz'); return question(); },
  only(name, lv) { let q; do q = KAKOMI.make1(name, lv); while (!q); list = [q]; at = 0; $('#dots').innerHTML = '<i></i>'; show('quiz'); return question(); },
  correct() { phase = 'answer'; const i = Q.opts.indexOf(Q.ans); return correct(document.querySelectorAll('.opt')[i]); },
  wrong() { phase = 'answer'; const i = Q.opts.findIndex((n) => n !== Q.ans && !document.querySelectorAll('.opt')[Q.opts.indexOf(n)].classList.contains('no')); return choose(Q.opts[i], document.querySelectorAll('.opt')[i]); },
  hint, finish, start,
};
title();
