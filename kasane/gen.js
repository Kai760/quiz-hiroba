'use strict';
// かさねクイズの もんだいを つくる（ブラウザでも node でも うごく）
//  えは 2×2 の ますめ（0〜2 の こうしてん）に ひく せん と、まーく で できている。
//  みためが おなじなら おなじ え に なるように、せんは「こうしてんで くぎった いちばん みじかい かけら（atom）」に わけて くらべる。
const KASANE = (() => {
  const P = []; for (let y = 0; y <= 2; y++) for (let x = 0; x <= 2; x++) P.push([x, y]);
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const ak = (a, b) => { const [p, q] = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a, b] : [b, a]; return `${p[0]}${p[1]}${q[0]}${q[1]}`; };
  // わくの うえを はしる せんは ひかない（かーどの ふち と おなじ だから）
  const onBorder = (a, b) => (a[0] === b[0] && (a[0] === 0 || a[0] === 2)) || (a[1] === b[1] && (a[1] === 0 || a[1] === 2));
  const DIRS = new Set(['1,0', '0,1', '1,1', '1,-1', '1,2', '2,1', '1,-2', '2,-1']);
  const STROKES = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const a = P[i], b = P[j]; if (onBorder(a, b)) continue;
    const dx = b[0] - a[0], dy = b[1] - a[1], g = gcd(Math.abs(dx), Math.abs(dy));
    let ux = dx / g, uy = dy / g; if (ux < 0 || (ux === 0 && uy < 0)) { ux = -ux; uy = -uy; }
    if (!DIRS.has(`${ux},${uy}`)) continue;
    const atoms = []; for (let k = 0; k < g; k++) atoms.push(ak([a[0] + dx / g * k, a[1] + dy / g * k], [a[0] + dx / g * (k + 1), a[1] + dy / g * (k + 1)]));
    const corner = (p) => p[0] !== 1 && p[1] !== 1, center = (p) => p[0] === 1 && p[1] === 1;
    // ながい せん・かどから ひく せん を でやすく、まんなかから の みじかい せん は でにくく
    const w = atoms.length === 2 ? 3 : corner(a) || corner(b) ? (center(a) || center(b) ? 1.2 : 2.2) : center(a) || center(b) ? .8 : 2;
    STROKES.push({ a, b, atoms, key: ak(a, b), w });
  }
  const BY_KEY = new Map(STROKES.map((s, i) => [s.key, i]));
  const ATOMS = new Map(); for (const s of STROKES) for (const k of s.atoms) if (!ATOMS.has(k)) ATOMS.set(k, [[+k[0], +k[1]], [+k[2], +k[3]]]);
  const TF = [(p) => [2 - p[0], p[1]], (p) => [p[0], 2 - p[1]], (p) => [2 - p[1], p[0]], (p) => [p[1], 2 - p[0]], (p) => [2 - p[0], 2 - p[1]]];
  const moved = (si, t) => BY_KEY.get(ak(TF[t](STROKES[si].a), TF[t](STROKES[si].b)));

  // まーく：かどの ちかく と へんの ちかく
  const SPOTS = [[.42, .42], [1.58, .42], [.42, 1.58], [1.58, 1.58], [1, .4], [.4, 1], [1.6, 1], [1, 1.6]];
  const SYMS = ['heart', 'spade', 'diamond', 'club', 'star', 'circle'];
  const segDist = (p, [a, b]) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy))); return Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy); };
  const clear = (spot, atoms) => [...atoms].every((k) => segDist(SPOTS[spot], ATOMS.get(k)) >= .31);

  // かーど：{ st:[せんの ばんごう], sy:[[ばしょ, しゅるい]] } → え：{ atoms:Set, sy:Map(ばしょ→しゅるい), ok }
  function pic(cards) {
    const atoms = new Set(), sy = new Map(); let ok = true;
    for (const c of cards) {
      for (const s of c.st) for (const k of STROKES[s].atoms) atoms.add(k);
      for (const [p, k] of c.sy) { if (sy.has(p)) ok = false; sy.set(p, k); }
    }
    for (const p of sy.keys()) if (!clear(p, atoms)) ok = false;
    return { atoms, sy, ok };
  }
  const key = (e) => [...e.atoms].sort().join(' ') + '|' + [...e.sy].map(([p, k]) => p + k).sort().join(' ');
  const LV = {
    easy: { cards: 2, st: [1, 2], sym: 0, atoms: [3, 6], opts: 3 },
    normal: { cards: 2, st: [2, 3], sym: .7, symSt: [1, 2], atoms: [4, 9], opts: 4 },
    hard: { cards: 3, st: [1, 2], sym: .55, atoms: [5, 11], opts: 4 },
  };

  function make(level, rnd = Math.random) {
    const L = LV[level], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = (a) => a[Math.floor(rnd() * a.length)];
    const wpick = (ban) => { const c = STROKES.map((s, i) => i).filter((i) => !ban.has(i)); let t = rnd() * c.reduce((a, i) => a + STROKES[i].w, 0); for (const i of c) { t -= STROKES[i].w; if (t <= 0) return i; } return c[c.length - 1]; };
    for (let tries = 0; tries < 4000; tries++) {
      const sym = rnd() < L.sym, cards = [];
      for (let c = 0; c < L.cards; c++) {
        const n = sym && L.symSt ? ri(...L.symSt) : ri(...L.st), st = new Set();
        while (st.size < n) st.add(wpick(st));
        cards.push({ st: [...st], sy: [] });
      }
      if (sym) {
        // まーくは せんに かからない ばしょに おく
        const all = pic(cards).atoms, free = SPOTS.map((_, i) => i).filter((i) => clear(i, all)).sort(() => rnd() - .5);
        const who = L.cards === 2 ? [0, 1] : [0, 1, 2].sort(() => rnd() - .5).slice(0, ri(1, 2)), kinds = [...SYMS].sort(() => rnd() - .5);
        if (free.length < who.length) continue;
        who.forEach((c, i) => cards[c].sy.push([free[i], kinds[i]]));
      }
      const ans = pic(cards); if (!ans.ok) continue;
      const na = ans.atoms.size; if (na < L.atoms[0] || na > L.atoms[1]) continue;
      if (cards.some((c) => !pic([c]).ok)) continue;
      // どの かーども ほかの かーどに ない ものを もっている（かさねる いみが ある）
      const own = cards.every((c, i) => { const o = pic(cards.filter((_, j) => j !== i)), me = pic([c]); return [...me.atoms].some((k) => !o.atoms.has(k)) || [...me.sy].some(([p, k]) => o.sy.get(p) !== k); });
      if (!own) continue;
      const ak0 = key(ans);
      if (cards.some((c) => key(pic([c])) === ak0)) continue;
      // まちがいの え：かーどを 1まいだけ すこし かえる
      const kinds = { drop: [], add: [], move: [], sym: [], card: [] };
      const put = (type, cs) => { const e = pic(cs); if (e.ok) kinds[type].push(e); };
      cards.forEach((c, i) => {
        const swap = (nc) => cards.map((x, j) => (j === i ? nc : x));
        c.st.forEach((s, k) => {
          put('drop', swap({ st: c.st.filter((_, m) => m !== k), sy: c.sy }));
          for (let t = 0; t < TF.length; t++) { const m = moved(s, t); if (m !== undefined && !c.st.includes(m)) put('move', swap({ st: c.st.map((x, q) => (q === k ? m : x)), sy: c.sy })); }
        });
        for (let k = 0; k < 6; k++) { const s = wpick(new Set(c.st)); put('add', swap({ st: [...c.st, s], sy: c.sy })); }
        c.sy.forEach(([p, kd], k) => {
          put('sym', swap({ st: c.st, sy: c.sy.filter((_, m) => m !== k) }));
          for (let q = 0; q < SPOTS.length; q++) if (q !== p) put('sym', swap({ st: c.st, sy: c.sy.map((x, m) => (m === k ? [q, kd] : x)) }));
          const other = SYMS.find((z) => z !== kd && !cards.some((cc) => cc.sy.some((y) => y[1] === z)));
          if (other) put('sym', swap({ st: c.st, sy: c.sy.map((x, m) => (m === k ? [p, other] : x)) }));
        });
        if (L.cards > 2) put('card', cards.filter((_, j) => j !== i)); // 2まい だけ かさねた え（ひんとと おなじ わな）
      });
      const order = Object.keys(kinds).filter((t) => kinds[t].length).sort(() => rnd() - .5), got = [ans], seen = new Set([ak0]);
      for (const t of order) kinds[t].sort(() => rnd() - .5);
      for (let round = 0; got.length < L.opts && round < 20; round++) {
        for (const t of order) {
          if (got.length >= L.opts) break;
          const e = kinds[t].find((x) => !seen.has(key(x))); if (!e) continue;
          seen.add(key(e)); got.push(e);
        }
      }
      if (got.length < L.opts) continue;
      const opts = got.sort(() => rnd() - .5);
      return { level, cards, answer: ans, opts, correct: opts.indexOf(ans), score: na + ans.sy.size * 1.5 };
    }
    throw new Error('もんだいが つくれなかった');
  }
  // 20もん：おなじ こたえは つかわない。やさしい じゅんに ならべる
  function list(level, n = 20, rnd = Math.random) {
    const out = [], seen = new Set();
    for (let t = 0; out.length < n && t < n * 50; t++) { const q = make(level, rnd), k = key(q.answer); if (seen.has(k)) continue; seen.add(k); out.push(q); }
    return out.sort((a, b) => a.score - b.score);
  }
  return { STROKES, ATOMS, SPOTS, SYMS, pic, key, make, list, LV };
})();
if (typeof module !== 'undefined') module.exports = KASANE;
