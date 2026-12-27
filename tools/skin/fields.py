"""Шесть полей 2D из дерева, латуни и сукна: python tools/skin/fields.py public/assets/boards
Картинка 1600x1600 (в долях 1000): рамка 30, под клетками латунная плита, сукно 156..844. Клетки, подписи и логотип рисует игра.
Дерево берётся с поля лендинга (board-top-v2.webp), чтобы поле в игре было из того же материала. Нужен node с playwright.
"""
import math, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1]
A, B = 156, 844          # сукно
R = [
 dict(n=1, felt=('#1c6a4b', '#124a35'), wood=('#7a4a2a', '#3a2012'), m=('#e6b27c', '#9c6236'), bed='#8a5a34'),
 dict(n=2, felt=('#2c5590', '#1a3764'), wood=('#5f6063', '#434448'), m=('#d6dada', '#858b8b'), bed='#6f7577'),
 dict(n=3, felt=('#93293a', '#681826'), wood=('#7a3420', '#592212'), m=('#e0a765', '#8f5f2c'), bed='#8a5a28'),
 dict(n=4, felt=('#0f6f78', '#084850'), wood=('#262c30', '#15191c'), m=('#f6f8f8', '#9aa3a8'), bed='#7d868a'),
 dict(n=5, felt=('#6d3a78', '#472251'), wood=('#50301c', '#352010'), m=('#f3d794', '#ad853a'), bed='#94702e'),
 dict(n=6, felt=('#25221f', '#0d0c0b'), wood=('#1b1815', '#090807'), m=('#ffe596', '#c48d26'), bed='#a87a22'),
]

def rot4(s):
    return ''.join(f'<g transform="rotate({a} 500 500)">{s}</g>' for a in (0, 90, 180, 270))

def pattern(n, c):
    s = f'fill="none" stroke="{c}"'
    if n == 2:   # тонкая полоска, как на костюме
        return 14, 14, f'<path d="M7 0V14" {s} stroke-width="1"/>', .20
    if n == 3:   # стёганый ромб
        return 44, 44, f'<path d="M0 22L22 0L44 22L22 44Z" {s} stroke-width="1.2"/><circle cx="22" cy="0" r="2.2" fill="{c}"/><circle cx="22" cy="44" r="2.2" fill="{c}"/><circle cx="0" cy="22" r="2.2" fill="{c}"/><circle cx="44" cy="22" r="2.2" fill="{c}"/>', .26
    if n == 4:   # волны: купеческий порт
        a = ''.join(f'<path d="M{x} {y}a{r} {r} 0 0 1 {2*r} 0" {s} stroke-width="1.1"/>' for x0, y in ((0, 20), (-20, 40), (20, 40)) for r in (20, 13, 6) for x in (x0 + 20 - r,))
        return 40, 40, a + ''.join(f'<path d="M{x0+20-r} 0a{r} {r} 0 0 1 {2*r} 0" {s} stroke-width="1.1"/>' for x0 in (-20, 20) for r in (20, 13, 6)), .24
    if n == 5:   # лоза: четырёхлистник
        leaf = ''.join(f'<path d="M30 30C20 22 20 10 30 4C40 10 40 22 30 30Z" transform="rotate({a} 30 30)" {s} stroke-width="1.2"/>' for a in (0, 90, 180, 270))
        return 60, 60, leaf + f'<circle cx="0" cy="0" r="5" {s}/><circle cx="60" cy="0" r="5" {s}/><circle cx="0" cy="60" r="5" {s}/><circle cx="60" cy="60" r="5" {s}/>', .26
    return None

def corner(n):
    """украшение левого верхнего угла сукна; x,y от угла (A,A)"""
    M, D = 'url(#m)', 'stroke="url(#m)" fill="none"'
    t = f'<g transform="translate({A} {A})">'
    if n == 2:
        return t + f'<path d="M14 54V14H54" {D} stroke-width="5"/></g>'
    if n == 3:
        return t + f'<path d="M14 80V44A30 30 0 0 0 44 14H80" {D} stroke-width="4"/><path d="M22 22l10 -10 10 10 -10 10z" transform="translate(-8 2)" fill="{M}"/></g>'
    if n == 4:
        fan = ''.join(f'<path d="M12 12L{12+78*math.cos(math.radians(a)):.1f} {12+78*math.sin(math.radians(a)):.1f}" {D} stroke-width="2"/>' for a in range(0, 91, 15))
        return t + fan + f'<path d="M90 12A78 78 0 0 1 12 90" {D} stroke-width="4"/><path d="M58 12A46 46 0 0 1 12 58" {D} stroke-width="2.5"/></g>'
    if n == 5:
        half = f'<path d="M14 14C60 20 66 60 44 62C28 62 30 42 44 44M40 18C70 10 92 22 112 14" {D} stroke-width="3.5" stroke-linecap="round"/><path d="M74 15c6 -9 18 -9 22 0c-6 7 -16 7 -22 0z" fill="{M}"/>'
        return t + half + f'<g transform="matrix(0 1 1 0 0 0)">{half}</g><circle cx="20" cy="20" r="7" fill="{M}"/></g>'
    if n == 6:
        rays = ''.join(f'<path d="M10 10L{10+r*math.cos(math.radians(a)):.1f} {10+r*math.sin(math.radians(a)):.1f}" {D} stroke-width="{w}"/>' for a, r, w in ((0, 150, 5), (11, 128, 2), (22, 116, 3), (33, 108, 2), (45, 118, 5), (57, 108, 2), (68, 116, 3), (79, 128, 2), (90, 150, 5)))
        arcs = ''.join(f'<path d="M{10+r} 10A{r} {r} 0 0 1 10 {10+r}" {D} stroke-width="{w}"/>' for r, w in ((34, 6), (62, 2.5), (92, 4)))
        return t + rays + arcs + f'<path d="M10 10H52A42 42 0 0 1 10 52Z" fill="{M}"/></g>'
    return ''

def frame(n):
    """украшение рамки: одна сторона (верх) и угол, поворачивается четыре раза"""
    M = 'url(#m)'
    if n == 2:
        return f'<rect x="2" y="2" width="44" height="25" fill="{M}"/><rect x="2" y="2" width="25" height="44" fill="{M}"/><circle cx="15" cy="15" r="4" fill="#3a3d40"/>'
    if n == 3:
        return ''.join(f'<circle cx="{x}" cy="15" r="4.6" fill="{M}"/>' for x in range(50, 960, 50)) + f'<path d="M2 2H40L2 40Z" fill="{M}"/>'
    if n == 4:
        return f'<path d="M40 15H960" stroke="{M}" stroke-width="3"/><path d="M2 2H50A24 24 0 0 1 27 27A24 24 0 0 1 2 50Z" fill="{M}"/>'
    if n == 5:
        d = ''.join(f'<path d="M{x} 15q12 -14 24 0t24 0" fill="none" stroke="{M}" stroke-width="2.6"/><circle cx="{x+12}" cy="17" r="2.8" fill="{M}"/><circle cx="{x+36}" cy="13" r="2.8" fill="{M}"/>' for x in range(68, 910, 48))
        return d + f'<path d="M2 2H58C52 22 40 27 27 27C27 40 22 52 2 58Z" fill="{M}"/><circle cx="16" cy="16" r="6" fill="#472251"/>'
    if n == 6:
        d = ''.join(f'<path d="M{x} 26L{x+21.5} 6L{x+43} 26Z" fill="none" stroke="{M}" stroke-width="2.6"/><path d="M{x+13} 26L{x+21.5} 17L{x+30} 26Z" fill="{M}"/>' for x in range(70, 918, 43))
        return d + f'<path d="M0 0H66V12H50V27H27V50H12V66H0Z" fill="{M}"/><path d="M14 4L24 14L14 24L4 14Z" fill="#0d0c0b"/>'
    return ''


S = 1600
K = S / 1000
HERE = os.path.dirname(os.path.abspath(__file__))
LAND = os.path.join(HERE, '../../public/dealtown/img/dealtown/board-top-v2.webp')
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
px = lambda v: round(v * K)


def mix(a, b, t):
    return a + (b - a) * t[..., None]


def wood_rail():
    """Верхняя планка рамки лендинга в серых тонах: 0..1, волокна вдоль."""
    im = Image.open(LAND).convert('L').crop((60, 5, 1540, 46)).resize((S, px(27)), Image.LANCZOS)
    a = np.asarray(im, float)
    a = (a - a.min()) / (np.percentile(a, 99.5) - a.min())
    y = np.linspace(0, 1, a.shape[0])[:, None]
    bevel = np.where(y < .12, .22, 0) - np.clip((y - .72) / .28, 0, 1) * .35   # свет на внешнем ребре, тень у латуни
    return np.clip(a + bevel, 0, 1.2)


def cloth(seed):
    """Сукно: мелкий ворс и мягкие разводы, среднее 0."""
    rng = np.random.default_rng(seed)
    n = lambda k, r: np.asarray(Image.fromarray(rng.integers(0, 256, (S // k, S // k)).astype('uint8')).resize((S, S), Image.BICUBIC).filter(ImageFilter.GaussianBlur(r)), float)
    out = np.zeros((S, S))
    for a, w in ((n(1, .8), .5), (n(6, 3), .35), (n(60, 10), .22)):
        out += (a - a.mean()) / a.std() * w
    return out


def ornaments(jobs):
    """Узоры сукна, уголки и накладки рамки: SVG в PNG с прозрачностью через Chromium."""
    d = tempfile.mkdtemp()
    for k, svg in jobs.items():
        open(f'{d}/{k}.svg', 'w').write(svg)
    js = ("const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:%d,height:%d}});"
          "for(const k of %s){await p.setContent('<body style=\"margin:0\">'+require('fs').readFileSync('%s/'+k+'.svg','utf8'));"
          "await p.screenshot({path:'%s/'+k+'.png',omitBackground:true})}await b.close()})()" % (S, S, list(jobs), d, d))
    subprocess.run(['node', '-e', js], check=True)
    return {k: Image.open(f'{d}/{k}.png').convert('RGBA') for k in jobs}


def svg(r, body, extra=''):
    m1, m2 = r['m']
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 1000 1000" style="display:block"><defs>'
            f'<linearGradient id="m" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="60" y2="60" spreadMethod="reflect"><stop offset="0" stop-color="{m1}"/><stop offset="1" stop-color="{m2}"/></linearGradient>'
            f'{extra}</defs>{body}</svg>')


def overlay(im, orn, dy=3, blur=3, dark=150):
    """Накладная деталь с мягкой тенью под ней."""
    a = orn.getchannel('A')
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0))
    sh.putalpha(a.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: v * dark // 255))
    im.alpha_composite(sh, (0, 0)) if not dy else im.alpha_composite(sh.crop((0, 0, S, S - dy)), (0, dy))
    im.alpha_composite(orn)


jobs = {}
for r in R:
    n, m1 = r['n'], r['m'][0]
    lines = f'<rect x="{A+20}" y="{A+20}" width="{B-A-40}" height="{B-A-40}" fill="none" stroke="url(#m)" stroke-width="2.6"/><rect x="{A+26}" y="{A+26}" width="{B-A-52}" height="{B-A-52}" fill="none" stroke="url(#m)" stroke-width=".9" opacity=".8"/>' if n == 1 else ''
    jobs[f'o{n}'] = svg(r, rot4(frame(n)) + lines + rot4(corner(n)))
    p = pattern(n, m1)
    if p:
        jobs[f'p{n}'] = svg(r, f'<rect x="{A}" y="{A}" width="{B-A}" height="{B-A}" fill="url(#p)" opacity="{p[3]}"/>',
                            f'<pattern id="p" width="{p[0]}" height="{p[1]}" patternUnits="userSpaceOnUse" x="500" y="500">{p[2]}</pattern>')
    if n == 6:
        ray = lambda a: f'<path d="M500 470L{500+700*math.cos(math.radians(a-2.2)):.0f} {470+700*math.sin(math.radians(a-2.2)):.0f}L{500+700*math.cos(math.radians(a+2.2)):.0f} {470+700*math.sin(math.radians(a+2.2)):.0f}Z" fill="{r["m"][1]}"/>'
        jobs['p6'] = svg(r, '<g clip-path="url(#c)" opacity=".17">' + ''.join(map(ray, range(0, 360, 12))) + '</g>', f'<clipPath id="c"><rect x="{A}" y="{A}" width="{B-A}" height="{B-A}"/></clipPath>')
ORN = ornaments(jobs)
RAIL, yy, xx = wood_rail(), *np.mgrid[0:S, 0:S] / S

for r in R:
    n = r['n']
    f1, f2, w1, w2, m1, m2, bed = (rgb(c) for c in (*r['felt'], *r['wood'], *r['m'], r['bed']))
    # плита под клетками: металл с мягким косым бликом
    sheen = .5 + .5 * np.sin((xx + yy) * 9 + 1)
    img = Image.fromarray(mix(bed * .72, bed * 1.12, sheen).clip(0, 255).astype('uint8')).convert('RGBA')
    # рамка: четыре планки на ус
    rail = Image.fromarray(mix(w2, w1, RAIL).clip(0, 255).astype('uint8')).convert('RGBA')
    h = rail.height
    mask = Image.new('L', (S, h), 0)
    ImageDraw.Draw(mask).polygon([(0, 0), (S, 0), (S - h, h), (h, h)], fill=255)
    for k in range(4):
        layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        side = rail if k % 2 == 0 else rail.transpose(Image.FLIP_LEFT_RIGHT)
        layer.paste(side, (0, 0), mask)
        shade = Image.new('RGBA', (S, S), (0, 0, 0, (0, 28, 46, 14)[k]))
        layer = Image.composite(Image.alpha_composite(layer, shade), layer, layer.getchannel('A'))
        img.alpha_composite(layer.rotate(-90 * k))
    d = ImageDraw.Draw(img)
    for k in range(4):   # стык на ус
        x0, y0 = (0, S - 1)[k in (1, 2)], (0, S - 1)[k > 1]
        d.line([x0, y0, x0 + (h if x0 == 0 else -h), y0 + (h if y0 == 0 else -h)], fill=(0, 0, 0, 120), width=2)

    def bar(a, b, c0, c1):
        """прямоугольная латунная рамка от a до b с фаской"""
        w = px(b) - px(a)
        for i in range(w):
            t = i / max(1, w - 1)
            v = .45 + .55 * math.sin(math.pi * min(1, t * 1.25)) if t < .8 else .3
            q = px(a) + i
            d.rectangle([q, q, S - 1 - q, S - 1 - q], outline=tuple(int(z) for z in (c0 + (c1 - c0) * v).clip(0, 255)) + (255,))
    bar(26.5, 30.5, m2 * .55, m1)
    # сукно
    a, b = px(A), px(B)
    glow = np.exp(-(((xx - .5) / .36) ** 2 + ((yy - .45) / .36) ** 2))
    edge = np.minimum(np.minimum(xx - A / 1000, B / 1000 - xx), np.minimum(yy - A / 1000, B / 1000 - yy)).clip(0)
    felt = mix(f2 * .8, f1 * 1.06, glow) * (1 + cloth(n)[..., None] * .045) * (1 - .55 * np.exp(-edge / .012))[..., None]
    fi = Image.fromarray(felt.clip(0, 255).astype('uint8')).convert('RGBA')
    img.paste(fi.crop((a, a, b, b)), (a, a))
    if f'p{n}' in ORN: img.alpha_composite(ORN[f'p{n}'])
    bar(A - 5, A + 1, m2 * .5, m1)
    overlay(img, ORN[f'o{n}'])
    path = f'{OUT}/field{n}.webp'
    img.convert('RGB').save(path, quality=80, method=6)
    print(n, os.path.getsize(path) // 1024, 'КБ')
