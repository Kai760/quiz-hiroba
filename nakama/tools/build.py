"""しゃしんを あつめた あとに うごかす：credits.html と アイコン・og.jpg を つくる。
    python build.py
"""
import glob, html, json, os, re
from PIL import Image, ImageDraw, ImageFont, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
names, groups = {}, {}
src = open(os.path.join(ROOT, 'data.js'), encoding='utf-8').read()
for m in re.finditer(r"PLANT\('(\w+)', '([^']+)'", src): names[m.group(1)] = m.group(2); groups[m.group(1)] = 'shoku'
for m in re.finditer(r"\['(\w+)', '([^']+)', '(\w+)', '[enh]'", src): names[m.group(1)] = m.group(2); groups[m.group(1)] = m.group(3)
GN = dict(re.findall(r"\{ id: '(\w+)', name: '([^']+)'", src))
order = list(names)

recs = {}
for f in glob.glob(os.path.join(HERE, 'credits', '*.json')):
    r = json.load(open(f, encoding='utf-8')); recs[(r['id'], r['slot'])] = r
missing = [f'{i}_{s}' for i in order for s in 'qz' if (i, s) not in recs]
print('missing', missing)

e = html.escape
items = []
for g, gname in GN.items():
    items.append(f'<h2>{e(gname)}</h2><ul>')
    for i in order:
        if groups[i] != g: continue
        for s, label in (('q', ''), ('z', '（ひみつの しゃしん）' if g != 'shoku' else '（はっぱ）')):
            r = recs.get((i, s))
            if not r: continue
            items.append(f'<li><b>{e(names[i])}{label}</b> <a href="{e(r["source"])}" rel="noopener">{e(r["title"][:120])}</a> — {e(r["author"][:80])}（<a href="{e(r["license_url"])}" rel="license noopener">{e(r["license"])}</a>）</li>')
    items.append('</ul>')
page = f'''<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><title>写真について｜なかまわけクイズ</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="icon-192.png">
<style>body{{margin:0;background:#eef9e6;color:#26323c;font:15px/1.7 "Hiragino Sans","Yu Gothic UI",sans-serif}}main{{max-width:760px;margin:auto;padding:24px 18px 60px}}h1{{font-size:24px}}h2{{font-size:19px;margin-top:1.6em;border-bottom:3px solid #9fd38a}}ul{{padding-left:1.2em}}li{{margin:.4em 0;overflow-wrap:anywhere}}a{{color:#0a62a8}}.back{{display:inline-block;padding:10px 20px;background:#2ea836;color:#fff;border-radius:24px;text-decoration:none;font-weight:700}}</style></head>
<body><main><a class="back" href="./">もどる</a><h1>写真について（おとなの方へ）</h1>
<p>このアプリの写真は、iNaturalist・Wikimedia Commons などで、下記の作者が自由な利用を許可するライセンス（CC0・パブリックドメイン・CC BY・CC BY-SA）で公開しているものを使わせていただいています。いずれも縮小・一部切り抜きをして WebP 形式に変換しています。CC BY-SA の写真を加工したものは、同じ CC BY-SA ライセンスで提供します。</p>
<p>分類について：小学校受験などで使われる言い方に合わせて、両生類を「かえるの なかま」、爬虫類を「とかげ・へびの なかま」、哺乳類を「おちちで そだつ なかま」と呼んでいます。昆虫・クモ・ダンゴムシ・ムカデなどは、まとめて「むし」としています。</p>
{"".join(items)}
</main></body></html>'''
open(os.path.join(ROOT, 'credits.html'), 'w', encoding='utf-8', newline='\n').write(page)
print('credits.html', len(recs), 'photos')

# アイコン：4しゅるいの いきものの まるい しゃしん
def thumb(i, size):
    p = os.path.join(ROOT, 'img', f'{i}_t.webp')
    return ImageOps.fit(Image.open(p).convert('RGB'), (size, size), Image.LANCZOS) if os.path.exists(p) else Image.new('RGB', (size, size), '#9fd38a')
def circle(im):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).ellipse([0, 0, im.size[0] - 1, im.size[1] - 1], fill=255); return m
for S in (192, 512):
    I = Image.new('RGB', (S, S), '#dff5d8'); d = ImageDraw.Draw(I)
    pics = ['amagaeru', 'penguin', 'iruka', 'tentou']; r = int(S * .4); pad = int(S * .07)
    for k, i in enumerate(pics):
        t = thumb(i, r); x = pad + (k % 2) * (S - 2 * pad - r); y = pad + (k // 2) * (S - 2 * pad - r)
        d.ellipse([x - S * .015, y - S * .015, x + r + S * .015, y + r + S * .015], fill='white'); I.paste(t, (x, y), circle(t))
    I.save(os.path.join(ROOT, f'icon-{S}.png'))
W, H = 1200, 630
O = Image.new('RGB', (W, H), '#e6f7dc'); d = ImageDraw.Draw(O)
try: f = ImageFont.truetype('C:/Windows/Fonts/meiryob.ttc', 92); f2 = ImageFont.truetype('C:/Windows/Fonts/meiryob.ttc', 38)
except Exception: f = f2 = ImageFont.load_default()
d.text((W / 2, 120), 'なかまわけクイズ', fill='#2e7d32', font=f, anchor='mm', stroke_width=8, stroke_fill='white')
d.text((W / 2, 215), 'この いきもの、どの なかま？', fill='#3a2d22', font=f2, anchor='mm')
pics = ['asagao', 'kabuto', 'kumanomi', 'amagaeru', 'kamereon', 'penguin', 'iruka']
r = 140; gap = (W - len(pics) * r) / (len(pics) + 1)
for k, i in enumerate(pics):
    t = thumb(i, r); x = int(gap + k * (r + gap)); y = 330 + (k % 2) * 70
    d.ellipse([x - 7, y - 7, x + r + 7, y + r + 7], fill='white'); O.paste(t, (x, y), circle(t))
O.save(os.path.join(ROOT, 'og.jpg'), quality=86)
print('icons + og ok')
