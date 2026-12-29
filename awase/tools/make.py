"""かたちあわせクイズの もんだいを つくる。
    python make.py          … たしかめて ../puzzles.js を かく
    python make.py sheet    … ぜんぶの きりかたを ならべた sheet.html も かく（めで たしかめる よう）
    python make.py icons    … アイコンと og.jpg

かんがえかた（こどもの ドリル「あわせて つくる」と おなじ）
  - 1つの かたち（しかく・さんかく・ろっかくけい …）を、いろいろな きりかたで 2つ（または 3つ）に きる。
  - こたえは ある 1つの きりかたの パーツ。まちがいの パーツは「ほかの きりかた」の かけら。
    どれも ほんとうに その かたちの かけらなので、それっぽく みえる。おおきさ ちがい・かくど ちがい だけの にせものは つかわない。
  - ぜんぶ おなじ いろ。いろでは わからない。ふつう からは パーツが まわって いる。

たしかめる こと（shapely が いる：pip install shapely）
  - きった パーツは 1つに つながっていて、ちいさすぎない
  - どの パーツの くみあわせ（2つ・3つ）で かたちが できるかを ぜんぶ しらべて tiles に かく（どんな かくどに まわしても・うらがえしても。
    すきまや はみだしが 4%いかで「ほとんど できる」ものも いれる。こどもには できたように みえるから）
    → アプリは、こたえ いがいの くみあわせが そろわない ように まちがいを えらぶ
  - にている パーツ（おなじ かたちで おおきさだけ ちがう・ほとんど おなじ）は おなじ なかま（cl）にして、1もんに ならべない
  - どの きりかたでも、まちがいの パーツを えらべる（むずかしさ ごとに）
"""
import itertools, json, math, os, sys
import shapely
from shapely.geometry import Polygon, MultiPolygon, box as _box
from shapely import affinity
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')

def P(*pts): return Polygon(pts)
def B(x0, y0, x1, y1): return _box(x0, y0, x1, y1)
def regular(cx, cy, r, n, a0):
    return [(cx + r * math.cos(math.radians(a0 + 360 * i / n)), cy + r * math.sin(math.radians(a0 + 360 * i / n))) for i in range(n)]
def mid(a, b): return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
def ray(c, a, r=9): return (c[0] + r * math.cos(math.radians(a)), c[1] + r * math.sin(math.radians(a)))

TG = []
def T(id, name, color, shape, cuts):
    TG.append(dict(id=id, name=name, color=color, shape=shape, cuts=cuts))

# 1 しかく
T('sq', 'しかく', '#6cc3d5', B(0, 0, 4, 4), [
    [P((0, 0), (4, 0), (4, 2), (2, 2), (2, 3), (0, 3))],          # かいだん
    [P((0, 0), (1.6, 0), (1.6, 2.2), (4, 3.2), (4, 4), (0, 4))],  # かぎ と ななめ
    [B(-1, -1, 2.2, 2.2)],                                         # すみの しかく → L
    [P((1.2, -1), (2.8, -1), (2, 2.4))],                           # Vの きりこみ
    [P((-1, -1), (5, -1), (5, 1.2), (1.2, 5), (-1, 5))],           # かどを ななめに
    [P((0, 0), (4, 0), (0, 4))],                                   # たいかくせん
    [B(-1, -1, 5, 1.4), P((0, 1.4), (2.6, 1.4), (0, 4))],
    [B(-1, -1, 2, 2), P((2, -1), (5, -1), (5, 2.6), (2, 2))],
])
# 2 ながしかく
T('rect', 'ながしかく', '#b8844f', B(0, 0, 4.8, 3.2), [
    [P((0, 0), (3.2, 0), (3.2, 1.6), (1.6, 1.6), (1.6, 3.2), (0, 3.2))],  # L が 2つ
    [P((0, 0), (4.8, 0), (4.8, 1.1), (3.2, 1.1), (3.2, 2.1), (0, 2.1))],  # かいだん
    [P((0, 0), (3, 0), (1.8, 3.2), (0, 3.2))],                            # ななめ
    [B(1.6, -1, 3.2, 1.8)],                                               # うえに きりこみ → U
    [B(-1, -1, 1.6, 1.4)],                                                # すみ → L
    [P((0, 0), (4.8, 0), (0, 3.2))],                                      # たいかくせん
    [B(-1, -1, 1.6, 5), P((1.6, 0), (4.8, 0), (1.6, 3.2))],
    [P((0, 0), (3.2, 0), (3.2, 1.6), (1.6, 1.6), (1.6, 3.2), (0, 3.2)), B(3.2, -1, 6, 1.6)],
])
# 3 さんかく
h = 4.8 * math.sqrt(3) / 2; t0, t1, t2 = (2.4, 0), (4.8, h), (0, h); g = (2.4, h * 2 / 3)
T('tri', 'さんかく', '#e8453c', P(t0, t1, t2), [
    [B(-1, -1, 6, 1.8)],                                  # うえの ちいさい さんかく
    [B(-1, -1, 2.4, 6)],                                  # はんぶん
    [P(t1, t2, g)],                                       # やじりの かたち
    [P((-1, 2.6), (2.4, 2.6), (2.4, 6), (-1, 6))],        # かいだん
    [B(3.3, -1, 6, 6)],                                   # かどを たてに
    [B(-1, -1, 6, 1.4), B(-1, 1.4, 6, 2.9)],
    [P(g, t0, t1), P(g, t1, t2)],
])
# 4 ろっかくけい
hv = regular(2.4, 2.4 * math.sqrt(3) / 2, 2.4, 6, 0); hc = (2.4, 2.4 * math.sqrt(3) / 2)
T('hex', 'ろっかくけい', '#f2cf2e', P(*hv), [
    [P(hv[3], hv[4], hv[5], hv[0])],                      # だいけい 2つ
    [P(hv[4], hv[5], hv[0])],                             # かどの さんかく
    [P(hc, hv[4], hv[5], hv[0])],                         # ひしがた
    [P(hc, hv[0], hv[1])],                                # くさび
    [P(hv[0], hv[1], hv[2], hv[3], mid(hv[3], hv[4]))],   # ななめ
    [P(hc, hv[0], hv[1], hv[2]), P(hc, hv[2], hv[3], hv[4])],
    [P(hv[3], hv[4], hv[5], hv[0]), P(hc, hv[0], hv[1], hv[2])],
])
# 5 はっかくけい
ov = regular(2.4, 2.4, 2.4, 8, 22.5); oc = (2.4, 2.4); oy0, oy1 = ov[4][1], ov[0][1]
T('oct', 'はっかくけい', '#ec9ab0', P(*ov), [
    [P(oc, ov[0], ov[1], ov[2])],                         # ひこうきの はね みたいな かたち
    [P(ov[0], ov[1], ov[2])],                             # かどの さんかく
    [P(ov[0], ov[1], ov[2], ov[3], ov[4])],               # はんぶん
    [P(ov[6], ov[7], ov[0], ov[1])],                      # だいけい
    [P(oc, ov[7], ov[0])],                                # ほそい くさび
    [B(-1, -1, 6, oy0), B(-1, oy0, 6, oy1)],
    [P(oc, ov[0], ov[1], ov[2]), P(oc, ov[2], ov[3], ov[4], ov[5])],
])
# 6 ごかくけい
pv = regular(2.4, 2.5, 2.4, 5, -90); pc = (2.4, 2.5)
T('pent', 'ごかくけい', '#5b8fd8', P(*pv), [
    [P(pv[0], pv[1], pv[4])],                             # うえの さんかく
    [P(pv[0], pv[1], pv[2])],                             # よこの さんかく
    [P(pc, pv[1], pv[2], pv[3])],
    [P(pv[0], pv[1], pv[2], mid(pv[2], pv[3]))],          # はんぶん
    [P(pc, pv[4], pv[0])],                                # くさび
    [P(pv[0], pv[1], pv[2]), P(pv[0], pv[2], pv[3])],
    [P(pv[0], pv[1], pv[4]), P(pv[1], pv[2], pv[3])],
])
# 7 まる（かど 3どごとの てん）
cc = (2.2, 2.2)
T('circle', 'まる', '#9a6cc4', P(*regular(2.2, 2.2, 2.2, 120, 0)), [
    [B(-1, -1, 2.2, 6)],                                  # はんぶん
    [B(2.2, -1, 6, 2.2)],                                 # 4ぶんの1
    [B(-1, -1, 6, 1.0)],                                  # うえを まっすぐ
    [B(1.4, 1.4, 6, 6)],                                  # かどの ある かけら → C
    [P(cc, ray(cc, -90), ray(cc, -30), ray(cc, 30))],     # 3ぶんの1
    [B(1.5, -1, 2.9, 2.6)],                               # たての きりこみ → U
    [P((-1, -1), (2.2, -1), (2.2, 2.2), (1.2, 2.2), (1.2, 6), (-1, 6))],  # かぎ
    [B(-1, -1, 6, 2.2), B(2.2, 2.2, 6, 6)],
    [P(cc, ray(cc, -90), ray(cc, -30), ray(cc, 30)), P(cc, ray(cc, 30), ray(cc, 90), ray(cc, 150))],
])
# 8 やじるし
T('arrow', 'やじるし', '#b4c42e', unary_union([P((0, 2.2), (4, 2.2), (2, 0)), B(1.1, 2.2, 2.9, 5)]), [
    [B(-1, -1, 6, 2.2)],                                  # あたま と ぼう
    [B(-1, -1, 2, 6)],                                    # はんぶん
    [B(-1, -1, 2, 3.6)],                                  # ひだりうえ
    [B(-1, -1, 6, 3.4)],                                  # みじかい ぼう
    [P((-1, -1), (6, -1), (6, 2.2), (2, 2.2), (2, 4), (-1, 4))],  # かぎ
    [B(-1, -1, 2, 2.2), B(2, -1, 6, 2.2)],
    [B(-1, -1, 6, 2.2), B(-1, 2.2, 6, 3.3)],
])
# 9 いえ
T('house', 'いえ', '#f0943a', unary_union([P((0, 2), (4, 2), (2, 0)), B(0, 2, 4, 4.6)]), [
    [B(-1, -1, 6, 2)],                                    # やね と かべ
    [B(-1, -1, 2, 6)],                                    # はんぶん
    [B(-1, -1, 1.3, 6)],                                  # ひだりの ほそながい
    [P((-1, 1.35), (5, 5.25), (5, -1), (-1, -1))],        # ななめ
    [B(-1, 3.2, 2, 6)],                                   # ひだりしたの しかく
    [B(-1, -1, 2, 2), B(2, -1, 6, 2)],
    [B(-1, -1, 6, 2), B(-1, 2, 1.6, 6)],
])
# 10 だいけい
T('trap', 'だいけい', '#3fae6a', P((1.3, 0), (3.7, 0), (5, 3), (0, 3)), [
    [B(-1, -1, 2.5, 6)],                                  # はんぶん
    [B(-1, -1, 1.3, 6)],                                  # ひだりの さんかく
    [P((1.3, 0), (3.7, 0), (5, 3))],                      # ななめ
    [B(-1, -1, 6, 1.5)],                                  # うえと した
    [P((-1, -1), (2.5, -1), (2.5, 1.6), (1.6, 1.6), (1.6, 4), (-1, 4))],  # かいだん
    [B(-1, -1, 1.3, 6), B(3.7, -1, 6, 6)],
    [B(-1, -1, 6, 1.5), B(-1, 1.5, 2.5, 6)],
])

# ───────── しらべる どうぐ ─────────
EPS = 2e-3
NEAR = []
NB = .04  # ほとんど できる：すきま・はみだしが かたちの 4%いか
ROTS = [(r, m) for m in (False, True) for r in range(0, 360, 15)]

def clean(g):
    g = shapely.set_precision(g, 1e-6)
    ps = [p.simplify(1e-7) for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.area > 1e-4]
    ps = [p for p in ps if isinstance(p, Polygon) and p.area > 1e-4]
    return ps[0] if len(ps) == 1 else MultiPolygon(ps) if ps else Polygon()

def corners(g):
    """かど：（かどの おおきさ、ばしょ、つぎの へんの むき）。はんとけいまわりに まわる"""
    out = []
    for p in (g.geoms if isinstance(g, MultiPolygon) else [g]):
        if p.area < 1e-4: continue
        c = list(p.exterior.coords)[:-1]
        if not Polygon(c).exterior.is_ccw: c = c[::-1]
        for i in range(len(c)):
            a, b, d = c[i - 1], c[i], c[(i + 1) % len(c)]
            v1, v2 = (b[0] - a[0], b[1] - a[1]), (d[0] - b[0], d[1] - b[1])
            out.append((math.pi - math.atan2(v1[0] * v2[1] - v1[1] * v2[0], v1[0] * v2[0] + v1[1] * v2[1]), b, math.degrees(math.atan2(v2[1], v2[0]))))
    return out

class Var:
    def __init__(self, g): self.g = g; self.c = corners(g)

def variants(g):
    """そのまま と うらがえし（まわす かくどは fits で かどに あわせて きめる）"""
    return [Var(g), Var(affinity.scale(g, -1, 1, origin=(0, 0)))]

def fits(region, pieces):
    """pieces で region を ぴったり うめられるか。
    いちばん とがった かど w には、かならず どれかの パーツの かどが きて、その パーツの へんが w から でる へんに ぴったり そう。
    だから「パーツの かど q を w に、q から でる へんを w から でる へんに あわせる」だけ ためせば、どんな かくどでも もれない。"""
    if not pieces: return region.area < EPS
    if abs(sum(p[0].g.area for p in pieces) - region.area) > EPS * 5 + .004 * region.area: return False
    cs = [c for c in corners(region) if c[0] < math.pi - 1e-3] or corners(region)
    ang, w, dw = min(cs, key=lambda c: (round(c[0], 4), -c[1][0], c[1][1]))
    for i, pv in enumerate(pieces):
        if any(pieces[j][0].g.equals_exact(pv[0].g, 1e-6) for j in range(i)): continue
        rest = pieces[:i] + pieces[i + 1:]
        for v in pv:
            for a, q, dq in v.c:
                if a > ang + 1e-3: continue
                hh = affinity.rotate(v.g, dw - dq, origin=q)
                hh = affinity.translate(hh, w[0] - q[0], w[1] - q[1])
                if hh.difference(region).area > EPS: continue
                rem = clean(region.difference(hh))
                if rem.area < EPS: return not rest
                if fits(rem, rest): return True
    return False

def nearly(region, pieces, budget):
    """ほとんど うめられるか（すきま・はみだしの ごうけいが budget いか）。こどもには「はまった」に みえる"""
    if not pieces: return region.area <= budget
    if abs(sum(p[0].g.area for p in pieces) - region.area) > budget: return False
    cs = [c for c in corners(region) if c[0] < math.pi - 1e-3] or corners(region)
    ang, w, dw = min(cs, key=lambda c: (round(c[0], 4), -c[1][0], c[1][1]))
    for i, pv in enumerate(pieces):
        if any(pieces[j][0].g.equals_exact(pv[0].g, 1e-6) for j in range(i)): continue
        rest = pieces[:i] + pieces[i + 1:]
        for v in pv:
            for a, q, dq in v.c:
                if a > ang + .35: continue
                for turn in (dw - dq, dw - dq + math.degrees(math.pi - ang) - math.degrees(math.pi - a)):
                    hh = affinity.translate(affinity.rotate(v.g, turn, origin=q), w[0] - q[0], w[1] - q[1])
                    over = hh.difference(region).area
                    if over > budget: continue
                    rem = clean(region.difference(hh))
                    thin = clean(rem.buffer(-.09, join_style=2).buffer(.09, join_style=2)) if rem.area > EPS else Polygon()
                    b = budget - over - (rem.area - thin.area)
                    if b < 0: continue
                    if not rest: return thin.area <= b
                    if thin.area > EPS and nearly(thin, rest, b): return True
    return False

def norm(g):
    x0, y0, _, _ = g.bounds; return affinity.translate(g, -x0, -y0)

def unit(g):
    c = g.centroid; g = affinity.translate(g, -c.x, -c.y); k = 1 / math.sqrt(g.area); return affinity.scale(g, k, k, origin=(0, 0))

def similar(a, b):
    """おなじ かたちで おおきさだけ ちがう・ほとんど おなじ かたち（めんせきを そろえて、まわして かさねた ときの かさなり 8わり いじょう）"""
    ua, ub = unit(a), unit(b)
    best = 0
    for r, m in ROTS:
        h = affinity.rotate(affinity.scale(ua, -1, 1, origin=(0, 0)) if m else ua, r, origin=(0, 0))
        i = h.intersection(ub).area; best = max(best, i / (2 - i))
    return best > .8

# ───────── もんだいを つくる ─────────
def build(tg):
    shape = clean(tg['shape']); A = shape.area
    pieces, cuts = [], []
    for ci, cut in enumerate(tg['cuts']):
        rest, ids = shape, []
        parts = []
        for cutter in cut:
            parts.append(clean(rest.intersection(cutter))); rest = clean(rest.difference(cutter))
        parts.append(rest)
        for p in parts:
            assert isinstance(p, Polygon) and not p.is_empty, f"{tg['id']} きりかた{ci}：つながって いない"
            assert p.area > .07 * A, f"{tg['id']} きりかた{ci}：ちいさすぎる {p.area / A:.2f}"
            ids.append(len(pieces)); pieces.append(dict(g=p, cut=ci))
        cuts.append(ids)
    n = len(pieces)
    V = [variants(norm(p['g'])) for p in pieces]
    # かたちが できる くみあわせ
    tiles = []
    for k in (1, 2, 3):
        for sub in itertools.combinations(range(n), k):
            if abs(sum(pieces[i]['g'].area for i in sub) - A) > .01 * A: continue
            if fits(shape, [V[i] for i in sub]): tiles.append(list(sub))
    for ids in cuts: assert sorted(ids) in tiles, f"{tg['id']}：きりかたで できない {ids}"
    # ほとんど できる くみあわせ（すこし すきま・はみだし）も「できる」に いれる（まちがいに つかわない）
    for k in (2, 3):
        for sub in itertools.combinations(range(n), k):
            if list(sub) in tiles or abs(sum(pieces[i]["g"].area for i in sub) - A) > NB * A: continue
            if nearly(shape, [V[i] for i in sub], NB * A): tiles.append(list(sub)); NEAR.append((tg['id'], sub))
    # にている なかま
    cl = list(range(n))
    def root(i):
        while cl[i] != i: i = cl[i]
        return i
    for i, j in itertools.combinations(range(n), 2):
        if root(i) != root(j) and similar(pieces[i]['g'], pieces[j]['g']): cl[root(j)] = root(i)
    cls = [root(i) for i in range(n)]
    # むずかしさ ごとに つかえる きりかた（まちがいを えらべるか）
    def can(ci, m):
        ans = set(cuts[ci]); acl = {cls[i] for i in ans}
        cand = [i for i in range(n) if pieces[i]['cut'] != ci and cls[i] not in acl]
        for dec in itertools.combinations(cand, m):
            if len({pieces[i]['cut'] for i in dec}) < m or len({cls[i] for i in dec}) < m: continue
            opt = ans | set(dec)
            if any(set(t) <= opt and set(t) != ans for t in tiles): continue
            return True
        return False
    ok = {'e': [], 'n': [], 'h2': [], 'h3': []}
    for ci, ids in enumerate(cuts):
        if len(ids) == 2:
            if can(ci, 1): ok['e'].append(ci)
            if can(ci, 2): ok['n'].append(ci)
            if can(ci, 3): ok['h2'].append(ci)
        elif can(ci, 1): ok['h3'].append(ci)
    return shape, pieces, cuts, tiles, cls, ok

def pts_of(g, ox=0, oy=0):
    return [[round(x - ox, 3), round(y - oy, 3)] for x, y in list(g.exterior.coords)[:-1]]

def main():
    out = []
    for tg in TG:
        shape, pieces, cuts, tiles, cls, ok = build(tg)
        x0, y0, x1, y1 = shape.bounds
        extra = [t for t in tiles if t not in [sorted(c) for c in cuts]]
        print(tg['id'], len(pieces), 'pieces', {k: len(v) for k, v in ok.items()}, 'cuts', len(cuts), 'ほかの くみあわせ', extra, flush=True)
        for k, v in ok.items(): assert v, f"{tg['id']}：{k} で つかえる きりかたが ない"
        ps = []
        for p, c in zip(pieces, cls):
            ce = p['g'].centroid
            ps.append(dict(c=p['cut'], cl=c, at=[round(ce.x - x0, 3), round(ce.y - y0, 3)], p=pts_of(p['g'], ce.x, ce.y)))
        out.append(dict(id=tg['id'], name=tg['name'], color=tg['color'], size=[round(x1 - x0, 3), round(y1 - y0, 3)],
                        shape=pts_of(shape, x0, y0), pieces=ps, cuts=cuts, tiles=tiles, ok=ok))
    js = ('// かたちあわせクイズの もんだい（tools/make.py で つくる。てで なおさない）\n'
          '// shape：かたち／pieces：いろいろな きりかたの パーツ（c：きりかた、cl：にている なかま、at：かたちの なかの ばしょ、p：じゅうしんを 0,0 に した てん）\n'
          '// cuts：きりかたごとの パーツ／tiles：かたちが できる くみあわせ（ぜんぶ）／ok：むずかしさごとに つかえる きりかた\n'
          'window.AWASE = [\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in out) + '\n];\n')
    open(os.path.join(ROOT, 'puzzles.js'), 'w', encoding='utf-8', newline='\n').write(js)
    print(len(out), 'かたち', sum(len(o['cuts']) for o in out), 'きりかた')
    if sys.argv[1:2] == ['sheet']:
        cells = []
        for o in out:
            s = 30; W, H = o['size']
            d = lambda p, ox=0, oy=0: 'M' + 'L'.join(f'{x + ox:.3f} {y + oy:.3f}' for x, y in p) + 'Z'
            row = f'<svg width="{(W + .4) * s}" height="{(H + .4) * s}" viewBox="-.2 -.2 {W + .4} {H + .4}"><path d="{d(o["shape"])}" fill="{o["color"]}" stroke="#333" stroke-width=".04"/></svg>'
            for ci, ids in enumerate(o['cuts']):
                parts = ''.join(f'<path d="{d(o["pieces"][i]["p"], *o["pieces"][i]["at"])}" fill="{o["color"]}" stroke="#333" stroke-width=".04"/>' for i in ids)
                tag = ' '.join(k for k, v in o['ok'].items() if ci in v)
                cl = ','.join(str(o['pieces'][i]['cl']) for i in ids)
                row += f'<figure><svg width="{(W + .4) * s * .7}" height="{(H + .4) * s * .7}" viewBox="-.2 -.2 {W + .4} {H + .4}">{parts}</svg><figcaption>{ci} [{tag}] cl{cl}</figcaption></figure>'
            cells.append(f'<div class="c"><b>{o["id"]} {o["name"]}</b><div class="r">{row}</div></div>')
        open(os.path.join(HERE, 'sheet.html'), 'w', encoding='utf-8', newline='\n').write(
            '<!DOCTYPE html><meta charset="utf-8"><style>body{font:12px sans-serif}.r{display:flex;flex-wrap:wrap;gap:8px;align-items:center}figure{margin:0;text-align:center}.c{border-bottom:1px solid #ccc;padding:6px}</style>' + ''.join(cells))


# ───────── アイコンと og.jpg ─────────
def icons():
    from PIL import Image, ImageDraw, ImageFont
    def draw(d, g, ox, oy, k, fill, w):
        d.polygon([(ox + x * k, oy + y * k) for x, y in list(g.exterior.coords)[:-1]], fill=fill, outline='#3a2d22', width=w)
    sq = clean(B(0, 0, 4, 4)); cut = P((0, 0), (1.6, 0), (1.6, 2.2), (4, 3.2), (4, 4), (0, 4))
    a, b = clean(sq.intersection(cut)), clean(sq.difference(cut))
    for S in (192, 512):
        Z = S * 4; I = Image.new('RGB', (Z, Z), '#d9f7ec'); d = ImageDraw.Draw(I)
        d.rounded_rectangle([Z * .06, Z * .06, Z * .94, Z * .94], radius=Z * .16, fill='#ffffff')
        k = Z * .15; w = int(Z * .012)
        draw(d, a, Z * .14, Z * .2, k, '#6cc3d5', w)
        draw(d, affinity.rotate(b, 0), Z * .14 + .5 * k, Z * .2 - .25 * k, k, '#6cc3d5', w)
        I.resize((S, S), Image.LANCZOS).save(os.path.join(ROOT, f'icon-{S}.png'))
    W, H = 1200, 630; Z = 2
    O = Image.new('RGB', (W * Z, H * Z), '#d9f7ec'); d = ImageDraw.Draw(O)
    try: f = ImageFont.truetype('C:/Windows/Fonts/meiryob.ttc', 96 * Z); f2 = ImageFont.truetype('C:/Windows/Fonts/meiryob.ttc', 40 * Z)
    except Exception: f = f2 = ImageFont.load_default()
    d.text((W * Z / 2, 105 * Z), 'かたちあわせクイズ', fill='#1f9a7e', font=f, anchor='mm', stroke_width=10 * Z, stroke_fill='white')
    d.text((W * Z / 2, 205 * Z), 'どれと どれを あわせると できる？', fill='#3a2d22', font=f2, anchor='mm', stroke_width=6 * Z, stroke_fill='white')
    k = 70 * Z
    draw(d, sq, 200 * Z, 290 * Z, k, '#6cc3d5', 6)
    for i, (g, x, y, r) in enumerate([(a, 600, 290, 0), (b, 820, 300, 90), (clean(sq.intersection(B(-1, -1, 2.2, 2.2))), 600, 470, 0)]):
        draw(d, norm(affinity.rotate(g, r)), x * Z, y * Z, k * .75, '#6cc3d5', 6)
    O.resize((W, H), Image.LANCZOS).save(os.path.join(ROOT, 'og.jpg'), quality=88)
    print('icons ok')

if __name__ == '__main__':
    icons() if sys.argv[1:2] == ['icons'] else main()
