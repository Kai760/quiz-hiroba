'use strict';
const $ = (s) => document.querySelector(s);
const el = (cls, parent, tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; parent && parent.append(e); return e; };
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* つかえなくても うごく */ } } };
const G = Object.fromEntries(GROUPS.map((g) => [g.id, g])), BY = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
const img = (id, slot) => `img/${id}_${slot}.webp`;
const COUNT = 15;
const CLUE = [
  { k: 'すみか', say: 'すんでいる ところは、', icon: '<path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z"/>' },
  { k: 'からだ', say: 'からだは、', icon: '<path d="M12 21c-4.4-2.6-8-5.6-8-10a4 4 0 0 1 8-1.6A4 4 0 0 1 20 11c0 4.4-3.6 7.4-8 10z"/>' },
  { k: 'ひみつ', say: 'ひみつは、', icon: '<path d="M12 2l2.6 6.3 6.8.5-5.2 4.4 1.6 6.6L12 16.3 6.2 19.8l1.6-6.6L2.6 8.8l6.8-.5z"/>' },
];

/* ───────── おと ───────── */
let soundOn = store.get('nakama-sound') !== 'off', ac = null, voice = null;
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
  peek: () => [392, 523, 659, 784].forEach((f, i) => tone(f, i * .09, .14, { type: 'triangle', vol: .13 })),
  clue: (i) => { tone(880 + i * 120, 0, .1, { vol: .14, to: 1320 + i * 120 }); tone(1760 + i * 200, .08, .18, { type: 'triangle', vol: .08 }); },
  fly: () => tone(500, 0, .35, { type: 'triangle', vol: .12, to: 1400 }),
  land: () => { tone(1047, 0, .1, { vol: .16 }); tone(1568, .08, .3, { type: 'triangle', vol: .14 }); },
  flip: () => tone(300, 0, .25, { type: 'triangle', vol: .12, to: 900 }),
  newOne: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .08, .18, { vol: .14 })),
  good: () => { tone(988, 0, .28, { vol: .22 }); tone(784, .2, .55, { vol: .22 }); },
  bad: () => { tone(330, 0, .22, { type: 'triangle', vol: .2, to: 300 }); tone(262, .24, .45, { type: 'triangle', vol: .2, to: 196 }); },
  fan: () => [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * .14, i === 7 ? .9 : .16, { type: 'triangle', vol: .22 })),
};
const synth = window.speechSynthesis;
const pickVoice = () => { const v = synth.getVoices().filter((x) => /^ja/i.test(x.lang)); voice = v.find((x) => /kyoko|o-?ren|nanami|google/i.test(x.name)) || v[0] || null; };
if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); }
function say(text) {
  if (!synth || !soundOn) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; if (voice) u.voice = voice; u.rate = .95; u.pitch = 1.2; synth.speak(u);
}

/* ───────── ずかん（みつけた いきもの） ───────── */
const zukan = new Set((() => { try { return JSON.parse(store.get('nakama-zukan') || '[]'); } catch { return []; } })().filter((id) => BY[id]));
const saveZukan = () => store.set('nakama-zukan', JSON.stringify([...zukan]));
const groupCount = (g) => SPECIES.filter((s) => s.g === g && zukan.has(s.id)).length;

/* ───────── もんだいを えらぶ ───────── */
// はじめは よく しっている いきもの、だんだん「えっ？」と おもう いきものへ。なかまが かたよらない ように する
const PLANS = { easy: ['e', 'e', 'e', 'e', 'n'], normal: ['e', 'n', 'n', 'n', 'h'], hard: ['n', 'h', 'h', 'h', 'h'] };
function makeList(lv) {
  const plan = PLANS[lv] || PLANS.easy;
  const used = new Set(), per = {}, out = [];
  for (const lv of plan) {
    let pool = SPECIES.filter((s) => s.lv === lv && !used.has(s.id));
    if (!pool.length) pool = SPECIES.filter((s) => !used.has(s.id));
    const last = out[out.length - 1];
    // まだ ずかんに ない いきもの・まだ でていない なかま を でやすく
    const w = (s) => (zukan.has(s.id) ? 1 : 3) * ((per[s.g] || 0) >= 3 ? .05 : (per[s.g] || 0) ? .6 : 1.4) * (last && last.g === s.g ? .2 : 1);
    let r = Math.random() * pool.reduce((a, s) => a + w(s), 0), pick = pool[0];
    for (const s of pool) { r -= w(s); if (r <= 0) { pick = s; break; } }
    used.add(pick.id); per[pick.g] = (per[pick.g] || 0) + 1; out.push(pick);
  }
  return out;
}

/* ───────── がめん ───────── */
const show = (id) => document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
const quiz = $('#quiz'), card = $('#card'), iris = $('#iris'), housesEl = $('#houses'), cluesEl = $('#clues');
let level = 'easy', list = [], at = 0, run = 0, phase = 'title', Q = null, opened = 0, fresh = [];

function title() {
  run++; synth && synth.cancel(); phase = 'title'; show('title'); $('#detail').hidden = true;
  $('#zkCount').textContent = `${zukan.size} / ${SPECIES.length}`;
  // しゃしんの しゃぼんだま（みつけた いきもの が おおめ）
  const b = $('#bubbles'); b.innerHTML = '';
  const got = shuffle([...zukan]), pickIds = [...got.slice(0, 4), ...shuffle(SPECIES.map((s) => s.id)).filter((i) => !got.includes(i))].slice(0, 7);
  const spots = [[2, 30, 66], [22, 0, 84], [44, 34, 76], [64, 2, 70], [78, 40, 62], [10, 64, 56], [60, 66, 58]];
  pickIds.forEach((id, i) => { const im = el('', b, 'img'); im.src = img(id, 't'); im.alt = ''; const [x, y, w] = spots[i]; Object.assign(im.style, { left: x + '%', top: y + '%' }); im.style.setProperty('--w', `min(${w}px,${w / 3.8}vw)`); im.style.setProperty('--t', 2 + (i % 3) * .5 + 's'); im.style.setProperty('--d', i * .08 + 's'); });
}

function start(lv = level) {
  unlock(); level = lv; list = makeList(lv); at = 0; fresh = []; GAME.begin();
  const d = $('#dots'); d.style.setProperty('--n', list.length); d.innerHTML = '<i></i>'.repeat(list.length);
  show('quiz'); question();
}

async function question() {
  const my = ++run; Q = list[at]; phase = 'intro'; opened = 0; quiz.classList.remove('done');
  [...$('#dots').children].forEach((d, i) => { d.className = i < at ? 'done' : i === at ? 'now' : ''; if (i < at) d.style.setProperty('--c', G[list[i].g].color); });
  $('#dots').setAttribute('aria-label', `${list.length}もんちゅう ${at + 1}もんめ`);
  $('#after').hidden = true; $('#wow').classList.remove('on'); $('#name').textContent = '';
  card.classList.remove('flip');
  card.querySelectorAll('.front img').forEach((m) => { m.src = img(Q.id, 'q'); });
  card.querySelectorAll('.back img').forEach((m) => { m.src = img(Q.id, 'z'); });
  card.querySelector('.front .ph').alt = Q.name; card.querySelector('.back .ph').alt = Q.name + ' ' + Q.zc; card.querySelector('.zc').textContent = Q.zc;
  setIris(0);
  drawClues(); drawHouses();
  preload(list[at + 1]);
  // 「？」が ゆれて… のぞきあなが ひろがって、しゃしんが みえる
  await Promise.race([card.querySelector('.front .ph').decode?.().catch(() => {}), wait(1500)]); if (my !== run) return;
  await wait(350); if (my !== run) return;
  sfx.peek(); await openIris(750); if (my !== run) return;
  $('#name').textContent = Q.name; say(`${Q.name}！　どの なかまかな？`);
  phase = 'answer';
}
function preload(s) { if (!s) return; for (const k of ['q', 'z']) { const i = new Image(); i.src = img(s.id, k); } }
function setIris(r) { iris.style.setProperty('--r', r + 'px'); iris.style.display = r === null ? 'none' : ''; }
function openIris(ms) {
  return new Promise((done) => {
    const max = Math.hypot(card.clientWidth, card.clientHeight) / 2 + 20, t0 = performance.now();
    const f = (t) => { const p = Math.min(1, (t - t0) / ms), e = p < .5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2; setIris(e * max); if (p < 1) requestAnimationFrame(f); else { iris.style.display = 'none'; done(); } };
    iris.style.display = ''; requestAnimationFrame(f);
  });
}

function drawClues() {
  cluesEl.innerHTML = '';
  CLUE.forEach((c, i) => {
    const b = el('clue', cluesEl, 'button'); b.innerHTML = `<span class="k"><svg viewBox="0 0 24 24">${c.icon}</svg>${c.k}</span><span class="v">？</span>`;
    b.setAttribute('aria-label', `ひんと ${c.k}`); b.onclick = () => { unlock(); openClue(i); };
  });
}
function openClue(i, speak = true) {
  if (!['answer', 'bad'].includes(phase)) return;
  const b = cluesEl.children[i]; if (!b) return;
  if (!b.classList.contains('open')) { b.classList.add('open'); b.querySelector('.v').innerHTML = Q.clue[i].replace(/([・ ])/g, '$1<wbr>'); opened++; sfx.clue(i); }
  if (speak) say(CLUE[i].say + Q.clue[i].replace(/・/g, '、'));
}
function nextClue() { const i = [...cluesEl.children].findIndex((c) => !c.classList.contains('open')); if (i >= 0) openClue(i); else say(Q.clue.map((c, k) => CLUE[k].say + c).join('。')); }

function drawHouses() {
  housesEl.innerHTML = '';
  GROUPS.forEach((g, k) => {
    const rep = g.rep[0] === Q.id ? g.rep[1] : g.rep[0];
    const b = el('house', housesEl, 'button'); b.dataset.g = g.id; b.style.setProperty('--c', g.color); b.style.setProperty('--d', k * .04 + 's');
    b.innerHTML = `<span class="pic"><img src="${img(rep, 't')}" alt=""><span class="cnt">${groupCount(g.id)}</span></span><span class="nm">${g.br.split('|').map((t) => `<span>${t}</span>`).join('')}</span><span class="tg">${g.tag}</span>`;
    b.setAttribute('aria-label', `${g.name}（${g.tag}）`);
    b.onclick = () => { unlock(); choose(g.id, b); };
  });
}

/* ───────── こたえる ───────── */
function choose(g, b) {
  if (phase === 'intro') return;
  if (phase !== 'answer' || b.classList.contains('no')) return;
  if (g === Q.g) return correct(b);
  phase = 'bad'; const my = run; b.classList.add('no'); sfx.bad();
  if (GAME.wrong()) { run++; phase = 'over'; return; } // 5かいめ：おしまい
  say(`ざんねん。${G[g].name}じゃ ないみたい。`);
  // まちがえたら ひんとを ひとつ ひらいて、もういちど
  setTimeout(() => { if (my !== run) return; phase = 'answer'; const i = [...cluesEl.children].findIndex((c) => !c.classList.contains('open')); if (i >= 0) openClue(i); else { const h = $('#hintBtn'); h.classList.remove('wiggle'); void h.offsetWidth; h.classList.add('wiggle'); } }, 1400);
}

async function correct(b) {
  const my = run; phase = 'good'; quiz.classList.add('done');
  b.classList.add('ok'); housesEl.querySelectorAll('.house').forEach((h) => h !== b && h.classList.add('out'));
  sfx.good(); confetti();
  const isNew = !zukan.has(Q.id); zukan.add(Q.id); saveZukan(); if (isNew) fresh.push(Q.id);
  // しゃしんが まるい しーるに なって、なかまの おうちへ とんでいく
  const from = card.getBoundingClientRect(), pic = b.querySelector('.pic'), to = pic.getBoundingClientRect();
  const f = el('flyer', document.body, 'img'); f.src = img(Q.id, 't'); f.alt = '';
  const s0 = Math.min(from.width, from.height) * .6;
  Object.assign(f.style, { left: from.left + from.width / 2 - s0 / 2 + 'px', top: from.top + from.height / 2 - s0 / 2 + 'px', width: s0 + 'px', height: s0 + 'px' });
  sfx.fly(); say(`せいかい！　${Q.name}は、${G[Q.g].name}！`);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2), sc = to.width / s0;
  const a = f.animate?.([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 1, offset: .25 }, { transform: `translate(${dx * .5}px,${dy * .5 - 60}px) scale(.7) rotate(160deg)`, offset: .62 }, { transform: `translate(${dx}px,${dy}px) scale(${sc}) rotate(360deg)` }], { duration: 1100, easing: 'ease-in-out', fill: 'forwards' });
  try { await a?.finished; } catch { /* とちゅうで とめた */ }
  f.remove(); if (my !== run) return;
  sfx.land(); pic.querySelector('img').src = img(Q.id, 't'); pic.querySelector('.cnt').textContent = groupCount(Q.g);
  pic.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'ease-out' });
  if (isNew) { const n = el('', pic, 'span'); n.textContent = 'はじめて！'; Object.assign(n.style, { position: 'absolute', left: '50%', top: '-24px', translate: '-50% 0', background: '#f0382e', color: '#fff', fontSize: '12px', padding: '1px 7px 2px', borderRadius: '10px', whiteSpace: 'nowrap', animation: 'pop .4s cubic-bezier(.3,1.7,.5,1)' }); sfx.newOne(); }
  await wait(500); if (my !== run) return;
  // しゃしんが くるっと うらがえって、ひみつの しゃしん
  sfx.flip(); card.classList.add('flip');
  if (Q.wow) setTimeout(() => { if (my === run) { $('#wow').classList.add('on'); tone(1568, 0, .12, { vol: .15 }); } }, 650);
  await wait(900); if (my !== run) return;
  const g = G[Q.g], fact = $('#fact'); fact.style.setProperty('--c', g.color);
  fact.innerHTML = ''; const h = el('', fact, 'b'); h.textContent = `${Q.name}は「${g.name}」`; fact.append(Q.fact);
  $('#after').hidden = false; say(Q.fact);
}
function next() { if (phase !== 'good') return; phase = 'idle'; sfx.tap(); at++; if (at < list.length) question(); else finish(); }

function finish() {
  run++; phase = 'end'; show('end'); if (GAME.finish()) return; // ノーミス：でんしゃの ごほうび
  sfx.fan(); confetti(true);
  const n = fresh.length;
  $('#endSub').textContent = n ? `ずかんに あたらしく ${n}しゅるい はいったよ！（${zukan.size} / ${SPECIES.length}）` : `ずかん ${zukan.size} / ${SPECIES.length}`;
  say(n ? `ぜんぶ、できた！　ずかんに、あたらしく、${n}しゅるい、はいったよ！` : 'ぜんぶ、できた！　すごい、すごい！');
  const p = $('#parade'); p.innerHTML = '';
  list.forEach((s, k) => { const m = el('', p, 'img'); m.src = img(s.id, 't'); m.alt = s.name; m.style.setProperty('--c', G[s.g].color); m.style.setProperty('--d', k * .06 + 's'); });
}

/* ───────── ずかん ───────── */
function openZukan() {
  run++; synth && synth.cancel(); phase = 'zukan'; show('zukan');
  $('#zkNum').textContent = `${zukan.size} / ${SPECIES.length}`;
  const L = $('#zkList'); L.innerHTML = ''; L.scrollTop = 0;
  for (const g of GROUPS) {
    const sec = el('zsec', L, 'section'); sec.style.setProperty('--c', g.color);
    const mine = SPECIES.filter((s) => s.g === g.id);
    sec.innerHTML = `<h3>${g.name}<small>${mine.filter((s) => zukan.has(s.id)).length} / ${mine.length}</small></h3><p>${g.about}</p>`;
    const grid = el('zgrid', sec);
    for (const s of mine) {
      const got = zukan.has(s.id), b = el('zi' + (got ? '' : ' lock'), grid, 'button');
      b.innerHTML = `<i><img src="${img(s.id, 't')}" alt="" loading="lazy"></i><span>${got ? s.name : '？'}</span>`;
      b.setAttribute('aria-label', got ? s.name : 'まだ みつけて いない');
      b.onclick = () => { unlock(); sfx.tap(); if (got) detail(s); else { say('まだ みつけて いないよ。くいずで さがしてみよう！'); b.animate?.([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 300 }); } };
    }
  }
}
let dSlot = 'q', dS = null;
function detail(s) {
  dS = s; dSlot = 'q'; paintDetail();
  $('#dName').textContent = s.name; const g = G[s.g], dg = $('#dGroup'); dg.textContent = g.name; dg.style.setProperty('--c', g.color);
  $('#dFact').textContent = s.fact; $('#detail').hidden = false; say(`${s.name}。${s.fact}`);
}
function paintDetail() { $('#dPhoto').querySelectorAll('img').forEach((m) => { m.src = img(dS.id, dSlot); }); $('#dFlip').textContent = dSlot === 'q' ? 'さわると ひみつの しゃしん' : dS.zc; }

/* ───────── かみふぶき ───────── */
function confetti(end) {
  const c = $('#confetti'); if (end) $('#end').append(c); else quiz.append(c);
  const x = c.getContext('2d'), w = (c.width = c.clientWidth), h = (c.height = c.clientHeight), col = GROUPS.map((g) => g.color);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const ps = Array.from({ length: end ? 110 : 60 }, (_, i) => ({ x: w / 2 + (Math.random() - .5) * 60, y: h * .3, a: (Math.random() - .5) * 900, b: -Math.random() * 800 - 150, r: Math.random() * 6, s: 6 + Math.random() * 8, c: col[i % col.length] })); let t0 = 0;
  (function f(t) { const dt = Math.min(.03, (t - t0) / 1000 || .016); t0 = t; x.clearRect(0, 0, w, h); if (!['good', 'end'].includes(phase)) return; let live = false;
    for (const p of ps) { p.b += 1100 * dt; p.a *= .985; p.x += p.a * dt; p.y += Math.min(p.b, 330) * dt; p.r += dt * 6; if (p.y < h + 20) live = true; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.sin(p.r * 1.7)); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); x.restore(); }
    if (live) requestAnimationFrame(f); else x.clearRect(0, 0, w, h); })(0);
}

/* ───────── ぼたん ───────── */
document.querySelectorAll('.lv').forEach((b) => { b.onclick = () => { sfx.tap(); start(b.dataset.lv); }; });
$('#zukanBtn').onclick = () => { unlock(); sfx.tap(); openZukan(); };
$('#zkHome').onclick = () => { sfx.tap(); title(); };
$('#home').onclick = () => { sfx.tap(); title(); };
$('#toTitle').onclick = () => { sfx.tap(); title(); };
$('#again').onclick = () => { sfx.tap(); start(level); };
GAME.init({ key: 'nakama', say, sound: () => soundOn, again: () => start(level), title, level: () => level });
$('#hintBtn').onclick = () => { unlock(); sfx.tap(); nextClue(); };
$('#name').onclick = () => { unlock(); if (Q) say(phase === 'good' ? Q.fact : `${Q.name}！　どの なかまかな？`); };
$('#card').onclick = () => { unlock(); if (phase === 'good') { card.classList.toggle('flip'); sfx.flip(); } };
$('#next').onclick = next;
$('#dClose').onclick = () => { sfx.tap(); $('#detail').hidden = true; synth && synth.cancel(); };
$('#detail').onclick = (e) => { if (e.target.id === 'detail') $('#dClose').onclick(); };
$('#dPhoto').onclick = () => { sfx.flip(); dSlot = dSlot === 'q' ? 'z' : 'q'; paintDetail(); if (dSlot === 'z') say(dS.zc); };
const paintSound = () => { $('#sound').classList.toggle('off', !soundOn); $('#sound').setAttribute('aria-pressed', soundOn); };
$('#sound').onclick = () => { soundOn = !soundOn; store.set('nakama-sound', soundOn ? 'on' : 'off'); if (!soundOn && synth) synth.cancel(); unlock(); sfx.tap(); paintSound(); };
paintSound();
addEventListener('pointerdown', unlock, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { synth && synth.cancel(); ac && ac.suspend(); } else ac && ac.resume(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
title();
// てすと よう
window.__t = { get Q() { return Q; }, get phase() { return phase; }, get list() { return list; }, zukan, start, makeList, choose: (g) => choose(g, housesEl.querySelector(`[data-g="${g}"]`)), clue: openClue, next, openZukan, detail };
