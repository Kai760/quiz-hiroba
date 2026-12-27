"""かこみクイズの アイコン（icon-192/512.png）と og.jpg を つくる。  python icons.py"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, '..')
CHOU = Image.open(os.path.join(APP, '..', 'seesaw', 'img', 'chou.webp')).convert('RGBA')
GREEN, RED, YEL = (34, 164, 71), (236, 59, 48), (255, 213, 46)


def board(S):
    """S×S の ばん：みどりの まると あかい さんかく、かさなりが きいろく ひかる"""
    k = 4; W = S * k
    im = Image.new('RGBA', (W, W), (255, 255, 255, 255))
    u = W / 100
    circ = [(38 - 28) * u, (40 - 28) * u, (38 + 28) * u, (40 + 28) * u]
    tri = [(40 * u, 46 * u), (94 * u, 46 * u), (67 * u, 94 * u)]
    m1 = Image.new('L', (W, W), 0); ImageDraw.Draw(m1).ellipse(circ, fill=255)
    m2 = Image.new('L', (W, W), 0); ImageDraw.Draw(m2).polygon(tri, fill=255)
    both = Image.composite(m1, Image.new('L', (W, W), 0), m2)
    im.paste(Image.new('RGBA', (W, W), YEL + (255,)), (0, 0), both.point(lambda v: v * 140 // 255))
    d = ImageDraw.Draw(im)
    lw = int(3.2 * u)
    d.ellipse(circ, outline=GREEN, width=lw)
    d.line(tri + [tri[0]], fill=RED, width=lw, joint='curve')
    for x, y, s in [(24, 30, 14), (46, 22, 13), (25, 52, 13), (54, 55, 13), (78, 57, 13), (67, 77, 12), (84, 20, 13), (16, 84, 13)]:
        c = CHOU.copy(); c.thumbnail((int(s * u), int(s * u)), Image.LANCZOS)
        im.paste(c, (int(x * u - c.width / 2), int(y * u - c.height / 2)), c)
    return im.resize((S, S), Image.LANCZOS)


def icon(S):
    bg = Image.new('RGBA', (S, S), (195, 232, 106, 255))
    b = board(int(S * .78)); m = Image.new('L', b.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, b.width - 1, b.height - 1], radius=int(b.width * .12), fill=255)
    o = (S - b.width) // 2; bg.paste(b, (o, o), m)
    return bg.convert('RGB')


icon(512).save(os.path.join(APP, 'icon-512.png'))
icon(192).save(os.path.join(APP, 'icon-192.png'))

og = Image.new('RGB', (1200, 630), (214, 240, 160))
d = ImageDraw.Draw(og)
for i in range(630):  # うえから したへ うすい みどり
    t = i / 630; d.line([(0, i), (1200, i)], fill=(int(246 - 40 * t), int(255 - 25 * t), int(225 - 95 * t)))
b = board(500); m = Image.new('L', b.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, 499, 499], radius=60, fill=255)
og.paste(b, (650, 65), m)
f = ImageFont.truetype('C:/Windows/Fonts/BIZ-UDGothicB.ttc', 112)
cols = [GREEN, RED, (42, 120, 228), (255, 149, 0), (160, 68, 216), (240, 56, 138)]
x = 70
for ch, c in zip('かこみ', cols):
    d.text((x, 150), ch, font=f, fill='white', stroke_width=14, stroke_fill=c); x += 125
x = 70
for ch, c in zip('クイズ', cols[3:]):
    d.text((x, 290), ch, font=f, fill='white', stroke_width=14, stroke_fill=c); x += 125
f2 = ImageFont.truetype('C:/Windows/Fonts/BIZ-UDGothicB.ttc', 40)
d.text((74, 455), 'わくの なかに いくつ いる？', font=f2, fill=(70, 100, 20))
og.save(os.path.join(APP, 'og.jpg'), quality=86)
print('ok')
