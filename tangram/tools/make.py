"""タングラムクイズの もんだいを つくる：かたち（シルエット）と、それを つくる パーツ・まぎらわしい パーツ。
    python make.py          … たしかめて ../puzzles.js を かく
    python make.py sheet    … ぜんぶの もんだいを ならべた sheet.html も かく（めで たしかめる よう）

たしかめる こと（shapely が いる：pip install shapely）
  - せいかいの パーツで ちゃんと かたちが できる
  - ほかの くみあわせ（まぎらわしい パーツを まぜた 1〜4こ）では、まわしても うらがえしても かたちが できない
  - まぎらわしい パーツは、せいかいの パーツや ほかの まぎらわしい パーツと おなじ かたちに ならない
これで、アプリが まぎらわしい パーツを どう えらんでも、こたえは 1とおりに なる。
"""
import itertools, json, math, os, sys
import shapely
from shapely.geometry import Polygon, MultiPolygon
from shapely import affinity
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
S2, S3 = math.sqrt(2), math.sqrt(3)

# ───────── かたちの かきかた：('P', x, y) の てん と ('A', cx, cy, r, a0, a1) の えんの いちぶ（y は した むき、かくどは とけいまわり） ─────────
def P(*pts): return [('P', float(x), float(y)) for x, y in pts]
def R(x, y, w, h): return P((x, y), (x + w, y), (x + w, y + h), (x, y + h))
def A(cx, cy, r, a0, a1): return [('A', float(cx), float(cy), float(r), float(a0), float(a1))]
def semi(cx, cy, r, a0): return A(cx, cy, r, a0, a0 + 180)           # はんえん（a0=180 で うえ はんぶん）
def quarter(cx, cy, r, a0): return P((cx, cy)) + A(cx, cy, r, a0, a0 + 90)
def reg(cx, cy, r, n, a0=-90): return [(cx + r * math.cos(math.radians(a0 + 360 * i / n)), cy + r * math.sin(math.radians(a0 + 360 * i / n))) for i in range(n)]

def tf(shape, k=1.0, dx=0.0, dy=0.0, mx=False):
    """かくだい・いどう・さゆう はんてん（mx）"""
    out = []
    for n in shape:
        if n[0] == 'P':
            x = -n[1] if mx else n[1]; out.append(('P', x * k + dx, n[2] * k + dy))
        else:
            _, cx, cy, r, a0, a1 = n
            if mx: cx, a0, a1 = -cx, 180 - a0, 180 - a1
            out.append(('A', cx * k + dx, cy * k + dy, r * k, a0, a1))
    return out

def pts(shape):
    """ぽりごんの てん（えんは かくど 3どごとの てん。どの えんも おなじ あみめに のるので、まわしても てんが そろう）"""
    out = []
    for n in shape:
        if n[0] == 'P': out.append((n[1], n[2])); continue
        _, cx, cy, r, a0, a1 = n
        lo, hi = min(a0, a1), max(a0, a1)
        inner = [a for a in range(math.floor(lo / 3) * 3, math.ceil(hi / 3) * 3 + 1, 3) if lo + 1e-9 < a < hi - 1e-9]
        if a1 < a0: inner.reverse()
        seen = [a0] + inner + [a1]
        for a in seen: out.append((cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))))
    clean = []
    for p in out:
        if clean and math.dist(p, clean[-1]) < 1e-9: continue
        clean.append(p)
    if len(clean) > 1 and math.dist(clean[0], clean[-1]) < 1e-9: clean.pop()
    return clean

def poly(shape): return Polygon(pts(shape)).buffer(0)

def svg(shape, ox=0.0, oy=0.0):
    f = lambda v: f'{v:.3f}'.rstrip('0').rstrip('.') if abs(v) > 5e-4 else '0'
    d, cur = [], None
    for n in shape:
        if n[0] == 'P':
            p = (n[1] - ox, n[2] - oy); d.append(('M' if not d else 'L') + f(p[0]) + ' ' + f(p[1])); cur = p; continue
        _, cx, cy, r, a0, a1 = n
        s = (cx + r * math.cos(math.radians(a0)) - ox, cy + r * math.sin(math.radians(a0)) - oy)
        e = (cx + r * math.cos(math.radians(a1)) - ox, cy + r * math.sin(math.radians(a1)) - oy)
        if cur is None or math.dist(cur, s) > 1e-6: d.append(('M' if not d else 'L') + f(s[0]) + ' ' + f(s[1]))
        d.append(f'A{f(r)} {f(r)} 0 {1 if abs(a1 - a0) > 180 else 0} {1 if a1 > a0 else 0} {f(e[0])} {f(e[1])}'); cur = e
    return ''.join(d) + 'Z'

# ───────── もんだい ─────────
# lv：e=かんたん（3つから2つ） n=ふつう（4つから2つ） h=むずかしい（5つから2つ／4つから3つ）
# decoy の t：'e' ひとめで ちがう かたち／'s' にているけど おおきさや ほそながさが ちがう
PUZ = []
def Q(id, name, lv, pieces, decoys):
    PUZ.append(dict(id=id, name=name, lv=lv, pieces=pieces, decoys=decoys))

# 2つで できる かたち
Q('sq_rect', 'しかく', 'enh', [R(0, 0, 2, 1), R(0, 1, 2, 1)],
  [('e', P((0, 0), (2, 0), (0, 2))), ('s', R(0, 0, 3, 1)), ('s', R(0, 0, 2, 1.6)), ('e', semi(1, 1, 1, 180))])
Q('sq_tri', 'しかく', 'enh', [P((0, 0), (2, 0), (0, 2)), P((2, 0), (2, 2), (0, 2))],
  [('e', R(0, 0, 2, 1)), ('s', P((0, 0), (1.4, 0), (0, 1.4))), ('s', P((0, 0), (2, 0), (0, 1.2))), ('e', quarter(0, 0, 1.6, 0))])
Q('sq_L', 'しかく', 'nh', [P((0, 0), (2, 0), (2, 1), (1, 1), (1, 2), (0, 2)), R(1, 1, 1, 1)],
  [('e', P((0, 0), (1, 0), (0, 1))), ('s', R(0, 0, 1, 2)), ('s', R(0, 0, 1.5, 1.5)), ('s', P((0, 0), (2.4, 0), (2.4, 1), (1, 1), (1, 2.4), (0, 2.4)))])
Q('long_sq', 'ながしかく', 'enh', [R(0, 0, 2, 2), R(2, 0, 2, 2)],
  [('e', P((0, 0), (2, 0), (0, 2))), ('s', R(0, 0, 1.4, 1.4)), ('s', R(0, 0, 3, 2)), ('e', semi(1, 1, 1, 180))])
Q('long_32', 'ながしかく', 'nh', [R(0, 0, 2, 2), R(2, 0, 1, 2)],
  [('s', R(0, 0, 1, 3)), ('s', R(0, 0, 1.4, 1.4)), ('e', P((0, 0), (1, 0), (0, 2))), ('s', R(0, 0, 2, 1.4))])
Q('tri_half', 'さんかく', 'enh', [P((0, 2), (2, 2), (2, 0)), P((2, 2), (4, 2), (2, 0))],
  [('e', R(0, 0, 2, 1)), ('s', P((0, 1.3), (2, 1.3), (2, 0))), ('s', P((0, 1.4), (1.4, 1.4), (1.4, 0))), ('e', quarter(0, 2, 2, 270))])
Q('tri_trap', 'さんかく', 'nh', [P((1, 1.5), (3, 1.5), (2, 0)), P((0, 3), (4, 3), (3, 1.5), (1, 1.5))],
  [('s', P((0, 2.2), (2, 2.2), (1, 0))), ('s', P((0, 1.5), (4, 1.5), (3.4, 0), (0.6, 0))), ('e', R(0, 0, 2, 1.5)), ('s', P((0, 1.5), (3.2, 1.5), (2.4, 0), (0.8, 0)))])
Q('house', 'いえ', 'enh', [P((0, 1.5), (3, 1.5), (1.5, 0)), R(0, 1.5, 3, 2)],
  [('s', P((0, 2.4), (3, 2.4), (1.5, 0))), ('s', R(0, 0, 2.2, 2)), ('e', semi(1.5, 1.5, 1.5, 180)), ('s', R(0, 0, 3, 1.2))])
Q('arrow', 'やじるし', 'enh', [R(0, 1, 2, 1), P((2, 0), (3.5, 1.5), (2, 3))],
  [('s', P((0, 0), (1, 1), (0, 2))), ('s', R(0, 0, 3, 1)), ('e', A(0, 1.5, 1.5, 270, 450)), ('s', R(0, 0, 2, 1.6))])
Q('fish', 'さかな', 'enh', [P((0, 1.5), (1.5, 0), (3, 1.5), (1.5, 3)), P((3, 1.5), (4.2, 0.4), (4.2, 2.6))],
  [('s', P((0, 1), (1, 0), (2, 1), (1, 2))), ('s', P((0, 1.5), (1.6, 0), (1.6, 3))), ('e', R(0, 0, 2, 2)), ('e', semi(1, 1, 1, 180))])
# ハート：ななめの しかく ＋ はんえん 2つ
hB, hT, hL, hR = (2, 4), (2, 4 - 2 * S2), (2 - S2, 4 - S2), (2 + S2, 4 - S2)
hML, hMR = ((hL[0] + 2) / 2, (hL[1] + hT[1]) / 2), ((hR[0] + 2) / 2, (hR[1] + hT[1]) / 2)
heartL = P(hB, hL) + A(hML[0], hML[1], 1, 135, 315)
heartR = P(hB) + A(hMR[0], hMR[1], 1, 225, 405)
Q('heart2', 'ハート', 'enh', [heartL, heartR],
  [('s', tf(heartL, .74)), ('e', semi(1.2, 1.2, 1.2, 180)), ('s', tf(heartR, 1.22)), ('e', P((0, 0), (2, 0), (1, 2.2)))])
# ほし：たての せんで はんぶんに
def star(r_in, R_out=2.0, cx=2.0, cy=2.1):
    v = []
    for i in range(5):
        a = math.radians(-90 + 72 * i); v.append((cx + R_out * math.cos(a), cy + R_out * math.sin(a)))
        a = math.radians(-90 + 36 + 72 * i); v.append((cx + r_in * math.cos(a), cy + r_in * math.sin(a)))
    return v  # o0 i0 o1 i1 o2 i2 o3 i3 o4 i4
sv = star(.85)
starR, starL = P(*sv[0:6]), P(*sv[5:10], sv[0])
fat = star(1.15)
Q('star2', 'ほし', 'enh', [starL, starR],
  [('s', P(*fat[5:10], fat[0])), ('s', tf(starR, .74)), ('e', P((0, 0), (1.2, 0), (.6, 1.9))), ('s', tf(P(*star(.6)[0:6]), 1))])
Q('circle2', 'まる', 'enh', [semi(1.5, 1.5, 1.5, 180), semi(1.5, 1.5, 1.5, 0)],
  [('s', semi(1.1, 1.1, 1.1, 180)), ('e', quarter(0, 0, 1.5, 0)), ('s', semi(2, 2, 2, 0)), ('e', P((0, 0), (3, 0), (1.5, 1.5)))])
Q('kinoko', 'きのこ', 'enh', [semi(2, 2, 2, 180), R(1.3, 2, 1.4, 1.6)],
  [('s', R(0, 0, 1.4, 2.6)), ('s', semi(1.5, 1.5, 1.5, 180)), ('e', P((0, 2), (4, 2), (2, 0))), ('s', R(0, 0, 2.2, 1.6))])
Q('ice', 'アイスクリーム', 'enh', [semi(2, 1.4, 1.4, 180), P((0.6, 1.4), (3.4, 1.4), (2, 4.4))],
  [('s', semi(1, 1, 1, 180)), ('s', P((0, 0), (2.8, 0), (1.4, 1.8))), ('e', quarter(0, 0, 1.4, 0)), ('e', R(0, 0, 2.8, 1))])
Q('boat', 'ふね', 'enh', [P((2.2, 0), (2.2, 2.5), (0.4, 2.5)), P((0, 2.5), (4, 2.5), (3.2, 3.5), (0.8, 3.5))],
  [('s', P((1.8, 0), (1.8, 1.6), (0, 1.6))), ('s', P((0, 0), (3, 0), (2.4, 1), (0.6, 1))), ('e', R(0, 0, 4, 1)), ('e', semi(1, 1, 1, 0))])
Q('rhombus', 'ひしがた', 'enh', [P((0, 1.5), (4, 1.5), (2, 0)), P((0, 1.5), (4, 1.5), (2, 3))],
  [('s', P((0, 2.2), (4, 2.2), (2, 0))), ('s', P((0, 1.5), (2.8, 1.5), (1.4, 0))), ('e', R(0, 0, 4, 1.5)), ('e', semi(2, 0, 2, 0))])
Q('gem', 'ほうせき', 'enh', [P((0.6, 0), (3.4, 0), (4, 1), (0, 1)), P((0, 1), (4, 1), (2, 3.4))],
  [('s', P((0, 0), (4, 0), (2, 1.6))), ('s', P((1.1, 0), (2.9, 0), (4, 1), (0, 1))), ('e', R(0, 0, 4, 1)), ('e', semi(2, 0, 2, 0))])
Q('train2', 'でんしゃ', 'enh', [R(0, 0.5, 3, 1.5), quarter(3, 2, 1.5, 270)],
  [('s', quarter(0, 1, 1, 270)), ('s', R(0, 0, 2, 1.5)), ('s', P((0, 0), (0, 1.5), (1.5, 1.5))), ('e', semi(1, 1, 1, 180))])
Q('tree2', 'き', 'enh', [P((0, 3.2), (3, 3.2), (1.5, 0)), R(1.15, 3.2, 0.7, 0.8)],
  [('s', R(0, 0, 0.7, 1.8)), ('s', P((0, 2), (3, 2), (1.5, 0))), ('e', semi(1.5, 1.5, 1.5, 180)), ('s', R(0, 0, 1.4, 0.8))])
Q('ribbon', 'リボン', 'enh', [P((0, 0), (2, 1.5), (0, 3)), P((4, 0), (2, 1.5), (4, 3))],
  [('s', P((0, 0), (1.4, 1), (0, 2))), ('s', P((0, 0), (2.8, 1.5), (0, 3))), ('e', A(0, 1.5, 1.5, 270, 450)), ('e', R(0, 0, 1.6, 1.6))])
pv = reg(2, 2.1, 2, 5)
Q('pent2', 'ごかくけい', 'nh', [P(pv[0], pv[1], pv[4]), P(pv[1], pv[2], pv[3], pv[4])],
  [('s', tf(P(pv[0], pv[1], pv[4]), .72)), ('s', P((0, 2), (3.8, 2), (1.9, 0))), ('e', R(0, 0, 2.4, 1.6)), ('s', tf(P(pv[1], pv[2], pv[3], pv[4]), .78))])
hv = [(2 + 2 * math.cos(math.radians(60 * i)), S3 + 2 * math.sin(math.radians(60 * i))) for i in range(6)]  # みぎ から とけいまわり
hc = (2, S3)
Q('hex2', 'ろっかくけい', 'nh', [P(hv[3], hv[0], hv[5], hv[4]), P(hv[3], hv[0], hv[1], hv[2])],
  [('s', P((0, S3), (4, S3), (2.6, 0), (1.4, 0))), ('s', tf(P(hv[3], hv[0], hv[5], hv[4]), .76)), ('e', R(0, 0, 4, S3)), ('e', P((0, S3), (2, S3), (1, 0)))])
Q('trap2', 'だいけい', 'nh', [R(0, 0, 2, 2), P((2, 0), (4, 2), (2, 2))],
  [('s', P((0, 0), (1.5, 1.5), (0, 1.5))), ('s', R(0, 0, 2, 1.5)), ('s', P((0, 0), (1, 2), (0, 2))), ('e', semi(1, 1, 1, 180))])

# 3つで できる かたち（むずかしい）
Q('sq3', 'しかく', 'h', [P((0, 0), (2, 0), (0, 2)), P((2, 0), (2, 2), (1, 1)), P((0, 2), (2, 2), (1, 1))],
  [('s', P((0, 0), (1.5, 0), (.75, .75))), ('e', R(0, 0, 2, 1))])
Q('circle3', 'まる', 'h', [semi(1.5, 1.5, 1.5, 180), quarter(1.5, 1.5, 1.5, 90), quarter(1.5, 1.5, 1.5, 0)],
  [('s', quarter(0, 0, 1.1, 0)), ('s', semi(1.1, 1.1, 1.1, 180))])
Q('pent3', 'ごかくけい', 'h', [P(pv[0], pv[1], pv[2]), P(pv[0], pv[2], pv[3]), P(pv[0], pv[3], pv[4])],
  [('s', tf(P(pv[0], pv[2], pv[3]), .78)), ('s', P((0, 0), (2.4, 0), (1.2, 1.2)))])
Q('hex3', 'ろっかくけい', 'h', [P(hc, hv[0], hv[1], hv[2]), P(hc, hv[2], hv[3], hv[4]), P(hc, hv[4], hv[5], hv[0])],
  [('s', P((0, 1.4), (1.4, 0), (2.8, 1.4), (1.4, 2.8))), ('e', P((0, S3), (2, S3), (1, 0)))])
Q('hex3b', 'ろっかくけい', 'h', [P(hv[3], hv[0], hv[5], hv[4]), P(hv[3], hc, hv[1], hv[2]), P(hc, hv[0], hv[1])],
  [('s', tf(P(hc, hv[0], hv[1]), .7)), ('s', P((0, S3), (3, S3), (2.5, 0), (0.5, 0)))])
sx = sv[0][0]; sy = sv[1][1]
Q('star3', 'ほし', 'h', [P(sv[0], sv[1], sv[9]), P((sx, sy), sv[1], sv[2], sv[3], sv[4], sv[5]), P(sv[5], sv[6], sv[7], sv[8], sv[9], (sx, sy))],
  [('s', tf(P(sv[0], sv[1], sv[9]), 1.45)), ('s', tf(P((sx, sy), sv[1], sv[2], sv[3], sv[4], sv[5]), .75))])
Q('trap3', 'だいけい', 'h', [P((0, 2), (1, 0), (1, 2)), R(1, 0, 2, 2), P((3, 0), (4, 2), (3, 2))],
  [('s', R(0, 0, 1.4, 2)), ('s', P((0, 2), (1.4, 0), (1.4, 2)))])
Q('cat', 'ねこ', 'h', [R(0, 1, 3, 2.2), P((0, 1), (1.1, 1), (0, 0)), P((1.9, 1), (3, 1), (3, 0))],
  [('s', R(0, 0, 3, 1.5)), ('s', P((0, 1.6), (1.6, 1.6), (0, 0))), ('e', semi(.7, .7, .7, 180))])
Q('rocket', 'ロケット', 'h', [P((1, 1.5), (3, 1.5), (2, 0)), R(1, 1.5, 2, 2), P((0.3, 4.2), (3.7, 4.2), (3, 3.5), (1, 3.5))],
  [('s', P((0, 2.2), (2, 2.2), (1, 0))), ('s', R(0, 0, 2, 1.3)), ('e', semi(1, 1, 1, 180))])
heartD = P(hB, hL, hT, hR)
Q('heart3', 'ハート', 'h', [heartD, A(hML[0], hML[1], 1, 135, 315), A(hMR[0], hMR[1], 1, 225, 405)],
  [('s', semi(.75, .75, .75, 180)), ('s', P((0, 1), (1, 0), (2, 1), (1, 2)))])
Q('fish3', 'さかな', 'h', [P((0, 1.5), (3, 1.5), (1.5, 0)), P((0, 1.5), (3, 1.5), (1.5, 3)), P((3, 1.5), (4.2, 0.4), (4.2, 2.6))],
  [('s', P((0, 1.5), (1, 0.4), (1, 2.6))), ('s', P((0, 1.1), (2.2, 1.1), (1.1, 0)))])
Q('tree3', 'き', 'h', [P((0.3, 1.6), (2.7, 1.6), (1.5, 0)), P((0, 3), (3, 3), (2.2, 1.6), (0.8, 1.6)), R(1.1, 3, 0.8, 0.9)],
  [('s', R(0, 0, 0.8, 1.7)), ('s', P((0, 2.3), (2.4, 2.3), (1.2, 0))), ('e', semi(1.2, 1.2, 1.2, 180))])
Q('train3', 'でんしゃ', 'h', [R(0, 0.5, 3, 1.5), quarter(3, 2, 1.5, 270), R(0.3, 2, 4, 0.5)],
  [('s', quarter(0, 1, 1, 270)), ('s', R(0, 0, 2.8, 0.8))])
Q('arrow3', 'やじるし', 'h', [R(0, 1, 2, 1), P((2, 0), (3.5, 1.5), (2, 1.5)), P((2, 1.5), (3.5, 1.5), (2, 3))],
  [('s', R(0, 0, 3, 1)), ('s', P((0, 0), (1, 1), (0, 1)))])


# ───────── たしかめる ─────────
EPS = 2e-3
ROTS = [(r, m) for m in (False, True) for r in range(0, 360, 15)]

def corners(g):
    """とがった かど（うちがわの かくど）と その ばしょ"""
    out = []
    for p in (g.geoms if isinstance(g, MultiPolygon) else [g]):
        if p.area < 1e-4: continue
        c = list(p.exterior.coords)[:-1]
        if Polygon(c).exterior.is_ccw is False: c = c[::-1]
        n = len(c)
        for i in range(n):
            a, b, d = c[i - 1], c[i], c[(i + 1) % n]
            v1, v2 = (b[0] - a[0], b[1] - a[1]), (d[0] - b[0], d[1] - b[1])
            cr, dt = v1[0] * v2[1] - v1[1] * v2[0], v1[0] * v2[0] + v1[1] * v2[1]
            turn = math.atan2(cr, dt)
            out.append((math.pi - turn, b))
    return out

class Var:
    def __init__(self, g):
        self.g = g; self.c = corners(g)

def variants(g):
    vs, seen = [], []
    for r, m in ROTS:
        h = affinity.scale(g, -1, 1, origin=(0, 0)) if m else g
        h = affinity.rotate(h, r, origin=(0, 0))
        vs.append(Var(h))
    return vs

def fits(region, pieces):
    """pieces（Var の りすと の りすと）で region を ぴったり うめられるか"""
    if not pieces: return region.area < EPS
    tot = sum(p[0].g.area for p in pieces)
    if abs(tot - region.area) > EPS * 5 + 0.004 * region.area: return False
    cs = [c for c in corners(region) if c[0] < math.pi - 1e-3]
    if not cs: cs = corners(region)
    ang, w = min(cs, key=lambda c: (round(c[0], 4), -c[1][0], c[1][1]))
    for i, pv in enumerate(pieces):
        if any(pieces[j][0].g.equals_exact(pv[0].g, 1e-9) for j in range(i)): continue  # おなじ パーツは 1かいで よい
        rest = pieces[:i] + pieces[i + 1:]
        for v in pv:
            for a, q in v.c:
                if a > ang + 1e-3: continue
                h = affinity.translate(v.g, w[0] - q[0], w[1] - q[1])
                if h.difference(region).area > EPS: continue
                rem = region.difference(h)
                if rem.area < EPS: return not rest
                rem = clean(rem)
                if fits(rem, rest): return True
    return False

def clean(g):
    """こまかい かけらや いっちょくせんの てんを とる（かどは まるめない）"""
    g = shapely.set_precision(g, 1e-6)
    ps = [p.simplify(1e-7) for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.area > 1e-4]
    ps = [p for p in ps if isinstance(p, Polygon) and p.area > 1e-4]
    return ps[0] if len(ps) == 1 else MultiPolygon(ps) if ps else Polygon()

def norm(g):
    x0, y0, _, _ = g.bounds; return affinity.translate(g, -x0, -y0)

def check(q):
    tgt = clean(unary_union([poly(s) for s in q['pieces']]))
    cor = [variants(norm(poly(s))) for s in q['pieces']]
    dec = [variants(norm(poly(s))) for _, s in q['decoys']]
    ok = fits(tgt, cor)
    errs = [] if ok else ['せいかいで できない']
    allp = [('c', i, v) for i, v in enumerate(cor)] + [('d', i, v) for i, v in enumerate(dec)]
    k = len(cor)
    for n in range(1, min(len(allp), 4) + 1):
        for sub in itertools.combinations(allp, n):
            if all(s[0] == 'c' for s in sub) and n == k: continue
            if fits(tgt, [s[2] for s in sub]): errs.append('ほかでも できる: ' + ' '.join(f'{s[0]}{s[1]}' for s in sub))
    # まぎらわしい パーツが ほかと おなじ かたちでないか
    for i, d in enumerate(dec):
        for j, o in enumerate(cor + dec[:i]):
            if fits(o[0].g, [d]): errs.append(f'd{i} が {"c" if j < k else "d"}{j if j < k else j - k} と おなじ かたち')
    return errs


# ───────── かきだす ─────────
def piece_out(shape, origin=None):
    g = poly(shape)
    if origin is None:
        x0, y0, _, _ = g.bounds; shape = tf(shape, 1, -x0, -y0); g = poly(shape)
    c = g.centroid; cx, cy = c.x, c.y
    bb = []
    for r in (0, 90, 180, 270):
        h = affinity.rotate(affinity.translate(g, -cx, -cy), r, origin=(0, 0)); bb.append([round(v, 3) for v in h.bounds])
    o = dict(d=svg(shape, cx, cy), bb=bb, a=round(g.area, 3))
    if origin is not None: o['at'] = [round(cx - origin[0], 3), round(cy - origin[1], 3)]
    return o

def main():
    bad = 0; out = []
    for q in PUZ:
        errs = check(q)
        print(q['id'], 'OK' if not errs else errs, flush=True)
        bad += bool(errs)
        tgt = unary_union([poly(s) for s in q['pieces']])
        x0, y0, x1, y1 = tgt.bounds
        out.append(dict(id=q['id'], name=q['name'], lv=q['lv'], k=len(q['pieces']), size=[round(x1 - x0, 3), round(y1 - y0, 3)],
                        pieces=[piece_out(s, (x0, y0)) for s in q['pieces']],
                        decoys=[dict(piece_out(s), t=t) for t, s in q['decoys']]))
    if bad: print('NG', bad); sys.exit(1)
    js = ('// タングラムクイズの もんだい（tools/make.py で つくる。てで なおさない）\n'
          '// pieces：せいかいの パーツ（at は かたちの なかの ばしょ）／decoys：まぎらわしい パーツ（t：e ひとめで ちがう・s にている）\n'
          '// d は じゅうしんを 0,0 に した かたち、bb は 0・90・180・270ど まわした ときの はこ\n'
          'window.TANGRAM = [\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in out) + '\n];\n')
    open(os.path.join(ROOT, 'puzzles.js'), 'w', encoding='utf-8', newline='\n').write(js)
    print(len(out), 'puzzles', {l: sum(l in o['lv'] for o in out) for l in 'enh'})
    if sys.argv[1:2] == ['sheet']:
        cells = []
        for o in out:
            W, H = o['size']; s = 34
            t = ''.join(f'<path d="{p["d"]}" transform="translate({p["at"][0]} {p["at"][1]})" fill="#3a3f6b" stroke="#3a3f6b" stroke-width=".03"/>' for p in o['pieces'])
            parts = ''.join(f'<svg width="{(p["bb"][0][2]-p["bb"][0][0]+.4)*s}" height="{(p["bb"][0][3]-p["bb"][0][1]+.4)*s}" viewBox="{p["bb"][0][0]-.2} {p["bb"][0][1]-.2} {p["bb"][0][2]-p["bb"][0][0]+.4} {p["bb"][0][3]-p["bb"][0][1]+.4}"><path d="{p["d"]}" fill="{col}"/></svg>'
                            for p, col in [(p, '#f5a623') for p in o['pieces']] + [(p, '#4aa3df' if p['t'] == 's' else '#9b59b6') for p in o['decoys']])
            cells.append(f'<div class="c"><b>{o["id"]} {o["name"]} {o["lv"]}</b><svg width="{(W+.4)*s}" height="{(H+.4)*s}" viewBox="-.2 -.2 {W+.4} {H+.4}">{t}</svg><div>{parts}</div></div>')
        open(os.path.join(HERE, 'sheet.html'), 'w', encoding='utf-8', newline='\n').write(
            '<!DOCTYPE html><meta charset="utf-8"><style>body{font:13px sans-serif;display:flex;flex-wrap:wrap;gap:10px}.c{border:1px solid #ccc;padding:6px;width:380px}.c div svg{margin:3px;background:#f4f4f4}</style>' + ''.join(cells))



# ───────── アイコンと og.jpg（python make.py icons） ─────────
def icons():
    from PIL import Image, ImageDraw, ImageFont
    cols = ['#ff6b6b', '#ffb020', '#4aa8ff', '#3ecf8e', '#b07cff']
    def draw(d, shapes, ox, oy, k, fills, outline=None, w=0):
        for s, c in zip(shapes, fills):
            p = [(ox + x * k, oy + y * k) for x, y in pts(s)]
            d.polygon(p, fill=c, outline=outline, width=w)
    cat = next(q for q in PUZ if q['id'] == 'cat')['pieces']
    for S in (192, 512):
        Z = S * 4; I = Image.new('RGB', (Z, Z), '#d9f7ec'); d = ImageDraw.Draw(I)
        d.rounded_rectangle([Z * .06, Z * .06, Z * .94, Z * .94], radius=Z * .16, fill='#ffffff')
        k = Z * .23; ox, oy = (Z - 3 * k) / 2, (Z - 3.2 * k) / 2
        draw(d, cat, ox, oy, k, [cols[2], cols[0], cols[1]], outline='#ffffff', w=int(Z * .012))
        I.resize((S, S), Image.LANCZOS).save(os.path.join(ROOT, f'icon-{S}.png'))
    W, H = 1200, 630; Z = 2
    O = Image.new('RGB', (W * Z, H * Z), '#d9f7ec'); d = ImageDraw.Draw(O)
    try: f = ImageFont.truetype('C:/Windows/Fonts/meiryob.ttc', 100 * Z); f2 = ImageFont.truetype('C:/Windows/Fonts/meiryob.ttc', 40 * Z)
    except Exception: f = f2 = ImageFont.load_default()
    d.text((W * Z / 2, 110 * Z), 'タングラムクイズ', fill='#1f9a7e', font=f, anchor='mm', stroke_width=10 * Z, stroke_fill='white')
    d.text((W * Z / 2, 215 * Z), 'この かたちは、どれと どれで できる？', fill='#3a2d22', font=f2, anchor='mm', stroke_width=6 * Z, stroke_fill='white')
    k = 70 * Z
    house = next(q for q in PUZ if q['id'] == 'house')['pieces']
    draw(d, house, 260 * Z, 280 * Z, k, ['#3a3f6b'] * 2, outline='#3a3f6b', w=2)
    draw(d, house[:1], 560 * Z, 300 * Z, k, [cols[0]], outline='#ffffff', w=6)
    draw(d, [tf(house[1], 1, 0, -1.5)], 560 * Z, 450 * Z, k, [cols[2]], outline='#ffffff', w=6)
    draw(d, [P((0, 1.4), (1.4, 1.4), (1.4, 0))], 820 * Z, 330 * Z, k, [cols[3]], outline='#ffffff', w=6)
    draw(d, [semi(1, 1, 1, 180)], 830 * Z, 470 * Z, k, [cols[1]], outline='#ffffff', w=6)
    O.resize((W, H), Image.LANCZOS).save(os.path.join(ROOT, 'og.jpg'), quality=88)
    print('icons ok')

if __name__ == '__main__':
    icons() if sys.argv[1:2] == ['icons'] else main()
