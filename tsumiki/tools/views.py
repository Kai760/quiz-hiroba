# 「みえる かたち」の もんだいを つくる： python tools/views.py > views.js
# つみきの かたちを、やじるしの ほう（まえ・みぎ・ひだり・うえ）から みると どう みえるか。
# こたえの え（しかくの ならび）と、ほんとうに ありそうな まちがい 3つ：
#   ・はんたいがわから みた かたち（かがみうつし）
#   ・ちがう ほうから みた かたち
#   ・いちばん てまえの れつ だけ（うしろの たかい つみきを わすれる）
# ・かたちは 4つとも ぜんぶ ちがう ／ こたえは かがみうつしと ちがう（さゆう たいしょうで ない）
# ・3Dの えで どの はしらも いちばん うえの めんが みえる（たかさが よめる）。あいた ますも はっきり わかる
import itertools, json, math, random, sys
import numpy as np
sys.stdout.reconfigure(encoding="utf-8", newline="\n")

YAW, PITCH = 38, 31  # data.js の VIEW と おなじ（みぎまえ から みる）
V = np.array((math.sin(math.radians(YAW)) * math.cos(math.radians(PITCH)), math.sin(math.radians(PITCH)), math.cos(math.radians(YAW)) * math.cos(math.radians(PITCH))))
N = 6


def cubes(h):
    return [(i, k, j) for j, row in enumerate(h) for i, c in enumerate(row) for k in range(c)]


def seen(pts, h):
    lo = np.array(cubes(h), float); hi = lo + 1
    p = np.array(pts)[:, None, :]
    with np.errstate(divide='ignore', invalid='ignore'):
        u, w = (lo[None] - p) / V, (hi[None] - p) / V
    t0 = np.maximum(np.minimum(u, w).max(2), 1e-6); t1 = np.maximum(u, w).min(2)
    return float(1 - (t0 < t1).any(1).mean())


E = [(.04 + .92 * (a + .5) / N) for a in range(N)]


def visible_ok(h):
    W, D = len(h[0]), len(h)
    for j in range(D):
        for i in range(W):
            c = h[j][i]
            if c and seen([(i + a, c, j + b) for a in E for b in E], h) < .6: return False  # はしらの うえの めん
            if not c and seen([(i + a, 1, j + b) for a in E for b in E], h) < .5: return False  # あいた ます
    return True


def connected(h):
    cells = [(i, j) for j, row in enumerate(h) for i, c in enumerate(row) if c]
    seen_, st = {cells[0]}, [cells[0]]
    while st:
        i, j = st.pop()
        for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (i + d[0], j + d[1])
            if n in cells and n not in seen_: seen_.add(n); st.append(n)
    return len(seen_) == len(cells)


def trim(h):
    h = [r for r in h if any(r)]
    cols = [i for i in range(len(h[0])) if any(r[i] for r in h)]
    return [[r[i] for i in cols] for r in h]


# え：うえの だんから したの だんへ、'#' が つみき。よこは ひだりから みぎ
def side(heights):
    H = max(heights)
    return [''.join('#' if c > H - 1 - r else '.' for c in heights) for r in range(H)]


def views(h):
    W, D = len(h[0]), len(h)
    col = [max(h[j][i] for j in range(D)) for i in range(W)]   # まえ・うしろ
    row = [max(h[j]) for j in range(D)]                         # みぎ・ひだり（j=0 が おく）
    return {
        'front': side(col), 'back': side(col[::-1]),
        'right': side(row[::-1]), 'left': side(row),             # みぎから みると、みぎてが おく
        'top': [''.join('#' if h[j][i] else '.' for i in range(W)) for j in range(D)],
        # いちばん てまえの れつ だけ
        'front1': side([h[D - 1][i] for i in range(W)]), 'right1': side([h[j][W - 1] for j in range(D)][::-1]), 'left1': side([h[j][0] for j in range(D)]),
    }


def flipLR(g): return [r[::-1] for r in g]
def flipFB(g): return g[::-1]


# こたえと まちがい（りゆう つき）
def problem(h, d):
    v = views(h)
    ans = v[d]
    if d == 'top':
        cand = [('kagami', flipLR(ans)), ('ura', flipFB(ans)), ('mae', v['front']), ('yoko', v['right'])]
    else:
        opp = {'front': 'back', 'right': 'left', 'left': 'right'}[d]
        other = {'front': 'right', 'right': 'front', 'left': 'front'}[d]
        cand = [('kagami', v[opp]), ('temae', v[d + '1']), ('yoko', v[other]), ('ue', v['top'])]
    if flipLR(ans) == ans: return None  # さゆう たいしょうは だめ（かがみうつしと おなじに なる）
    if d != 'top' and v[d + '1'] == ans: return None
    near = {'front': h[-1], 'right': [r[-1] for r in h], 'left': [r[0] for r in h]}.get(d)
    if near and not all(near): return None  # てまえの れつは すきまなし（「てまえ だけ」は おなじ はばで ひくい え）  # うしろの たかい つみきが ないと「てまえ」の まちがいが つくれない
    out, keys = [], {json.dumps(ans)}
    for why, g in cand:
        k = json.dumps(g)
        if k in keys: continue
        keys.add(k); out.append((why, g))
        if len(out) == 3: break
    if len(out) < 3: return None
    return {'h': h, 'dir': d, 'ans': ans, 'no': [g for _, g in out], 'why': [w for w, _ in out]}


LV = {
    'hard': dict(H=3, n=(4, 9), grids=[(3, 2), (2, 3), (3, 3), (2, 2)], dirs={'front': 6, 'right': 6, 'left': 3, 'top': 5}),
    'oni': dict(H=3, n=(7, 13), grids=[(3, 3), (4, 2), (2, 4), (4, 3), (3, 4)], dirs={'front': 4, 'right': 5, 'left': 6, 'top': 5}),
}


def make(name, rnd):
    L = LV[name]; pool = {d: [] for d in L['dirs']}; seen_ = set()
    for _ in range(60000):
        W, D = rnd.choice(L['grids'])
        h = [[0 if rnd.random() < .22 else min(L['H'], 1 + int(rnd.random() ** 1.4 * L['H'])) for _ in range(W)] for _ in range(D)]
        if not any(map(any, h)): continue
        h = trim(h)
        if len(h) < 2 or len(h[0]) < 2: continue
        n = sum(map(sum, h))
        if not (L['n'][0] <= n <= L['n'][1]) or max(map(max, h)) < 2 or not connected(h): continue
        k = json.dumps(h)
        if k in seen_: continue
        seen_.add(k)
        if not visible_ok(h): continue
        for d in L['dirs']:
            p = problem(h, d)
            if p: pool[d].append(p)
    out = []
    for d, want in L['dirs'].items():
        c = pool[d]; rnd.shuffle(c)
        # おなじ かたちは つかわない
        got = []
        for strict in (True, False):  # まずは こたえの えが かぶらない ように
            for p in c:
                if len(got) >= want: break
                if any(q['h'] == p['h'] for q in out + got) or (strict and any(q['ans'] == p['ans'] for q in got)): continue
                got.append(p)
        if len(got) < want: print(f'// {name} {d}: {len(got)}/{want}', file=sys.stderr)
        out += got
    print(f'// {name}:', {d: len(v) for d, v in pool.items()}, file=sys.stderr)
    return out


def check(p):
    # たしかめ：こたえは ひとつ。4つの えは ぜんぶ ちがう
    gs = [json.dumps(p['ans'])] + [json.dumps(g) for g in p['no']]
    assert len(set(gs)) == 4, p
    assert views(p['h'])[p['dir']] == p['ans']


rnd = random.Random(20261227)
levels = {k: make(k, rnd) for k in LV}
for qs in levels.values():
    for p in qs: check(p)
print('// みえる かたちの もんだい（tools/views.py で つくりました）')
print('// h: うしろの れつから まえの れつへ、はしらの たかさ。dir: やじるしの ほう。ans/no: え（うえの だんから。# が つみき）')
print('export const VIEWS = {')
for k, qs in levels.items():
    print(f'  {k}: [')
    for q in qs:
        print('    ' + json.dumps(q, separators=(',', ':'), ensure_ascii=False) + ',')
    print('  ],')
print('};')
