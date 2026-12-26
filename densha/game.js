// クイズひろば きょうつうの きまり：1かい 5もん／まちがいは 5かいまで／ノーミスで でんしゃの ごほうび
// つかいかた（くいずの app.js）
//   GAME.init({ key, say, sound, again, title, level }) … さいしょに 1かい（level は いまの むずかしさを かえす かんすう）
//   list = GAME.pick(ぜんぶの もんだい)              … やさしい じゅんの まま 5もん えらぶ
//   GAME.begin()                                     … あそびはじめ（いのちを もどす。ごほうびの でんしゃを えらんで よみこむ）
//   if (GAME.wrong()) { …とめる…; return; }          … まちがえた とき。5かいめなら true（「ざんねん」は GAME が だす）
//   if (GAME.finish()) return;                       … さいごまで できた とき。ノーミスなら ごほうびを だして true
// でんしゃの いちらんは densha.js（window.DENSHA）。この ファイルと おなじ ふぉるだに おく。
// でんしゃは クイズごとに ちがう（DENSHA の quiz）。でた でんしゃは localStorage の densha-zukan に たまり、densha/index.html の ずかんで みられる。
// hard: 1 の でんしゃは「むずかしい」（おに も）で ノーミスの ときだけ もらえる とくべつな でんしゃ。
(() => {
  'use strict';
  const PER = 5, LIVES = 5;
  const BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* なくても うごく */ } } };
  const rnd = (n) => Math.floor(Math.random() * n);
  let cfg = { key: 'quiz', say: () => {}, sound: () => true, again: () => {}, title: () => {}, level: () => '' }, miss = 0, prize = null, timer = 0, ac = null;

  /* おと（くいずとは べつの AudioContext。さいしょに さわった ときに うごかす） */
  const unlock = () => { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); } if (ac && ac.state !== 'running') ac.resume(); };
  addEventListener('pointerdown', unlock, { passive: true });
  function tone(f0, t, d, { type = 'sine', vol = .2, to = f0 } = {}) {
    if (!ac || !cfg.sound()) return;
    const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(to, s + d);
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + .012); g.gain.exponentialRampToValueAtTime(.0001, s + d);
    o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d + .03);
  }
  const sfx = {
    // がたん ごとん … ぷぁーん
    train: () => { for (let i = 0; i < 6; i++) { tone(150, i * .27, .09, { type: 'triangle', vol: .2, to: 90 }); tone(130, i * .27 + .1, .09, { type: 'triangle', vol: .16, to: 80 }); }
      [466, 554].forEach((f) => { tone(f, 1.75, .75, { type: 'sawtooth', vol: .06 }); tone(f * 1.5, 1.75, .75, { type: 'square', vol: .025 }); }); },
    fan: () => [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * .14, i === 7 ? .9 : .16, { type: 'triangle', vol: .22 })),
    over: () => [392, 349, 311, 262].forEach((f, i) => tone(f, i * .3, i === 3 ? .8 : .26, { type: 'triangle', vol: .18, to: i === 3 ? 220 : f })),
    tap: () => tone(620, 0, .09, { vol: .12, to: 880 }),
  };

  /* がめん（ざんねん／おめでとう）を つくる */
  const HEART = '<svg viewBox="-1 -1 2 2"><path d="M0 .78C-1.2-.05-.72-.95 0-.36.72-.95 1.2-.05 0 .78Z"/></svg>';
  let layer = null;
  function build() {
    if (layer) return;
    layer = document.createElement('div'); layer.id = 'gmLayer'; layer.setAttribute('role', 'dialog');
    layer.innerHTML = `<canvas class="gm-cf"></canvas>
      <div class="gm-box gm-over"><p class="gm-big">ざんねん</p>
        <div class="gm-broken" aria-hidden="true"><svg viewBox="-1.1 -1.1 2.2 2.2"><path class="l" d="M0 .78C-1.2-.05-.72-.95 0-.36L-.12-.05.08.2-.06.5Z"/><path class="r" d="M0 .78C1.2-.05.72-.95 0-.36L-.12-.05.08.2-.06.5Z"/></svg></div>
        <p class="gm-sub">5かい まちがえたら おしまい。<br>また ちょうせん してね！</p></div>
      <div class="gm-box gm-win"><p class="gm-big">おめでとう！</p>
        <figure class="gm-prize"><img alt=""><figcaption><b></b><small></small></figcaption><span class="gm-new">ずかんに はいったよ！</span><span class="gm-rare">★ とくべつ ★</span></figure>
        <p class="gm-sub">いちども まちがえずに できたね！<small class="gm-tip">★「むずかしい」なら とくべつな でんしゃも もらえるよ！</small></p>
        <a class="gm-zk" href="${BASE}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5.5Q6.5 3.5 11 5.8V20Q6.5 17.8 2 19.8z"/><path d="M22 5.5Q17.5 3.5 13 5.8V20Q17.5 17.8 22 19.8z"/></svg>でんしゃずかん<small></small></a></div>
      <div class="gm-btns"><button class="gm-again">もういちど</button><button class="gm-title">はじめへ</button></div>`;
    document.body.append(layer);
    layer.querySelector('.gm-again').onclick = () => { unlock(); sfx.tap(); hide(); cfg.again(); };
    layer.querySelector('.gm-title').onclick = () => { sfx.tap(); hide(); cfg.title(); };
    layer.querySelector('.gm-prize').onclick = () => prize && cfg.say(call(prize));
    layer.querySelector('.gm-zk').onclick = () => sfx.tap();
  }
  const call = (t) => (t.yomi || t.name) + (t.sub ? '、' + t.sub : '');
  function hide() { clearTimeout(timer); if (layer) layer.className = ''; }
  function open(kind) { build(); layer.className = ''; void layer.offsetWidth; layer.className = 'on ' + kind; }

  /* いのち（ヘッダーの #dots の よこに だす） */
  function lives() {
    let e = document.getElementById('gmLives');
    const dots = document.getElementById('dots');
    if (!e && dots) { e = document.createElement('div'); e.id = 'gmLives'; e.setAttribute('role', 'img'); dots.after(e); }
    if (dots) dots.classList.add('gm5');
    if (!e) return null;
    e.innerHTML = Array.from({ length: LIVES }, (_, i) => `<i class="${i < LIVES - miss ? '' : 'lost'}">${HEART}</i>`).join('');
    e.setAttribute('aria-label', `あと ${LIVES - miss}かい まちがえても だいじょうぶ`);
    return e;
  }
  /* ずかん：{ id: みた かいすう } */
  const zukan = () => { try { return JSON.parse(store.get('densha-zukan') || '{}') || {}; } catch { return {}; } };
  if (!store.get('densha-zukan') && store.get('densha-last')) store.set('densha-zukan', JSON.stringify({ [store.get('densha-last')]: 1 })); // まえの ばんで みた でんしゃ
  const mine = () => { const T = window.DENSHA || [], m = T.filter((t) => t.quiz === cfg.key); return m.length ? m : T; };
  const isHard = () => ['hard', 'oni'].includes(cfg.level());
  // この クイズの でんしゃから。まだ ずかんに ない でんしゃを さきに だす。
  // むずかしい：まだ ない とくべつな でんしゃ → まだ ない ふつうの でんしゃ → どれでも。それ いがい：ふつうの でんしゃ だけ
  function pickTrain() {
    const all = mine(); if (!all.length) return null;
    const hard = isHard(), normal = all.filter((t) => !t.hard), T = hard || !normal.length ? all : normal;
    const z = zukan(), last = store.get('densha-last'), fresh = T.filter((t) => !z[t.id]), rare = hard ? fresh.filter((t) => t.hard) : [];
    const c = (rare.length ? rare : fresh.length ? fresh : T).filter((t) => t.id !== last), list = c.length ? c : T, t = { ...list[rnd(list.length)] };
    t.src = BASE + 'img/' + t.id + '.webp'; new Image().src = t.src; return t;
  }
  function confetti() {
    const c = layer.querySelector('.gm-cf'); if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const x = c.getContext('2d'), w = (c.width = c.clientWidth), h = (c.height = c.clientHeight), col = ['#f0382e', '#ffb400', '#35b34a', '#1d8ce8', '#f0388a', '#a044d8'];
    const ps = Array.from({ length: 110 }, (_, i) => ({ x: w / 2 + (Math.random() - .5) * 80, y: h * .4, a: (Math.random() - .5) * 1000, b: -Math.random() * 950 - 150, r: Math.random() * 6, s: 6 + Math.random() * 8, c: col[i % 6] })); let t0 = 0;
    (function f(t) { const dt = Math.min(.03, (t - t0) / 1000 || .016); t0 = t; x.clearRect(0, 0, w, h); if (!layer.classList.contains('on')) return; let live = false;
      for (const p of ps) { p.b += 1100 * dt; p.a *= .985; p.x += p.a * dt; p.y += Math.min(p.b, 330) * dt; p.r += dt * 6; if (p.y < h + 20) live = true; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.sin(p.r * 1.7)); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); x.restore(); }
      if (live) requestAnimationFrame(f); else x.clearRect(0, 0, w, h); })(0);
  }
  // ふつうの「おわり」がめんに、ごほうびの ことを ちいさく かく
  function tease() {
    const end = document.getElementById('end'); if (!end) return;
    let p = end.querySelector('.gm-tease');
    if (!p) { p = document.createElement('p'); p.className = 'gm-tease'; p.innerHTML = '<span aria-hidden="true">🚃</span> まちがえずに できたら でんしゃが みられるよ！'; const b = end.querySelector('#again, .again'); b ? b.before(p) : end.append(p); }
  }

  window.GAME = {
    PER, LIVES,
    get miss() { return miss; }, get prize() { return prize; }, get zukan() { return zukan(); }, get pool() { return mine(); },
    init(o) { cfg = { ...cfg, ...o }; build(); },
    // ぜんぶの もんだいから 5もん。ならびじゅん（やさしい じゅん）は かえない
    pick(all, n = PER) { const ix = all.map((_, i) => i); for (let i = ix.length - 1; i > 0; i--) { const j = rnd(i + 1); [ix[i], ix[j]] = [ix[j], ix[i]]; } return ix.slice(0, n).sort((a, b) => a - b).map((i) => all[i]); },
    begin() { hide(); miss = 0; prize = pickTrain(); lives(); },
    // まちがえた。5かいめなら「ざんねん」を だして true
    wrong() {
      miss++; const e = lives(), h = e && e.children[LIVES - miss]; if (h) { h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); }
      if (miss < LIVES) return false;
      clearTimeout(timer); timer = setTimeout(() => { open('over'); sfx.over(); cfg.say('ざんねん。また、ちょうせん してね！'); }, 1100);
      return true;
    },
    // さいごまで できた。ノーミスなら ごほうびを だして true
    finish() {
      if (miss || !prize) { tease(); return false; }
      store.set('densha-last', prize.id);
      const z = zukan(), isNew = !z[prize.id]; z[prize.id] = (z[prize.id] || 0) + 1; store.set('densha-zukan', JSON.stringify(z));
      const T = mine(), got = T.filter((t) => z[t.id]).length;
      build(); const im = layer.querySelector('.gm-prize img'); im.src = prize.src; im.alt = prize.name;
      layer.querySelector('.gm-prize b').textContent = prize.name; layer.querySelector('.gm-prize small').textContent = prize.sub || '';
      layer.querySelector('.gm-prize').classList.toggle('new', isNew); layer.querySelector('.gm-prize').classList.toggle('rare', !!prize.hard);
      layer.querySelector('.gm-tip').hidden = isHard() || !T.some((t) => t.hard && !z[t.id]); // まだ もって いない とくべつな でんしゃが あるときだけ
      layer.querySelector('.gm-zk small').textContent = `${got} / ${T.length}`;
      layer.querySelector('.gm-zk').href = BASE + '#' + cfg.key;
      open('win'); sfx.train(); setTimeout(() => { if (layer.classList.contains('win')) { sfx.fan(); confetti(); } }, 2000);
      cfg.say('おめでとう！　いちども まちがえずに できたね！　' + (prize.hard ? 'とくべつな でんしゃ、' : '') + call(prize) + ' だよ！' + (isNew ? '　ずかんに はいったよ！' : ''));
      return true;
    },
    hide,
  };
  // css も いっしょに よみこむ
  if (!document.querySelector('link[data-gm]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = BASE + 'game.css'; l.dataset.gm = ''; document.head.append(l); }
})();
