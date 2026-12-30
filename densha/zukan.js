'use strict';
// でんしゃずかん：クイズで ノーミスだったときに もらった でんしゃが たまる（game.js が densha-zukan に かく）
// hard の でんしゃは「むずかしい」で ノーミスの ときだけ もらえる とくべつな でんしゃ（たなの さいごに きんいろで ならべる）
const QUIZ = [
  { key: 'seesaw', name: 'シーソークイズ', b: '#7fd0ff', d: '#1d7fe0' },
  { key: 'kage', name: 'かげあてクイズ', b: '#ffb36b', d: '#d46a00' },
  { key: 'tsumiki', name: 'つみきクイズ', b: '#ffcf4d', d: '#b07a00' },
  { key: 'kasane', name: 'かさねクイズ', b: '#9fe08a', d: '#2e8f32' },
  { key: 'kaiten', name: 'くるくるクイズ', b: '#d6a8ff', d: '#8a3fc8' },
  { key: 'nakama', name: 'なかまわけクイズ', b: '#ffa8c8', d: '#d6336c' },
  { key: 'kimari', name: 'きまりクイズ', b: '#9fb6ff', d: '#3f55b8' },
  { key: 'awase', name: 'かたちあわせクイズ', b: '#7fe0c8', d: '#1f9a7e' },
  { key: 'kakomi', name: 'かこみクイズ', b: '#c3e86a', d: '#5f8a10' },
];
const T = window.DENSHA || [], QBY = Object.fromEntries(QUIZ.map((q) => [q.key, q]));
const $ = (s) => document.querySelector(s);
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* なくても みられる */ } } };
const read = (k, d) => { try { return JSON.parse(store.get(k)) || d; } catch { return d; } };
const zukan = read('densha-zukan', {}), seen = new Set(read('densha-seen', []));
const got = (t) => !!zukan[t.id];
const call = (t) => (t.yomi || t.name) + (t.sub ? '、' + t.sub : '');

/* こえ */
const synth = window.speechSynthesis;
let voice = null;
const pickVoice = () => { const v = synth ? synth.getVoices().filter((x) => /^ja/i.test(x.lang)) : []; voice = v.find((x) => /Kyoko|Nanami|O-ren|Google/.test(x.name)) || v[0] || null; };
if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); }
function say(s) {
  if (!synth) return; synth.cancel();
  const u = new SpeechSynthesisUtterance(s); u.lang = 'ja-JP'; u.rate = .95; u.pitch = 1.1; if (voice) u.voice = voice; synth.speak(u);
}
/* おと */
let ac = null;
function tap(f = 620) {
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state !== 'running') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.4, t + .09);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .12);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .15);
  } catch { /* おとが でなくても うごく */ }
}

/* ぜんぶの かず */
const n = T.filter(got).length;
$('#got').textContent = $('#got2').textContent = n; $('#all').textContent = $('#all2').textContent = T.length;
$('#up').onclick = () => { if (!$('#detail').hidden) close(); else tap(); scrollTo({ top: 0, behavior: 'smooth' }); };
const pct = T.length ? n / T.length * 100 : 0;
$('#fill').style.width = pct + '%'; $('#loco').style.left = pct + '%';
$('#rail').setAttribute('aria-label', `${T.length}だい のうち ${n}だい`);

/* クイズごとの たな */
const L = $('#list');
for (const q of QUIZ) {
  const mine = T.filter((t) => t.quiz === q.key && !t.hard).concat(T.filter((t) => t.quiz === q.key && t.hard)); if (!mine.length) continue;
  const k = mine.filter(got).length, done = k === mine.length;
  const sec = document.createElement('section'); sec.className = 'shelf' + (done ? ' done' : ''); sec.id = q.key;
  sec.style.setProperty('--b', q.b); sec.style.setProperty('--d', q.d);
  sec.innerHTML = `<h2><img src="../${q.key}/icon-192.png" alt=""><span><b>${q.name}</b><small><em>${k}</em> / ${mine.length}だい${done ? '　ぜんぶ あつめた！' : ''}</small></span>
    <a class="play" href="../${q.key}/">あそぶ<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg></a></h2>
    <div class="bar"><i style="width:${k / mine.length * 100}%"></i></div><div class="grid"></div>`;
  const grid = sec.querySelector('.grid');
  for (const t of mine) {
    const b = document.createElement('button'), has = got(t);
    b.className = 'card' + (t.hard ? ' rare' : '') + (has ? '' : ' lock') + (has && !seen.has(t.id) ? ' new' : '');
    if (t.hard && !mine[mine.indexOf(t) - 1]?.hard) { const h = document.createElement('p'); h.className = 'rareHead'; h.textContent = '★ むずかしい で もらえる とくべつな でんしゃ'; grid.append(h); }
    b.innerHTML = `<i><img src="img/s/${t.id}.webp" alt="" loading="lazy"></i><span>${has ? t.name : '？'}</span>`;
    b.setAttribute('aria-label', has ? t.name : t.hard ? 'まだ みて いない とくべつな でんしゃ' : 'まだ みて いない でんしゃ');
    b.onclick = () => {
      if (has) { tap(); open(t); b.classList.remove('new'); return; }
      tap(330); say(t.hard ? `とくべつな でんしゃ！　${q.name}の、むずかしいで、いちども まちがえずに できたら、もらえるよ！` : `${q.name}で、いちども まちがえずに できたら、もらえるよ！`);
      b.animate?.([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 300 });
    };
    grid.append(b);
  }
  L.append(sec);
}
if (!n) {
  const p = document.createElement('p'); p.className = 'hello';
  p.innerHTML = 'クイズを 5もん、いちども まちがえずに できたら でんしゃが もらえるよ！<br>どの クイズから あそぶ？';
  L.prepend(p);
}

/* くわしく（もらった でんしゃを ◀ ▶ で めくれる） */
const owned = T.filter(got);
let cur = -1;
function open(t) {
  cur = owned.indexOf(t); paint(); $('#detail').hidden = false;
  say(call(t) + ' だよ！');
}
function paint() {
  const t = owned[cur]; if (!t) return;
  const q = QBY[t.quiz];
  $('#dPhoto img').src = `img/${t.id}.webp`; $('#dPhoto img').alt = t.name;
  $('#dName').textContent = t.name; $('#dSub').textContent = t.sub || '';
  $('#dMeta').innerHTML = `${zukan[t.id]}かい みたよ${q ? `<span style="--b:${q.b};--d:${q.d}">${q.name}</span>` : ''}${t.hard ? '<span class="rare">★ とくべつ</span>' : ''}`;
  $('#detail').classList.toggle('rare', !!t.hard);
  $('#dReal').textContent = t.real || '';
  $('#dPrev').hidden = $('#dNext').hidden = owned.length < 2;
  if (!seen.has(t.id)) { seen.add(t.id); store.set('densha-seen', JSON.stringify([...seen])); document.querySelector(`#${t.quiz} .card.new [src$="/${t.id}.webp"]`)?.closest('.card').classList.remove('new'); }
}
function step(d) { tap(); cur = (cur + d + owned.length) % owned.length; paint(); say(call(owned[cur])); }
const close = () => { tap(); $('#detail').hidden = true; synth && synth.cancel(); };
$('#dPrev').onclick = () => step(-1);
$('#dNext').onclick = () => step(1);
$('#dClose').onclick = close;
$('#detail').onclick = (e) => { if (e.target.id === 'detail') close(); };
let swiped = false;
$('#dPhoto').onclick = () => { if (swiped) { swiped = false; return; } if (owned[cur]) say(call(owned[cur])); };
addEventListener('keydown', (e) => { if ($('#detail').hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
// よこに スワイプでも めくれる
let sx = null;
$('#dPhoto').addEventListener('pointerdown', (e) => { sx = e.clientX; });
$('#dPhoto').addEventListener('pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 50 && owned.length > 1) { swiped = true; step(e.clientX < sx ? 1 : -1); } sx = null; });

/* クイズから きたときは その たなへ */
const h = decodeURIComponent(location.hash.slice(1));
if (QBY[h] && document.getElementById(h)) {
  const s = document.getElementById(h);
  requestAnimationFrame(() => { s.scrollIntoView({ block: 'start' }); s.classList.add('flash'); });
}
// もどる ボタン：クイズから きたら クイズへ もどる
if (QBY[h] && history.length > 1) { const a = $('#home'); a.lastChild.textContent = 'もどる'; a.onclick = (e) => { e.preventDefault(); history.back(); }; }

addEventListener('contextmenu', (e) => e.preventDefault());
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__z = { zukan, owned, open, T };
