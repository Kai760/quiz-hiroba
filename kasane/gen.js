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
  // おなじ まっすぐな せんの うえで かさなる・つながる 2ほん（2ほんに みえて 1ぽんに なる）は かんたん・ふつう では つかわない
  const JOIN = STROKES.map((s) => STROKES.map((t) => {
    const vx = s.b[0] - s.a[0], vy = s.b[1] - s.a[1], cr = (p) => vx * (p[1] - s.a[1]) - vy * (p[0] - s.a[0]);
    if (cr(t.a) || cr(t.b)) return false;
    const pr = (p) => (p[0] - s.a[0]) * vx + (p[1] - s.a[1]) * vy, lo = Math.min(pr(t.a), pr(t.b)), hi = Math.max(pr(t.a), pr(t.b));
    return hi >= 0 && lo <= vx * vx + vy * vy;
  }));
  const clean = (cards) => { const all = cards.flatMap((c) => c.st); return all.every((a, i) => all.every((b, j) => j <= i || !JOIN[a][b])); };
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
  // split：1まいめ・2まいめの せんの かず（どちらが さきかは ばらばら）。symSplit：まーくの ある とき
  //  かんたん：せんは 2まい あわせて 3ぼん まで（1＋1 か 1＋2）、まーく なし
  //  ふつう　：せん 4〜5ほん、または せん 2〜4ほん＋まーく（1まいに 1つ）
  //  かんたん・ふつう は かさなる せん・つながって 1ぽんに みえる せん を つかわない（clean）
  const LV = {
    easy: { cards: 2, split: [[1, 1], [1, 2]], sym: 0, opts: 3, clean: true },
    normal: { cards: 2, split: [[2, 2], [2, 2], [2, 3]], sym: .5, symSplit: [[1, 1], [1, 2], [2, 2]], opts: 4, clean: true },
    hard: { cards: 3, st: [1, 2], sym: .55, atoms: [5, 11], opts: 4 },
  };

  function make(level, rnd = Math.random) {
    const L = LV[level], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = (a) => a[Math.floor(rnd() * a.length)];
    const wpick = (ban) => { const c = STROKES.map((s, i) => i).filter((i) => !ban.has(i)); let t = rnd() * c.reduce((a, i) => a + STROKES[i].w, 0); for (const i of c) { t -= STROKES[i].w; if (t <= 0) return i; } return c[c.length - 1]; };
    for (let tries = 0; tries < 4000; tries++) {
      const sym = rnd() < L.sym, cards = [], sp = L.split && [...pick(sym ? L.symSplit : L.split)].sort(() => rnd() - .5);
      for (let c = 0; c < L.cards; c++) {
        const n = sp ? sp[c] : ri(...L.st), st = new Set();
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
      if (L.clean && !clean(cards)) continue;
      const ans = pic(cards); if (!ans.ok) continue;
      const na = ans.atoms.size; if (L.atoms && (na < L.atoms[0] || na > L.atoms[1])) continue;
      if (cards.some((c) => !pic([c]).ok)) continue;
      // どの かーども ほかの かーどに ない ものを もっている（かさねる いみが ある）
      const own = cards.every((c, i) => { const o = pic(cards.filter((_, j) => j !== i)), me = pic([c]); return [...me.atoms].some((k) => !o.atoms.has(k)) || [...me.sy].some(([p, k]) => o.sy.get(p) !== k); });
      if (!own) continue;
      const ak0 = key(ans);
      if (cards.some((c) => key(pic([c])) === ak0)) continue;
      // まちがいの え：かーどを 1まいだけ すこし かえる
      const kinds = { drop: [], add: [], move: [], sym: [], card: [] };
      const put = (type, cs) => { if (L.clean && !clean(cs)) return; const e = pic(cs); if (e.ok) kinds[type].push(e); };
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
      return { level, cards, answer: ans, opts, correct: opts.indexOf(ans), score: (L.clean ? cards.reduce((a, c) => a + c.st.length, 0) : na) + ans.sy.size * 1.5 };
    }
    throw new Error('もんだいが つくれなかった');
  }
  // 20もん：おなじ こたえは つかわない。やさしい じゅんに ならべる
  function list(level, n = 20, rnd = Math.random) {
    const out = [], seen = new Set();
    for (let t = 0; out.length < n && t < n * 50; t++) { const q = make(level, rnd), k = key(q.answer); if (seen.has(k)) continue; seen.add(k); out.push(q); }
    return out.sort((a, b) => a.score - b.score);
  }
  /* ───────── ぬりの かさね：3×3 の ますを ぬった かーど 2まい ───────── */
  const setKey = (cells) => [...cells].sort((a, b) => a - b).join(',');
  function makeFill(rnd = Math.random) {
    const mix = (a) => [...a].sort(() => rnd() - .5), all = [...Array(9).keys()];
    for (let t = 0; t < 5000; t++) {
      const A = new Set(mix(all).slice(0, rnd() < .5 ? 3 : 4)), B = new Set(mix(all).slice(0, rnd() < .5 ? 3 : 4));
      const both = all.filter((c) => A.has(c) && B.has(c)); if (both.length < 1 || both.length > 2) continue;
      const U = new Set([...A, ...B]); if (U.size < 5 || U.size > 7) continue;
      const ak = setKey(U);
      // まちがい：かさなった ところが きえる／ぬっていない ところ／1まい だけ／1つ ずれた
      const only = all.filter((c) => A.has(c) !== B.has(c)), empty = all.filter((c) => !U.has(c));
      const nb = (c) => [c - 3, c + 3, c % 3 ? c - 1 : -1, c % 3 < 2 ? c + 1 : -1].filter((x) => x >= 0 && x < 9);
      const shifts = [];
      for (const c of only) for (const e of nb(c)) if (!U.has(e)) shifts.push(new Set([...U].filter((x) => x !== c).concat(e)));
      const pools = { xor: [new Set(only)], comp: [new Set(empty)], one: mix([A, B]), shift: mix(shifts) };
      const got = [{ t: 'fill', cells: U }], seen = new Set([ak]);
      for (const k of [...mix(['xor', 'comp', 'one']), 'shift', 'one', 'shift']) {
        if (got.length >= 4) break;
        const e = pools[k].find((x) => x.size && !seen.has(setKey(x))); if (!e) continue;
        seen.add(setKey(e)); got.push({ t: 'fill', cells: e });
      }
      if (got.length < 4) continue;
      const ans = got[0], opts = mix(got);
      return { t: 'fill', level: 'hard', cards: [{ t: 'fill', cells: [...A] }, { t: 'fill', cells: [...B] }], answer: ans, opts, correct: opts.indexOf(ans) };
    }
    throw new Error('fill');
  }

  /* ───────── おって かさねる（2×4 の かーどを まんなかで おる）─────────
     もとの むき：ひだりの はんぶん（mov）を みぎへ ぱたんと おって、みぎの はんぶん（kep）に かさねる。
     ますの ばんごう = y * 2 + x（はんぶんの なかで）。r：ぜんたいを 90°×r まわして みせる（おる むきが かわる） */
  const itemKey = (it) => (it ? it.k + (it.c || '') + (it.d || '') : '');
  const foldKey = (cells) => cells.map(itemKey).join('|');
  const flipIt = (it) => (it && it.k === 'tri' ? { ...it, d: it.d === 'l' ? 'r' : 'l' } : it);
  // mov の ますを kep に うつす（mirror：かがみ うつし か、ずらす だけ か）
  function land(kep, mov, mirror, flip) {
    const out = [...kep];
    for (let i = 0; i < 4; i++) {
      if (!mov[i]) continue;
      const x = i % 2, y = Math.floor(i / 2), j = y * 2 + (mirror ? 1 - x : x);
      if (out[j]) return null; // おなじ ますに 2つは おかない
      out[j] = flip ? flipIt(mov[i]) : mov[i];
    }
    return out;
  }
  function makeFold(rnd = Math.random) {
    const mix = (a) => [...a].sort(() => rnd() - .5), pick = (a) => a[Math.floor(rnd() * a.length)];
    for (let t = 0; t < 5000; t++) {
      const mov = Array(4).fill(null), kep = Array(4).fill(null);
      const kinds = mix([{ k: 'dot' }, { k: 'sq' }, { k: 'maru' }, { k: 'batsu' }]), fill = { k: 'f', c: pick(['r', 'b']) };
      const mc = mix([0, 1, 2, 3]), kc = mix([0, 1, 2, 3]);
      mov[mc[0]] = { k: 'tri', d: pick(['l', 'r']) }; // さんかくは おると むきが かわる（いちばん だいじ）
      const nm = rnd() < .5 ? 2 : 1, nk = 3 - nm + (rnd() < .4 ? 1 : 0);
      const rest = mix([fill, ...kinds.slice(0, 3)]);
      for (let k = 1; k <= nm; k++) mov[mc[k]] = rest.pop();
      for (let k = 0; k < nk - 0 && rest.length; k++) kep[kc[k]] = rest.pop();
      if (!kep.some(Boolean)) continue;
      const ans = land(kep, mov, true, true); if (!ans) continue;
      const ak = foldKey(ans);
      const back = [1, 0, 3, 2].map((i) => flipIt(ans[i])); // うらから みた（ぜんぶ かがみ）
      const cand = mix([land(kep, mov, true, false), back, land(kep, mov, false, false)]).concat([land(kep, mov, false, true), [...kep]]);
      const got = [ans], seen = new Set([ak]);
      for (const c of cand) { if (got.length >= 4) break; if (!c || seen.has(foldKey(c))) continue; seen.add(foldKey(c)); got.push(c); }
      if (got.length < 4) continue;
      const r = Math.floor(rnd() * 4), wrap = (cells) => ({ t: 'fold', cells, r });
      const pics = got.map(wrap), opts = mix(pics);
      return { t: 'fold', level: 'hard', cards: [{ t: 'fold', mov, kep, r }], answer: pics[0], opts, correct: opts.indexOf(pics[0]) };
    }
    throw new Error('fold');
  }

  /* ───────── おって かさねる（せんの え を ななめに おる）─────────
     4×4 の ますめの てん（0〜4）を むすぶ せん。もとの むき：みぎしたの さんかく（x+y>4）を ひだりうえへ おる */
  const DA = (p, q) => { const [a, b] = p[0] < q[0] || (p[0] === q[0] && p[1] < q[1]) ? [p, q] : [q, p]; return `${a[0]}${a[1]}${b[0]}${b[1]}`; };
  const DSTROKES = [];
  {
    const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (let x = 0; x <= 4; x++) for (let y = 0; y <= 4; y++) for (const [dx, dy] of dirs) for (let n = 1; n <= 4; n++) {
      const ex = x + dx * n, ey = y + dy * n; if (ex < 0 || ex > 4 || ey < 0 || ey > 4) break;
      if ((dx === 0 || dy === 0) && n < 2) continue;
      if (dy === 0 && (y === 0 || y === 4)) continue; if (dx === 0 && (x === 0 || x === 4)) continue; // ふちの うえは ひかない
      if (dx === 1 && dy === -1 && x + y === 4) continue; // おりめの うえも ひかない
      const atoms = []; let bad = false;
      for (let k = 0; k < n; k++) {
        const p = [x + dx * k, y + dy * k], q = [x + dx * (k + 1), y + dy * (k + 1)];
        if (p[0] + p[1] === 3 && q[0] + q[1] === 5) bad = true; // おりめを とちゅうで よこぎる かけら
        atoms.push(DA(p, q));
      }
      if (bad) continue;
      DSTROKES.push({ a: [x, y], b: [ex, ey], atoms, w: n >= 2 ? 2 : 1 });
    }
  }
  const pts = (k) => [[+k[0], +k[1]], [+k[2], +k[3]]];
  const mapA = (set, f) => new Set([...set].map((k) => { const [p, q] = pts(k); return DA(f(p), f(q)); }));
  const REF = ([x, y]) => [4 - y, 4 - x], ROT = ([x, y]) => [4 - x, 4 - y], BACK = ([x, y]) => [y, x];
  const side = (k) => { const [p, q] = pts(k); return Math.max(p[0] + p[1], q[0] + q[1]) > 4 ? 'm' : 'k'; };
  const lineKey = (set) => [...set].sort().join(' ');
  function makeDFold(rnd = Math.random) {
    const mix = (a) => [...a].sort(() => rnd() - .5);
    const wpick = () => { let t = rnd() * DSTROKES.reduce((a, s) => a + s.w, 0); for (const s of DSTROKES) { t -= s.w; if (t <= 0) return s; } return DSTROKES[0]; };
    for (let t = 0; t < 8000; t++) {
      const n = rnd() < .5 ? 3 : 4, atoms = new Set();
      for (let i = 0; i < n; i++) for (const k of wpick().atoms) atoms.add(k);
      const K = new Set([...atoms].filter((k) => side(k) === 'k')), M = new Set([...atoms].filter((k) => side(k) === 'm'));
      if (K.size < 2 || M.size < 2 || atoms.size > 14) continue;
      const ans = new Set([...K, ...mapA(M, REF)]); if (ans.size < 4) continue;
      const ak = lineKey(ans);
      const cand = mix([new Set([...K, ...mapA(M, ROT)]), mapA(ans, BACK), K]).concat([mapA(M, REF)]);
      const got = [ans], seen = new Set([ak]);
      for (const c of cand) { if (got.length >= 4) break; if (!c.size || seen.has(lineKey(c))) continue; seen.add(lineKey(c)); got.push(c); }
      if (got.length < 4) continue;
      const r = Math.floor(rnd() * 4), pics = got.map((a) => ({ t: 'dfold', atoms: a, r })), opts = mix(pics);
      return { t: 'dfold', level: 'hard', cards: [{ t: 'dfold', kep: [...K], mov: [...M], r }], answer: pics[0], opts, correct: opts.indexOf(pics[0]) };
    }
    throw new Error('dfold');
  }
  // むずかしい：かさねる（3まい）・ぬりの かさね・おる（2もん）・ななめに おる の 5もん
  function hard(rnd = Math.random) {
    const line = list('hard', 20, rnd), one = line[Math.floor(rnd() * line.length)]; one.t = 'line';
    let f1 = makeFold(rnd), f2; do f2 = makeFold(rnd); while (f2.cards[0].r % 2 === f1.cards[0].r % 2 && rnd() < .7);
    return [one, makeFill(rnd), f1, f2, makeDFold(rnd)];
  }
  return { STROKES, JOIN, clean, ATOMS, SPOTS, SYMS, pic, key, make, list, LV, makeFill, makeFold, makeDFold, hard, foldKey, lineKey, setKey };
})();
if (typeof module !== 'undefined') module.exports = KASANE;
