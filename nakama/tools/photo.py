"""なかまわけクイズの しゃしんを あつめる どうぐ。

  候補をさがして一覧画像（コンタクトシート）をつくる:
    python photo.py search ID SLOT SOURCE "query" [N]
      SLOT   : q（もんだいの写真）/ z（正解のあとの ひみつの写真）
      SOURCE : inat（iNaturalist、query は学名）/ commons（Wikimedia Commons の検索語）
               / openverse（Openverse の検索語。1日の回数制限があるので最後の手段）
    → cands/ID_SLOT/sheet.png をつくる（番号つき）。番号は search を重ねても通し番号。

  えらぶ:
    python photo.py pick ID SLOT K [crop x0 y0 x1 y1]   （crop は 0〜1 の割合。被写体が小さいときに寄る）
    → ../img/ID_SLOT.webp（長辺 640px）と、q のときは ../img/ID_t.webp（正方形 160px のサムネ）
    → credits/ID_SLOT.json（作者・ライセンス・出典）

  かくにん:
    python photo.py review OUT.png ID ID ...   （えらんだ q と z を ならべる）

  ライセンスは CC0 / パブリックドメイン / CC BY / CC BY-SA だけを通す（NC・ND は取らない）。
"""
import io, json, os, re, sys, time, html, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageFont, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, '..', 'img')
CRED = os.path.join(HERE, 'credits')
CANDS = os.environ.get('NAKAMA_CANDS') or os.path.join(os.environ.get('TEMP', HERE), 'nakama_cands')
UA = 'kids-quiz-photo-tool/1.0 (non-commercial educational app)'
for d in (IMG, CRED, CANDS): os.makedirs(d, exist_ok=True)


def get(url, tries=3):
    for t in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=40) as r: return r.read()
        except Exception as e:
            if t == tries - 1: raise
            time.sleep(2 + t * 3)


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
        return f'https://creativecommons.org/licenses/{kind}/{m.group(2) or "4.0"}/deed.ja'
    return 'https://creativecommons.org/publicdomain/mark/1.0/deed.ja'


def s_inat(q, n):
    u = 'https://api.inaturalist.org/v1/observations?' + urllib.parse.urlencode({
        'taxon_name': q, 'photo_license': 'cc0,cc-by,cc-by-sa', 'quality_grade': 'research',
        'per_page': n, 'order_by': 'votes', 'photos': 'true'})
    out = []
    for o in json.loads(get(u))['results']:
        for p in o.get('photos', [])[:1]:
            lc = (p.get('license_code') or '').upper().replace('CC-BY-SA', 'CC BY-SA').replace('CC-BY', 'CC BY')
            if not ok_license(lc): continue
            out.append({'thumb': p['url'].replace('square', 'medium'), 'full': p['url'].replace('square', 'large'),
                        'author': (p.get('attribution') or '').replace('(c) ', '').split(',')[0].strip(),
                        'license': lc, 'source': f"https://www.inaturalist.org/photos/{p['id']}",
                        'title': f"{(o.get('taxon') or {}).get('name', q)} (iNaturalist observation {o['id']})"})
    return out


def s_commons(q, n):
    u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'generator': 'search', 'gsrsearch': q + ' filetype:bitmap',
        'gsrnamespace': 6, 'gsrlimit': n, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata|mime', 'iiurlwidth': 1280})
    for t in range(6):  # Commons の けんさくは ときどき 「いそがしい」と ことわるので まって やりなおす
        d = json.loads(get(u))
        if 'error' not in d: break
        print('commons busy, retry'); time.sleep(5 + t * 5)
    pages = (d.get('query') or {}).get('pages', {})
    out = []
    for p in sorted(pages.values(), key=lambda p: p.get('index', 0)):
        ii = (p.get('imageinfo') or [{}])[0]; md = ii.get('extmetadata', {})
        lc = (md.get('LicenseShortName') or {}).get('value', '')
        if not ok_license(lc) or 'jpeg' not in ii.get('mime', '') and 'png' not in ii.get('mime', ''): continue
        out.append({'thumb': ii.get('thumburl'), 'full': ii.get('thumburl'), 'author': strip((md.get('Artist') or {}).get('value')) or '作者不詳',
                    'license': lc, 'source': ii.get('descriptionurl'), 'title': p['title'].replace('File:', '')})
    return out


def s_openverse(q, n):
    u = 'https://api.openverse.org/v1/images/?' + urllib.parse.urlencode({'q': q, 'license': 'cc0,pdm,by,by-sa', 'page_size': n})
    out = []
    for r in json.loads(get(u)).get('results', []):
        lc = ('CC0 1.0' if r['license'] == 'cc0' else 'Public Domain Mark 1.0' if r['license'] == 'pdm' else f"CC {r['license'].upper()} {r.get('license_version') or ''}".strip())
        out.append({'thumb': r.get('thumbnail') or r['url'], 'full': r['url'], 'author': r.get('creator') or '作者不詳', 'license': lc,
                    'source': r.get('foreign_landing_url') or r['url'], 'title': r.get('title') or ''})
    return out


def cdir(i, slot): d = os.path.join(CANDS, f'{i}_{slot}'); os.makedirs(d, exist_ok=True); return d


def search(i, slot, src, q, n=12):
    d = cdir(i, slot); mp = os.path.join(d, 'meta.json')
    meta = json.load(open(mp, encoding='utf-8')) if os.path.exists(mp) else []
    got = {'inat': s_inat, 'commons': s_commons, 'openverse': s_openverse}[src](q, int(n))
    seen = {m['source'] for m in meta}
    for c in got:
        if c['source'] in seen or not c['thumb']: continue
        try:
            b = get(c['thumb']); im = Image.open(io.BytesIO(b)); im.load()
        except Exception as e:
            print('skip', c['source'], e); continue
        k = len(meta); im.convert('RGB').save(os.path.join(d, f'{k}.jpg'), quality=85)
        c['k'] = k; c['size'] = im.size; meta.append(c); seen.add(c['source'])
    json.dump(meta, open(mp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    sheet(d, meta); print(f'{len(meta)} candidates -> {os.path.join(d, "sheet.png")}')


def sheet(d, meta, cell=260, cols=4):
    if not meta: return
    rows = (len(meta) + cols - 1) // cols
    S = Image.new('RGB', (cols * cell, rows * cell), 'white'); dr = ImageDraw.Draw(S)
    try: font = ImageFont.truetype('arial.ttf', 26)
    except Exception: font = ImageFont.load_default()
    for m in meta:
        im = Image.open(os.path.join(d, f"{m['k']}.jpg")); im.thumbnail((cell - 8, cell - 8))
        x, y = (m['k'] % cols) * cell, (m['k'] // cols) * cell
        S.paste(im, (x + (cell - im.width) // 2, y + (cell - im.height) // 2))
        dr.rectangle([x, y, x + 44, y + 32], fill='black'); dr.text((x + 6, y + 2), str(m['k']), fill='yellow', font=font)
    S.save(os.path.join(d, 'sheet.png'))


def pick(i, slot, k, crop=None):
    d = cdir(i, slot); meta = json.load(open(os.path.join(d, 'meta.json'), encoding='utf-8'))
    m = next(x for x in meta if x['k'] == int(k))
    im = Image.open(io.BytesIO(get(m['full']))); im = ImageOps.exif_transpose(im).convert('RGB')
    if crop:
        x0, y0, x1, y1 = map(float, crop); W, H = im.size
        im = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
    big = im.copy(); big.thumbnail((640, 640), Image.LANCZOS)
    big.save(os.path.join(IMG, f'{i}_{slot}.webp'), 'WEBP', quality=72, method=6)
    if slot == 'q':
        t = ImageOps.fit(im, (160, 160), Image.LANCZOS); t.save(os.path.join(IMG, f'{i}_t.webp'), 'WEBP', quality=70, method=6)
    rec = {k2: m[k2] for k2 in ('title', 'author', 'license', 'source')}; rec['license_url'] = lic_url(m['license']); rec['id'] = i; rec['slot'] = slot
    json.dump(rec, open(os.path.join(CRED, f'{i}_{slot}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('saved', i, slot, big.size, os.path.getsize(os.path.join(IMG, f'{i}_{slot}.webp')) // 1024, 'KB', '|', rec['license'], '|', rec['author'])


def review(ids, out):
    """えらんだ しゃしん（q と z）を ならべた かくにん用の いちらん"""
    cell = 230; ids = [i for i in ids]
    S = Image.new('RGB', (cell * 2 + 150, cell * len(ids)), 'white'); dr = ImageDraw.Draw(S)
    try: font = ImageFont.truetype('arial.ttf', 20)
    except Exception: font = ImageFont.load_default()
    for r, i in enumerate(ids):
        dr.text((6, r * cell + 10), i, fill='black', font=font)
        for c, slot in enumerate('qz'):
            f = os.path.join(IMG, f'{i}_{slot}.webp')
            if not os.path.exists(f): dr.text((150 + c * cell + 20, r * cell + 100), 'MISSING', fill='red', font=font); continue
            im = Image.open(f); im.thumbnail((cell - 8, cell - 8)); S.paste(im, (150 + c * cell, r * cell + 4))
    S.save(out); print('review ->', out)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == 'search': search(a[1], a[2], a[3], a[4], *(a[5:6]))
    elif a and a[0] == 'pick': pick(a[1], a[2], a[3], a[5:9] if len(a) > 4 and a[4] == 'crop' else None)
    elif a and a[0] == 'review': review(a[2:], a[1])
    else: print(__doc__)
