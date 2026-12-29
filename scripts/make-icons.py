"""Draws the home-screen icon: sun behind a cloud on a blue sky. Run: npm run icons"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
S = 1024
top, bot = (41, 118, 214), (120, 190, 240)
im = Image.new("RGB", (1, S))
for y in range(S):
    im.putpixel((0, y), tuple(round(a + (b - a) * y / S) for a, b in zip(top, bot)))
im = im.resize((S, S)).convert("RGBA")
glow = Image.new("RGBA", (S, S), (255, 214, 80, 0))
ImageDraw.Draw(glow).ellipse((430, 150, 890, 610), fill=(255, 214, 80, 110))
im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(60)))
ImageDraw.Draw(im).ellipse((490, 210, 830, 550), fill=(255, 204, 38, 255))
mask = Image.new("L", (S, S), 0)
d = ImageDraw.Draw(mask)
d.ellipse((290, 330, 650, 690), fill=255); d.ellipse((160, 480, 430, 750), fill=255); d.ellipse((560, 450, 860, 750), fill=255); d.rectangle((295, 560, 710, 750), fill=255)
cloud = Image.new("RGBA", (S, S))
for y in range(330, 751):
    k = (y - 330) / 420
    ImageDraw.Draw(cloud).line((0, y, S, y), fill=(round(255 - 22 * k), round(255 - 14 * k), 255, 246))
im.paste(cloud, (0, 0), Image.composite(cloud.getchannel("A"), Image.new("L", (S, S), 0), mask))
out = Path(__file__).parent.parent / "icons"
for n in (180, 192, 512):
    im.convert("RGB").resize((n, n), Image.LANCZOS).save(out / f"icon-{n}.png")
