from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

out = Path(__file__).resolve().parent.parent / "src" / "public"
out.mkdir(parents=True, exist_ok=True)

# 1. Crisp vector favicon.svg
(out / "favicon.svg").write_text(
    """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs>
  <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#ff3e8a"/>
    <stop offset="52%" stop-color="#8b5cf6"/>
    <stop offset="100%" stop-color="#22d3ee"/>
  </linearGradient>
</defs>
<rect width="64" height="64" rx="18" fill="#0b0720"/>
<rect x="2" y="2" width="60" height="60" rx="16" fill="none" stroke="url(#g)" stroke-width="2.6"/>
<path d="M40.5 22.5c-2.2-2.2-5.4-3.3-9-3.3-6.2 0-10.3 3.2-10.3 7.9 0 4.5 3.3 6.7 9.4 7.8l2.8.5c3.2.6 4.4 1.5 4.4 3.2 0 2.1-2.2 3.5-5.8 3.5-3.4 0-6.2-1.2-8.2-3.3l-4.2 4.4c2.8 3 7.1 4.6 12.4 4.6 7.5 0 12.2-3.7 12.2-9.4 0-4.7-3-7.3-9.5-8.5l-2.8-.5c-3.1-.5-4.3-1.3-4.3-2.7 0-1.7 1.8-2.8 4.4-2.8 2.4 0 4.5.8 6.1 2.3l2.4-3.7Z" fill="url(#g)"/>
<circle cx="48" cy="45" r="4.2" fill="#ff3e8a"/>
</svg>
""",
    encoding="utf-8",
)

# 2. site.webmanifest
(out / "site.webmanifest").write_text(
    """{
  "name": "Swink — Panggung Kreator Indonesia",
  "short_name": "Swink",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0b0720",
  "theme_color": "#0b0720",
  "icons": [
    { "src": "/favicon-32.png", "sizes": "32x32", "type": "image/png" },
    { "src": "/apple-touch-icon.png", "sizes": "180x180", "type": "image/png" }
  ]
}
""",
    encoding="utf-8",
)

def load_font(size: int, bold: bool = True):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ]
    for c in candidates:
        if Path(c).exists():
            return ImageFont.truetype(c, size)
    return ImageFont.load_default()

def make_icon(size: int, path: Path):
    im = Image.new("RGBA", (size, size), (11, 7, 32, 255))
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((-size * 0.15, -size * 0.15, size * 0.65, size * 0.65), fill=(255, 62, 138, 120))
    gd.ellipse((size * 0.35, size * 0.35, size * 1.15, size * 1.15), fill=(34, 211, 238, 110))
    glow = glow.filter(ImageFilter.GaussianBlur(max(2, size // 6)))
    im = Image.alpha_composite(im, glow)
    d = ImageDraw.Draw(im)
    r = max(4, size // 4)
    d.rounded_rectangle((2, 2, size - 3, size - 3), radius=r, outline=(192, 132, 252, 220), width=max(1, size // 28))
    f = load_font(int(size * 0.56), True)
    bbox = d.textbbox((0, 0), "s.", font=f)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    d.text(((size - tw) / 2 - bbox[0], (size - th) / 2 - bbox[1]), "s.", font=f, fill=(255, 255, 255, 255))
    im.convert("RGB").save(path, format="PNG", optimize=True)

make_icon(32, out / "favicon-32.png")
make_icon(180, out / "apple-touch-icon.png")

# 3. 1200x630 Open Graph / Twitter Card PNG
W, H = 1200, 630
og = Image.new("RGBA", (W, H), (11, 7, 32, 255))
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse((-120, -140, 560, 440), fill=(255, 62, 138, 135))
gd.ellipse((680, -80, 1320, 460), fill=(34, 211, 238, 110))
gd.ellipse((320, 220, 960, 740), fill=(139, 92, 246, 125))
glow = glow.filter(ImageFilter.GaussianBlur(95))
og = Image.alpha_composite(og, glow)

d = ImageDraw.Draw(og)
# Outer editorial glass frame
d.rounded_rectangle((46, 42, W - 46, H - 42), radius=34, fill=(18, 13, 44, 175), outline=(255, 255, 255, 58), width=2)

# Brand badge & headline
f_brand = load_font(54, True)
f_pill = load_font(22, True)
f_h1 = load_font(62, True)
f_sub = load_font(28, False)

d.text((96, 88), "swink", font=f_brand, fill=(255, 255, 255, 255))
b_box = d.textbbox((96, 88), "swink", font=f_brand)
d.text((b_box[2], 88), ".", font=f_brand, fill=(255, 62, 138, 255))

# Top-right domain pill
d.rounded_rectangle((W - 320, 96, W - 92, 146), radius=25, fill=(255, 62, 138, 45), outline=(255, 126, 179, 180), width=2)
d.text((W - 284, 108), "swink.my.id", font=f_pill, fill=(255, 255, 255, 255))

# Main headline & subtitle
d.text((96, 214), "Satu alamat bio.", font=f_h1, fill=(255, 255, 255, 255))
d.text((96, 290), "Lima panggung kreator.", font=f_h1, fill=(103, 232, 249, 255))
d.text((96, 386), "DJ · Developer · YouTube · TikTok/IG · Gaming", font=f_sub, fill=(224, 218, 255, 235))
d.text((96, 430), "Berbasis 10 blok terstruktur · Render ringan < 100 KB · Tanpa pelacak iklan", font=load_font(22, False), fill=(180, 174, 215, 220))

# Bottom feature chips
chips = [("swink.free · 3 layar", (34, 211, 238)), ("swink.xrv · 6+1 layar", (255, 62, 138)), ("swink.xlv · 9+1 layar", (168, 85, 247))]
cx = 96
for label, rgb in chips:
    tw = d.textbbox((0, 0), label, font=f_pill)[2]
    d.rounded_rectangle((cx, 496, cx + tw + 38, 544), radius=24, fill=(rgb[0], rgb[1], rgb[2], 42), outline=(rgb[0], rgb[1], rgb[2], 190), width=2)
    d.text((cx + 19, 507), label, font=f_pill, fill=(255, 255, 255, 255))
    cx += tw + 54

og.convert("RGB").save(out / "og-image.png", format="PNG", optimize=True)
print("Generated SEO assets in", out)
