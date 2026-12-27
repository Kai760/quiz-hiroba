'use strict';
// きまりクイズの もんだいを つくる（ぶらうざでも てすとでも つかう）
(function (root) {
  const INK = '#3a2d22';
  const COL = { r: '#ff4f4f', b: '#3d8bff', g: '#2fb84a', o: '#ff9a1f', p: '#a45cf0' };
  const mod = (a, n) => ((a % n) + n) % n;
  const r2 = (v) => +v.toFixed(2);
  const path = (pts) => 'M' + pts.map((p) => r2(p[0]) + ' ' + r2(p[1])).join('L') + 'Z';
  const mid = (pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  const reg = (pts, r) => ({ d: path(pts), c: mid(pts), r, pts });

  /* ───────── わく（くぎられた かたち）。ばしょの ばんごうは とけいまわり ───────── */
  function strip(n, len, thick, vertical) {
    const a = 50 - len / 2, w = len / n, t0 = 50 - thick / 2, t1 = 50 + thick / 2, R = [];
    for (let i = 0; i < n; i++) {
      const s = a + i * w, e = s + w;
      R.push(reg(vertical ? [[t0, s], [t1, s], [t1, e], [t0, e]] : [[s, t0], [e, t0], [e, t1], [s, t1]], Math.min(w, thick) * .36));
    }
    return R;
  }
  const sq = (x, y, w) => [[x, y], [x + w, y], [x + w, y + w], [x, y + w]];
  const KINDS = {
    bar2: { R: strip(2, 84, 44), names: ['ひだり', 'みぎ'] },
    col2: { R: strip(2, 84, 44, true), names: ['うえ', 'した'] },
    bar3: { R: strip(3, 90, 32), names: ['ひだり', 'まんなか', 'みぎ'] },
    col3: { R: strip(3, 90, 32, true), names: ['うえ', 'まんなか', 'した'] },
    bar4: { R: strip(4, 92, 28) },
    col4: { R: strip(4, 92, 34, true) },
    col5: { R: strip(5, 92, 30, true) },
    sq4: { R: [sq(8, 8, 42), sq(50, 8, 42), sq(50, 50, 42), sq(8, 50, 42)].map((p) => reg(p, 14)), names: ['ひだりうえ', 'みぎうえ', 'みぎした', 'ひだりした'] },
  };
  { // 3×3 の そとまわり（まんなかは つかわない）
    const w = 88 / 3, at = (r, c) => sq(6 + c * w, 6 + r * w, w);
    KINDS.ring8 = { R: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [1, 0]].map(([r, c]) => reg(at(r, c), 10)), deco: [path(at(1, 1))], gray: true };
  }
  { // さんかく：かどの さんかく 3つ（うえ・みぎした・ひだりした）と まんなか
    const T = [50, 7], Rt = [95, 86], L = [5, 86], m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], TR = m(T, Rt), RL = m(Rt, L), LT = m(L, T);
    KINDS.tri = { R: [reg([T, TR, LT], 11), reg([Rt, RL, TR], 11), reg([L, LT, RL], 11)], deco: [path([TR, RL, LT])], names: ['うえ', 'みぎした', 'ひだりした'] };
  }
  { // まる：ななめの せんで 4つ（うえ・みぎ・した・ひだり）
    const r = 44, p = (a) => [50 + r * Math.cos(a * Math.PI / 180), 50 + r * Math.sin(a * Math.PI / 180)];
    KINDS.pie4 = {
      R: [-90, 0, 90, 180].map((a) => { const s = p(a - 45), e = p(a + 45); return { d: `M50 50L${r2(s[0])} ${r2(s[1])}A${r} ${r} 0 0 1 ${r2(e[0])} ${r2(e[1])}Z`, c: [50 + 25 * Math.cos(a * Math.PI / 180), 50 + 25 * Math.sin(a * Math.PI / 180)], r: 12 }; }),
      names: ['うえ', 'みぎ', 'した', 'ひだり'],
    };
  }
  { // まる：たて・よこの せんで 4つ（ひだりうえ・みぎうえ・みぎした・ひだりした）
    const r = 44, p = (a) => [50 + r * Math.cos(a * Math.PI / 180), 50 + r * Math.sin(a * Math.PI / 180)];
    KINDS.pieq = {
      R: [-135, -45, 45, 135].map((a) => { const s = p(a - 45), e = p(a + 45); return { d: `M50 50L${r2(s[0])} ${r2(s[1])}A${r} ${r} 0 0 1 ${r2(e[0])} ${r2(e[1])}Z`, c: [50 + 23 * Math.cos(a * Math.PI / 180), 50 + 23 * Math.sin(a * Math.PI / 180)], r: 12 }; }),
      names: ['ひだりうえ', 'みぎうえ', 'みぎした', 'ひだりした'],
    };
  }
  { // ろっかっけい：まんなかから 6つの さんかく
    const v = (k) => [50 + 46 * Math.cos((-90 + 60 * k) * Math.PI / 180), 50 + 46 * Math.sin((-90 + 60 * k) * Math.PI / 180)];
    KINDS.hex6 = { R: [0, 1, 2, 3, 4, 5].map((k) => reg([[50, 50], v(k), v(k + 1)], 10.5)) };
  }
  { // ろっかっけい（たいらな うえ）：うえ・みぎうえ・みぎした・した・ひだりした・ひだりうえ（とけいまわり）
    const v = (k) => [50 + 46 * Math.cos((-120 + 60 * k) * Math.PI / 180), 50 + 46 * Math.sin((-120 + 60 * k) * Math.PI / 180)];
    KINDS.hexf = { R: [0, 1, 2, 3, 4, 5].map((k) => reg([[50, 50], v(k), v(k + 1)], 10.5)) };
  }
  KINDS.arrow = { R: [] };
  const DIRS = ['うえ', 'みぎうえ', 'みぎ', 'みぎした', 'した', 'ひだりした', 'ひだり', 'ひだりうえ'];

  /* ───────── え（svg） ───────── */
  const MARK = {
    dot: (r) => `<circle r="${r2(r * .78)}" fill="${INK}"/>`,
    maru: (r) => `<circle r="${r2(r * .7)}" fill="#fff" fill-opacity=".001" stroke="#f0382e" stroke-width="${r2(r * .34)}"/>`,
    batsu: (r) => { const a = r2(r * .62); return `<path d="M${-a} ${-a}L${a} ${a}M${a} ${-a}L${-a} ${a}" stroke="#1d6fe0" stroke-width="${r2(r * .34)}" stroke-linecap="round"/>`; },
  };
  // くろい さんかく：ますと おなじ むき（うえむきの ますでは ▲、したむきの ますでは ▼）
  const triMark = (g) => `<path d="${path(g.pts.map((p) => [(p[0] - g.c[0]) * .5, (p[1] - g.c[1]) * .5]))}" fill="${INK}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
  const markSvg = (k, m) => { const g = KINDS[k].R[m.p]; return m.s === 'tri' ? triMark(g) : MARK[m.s](g.r); };
  const ARROW = `<path d="M50 12L80 44H62V86H38V44H20Z" fill="#ff9a1f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  function svg(f) {
    const K = KINDS[f.k];
    if (f.k === 'arrow') return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="#fff" stroke="${INK}" stroke-width="3.2"/><g class="ar" style="transform-origin:50px 50px;transform:rotate(${f.d * 45}deg)">${ARROW}</g></svg>`;
    const fill = {}; for (const m of f.m) if (m.s === 'fill') fill[m.p] = COL[m.c];
    let s = '<svg viewBox="0 0 100 100" aria-hidden="true">';
    for (const d of K.deco || []) s += `<path d="${d}" fill="${K.gray ? '#e9e4dc' : '#fff'}"/>`;
    K.R.forEach((g, i) => { s += `<path class="rg" d="${g.d}" style="fill:${fill[i] || '#fff'}"/>`; });
    s += `<path d="${[...K.R.map((g) => g.d), ...(K.deco || [])].join('')}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>`;
    for (const m of f.m) if (m.s !== 'fill') { const g = K.R[m.p]; s += `<g class="mk" data-id="${m.id}" style="transform:translate(${r2(g.c[0])}px,${r2(g.c[1])}px)">${markSvg(f.k, m)}</g>`; }
    return s + '</svg>';
  }
  const key = (f) => f.k + (f.k === 'arrow' ? f.d : '') + ':' + f.m.map((m) => m.s + (m.c || '') + m.p).sort().join(',');
  // おなじ ますに ○と× が かさならない（ぬりの うえの ● は よい）
  const ok = (f) => { const u = f.m.filter((m) => m.s !== 'fill').map((m) => m.p), v = f.m.filter((m) => m.s === 'fill').map((m) => m.p); return new Set(u).size === u.length && new Set(v).size === v.length; };

  /* ───────── きまり（ばんごう i → あたい）───────── */
  const cyc = (a, step, n) => (i) => mod(a + step * i, n);
  const seqf = (list, a = 0) => (i) => list[mod(a + i, list.length)];
  const ping = (n) => [...Array(n).keys(), ...Array.from({ length: n - 2 }, (_, j) => n - 2 - j)];
  const range = (n) => [...Array(n).keys()];
  // あたい（attr）：pos（ばしょ）、col（いろ）、dir（やじるしの むき）
  const pos = (id, s, c, get, per, extra) => ({ t: 'pos', id, s, c, get, per, extra });
  const col = (of, get, per, extra) => ({ t: 'col', of, get, per, extra });
  const dir = (get, per, extra) => ({ t: 'dir', get, per, extra });
  function build(k, attrs, vals) {
    const f = { k, m: [], d: 0 };
    attrs.forEach((a, j) => {
      if (a.t === 'dir') f.d = vals[j];
      else if (a.t === 'pos') { const cj = attrs.findIndex((b) => b.t === 'col' && b.of === a.id); const c = cj >= 0 ? vals[cj] : a.c; for (const p of [].concat(vals[j])) f.m.push({ p, s: a.s, c: a.s === 'fill' ? c : undefined, id: a.id }); }
    });
    return f;
  }

  /* ───────── もんだいの かた ───────── */
  const CW = 'とけいの はりと おなじ むきに、ひとつずつ まわって いるね';
  const CCW = 'とけいの はりと はんたいの むきに、ひとつずつ まわって いるね';
  function TEMPLATES(R) {
    const { pick, int, chance } = R, fc = () => pick(['r', 'b', 'g', 'o', 'p']);
    const one = (k, s, f, per, n) => [pos(0, s, fc(), f, per, range(n))];
    const alt2 = () => { const k = pick(['bar2', 'col2']), a = int(2), N = KINDS[k].names; return { k, P: 2, attrs: one(k, 'fill', cyc(a, 1, 2), 2, 2), expl: `${N[a]} と ${N[1 - a]} が こうたいばんこ だね` }; };
    const ends3 = () => { const k = pick(['bar3', 'col3']), a = int(2) * 2, N = KINDS[k].names; return { k, P: 2, attrs: one(k, 'fill', seqf([a, 2 - a]), 2, 3), expl: `${N[a]} と ${N[2 - a]} が こうたいばんこ だね` }; };
    const sqalt = () => { const a = int(4), b = mod(a + pick([1, 2, 3]), 4); return { k: 'sq4', P: 2, attrs: one('sq4', 'fill', seqf([a, b]), 2, 4), expl: 'ふたつの ばしょで こうたいばんこ だね' }; };
    const arralt = () => { const a = pick([0, 2]) + 4 * int(2); return { k: 'arrow', P: 2, attrs: [dir(seqf([a, mod(a + 4, 8)]), 2, [0, 2, 4, 6])], expl: `${DIRS[a]} と ${DIRS[mod(a + 4, 8)]} が こうたいばんこ だね` }; };
    const march = () => { const k = pick(['bar3', 'col3']), back = chance(.25), N = KINDS[k].names, o = back ? [2, 1, 0] : [0, 1, 2]; return { k, P: 3, attrs: one(k, 'fill', seqf(o), 3, 3), expl: `${N[o[0]]}、${N[o[1]]}、${N[o[2]]}、の じゅんばんを くりかえして いるね` }; };
    const tri = (both) => { const st = both && chance(.45) ? -1 : 1; return { k: 'tri', P: 3, attrs: one('tri', 'fill', cyc(both ? int(3) : 0, st, 3), 3, 3), expl: st > 0 ? CW : CCW }; };
    const rot4 = (k, s) => { const st = chance(.35) ? -1 : 1; return { k, P: 4, attrs: one(k, s, cyc(int(4), st, 4), 4, 4), expl: st > 0 ? CW : CCW }; };
    const arr4 = () => { const st = chance(.35) ? -2 : 2; return { k: 'arrow', P: 4, attrs: [dir(cyc(2 * int(4), st, 8), 4, [0, 2, 4, 6])], expl: `やじるしが、${st > 0 ? 'とけいの はりと おなじ' : 'とけいの はりと はんたいの'} むきに くるっと まわって いるね` }; };
    const ping3 = () => { const k = pick(['bar3', 'col3']); return { k, P: 4, attrs: one(k, 'fill', seqf(ping(3), int(4)), 4, 3), expl: 'はしまで いったら もどって くる、いったり きたり だね' }; };
    const ping5 = () => { const k = pick(['col4', 'col5', 'bar4']), n = KINDS[k].R.length, P = 2 * (n - 1); return { k, P, attrs: one(k, 'fill', seqf(ping(n), int(P)), P, n), expl: 'はしまで いったら もどって くる、いったり きたり だね' }; };
    // ○ と ×
    const ox = (k, n, sa, sb, expl) => {
      const a = int(n); let b; do b = int(n); while (b === a);
      return { k, attrs: [pos(0, 'maru', null, cyc(a, sa, n), n / gcd(n, Math.abs(sa)), range(n)), pos(1, 'batsu', null, typeof sb === 'function' ? sb(b) : cyc(b, sb, n), typeof sb === 'function' ? 2 : n / gcd(n, Math.abs(sb)), range(n))], expl };
    };
    return {
      // かんたん：さいごの ひとつだけ
      alt2: { lv: 0, n: 6, blank: 'last', make: alt2 },
      ends3: { lv: 1, n: 6, blank: 'last', make: ends3 },
      arralt: { lv: 1, n: 6, blank: 'last', make: arralt },
      march: { lv: 2, n: 7, blank: 'last', make: march },
      sqalt: { lv: 2, n: 6, blank: 'last', make: sqalt },
      tri0: { lv: 3, n: 7, blank: 'last', make: () => tri(false) },
      // ふつう：さいご、または かんたんな きまりの とちゅう
      midalt: { lv: 1, n: 7, blank: 'mid', make: () => pick([ends3, sqalt, arralt])() },
      midmarch: { lv: 2, n: 8, blank: 'mid', make: march },
      tri: { lv: 2, n: 7, blank: 'last', make: () => tri(true) },
      arr4: { lv: 3, n: 9, blank: 'last', make: arr4 },
      sq4: { lv: 3, n: 9, blank: 'last', make: () => rot4('sq4', pick(['fill', 'fill', 'dot'])) },
      pie4: { lv: 3, n: 9, blank: 'last', make: () => rot4('pie4', 'fill') },
      ping3: { lv: 4, n: 9, blank: 'last', make: ping3 },
      // むずかしい：とちゅうの くうらん
      sq4ox: { lv: 1, n: 9, blank: 'mid', make: () => { const s = chance(.3) ? -1 : 1; return { ...ox('sq4', 4, s, s, s > 0 ? 'まるも ばつも、とけいの はりと おなじ むきに ひとつずつ うごいて いるね' : 'まるも ばつも、とけいの はりと はんたいの むきに ひとつずつ うごいて いるね'), P: 4 }; } },
      sq4col: { lv: 1, n: 9, blank: 'mid', make: () => { const st = chance(.3) ? -1 : 1, c = pick([['r', 'b'], ['b', 'r'], ['o', 'g']]); return { k: 'sq4', P: 4, attrs: [pos(0, 'fill', c[0], cyc(int(4), st, 4), 4, range(4)), col(0, seqf(c), 2, c)], expl: `${st > 0 ? 'とけいまわり' : 'はんたいまわり'}に うごきながら、いろが こうたいばんこ だね` }; } },
      tricol: { lv: 2, n: 8, blank: 'mid', make: () => { const c = pick([['r', 'b'], ['g', 'o']]); return { k: 'tri', P: 6, attrs: [pos(0, 'fill', c[0], cyc(int(3), 1, 3), 3, range(3)), col(0, seqf(c), 2, c)], expl: 'とけいまわりに うごきながら、いろが こうたいばんこ だね' }; } },
      hex1: { lv: 2, n: 10, blank: 'mid', make: () => rot4hex() },
      ping5: { lv: 2, n: 10, blank: 'mid', make: ping5 },
      ring8: { lv: 3, n: 10, blank: 'mid', make: () => { const st = chance(.3) ? -1 : 1; return { k: 'ring8', P: 8, attrs: [pos(0, 'dot', null, cyc(int(8), st, 8), 8, range(8))], expl: `まわりの ますを、${st > 0 ? CW : CCW}` }; } },
      arr8: { lv: 3, n: 10, blank: 'mid', make: () => { const st = chance(.3) ? -1 : 1; return { k: 'arrow', P: 8, attrs: [dir(cyc(int(8), st, 8), 8, range(8))], expl: `やじるしが、${st > 0 ? 'とけいの はりと おなじ' : 'とけいの はりと はんたいの'} むきに、すこしずつ まわって いるね` }; } },
      hexox1: { lv: 3, n: 10, blank: 'mid', make: () => ({ ...ox('hex6', 6, 1, 1, 'まるも ばつも、とけいまわりに ひとつずつ うごいて いるね'), P: 6 }) },
      hexox2: { lv: 4, n: 8, blank: 'mid', make: () => ({ ...ox('hex6', 6, 2, 2, 'まるも ばつも、ひとつ とばしで、とけいまわりに うごいて いるね'), P: 3 }) },
      // ワークブックの「どんな ならびかた」：くうらんが 2つ（？と、うらがえしの かーど）
      piedot: { lv: 1, n: 10, blank: 'pair', make: () => { const st = chance(.3) ? -1 : 1; return { k: 'pieq', P: 4, attrs: one('pieq', 'dot', cyc(int(4), st, 4), 4, 4), expl: `くろい まるが、${st > 0 ? CW : CCW}` }; } },
      pieox: { lv: 2, n: 10, blank: 'pair', make: () => { const a = int(4), st = chance(.3) ? -1 : 1; return { k: 'pieq', P: 4, attrs: [pos(0, 'maru', null, cyc(a, st, 4), 4, range(4)), pos(1, 'batsu', null, cyc(a + 2, st, 4), 4, range(4))], expl: `まると ばつが むかいあった まま、${st > 0 ? 'とけいまわり' : 'はんたいまわり'}に まわって いるね` }; } },
      sqdx: { lv: 2, n: 10, blank: 'pair', make: () => { const a = int(4), st = chance(.3) ? -1 : 1, d = pick([1, -1]); return { k: 'sq4', P: 4, attrs: [pos(0, 'dot', null, cyc(a, st, 4), 4, range(4)), pos(1, 'batsu', null, cyc(a + d, st, 4), 4, range(4))], expl: `くろい まると ばつが となりどうしの まま、${st > 0 ? 'とけいまわり' : 'はんたいまわり'}に まわって いるね` }; } },
      hex3: { lv: 3, n: 10, blank: 'pair', make: () => { const h = R.mix(range(6)); return { k: 'hexf', P: 3, attrs: [pos(0, 'maru', null, cyc(h[0], 2, 6), 3, range(6)), pos(1, 'dot', null, cyc(h[1], 2, 6), 3, range(6)), pos(2, 'batsu', null, cyc(h[2], 2, 6), 3, range(6))], expl: 'まるも くろい まるも ばつも、ひとつ とばしで、とけいまわりに うごいて いるね' }; } },
      hex3b: { lv: 4, n: 10, blank: 'pair', make: () => { const a = int(6), b = mod(a + pick([2, 4]), 6), c = mod(a + pick([1, 3, 5]), 6); return { k: 'hexf', P: 3, attrs: [pos(0, 'maru', null, cyc(a, 2, 6), 3, range(6)), pos(1, 'dot', null, cyc(b, 2, 6), 3, range(6)), pos(2, 'batsu', null, cyc(c, -2, 6), 3, range(6))], expl: 'まると くろい まるは とけいまわり、ばつは はんたいまわりに、どれも ひとつ とばしで うごいて いるね' }; } },
      hextri: { lv: 3, n: 10, blank: 'pair', make: () => { const a = int(6), b = mod(a + pick([1, 3, 5]), 6), j = chance(.5) ? 1 : 2, per = j === 1 ? 6 : 3, w = j === 1 ? 'ひとつずつ' : 'ひとつ とばしで'; return { k: 'hexf', P: per, attrs: [pos(0, 'maru', null, cyc(a, j, 6), per, range(6)), pos(1, 'tri', null, cyc(b, -j, 6), per, range(6))], expl: `まるは とけいまわり、さんかくは はんたいまわりに、${w} うごいて いるね。さんかくの むきは、ますと おなじに なるよ` }; } },
      // おに
      sq4opp: { lv: 1, n: 9, blank: 'any', make: () => ({ ...ox('sq4', 4, 1, -1, 'まるは とけいまわり、ばつは はんたいまわりに うごいて いるね'), P: 4 }) },
      hexwin: { lv: 1, n: 9, blank: 'any', make: () => { const w = pick([2, 3]), a = int(6), st = chance(.3) ? -1 : 1, c = fc(); return { k: 'hex6', P: 6, attrs: [pos(0, 'fill', c, (i) => range(w).map((j) => mod(a + st * i + j, 6)).sort(), 6)], expl: `ぬった ところが ${w}こ ならんだ まま、${st > 0 ? 'とけいまわり' : 'はんたいまわり'}に うごいて いるね` }; } },
      grow: { lv: 2, n: 9, blank: 'any', make: () => { const a = int(4), st = chance(.3) ? -1 : 1, c = fc(); return { k: 'sq4', P: 4, attrs: [pos(0, 'fill', c, (i) => range(mod(i, 4) + 1).map((j) => mod(a + st * j, 4)).sort(), 4)], expl: `${st > 0 ? 'とけいまわり' : 'はんたいまわり'}に ひとつずつ ふえて、ぜんぶ ぬれたら また ひとつに もどるね` }; } },
      filldot: { lv: 2, n: 9, blank: 'any', make: () => (chance(.5)
        ? { k: 'sq4', P: 4, attrs: [pos(0, 'fill', fc(), cyc(int(4), 1, 4), 4, range(4)), pos(1, 'dot', null, cyc(int(4), -1, 4), 4, range(4))], expl: 'いろは とけいまわり、くろい まるは はんたいまわりに うごいて いるね' }
        : { k: 'hex6', P: 6, attrs: [pos(0, 'fill', fc(), cyc(int(6), 1, 6), 6, range(6)), pos(1, 'dot', null, cyc(int(6), 2, 6), 3, range(6))], expl: 'いろは ひとつずつ、くろい まるは ひとつ とばしで、とけいまわりに うごいて いるね' }) },
      hexopp: { lv: 3, n: 10, blank: 'any', make: () => ({ ...ox('hex6', 6, 1, -1, 'まるは とけいまわり、ばつは はんたいまわりに うごいて いるね'), P: 6 }) },
      hexjump: { lv: 3, n: 10, blank: 'any', make: () => ({ ...ox('hex6', 6, 1, (b) => seqf([b, mod(b + 3, 6)]), 'まるは とけいまわり、ばつは むかいがわと いったり きたり して いるね'), P: 6 }) },
      ringopp: { lv: 4, n: 10, blank: 'any', make: () => ({ ...ox('ring8', 8, 1, -1, 'まるは とけいまわり、ばつは はんたいまわりに うごいて いるね'), P: 8 }) },
      // 3×3 の ならび（あいきゅう てすと ふう）
      matA: { lv: 3, n: 9, blank: 'matrix', make: () => {
        const h = R.mix(range(6)), A = h.slice(0, 3), B = h.slice(3);
        return { k: 'hex6', P: 3, attrs: [pos(0, 'maru', null, (i) => A[i % 3], 0, range(6)), pos(1, 'batsu', null, (i) => B[Math.floor(i / 3)], 0, range(6))], expl: 'たてに みると まるが おなじ ばしょ、よこに みると ばつが おなじ ばしょ だね' };
      } },
      matB: { lv: 3, n: 9, blank: 'matrix', make: () => {
        const a = int(4), st = chance(.3) ? -1 : 1, c = fc();
        return { k: 'sq4', P: 3, attrs: [pos(0, 'fill', c, (i) => mod(a + st * (i % 3 + Math.floor(i / 3)), 4), 0, range(4))], expl: `みぎへ いくと ${st > 0 ? 'とけいまわり' : 'はんたいまわり'}に ひとつ、したの だんは ひとつ ずれて はじまるね` };
      } },
    };
    function rot4hex() { const st = chance(.3) ? -1 : 1; return { k: 'hex6', P: 6, attrs: one('hex6', pick(['fill', 'dot']), cyc(int(6), st, 6), 6, 6), expl: st > 0 ? CW : CCW }; }
  }
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);

  const LEVELS = {
    easy: { count: 12, opts: 3, deck: { alt2: 3, ends3: 2, arralt: 2, march: 2, sqalt: 1, tri0: 2 } },
    normal: { count: 12, opts: 4, deck: { midalt: 2, midmarch: 1, tri: 2, arr4: 2, sq4: 2, pie4: 1, ping3: 2 } },
    hard: { count: 12, opts: 4, deck: { sq4ox: 1, sq4col: 1, hex1: 1, ping5: 1, hexox2: 1, piedot: 1, pieox: 1, sqdx: 1, hex3: 2, hextri: 2 } },
    oni: { count: 12, opts: 4, deck: { sq4opp: 1, hexwin: 1, grow: 1, filldot: 1, hexopp: 1, hexjump: 1, ringopp: 1, matA: 2, matB: 1, hex3b: 2 } },
  };

  function rngOf(rnd) {
    const int = (n) => Math.floor(rnd() * n);
    return { int, pick: (a) => a[int(a.length)], chance: (p) => rnd() < p, mix: (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; } };
  }

  // ひとつ つくる（うまく いかなければ null）
  function make1(name, level, rnd) {
    const R = rngOf(rnd), T = TEMPLATES(R)[name], L = LEVELS[level], p = T.make(), n = T.n, mat = T.blank === 'matrix';
    const frames = range(n).map((i) => build(p.k, p.attrs, p.attrs.map((a) => a.get(i))));
    if (!frames.every(ok)) return null;
    // くうらんの ばしょ：どの あたいも、おなじ じゅんばんの ますが ほかに みえている こと
    // hide：うらがえしの かーど（みえない）。こたえの てがかりは、hide いがいの ますに ある こと
    const seen = (b, hide = -1) => mat || p.attrs.every((a) => !a.per || range(n).some((j) => j !== b && j !== hide && (j - b) % a.per === 0));
    let cand;
    if (T.blank === 'last') cand = [n - 1];
    else if (T.blank === 'mid') cand = range(n).filter((b) => b >= 2 && b <= n - 2);
    else if (T.blank === 'any') cand = range(n).filter((b) => b >= 2);
    else if (T.blank === 'pair') cand = range(n).filter((b) => b >= 1);
    else cand = [8, 8, 7, 5, 4, 2, 6];
    cand = cand.filter(seen); if (!cand.length) return null;
    const blank = R.pick(cand), ans = frames[blank], ak = key(ans);
    let hide = -1;
    if (T.blank === 'pair') { // ワークブックと おなじく、ひとつは まえの ほう、ひとつは うしろの ほう
      const hs = range(n).filter((h) => h >= 1 && Math.abs(h - blank) >= 4 && seen(blank, h));
      if (!hs.length) return null; hide = R.pick(hs);
    }
    // まちがいの せんたくし
    const vals = p.attrs.map((a) => a.get(blank));
    const near = mat ? range(9).filter((i) => i !== blank) : [-1, 1, -2, 2, -3, 3].map((d) => blank + d);
    const pool = new Map();
    const add = (v, tier, why) => { const f = build(p.k, p.attrs, v), k = key(f); if (k === ak || !ok(f) || pool.has(k)) return; pool.set(k, { f, tier, why }); };
    if (!mat) near.slice(0, 2).forEach((j) => add(p.attrs.map((a) => a.get(j)), 0, 'near')); // ひとつ まえ・あと（うごかし わすれ・うごかし すぎ）
    p.attrs.forEach((a, j) => { // ひとつだけ ちがう
      for (const i of near) { const v = [...vals]; v[j] = a.get(i); add(v, 0, j); }
      for (const x of a.extra || []) { const v = [...vals]; v[j] = x; add(v, 2, j); }
    });
    const pa = p.attrs.filter((a) => a.t === 'pos' && a.s !== 'fill');
    if (pa.length === 2) { const v = [...vals], i = p.attrs.indexOf(pa[0]), j = p.attrs.indexOf(pa[1]); [v[i], v[j]] = [v[j], v[i]]; add(v, 0, 'swap'); }
    for (const i of near) for (const j of near) if (p.attrs.length > 1) add([p.attrs[0].get(i), ...p.attrs.slice(1).map((a) => a.get(j))], 2, 'mix');
    const all = [...pool.values()];
    const want = Math.min(L.opts - 1, all.length);
    // ひとつだけ ちがうものを いろいろな ばしょから、つぎに まえ・あと、のこりは てきとう
    const t0 = R.mix(all.filter((x) => x.tier === 0)), picked = [], whys = new Set();
    for (const x of t0) if (picked.length < want && !whys.has(x.why)) { picked.push(x); whys.add(x.why); }
    for (const x of [...t0, ...R.mix(all.filter((x) => x.tier === 1)), ...R.mix(all.filter((x) => x.tier === 2))]) if (picked.length < want && !picked.includes(x)) picked.push(x);
    if (picked.length < Math.min(2, L.opts - 1) && p.P !== 2) return null;
    const opts = R.mix([ans, ...picked.map((x) => x.f)]);
    return { name, k: p.k, frames, blank, hide, ans: opts.indexOf(ans), opts, P: p.P, expl: p.expl, matrix: mat, lv: T.lv };
  }

  function make(level, rnd = Math.random) {
    const L = LEVELS[level], R = rngOf(rnd), names = [];
    for (const [k, c] of Object.entries(L.deck)) for (let i = 0; i < c; i++) names.push(k);
    const T = TEMPLATES(R);
    // かんたんな かたから じゅんに（すこし まぜる）
    const order = names.map((n) => ({ n, s: T[n].lv + rnd() * 2.2 })).sort((a, b) => a.s - b.s).map((x) => x.n);
    for (let i = 1; i < order.length; i++) if (order[i] === order[i - 1]) { const j = order.findIndex((x, k) => k > i && x !== order[i]); if (j > 0) [order[i], order[j]] = [order[j], order[i]]; }
    return order.slice(0, L.count).map((n) => { for (let t = 0; t < 200; t++) { const q = make1(n, level, rnd); if (q) return q; } throw new Error('make ' + n); });
  }

  root.KIMARI = { KINDS, COL, svg, key, make, make1, LEVELS, TEMPLATES, rngOf, markSvg };
})(typeof window !== 'undefined' ? window : globalThis);
