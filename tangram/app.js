'use strict';
const $ = (s) => document.querySelector(s);
const el = (cls, parent, tag = 'div') => { const e = document.createElement(tag); e.className = cls; parent && parent.append(e); return e; };
const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, at = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); parent && parent.append(e); return e; };
const rnd = (n) => Math.floor(Math.random() * n);
const one = (a) => a[rnd(a.length)];
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* つかえなくても うごく */ } } };
const ALL = window.TANGRAM;
const COLORS = ['#ff6b6b', '#ffb020', '#3ecf8e', '#4aa8ff', '#b07cff', '#ff7ac6'];
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ───────── おと ───────── */
let soundOn = store.get('tangram-sound') !== 'off', ac = null, voice = null, hiss = null;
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
  pick: (k) => { tone(660 + k * 140, 0, .08, { vol: .14, to: 990 + k * 140 }); tone(1320 + k * 140, .05, .1, { type: 'triangle', vol: .06 }); },
  unpick: () => tone(560, 0, .1, { vol: .1, to: 380 }),
  glide: () => swoosh(0, 1.3, 260, 1100, .12),
  whoosh: () => swoosh(0, .5, 300, 2600, .24),
  // ぱちっ（はまった）
  pachi: (k = 0) => { tone(1200 * 2 ** (k / 12), 0, .035, { type: 'square', vol: .07, to: 700 }); tone(880 * 2 ** (k / 12), .03, .09, { vol: .16, to: 1320 * 2 ** (k / 12) }); tone(1568 * 2 ** (k / 12), .08, .2, { type: 'triangle', vol: .1 }); },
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

/* ───────── もんだいを つくる ───────── */
// かんたん：せいかい2つ＋ひとめで ちがう 1つ／ふつう：せいかい2つ＋にている 1つ＋もう 1つ
// むずかしい：せいかい2つ＋3つ（パーツが まわって いることも）／せいかい3つ＋にている 1つ
function makeQ(p, lv) {
  const S = p.decoys.filter((d) => d.t === 's'), E = p.decoys.filter((d) => d.t === 'e');
  let dec;
  if (lv === 'easy') dec = [one(E.length ? E : p.decoys)];
  else if (lv === 'normal') { const s = one(S); dec = [s, one(p.decoys.filter((d) => d !== s))]; }
  else if (p.k === 3) dec = [one(S.length ? S : p.decoys)];
  else { const s = one(S); dec = [s, ...shuffle(p.decoys.filter((d) => d !== s)).slice(0, 2)]; }
  const col = shuffle(COLORS);
  const opts = shuffle([...p.pieces.map((x) => ({ x, ok: true })), ...dec.map((x) => ({ x, ok: false }))]).map((o, i) => ({ ...o, i, c: col[i % col.length], r: 0 }));
  if (lv === 'hard') shuffle(opts).slice(0, 2).forEach((o) => { if (rnd(3)) o.r = one([90, 180, 270]); });
  return { p, k: p.k, opts };
}
// おなじ なまえの かたちは 1かいに 1つだけ
function uniq(arr, n, used = new Set()) {
  const out = [];
  for (const p of shuffle(arr)) { if (used.has(p.name)) continue; used.add(p.name); out.push(p); if (out.length === n) break; }
  return out;
}
function makeList(lv) {
  if (lv === 'hard') {
    const used = new Set(), a = uniq(ALL.filter((p) => p.k === 3), 3, used), b = uniq(ALL.filter((p) => p.k === 2 && p.lv.includes('h')), GAME.PER - 3, used);
    return shuffle([...a, ...b]).map((p) => makeQ(p, lv));
  }
  return uniq(ALL.filter((p) => p.k === 2 && p.lv.includes(lv[0])), GAME.PER).map((p) => makeQ(p, lv));
}

/* ───────── がめん ───────── */
const show = (id) => { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); $('#bad').classList.remove('on'); };
const quiz = $('#quiz'), stage = $('#stage'), board = $('#board'), tg = $('#tg'), cardsG = $('#cards'), pcsG = $('#pcs');
let level = 'easy', list = [], at = 0, run = 0, phase = 'title', Q = null, sel = new Set(), need = 0, hintUsed = false, tried = new Set(), placed = 0, dirty = false;
const CALM = ['intro', 'answer', 'judge', 'bad', 'good', 'title', 'end', 'over'];
const setPhase = (p) => {
  phase = p; quiz.classList.toggle('intro', p === 'intro'); quiz.classList.toggle('wow', p === 'wow' || p === 'good' || p === 'hint');
  if (dirty && CALM.includes(p)) { dirty = false; layout(); }
};
const ask = () => `${Q.p.name}の かたち。どの ${Q.k}つで できるかな？`;

function title() {
  run++; synth && synth.cancel(); setPhase('title'); show('title');
}
function start(lv) { level = lv; list = makeList(lv); at = 0; $('#dots').innerHTML = '<i></i>'.repeat(list.length); GAME.begin(); show('quiz'); question(); }

// かたちと パーツを つくる（ばしょは layout で きめる）
function build() {
  tg.textContent = ''; cardsG.textContent = ''; pcsG.textContent = '';
  Q.halo = sv('g', { class: 'halo' }, tg); Q.sil = sv('g', { class: 'sil' }, tg);
  for (const x of Q.p.pieces) for (const g of [Q.halo, Q.sil]) sv('path', { d: x.d, transform: `translate(${x.at[0]} ${x.at[1]})` }, g);
  Q.opts.forEach((o) => {
    o.card = sv('g', { class: 'card', role: 'button', tabindex: 0, 'aria-label': `${o.i + 1}ばんの かたち` }, cardsG);
    o.rect = sv('rect', { rx: 14 }, o.card);
    o.chkAt = sv('g', {}, o.card); o.chk = sv('g', { class: 'chk' }, o.chkAt); // かどの ちぇっく（ばしょは そとの g、うごきは なかの g）
    sv('circle', { r: 13, fill: '#ff8a00', stroke: '#fff', 'stroke-width': 3 }, o.chk);
    sv('path', { d: 'M-6 0l4 4.5L6.5-5', fill: 'none', stroke: '#fff', 'stroke-width': 3.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, o.chk);
    o.g = sv('g', { class: 'pc' }, pcsG); o.inner = sv('g', {}, o.g); sv('path', { d: o.x.d, fill: o.c }, o.inner);
    o.state = 'home';
    const tap = () => toggle(o);
    o.card.addEventListener('click', tap); o.g.addEventListener('click', tap);
    o.card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });
  });
}

// ならべかた：たては うえに かたち・したに パーツ、よこは ひだりに かたち・みぎに パーツ。
// かたちと パーツは おなじ おおきさで かく（おおきさで くらべられるように）
const GAP = 10, MIN = 64;
function pack(s, BW, BH) {
  const pad = Math.max(.3 * s, 10), items = Q.opts.map((o) => { const b = o.x.bb[o.r / 90]; return { o, b, w: Math.max((b[2] - b[0]) * s + pad * 2, MIN), h: Math.max((b[3] - b[1]) * s + pad * 2, MIN) }; });
  const rows = []; let row = [], rw = 0;
  for (const it of items) {
    if (it.w > BW) return null;
    if (row.length && rw + GAP + it.w > BW) { rows.push(row); row = []; rw = 0; }
    rw += (row.length ? GAP : 0) + it.w; row.push(it);
  }
  rows.push(row);
  const hh = rows.reduce((a, r) => a + Math.max(...r.map((i) => i.h)), 0) + GAP * (rows.length - 1);
  return hh <= BH ? { rows, hh } : null;
}
function layout() {
  if (!Q || !Q.halo) return;
  const W = board.clientWidth, H = board.clientHeight; if (!W || !H) return;
  board.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const land = W > H * 1.25, [tw, th] = Q.p.size;
  let best = null;
  for (let f = .3; f <= .661; f += .02) {
    const A = land ? [W * f, H] : [W, H * f], B = land ? [W * (1 - f), H - 8] : [W - 8, H * (1 - f) - 6];
    let lo = 6, hi = Math.min((A[0] - 20) / (tw + .5), (A[1] - 14) / (th + .5), 96);
    if (hi < lo || !pack(lo, B[0], B[1])) continue;
    if (pack(hi, B[0], B[1])) lo = hi; else for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (pack(m, B[0], B[1])) lo = m; else hi = m; }
    if (!best || lo > best.s + .05) best = { s: lo, A, B };
  }
  if (!best) { const s = 6; best = { s, A: land ? [W * .4, H] : [W, H * .4], B: land ? [W * .6, H] : [W, H * .6] }; }
  const { s, A, B } = best, pk = pack(s, B[0], B[1]) || pack(s, 1e9, 1e9);
  const tx = (A[0] - tw * s) / 2, ty = Math.max(4, (A[1] - th * s) / 2);
  Q.s = s;
  for (const g of [Q.halo, Q.sil]) g.setAttribute('transform', `translate(${tx} ${ty}) scale(${s})`);
  Q.halo.style.strokeWidth = 14 / s; Q.sil.style.strokeWidth = 1.6 / s;
  const bx = land ? A[0] : 4, by = land ? 4 : A[1];
  let y = by + Math.max(0, (B[1] - pk.hh) / 2);
  for (const row of pk.rows) {
    const rh = Math.max(...row.map((i) => i.h)), rw = row.reduce((a, i) => a + i.w, 0) + GAP * (row.length - 1);
    let x = bx + (B[0] - rw) / 2;
    for (const it of row) {
      const o = it.o, b = it.b, cy = y + (rh - it.h) / 2;
      Object.entries({ x, y: cy, width: it.w, height: it.h }).forEach(([k, v]) => o.rect.setAttribute(k, v));
      o.chkAt.setAttribute('transform', `translate(${x + it.w - 6} ${cy + 6})`);
      o.home = { x: x + it.w / 2 - (b[0] + b[2]) / 2 * s, y: cy + it.h / 2 - (b[1] + b[3]) / 2 * s, r: o.r };
      if (o.ok) o.dest = { x: tx + o.x.at[0] * s, y: ty + o.x.at[1] * s, r: 0 };
      x += it.w + GAP;
    }
    y += rh + GAP;
  }
  Q.opts.forEach((o) => { o.g.style.strokeWidth = 2.4 / s; setT(o, o.state === 'placed' ? o.dest : { ...o.home, k: sel.has(o) ? 1.07 : 1 }); });
}
const setT = (o, t) => { o.t = t; o.g.setAttribute('transform', `translate(${t.x.toFixed(2)} ${t.y.toFixed(2)}) rotate(${t.r.toFixed(2)}) scale(${(Q.s * (t.k || 1)).toFixed(4)})`); };

// パーツを うごかす（lift：とちゅうで ふわっと うく）
const easeIO = (k) => (k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
const smooth = (k) => k * k * (3 - 2 * k); // すーっと（はねない）
function fly(o, to, { dur = 650, lift = 0, ease = easeIO } = {}) {
  const my = run, from = { ...o.t, k: o.t.k || 1 }, dr = ((((to.r - from.r) % 360) + 540) % 360) - 180, t0 = performance.now();
  if (still()) dur = 1;
  pcsG.append(o.g); // いちばん うえに
  return new Promise((res) => {
    const step = (now) => {
      if (my !== run) return res();
      const k = Math.min(1, (now - t0) / dur), e = ease(k);
      setT(o, { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e - lift * Math.sin(Math.PI * k), r: from.r + dr * e, k: from.k + (1 - from.k) * e });
      if (k < 1) requestAnimationFrame(step); else { setT(o, { ...to, k: 1 }); res(); }
    };
    requestAnimationFrame(step);
  });
}
function sparkle(x, y, n = 10) {
  if (!stage.animate || still()) return;
  const r = board.getBoundingClientRect(), sr = stage.getBoundingClientRect(); x += r.left - sr.left; y += r.top - sr.top;
  for (let i = 0; i < n; i++) {
    const s = el('spk', stage), a = (i / n) * Math.PI * 2 + Math.random() * .4, d = 40 + Math.random() * 40;
    s.style.background = ['#ffd400', '#ff6fae', '#6fc3ff', '#7ee08a'][i % 4];
    s.animate([{ transform: `translate(${x}px,${y}px) scale(.3)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d}px) scale(1.2) rotate(120deg)`, opacity: 0 }], { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => s.remove();
  }
}
function shake(o) {
  if (!o.rect.animate) return;
  const f = (d) => [0, -d, d, -d * .66, d * .66, 0].map((v) => ({ transform: `translateX(${v}px)` }));
  o.card.animate(f(9), { duration: 500 }); o.inner.animate(f(9 / Q.s), { duration: 500 });
}

async function question() {
  const my = ++run; Q = list[at]; sel = new Set(); need = Q.k; hintUsed = false; tried = new Set(); placed = 0;
  setPhase('intro');
  [...$('#dots').children].forEach((d, i) => { d.className = i < at ? 'done' : i === at ? 'now' : ''; });
  $('#dots').setAttribute('aria-label', `${list.length}もんちゅう ${at + 1}もんめ`);
  stage.querySelectorAll('.spk').forEach((e) => e.remove()); $('#win').hidden = true; $('#stamp').classList.remove('on'); tg.classList.remove('glow');
  $('#hintBtn').classList.remove('used', 'wiggle');
  $('#askText').textContent = `どの ${Q.k}つで できる？`; $('#slots').innerHTML = '<i></i>'.repeat(Q.k);
  build(); layout();
  if (tg.animate && !still()) {
    tg.animate([{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.3,1.5,.5,1)' });
    Q.opts.forEach((o, k) => { const a = { duration: 320, delay: 380 + k * 100, fill: 'backwards', easing: 'cubic-bezier(.3,1.6,.5,1)' }; o.card.animate([{ opacity: 0 }, { opacity: 1 }], a); o.inner.animate([{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'none' }], a); });
  }
  say(ask());
  await wait(420 + Q.opts.length * 100); if (my !== run) return;
  sfx.ready(); setPhase('answer');
}

/* ───────── えらぶ ───────── */
function paintSel() {
  Q.opts.forEach((o) => {
    const on = sel.has(o); o.card.classList.toggle('sel', on); o.g.classList.toggle('sel', on);
    if (o.state === 'home' && phase !== 'wow') setT(o, { ...o.home, k: on ? 1.07 : 1 });
  });
  [...$('#slots').children].forEach((d, i) => { d.className = i < placed ? 'hint' : i < placed + sel.size ? 'on' : ''; });
}
function toggle(o) {
  if (phase !== 'answer' || o.state !== 'home') return;
  unlock();
  if (sel.has(o)) { sel.delete(o); sfx.unpick(); } else { if (sel.size >= need) return; sel.add(o); sfx.pick(sel.size); }
  paintSel();
  if (sel.size === need) { setPhase('judge'); const my = run; setTimeout(() => { if (my === run && phase === 'judge') judge(); }, 450); }
}
function judge() {
  const picks = [...sel];
  if (picks.every((o) => o.ok)) return correct(picks);
  const key = picks.map((o) => o.i).sort().join(','), again = tried.has(key); tried.add(key); // おなじ くみあわせは もう かぞえない
  setPhase('bad'); const my = run; sfx.bad(); picks.forEach(shake);
  if (!again && GAME.wrong()) { run++; setPhase('over'); return; } // 5かいめ：おしまい
  $('#bad').classList.add('on'); say('ざんねん。もういっかい、やってみよう！');
  clearTimeout(judge.t); judge.t = setTimeout(() => closeBad(my), 1800);
}
function closeBad(my) {
  if (my !== run || phase !== 'bad') return;
  $('#bad').classList.remove('on'); sel.clear(); setPhase('answer'); paintSel();
  if (!hintUsed) { const h = $('#hintBtn'); h.classList.remove('wiggle'); void h.offsetWidth; h.classList.add('wiggle'); setTimeout(clearWiggle, 2000); }
}
function clearWiggle() { $('#hintBtn').classList.remove('wiggle'); }
const center = (o) => { const b = o.x.bb[0]; return [o.dest.x + (b[0] + b[2]) / 2 * Q.s, o.dest.y + (b[1] + b[3]) / 2 * Q.s]; };

/* ───────── ひんと：せいかいの パーツを 1つ、すーっと はめる（1かいだけ） ───────── */
async function hint() {
  if (phase !== 'answer' || hintUsed) return;
  const my = run; unlock(); hintUsed = true; $('#hintBtn').classList.add('used'); clearWiggle();
  sel.clear(); paintSel(); setPhase('hint');
  const o = one(Q.opts.filter((x) => x.ok && x.state === 'home'));
  say('ひとつ、はめて みるね！'); sfx.glide();
  o.card.classList.add('used'); o.g.classList.add('placed');
  await fly(o, o.dest, { dur: 1500, ease: smooth }); if (my !== run) return;
  o.state = 'placed'; need--; placed++; sfx.pachi(); sparkle(...center(o), 8);
  setPhase('answer'); paintSel();
  await wait(700); if (my !== run || phase !== 'answer') return;
  say(need === 1 ? 'のこりの ひとつは、どれかな？' : `のこりの ${need}つは、どれかな？`);
}

/* ───────── せいかい：えらんだ パーツが ぱちっ ぱちっと はまる ───────── */
async function correct(picks) {
  const my = run; setPhase('wow'); clearWiggle();
  Q.opts.forEach((o) => { if (!o.ok) o.card.classList.add('no'); if (!o.ok) o.inner.classList.add('ghost'); });
  for (const o of picks) {
    sfx.whoosh(); o.card.classList.remove('sel'); o.card.classList.add('used'); o.g.classList.add('placed');
    await fly(o, o.dest, { dur: 620, lift: 26 }); if (my !== run) return;
    o.state = 'placed'; sfx.pachi(placed * 3); placed++; sparkle(...center(o), 8);
    [...$('#slots').children].forEach((d, i) => { if (i < placed) d.className = d.className || 'on'; });
  }
  tg.classList.add('glow'); sfx.good(); say('せいかい！'); $('#stamp').classList.add('on'); $('#dots').children[at].className = 'done'; confetti();
  await wait(1300); if (my !== run) return; $('#stamp').classList.remove('on');
  $('#win').hidden = false; say('ぴったり！'); setPhase('good');
}
function next() { if (phase !== 'good') return; setPhase('idle'); sfx.tap(); at++; if (at < list.length) question(); else finish(); }
function mini(q) {
  const [w, h] = q.p.size, col = (x) => (q.opts.find((o) => o.x === x) || {}).c || '#4aa8ff';
  return `<svg viewBox="-.15 -.15 ${w + .3} ${h + .3}">${q.p.pieces.map((x) => `<path d="${x.d}" transform="translate(${x.at[0]} ${x.at[1]})" fill="${col(x)}" stroke-width=".06"/>`).join('')}</svg>`;
}
function finish() {
  run++; setPhase('end'); show('end');
  if (GAME.finish()) return; // ノーミス：でんしゃの ごほうび
  sfx.fan(); say('ぜんぶ、できた！　すごい、すごい！'); confetti(true);
  $('#parade').innerHTML = ''; list.forEach((q, k) => { const m = el('mini', $('#parade')); m.style.animationDelay = `${k * .06}s,${k * .1}s`; m.innerHTML = mini(q); });
}

/* ───────── かみふぶき ───────── */
function confetti(end) {
  const c = $('#confetti'); if (end) $('#end').append(c); else quiz.append(c);
  const x = c.getContext('2d'), w = (c.width = c.clientWidth), h = (c.height = c.clientHeight), col = ['#f0382e', '#ffb400', '#35b34a', '#1d8ce8', '#f0388a', '#a044d8'];
  if (still()) return;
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
$('#ask').onclick = () => { unlock(); Q && say(ask()); };
$('#hintBtn').onclick = () => { sfx.tap(); hint(); };
GAME.init({ key: 'tangram', say, sound: () => soundOn, again: () => start(level), title, level: () => level });
$('#next').onclick = next;
$('#bad').onclick = () => { clearTimeout(judge.t); closeBad(run); };
const paintSound = () => { $('#sound').classList.toggle('off', !soundOn); $('#sound').setAttribute('aria-pressed', soundOn); };
$('#sound').onclick = () => { soundOn = !soundOn; store.set('tangram-sound', soundOn ? 'on' : 'off'); if (!soundOn && synth) synth.cancel(); unlock(); sfx.tap(); paintSound(); };
paintSound();
addEventListener('pointerdown', unlock, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { synth && synth.cancel(); ac && ac.suspend(); } else ac && ac.resume(); });
// うごいている とちゅうは ならべなおさない（おわってから ならべなおす）
const relayout = () => { if (CALM.includes(phase)) layout(); else dirty = true; };
new ResizeObserver(relayout).observe(stage); addEventListener('resize', relayout);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
// てすと よう
window.__t = {
  get Q() { return Q; }, get phase() { return phase; }, get list() { return list; }, get need() { return need; }, makeList, start, hint, finish,
  go(lv, i = 0) { level = lv; list = makeList(lv); at = i; GAME.begin(); $('#dots').innerHTML = '<i></i>'.repeat(list.length); show('quiz'); return question(); },
  pick: (i) => toggle(Q.opts[i]),
  answer() { Q.opts.filter((o) => o.ok && o.state === 'home').forEach(toggle); },
  wrong() { const bad = Q.opts.find((o) => !o.ok), good = Q.opts.filter((o) => o.ok && o.state === 'home'); [bad, ...good.slice(0, need - 1)].forEach(toggle); },
};
title();
