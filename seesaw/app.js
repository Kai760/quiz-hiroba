'use strict';
const $ = (s) => document.querySelector(s);
const el = (cls, parent, tag = 'div') => { const e = document.createElement(tag); e.className = cls; parent && parent.append(e); return e; };
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const src = (id) => `img/${id}.webp`;
const nameOf = (id) => ITEMS[id][0];
const flat = (id) => nameOf(id).replace(' ', '');
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* つかえなくても うごく */ } } };

/* ───────── おと ───────── */
let soundOn = store.get('seesaw-sound') !== 'off', ac = null, voice = null;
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
  land: () => { tone(170, 0, .2, { vol: .4, to: 60 }); tone(420, 0, .05, { type: 'triangle', vol: .1, to: 200 }); },
  creak: (up) => tone(up ? 260 : 420, 0, .75, { vol: .05, to: up ? 420 : 250 }),
  stop: () => tone(120, 0, .14, { vol: .25, to: 70 }),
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

/* ───────── しーそー（ぶつりの うごき） ───────── */
const MAX = .27, active = new Set();
let last = 0;
function loop(t) {
  const dt = Math.min(.034, (t - last) / 1000 || .016); last = t;
  for (const s of active) s.step(dt);
  if (active.size) requestAnimationFrame(loop); else last = 0;
}
class Saw {
  constructor(parent, sizeOf, maxN = 1) {
    this.sizeOf = sizeOf; this.maxN = maxN; this.th = 0; this.v = 0; this.sides = [[], []]; this.speed = 1; this.quiet = false;
    this.el = el('saw', parent); this.mound = el('mound', this.el); this.beam = el('beam', this.el); this.foot = el('foot', this.el);
    this.pans = [0, 1].map(() => { const p = el('pan', this.el); const post = el('post', p), plate = el('plate', p); return { el: p, post, plate }; });
    this.chocks = [0, 1].map(() => el('chock', this.el)); this.qm = el('qm', this.el); this.qm.textContent = '？';
    this.tag = el('tag', this.el); this.tag.textContent = 'おなじ おもさ';
  }
  // てで おさえて いる（つりあいの もんだい）。はなすと うごきだす
  hold(on) { this.lock = on; this.el.classList.toggle('lock', on); if (on) { this.th = 0; this.v = 0; this.draw(); } else this.wake(); }
  layout(x, y, w, h) {
    Object.assign(this.el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    const n = this.maxN, we = Math.min(w, (h - 30) / .56, 560);
    const st = this.stack && n > 2, S = Math.min((n > 1 ? .37 : .41) * we, (h - .26 * we - 30) / (st ? 1.25 : .84));
    this.S = S; this.it = st ? S * .62 : n === 1 ? S : n === 2 ? S * .68 : S * .47;
    const panW = Math.max(S * .95, (st ? 2 : n) * this.it); this.panW = panW;
    const L = (we - panW) / 2 - 3, bh = Math.max(9, we * .034), up = L * Math.sin(MAX) + bh / 2 + 5, post = Math.max(6, S * .09), gy = h - Math.max(9, h * .045);
    Object.assign(this, { L, bh, postH: post, cx: w / 2, cy: gy - up, w, h });
    const px = (e, l, t, ww, hh) => Object.assign(e.style, { left: l + 'px', top: t + 'px', width: ww + 'px', height: hh + 'px' });
    px(this.beam, w / 2 - L - 12, this.cy - bh / 2, 2 * L + 24, bh);
    const fw = Math.max(26, up * 1.35); px(this.foot, w / 2 - fw / 2, this.cy - bh * .35, fw, up + bh * .35 + 2);
    const mw = Math.min(w, we + 4); px(this.mound, (w - mw) / 2, gy - h * .035, mw, Math.max(16, h * .085));
    this.chocks.forEach((c, k) => { const ch = gy - this.cy - bh / 2, cw = Math.max(16, S * .22); px(c, w / 2 + (k ? 1 : -1) * L * .8 - cw / 2, this.cy + bh / 2, cw, ch); });
    const qs = Math.max(26, S * .42); px(this.qm, w / 2 - qs / 2, this.cy - bh / 2 - qs - 2, qs, qs); this.qm.style.fontSize = qs * .78 + 'px';
    this.tag.style.left = w / 2 + 'px'; this.tag.style.top = this.cy + bh + 4 + 'px'; this.tag.style.fontSize = Math.max(12, Math.min(18, S * .2)) + 'px';
    for (const p of this.pans) { p.post.style.top = -post - bh / 2 + 'px'; p.post.style.height = post + 'px'; px(p.plate, -panW / 2, -post - bh / 2 - 4, panW, Math.max(8, S * .1)); p.top = -post - bh / 2 - 3; }
    this.sides.flat().forEach((i) => this.sizeItem(i)); this.draw();
  }
  sizeItem(i) { const s = this.it * this.sizeOf(i.id); i.s = s; Object.assign(i.el.style, { width: s + 'px', height: s + 'px', left: -s / 2 + 'px', bottom: -this.pans[i.side].top + 'px' }); }
  slots(side) {
    const a = this.sides[side], g = this.it;
    if (this.stack && this.maxN > 2) { // 2こずつ つみかさねる（したに 2こ、うえに 1〜2こ）
      const lo = Math.min(2, a.length), hi = a.length - 2;
      a.forEach((i, k) => { const top = k >= 2, j = top ? k - 2 : k, m = top ? hi : lo; i.x = (j - (m - 1) / 2) * g * (top ? .98 : 1.02); i.y = top ? g * .8 : 0; });
    } else a.forEach((i, k) => { i.x = (k - (a.length - 1) / 2) * g; i.y = 0; });
  }
  // from:{dx,dy} おいた ばしょからの ずれ。なければ うえから おちてくる
  add(side, id, from) {
    const e = el('it', this.pans[side].el); const im = new Image(); im.src = src(id); im.alt = ''; im.style.cssText = 'width:100%;height:100%;object-fit:contain;object-position:50% 100%'; e.append(im);
    const i = { id, side, el: e, t: 0, landed: false, sq: 0, dx: from ? from.dx : 0, dy: from ? (from.dy > 0 ? from.dy : Math.min(from.dy, -14)) : -(this.h * .55 + 30), T: from ? .34 : .44 };
    this.sides[side].push(i); this.slots(side); this.sizeItem(i); this.wake();
    return new Promise((r) => { i.done = r; });
  }
  remove(id) {
    for (const s of [0, 1]) { const k = this.sides[s].findIndex((i) => i.id === id); if (k >= 0) { this.sides[s][k].el.remove(); this.sides[s].splice(k, 1); this.slots(s); this.still = 0; this.wake(); return s; } }
    return -1;
  }
  clear() { this.sides.flat().forEach((i) => i.el.remove()); this.sides = [[], []]; this.wake(); }
  load(s) { return this.sides[s].reduce((a, i) => a + (i.landed ? weight(i.id) : 0), 0); }
  heavy() { const a = this.load(0), b = this.load(1); return a === b ? -1 : a > b ? 0 : 1; }
  kick(v) { this.v += v; this.wake(); }
  wake() { this.still = 0; if (!active.has(this)) { active.add(this); if (active.size === 1) { last = 0; requestAnimationFrame(loop); } } }
  step(dt) {
    dt *= this.speed;
    for (const i of this.sides.flat()) {
      if (!i.landed) {
        i.t += dt / i.T;
        if (i.t >= 1) { i.landed = true; i.sq = 1; this.v += (i.side ? 1 : -1) * .22; if (!this.quiet) sfx.land(); const r = i.done; i.done = null; r && r(); this.moved = true; }
      } else if (i.sq > 0) i.sq = Math.max(0, i.sq - dt * 3.2);
    }
    const a = this.load(0), b = this.load(1);
    let acc; const tilt = (a || b) && a !== b; // おなじ おもさなら まっすぐに もどる
    if (tilt) { const r = (b - a) / (a + b); acc = Math.sign(r) * (.62 + .55 * Math.abs(r)); } else acc = -this.th * 16;
    this.v += acc * dt; this.v *= Math.exp(-(tilt ? .9 : 3.4) * dt); this.th += this.v * dt;
    if (this.lock) { this.th = 0; this.v = 0; }
    if (Math.abs(this.th) >= MAX) {
      this.th = Math.sign(this.th) * MAX;
      if (this.v * this.th > 0) { if (Math.abs(this.v) > .18) { this.v *= -.24; if (this.moved && !this.quiet) sfx.stop(); this.moved = false; } else this.v = 0; }
    }
    this.draw();
    const calm = Math.abs(this.v) < .004 && this.sides.flat().every((i) => i.landed && !i.sq) && (tilt && !this.lock ? Math.abs(this.th) === MAX : Math.abs(this.th) < .002);
    this.still = calm ? this.still + dt : 0; if (this.still > .2) active.delete(this);
  }
  draw() {
    const c = Math.cos(this.th), s = Math.sin(this.th);
    this.beam.style.transform = `rotate(${this.th}rad)`;
    this.pans.forEach((p, k) => { const d = k ? this.L : -this.L; p.x = this.cx + d * c; p.y = this.cy + d * s; p.el.style.transform = `translate(${p.x}px,${p.y}px)`; });
    for (const i of this.sides.flat()) {
      const t = i.landed ? 1 : i.t, dx = i.dx * (1 - t) ** 2, dy = i.dy > 0 ? i.dy * (1 - t) ** 2 - Math.sin(t * Math.PI) * 50 : i.dy * (1 - t * t), q = i.landed ? Math.sin(i.sq * Math.PI * 2) * i.sq * .16 : 0;
      i.el.style.transform = `translate(${i.x + dx}px,${dy - (i.y || 0)}px) scale(${1 + q},${1 - q})`;
    }
  }
  // とまるまで まつ（つりあって とまらない ときも 3びょうで さきへ）
  settled() { const t0 = Date.now(); return new Promise((r) => { const f = () => (active.has(this) && Math.abs(this.th) < MAX - .001 && Date.now() - t0 < 3000 ? setTimeout(f, 40) : r()); setTimeout(f, 60); }); }
}

/* ───────── もんだいの したく ───────── */
let Q = null, W = {};
const weight = (id) => W[id] ?? ITEMS[id][1];
const LET = 'abcde';
const pairsOf = (n) => { const p = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) p.push([LET[i], LET[j]]); return p; };
// しーそーの くみあわせを つくる。a が いちばん おもい（a > b > c …）
function genStruct(n, S, mode) {
  const L = [...LET.slice(0, n)], w = Object.fromEntries(L.map((l, k) => [l, n - k]));
  for (let t = 0; t < 400; t++) {
    let ps;
    if (mode === 'sort') { // となりどうしは かならず くらべる（でないと じゅんばんが きまらない）
      const chain = L.slice(1).map((l, k) => [L[k], l]), rest = shuffle(pairsOf(n).filter(([x, y]) => LET.indexOf(y) - LET.indexOf(x) > 1));
      ps = [...chain, ...rest.slice(0, S - chain.length)];
    } else ps = shuffle(pairsOf(n)).slice(0, S);
    const seen = new Set(ps.flat()), lost = new Set(ps.map((p) => p[1])), degA = ps.filter((p) => p[0] === 'a').length;
    if (seen.size < n) continue;
    if (mode !== 'sort' && (lost.size < n - 1 || lost.has('a') || (n > 3 && degA > n - 2))) continue; // a だけが まけなし。a と じかに くらべない ものも ある
    return { s: ps.map(([x, y]) => `${x}|${y}`), w };
  }
  return { s: L.slice(1).map((l, k) => `${L[k]}|${l}`), w };
}
// まいかい ちがう もんだいに する（なにが のるか・おもさ・みぎひだり・ならびじゅん）
function prepare(raw, mode) {
  if (raw.bal) return prepareBal(raw.bal);
  const st = raw.gen ? genStruct(raw.gen[0], raw.gen[1], mode === 'pick' ? 'pick' : 'sort') : raw, n = raw.free || Object.keys(st.w).length;
  const L = [...LET.slice(0, n)], w = raw.free ? Object.fromEntries(shuffle(L).map((l, k) => [l, k + 1])) : st.w;
  const themes = Object.keys(THEMES).filter((t) => THEMES[t].length >= n), theme = Math.random() < .3 ? null : themes[rnd(themes.length)];
  const pool = shuffle(theme ? THEMES[theme] : [...new Set(Object.values(THEMES).flat().filter((i) => !/^(ball|gift|car)_/.test(i)))]);
  const id = Object.fromEntries(L.map((l, k) => [l, pool[k]])), q = { mode, w: {} };
  L.forEach((l) => { q.w[id[l]] = w[l]; });
  if (raw.free) q.free = q.ids = shuffle(L.map((l) => id[l]));
  else { q.saws = shuffle(st.s).map((s) => { const x = s.split('|').map((p) => shuffle(p.split(',').map((l) => id[l]))); return rnd(2) ? x : x.reverse(); }); q.ids = shuffle([...new Set(q.saws.flat(2))]); }
  q.order = [...q.ids].sort((a, b) => q.w[b] - q.w[a]); q.answer = mode === 'nth' ? q.order[1] : mode === 'light' ? q.order[q.order.length - 1] : q.order[0];
  q.size = () => 1; // みための おおきさで わからないように、みんな おなじ おおきさ
  return q;
}
// つりあい：うえは「A が a こ ＝ B が b こ」。したの「A が x こ と B が y こ」は どっちが さがる？
function prepareBal([a, b, x, y]) {
  let A, B;
  for (;;) {
    const th = a === b ? ['ball', 'gift'] : BAL_THEMES, t = THEMES[th[rnd(th.length)]], [p, r] = shuffle(t); // おなじ おもさは いろちがいの ものだけ
    const wp = ITEMS[p][1], wr = ITEMS[r][1];
    if (wp != null && wr != null && a !== b) { if (wp === wr) continue; [A, B] = wp > wr ? [p, r] : [r, p]; } else [A, B] = [p, r]; // ほんとうに おもい ほうを すくない ほうに
    break;
  }
  const side = (id, n) => Array(n).fill(id), sw = (d) => (rnd(2) ? d : [d[1], d[0]]);
  const ref = sw([side(A, a), side(B, b)]), qs = sw([side(A, x), side(B, y)]);
  const w = { [A]: b, [B]: a }, L = qs[0].length * w[qs[0][0]], R = qs[1].length * w[qs[1][0]];
  return { mode: 'bal', w, saws: [ref, qs], ids: [A, B], bal: [a, b, x, y], A, B, heavy: L === R ? -1 : L > R ? 0 : 1, answer: A, order: [A, B], size: () => 1 };
}

/* ───────── がめん ───────── */
const show = (id) => { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); $('#good').classList.remove('on'); $('#bad').classList.remove('on'); hand(false); };
let level = 'easy', list = [], at = 0, run = 0, saws = [], phase = 'idle';
const ASKS = {
  pick: ['いちばん おもいのは どれ？', 'いちばん、おもいのは、どれ？'], sort: ['おもい じゅんに ならべてね', 'おもい じゅんに、ならべてね！'],
  nth: ['2ばんめに おもいのは どれ？', 'にばんめに、おもいのは、どれ？'], light: ['いちばん かるいのは どれ？', 'いちばん、かるいのは、どれ？'],
  bal: ['したの しーそーは どうなる？', 'うえの しーそーは、つりあって いるね。したの しーそーは、どうなるかな？'],
};
const ask = () => ASKS[Q ? Q.mode : 'pick'][1];

function title() { run++; synth && synth.cancel(); phase = 'idle'; saws.forEach((s) => active.delete(s)); saws = []; show('title'); titleDemo(); }
let demo = null;
async function titleDemo() {
  const my = run, box = $('#titleSaw'), pairs = [['zou', 'hiyoko'], ['panda', 'usagi'], ['suika', 'ichigo'], ['shinkansen', 'sanrinsha']];
  box.textContent = ''; W = {}; demo = new Saw(box, (i) => (['hiyoko', 'ichigo', 'usagi', 'sanrinsha'].includes(i) ? .66 : 1)); demo.quiet = true; demo.speed = .9;
  const fit = () => demo && demo.layout(0, 0, box.clientWidth, box.clientHeight); fit(); demo.fit = fit;
  for (let k = rnd(4); my === run; k++) {
    const [h, l] = pairs[k % 4], side = rnd(2); demo.clear(); await wait(650); if (my !== run) break;
    await demo.add(side, l); await wait(1500); if (my !== run) break;
    await demo.add(1 - side, h); await wait(3200);
  }
}

// 5もんの うち 2もんは「ならべる」。さいしょの 1もんは「いちばん」で、ならべるは 2〜5もんめの どこかに まざる
const SORTS = 2;
// むずかしい：いちばん（1もんめ）・2ばんめ か いちばん かるい・ならべる・つりあい 2もん
function mixHard() {
  const P = (m, n) => GAME.pick(LEVELS[m].hard, n).map((r) => prepare(r, m));
  return [...P('pick', 1), ...shuffle([...P(rnd(3) ? 'nth' : 'light', 1), ...P('sort', 1), ...P('bal', 2)])];
}
function mix(lv) {
  if (lv === 'hard') return mixHard();
  const pick = GAME.pick(LEVELS.pick[lv], GAME.PER - SORTS).map((r) => prepare(r, 'pick')), sort = GAME.pick(LEVELS.sort[lv], SORTS).map((r) => prepare(r, 'sort'));
  const pos = new Set(shuffle(Array.from({ length: GAME.PER - 1 }, (_, k) => k + 1)).slice(0, SORTS));
  return Array.from({ length: GAME.PER }, (_, k) => (pos.has(k) ? sort : pick).shift());
}
function start(lv) { level = lv; list = mix(lv); at = 0; $('#dots').innerHTML = '<i></i>'.repeat(list.length); list.slice(0, 4).forEach(preload); GAME.begin(); show('quiz'); question(); }
const cache = new Map();
function load(id) { if (!cache.has(id)) { const i = new Image(); i.src = src(id); cache.set(id, i.decode ? i.decode().catch(() => {}) : Promise.resolve()); } return cache.get(id); }
const preload = (q) => Promise.all(q.ids.map(load));

async function question() {
  const my = ++run; Q = list[at]; W = Q.w; phase = 'intro'; hand(false);
  $('#good').classList.remove('on'); $('#ask').textContent = ASKS[Q.mode][0];
  $('#ask').className = Q.mode; if (at && list[at - 1].mode !== Q.mode) { void $('#ask').offsetWidth; $('#ask').classList.add('change'); } // もんだいの しゅるいが かわったら めだたせる
  [...$('#dots').children].forEach((d, i) => { d.className = i < at ? 'done' : i === at ? 'now' : ''; });
  $('#dots').setAttribute('aria-label', `${list.length}もんちゅう ${at + 1}もんめ`);
  saws.forEach((s) => active.delete(s)); saws = []; $('#stage').textContent = ''; $('#tray').textContent = ''; $('#tray').className = '';
  list[at + 1] && preload(list[at + 1]); list[at + 2] && preload(list[at + 2]);
  const defs = Q.free ? [[[], []]] : Q.saws, n = Math.max(...defs.flat().map((p) => p.length), 1);
  saws = defs.map(() => { const s = new Saw($('#stage'), Q.size, n); s.stack = Q.mode === 'bal'; return s; }); arrange();
  if (Q.mode === 'bal') saws[1].hold(true);
  await Promise.race([preload(Q), wait(4000)]); if (my !== run) return;
  say(ask());
  if (Q.free) return weigh();
  await wait(450);
  const fast = [1, 1, 1.1, 1.35, 1.5, 1.6][defs.length];
  for (let k = 0; k < defs.length; k++) { if (my !== run) return; await play(saws[k], defs[k], my, Q.mode === 'bal' ? 1.1 : fast, Q.mode !== 'bal' && k < defs.length - 1); if (Q.mode === 'bal' && !k) { saws[0].el.classList.add('even'); await wait(500); } }
  if (my !== run) return;
  await wait(350); if (my === run) toAnswer();
}
const toAnswer = () => (Q.mode === 'sort' ? sortAnswer() : Q.mode === 'bal' ? balAnswer() : answer());
// ひとつ おく → ゆっくり かたむく → はんたいに おく → おもい ほうへ かたむく
async function play(saw, def, my, speed, hurry) {
  saw.clear(); saw.def = def; saw.speed = speed; saw.busy = true;
  const load = (s) => def[s].reduce((a, i) => a + weight(i), 0), light = load(0) < load(1) ? 0 : 1, first = Math.random() < .75 ? light : 1 - light;
  for (const s of [first, 1 - first]) {
    for (const id of def[s]) { await saw.add(s, id); if (my !== run) return; if (def[s].length > 1) await wait(120); }
    if (!saw.lock) sfx.creak(s === saw.heavy()); if (hurry && s !== first) { await wait(380); break; } await saw.settled(); if (my !== run) return; await wait(260 / speed);
  }
  saw.busy = false;
}
function arrange() {
  const st = $('#stage'), w = st.clientWidth, h = st.clientHeight, n = saws.length; if (!w || !h || !n) return;
  const wide = w / h > 1.15, cols = n === 1 ? 1 : n === 2 ? (wide ? 2 : 1) : n === 3 && w / h > 2.2 ? 3 : 2, rows = Math.ceil(n / cols), cw = w / cols, ch = h / rows, hh = Math.min(ch, cw * 1.12);
  const pad = Q && Q.mode === 'bal' && cols > 1 ? cw * .05 : 0; // つりあいは 2つの しーそーを はなす
  saws.forEach((s, i) => { const r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols); s.layout((i % cols) * cw + (w - inRow * cw) / 2 + pad, r * ch + (ch - hh) / 2, cw - 2 * pad, hh); });
  slots(); layoutSort();
}

/* ───────── こたえる（いちばん おもいのは どれ？） ───────── */
function card(id, k, parent) {
  const b = el('card', parent, 'button'); b.dataset.id = id; b.style.animationDelay = k * .07 + 's'; b.setAttribute('aria-label', flat(id));
  const im = el('im', b); im.style.backgroundImage = `url(${src(id)})`; const n = Q.ids.length, two = n > 3 || (n === 3 && flat(id).length > 6); el('', b, 'span').textContent = nameOf(id).replace(' ', two ? '\n' : ''); return b;
}
function answer() {
  phase = 'answer'; const t = $('#tray'); t.textContent = ''; t.className = 'n' + Q.ids.length; sfx.ready();
  Q.ids.forEach((id, k) => { const b = card(id, k, t); b.onclick = () => choose(id, b); });
}
function choose(id, b) {
  if (phase !== 'answer' || b.classList.contains('no')) return; // いちど まちがえた ものは かぞえない
  if (Q.w[id] === Q.w[Q.answer]) return correct(id);
  wrong(); choose.last = id; b.classList.add('shake', 'no');
}
function wrong() {
  phase = 'bad'; const my = run; sfx.bad();
  if (GAME.wrong()) { run++; phase = 'over'; hand(false); return; } // 5かいめ：おしまい
  $('#bad').classList.add('on'); say('ざんねん。もういっかい、やってみよう！');
  clearTimeout(wrong.t); wrong.t = setTimeout(() => closeBad(my), 1900);
}
function closeBad(my) {
  if (my !== run || phase !== 'bad') return;
  $('#bad').classList.remove('on'); document.querySelectorAll('.card.shake').forEach((c) => c.classList.remove('shake'));
  phase = 'answer';
  if (Q.mode === 'sort') return sortHint();
  if (Q.mode === 'bal') return balHint();
  if (Q.free) { const e = edges.find((x) => x[1] === choose.last); return e && showPair(e[0], e[1]); }
  hint(choose.last);
}
// えらんだ ものが「かるかった」しーそーを ひからせて もういちど みせる
async function hint(id) {
  const side = (x, i) => x.def.findIndex((p) => p.includes(i)), lost = (x) => { const k = side(x, id); return k >= 0 && x.heavy() === 1 - k; }, won = (x) => { const k = side(x, id); return k >= 0 && x.heavy() === k; };
  const up = Q.w[id] > Q.w[Q.answer], with2 = (x) => side(x, Q.answer) >= 0;
  // いちばん：まけた しーそー。いちばん かるい：かった しーそー。2ばんめ：いちばんなら こたえに かった しーそー、ちがえば まけた しーそー
  const s = (Q.mode === 'light' ? saws.find(won) : Q.mode === 'nth' && up ? saws.find((x) => won(x) && with2(x)) || saws.find(won) : saws.find(lost)) || saws.find((x) => side(x, id) >= 0);
  const my = run; if (!s || s.busy) return;
  s.el.classList.add('hint'); await play(s, s.def, my, 1); await wait(900); s.el.classList.remove('hint');
}
// じぶんで くらべる もんだいの ひんと：2つを のせて みせる
async function showPair(a, b) {
  const s = saws[0], my = run; if (s.busy) return; s.busy = true; s.el.classList.add('hint');
  await play(s, rnd(2) ? [[a], [b]] : [[b], [a]], my, 1); await wait(900); if (my === run) s.el.classList.remove('hint'); s.busy = false;
}
function correct(id) {
  phase = 'good'; hand(false); sfx.good();
  const t = { pick: ['いちばん おもい', 'いちばん、おもい'], nth: ['2ばんめに おもい', 'にばんめに、おもい'], light: ['いちばん かるい', 'いちばん、かるい'] }[Q.mode];
  say(`せいかい！　${flat(id)}が、${t[1]}！`);
  $('#goodImg').src = src(id); $('#goodText').textContent = `${flat(id)}が ${t[0]}！`;
  $('#goodRow').innerHTML = Q.mode === 'pick' ? '' : Q.order.map((i, k) => `<figure class="${i === id ? 'me' : ''}"><img src="${src(i)}" alt=""><b>${k + 1}</b></figure>`).join('');
  $('#good').classList.add('on'); $('#dots').children[at].className = 'done'; confetti();
}
$('#next').onclick = () => { if (phase !== 'good') return; phase = 'idle'; sfx.tap(); at++; if (at < list.length) question(); else finish(); };
function finish() {
  run++; show('end'); if (GAME.finish()) return; // ノーミス：でんしゃの ごほうび
  sfx.fan(); say('ぜんぶ、できた！　すごい、すごい！');
  $('#parade').innerHTML = shuffle([...new Set(list.map((q) => q.answer))]).slice(0, 10).map((i) => `<img src="${src(i)}" alt="">`).join('');
}

/* ───────── つりあい（したの しーそーは どうなる？） ───────── */
// えの かーど：ひだりが さがる・つりあう・みぎが さがる
function balCard(k, parent) {
  const [L, R] = Q.saws[1].map((d) => d[0]), ang = [-14, 0, 14][k], b = el('card bc', parent, 'button'); b.dataset.k = k; b.style.animationDelay = k * .08 + 's';
  const im = (id, x) => `<image href="${src(id)}" x="${x}" y="2" width="34" height="34" preserveAspectRatio="xMidYMax meet"/>`;
  b.innerHTML = `<svg viewBox="0 0 130 74" aria-hidden="true"><path d="M65 46 52 70h26z" fill="#e8352b"/><g transform="rotate(${ang} 65 44)">${im(L, 4)}${im(R, 92)}<rect x="2" y="37" width="126" height="8" rx="4" fill="#d99a52" stroke="#9a5a1c" stroke-width="1.5"/></g></svg>`;
  const lab = k === 1 ? 'つりあう' : `${nameOf(k ? R : L).replace(' ', '\n')}が\nさがる`;
  b.setAttribute('aria-label', lab.replace(/\n/g, '')); el('', b, 'span').textContent = k === 1 ? 'つりあう' : `${flat(k ? R : L)}が\nさがる`;
  return b;
}
function balAnswer() {
  phase = 'answer'; const t = $('#tray'); t.textContent = ''; t.className = 'bal n3'; sfx.ready();
  [0, 1, 2].forEach((k) => { const b = balCard(k, t); b.onclick = () => balChoose(k, b); });
}
const balKey = () => (Q.heavy < 0 ? 1 : Q.heavy ? 2 : 0);
function balChoose(k, b) {
  if (phase !== 'answer' || b.classList.contains('no')) return;
  if (k === balKey()) return balCorrect();
  b.classList.add('shake', 'no'); wrong();
}
// うえの しーそーを ひからせて もういちど みせる
async function balHint() {
  const s = saws[0], my = run; if (!s || s.busy) return;
  s.el.classList.remove('even'); s.el.classList.add('hint'); await play(s, s.def, my, 1); if (my !== run) return; s.el.classList.add('even'); await wait(900); s.el.classList.remove('hint');
}
// こたえ：おさえて いた てを はなす → かたむく（または そのまま）→ せいかい
async function balCorrect() {
  const my = run, s = saws[1]; phase = 'win'; hand(false); sfx.tap();
  document.querySelectorAll('#tray .card').forEach((c) => c.classList.toggle('pick', +c.dataset.k === balKey()));
  await wait(250); s.hold(false); if (Q.heavy >= 0) sfx.creak(true);
  await s.settled(); await wait(Q.heavy < 0 ? 300 : 700); if (my !== run) return;
  if (Q.heavy < 0) s.el.classList.add('even');
  phase = 'good'; sfx.good();
  const [a, b, x, y] = Q.bal, A = flat(Q.A), B = flat(Q.B), H = Q.heavy < 0 ? null : Q.saws[1][Q.heavy][0];
  say(H ? `せいかい！　${flat(H)}の ほうが、おもい！` : `せいかい！　つりあうね！`);
  $('#goodImg').src = src(H || Q.A);
  $('#goodText').textContent = H ? `${flat(H)}の ほうが おもい！` : `${A} ${x}こと ${B} ${y}こは おなじ おもさ！`;
  const row = (id, n) => `<span class="grp">${`<img src="${src(id)}" alt="">`.repeat(n)}</span>`;
  $('#goodRow').innerHTML = `<div class="eqs"><small>うえの しーそー</small><div class="eq">${row(Q.A, a)}<i>＝</i>${row(Q.B, b)}</div></div>`;
  $('#good').classList.add('on'); $('#dots').children[at].className = 'done'; confetti();
}

/* ───────── おもい じゅんに ならべる ───────── */
let sorted = [], sel = null, sdrag = null;
const sRow = () => $('#tray .srow'), sCard = (id) => sRow()?.querySelector(`.card[data-id="${id}"]`);
function sortAnswer() {
  phase = 'answer'; const t = $('#tray'); t.textContent = ''; t.className = 'sort n' + Q.ids.length; sfx.ready(); sel = null;
  do sorted = shuffle(Q.ids); while (sorted.every((id, k) => id === Q.order[k]));
  const bar = el('sbar', t); bar.innerHTML = '<span>おもい</span><i></i><span>かるい</span>';
  const row = el('srow', t);
  sorted.forEach((id, k) => { const b = card(id, k, row); b.onpointerdown = (e) => sDown(e, id); b.onclick = (e) => { if (e.detail === 0) sTap(id); }; });
  const go = el('go', t, 'button'); go.textContent = 'こたえる'; go.onclick = submitSort;
  layoutSort(); hand(false);
}
function layoutSort() {
  const row = sRow(); if (!row) return;
  const n = sorted.length, gap = n > 4 ? 5 : 8, W = row.clientWidth, cw = Math.min(150, (W - gap * (n - 1)) / n), x0 = (W - cw * n - gap * (n - 1)) / 2;
  layoutSort.g = { x0, cw, gap, n };
  sorted.forEach((id, k) => { const c = sCard(id); if (!c) return; c.style.width = cw + 'px'; if (!(sdrag && sdrag.moved && sdrag.id === id)) c.style.left = x0 + k * (cw + gap) + 'px'; });
}
const marked = () => document.querySelectorAll('#tray .card.ok').forEach((c) => c.classList.remove('ok'));
function move(id, to) { const k = sorted.indexOf(id); if (k === to) return; sorted.splice(k, 1); sorted.splice(to, 0, id); marked(); layoutSort(); }
function sTap(id) {
  if (phase !== 'answer') return; sfx.tap();
  if (sel === null) { sel = id; sCard(id).classList.add('sel'); return; }
  const a = sel; sel = null; sCard(a)?.classList.remove('sel'); if (a === id) return;
  const i = sorted.indexOf(a), j = sorted.indexOf(id); [sorted[i], sorted[j]] = [sorted[j], sorted[i]]; marked(); layoutSort();
}
function sDown(e, id) { if (phase !== 'answer' || sdrag) return; e.preventDefault(); sdrag = { id, p: e.pointerId, x: e.clientX, y: e.clientY, l0: parseFloat(sCard(id).style.left) || 0, moved: false }; }
addEventListener('pointermove', (e) => {
  if (!sdrag || e.pointerId !== sdrag.p) return; const c = sCard(sdrag.id); if (!c) return;
  const dx = e.clientX - sdrag.x;
  if (!sdrag.moved) { if (Math.hypot(dx, e.clientY - sdrag.y) < 8) return; sdrag.moved = true; c.classList.add('lift'); if (sel) { sCard(sel)?.classList.remove('sel'); sel = null; } }
  const { x0, cw, gap, n } = layoutSort.g, l = Math.max(x0 - cw * .3, Math.min(x0 + (n - 1) * (cw + gap) + cw * .3, sdrag.l0 + dx)); c.style.left = l + 'px';
  const to = Math.max(0, Math.min(n - 1, Math.round((l - x0) / (cw + gap)))); if (to !== sorted.indexOf(sdrag.id)) { move(sdrag.id, to); tone(500 + to * 60, 0, .06, { vol: .08 }); }
});
function sUp(e) {
  if (!sdrag || e.pointerId !== sdrag.p) return; const d = sdrag; sdrag = null;
  if (!d.moved) { if (e.type === 'pointerup') sTap(d.id); return; }
  sCard(d.id)?.classList.remove('lift'); sfx.tap(); layoutSort();
}
addEventListener('pointerup', sUp); addEventListener('pointercancel', sUp);
function submitSort() {
  if (phase !== 'answer') return; sfx.tap(); if (sel) { sCard(sel)?.classList.remove('sel'); sel = null; }
  const ok = sorted.map((id, k) => id === Q.order[k]);
  if (ok.every(Boolean)) return sortCorrect();
  sorted.forEach((id, k) => sCard(id).classList.add(ok[k] ? 'ok' : 'shake')); wrong();
}
// まちがえて いる となりどうしを、しーそーで もういちど みせる
async function sortHint() {
  const k = sorted.findIndex((id, i) => i < sorted.length - 1 && Q.w[id] < Q.w[sorted[i + 1]]); if (k < 0) return;
  const light = sorted[k], heavy = sorted[k + 1], my = run;
  if (Q.free) return showPair(heavy, light);
  const a = Q.order.indexOf(heavy), b = Q.order.indexOf(light);
  for (let j = a; j < b && j < a + 3; j++) {
    const s = saws.find((x) => x.def.flat().includes(Q.order[j]) && x.def.flat().includes(Q.order[j + 1])); if (!s || s.busy) continue;
    s.el.classList.add('hint'); await play(s, s.def, my, 1); await wait(700); s.el.classList.remove('hint'); if (my !== run || phase !== 'answer') return;
  }
}
async function sortCorrect() {
  const my = run; phase = 'win'; hand(false);
  for (let k = 0; k < sorted.length; k++) {
    const c = sCard(sorted[k]); if (!c) break; const n = el('rk', c); n.textContent = k + 1; c.classList.add('ok', 'hop'); tone(523 * 2 ** (k * 2 / 12), 0, .18, { type: 'triangle', vol: .18 }); await wait(330); if (my !== run) return;
  }
  await wait(350); if (my !== run) return;
  phase = 'good'; sfx.good(); say('せいかい！　おもい じゅんに、ならんだね！');
  $('#goodImg').src = src(Q.order[0]); $('#goodText').textContent = 'おもい じゅんに ならんだ！';
  $('#goodRow').innerHTML = Q.order.map((id, k) => `<figure><img src="${src(id)}" alt=""><b>${k + 1}</b></figure>`).join('');
  $('#good').classList.add('on'); $('#dots').children[at].className = 'done'; confetti();
}

/* ───────── じぶんで のせて くらべる ───────── */
let edges = [], cmpT = 0, drag = null, handT = 0;
function weigh() {
  phase = 'weigh'; edges = []; const t = $('#tray'); t.textContent = ''; t.className = 'n' + Q.ids.length; saws[0].speed = 1.1;
  Q.ids.forEach((id, k) => { const b = card(id, k, t); b.classList.add('mv'); b.onpointerdown = (e) => grab(e, id); b.onclick = (e) => { if (e.detail === 0) tapMove(id); }; });
  slots(); hand(true);
}
function slots() {
  document.querySelectorAll('.slot').forEach((e) => e.remove()); if (!Q || !Q.free || phase !== 'weigh' || !saws[0]) return;
  const s = saws[0]; [0, 1].forEach((k) => { if (s.sides[k].length) return; const e = el('slot', s.pans[k].el), d = s.S * .8; Object.assign(e.style, { width: d + 'px', height: d + 'px', left: -d / 2 + 'px', top: s.pans[k].top - d - 4 + 'px' }); });
}
const trayCard = (id) => document.querySelector(`.card.mv[data-id="${id}"]`);
function refresh() {
  const on = saws[0].sides.flat().map((i) => i.id); document.querySelectorAll('.card.mv').forEach((c) => { c.classList.toggle('out', on.includes(c.dataset.id) || (drag && drag.moved && drag.id === c.dataset.id)); c.classList.remove('wig'); });
  slots(); clearTimeout(cmpT);
}
// わかった ことを ぜんぶ つなげる（a > b, b > c なら a > c）
function above() {
  const r = new Map(Q.ids.map((i) => [i, new Set()])); for (const [a, c] of edges) r.get(a).add(c);
  for (let ch = true; ch;) { ch = false; for (const [, s] of r) for (const c of [...s]) for (const d of r.get(c)) if (!s.has(d)) { s.add(d); ch = true; } }
  return r;
}
const solved = (r) => (Q.mode === 'sort' ? Q.order.every((x, k) => !k || r.get(Q.order[k - 1]).has(x)) : Q.ids.some((i) => r.get(i).size === Q.ids.length - 1));
// のせた ものが おりた ときに すぐ きろくする（すぐ のせかえても みた ことは わすれない）
function check() {
  const s = saws[0]; if (phase !== 'weigh' || !s.sides[0].length || !s.sides[1].length || s.sides.flat().some((i) => !i.landed)) return;
  const a = s.sides[0][0].id, b = s.sides[1][0].id, e = weight(a) > weight(b) ? [a, b] : [b, a];
  if (!edges.some((x) => x[0] === e[0] && x[1] === e[1])) edges.push(e);
  const r = above(), my = run;
  if (solved(r)) {
    phase = 'wait'; hand(false); clearTimeout(cmpT);
    (async () => { await s.settled(); await wait(700); if (my === run && phase === 'wait') { say(ask()); toAnswer(); } })();
    return;
  }
  // まだ わからない ものを ゆらして おしえる
  clearTimeout(cmpT); cmpT = setTimeout(() => {
    if (phase !== 'weigh') return;
    const open = Q.mode === 'sort' ? new Set(Q.ids.filter((x) => Q.ids.some((y) => y !== x && !r.get(x).has(y) && !r.get(y).has(x)))) : new Set(Q.ids.filter((x) => !edges.some((e) => e[1] === x)));
    document.querySelectorAll('.card.mv:not(.out)').forEach((c) => c.classList.toggle('wig', open.has(c.dataset.id)));
  }, 1300);
}
function place(id, side, from) {
  const s = saws[0]; s.remove(id); s.sides[side].map((i) => i.id).forEach((o) => s.remove(o)); s.add(side, id, from).then(() => { sfx.creak(s.heavy() === side); check(); }); refresh();
}
function tapMove(id) {
  const s = saws[0], on = s.sides.flat().find((i) => i.id === id); sfx.tap(); hand(false); if (on) { s.remove(id); return refresh(); }
  let side = s.sides[0].length ? (s.sides[1].length ? 1 - Math.max(0, s.heavy()) : 1) : 0;
  const r = trayCard(id).querySelector('.im').getBoundingClientRect(); place(id, side, offset(side, r.left + r.width / 2, r.bottom));
}
function offset(side, x, y) { const s = saws[0], r = s.el.getBoundingClientRect(), p = s.pans[side]; return { dx: x - r.left - p.x, dy: y - r.top - p.y - p.top, }; }
function grab(e, id) {
  if (phase !== 'weigh' || drag) return; e.preventDefault(); hand(false);
  const s = saws[0], size = s.S * Q.size(id); drag = { id, p: e.pointerId, x: e.clientX, y: e.clientY, moved: false, size, g: null };
}
addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.p) return;
  if (!drag.moved) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
    drag.moved = true; drag.g = el('ghost', document.body); Object.assign(drag.g.style, { width: drag.size + 'px', height: drag.size + 'px', backgroundImage: `url(${src(drag.id)})` }); saws[0].remove(drag.id); refresh();
  }
  drag.g.style.transform = `translate(${e.clientX - drag.size / 2}px,${e.clientY - drag.size * .78}px) rotate(-3deg)`;
});
function drop(e) {
  if (!drag || e.pointerId !== drag.p) return; const d = drag; drag = null; if (d.g) d.g.remove(); if (phase !== 'weigh') return;
  if (!d.moved) { if (e.type === 'pointerup') tapMove(d.id); return; }
  const r = $('#stage').getBoundingClientRect(), side = e.clientX < r.left + r.width / 2 ? 0 : 1, ok = e.type === 'pointerup' && e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY - d.size * .2 < r.bottom;
  if (ok) place(d.id, side, offset(side, e.clientX, e.clientY + d.size * .22)); else refresh();
}
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
$('#stage').addEventListener('pointerdown', (e) => {
  const s = saws.find((x) => { const r = x.el.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }); if (!s) return;
  if (phase === 'weigh') { const r = s.el.getBoundingClientRect(), k = e.clientX < r.left + r.width / 2 ? 0 : 1, i = s.sides[k][0]; if (i) grab(e, i.id); }
  else if (phase === 'answer' && !Q.free && !s.busy) { sfx.tap(); play(s, s.def, run, 1); } // さわると もういちど みられる
});
// ゆびの おてほん
function hand(on) {
  const h = $('#hand'); clearTimeout(handT); h.getAnimations?.().forEach((a) => a.cancel()); h.classList.remove('on'); if (!on) return;
  const my = run; handT = setTimeout(() => {
    if (my !== run || phase !== 'weigh') return; const c = document.querySelector('.card.mv:not(.out)'), s = saws[0]; if (!c || !h.animate) return;
    const a = c.getBoundingClientRect(), r = s.el.getBoundingClientRect(), p = s.pans[0], x0 = a.left + a.width / 2 - 14, y0 = a.top + a.height * .4, x1 = r.left + p.x - 14, y1 = r.top + p.y - s.S * .7; h.classList.add('on');
    h.animate([{ transform: `translate(${x0}px,${y0}px) scale(1.15)`, opacity: 0 }, { transform: `translate(${x0}px,${y0}px) scale(.95)`, opacity: 1, offset: .2 }, { transform: `translate(${x1}px,${y1}px) scale(.95)`, opacity: 1, offset: .75 }, { transform: `translate(${x1}px,${y1}px) scale(1.15)`, opacity: 0 }], { duration: 1900, iterations: Infinity, easing: 'ease-in-out' });
  }, 900);
}

/* ───────── かみふぶき ───────── */
function confetti() {
  const c = $('#confetti'), x = c.getContext('2d'), w = (c.width = c.clientWidth), h = (c.height = c.clientHeight), col = ['#f0382e', '#ffb400', '#35b34a', '#1d8ce8', '#f0388a', '#a044d8'];
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const ps = Array.from({ length: 90 }, (_, i) => ({ x: w / 2 + (Math.random() - .5) * 60, y: h * .42, a: (Math.random() - .5) * 900, b: -Math.random() * 900 - 150, r: Math.random() * 6, s: 6 + Math.random() * 8, c: col[i % 6] })); let t0 = 0;
  (function f(t) { const dt = Math.min(.03, (t - t0) / 1000 || .016); t0 = t; x.clearRect(0, 0, w, h); if (phase !== 'good') return; let live = false;
    for (const p of ps) { p.b += 1100 * dt; p.a *= .985; p.x += p.a * dt; p.y += Math.min(p.b, 330) * dt; p.r += dt * 6; if (p.y < h + 20) live = true; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.sin(p.r * 1.7)); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); x.restore(); }
    if (live) requestAnimationFrame(f); })(0);
}

/* ───────── ぼたん ───────── */
document.querySelectorAll('.lv').forEach((b) => { b.onclick = () => { unlock(); sfx.tap(); start(b.dataset.lv); }; });
$('#home').onclick = () => { sfx.tap(); title(); };
$('#toTitle').onclick = () => { sfx.tap(); title(); };
$('#again').onclick = () => { sfx.tap(); start(level); };
GAME.init({ key: 'seesaw', say, sound: () => soundOn, again: () => start(level), title, level: () => level });
$('#ask').onclick = () => { unlock(); say(ask()); };
$('#bad').onclick = () => { clearTimeout(wrong.t); closeBad(run); };
const paintSound = () => { $('#sound').classList.toggle('off', !soundOn); $('#sound').setAttribute('aria-pressed', soundOn); };
$('#sound').onclick = () => { soundOn = !soundOn; store.set('seesaw-sound', soundOn ? 'on' : 'off'); if (!soundOn && synth) synth.cancel(); unlock(); sfx.tap(); paintSound(); };
paintSound();
addEventListener('pointerdown', unlock, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { synth && synth.cancel(); ac && ac.suspend(); } else ac && ac.resume(); });
new ResizeObserver(() => { arrange(); demo && demo.fit && $('#title').classList.contains('on') && demo.fit(); }).observe($('#stage'));
addEventListener('resize', () => { arrange(); demo && demo.fit && $('#title').classList.contains('on') && demo.fit(); });
window.__t = { get Q() { return Q; }, get phase() { return phase; }, get list() { return list; }, get sorted() { return sorted; }, get edges() { return edges; }, start(m, lv, i = 0) { start(lv); if (m) list[i] = prepare(shuffle(LEVELS[m][lv])[0], m); at = i; question(); }, submitSort, sortAnswer };
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
title();
