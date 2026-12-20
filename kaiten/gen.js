'use strict';
// くるくるクイズの もんだいを つくる（ぶらうざでも てすとでも つかう）
(function (root) {
  const INK = '#3a2d22', S = `stroke="${INK}" stroke-width="5" stroke-linejoin="round"`;

  // え（-50〜50 の なかに かく）。sym は かたちが かわらない うごき
  //  all：まわしても うらがえしても おなじ／v：ひだりみぎ はんてんで おなじ／h：うえした はんてんで おなじ／none：どれでも かわる
  const ICONS = {
    maru: ['all', `<circle r="33" fill="#ff5a5a" ${S}/>`],
    shikaku: ['all', `<rect x="-31" y="-31" width="62" height="62" rx="5" fill="#3d9bff" ${S}/>`],
    batsu: ['all', `<path d="M-10-38h20v28h28v20h-28v28h-20v-28h-28v-20h28z" transform="rotate(45)" fill="#8d6bff" ${S}/>`],
    sankaku: ['v', `<path d="M0-37L38 29H-38Z" fill="#3cc35a" ${S}/>`],
    heart: ['v', `<path d="M0 34C-46 6-40-36-15-35C-6-35-2-29 0-23C2-29 6-35 15-35C40-36 46 6 0 34Z" fill="#ff6fb0" ${S}/>`],
    // ほしは まわしても ほしに みえて、むきの ちがいを さがすのに つかれるので つかわない。むきが ひとめで わかる ろけっとに した
    roketto: ['v', `<path d="M-13 2L-29 20V31L-13 23Z" fill="#ff4d4d" ${S}/><path d="M13 2L29 20V31L13 23Z" fill="#ff4d4d" ${S}/><path d="M-8 22Q0 46 8 22Z" fill="#ffb020" ${S}/><path d="M0-42C15-29 17-8 14 24H-14C-17-8-15-29 0-42Z" fill="#eef1f8" ${S}/><circle cy="-11" r="7.5" fill="#6fc3ff" stroke="${INK}" stroke-width="4"/>`],
    ie: ['v', `<rect x="-28" y="-4" width="56" height="40" fill="#ffe2a8" ${S}/><rect x="-8" y="14" width="16" height="22" fill="#a0602e" stroke="${INK}" stroke-width="3.5"/><path d="M0-38L40-4H-40Z" fill="#e8623a" ${S}/>`],
    kinoko: ['v', `<path d="M-13 2H13L15 32Q0 38-15 32Z" fill="#fff1d6" ${S}/><path d="M-40 6Q-40-38 0-38Q40-38 40 6Z" fill="#ff4d4d" ${S}/><circle cx="-18" cy="-14" r="6" fill="#fff"/><circle cx="18" cy="-14" r="6" fill="#fff"/><circle cy="-27" r="5" fill="#fff"/>`],
    yajirushi: ['h', `<path d="M-36-11H4V-28L38 0L4 28V11H-36Z" fill="#ff8a1f" ${S}/>`],
    tsuki: ['h', `<path d="M19.6-27.8A34 34 0 1 0 19.6 27.8A28 28 0 1 1 19.6-27.8Z" transform="translate(7 0)" fill="#ffc61a" ${S}/>`],
    hanbun: ['h', `<circle r="33" fill="#fff" ${S}/><path d="M0-33A33 33 0 0 0 0 33Z" fill="${INK}"/>`],
    sakana: ['none', `<path d="M-16 0L-40-21V21Z" fill="#4cc3ff" ${S}/><ellipse cx="6" rx="30" ry="21" fill="#4cc3ff" ${S}/><circle cx="20" cy="-6" r="6" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="21" cy="-6" r="2.6" fill="${INK}"/>`],
    kuruma: ['none', `<path d="M-38 16V0Q-38-6-30-6H-22L-12-24H14L26-6H32Q38-6 38 2V16Z" fill="#19b5a5" ${S}/><path d="M-8-19H11L19-7H-15Z" fill="#d4f6ff" stroke="${INK}" stroke-width="3"/><circle cx="-20" cy="18" r="9" fill="${INK}"/><circle cx="-20" cy="18" r="3.5" fill="#ddd"/><circle cx="20" cy="18" r="9" fill="${INK}"/><circle cx="20" cy="18" r="3.5" fill="#ddd"/>`],
    kagi: ['none', `<path d="M-8-5H38V5H34V17H26V5H22V13H14V5H-8Z" fill="#f0b030" ${S}/><circle cx="-22" r="15" fill="#f0b030" ${S}/><circle cx="-22" r="6" fill="#fff" stroke="${INK}" stroke-width="3.5"/>`],
    hata: ['none', `<rect x="-30" y="-38" width="7" height="76" rx="3" fill="#a0602e" ${S}/><path d="M-23-36L34-21L-23-6Z" fill="#ff3d6e" ${S}/>`],
    kasa: ['none', `<path d="M0 0V24Q0 34-9 34Q-17 34-17 26" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M-38 0A38 34 0 0 1 38 0Q28-7 19 0Q9-7 0 0Q-9-7-19 0Q-28-7-38 0Z" fill="#b65cf0" ${S}/>`],
  };
  const NAMES = Object.keys(ICONS), ALL = NAMES.filter((t) => ICONS[t][0] === 'all'), TURNY = NAMES.filter((t) => ICONS[t][0] !== 'all');
  const EASYTURN = ['sankaku', 'heart', 'ie', 'kinoko', 'yajirushi', 'roketto', 'kasa'];

  // m = [a,b,c,d]： x' = a x + b y, y' = c x + d y（がめんの むき：y は した むき）
  const I = [1, 0, 0, 1], R = [0, -1, 1, 0], F = [-1, 0, 0, 1]; // R：みぎまわり 90°、F：ひだりみぎ はんてん
  const mul = (p, q) => [p[0] * q[0] + p[1] * q[2], p[0] * q[1] + p[1] * q[3], p[2] * q[0] + p[3] * q[2], p[2] * q[1] + p[3] * q[3]];
  const pow = (m, k) => { let r = I; for (let i = 0; i < ((k % 4) + 4) % 4; i++) r = mul(m, r); return r; };
  const group = (gens) => { const out = [I]; for (let ch = true; ch;) { ch = false; for (const a of [...out]) for (const g of gens) { const m = mul(a, g); if (!out.some((x) => x + '' === m + '')) { out.push(m); ch = true; } } } return out; };
  const SYM = { all: group([R, F]), v: group([F]), h: group([mul(pow(R, 2), F)]), none: [I] };
  const canon = (t, m) => SYM[ICONS[t][0]].map((s) => mul(m, s) + '').sort()[0];
  const key = (g) => g.map((c) => (c ? c.t + ':' + canon(c.t, c.m) : '.')).join('|');

  const side = (g) => Math.round(Math.sqrt(g.length));
  // k かい みぎに 90°。icons：えも まわす／pos：ばしょも うごかす
  function move(g, k, icons = true, pos = true) {
    const n = side(g), q = ((k % 4) + 4) % 4, Rk = pow(R, q), out = Array(g.length).fill(null);
    g.forEach((c, i) => { if (!c) return; let r = Math.floor(i / n), col = i % n; if (pos) for (let s = 0; s < q; s++) [r, col] = [col, n - 1 - r]; out[r * n + col] = { t: c.t, m: icons ? mul(Rk, c.m) : c.m }; });
    return out;
  }
  const mirror = (g) => { const n = side(g); return g.map((_, i) => { const c = g[Math.floor(i / n) * n + (n - 1 - (i % n))]; return c && { t: c.t, m: mul(F, c.m) }; }); };

  function make1(level, rnd) {
    const pick = (a) => a[Math.floor(rnd() * a.length)], mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    // うまっている えは 2〜3こが ふつう（ぜんぶ うめない）
    let n, k, icons, spin, want, kinds;
    if (level === 'easy') {
      n = 2; k = 1; const cnt = rnd() < .5 ? 2 : 3, turny = cnt === 2 || rnd() < .6 ? 1 : 2;
      icons = [...mix(ALL).slice(0, cnt - turny), ...mix(EASYTURN).slice(0, turny)]; spin = 0; want = 2; kinds = mix(['wrong', 'orig', 'swap']);
    } else if (level === 'normal') {
      // 2かい まわす もんだいも まぜる
      n = 2; k = rnd() < .35 ? 2 : pick([1, 3]); const cnt = rnd() < .4 ? 2 : 3, turny = 1 + Math.floor(rnd() * cnt);
      icons = [...mix(ALL).slice(0, cnt - turny), ...mix(TURNY).slice(0, turny)]; spin = .3; want = 3; kinds = ['wrong', 'pos', ...mix(['icons', 'mirror', 'swap', 'orig'])];
    } else {
      n = 3; k = rnd() < .4 ? 2 : pick([1, 3]); const r = rnd(), cnt = r < .3 ? 2 : r < .8 ? 3 : 4, plain = cnt > 2 && rnd() < .4 ? 1 : 0;
      icons = [...mix(ALL).slice(0, plain), ...mix(TURNY).slice(0, cnt - plain)]; spin = .5; want = 3; kinds = [pick(['pos', 'one']), ...mix(['pos', 'one', 'wrong', 'wrong2', 'mirror', 'oneback', 'swap'])];
    }
    const cells = mix([...Array(n * n).keys()]), g = Array(n * n).fill(null);
    mix(icons).forEach((t, i) => { g[cells[i]] = { t, m: ICONS[t][0] !== 'all' && rnd() < spin ? pow(R, 1 + Math.floor(rnd() * 3)) : I }; });
    const ans = move(g, k), kAns = key(ans);
    if (kAns === key(g)) return null;
    const turned = (c, d) => c && { t: c.t, m: mul(pow(R, d), c.m) };
    const changed = (a, b) => a.map((c, i) => (c && b[i] && c.t === b[i].t && canon(c.t, c.m) !== canon(b[i].t, b[i].m) ? i : -1)).filter((i) => i >= 0);
    const make = {
      wrong: () => move(g, k === 2 ? 1 : -k), wrong2: () => move(g, k === 2 ? 3 : 2), orig: () => g,
      pos: () => move(g, k, false, true), icons: () => move(g, k, true, false), mirror: () => mirror(ans),
      swap: () => { const f = ans.map((c, i) => (c ? i : -1)).filter((i) => i >= 0), [a, b] = mix(f); const o = ans.slice(); [o[a], o[b]] = [o[b], o[a]]; return o; },
      // ひとつだけ まわしわすれ
      one: () => { const p = move(g, k, false, true), d = changed(ans, p); if (!d.length) return null; const i = pick(d), o = ans.slice(); o[i] = p[i]; return o; },
      // ひとつだけ はんたいに まわした
      oneback: () => { const p = ans.map((c) => turned(c, k === 2 ? 1 : -2 * k)), d = changed(ans, p); if (!d.length) return null; const i = pick(d), o = ans.slice(); o[i] = p[i]; return o; },
    };
    const opts = [ans], seen = new Set([kAns]), used = [];
    for (const kind of kinds) {
      if (opts.length > want) break;
      const o = make[kind](); if (!o) continue; const ko = key(o); if (seen.has(ko)) continue;
      seen.add(ko); opts.push(o); used.push(kind);
    }
    if (opts.length !== want + 1) return null;
    const order = mix([...opts.keys()]);
    return { n, k, g, ans: order.indexOf(0), opts: order.map((i) => opts[i]), kinds: order.map((i) => (i ? used[i - 1] : 'ans')), id: key(g) + '/' + k };
  }
  // 20もん。おなじ もんだいは ださない
  function make(level, count = 20, rnd = Math.random) {
    const out = [], ids = new Set();
    for (let tries = 0; out.length < count && tries < 5000; tries++) { const q = make1(level, rnd); if (q && !ids.has(q.id)) { ids.add(q.id); out.push(q); } }
    return out;
  }
  root.KAITEN = { ICONS, NAMES, SYM, I, R, F, mul, pow, canon, key, move, mirror, make, make1 };
})(typeof window !== 'undefined' ? window : globalThis);
