"""ごほうびの でんしゃの しゃしんを あつめる どうぐ（クイズひろば で きょうつう）。

  候補をさがして一覧画像をつくる:
    python photo.py search ID "Commons の検索語" [N]
    → %TEMP%/densha_cands/ID/sheet.png（番号つき。search を重ねても通し番号）

  えらぶ:
    python photo.py pick ID K [crop x0 y0 x1 y1]   （crop は 0〜1 の割合。なければ まんなかを 4:3 で きりぬく）
    → ../img/ID.webp（800×600）と credits/ID.json（作者・ライセンス・出典）

  まとめる:
    python photo.py build   → ../densha.js（trains.json の じゅん。しゃしんの ある でんしゃ だけ）と ../credits.html、
                              ずかん よう の ちいさい しゃしん ../img/s/ID.webp。quiz が ない でんしゃは ここで クイズに くばる
                              （trains.json の hard: 1 は「むずかしい」で ノーミスの ときだけ もらえる でんしゃ。クイズごとに 3だい）

  ライセンスは CC0 / パブリックドメイン / CC BY / CC BY-SA だけを通す（NC・ND は取らない）。
"""
import io, json, os, re, sys, time, html, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageFont, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
IMG = os.path.join(ROOT, 'img')
CRED = os.path.join(HERE, 'credits')
CANDS = os.path.join(os.environ.get('TEMP', HERE), 'densha_cands')
UA = 'kids-quiz-photo-tool/1.0 (non-commercial educational app)'
for d in (IMG, CRED, CANDS): os.makedirs(d, exist_ok=True)


def get(url, tries=4):
    for t in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=40) as r: return r.read()
        except Exception:
            if t == tries - 1: raise
            time.sleep(3 + t * 5)


def strip(s): return html.unescape(re.sub(r'<[^>]+>', '', s or '')).strip()


def ok_license(name):
    n = (name or '').lower().replace('-', ' ')
    if 'nc' in n.split() or ' nd' in n or 'noncommercial' in n or 'noderiv' in n: return False
    return n.startswith('cc by') or n.startswith('cc0') or 'public domain' in n or n.startswith('pd') or n == 'cc by sa'


def lic_url(name):
    n = name.lower()
    m = re.match(r'cc[ -]by([ -]sa)?[ -]?(\d\.\d)?', n)
    if n.startswith('cc0'): return 'https://creativecommons.org/publicdomain/zero/1.0/deed.ja'
    if m:
        kind = 'by-sa' if m.group(1) else 'by'
        jp = '/jp' if re.search(r'\bjp\b', n) else ''  # CC BY 2.1 jp など くにべつの ライセンス
        return f'https://creativecommons.org/licenses/{kind}/{m.group(2) or "4.0"}{jp}/deed.ja'
    return 'https://creativecommons.org/publicdomain/mark/1.0/deed.ja'


def s_commons(q, n):
    u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'generator': 'search', 'gsrsearch': q + ' filetype:bitmap',
        'gsrnamespace': 6, 'gsrlimit': n, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata|mime|size', 'iiurlwidth': 1280})
    for t in range(6):  # Commons は ときどき「いそがしい」と ことわるので まって やりなおす
        d = json.loads(get(u))
        if 'error' not in d: break
        print('commons busy, retry'); time.sleep(5 + t * 5)
    pages = (d.get('query') or {}).get('pages', {})
    out = []
    for p in sorted(pages.values(), key=lambda p: p.get('index', 0)):
        ii = (p.get('imageinfo') or [{}])[0]; md = ii.get('extmetadata', {})
        lc = (md.get('LicenseShortName') or {}).get('value', '')
        if not ok_license(lc) or 'jpeg' not in ii.get('mime', ''): continue
        if ii.get('width', 0) < 1000 or ii.get('width', 0) < ii.get('height', 1): continue  # よこながで ある ていど おおきい もの
        thumb = (ii.get('thumburl') or '').replace('/1280px-', '/330px-')
        out.append({'thumb': thumb, 'full': ii.get('thumburl'), 'author': strip((md.get('Artist') or {}).get('value')) or '作者不詳',
                    'license': lc, 'source': ii.get('descriptionurl'), 'title': p['title'].replace('File:', '')})
    return out


def cdir(i): d = os.path.join(CANDS, i); os.makedirs(d, exist_ok=True); return d


def search(i, q, n=12):
    d = cdir(i); mp = os.path.join(d, 'meta.json')
    meta = json.load(open(mp, encoding='utf-8')) if os.path.exists(mp) else []
    seen = {m['source'] for m in meta}
    for c in s_commons(q, int(n)):
        if c['source'] in seen or not c['thumb']: continue
        try:
            im = Image.open(io.BytesIO(get(c['thumb']))); im.load()
        except Exception as e:
            print('skip', c['source'], e); continue
        k = len(meta); im.convert('RGB').save(os.path.join(d, f'{k}.jpg'), quality=85)
        c['k'] = k; meta.append(c); seen.add(c['source'])
    json.dump(meta, open(mp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    sheet(d, meta); print(f'{i}: {len(meta)} candidates -> {os.path.join(d, "sheet.png")}')


def sheet(d, meta, cell=250, cols=4):
    if not meta: return
    rows = (len(meta) + cols - 1) // cols
    S = Image.new('RGB', (cols * cell, rows * cell * 3 // 4), 'white'); dr = ImageDraw.Draw(S)
    try: font = ImageFont.truetype('arial.ttf', 24)
    except Exception: font = ImageFont.load_default()
    ch = cell * 3 // 4
    for m in meta:
        im = Image.open(os.path.join(d, f"{m['k']}.jpg")); im.thumbnail((cell - 6, ch - 6))
        x, y = (m['k'] % cols) * cell, (m['k'] // cols) * ch
        S.paste(im, (x + (cell - im.width) // 2, y + (ch - im.height) // 2))
        dr.rectangle([x, y, x + 40, y + 28], fill='black'); dr.text((x + 5, y + 1), str(m['k']), fill='yellow', font=font)
    S.save(os.path.join(d, 'sheet.png'))


def pick(i, k, crop=None):
    meta = json.load(open(os.path.join(cdir(i), 'meta.json'), encoding='utf-8'))
    m = next(x for x in meta if x['k'] == int(k))
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(get(m['full'])))).convert('RGB')
    if crop:
        x0, y0, x1, y1 = map(float, crop); W, H = im.size
        im = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
    im = ImageOps.fit(im, (800, 600), Image.LANCZOS)
    im.save(os.path.join(IMG, f'{i}.webp'), 'WEBP', quality=74, method=6)
    rec = {k2: m[k2] for k2 in ('title', 'author', 'license', 'source')}; rec['license_url'] = lic_url(m['license']); rec['id'] = i
    json.dump(rec, open(os.path.join(CRED, f'{i}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('picked', i, m['title'], m['license'])


QUIZZES = ['seesaw', 'kage', 'tsumiki', 'kasane', 'kaiten', 'nakama', 'kimari', 'awase', 'kakomi']  # ごほうびを くばる クイズ


def assign(trains):
    """quiz が まだ ない でんしゃを クイズに くばる（いちど きめたら trains.json に のこして かえない）。
    いちばん すくない クイズに、おなじ せん（line）・おなじ なかま（cat）が かさならない ように いれる。"""
    cnt = {q: [t for t in trains if t.get('quiz') == q] for q in QUIZZES}
    for t in trains:
        if t.get('quiz') in QUIZZES: continue
        def cost(q):
            m = cnt[q]
            return (len(m), sum(x.get('line') == t.get('line') for x in m), sum(x.get('cat') == t.get('cat') for x in m), QUIZZES.index(q))
        q = min(QUIZZES, key=cost); t['quiz'] = q; cnt[q].append(t)


def thumb(i):
    src, dst = os.path.join(IMG, i + '.webp'), os.path.join(IMG, 's', i + '.webp')
    if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src): return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im = Image.open(src).convert('RGB'); im.thumbnail((320, 240), Image.LANCZOS); im.save(dst, 'WEBP', quality=72, method=6)


def build():
    tp = os.path.join(HERE, 'trains.json')
    trains = json.load(open(tp, encoding='utf-8'))
    have = [t for t in trains if os.path.exists(os.path.join(IMG, t['id'] + '.webp')) and os.path.exists(os.path.join(CRED, t['id'] + '.json'))]
    assign(have)
    with open(tp, 'w', encoding='utf-8', newline='\n') as f:
        f.write('[\n' + ',\n'.join(' ' + json.dumps(t, ensure_ascii=False) for t in trains) + '\n]\n')
    for t in have: thumb(t['id'])
    keys = ('id', 'name', 'sub', 'yomi', 'real', 'quiz', 'hard')
    js = ('// ごほうびの でんしゃ（tools/photo.py build で つくる。てで なおさない）\n'
          '// name: こどもに みせる なまえ／sub: かたち・いろ など／quiz: この でんしゃが でる クイズ\n'
          'window.DENSHA = [\n' + ',\n'.join(json.dumps({k: t[k] for k in keys if t.get(k)}, ensure_ascii=False) for t in have) + '\n];\n')
    open(os.path.join(ROOT, 'densha.js'), 'w', encoding='utf-8', newline='\n').write(js)
    rows = []
    for t in have:
        c = json.load(open(os.path.join(CRED, t['id'] + '.json'), encoding='utf-8'))
        e = html.escape
        rows.append(f'<li><img src="img/s/{t["id"]}.webp" alt="" loading="lazy"><div><b>{e(t["name"])}</b>（{e(t["real"])}）<br>'
                    f'<a href="{e(c["source"])}">{e(c["title"])}</a><br>作者：{e(c["author"])}　'
                    f'ライセンス：<a href="{e(c["license_url"])}">{e(c["license"])}</a>（きりぬき・縮小して使用）</div></li>')
    page = f'''<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><title>でんしゃの しゃしん｜クイズひろば</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{{margin:0;background:#f3f8ff;color:#3a2d22;font:15px/1.7 "Hiragino Sans","Yu Gothic UI",sans-serif}}main{{max-width:760px;margin:auto;padding:24px 18px 60px}}h1{{font-size:24px}}ul{{list-style:none;padding:0}}li{{display:flex;gap:12px;margin:.8em 0;overflow-wrap:anywhere}}li img{{width:120px;height:90px;object-fit:cover;border-radius:6px;flex:none}}a{{color:#0a62a8}}.back{{display:inline-block;padding:10px 20px;background:#1d8ce8;color:#fff;border-radius:24px;text-decoration:none;font-weight:700}}</style></head>
<body><main><a class="back" href="javascript:history.back()">もどる</a><h1>でんしゃの しゃしん（おとなの方へ）</h1>
<p>問題を1回もまちがえずに解いたときに出て、「でんしゃずかん」にたまっていく電車の写真です（{len(have)}まい）。すべて Wikimedia Commons で自由な利用が許されている写真（CC BY / CC BY-SA / パブリックドメイン など）を、作者のクレジットとともに使っています。写真は 800×600 にきりぬき・縮小しています。</p>
<ul>
{chr(10).join(rows)}
</ul>
<p><a href="./">でんしゃずかんへ</a>　<a href="../">くいずの ひろばへ もどる</a></p>
</main></body></html>
'''
    open(os.path.join(ROOT, 'credits.html'), 'w', encoding='utf-8', newline='\n').write(page)
    per = {q: sum(t['quiz'] == q for t in have) for q in QUIZZES}
    print(f'{len(have)}/{len(trains)} trains', per)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'search': search(a[1], a[2], *(a[3:4]))
    elif a[0] == 'pick': pick(a[1], a[2], a[4:8] if len(a) > 3 and a[3] == 'crop' else None)
    elif a[0] == 'build': build()
