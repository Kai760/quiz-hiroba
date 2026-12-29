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
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const INK = '#3a2d22', BLUE = '#2a5fc4';
const f2 = (v) => +v.toFixed(3);
const dOf = (pts) => 'M' + pts.map((p) => f2(p[0]) + ' ' + f2(p[1])).join('L') + 'Z';
const rot = (pts, r) => { const c = Math.cos(r * Math.PI / 180), s = Math.sin(r * Math.PI / 180); return pts.map(([x, y]) => [x * c - y * s, x * s + y * c]); };
const bbox = (pts) => [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
// いろを まぜる（k：0〜1、to：1 は しろ・0 は くろ）
const mix = (hex, to, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + to * 255 * k).toString(16).padStart(2, '0')).join('');
const ALL = window.AWASE.map((T) => ({ ...T, pieces: T.pieces.map((p) => ({ ...p, d: dOf(p.p) })) }));

/* ───────── おと ───────── */
let soundOn = store.get('awase-sound') !== 'off', ac = null, voice = null, hiss = null;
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
// しつもん Q：slots（はまる ばしょ：kind・x・y・r）、opts（せんたくし：kind・pts・svg・r）
// えらんだ kind の くみが、のこりの slots の kind と おなじなら せいかい（おなじ カードが なんまいか あっても よい）
function finishQ(q) {
  q.opts.forEach((o, i) => { o.i = i; o.ok = q.slots.some((s) => s.kind === o.kind); o.cen = [o.pts.reduce((a, p) => a + p[0], 0) / o.pts.length, o.pts.reduce((a, p) => a + p[1], 0) / o.pts.length]; });
  q.need = q.slots.length; return q;
}

// 1）きりわけた かたち：ひとつの きりかたの パーツ ＋ ほかの きりかたの パーツ（まちがい）
// まちがいは：こたえと にた かたちに しない・おたがいに にない・べつの くみあわせで かたちが できない
const STEP = { tri: 30, hex: 30, pent: 36, circle: 30 };
function cutPick(T, mode) {
  const nd = { e: 1, n: 2, h2: 3, h3: 1 }[mode], key = (a) => [...a].sort((x, y) => x - y).join();
  for (let t = 0; t < 400; t++) {
    const c = one(T.ok[mode]), ans = T.cuts[c], acl = new Set(ans.map((i) => T.pieces[i].cl)), dec = [], uc = new Set(), ucl = new Set();
    for (const i of shuffle(T.pieces.map((_, i) => i))) {
      const p = T.pieces[i]; if (dec.length === nd) break;
      if (p.c === c || acl.has(p.cl) || uc.has(p.c) || ucl.has(p.cl)) continue;
      dec.push(i); uc.add(p.c); ucl.add(p.cl);
    }
    if (dec.length < nd) continue;
    const ids = new Set([...ans, ...dec]), ak = key(ans);
    if (T.tiles.some((ts) => key(ts) !== ak && ts.every((i) => ids.has(i)))) continue;
    return { ans, dec };
  }
  return null;
}
function makeCut(T, mode) {
  const r = cutPick(T, mode); if (!r) return null;
  const dark = mix(T.color, 0, .5), pale = mix(T.color, 1, .62);
  const step = mode === 'e' ? 0 : mode === 'n' ? 90 : STEP[T.id] || 45;
  const pc = (pi) => `<path class="pp" d="${T.pieces[pi].d}" fill="${T.color}" stroke="${dark}" stroke-width="2.2"/>`;
  const opts = shuffle([...r.ans, ...r.dec]).map((pi) => ({ kind: 'p' + pi, pts: T.pieces[pi].p, svg: pc(pi), r: step ? rnd(360 / step) * step : 0 }));
  if (step && opts.filter((o) => o.r).length < 2) shuffle(opts).slice(0, 2).forEach((o) => { o.r = step * (1 + rnd(360 / step - 1)); }); // すくなくとも 2つは まわす
  const body = dOf(T.shape);
  return finishQ({
    type: 'cut', name: T.name, unit: 'つ', size: T.size, opts,
    slots: r.ans.map((pi) => ({ kind: 'p' + pi, x: T.pieces[pi].at[0], y: T.pieces[pi].at[1], r: 0 })),
    hsvg: `<path d="${body}"/>`,
    ssvg: `<path class="body" d="${body}" fill="${T.color}" stroke="${dark}" stroke-width="2.4" style="--pale:${pale}"/>`,
    done: `<path d="${body}" fill="${pale}" stroke="${dark}" stroke-width="2"/>` + r.ans.map((pi) => `<g transform="translate(${T.pieces[pi].at})">${pc(pi)}</g>`).join(''),
  });
}

// 2）しかくの カード 4まいで つくる（さんかく／まるい かど ＋ しろ・ぬりつぶし）
// むきは「さんかく：ちょっかくの かど」「まるい かど：まるの まんなか」が ひだりした=0・ひだりうえ=90・みぎうえ=180・みぎした=270
// （まるい かどは みぎした=0・ひだりした=90・ひだりうえ=180・みぎうえ=270）
const TILE = {
  full: (c) => `<rect x="-1" y="-1" width="2" height="2" fill="${c}"/>`,
  blank: () => '',
  tri: (c) => `<path d="M-1 -1L-1 1L1 1Z" fill="${c}"/>`,
  qd: (c) => `<path d="M1 1L-1 1A2 2 0 0 1 1 -1Z" fill="${c}"/>`,
};
const SQ = [[-1, -1], [1, -1], [1, 1], [-1, 1]], CELL = [[1, 1], [3, 1], [1, 3], [3, 3]]; // ひだりうえ・みぎうえ・ひだりした・みぎした
const PAT = {
  tri: [
    ['tri270', 'tri0', 'full', 'tri90'], // ななめの いえ
    ['full', 'tri90', 'tri90', 'tri270'], // ななめの おび
    ['tri270', 'tri0', 'tri180', 'tri90'], // ひしがた
    ['tri270', 'tri0', 'full', 'full'], // いえ
    ['tri270', 'full', 'full', 'tri90'], // かどを きった しかく
    ['tri0', 'blank', 'full', 'tri0'], // おおきな さんかく
    ['blank', 'tri0', 'tri180', 'tri90'], // ふね
  ],
  qd: [
    ['qd0', 'qd90', 'full', 'full'], // とんねる
    ['qd0', 'qd90', 'qd270', 'qd180'], // まる
    ['qd0', 'qd90', 'blank', 'blank'], // はんぶんの まる
    ['qd0', 'full', 'full', 'full'], // かどが まるい
    ['qd0', 'full', 'full', 'qd180'], // はっぱ
  ],
};
const TCOL = ['#ec7fa0', '#6fae3a', '#f0943a', '#4aa3d0', '#9a6cc4'];
function makeTile() {
  const fam = one(['tri', 'qd']), col = one(TCOL), cells = one(PAT[fam]).map((s) => { const m = s.match(/^([a-z]+)(\d*)$/); return { kind: m[1], r: +(m[2] || 0) }; });
  const face = (kind) => `<rect class="face" x="-1" y="-1" width="2" height="2" fill="#fff"/>${TILE[kind](col)}<rect x="-1" y="-1" width="2" height="2" fill="none" stroke="${INK}" stroke-width="2"/>`;
  // こたえの 4まい ＋ まちがい 4まい（どの しゅるいも かならず まぜる。こたえに いる まいすうは かならず ある）
  const kinds = cells.map((c) => c.kind);
  for (const k of shuffle([fam, 'blank', 'full'])) if (!kinds.includes(k) || kinds.length < 6) kinds.push(k);
  while (kinds.length < 8) kinds.push(one([fam, fam, 'blank', 'full']));
  const ord = [fam, 'blank', 'full'], opts = kinds.sort((a, b) => ord.indexOf(a) - ord.indexOf(b)).map((kind) => ({ kind, pts: SQ, svg: face(kind), r: 0 })); // しゅるいごとに ならべる
  // かたちの え（さかいめの せんは かかない。すきまが みえないように おなじ いろで ふちどる）
  const art = cells.map((c, k) => `<g transform="translate(${CELL[k]}) rotate(${c.r})">${TILE[c.kind](col).replace('/>', ` stroke="${col}" stroke-width="1"/>`)}</g>`).join('');
  const frame = `<rect x="0" y="0" width="4" height="4" fill="none" stroke="${INK}" stroke-width="2.4"/>`;
  return finishQ({
    type: 'tile', name: 'この え', unit: 'まい', size: [4, 4], opts,
    slots: cells.map((c, k) => ({ kind: c.kind, x: CELL[k][0], y: CELL[k][1], r: c.r })),
    hsvg: '<rect x="0" y="0" width="4" height="4"/>',
    ssvg: `<rect x="0" y="0" width="4" height="4" fill="#fff"/>${art}${frame}`,
    done: `<rect x="0" y="0" width="4" height="4" fill="#fff"/>${art}<path d="M2 0V4M0 2H4" stroke="${INK}" stroke-width="1"/>${frame}`,
  });
}

// 3）まるを 4つに わけた カードで つくる（なかの せんが あう ものを 4まい）
const pol = (a, r) => f2(r * Math.cos(a * Math.PI / 180)) + ' ' + f2(r * Math.sin(a * Math.PI / 180));
const ray = (a, r = 2) => `M0 0L${pol(a, r)}`, arc = (r) => `M${r} 0A${r} ${r} 0 0 1 0 ${r}`;
const LINE = {
  b45: ray(45), b30: ray(30) + ray(60), arc1: arc(1), chord: 'M2 0L0 2', web: ray(45) + arc(1),
  none: '', off22: ray(22.5), off67: ray(67.5), x: ray(45) + 'M2 0L0 2', half45: ray(45, 1),
};
// こたえの せん → まちがいの カード（こまかい ちがいは つかわない）
const FAN = {
  b45: ['off22', 'off67', 'chord', 'x', 'half45', 'none', 'b30'],
  b30: ['b45', 'none', 'x', 'chord', 'arc1', 'half45'],
  arc1: ['chord', 'none', 'half45', 'web', 'b45'],
  chord: ['x', 'b45', 'arc1', 'none', 'half45'],
  web: ['b45', 'arc1', 'x', 'chord', 'half45'],
};
const FANPTS = [[0, 0], ...Array.from({ length: 10 }, (_, k) => [2 * Math.cos(k * Math.PI / 18), 2 * Math.sin(k * Math.PI / 18)])];
function makeFan() {
  const good = one(Object.keys(FAN));
  const face = (k) => `<path class="face" d="M0 0L2 0A2 2 0 0 1 0 2Z" fill="#fff"/><path d="M2 0A2 2 0 0 1 0 2" fill="none" stroke="${INK}" stroke-width="2.2"/><path d="M0 2L0 0L2 0${LINE[k]}" fill="none" stroke="${BLUE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  const opts = [...shuffle([0, 90, 180, 270]).map((r) => ({ kind: good, r })), ...shuffle(FAN[good]).slice(0, 4).map((k) => ({ kind: k, r: 90 * rnd(4) }))]
    .map((o) => ({ ...o, pts: FANPTS, svg: face(o.kind) }));
  const lines = [0, 90, 180, 270].map((r) => `<path transform="translate(2 2) rotate(${r})" d="${LINE[good]}" fill="none" stroke="${BLUE}" stroke-width="3" stroke-linecap="round"/>`).join('');
  const art = `<circle cx="2" cy="2" r="2" fill="#fff"/><path d="M0 2H4M2 0V4" stroke="${BLUE}" stroke-width="3"/>${lines}<circle cx="2" cy="2" r="2" fill="none" stroke="${INK}" stroke-width="2.4"/>`;
  return finishQ({
    type: 'fan', name: 'この まる', unit: 'まい', size: [4, 4], opts: shuffle(opts),
    slots: [0, 90, 180, 270].map((r) => ({ kind: good, x: 2, y: 2, r })),
    hsvg: '<circle cx="2" cy="2" r="2"/>', ssvg: art, done: art,
  });
}

// かんたん：3つから 2つ（まわさない）／ふつう：4つから 2つ（まわして いる ことも）
// むずかしい：4つから 3つ・5つから 2つ・カード 8まいから 4まい（しかく・まる）
function makeList(lv) {
  const used = new Set();
  const cuts = (mode, n) => {
    const out = [];
    for (const T of shuffle(ALL)) { if (out.length === n) break; if (used.has(T.id) || !T.ok[mode].length) continue; const q = makeCut(T, mode); if (q) { used.add(T.id); out.push(q); } }
    return out;
  };
  if (lv !== 'hard') return cuts(lv[0], GAME.PER);
  const c = shuffle([...cuts('h3', 2), ...cuts('h2', 1)]);
  return [c[0], c[1], makeTile(), c[2], makeFan()];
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
const ask = () => (Q.type === 'cut' ? `${Q.name}を つくるには、どの ${Q.need}つを あわせれば いいかな？`
  : Q.type === 'tile' ? 'この えを つくるには、どの 4まいを ならべれば いいかな？' : 'この まるを つくるには、どの 4まいを あわせれば いいかな？');

function title() {
  run++; synth && synth.cancel(); setPhase('title'); show('title');
}
function start(lv) { level = lv; list = makeList(lv); at = 0; $('#dots').innerHTML = '<i></i>'.repeat(list.length); GAME.begin(); show('quiz'); question(); }

// かたちと パーツを つくる（ばしょは layout で きめる）
function build() {
  tg.textContent = ''; cardsG.textContent = ''; pcsG.textContent = ''; tg.classList.remove('filling');
  Q.tgG = sv('g', {}, tg); Q.halo = sv('g', { class: 'halo' }, Q.tgG); Q.sil = sv('g', { class: 'sil' }, Q.tgG);
  Q.halo.innerHTML = Q.hsvg; Q.sil.innerHTML = Q.ssvg;
  Q.left = [...Q.slots];
  Q.opts.forEach((o) => {
    o.card = sv('g', { class: 'card', role: 'button', tabindex: 0, 'aria-label': `${o.i + 1}ばんの かたち` }, cardsG);
    o.rect = sv('rect', { rx: 14 }, o.card);
    o.chkAt = sv('g', {}, o.card); o.chk = sv('g', { class: 'chk' }, o.chkAt); // かどの ちぇっく（ばしょは そとの g、うごきは なかの g）
    sv('circle', { r: 13, fill: '#ff8a00', stroke: '#fff', 'stroke-width': 3 }, o.chk);
    sv('path', { d: 'M-6 0l4 4.5L6.5-5', fill: 'none', stroke: '#fff', 'stroke-width': 3.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, o.chk);
    o.g = sv('g', { class: 'pc' }, pcsG); o.inner = sv('g', {}, o.g); o.inner.innerHTML = o.svg;
    o.bb = bbox(rot(o.pts, o.r)); o.state = 'home'; o.slot = null;
    o.card.classList.toggle('blank', o.kind === 'blank');
    const tap = () => toggle(o);
    o.card.addEventListener('click', tap); o.g.addEventListener('click', tap);
    o.card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });
  });
}

// ならべかた：たては うえに かたち・したに パーツ、よこは ひだりに かたち・みぎに パーツ。
// かたちと パーツは おなじ おおきさで かく（おおきさで くらべられるように）
const GAP = 10, MIN = 64;
function pack(s, BW, BH) {
  const pad = Math.max(.3 * s, 10), items = Q.opts.map((o) => { const b = o.bb; return { o, b, w: Math.max((b[2] - b[0]) * s + pad * 2, MIN), h: Math.max((b[3] - b[1]) * s + pad * 2, MIN) }; });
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
  if (!Q || !Q.tgG) return;
  const W = board.clientWidth, H = board.clientHeight; if (!W || !H) return;
  board.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const land = W > H * 1.25, [tw, th] = Q.size;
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
  Object.assign(Q, { s, tx, ty });
  Q.tgG.setAttribute('transform', `translate(${tx} ${ty}) scale(${s})`);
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
      x += it.w + GAP;
    }
    y += rh + GAP;
  }
  Q.opts.forEach((o) => setT(o, o.state === 'placed' ? dest(o) : { ...o.home, k: sel.has(o) ? 1.07 : 1 }));
}
const dest = (o) => ({ x: Q.tx + o.slot.x * Q.s, y: Q.ty + o.slot.y * Q.s, r: o.slot.r });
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
  const my = ++run; Q = list[at]; sel = new Set(); need = Q.need; hintUsed = false; tried = new Set(); placed = 0;
  setPhase('intro');
  [...$('#dots').children].forEach((d, i) => { d.className = i < at ? 'done' : i === at ? 'now' : ''; });
  $('#dots').setAttribute('aria-label', `${list.length}もんちゅう ${at + 1}もんめ`);
  stage.querySelectorAll('.spk').forEach((e) => e.remove()); $('#win').hidden = true; $('#stamp').classList.remove('on'); tg.classList.remove('glow');
  $('#hintBtn').classList.remove('used', 'wiggle');
  $('#askText').textContent = `どの ${Q.need}${Q.unit}で できる？`; $('#slots').innerHTML = '<i></i>'.repeat(Q.need);
  build(); layout();
  if (tg.animate && !still()) {
    tg.animate([{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.3,1.5,.5,1)' });
    Q.opts.forEach((o, k) => { const a = { duration: 320, delay: 380 + k * 70, fill: 'backwards', easing: 'cubic-bezier(.3,1.6,.5,1)' }; o.card.animate([{ opacity: 0 }, { opacity: 1 }], a); o.inner.animate([{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'none' }], a); });
  }
  say(ask());
  await wait(420 + Q.opts.length * 70); if (my !== run) return;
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
const kinds = (a) => a.map((x) => x.kind).sort().join(',');
function judge() {
  const picks = [...sel];
  if (kinds(picks) === kinds(Q.left)) return correct(picks);
  const key = kinds(picks), again = tried.has(key); tried.add(key); // おなじ くみあわせは もう かぞえない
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
const center = (o) => { const d = dest(o), c = rot([o.cen], d.r)[0]; return [d.x + c[0] * Q.s, d.y + c[1] * Q.s]; };
const take = (o, s) => { o.slot = s; Q.left.splice(Q.left.indexOf(s), 1); };
function placeOne(o) {
  o.state = 'placed'; tg.classList.add('filling');
}

/* ───────── ひんと：せいかいの パーツを 1つ、すーっと はめる（1かいだけ） ───────── */
async function hint() {
  if (phase !== 'answer' || hintUsed) return;
  const my = run; unlock(); hintUsed = true; $('#hintBtn').classList.add('used'); clearWiggle();
  sel.clear(); paintSel(); setPhase('hint');
  const s = one(Q.left), o = one(Q.opts.filter((x) => x.state === 'home' && x.kind === s.kind)); take(o, s);
  say('ひとつ、はめて みるね！'); sfx.glide();
  o.card.classList.add('used'); o.g.classList.add('placed');
  await fly(o, dest(o), { dur: 1500, ease: smooth }); if (my !== run) return;
  placeOne(o); need--; placed++; sfx.pachi(); sparkle(...center(o), 8);
  setPhase('answer'); paintSel();
  await wait(700); if (my !== run || phase !== 'answer') return;
  say(need === 1 ? `のこりの ひと${Q.unit === 'まい' ? 'まい' : 'つ'}は、どれかな？` : `のこりの ${need}${Q.unit}は、どれかな？`);
}

/* ───────── せいかい：えらんだ パーツが ぱちっ ぱちっと はまる ───────── */
async function correct(picks) {
  const my = run; setPhase('wow'); clearWiggle();
  picks.forEach((o) => take(o, Q.left.find((s) => s.kind === o.kind)));
  Q.opts.forEach((o) => { if (o.state === 'home' && !picks.includes(o)) { o.card.classList.add('no'); o.inner.classList.add('ghost'); } });
  for (const o of picks) {
    sfx.whoosh(); o.card.classList.remove('sel'); o.card.classList.add('used'); o.g.classList.add('placed');
    await fly(o, dest(o), { dur: 620, lift: 26 }); if (my !== run) return;
    placeOne(o); sfx.pachi(placed * 3); placed++; sparkle(...center(o), 8);
    [...$('#slots').children].forEach((d, i) => { if (i < placed) d.className = d.className || 'on'; });
  }
  tg.classList.add('glow'); sfx.good(); say('せいかい！'); $('#stamp').classList.add('on'); $('#dots').children[at].className = 'done'; confetti();
  await wait(1300); if (my !== run) return; $('#stamp').classList.remove('on');
  $('#win').hidden = false; say('ぴったり！'); setPhase('good');
}
function next() { if (phase !== 'good') return; setPhase('idle'); sfx.tap(); at++; if (at < list.length) question(); else finish(); }
const mini = (q) => { const [w, h] = q.size; return `<svg viewBox="-.2 -.2 ${w + .4} ${h + .4}">${q.done}</svg>`; };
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
GAME.init({ key: 'awase', say, sound: () => soundOn, again: () => start(level), title, level: () => level });
$('#next').onclick = next;
$('#bad').onclick = () => { clearTimeout(judge.t); closeBad(run); };
const paintSound = () => { $('#sound').classList.toggle('off', !soundOn); $('#sound').setAttribute('aria-pressed', soundOn); };
$('#sound').onclick = () => { soundOn = !soundOn; store.set('awase-sound', soundOn ? 'on' : 'off'); if (!soundOn && synth) synth.cancel(); unlock(); sfx.tap(); paintSound(); };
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
  get Q() { return Q; }, get phase() { return phase; }, get list() { return list; }, get need() { return need; }, makeList, makeCut, makeTile, makeFan, start, hint, finish, ALL,
  go(lv, i = 0) { level = lv; list = makeList(lv); at = i; GAME.begin(); $('#dots').innerHTML = '<i></i>'.repeat(list.length); show('quiz'); return question(); },
  show(q) { list = [q]; at = 0; GAME.begin(); $('#dots').innerHTML = '<i></i>'; show('quiz'); return question(); },
  pick: (i) => toggle(Q.opts[i]),
  answer() { const used = new Set(); for (const s of Q.left) { const o = Q.opts.find((x) => x.state === 'home' && !used.has(x) && x.kind === s.kind); used.add(o); } used.forEach(toggle); },
  wrong() {
    const home = Q.opts.filter((o) => o.state === 'home');
    for (let t = 0; t < 500; t++) { const c = shuffle(home).slice(0, need); if (kinds(c) !== kinds(Q.left)) { c.forEach(toggle); return; } }
  },
};
title();
