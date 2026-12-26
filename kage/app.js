import { World, loadItem, shadowOnly, noCast, angle, sunDir } from './world.js';
import { ITEMS, POSES, LEVELS, PLAY } from './data.js';

const $ = (s) => document.querySelector(s);
const el = (cls, parent, tag = 'div') => { const e = document.createElement(tag); e.className = cls; parent && parent.append(e); return e; };
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const nameOf = (id) => ITEMS[id].n, isDoll = (id) => id === 'boy' || id === 'girl';
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* つかえなくても うごく */ } } };

/* ───────── おと ───────── */
let soundOn = store.get('kage-sound') !== 'off', ac = null, voice = null;
function unlock() { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); } if (ac && ac.state !== 'running') ac.resume(); }
function tone(f0, t, d, { type = 'sine', vol = .2, to = f0 } = {}) {
  if (!ac || !soundOn) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + .012); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d + .03);
}
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047];
const sfx = {
  tap: () => tone(620, 0, .09, { vol: .12, to: 880 }), hop: () => { tone(260, 0, .18, { vol: .22, to: 620 }); tone(300, .42, .16, { vol: .16, to: 660 }); },
  ready: () => [523, 659, 784].forEach((f, i) => tone(f, i * .07, .16, { vol: .11 })), shine: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .09, .5, { vol: .08 })),
  good: () => { tone(988, 0, .28, { vol: .22 }); tone(784, .2, .55, { vol: .22 }); [523, 659, 784, 1047].forEach((f, i) => tone(f, .7 + i * .1, i === 3 ? .6 : .15, { type: 'triangle', vol: .22 })); },
  bad: () => { tone(330, 0, .22, { type: 'triangle', vol: .2, to: 300 }); tone(262, .24, .45, { type: 'triangle', vol: .2, to: 196 }); },
  fan: () => [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * .14, i === 7 ? .9 : .16, { type: 'triangle', vol: .22 })),
  sun: (k) => tone(SCALE[k], 0, .22, { type: 'triangle', vol: .09 }), whoosh: () => tone(300, 0, .5, { vol: .08, to: 900 }),
};
const synth = window.speechSynthesis, pickVoice = () => { const v = synth.getVoices().filter((x) => /^ja/i.test(x.lang)); voice = v.find((x) => /kyoko|o-?ren|nanami|google/i.test(x.name)) || v[0] || null; };
if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); }
function say(text) { if (!synth || !soundOn) return; synth.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/ /g, '、')); u.lang = 'ja-JP'; if (voice) u.voice = voice; u.rate = .95; u.pitch = 1.25; synth.speak(u); }

/* ───────── がめん ───────── */
const canvas = $('#world'); let world = null;
try { world = new World(canvas); } catch (e) { console.error(e); $('#nogl').hidden = false; }
const show = (id) => { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); $('#bad').classList.remove('on'); $('#stamp').classList.remove('on'); hand(false); };
function mount(sel) { const box = $(sel); box.prepend(canvas); world.off = false; world.resize(box.clientWidth, box.clientHeight); }
const sky = document.body.style; world && (world.onMood = (w) => sky.setProperty('--warm', w.toFixed(3)));
let level = 'easy', list = [], at = 0, run = 0, phase = 'idle', Q = null, home = null, overlay = [];
const F = (v) => world.build(v);
const reset = () => { world.stop(); world.tick = null; world.happy(false); world.big = 1; world.setWall(false); world.signs.visible = false; overlay.forEach((o) => o.e.remove()); overlay = []; $('#eye').hidden = true; };
const overlayAt = (e, p) => { overlay.push({ e, p }); $('#stage').append(e); placeOverlay(); };
const placeOverlay = () => { for (const o of overlay) { const [x, y] = world.project(o.p); o.e.style.transform = `translate(${x}px,${y}px)`; } };
if (world) world.onFrame = placeOverlay;

/* ───────── たいとる ───────── */
async function title() {
  const my = ++run; synth && synth.cancel(); phase = 'title'; reset(); show('title'); mount('#titleStage');
  const g = F([{ id: 'boy', x: -.75, pose: 'banzai' }, { id: 'girl', x: .75, pose: 'koshi' }]); world.setMain(g); world.setShade(1); world.showSun(true); world.happy(true); world.big = 1.25; home = () => world.fit(world.dome(), 0, 17, world.aspect, 20, .02); world.look(home());
  let a = 25; const dance = ['banzai', 'daiji', 'hikouki', 'yoko', 'tsuru', 'muscle', 'manji', 'shee', 'kick', 'saru', 'yoko~', 'manji~', 'kick~'];
  world.tick = (dt) => { if (drag || phase !== 'title') return; a += dt * 17; const k = (a % 280); const t = k < 140 ? k : 280 - k; const e = 20 + t; world.setSun(e <= 90 ? [-75, e] : [105, 180 - e]); };
  while (my === run) { await wait(1100); if (my !== run) return; g.children.forEach((t) => { if (Math.random() < .8) world.pose(t, dance[rnd(dance.length)]); }); if (Math.random() < .25) world.hop(g.children[rnd(2)], 1, .5); }
}

/* ───────── もんだいの したく ───────── */
const ASK = { kage: 'かげは どれかな？', pose: 'かげは どれかな？', dare: 'だれの かげかな？', doko: 'おひさまは どこかな？', awase: 'きいろに ぴったり あわせよう！', hen: 'かげが へんなのは どれ？', nagai: 'かげが いちばん ながいのは？', tsugi: 'つぎの かげは どれかな？', asa: 'あさの かげは どれかな？', yuu: 'ゆうがたの かげは どれ？', top: 'うえから みた かげは どれ？' };
const VOICE = { awase: 'おひさまを うごかして、きいろに ぴったり あわせよう！', asa: 'あさの かげは どれかな？ おひさまは ひがしから でてくるよ', yuu: 'ゆうがたの かげは どれかな？ おひさまは にしに しずむよ' };
function prepare(raw) {
  const q = { ...raw }, s = raw.fix || raw.t === 'jikan' || rnd(2) ? 1 : -1, m = ([a, e]) => [a * s, e]; q.id = raw.o;
  for (const k of ['sun', 'start']) if (raw[k]) q[k] = m(raw[k]); for (const k of ['set', 'track']) if (raw[k]) q[k] = raw[k].map(m);
  if (raw.t === 'jikan') q.sun = raw.when === 'asa' ? [-90, 15] : [90, 15];
  if (raw.t === 'tsugi') { q.wrongSun = raw.wrong.map(m); q.sun = q.track.at(-1); }
  q.ask = q.top ? ASK.top : q.t === 'jikan' ? ASK[q.when] : ASK[q.t]; q.voice = VOICE[q.when || q.t] || q.ask;
  if (q.things) { const n = q.things.length, o = shuffle(q.things.map((_, i) => i)), gap = n > 3 ? 1.75 : 2.15; q.things = o.map((i, k) => ({ ...raw.things[i], x: (k - (n - 1) / 2) * gap, z: k % 2 ? .35 : 0 })); q.ans = o.indexOf(raw.bad ?? raw.ans); if (raw.t === 'hen' && raw.how !== 'pose') q.ans = rnd(n); }
  q.need = [...new Set([raw.o, ...(raw.t === 'dare' ? raw.wrong : []), ...(raw.things || []).map((t) => t.id)].filter(Boolean))];
  return q;
}
const preload = (q) => Promise.all(q.need.map(loadItem));
function start(lv) { level = lv; list = GAME.pick(shuffle(LEVELS[lv])).map(prepare); at = 0; $('#dots').innerHTML = '<i></i>'.repeat(list.length); GAME.begin(); show('quiz'); question(); }
// まちがいの おひさま
// ま うしろの かげは からだに かくれるので すこし ななめに する
const wrongs = (q) => wrongs0(q).map(([a, e]) => { const n = ((a + 540) % 360) - 180; return Math.abs(n) > 165 && !q.top && q.t !== 'tsugi' ? [n < 0 ? -148 : 148, Math.min(e, 36)] : [a, e]; });
function wrongs0(q) {
  const [a, e] = q.sun; if (q.t === 'tsugi') return q.wrongSun; if (q.t === 'jikan') return [[-q.sun[0], 15], [90, 90]]; if (q.set) return q.set;
  if (q.by === 'len') return [[a, 17], [a, 45], [a, 90]].filter((s) => s[1] !== e); if (q.by === 'both') return [[a + 180, e], [a, q.el2], [a + 180, q.el2]];
  const side = a === 0 ? (rnd(2) ? 90 : -90) : rnd(2) ? 0 : 180; return q.n === 3 ? [[a + 180, e], [side, e]] : [[a + 180, e], [a + 90, e], [a - 90, e]];
}

async function question() {
  const my = ++run; Q = list[at]; phase = 'intro'; hand(false); $('#stamp').classList.remove('on'); reset(); mount('#stage');
  [...$('#dots').children].forEach((d, i) => { d.className = i < at ? 'done' : i === at ? 'now' : ''; }); $('#dots').setAttribute('aria-label', `${list.length}もんちゅう ${at + 1}もんめ`);
  const tray = $('#tray'); tray.className = ''; tray.textContent = ''; $('#ask').textContent = Q.ask; list.slice(at + 1, at + 3).forEach((q) => preload(q).catch(() => {}));
  const slow = setTimeout(() => $('#stage').classList.add('load'), 350);
  for (let k = 0; ; k++) { try { await preload(Q); break; } catch (e) { if (my !== run) return; if (k > 3) { $('#stage').classList.remove('load'); clearTimeout(slow); list.splice(at, 1); $('#dots').lastChild.remove(); return at < list.length ? question() : finish(); } await wait(900); } }
  clearTimeout(slow); $('#stage').classList.remove('load'); if (my !== run) return;
  const q = Q, me = { id: q.o, pose: q.pose }; world.setWall(!!q.wall); world.setShade(0); let g, pts;
  if (q.things) { g = F(q.things); } else g = F([me]);
  q.vis = g.children[0];
  if (q.t === 'dare') { shadowOnly(g.children[0]); world.setShade(1); }
  if (q.t === 'doko') world.setShade(1);
  if (q.t === 'hen') { const t = g.children[q.ans], sp = q.things[q.ans]; noCast(t); if (q.how !== 'none') { const b = F([{ ...sp, pose: q.how === 'pose' ? q.to : sp.pose }]).children[0]; shadowOnly(b); if (q.how === 'dir') { const w = world.skew(b, [q.sun[0] + (q.off || 100) * (Math.sin(q.sun[0] * Math.PI / 180) > 0 ? -1 : 1), q.sun[1]], q.sun); w.isGhost = true; g.add(w); } else g.add(b); } world.setShade(1); }
  world.setMain(g); world.setSun(q.t === 'awase' ? q.start : q.sun); world.showSun(!['doko', 'jikan'].includes(q.t)); world.ring.visible = true; if (q.t === 'jikan') { world.signs.visible = true; world.mood(45); world.key.shadow.intensity = 0; }
  // かめら
  home = () => {
    const suns = q.t === 'doko' ? [q.sun, ...q.set] : q.t === 'tsugi' ? q.track : [q.sun]; pts = world.points(g, q.sun, { cap: q.t === 'dare' || q.t === 'hen' || q.t === 'doko' || q.t === 'jikan' || phase === 'wow' ? 6.4 : 2.6 }); suns.forEach((s) => pts.push(...world.points({ updateMatrixWorld() {}, traverse() {} }, null, { sun: s })));
    if (q.t === 'awase') pts = [...world.dome(), ...pts]; if (q.t === 'jikan') pts = world.dome().filter((p) => p.y < 2.4); return world.fit(pts, 0, q.wall ? 15 : q.t === 'awase' && !q.rail ? 32 : 24, world.aspect, 20, .05, q.t === 'awase' || q.t === 'jikan' ? 0 : ['kage', 'pose'].includes(q.t) ? .16 : .09);
  };
  world.look(home()); sfx.whoosh(); say(q.voice);
  if (q.t === 'tsugi') { world.setSun(q.track[0]); world.setShade(1); for (const s of q.track.slice(1, -1)) { await wait(1000); if (my !== run) return; sfx.sun(Math.round(s[1] / 9)); await world.moveSun(s, 1.1); if (my !== run) return; } await wait(900); if (my !== run) return; await world.fade(0, .4); await world.moveSun(q.sun, 1.1); if (my !== run) return; say(q.voice); }
  else await wait(450); if (my !== run) return; answer();
}

/* ───────── こたえる ───────── */
function answer() {
  const q = Q, my = run, tray = $('#tray'); phase = 'answer'; sfx.ready(); tray.textContent = '';
  if (q.t === 'awase') { world.target([{ id: q.o, pose: q.pose }], q.sun); world.setShade(1); tray.className = 'tip'; tray.innerHTML = '<p><b>おひさま</b>を ゆびで うごかしてね</p>'; phase = 'awase'; hand(true); return; }
  if (q.t === 'hen' || q.t === 'nagai') { tray.className = 'tip'; tray.innerHTML = `<p>${q.t === 'hen' ? 'へんなもの' : 'ながいもの'}を <b>たっち</b> してね</p>`; q.things.forEach((s, i) => { const b = el('spot', null, 'button'); b.setAttribute('aria-label', nameOf(s.id)); const t = world.main.children[i], h = world.points({ updateMatrixWorld() {}, traverse: (f) => t.traverse(f) }, null).reduce((m, p) => Math.max(m, p.y), 0); b.onclick = () => choose(i, b); overlayAt(b, sunDir([0, 90]).multiplyScalar(h * .5).add(t.position)); }); sizeSpots(); return; }
  if (q.t === 'doko') { const c = shuffle([q.sun, ...q.set]); world.candidates(c); tray.className = 'tip'; tray.innerHTML = '<p>おひさまの ばしょを <b>たっち</b> してね</p>'; c.forEach((s) => { const b = el('cand', null, 'button'); b.innerHTML = '<span>？</span>'; b.setAttribute('aria-label', 'ここ'); b.onclick = () => choose(s === q.sun ? 'ok' : s.join(), b); overlayAt(b, world.sunPos(s)); }); return; }
  let ch;
  if (q.t === 'dare') ch = shuffle([q.o, ...q.wrong]).map((id) => ({ id, ok: id === q.o, g: F([{ id }]), bare: 1 }));
  else if (q.t === 'pose') ch = shuffle([q.pose, ...q.wrong]).map((p) => { const g = F([{ id: q.o, pose: p }]); shadowOnly(g.children[0]); return { ok: p === q.pose, g, sun: q.sun, solo: 1 }; });
  else ch = shuffle([q.sun, ...wrongs(q)]).map((s) => ({ ok: s === q.sun, g: F([{ id: q.o, pose: q.pose }]), sun: s }));
  const wide = q.by === 'len' || q.t === 'jikan'; tray.className = (wide ? 'wide' : 'n' + ch.length + (ch.length === 3 && q.t !== 'dare' ? ' two' : '')) + (q.t === 'dare' ? ' bare' : ''); q.ch = ch;
  ch.forEach((c, k) => { const b = el('card', tray, 'button'); b.style.animationDelay = k * .07 + 's'; b.setAttribute('aria-label', c.id ? nameOf(c.id) : `${k + 1}ばん`); c.cv = el('', b, 'canvas'); b.onclick = () => choose(c.ok ? 'ok' : k, b); });
  draw(); $('#eye').hidden = ['dare', 'jikan', 'tsugi'].includes(q.t) || (q.sun[1] > 85);
}
// せんたくしの え（ぜんぶ おなじ かめらで とる）
function draw() {
  const q = Q; if (!q || !q.ch || !q.ch[0].cv.isConnected) return; const w = q.ch[0].cv.clientWidth, h = q.ch[0].cv.clientHeight; if (!w || !h) return;
  const wide = q.by === 'len' || q.t === 'jikan', pitch = q.top ? 89 : q.wall ? 12 : q.t === 'pose' ? 62 : wide ? 16 : 48; 
  if (q.t !== 'dare') {
    const P = q.ch.map((c) => { const all = world.points(c.g, c.sun); return c.solo && !q.wall ? all.slice(all.length / 2) : all; });
    if (wide || q.wall) { const v = world.fit(P.flat(), 0, pitch, w / h, 14, .08); q.ch.forEach((c) => { c.v = v; }); } // おなじ おおきさで、えの まんなかだけ あわせる
    else { const vs = P.map((p) => world.fit(p, 0, pitch, w / h, 14, .08)), size = Math.max(...vs.map((v) => v.size)); q.ch.forEach((c, i) => { c.v = { ...vs[i], size }; }); }
  }
  for (const c of q.ch) world.snap(c.cv, w, h, c.bare ? { group: c.g, sun: [35, 50], shade: 0, bare: 1, view: world.fit(world.points(c.g), 0, 16, w / h, 14, .08) } : { group: c.g, sun: c.sun, view: c.v, wall: !!q.wall, signs: q.t === 'jikan' });
  if (q.t === 'jikan') { world.mood(45); world.key.shadow.intensity = world.shade; }
}
function sizeSpots() { const n = Q.things.length, s = Math.min(150, world.w / n * .92); document.querySelectorAll('.spot').forEach((b) => { b.style.width = s + 'px'; b.style.height = Math.min(190, world.h * .56) + 'px'; }); }
const solved = (v) => v === 'ok' || (Q.things && v === Q.ans);
function choose(v, b) {
  if (phase !== 'answer' || (b && b.classList.contains('no'))) return; if (solved(v)) return correct(b);
  phase = 'bad'; const my = run; b.classList.add('shake', 'no'); sfx.bad();
  if (GAME.wrong()) { run++; phase = 'over'; hand(false); return; } // 5かいめ：おしまい
  $('#bad').classList.add('on'); say('ざんねん。もういっかい、やってみよう！'); clearTimeout(choose.t); choose.t = setTimeout(() => closeBad(my), 1700);
}
async function closeBad(my) {
  if (my !== run || phase !== 'bad') return; $('#bad').classList.remove('on'); document.querySelectorAll('.shake').forEach((c) => c.classList.remove('shake')); phase = 'answer';
  // ひんと： ひかりの せんを みせる
  if (Q.t === 'hen') return; if (Q.t === 'jikan' && !world.sunG.visible) { world.showSun(true); world.mood(15); world.key.shadow.intensity = 0; sfx.shine(); } sfx.shine(); await world.showRays();
}
const EXPLAIN = (q) => q.t === 'dare' ? `${nameOf(q.o)}の かげ！` : q.t === 'doko' ? 'かげの はんたいに いるよ！' : q.t === 'awase' ? 'ぴったり！' : q.t === 'nagai' ? 'せが たかいと かげも ながい！' : q.t === 'hen' ? (q.how === 'none' ? 'かげが なかったね！' : q.how === 'pose' ? 'ぽーずが ちがったね！' : 'むきが ちがったね！') : q.t === 'jikan' ? (q.when === 'asa' ? 'あさは にしに ながーい！' : 'ゆうがたは ひがしに ながーい！') : q.t === 'pose' ? 'おなじ ぽーずだね！' : q.sun[1] > 80 ? 'まうえだと かげが かくれちゃう！' : q.sun[1] < 25 ? 'ひくいと かげが ながーい！' : q.wall ? 'かべにも かげが うつるよ！' : 'おひさまの はんたいに できるよ！';

async function correct(b) {
  const q = Q, my = run; phase = 'wow'; hand(false); $('#eye').hidden = true; b && b.classList.add('ok'); document.querySelectorAll('.card:not(.ok)').forEach((c) => c.classList.add('out')); overlay.forEach((o) => { if (o.e !== b) o.e.classList.add('out'); });
  sfx.good(); $('#dots').children[at].className = 'done'; const text = EXPLAIN(q); say('せいかい！　' + text); world.happy(true); $('#stamp').classList.add('on'); confetti(); world.clearRays(); world.clearTarget(); const home0 = home(); world.look(home0, .4);
  await wait(1150); if (my !== run) return; $('#stamp').classList.remove('on'); overlay.forEach((o) => o.e.remove()); overlay = []; world.clearCands();
  if (q.t === 'doko' || q.t === 'jikan') { world.showSun(true); world.setSun(q.sun); world.setShade(world.shade); sfx.shine(); }
  if (q.t === 'dare' || q.t === 'hen') { const g = F(q.things || [{ id: q.o, pose: q.pose }]); world.setMain(g); world.setShade(1); world.setSun(q.sun); if (q.t === 'dare') g.children[0].scale.setScalar(.01), world.tween(.5, (t) => { g.children[0].scale.setScalar(Math.max(.01, t)); world.touch(); }, (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2); }
  if (world.shade < 1) { await world.showRays(); if (my !== run) return; sfx.shine(); await world.fade(1, .7); } else await wait(500);
  if (my !== run) return; dance(q.ans != null && q.things ? world.main.children[q.ans] : world.main.children[0]); await wait(700); if (my !== run) return; world.clearRays();
  const tray = $('#tray'); tray.className = 'win'; tray.textContent = ''; const p = el('', tray, 'p'); p.textContent = text; const n = el('next', tray, 'button'); n.innerHTML = 'つぎへ<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>'; n.onclick = next;
  // おひさまを うごかして あそべる
  phase = 'good'; home = () => world.fit(world.dome(), 0, q.wall ? 18 : 26, world.aspect, 20, .02); world.resize($('#stage').clientWidth, $('#stage').clientHeight); await world.look(home(), .7); if (my === run && phase === 'good') hand(true);
}
function dance(t) { if (!t || !t.inner) return; sfx.hop(); world.hop(t, 2); if (t.doll) { const p = t.spec.pose; setTimeout(() => { if (phase === 'good') world.pose(t, 'banzai', .3); }, 1200); setTimeout(() => { if (phase === 'good') world.pose(t, p || 'koshi', .4); }, 2000); } }
function next() { if (phase !== 'good') return; phase = 'idle'; sfx.tap(); at++; if (at < list.length) question(); else finish(); }
function finish() {
  run++; reset(); world.off = true; phase = 'end'; show('end'); if (GAME.finish()) return; // ノーミス：でんしゃの ごほうび
  sfx.fan(); say('ぜんぶ、できた！　すごい、すごい！');
  $('#parade').innerHTML = shuffle([...new Set(list.flatMap((q) => q.need))]).slice(0, 10).map((i) => `<div><img src="img/${i}.webp" alt=""><img class="sh" src="img/${i}.webp" alt=""></div>`).join('');
}

/* ───────── おひさまから みる ───────── */
async function eye() {
  if (phase !== 'answer') return; const my = run; phase = 'eye'; sfx.whoosh(); say('おひさまから みると、こう みえるよ！'); $('#eye').classList.add('on'); world.clearRays();
  const s = Q.sun, v = world.fit(world.points(world.main), 180 - s[0], s[1], world.aspect, 7, .25); world.showSun(false); world.wallG.visible = !!Q.wall && Math.cos(s[0] * Math.PI / 180) < 0; await world.look(v, 1.1); await wait(2200); if (my !== run) return; await world.look(home(), .9); if (my !== run) return;
  world.showSun(Q.t !== 'doko'); $('#eye').classList.remove('on'); phase = 'answer';
}
$('#eye').onclick = eye;

/* ───────── じゆうに あそぶ ───────── */
async function play() {
  run++; phase = 'play'; show('play'); reset(); mount('#playStage'); home = () => world.fit(world.dome(), 0, 26, world.aspect, 20, .02);
  const box = $('#items'); if (!box.children.length) PLAY.forEach((id) => { const b = el('', box, 'button'); b.setAttribute('aria-label', nameOf(id)); b.innerHTML = `<img src="img/${id}.webp" alt="" loading="lazy">`; b.onclick = () => { sfx.tap(); put(id, b); }; });
  world.setShade(1); world.showSun(true); world.happy(true); world.setSun([50, 40]); world.look(home()); await put('boy', box.children[0]); say('おひさまを うごかして あそぼう！'); hand(true);
}
async function put(id, b) {
  const my = ++run; document.querySelectorAll('#items .on').forEach((x) => x.classList.remove('on')); b.classList.add('on'); try { await loadItem(id); } catch { return; } if (my !== run || phase !== 'play') return;
  const g = F([{ id, pose: 'koshi' }]); world.setMain(g); world.setSun(world.sun); world.setShade(1); world.hop(g.children[0], 1, .6); say(nameOf(id)); $('#poseBtn').hidden = !isDoll(id);
}
let pk = 0; const order = Object.keys(POSES).filter((k) => k !== 'tatsu');
const nextPose = (t) => { pk = (pk + 1) % order.length; world.pose(t, order[pk] + (rnd(2) ? '~' : ''), .35); };
$('#poseBtn').onclick = () => { sfx.tap(); nextPose(world.main.children[0]); };
$('#wallBtn').onclick = () => { sfx.tap(); hand(false); world.setWall(!world.wall); $('#wallBtn').classList.toggle('on', world.wall); world.touch(); if (world.wall && Math.cos(world.sun[0] * Math.PI / 180) > -.3) world.moveSun([135, 25], .8); };
$('#eyeBtn').onclick = async () => { if (phase !== 'play') return; phase = 'peek'; sfx.whoosh(); const s = world.sun; hand(false); world.showSun(false); await world.look(world.fit(world.points(world.main), 180 - s[0], Math.min(89, s[1]), world.aspect, 7, .25), 1); await wait(2000); if (phase !== 'peek') return; await world.look(home(), .8); if (phase !== 'peek') return; world.showSun(true); phase = 'play'; };

/* ───────── ゆびの そうさ ───────── */
let drag = null, note = -1;
const sunPhase = () => ['awase', 'good', 'play', 'title'].includes(phase);
canvas.addEventListener('pointerdown', (e) => {
  if (drag || !world) return; const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let sun = false, dx = 0, dy = 0;
  if (sunPhase() && world.sunG.visible) { const p = world.project(world.sunPos()), d = Math.hypot(p[0] - x, p[1] - y); sun = d < 78 || (phase === 'awase' && d < 130); if (sun) { dx = p[0] - x; dy = p[1] - y; hand(false); world.sunT && world.tweens.delete(world.sunT); } }
  if (!sun && !['answer', 'good', 'play', 'title', 'awase'].includes(phase)) return; drag = { p: e.pointerId, x, y, x0: x, y0: y, sun, dx, dy, v: { ...world.view }, moved: false }; try { canvas.setPointerCapture(e.pointerId); } catch { /* */ } e.preventDefault();
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.p) return; const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (!drag.moved && Math.hypot(x - drag.x0, y - drag.y0) < 7) return; drag.moved = true;
  if (drag.sun) {
    const X = x + drag.dx, Y = y + drag.dy, s = phase === 'awase' && Q.rail ? world.railPick(X, Y, Q.sun[0]) : world.domePick(X, Y, 10, phase === 'awase' ? Q.sun : null); if (!s) return; world.setSun(s, phase === 'awase' && Q.rail); const n = Math.round(Math.min(90, s[1]) / 9); if (n !== note) { note = n; sfx.sun(n); }
    if (phase === 'awase' && angle(world.sun, Q.sun) < (Q.rail ? 4.5 : 7)) { drag = null; world.moveSun(Q.sun, .2, false); sfx.shine(); correct(); }
  } else { world.camT && world.tweens.delete(world.camT); const v = drag.v; world.view = { ...v, yaw: v.yaw - (x - drag.x0) * .45, pitch: Math.max(4, Math.min(88, v.pitch + (y - drag.y0) * .3)) }; world.touch(); }
});
function up(e) {
  if (!drag || e.pointerId !== drag.p) return; const d = drag; drag = null; note = -1; if (d.moved && !d.sun && phase !== 'play') world.look(home(), .6);
  if (!d.moved && e.type === 'pointerup' && ['answer', 'good', 'play', 'title'].includes(phase)) { const t = world.pick(d.x, d.y); if (t && t.inner && !(phase === 'answer' && Q.things)) { sfx.hop(); world.hop(t, 1, .7); if (t.doll && phase !== 'answer') nextPose(t); } }
}
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
// ゆびの おてほん
let handT = 0;
function hand(on) {
  const h = $('#hand'); clearTimeout(handT); h.getAnimations?.().forEach((a) => a.cancel()); h.classList.remove('on'); if (!on || !world) return; const my = run;
  handT = setTimeout(() => { if (my !== run || !sunPhase() || drag || !h.animate) return; const r = canvas.getBoundingClientRect(), p = world.project(world.sunPos()), s = world.sun, ks = []; for (let i = 0; i <= 6; i++) { const e = s[1] + (s[1] > 45 ? -1 : 1) * i * 5, q = world.project(world.sunPos([s[0], e])); ks.push([r.left + q[0] - 14, r.top + q[1] + 6]); } h.classList.add('on'); const T = (k, c) => `translate(${k[0]}px,${k[1]}px) scale(${c})`; h.animate([{ transform: T(ks[0], 1.2), opacity: 0 }, { transform: T(ks[0], .95), opacity: 1, offset: .2 }, ...ks.slice(1).map((k, i) => ({ transform: T(k, .95), opacity: 1, offset: .25 + i * .1 })), { transform: T(ks[6], 1.2), opacity: 0 }], { duration: 2300, iterations: phase === 'awase' ? Infinity : 3 }).onfinish = () => h.classList.remove('on'); }, 600);
}

/* ───────── かみふぶき ───────── */
function confetti() {
  const c = $('#confetti'), x = c.getContext('2d'), w = (c.width = c.clientWidth), h = (c.height = c.clientHeight), col = ['#f0382e', '#ffb400', '#35b34a', '#1d8ce8', '#f0388a', '#a044d8']; if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const ps = Array.from({ length: 90 }, (_, i) => ({ x: w / 2 + (Math.random() - .5) * 60, y: h * .42, a: (Math.random() - .5) * 900, b: -Math.random() * 900 - 150, r: Math.random() * 6, s: 6 + Math.random() * 8, c: col[i % 6] })), my = run; let t0 = 0;
  (function f(t) { const dt = Math.min(.03, (t - t0) / 1000 || .016); t0 = t; x.clearRect(0, 0, w, h); if (my !== run) return; let live = false;
    for (const p of ps) { p.b += 1100 * dt; p.a *= .985; p.x += p.a * dt; p.y += Math.min(p.b, 330) * dt; p.r += dt * 6; if (p.y < h + 20) live = true; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.sin(p.r * 1.7)); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); x.restore(); }
    if (live) requestAnimationFrame(f); })(0);
}

/* ───────── ぼたん ───────── */
document.querySelectorAll('.lv').forEach((b) => { b.onclick = () => { unlock(); sfx.tap(); b.dataset.lv === 'play' ? play() : start(b.dataset.lv); }; });
document.querySelectorAll('.home').forEach((b) => { b.onclick = () => { sfx.tap(); title(); }; });
$('#again').onclick = () => { sfx.tap(); start(level); };
GAME.init({ key: 'kage', say, sound: () => soundOn, again: () => start(level), title, level: () => level });
$('#ask').onclick = () => { unlock(); Q && say(Q.voice); };
$('#bad').onclick = () => { clearTimeout(choose.t); closeBad(run); };
const paintSound = () => document.querySelectorAll('.sound').forEach((b) => { b.classList.toggle('off', !soundOn); b.setAttribute('aria-pressed', soundOn); });
document.querySelectorAll('.sound').forEach((b) => { b.onclick = () => { soundOn = !soundOn; store.set('kage-sound', soundOn ? 'on' : 'off'); if (!soundOn && synth) synth.cancel(); unlock(); sfx.tap(); paintSound(); }; });
paintSound();
addEventListener('pointerdown', unlock, { passive: true }); addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { synth && synth.cancel(); ac && ac.suspend(); } else { ac && ac.resume(); world && world.touch(); } });
function relayout() { const b = canvas.parentElement; if (!world || !b || !b.clientWidth || !b.clientHeight || (b.clientWidth === world.w && b.clientHeight === world.h)) return; world.resize(b.clientWidth, b.clientHeight); if (home && phase !== 'eye' && phase !== 'peek') world.look(home()); if (phase === 'answer' && Q) { draw(); if (Q.things) sizeSpots(); } }
if (world) { const ro = new ResizeObserver(relayout); ['#titleStage', '#stage', '#playStage'].forEach((s) => ro.observe($(s))); addEventListener('resize', relayout); }
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
if (world) title();
// たしかめよう
window.__k = { world, get Q() { return Q; }, get phase() { return phase; }, get list() { return list; }, go(lv, i) { level = lv; list = LEVELS[lv].map(prepare); at = i; $('#dots').innerHTML = '<i></i>'.repeat(list.length); show('quiz'); return question(); }, correct };
