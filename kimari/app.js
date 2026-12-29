'use strict';
const $ = (s) => document.querySelector(s);
const el = (cls, parent, tag = 'div') => { const e = document.createElement(tag); e.className = cls; parent && parent.append(e); return e; };
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* つかえなくても うごく */ } } };
const { KINDS, COL, svg, make, markSvg } = KIMARI;

/* ───────── おと ───────── */
let soundOn = store.get('kimari-sound') !== 'off', ac = null, voice = null;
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
// おなじ じゅんばんの ますは おなじ おと（きまりが うたに なる）
const NOTE = [523, 659, 784, 1047, 880, 698, 587, 988];
const sfx = {
  tap: () => tone(620, 0, .09, { vol: .12, to: 880 }),
  pop: (i) => tone(520 + i * 60, 0, .09, { vol: .1, to: 900 + i * 80 }),
  note: (i, v = .16) => { tone(NOTE[i % 8], 0, .22, { type: 'triangle', vol: v }); tone(NOTE[i % 8] * 2, 0, .12, { vol: v * .25 }); },
  ready: () => [523, 659, 784].forEach((f, i) => tone(f, i * .07, .16, { vol: .11 })),
  hmm: () => [0, .16, .32].forEach((t, i) => tone(392 + i * 18, t, .13, { type: 'triangle', vol: .09, to: 410 + i * 18 })),
  boing: () => { tone(170, 0, .34, { vol: .22, to: 430 }); tone(430, .12, .22, { type: 'triangle', vol: .08, to: 300 }); },
  whoosh: () => tone(300, 0, .4, { type: 'triangle', vol: .08, to: 1200 }),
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
const ARR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3L17 10L5 17Z" fill="#fff" stroke="#3a2d22" stroke-width="2.4" stroke-linejoin="round"/></svg>';
const frameEl = (f, parent, cls = '') => { const e = el('fr ' + cls, parent); if (cls === 'hid') e.innerHTML = '<i></i>'; else if (f) e.innerHTML = svg(f); else e.innerHTML = '<b>？</b>'; return e; };
// ？の ます・うらがえしの ます・みえる ます
const cellCls = (i) => (Q.done ? '' : i === Q.blank ? 'q' : i === Q.hide ? 'hid' : '');

/* ───────── がめん ───────── */
const show = (id) => { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); $('#bad').classList.remove('on'); };
const quiz = $('#quiz');
let level = 'easy', list = [], at = 0, run = 0, phase = 'idle', Q = null;

function title() { const my = ++run; synth && synth.cancel(); phase = 'title'; show('title'); titleDemo(my); }
// たいとる：ひだりうえ → みぎうえ → みぎした → ？（とけいまわり）
async function titleDemo(my) {
  const box = $('#titleDemo'); let st = 0, open = null;
  const draw = () => {
    box.textContent = ''; const fs = [];
    for (let i = 0; i < 4; i++) {
      if (i) el('ra', box).innerHTML = ARR;
      fs.push(frameEl(i < 3 ? { k: 'sq4', m: [{ p: (st + i) % 4, s: 'fill', c: 'r' }] } : null, box, i < 3 ? '' : 'q'));
    }
    open = () => { const q = fs[3]; q.className = 'fr filled'; q.innerHTML = svg({ k: 'sq4', m: [{ p: (st + 3) % 4, s: 'fill', c: 'r' }] }); open = null; };
  };
  box.onclick = () => { unlock(); if (open) { sfx.snap(); open(); } else sfx.boing(); };
  draw();
  while (my === run) {
    await wait(2200); if (my !== run) return; if (open) { open(); }
    await wait(1600); if (my !== run) return; st = (st + 1) % 4; draw();
  }
}

function start(lv) { level = lv; list = GAME.pick(make(lv)); at = 0; GAME.begin(); $('#dots').innerHTML = '<i></i>'.repeat(list.length); $('#dots').style.setProperty('--q', list.length); show('quiz'); question(); }

// ならびと こたえを、がめんに いちばん おおきく はいるように ならべる
const AW = .27; // やじるしの はば（ますに たいして）
function layout() {
  if (!Q) return;
  const st = $('#stage'), W = Math.min(st.clientWidth, innerWidth - 16), H = st.clientHeight - 14, n = Q.frames.length, no = Q.opts.length;
  let best = null;
  for (const orows of no === 4 ? [1, 2] : [1]) {
    const oc = Math.ceil(no / orows), soMax = Math.min(200, (W - (oc - 1) * 14) / oc - 24);
    for (const R of Q.matrix ? [3] : [3, 4, 5, 6, 7, 8].filter((r) => r <= n)) {
      const rows = Math.ceil(n / R);
      const wu = Q.matrix ? R + .2 * (R - 1) + .24 : R + AW * (R - 1 + (rows > 1 ? 2 : 0));
      const hu = Q.matrix ? rows + .2 * (rows - 1) + .24 : rows + .2 * (rows - 1);
      const soOf = (s) => Math.min(s * 1.3, soMax); // こたえは すこし おおきく
      let s = Math.min(W / wu, 160);
      while (s > 30 && hu * s + orows * (soOf(s) + 34) + (orows - 1) * 12 > H) s -= 1;
      const score = s + soOf(s) * .35 - rows * 2;
      if (!best || score > best.score) best = { s, so: soOf(s), rows, oc, score };
    }
  }
  const { s, so, oc } = best;
  st.style.setProperty('--s', s + 'px'); st.style.setProperty('--a', s * AW + 'px'); st.style.setProperty('--so', so + 'px'); $('#opts').style.setProperty('--oc', oc);
  return best.rows;
}
// R：ならびの ぎょうの かず
function drawSeq() {
  const R = layout(), box = $('#seq'); box.textContent = ''; box.classList.toggle('mat', Q.matrix);
  const fs = [];
  if (Q.matrix) Q.frames.forEach((f, i) => fs.push(frameEl(cellCls(i) === 'q' ? null : f, box, cellCls(i))));
  else {
    // ぎょうごとの かずを そろえる（10こ → 3・3・2・2）
    const n = Q.frames.length, rows = R, per = Array.from({ length: rows }, (_, r) => Math.floor(n / rows) + (r < n % rows ? 1 : 0));
    let i = 0;
    for (let r = 0; r < rows; r++) {
      const row = el('row', box);
      if (rows > 1) el(r ? 'ra' : 'sp', row).innerHTML = r ? ARR : '';
      for (let c = 0; c < per[r]; c++, i++) {
        if (c) el('ra', row).innerHTML = ARR;
        fs.push(frameEl(cellCls(i) === 'q' ? null : Q.frames[i], row, cellCls(i)));
      }
      if (rows > 1) el(r < rows - 1 ? 'ra' : 'sp', row).innerHTML = r < rows - 1 ? ARR : '';
    }
  }
  fs.forEach((f, i) => { f.dataset.i = i; f.onclick = () => boing(f); });
  return fs;
}
const frames = () => [...document.querySelectorAll('#seq .fr')];
function boing(f) { if (phase !== 'answer') return; unlock(); sfx.pop(+f.dataset.i % 8); f.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15) rotate(-5deg)' }, { transform: 'scale(1)' }], { duration: 300 }); }

async function question() {
  const my = ++run; Q = list[at]; Q.done = false; phase = 'intro';
  quiz.classList.remove('good', 'hinting'); $('#after').classList.remove('on'); $('#flip').classList.remove('on'); $('#stamp').classList.remove('on');
  [...$('#dots').children].forEach((d, i) => { d.className = i < at ? 'done' : i === at ? 'now' : ''; });
  $('#dots').setAttribute('aria-label', `${list.length}もんちゅう ${at + 1}もんめ`);
  const opts = $('#opts'); opts.textContent = ''; opts.style.opacity = '';
  const fs = drawSeq();
  fs.forEach((f, i) => {
    const d = 120 + i * 90; f.animate([{ transform: 'translateY(30px) scale(.4)', opacity: 0 }, { transform: 'translateY(-4px) scale(1.06)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 380, delay: d, fill: 'backwards', easing: 'ease-out' });
    setTimeout(() => { if (my === run) sfx.pop(i % 8); }, d);
  });
  await wait(200 + fs.length * 90); if (my !== run) return;
  say(Q.hide >= 0 ? 'うらがえしの かーども あるよ。はてなに はいるのは どれかな？' : at === 0 ? 'きまりを みつけてね。はてなに はいるのは どれかな？' : 'はてなに はいるのは どれかな？');
  Q.opts.forEach((f, i) => {
    const b = el('opt', opts, 'button'); b.setAttribute('aria-label', `${i + 1}ばんめ`); b.innerHTML = svg(f);
    b.animate([{ transform: 'translateY(40px) scale(.6)', opacity: 0 }, { transform: 'translateY(-6px) scale(1.04)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 420, delay: i * 90, fill: 'backwards', easing: 'ease-out' });
    b.onclick = () => choose(i, b);
  });
  await wait(300); if (my !== run) return; sfx.ready(); phase = 'answer';
}

/* ───────── ひんと：ぱらぱら まんがで うごきを みせる（？の ところで とまる）───────── */
function setFlip(card, f, prev) {
  const s = card.querySelector('svg');
  if (f.k === 'pip' || f.k === 'poly') { card.innerHTML = svg(f); return; } // かずの かーど・かどの かず：かきかえる
  if (f.k === 'arrow') {
    let d = ((f.d - prev.d) % 8 + 8) % 8; if (d > 4 || (d === 4 && Q.flipDir < 0)) d -= 8;
    card.ang += d * 45; s.querySelector('g.ar').style.transform = `rotate(${card.ang}deg)`; return;
  }
  const fill = {}; for (const m of f.m) if (m.s === 'fill') fill[m.p] = COL[m.c];
  s.querySelectorAll('.rg').forEach((p, i) => { p.style.fill = fill[i] || '#fff'; });
  for (const m of f.m) if (m.s !== 'fill') { const g = s.querySelector(`.mk[data-id="${m.id}"]`), c = KINDS[f.k].R[m.p].c; if (g) { g.style.transform = `translate(${c[0]}px,${c[1]}px)`; if (m.s === 'tri') g.innerHTML = markSvg(f.k, m); } }
}
async function hint() {
  if (phase !== 'answer') return; unlock();
  const my = run; phase = 'hint'; quiz.classList.add('hinting');
  if (Q.matrix) await hintMatrix(my); else await flipbook(my);
  if (my !== run) return;
  frames().forEach((f) => f.classList.remove('now', 'dim'));
  $('#flip').classList.remove('on'); quiz.classList.remove('hinting'); phase = 'answer';
}
async function flipbook(my) {
  const box = $('#flip'), card = $('#flipCard'), fs = frames(), b = $('#bottom');
  b.style.setProperty('--big', Math.min(b.clientHeight - 60, b.clientWidth * .62, 300) + 'px');
  // やじるしが こうたいの ときは、いつも おなじ むきに まわす
  Q.flipDir = 1;
  card.className = ''; card.innerHTML = svg(Q.frames[0]); card.ang = Q.frames[0].d * 45; box.classList.add('on');
  say('うごきを、よく みてね'); $('#flipSay').textContent = 'うごきを みてね';
  let prev = Q.frames[0];
  for (let i = 0; i < Q.frames.length; i++) {
    fs.forEach((f, j) => f.classList.toggle('now', j === i));
    if (i === Q.hide) { // うらがえしの かーどは みせない（とばして つぎへ）
      card.classList.add('hid'); await wait(900); if (my !== run) return; card.classList.remove('hid'); continue;
    }
    if (i === Q.blank) {
      card.classList.add('blank'); sfx.hmm();
      if (i === Q.frames.length - 1) {
        $('#flipSay').textContent = 'あと ちょっと！'; say('つぎは、どうなる？');
        await card.animate([0, 4, -3, 5, -2, 3, 0].map((d) => ({ transform: `rotate(${d}deg) scale(${1 + Math.abs(d) / 60})` })), { duration: 1300, easing: 'ease-in-out' }).finished.catch(() => {});
        await wait(500); return;
      }
      await wait(1100); if (my !== run) return;
      card.classList.remove('blank'); continue;
    }
    if (i) setFlip(card, Q.frames[i], prev); prev = Q.frames[i];
    sfx.note(i % Q.P, .12);
    card.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 260 });
    await wait(i ? 850 : 1000); if (my !== run) return;
  }
  await wait(300);
}
async function hintMatrix(my) {
  const fs = frames();
  say('よこに ならべて みてね');
  for (let r = 0; r < 3; r++) { fs.forEach((f, j) => { f.classList.toggle('now', Math.floor(j / 3) === r); f.classList.toggle('dim', Math.floor(j / 3) !== r); }); sfx.note(r); await wait(1300); if (my !== run) return; }
  say('たてにも みてね');
  for (let c = 0; c < 3; c++) { fs.forEach((f, j) => { f.classList.toggle('now', j % 3 === c); f.classList.toggle('dim', j % 3 !== c); }); sfx.note(c + 3); await wait(1300); if (my !== run) return; }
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
  const my = run; phase = 'good'; quiz.classList.add('good'); b.classList.add('ok');
  document.querySelectorAll('.opt').forEach((o) => { if (o !== b) o.classList.add('out'); });
  sfx.good(); say('せいかい！'); $('#stamp').classList.add('on'); $('#dots').children[at].className = 'done'; confetti();
  await wait(1200); if (my !== run) return; $('#stamp').classList.remove('on');
  // こたえが ？の ところに とんでいって はまる
  const slot = frames()[Q.blank], a = b.querySelector('svg').getBoundingClientRect(), t = slot.getBoundingClientRect();
  const fly = el('fly', document.body); fly.innerHTML = svg(Q.frames[Q.blank]);
  Object.assign(fly.style, { left: t.left + 'px', top: t.top + 'px', width: t.width + 'px', height: t.height + 'px', padding: t.width * .07 + 'px' });
  const sx = a.width / (t.width * .86), dx = a.left + a.width / 2 - (t.left + t.width / 2), dy = a.top + a.height / 2 - (t.top + t.height / 2);
  sfx.whoosh();
  await fly.animate([{ transform: `translate(${dx}px,${dy}px) scale(${sx})` }, { transform: `translate(${dx * .5}px,${dy * .5 - 50}px) scale(${(sx + 1) / 2 * 1.15})`, offset: .55 }, { transform: 'none' }], { duration: 700, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {});
  if (my !== run) { fly.remove(); return; }
  slot.className = 'fr filled'; slot.innerHTML = svg(Q.frames[Q.blank]); fly.remove(); Q.done = true;
  sfx.snap(); say('ぴったり！');
  if (Q.hide >= 0) { // うらがえしの かーども くるっと ひらく
    const h = frames()[Q.hide];
    h.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(90deg)' }], { duration: 260, delay: 500, easing: 'ease-in' }).finished.then(() => {
      if (my !== run) return; h.className = 'fr'; h.innerHTML = svg(Q.frames[Q.hide]); sfx.pop(3);
      h.animate([{ transform: 'rotateY(-90deg)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    }).catch(() => {});
  }
  const p = el('pita', document.body); p.textContent = 'ぴったり！'; p.style.left = t.left + t.width / 2 + 'px'; p.style.top = t.top - 6 + 'px'; setTimeout(() => p.remove(), 1700);
  $('#opts').style.opacity = '0';
  await wait(900); if (my !== run) return;
  // じゅんばんに ぴょこぴょこ。おなじ じゅんばんの ますは おなじ おと
  const fs = frames();
  for (let i = 0; i < fs.length; i++) {
    const ph = Q.matrix ? i % 3 + Math.floor(i / 3) : i % Q.P;
    sfx.note(ph); fs[i].animate([{ transform: 'none' }, { transform: 'translateY(-14%) scale(1.1)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    await wait(Q.matrix ? 260 : 220); if (my !== run) return;
  }
  await wait(250); if (my !== run) return;
  $('#rule span').textContent = Q.expl; $('#after').classList.add('on'); say(Q.expl);
  phase = 'next';
}
function next() { if (phase !== 'next') return; phase = 'idle'; sfx.tap(); at++; if (at < list.length) question(); else finish(); }
$('#next').onclick = next;
$('#rule').onclick = () => { if (Q) say(Q.expl); };

function finish() {
  run++; phase = 'end'; show('end'); if (GAME.finish()) return; // ノーミス：でんしゃの ごほうび
  sfx.fan(); say('ぜんぶ、できた！　すごい、すごい！'); confetti();
  const box = $('#parade'); box.textContent = '';
  shuffle(list).slice(0, 8).forEach((q) => frameEl(q.frames[0], box));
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
  const bg = $('#bg'), ks = ['sq4', 'tri', 'hex6', 'pie4', 'bar3', 'ring8'], cs = Object.keys(COL);
  for (let i = 0; i < 9; i++) {
    const f = el('', bg, 'i'), k = ks[rnd(ks.length)];
    f.style.cssText = `left:${rnd(92)}%;--s:${40 + rnd(46)}px;--d:${20 + rnd(16)}s;--dl:-${rnd(30)}s;--t:${3 + rnd(4)}s`;
    f.innerHTML = svg({ k, m: [{ p: rnd(KINDS[k].R.length), s: 'fill', c: cs[rnd(cs.length)] }] });
  }
})();

/* ───────── ぼたん ───────── */
document.querySelectorAll('.lv').forEach((b) => { b.onclick = () => { unlock(); sfx.tap(); start(b.dataset.lv); }; });
$('#home').onclick = () => { sfx.tap(); title(); };
$('#toTitle').onclick = () => { sfx.tap(); title(); };
$('#again').onclick = () => { sfx.tap(); start(level); };
GAME.init({ key: 'kimari', say, sound: () => soundOn, again: () => start(level), title, level: () => level });
$('#ask').onclick = () => { unlock(); say('はてなに はいるのは どれかな？'); };
$('#bad').onclick = () => { clearTimeout(choose.t); closeBad(run); };
const paintSound = () => { $('#sound').classList.toggle('off', !soundOn); $('#sound').setAttribute('aria-pressed', soundOn); };
$('#sound').onclick = () => { soundOn = !soundOn; store.set('kimari-sound', soundOn ? 'on' : 'off'); if (!soundOn && synth) synth.cancel(); unlock(); sfx.tap(); paintSound(); };
paintSound();
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (Q && $('#quiz').classList.contains('on') && phase !== 'hint' && phase !== 'good') drawSeq(); }, 150); });
addEventListener('pointerdown', unlock, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { synth && synth.cancel(); ac && ac.suspend(); } else ac && ac.resume(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

// てすと よう
window.__t = {
  get Q() { return Q; }, get phase() { return phase; }, get list() { return list; },
  go(lv, i = 0) { level = lv; list = make(lv); at = i; $('#dots').innerHTML = '<i></i>'.repeat(list.length); $('#dots').style.setProperty('--q', list.length); show('quiz'); return question(); },
  only(name, lv, blank) { let q; do q = KIMARI.make1(name, lv, Math.random); while (!q || (blank != null && q.blank !== blank)); list = [q]; at = 0; $('#dots').innerHTML = '<i></i>'; show('quiz'); return question(); },
  correct() { phase = 'answer'; return correct(document.querySelectorAll('.opt')[Q.ans]); },
  wrong() { phase = 'answer'; const i = Q.opts.findIndex((_, k) => k !== Q.ans); return choose(i, document.querySelectorAll('.opt')[i]); },
  hint, finish,
};
title();
