'use strict';
const $ = (s) => document.querySelector(s);
const el = (cls, parent, tag = 'div') => { const e = document.createElement(tag); e.className = cls; parent && parent.append(e); return e; };
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* つかえなくても うごく */ } } };
const { ICONS, NAMES, make } = KAITEN;

/* ───────── おと ───────── */
let soundOn = store.get('kaiten-sound') !== 'off', ac = null, voice = null;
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
const sfx = {
  tap: () => tone(620, 0, .09, { vol: .12, to: 880 }),
  pop: (i) => tone(520 + i * 70, 0, .09, { vol: .1, to: 900 + i * 90 }),
  ready: () => [523, 659, 784].forEach((f, i) => tone(f, i * .07, .16, { vol: .11 })),
  spin: (d = .8) => { tone(240, 0, d, { type: 'triangle', vol: .09, to: 760 }); tone(480, .05, d * .8, { vol: .04, to: 1500 }); },
  hmm: () => [0, .16, .32].forEach((t, i) => tone(392 + i * 18, t, .13, { type: 'triangle', vol: .09, to: 410 + i * 18 })),
  back: () => { tone(760, 0, .32, { type: 'triangle', vol: .1, to: 170 }); tone(150, .28, .3, { vol: .22, to: 260 }); tone(260, .45, .25, { vol: .12, to: 180 }); },
  boing: () => { tone(170, 0, .34, { vol: .22, to: 430 }); tone(430, .12, .22, { type: 'triangle', vol: .08, to: 300 }); },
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
  const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; if (voice) u.voice = voice; u.rate = .95; u.pitch = 1.25; synth.speak(u);
}

/* ───────── え ───────── */
const icon = (c) => `<svg viewBox="-50 -50 100 100" aria-hidden="true"><g transform="matrix(${c.m[0]} ${c.m[2]} ${c.m[1]} ${c.m[3]} 0 0)">${ICONS[c.t][1]}</g></svg>`;
function gridEl(g, parent) {
  const e = el('grid', parent); e.style.setProperty('--n', Math.round(Math.sqrt(g.length)));
  for (const c of g) { const cell = el('cell', e); if (c) cell.innerHTML = icon(c); }
  return e;
}
// まわす やじるし（k=1 みぎ、3 ひだり、2 みぎに 2かい）
const ARROW = '<path d="M12 62Q46 0 80 40" fill="none" stroke="#3a2d22" stroke-width="15" stroke-linecap="round"/><path d="M12 62Q46 0 80 40" fill="none" stroke="#ff5a3c" stroke-width="8.5" stroke-linecap="round"/><path d="M89 51L67.5 45.4L87.3 28.6Z" fill="#ff5a3c" stroke="#3a2d22" stroke-width="4" stroke-linejoin="round"/>';
const arrow = (k) => (k === 2 ? `<svg viewBox="0 0 190 80" aria-hidden="true">${ARROW}<g transform="translate(90 0)">${ARROW}</g></svg>` : `<svg viewBox="0 0 100 80" aria-hidden="true">${k === 3 ? `<g transform="translate(100 0) scale(-1 1)">${ARROW}</g>` : ARROW}</svg>`);
const TURN = { 1: 'みぎに くるっ', 3: 'ひだりに くるっ', 2: 'みぎに くるっ くるっ' };
const ASKS = { 1: 'みぎに、くるっと まわすと、どうなる？', 3: 'ひだりに、くるっと まわすと、どうなる？', 2: 'みぎに、くるっ、くるっと、2かい まわすと、どうなる？' };
const ANG = { 1: 90, 3: -90, 2: 180 };
const turnTo = (e, from, to, dur, easing) => { const a = e.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }], { duration: dur, easing, fill: 'forwards' }); return a.finished.then(() => { e.style.transform = `rotate(${to}deg)`; a.cancel(); }, () => {}); };

/* ───────── がめん ───────── */
const show = (id) => { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); $('#bad').classList.remove('on'); };
const quiz = $('#quiz');
let level = 'easy', list = [], at = 0, run = 0, phase = 'idle', Q = null;

function title() { const my = ++run; synth && synth.cancel(); phase = 'title'; show('title'); titleDemo(my); }
let demoAng = 0;
async function titleDemo(my) {
  const box = $('#titleDemo'); box.textContent = ''; demoAng = 0;
  const g = gridEl([{ t: 'hata', m: KAITEN.I }, { t: 'sakana', m: KAITEN.I }, { t: 'roketto', m: KAITEN.I }, { t: 'kuruma', m: KAITEN.I }], box);
  box.onclick = () => { unlock(); sfx.boing(); spinDemo(g); };
  while (my === run) { await wait(2600); if (my !== run) return; spinDemo(g, true); }
}
function spinDemo(g, quiet) { const from = demoAng; demoAng += 90; if (!quiet) sfx.spin(.6); turnTo(g, from, demoAng, 900, 'cubic-bezier(.3,1.5,.5,1)'); }

function start(lv) { level = lv; list = GAME.pick(make(lv)); at = 0; GAME.begin(); $('#dots').innerHTML = '<i></i>'.repeat(list.length); show('quiz'); question(); }

async function question() {
  const my = ++run; Q = list[at]; phase = 'intro';
  quiz.classList.remove('good', 'hinting'); $('#stage').classList.toggle('big3', Q.n === 3); $('#next').hidden = true; $('#stamp').classList.remove('on');
  [...$('#dots').children].forEach((d, i) => { d.className = i < at ? 'done' : i === at ? 'now' : ''; });
  $('#dots').setAttribute('aria-label', `${list.length}もんちゅう ${at + 1}もんめ`);
  $('#ask').textContent = 'くるっと まわすと どうなる？';
  const turn = $('#turn'); turn.innerHTML = arrow(Q.k) + `<span>${TURN[Q.k]}</span>`; turn.style.animation = 'none'; void turn.offsetWidth; turn.style.animation = '';
  const box = $('#cardBox'); box.textContent = ''; const card = el('card', box); gridEl(Q.g, card); card.style.transform = 'rotate(0deg)';
  card.onclick = () => wobble(card);
  card.animate([{ transform: 'scale(.2) rotate(-40deg)', opacity: 0 }, { transform: 'scale(1.08) rotate(6deg)', opacity: 1, offset: .7 }, { transform: 'scale(1) rotate(0deg)' }], { duration: 650, easing: 'ease-out' });
  card.querySelectorAll('.cell svg').forEach((s, i) => {
    const d = 300 + i * 110; s.animate([{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'scale(1.3) rotate(10deg)', offset: .6 }, { transform: 'scale(1)' }], { duration: 450, delay: d, fill: 'backwards', easing: 'ease-out' });
    setTimeout(() => { if (my === run) sfx.pop(i); }, d);
  });
  const opts = $('#opts'); opts.textContent = ''; opts.className = 'n' + Q.opts.length;
  await wait(300 + Q.g.filter(Boolean).length * 110); if (my !== run) return;
  say(ASKS[Q.k]);
  Q.opts.forEach((g, i) => {
    const b = el('opt', opts, 'button'); b.setAttribute('aria-label', `${i + 1}ばんめ`); gridEl(g, b);
    b.animate([{ transform: 'translateY(40px) scale(.6)', opacity: 0 }, { transform: 'translateY(-6px) scale(1.04)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 420, delay: i * 90, fill: 'backwards', easing: 'ease-out' });
    b.onclick = () => choose(i, b);
  });
  await wait(300); if (my !== run) return; sfx.ready(); phase = 'answer';
}
function wobble(card) {
  if (phase !== 'answer') return; unlock(); sfx.boing();
  card.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(13deg) scale(1.04)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(0)' }], { duration: 650, easing: 'ease-out' });
}

/* ───────── ひんと：7わりまで まわって、びよーんと もどる ───────── */
async function hint() {
  if (phase !== 'answer') return; unlock();
  const my = run, card = $('.card'), a = ANG[Q.k], part = a * .7, s = Math.sign(a); phase = 'hint'; quiz.classList.add('hinting');
  sfx.spin(.75); await turnTo(card, 0, part, 800, 'cubic-bezier(.2,.9,.3,1)'); if (my !== run) return;
  // あと ちょっと… と ふんばる
  sfx.hmm(); say('あと、ちょっと！');
  await card.animate([0, 5, -2, 6, -1, 4, 0].map((d) => ({ transform: `rotate(${part + s * d}deg)` })), { duration: 1000, easing: 'ease-in-out' }).finished.catch(() => {}); if (my !== run) return;
  sfx.back(); await turnTo(card, part, 0, 900, 'cubic-bezier(.45,-0.5,.3,1.6)'); if (my !== run) return;
  quiz.classList.remove('hinting'); phase = 'answer';
}
$('#hintBtn').onclick = () => { sfx.tap(); hint(); };

/* ───────── こたえる ───────── */
function choose(i, b) {
  if (phase !== 'answer' || b.classList.contains('no')) return; unlock(); // いちど まちがえた ものは かぞえない
  if (i === Q.ans) return correct(b);
  phase = 'bad'; const my = run; b.classList.add('shake', 'no'); sfx.bad();
  if (GAME.wrong()) { run++; phase = 'over'; return; } // 5かいめ：おしまい
  $('#bad').classList.add('on'); say('ざんねん。もういっかい、やってみよう！');
  clearTimeout(choose.t); choose.t = setTimeout(() => closeBad(my), 1900);
}
function closeBad(my) {
  if (my !== run || phase !== 'bad') return;
  $('#bad').classList.remove('on'); document.querySelectorAll('.opt.shake').forEach((c) => c.classList.remove('shake'));
  phase = 'answer'; setTimeout(() => { if (my === run) hint(); }, 300); // ひんとを みせる
}
async function correct(b) {
  const my = run, card = $('.card'), a = ANG[Q.k]; phase = 'good'; quiz.classList.add('good'); b.classList.add('ok');
  document.querySelectorAll('.opt').forEach((o) => { if (o !== b) o.classList.add('out'); });
  sfx.good(); say('せいかい！'); $('#stamp').classList.add('on'); $('#dots').children[at].className = 'done'; confetti();
  await wait(1300); if (my !== run) return; $('#stamp').classList.remove('on');
  // ほんとうに まわしてみる
  sfx.spin(.9); await turnTo(card, 0, a, 1000, 'cubic-bezier(.3,1.35,.5,1)'); if (my !== run) return; await wait(250); if (my !== run) return;
  // こたえの うえに ぴたっと かさねる
  const g = card.querySelector('.grid').getBoundingClientRect(), t = b.querySelector('.grid').getBoundingClientRect();
  const dx = t.left + t.width / 2 - (g.left + g.width / 2), dy = t.top + t.height / 2 - (g.top + g.height / 2), sc = t.width / g.width;
  card.style.zIndex = 6;
  await card.animate([{ transform: `rotate(${a}deg)` }, { transform: `translate(${dx * .5}px,${dy * .5 - 40}px) rotate(${a}deg) scale(${(1 + sc) / 2 * 1.1})`, offset: .55 }, { transform: `translate(${dx}px,${dy}px) rotate(${a}deg) scale(${sc})` }], { duration: 750, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {});
  if (my !== run) return;
  sfx.snap(); b.classList.add('snap'); say('ぴったり！');
  const p = el('pita', document.body); p.textContent = 'ぴったり！'; p.style.left = t.left + t.width / 2 + 'px'; p.style.top = t.top - 10 + 'px'; setTimeout(() => p.remove(), 1700);
  card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 350, fill: 'forwards' });
  await wait(800); if (my !== run) return;
  $('#next').hidden = false; phase = 'next';
}
function next() { if (phase !== 'next') return; phase = 'idle'; sfx.tap(); at++; if (at < list.length) question(); else finish(); }
$('#next').onclick = next;

function finish() {
  run++; phase = 'end'; show('end'); if (GAME.finish()) return; // ノーミス：でんしゃの ごほうび
  sfx.fan(); say('ぜんぶ、できた！　すごい、すごい！'); confetti();
  $('#parade').innerHTML = shuffle(NAMES).slice(0, 8).map((t) => icon({ t, m: KAITEN.I })).join('');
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

/* ───────── はいけい ───────── */
(function floaters() {
  const bg = $('#bg');
  for (let i = 0; i < 9; i++) {
    const f = el('', bg, 'i'), t = NAMES[rnd(NAMES.length)];
    f.style.cssText = `left:${rnd(92)}%;--s:${40 + rnd(50)}px;--d:${20 + rnd(16)}s;--dl:-${rnd(30)}s;--t:${8 + rnd(12)}s`;
    f.innerHTML = icon({ t, m: KAITEN.I }); if (rnd(2)) f.firstChild.style.animationDirection = 'reverse';
  }
})();

/* ───────── ぼたん ───────── */
document.querySelectorAll('.lv').forEach((b) => { b.onclick = () => { unlock(); sfx.tap(); start(b.dataset.lv); }; });
$('#home').onclick = () => { sfx.tap(); title(); };
$('#toTitle').onclick = () => { sfx.tap(); title(); };
$('#again').onclick = () => { sfx.tap(); start(level); };
GAME.init({ key: 'kaiten', say, sound: () => soundOn, again: () => start(level), title, level: () => level });
$('#ask').onclick = () => { unlock(); if (Q) say(ASKS[Q.k]); };
$('#bad').onclick = () => { clearTimeout(choose.t); closeBad(run); };
const paintSound = () => { $('#sound').classList.toggle('off', !soundOn); $('#sound').setAttribute('aria-pressed', soundOn); };
$('#sound').onclick = () => { soundOn = !soundOn; store.set('kaiten-sound', soundOn ? 'on' : 'off'); if (!soundOn && synth) synth.cancel(); unlock(); sfx.tap(); paintSound(); };
paintSound();
addEventListener('pointerdown', unlock, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { synth && synth.cancel(); ac && ac.suspend(); } else ac && ac.resume(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

// てすと よう
window.__t = {
  get Q() { return Q; }, get phase() { return phase; }, get list() { return list; },
  go(lv, i = 0) { level = lv; list = make(lv); at = i; $('#dots').innerHTML = '<i></i>'.repeat(list.length); show('quiz'); return question(); },
  correct() { phase = 'answer'; return correct(document.querySelectorAll('.opt')[Q.ans]); },
  wrong() { phase = 'answer'; const i = Q.opts.findIndex((_, k) => k !== Q.ans); return choose(i, document.querySelectorAll('.opt')[i]); },
  hint, finish,
};
title();
