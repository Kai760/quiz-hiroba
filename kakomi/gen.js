'use strict';
// かこみクイズの もんだいを つくる（ぶらうざでも てすとでも つかう）
// わく（まる・さんかく・しかく）と いきものを ならべて、「この わくの なかに いくつ？」を きく。
// いきものは わくの せんから はなして おく（どの わくに はいっているか まよわない）。
(function (root) {
  const R = 6.8; // いきものの はんぶんの おおきさ（ばんは 100×100）
  const M = R + .9; // わくの せんから これだけ はなす
  const GAP = 2 * R + .2; // いきもの どうしの きょり

  const SH = {
    maru: { col: '#22a447', name: 'みどりの まる' },
    sankaku: { col: '#ec3b30', name: 'あかい さんかく' },
    shikaku: { col: '#2a78e4', name: 'あおい しかく' },
  };
  const ANI = {
    chou: 'ちょうちょ', neko: 'ねこ', hiyoko: 'ひよこ', penguin: 'ぺんぎん',
    hamster: 'はむすたー', kani: 'かに', kame: 'かめ', usagi: 'うさぎ', risu: 'りす',
  };
  const PAIRS = [['neko', 'hiyoko'], ['chou', 'kani'], ['usagi', 'penguin'], ['kame', 'hamster']];

  /* ───────── かたち ───────── */
  const C = (cx, cy, r) => ({ t: 'c', cx, cy, r });
  const P = (...pts) => ({ t: 'p', pts });
  const box = (x0, y0, x1, y1) => P([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
  function segDist(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l; t = Math.max(0, Math.min(1, t));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  function inPoly(p, pts) {
    let s = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) s = !s;
    }
    return s;
  }
  // 1：なか、0：そと、-1：せんに ちかすぎる
  function side(s, p) {
    if (s.t === 'c') { const d = Math.hypot(p[0] - s.cx, p[1] - s.cy) - s.r; return d <= -M ? 1 : d >= M ? 0 : -1; }
    let d = Infinity; for (let i = 0; i < s.pts.length; i++) d = Math.min(d, segDist(p, s.pts[i], s.pts[(i + 1) % s.pts.length]));
    return d < M ? -1 : inPoly(p, s.pts) ? 1 : 0;
  }
  const path = (s) => s.t === 'c'
    ? `M${s.cx - s.r} ${s.cy}a${s.r} ${s.r} 0 1 0 ${2 * s.r} 0a${s.r} ${s.r} 0 1 0 ${-2 * s.r} 0Z`
    : 'M' + s.pts.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z';
  const flipV = (s) => (s.t === 'c' ? { ...s, cy: 100 - s.cy } : { ...s, pts: s.pts.map(([x, y]) => [x, 100 - y]).reverse() });
  const flip = (s) => (s.t === 'c' ? { ...s, cx: 100 - s.cx } : { ...s, pts: s.pts.map(([x, y]) => [100 - x, y]).reverse() });
  const move = (s, dx, dy) => (s.t === 'c' ? { ...s, cx: s.cx + dx, cy: s.cy + dy } : { ...s, pts: s.pts.map(([x, y]) => [x + dx, y + dy]) });

  /* ───────── わくの ならべかた（A・B・C は やくわり。k は かたちの しゅるい） ───────── */
  // ひとつ
  const ONE = [
    { A: ['maru', C(50, 50, 29)] },
    { A: ['sankaku', P([50, 12], [90, 84], [10, 84])] },
    { A: ['shikaku', box(22, 22, 78, 78)] },
  ];
  // ふたつ（かさなる）
  const TWO = [
    { A: ['maru', C(37, 38, 29)], B: ['sankaku', P([30, 44], [97, 44], [64, 97])] }, // えほんと おなじ かたち
    { A: ['maru', C(35, 50, 30)], B: ['shikaku', box(46, 18, 95, 82)] },
    { A: ['shikaku', box(4, 6, 62, 64)], B: ['maru', C(66, 64, 31)] },
    { A: ['sankaku', P([33, 3], [64, 66], [2, 66])], B: ['shikaku', box(38, 38, 96, 96)] },
    { A: ['maru', C(36, 60, 30)], B: ['sankaku', P([66, 3], [97, 72], [35, 72])] },
  ];
  // みっつ：まんなかの まる(A) に しかく(B) と さんかく(C) が かさなる（B と C は かさならない）
  const THREE = [
    { A: ['maru', C(54, 54, 31)], B: ['shikaku', box(3, 3, 47, 47)], C: ['sankaku', P([66, 38], [97, 97], [35, 97])] }, // えほんと おなじ
    { A: ['maru', C(50, 50, 30)], B: ['shikaku', box(54, 3, 97, 44)], C: ['sankaku', P([24, 44], [52, 97], [3, 97])] },
  ];
  function place(tpl, rnd) {
    const mir = rnd() < .5, up = rnd() < .3, dx = (rnd() - .5) * 2, dy = (rnd() - .5) * 2, out = {};
    for (const [role, [k, s0]] of Object.entries(tpl)) { let s = s0; if (mir) s = flip(s); if (up) s = flipV(s); out[role] = { k, ...move(s, dx, dy) }; }
    return out;
  }
  // ばしょごとの こうほの てん（ROLES の じゅんの ビット。0 は どの わくにも はいっていない）
  function grid(sh) {
    const roles = Object.keys(sh), pool = {};
    for (let y = R + 1; y <= 100 - R - 1; y += 1.3) for (let x = R + 1; x <= 100 - R - 1; x += 1.3) {
      let bits = 0, ok = true;
      roles.forEach((r, i) => { const v = side(sh[r], [x, y]); if (v < 0) ok = false; else if (v) bits |= 1 << i; });
      if (ok) (pool[bits] = pool[bits] || []).push([x, y]);
    }
    return { roles, pool };
  }

  /* ───────── もんだいの かた ───────── */
  // n：ばしょ（ビット）ごとの かず［さいしょう, さいだい］。ask：かぞえる ばしょ。miss：よくある まちがい
  const A = 1, B = 2, Cc = 4;
  const TYPES = {
    // かんたん：わく ひとつ
    in1: { lv: 0, tpl: ONE, n: { [A]: [2, 6], 0: [1, 5] }, ask: [A], miss: [[0], [0, A]], say: (s) => [[s.A, 'の なかに いくつ？'], `${s.A.name}の なかに、#は いくつ いるかな？`] },
    out1: { lv: 1, tpl: ONE, n: { [A]: [1, 5], 0: [2, 5] }, ask: [0], miss: [[A], [0, A]], say: (s) => [[s.A, 'の そとに いくつ？'], `${s.A.name}の そとに、#は いくつ いるかな？`] },
    // ふつう：わく ふたつ
    inA: { lv: 0, tpl: TWO, n: { [A]: [1, 4], [B]: [1, 4], [A | B]: [1, 3], 0: [0, 3] }, ask: [A, A | B], miss: [[A], [A | B], [B, A | B], [A, B, A | B]], say: (s) => [[s.A, 'の なかに いくつ？'], `${s.A.name}の なかに、#は いくつ いるかな？`] },
    inB: { lv: 0, tpl: TWO, n: { [A]: [1, 4], [B]: [1, 4], [A | B]: [1, 3], 0: [0, 3] }, ask: [B, A | B], miss: [[B], [A | B], [A, A | B], [A, B, A | B]], say: (s) => [[s.B, 'の なかに いくつ？'], `${s.B.name}の なかに、#は いくつ いるかな？`] },
    both: { lv: 1, tpl: TWO, n: { [A]: [1, 4], [B]: [1, 4], [A | B]: [1, 4], 0: [0, 2] }, ask: [A | B], miss: [[A], [B], [A, A | B], [B, A | B]], say: (s) => [[s.A, 'にも ', s.B, 'にも はいっているのは いくつ？'], `${s.A.name}にも、${s.B.name}にも はいっている #は いくつ かな？`] },
    none: { lv: 2, tpl: TWO, n: { [A]: [1, 3], [B]: [1, 3], [A | B]: [1, 2], 0: [1, 4] }, ask: [0], miss: [[A | B], [A, B], [A], [B]], say: (s) => [[s.A, 'にも ', s.B, 'にも はいっていないのは いくつ？'], `${s.A.name}にも、${s.B.name}にも はいっていない #は いくつ かな？`] },
    // むずかしい（えほんと おなじ）
    onlyA: { lv: 0, tpl: TWO, n: { [A]: [1, 4], [B]: [1, 4], [A | B]: [1, 3], 0: [0, 2] }, ask: [A], miss: [[A, A | B], [A | B], [B]], say: (s) => [[s.A, 'だけに はいっているのは いくつ？'], `${s.A.name}だけに はいっている #は いくつ かな？`] },
    onlyAB: { lv: 1, tpl: TWO, n: { [A]: [1, 4], [B]: [1, 4], [A | B]: [1, 3], 0: [0, 2] }, ask: [A, B], miss: [[A], [B], [A, B, A | B], [A | B]], say: (s) => [[s.A, 'だけと ', s.B, 'だけ、', { br: 1 }, 'あわせて いくつ？'], `${s.A.name}だけに はいっている #と、${s.B.name}だけに はいっている #を、あわせると いくつ かな？`] },
    kind: { lv: 1, tpl: TWO, two: true, n: { [A]: [2, 5], [B]: [1, 4], [A | B]: [1, 3], 0: [0, 2] }, ask: [A, A | B], miss: ['all', 'other', [A]], say: (s, a) => [[s.A, 'の なかの ', { ani: a }, 'は いくつ？'], `${s.A.name}の なかに、${ANI[a]}は いくつ いるかな？`] },
    onlyC: { lv: 2, tpl: THREE, n: { [A]: [1, 4], [B]: [1, 2], [A | B]: [1, 2], [Cc]: [1, 3], [A | Cc]: [1, 3], 0: [0, 2] }, ask: [A], miss: [[A, A | B, A | Cc], [A | B, A | Cc], [A, A | B], [A, A | Cc]], say: (s) => [[s.A, 'だけに はいっているのは いくつ？'], `${s.A.name}だけに はいっている #は いくつ かな？`] },
    inC: { lv: 2, tpl: THREE, n: { [A]: [1, 3], [B]: [1, 2], [A | B]: [1, 2], [Cc]: [1, 3], [A | Cc]: [1, 3], 0: [0, 2] }, ask: [A, A | B, A | Cc], miss: [[A], [A, A | B], [A, A | Cc], [A, B, A | B, Cc, A | Cc]], say: (s) => [[s.A, 'の なかに いくつ？'], `${s.A.name}の なかに、#は いくつ いるかな？`] },
    pairs: { lv: 3, tpl: THREE, n: { [A]: [1, 3], [B]: [1, 2], [A | B]: [1, 3], [Cc]: [1, 3], [A | Cc]: [1, 3], 0: [0, 1] }, ask: [A | B, A | Cc], miss: [[A | B], [A | Cc], [A, A | B, A | Cc], [B, A | B, Cc, A | Cc]],
      say: (s) => [[s.A, 'にも ', s.B, 'にも はいっているのと、', { br: 1 }, s.A, 'にも ', s.C, 'にも はいっているのを あわせて いくつ？'], `${s.A.name}にも ${s.B.name}にも はいっている #と、${s.A.name}にも ${s.C.name}にも はいっている #を、あわせると いくつ かな？`] },
  };
  const LEVELS = {
    easy: { opts: 3, max: 7, total: 10, deck: { in1: 12, out1: 8 } },
    normal: { opts: 4, max: 8, total: 12, deck: { inA: 6, inB: 4, both: 6, none: 4 } },
    hard: { opts: 4, max: 9, total: 14, deck: { onlyA: 3, onlyAB: 4, kind: 3, onlyC: 3, inC: 2, pairs: 5 } },
  };

  function rngOf(rnd) {
    const int = (n) => Math.floor(rnd() * n);
    return { int, pick: (a) => a[int(a.length)], between: ([lo, hi]) => lo + int(hi - lo + 1), mix: (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; } };
  }

  // ひとつ つくる（うまく いかなければ null）
  function make1(name, level, rnd = Math.random) {
    const Rg = rngOf(rnd), T = TYPES[name], L = LEVELS[level];
    const sh = place(Rg.pick(T.tpl), rnd), { roles, pool } = grid(sh);
    const want = {}; for (const [b, lim] of Object.entries(T.n)) want[b] = Rg.between(lim);
    const total = Object.values(want).reduce((a, b) => a + b, 0);
    if (total > L.total || total < 4) return null;
    // ならべる（いきもの どうしは はなす）
    const pts = [];
    for (const [b, k] of Object.entries(want)) {
      const c = pool[b] || []; let got = 0, tries = 0;
      while (got < k && tries++ < 400) {
        const p = c[Rg.int(c.length)]; if (!p) break;
        if (pts.every((q) => Math.hypot(q.x - p[0], q.y - p[1]) >= GAP)) { pts.push({ x: p[0], y: p[1], b: +b }); got++; }
      }
      if (got < k) return null;
    }
    // いきもの
    let kinds, ask = null;
    if (T.two) {
      kinds = Rg.mix(Rg.pick(PAIRS));
      ask = kinds[0];
      // どちらの しゅるいも、きかれた わくの なかに 1ぴき いじょう
      const inAsk = Rg.mix(pts.filter((p) => T.ask.includes(p.b)));
      if (inAsk.length < 3) return null;
      inAsk.forEach((p, i) => { p.a = i === 0 ? kinds[1] : i === 1 ? kinds[0] : Rg.pick(kinds); });
      pts.filter((p) => !T.ask.includes(p.b)).forEach((p) => { p.a = Rg.pick(kinds); });
    } else { kinds = [Rg.pick(Object.keys(ANI))]; pts.forEach((p) => { p.a = kinds[0]; }); }
    pts.forEach((p) => { p.f = rnd() < .5; p.r = Math.round((rnd() - .5) * 24); });
    const cnt = (bits, a) => pts.filter((p) => bits.includes(p.b) && (!a || p.a === a)).length;
    const ans = cnt(T.ask, ask);
    if (ans < 1 || ans > L.max) return null;
    // こたえの えらびかた：よくある まちがい → ±1 → ±2
    const all = Object.keys(pool).map(Number);
    const miss = T.miss.map((m) => (m === 'all' ? cnt(T.ask) : m === 'other' ? cnt(T.ask, kinds[1]) : cnt(m, ask)));
    const cand = [...Rg.mix(miss), ...Rg.mix([ans - 1, ans + 1]), ...Rg.mix([ans - 2, ans + 2]), ans + 3];
    const opts = [ans];
    for (const v of cand) if (opts.length < L.opts && v >= 1 && v <= 12 && !opts.includes(v)) opts.push(v);
    if (opts.length < L.opts) return null;
    opts.sort((a, b) => a - b);
    const S = {}; for (const r of roles) S[r] = { ...SH[sh[r].k], k: sh[r].k, role: r };
    const [parts, voice] = T.say(S, ask);
    const ani = ANI[ask || kinds[0]];
    return {
      name, lv: T.lv, roles, shapes: roles.map((r) => ({ role: r, k: sh[r].k, col: SH[sh[r].k].col, d: path(sh[r]) })),
      pts, kinds, kind: ask, askBits: T.ask, ans, opts, parts, voice: voice.replace(/#/g, ani), ani, all,
    };
  }

  function make(level, rnd = Math.random) {
    const L = LEVELS[level], names = [], R = rngOf(rnd);
    for (const [k, c] of Object.entries(L.deck)) for (let i = 0; i < c; i++) names.push(k);
    // やさしい かたから じゅんに（すこし まぜる）
    const order = names.map((n) => ({ n, s: TYPES[n].lv + rnd() * 1.6 })).sort((a, b) => a.s - b.s).map((x) => x.n);
    for (let i = 1; i < order.length; i++) if (order[i] === order[i - 1]) { const j = order.findIndex((x, k) => k > i && x !== order[i]); if (j > 0) [order[i], order[j]] = [order[j], order[i]]; }
    const out = [];
    for (const n of order) {
      let q = null;
      for (let t = 0; t < 400 && !q; t++) { q = make1(n, level, rnd); if (q && out.length && out[out.length - 1].kinds[0] === q.kinds[0] && t < 50) q = null; }
      if (!q) throw new Error('make ' + n);
      out.push(q);
    }
    void R;
    return out;
  }

  root.KAKOMI = { SH, ANI, TYPES, LEVELS, R, M, make, make1, side, grid, place, ONE, TWO, THREE, path };
})(typeof window !== 'undefined' ? window : globalThis);
