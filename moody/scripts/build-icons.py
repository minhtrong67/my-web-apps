"""Sinh favicon + app icon (any / maskable / monochrome) theo Material 3 Expressive (teal).
Chạy: python3 scripts/build-icons.py   (cần playwright + chromium, Pillow)
Hình dạng: "cookie" 12 múi (một trong các shape của M3 Expressive) + khuôn mặt tối giản.
Màu: primary #006a60 · primary-container #9ef2e4 · on-primary-container #005048 (xem src/styles/theme.css).
"""
import math, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / 'public'
P, PC, ONPC = '#006a60', '#9ef2e4', '#005048'
DP, DPC, DONPC = '#82d5c8', '#005048', '#9ef2e4'  # bản tối

def cookie_path(cx, cy, R, lobes=12, amp=0.042, n=720):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        r = R * (1 + amp * math.cos(lobes * t))
        pts.append(f'{cx + r * math.cos(t):.2f},{cy + r * math.sin(t):.2f}')
    return 'M' + ' L'.join(pts) + 'Z'

def face(cx, cy, s, color, tilt=-5):
    """Khuôn mặt vẽ trong hệ 512, thu phóng theo s quanh (cx, cy)."""
    return f'''<g transform="translate({cx} {cy}) rotate({tilt}) scale({s}) translate(-256 -256)" fill="{color}">
      <rect x="182" y="196" width="46" height="72" rx="23"/>
      <rect x="284" y="196" width="46" height="72" rx="23"/>
      <path d="M180 314 Q256 384 332 314" fill="none" stroke="{color}" stroke-width="36" stroke-linecap="round"/>
    </g>'''

def icon_svg(size, bg, cookie, ink, R, radius=None, face_scale=None):
    c = size / 2
    fs = face_scale or (R / 190 * 0.98)
    rect = ''
    if bg:
        rect = f'<rect width="{size}" height="{size}" rx="{radius or 0}" fill="{bg}"/>'
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">
  {rect}
  <path d="{cookie_path(c, c, R)}" fill="{cookie}"/>
  {face(c, c, fs, ink)}
</svg>'''

# ---- favicon.svg (tự đổi màu theo chế độ sáng/tối của trình duyệt)
fav = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <style>
    .c{{fill:{P}}} .f{{fill:{PC};stroke:{PC}}}
    @media (prefers-color-scheme: dark){{.c{{fill:{DP}}} .f{{fill:{DPC};stroke:{DPC}}}}}
  </style>
  <path class="c" d="{cookie_path(64, 64, 60, amp=0.042, n=360)}"/>
  <g transform="translate(64 64) rotate(-5) scale(0.34) translate(-256 -256)">
    <rect class="f" x="182" y="196" width="46" height="72" rx="23" stroke="none"/>
    <rect class="f" x="284" y="196" width="46" height="72" rx="23" stroke="none"/>
    <path d="M180 314 Q256 384 332 314" fill="none" class="f" style="fill:none" stroke-width="36" stroke-linecap="round"/>
  </g>
</svg>'''
(PUB / 'favicon.svg').write_text(fav)


# ---- Các biến thể icon
# any        : ô vuông bo góc (radius ≈ 22,7%) — hiển thị nguyên vẹn trên web / máy tính / splash.
# maskable   : nền tràn viền, hình "cookie" nằm gọn trong vùng an toàn (hình tròn bán kính 40% cạnh) để launcher cắt thế nào cũng không mất nét.
# monochrome : hình một màu trên nền trong suốt cho Android 13+ (themed icons); mặt cười được khoét rỗng.
any_svg = icon_svg(512, P, PC, ONPC, R=186, radius=116)
mask_svg = icon_svg(512, P, PC, ONPC, R=170)
apple_svg = icon_svg(180, P, PC, ONPC, R=66)

def mono_svg(size=512, R=170):
    c = size / 2
    fs = R / 190 * 0.98
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">
  <defs><mask id="m"><rect width="{size}" height="{size}" fill="#fff"/>
    <g transform="translate({c} {c}) rotate(-5) scale({fs}) translate(-256 -256)" fill="#000">
      <rect x="182" y="196" width="46" height="72" rx="23"/><rect x="284" y="196" width="46" height="72" rx="23"/>
      <path d="M180 314 Q256 384 332 314" fill="none" stroke="#000" stroke-width="36" stroke-linecap="round"/>
    </g></mask></defs>
  <path d="{cookie_path(c, c, R)}" fill="#000" mask="url(#m)"/>
</svg>'''

# Favicon: bản nhỏ dùng mặt cười to hơn để còn đọc được ở 16 px.
fav_png_svg = icon_svg(256, None, P, PC, R=122, face_scale=0.84)

def html(svg):
    return f'<html><body style="margin:0;background:transparent">{svg}</body></html>'

ICONS = PUB / 'icons'
ICONS.mkdir(exist_ok=True)
for old in ICONS.glob('*.png'):
    old.unlink()

with sync_playwright() as pw:
    b = pw.chromium.launch()
    def shot(svg, size, out, transparent=True):
        pg = b.new_page(viewport={'width': size, 'height': size})
        pg.set_content(html(svg)); pg.wait_for_timeout(100)
        pg.screenshot(path=str(out), omit_background=transparent); pg.close()
    shot(any_svg, 512, ICONS / 'icon-512.png')
    shot(mask_svg, 512, ICONS / 'icon-maskable-512.png', False)
    shot(mono_svg(), 512, ICONS / 'icon-monochrome-512.png')
    shot(apple_svg, 180, PUB / 'apple-touch-icon.png', False)
    shot(fav_png_svg, 256, ROOT / 'scripts/_fav256.png')
    b.close()

# Thu nhỏ từ bản 512 (LANCZOS) cho các kích thước còn lại.
big = Image.open(ICONS / 'icon-512.png')
for n in (192, 144, 96, 48):
    big.resize((n, n), Image.LANCZOS).save(ICONS / f'icon-{n}.png')
Image.open(ICONS / 'icon-maskable-512.png').resize((192, 192), Image.LANCZOS).save(ICONS / 'icon-maskable-192.png')

fav = Image.open(ROOT / 'scripts/_fav256.png').convert('RGBA')
fav.resize((64, 64), Image.LANCZOS).save(PUB / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
fav.resize((32, 32), Image.LANCZOS).save(PUB / 'favicon-32.png')
(ROOT / 'scripts/_fav256.png').unlink()
print('done')
