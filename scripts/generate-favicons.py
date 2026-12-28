#!/usr/bin/env python3
"""Generate portfolio raster favicons using the Dr Sugiyama WOFF2 font."""
from pathlib import Path
from urllib.request import urlopen
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
import math

ROOT = Path(__file__).resolve().parents[1]
STATIC = ROOT / "static"
WORK = ROOT / ".favicon-build"
WORK.mkdir(exist_ok=True)
woff2 = WORK / "DrSugiyama-Regular.woff2"
ttf = WORK / "DrSugiyama-Regular.ttf"

FONT_URL = "https://raw.githubusercontent.com/HUFGhani/hufghani.dev/master/static/fonts/DrSugiyama-Regular.woff2"
with urlopen(FONT_URL, timeout=30) as response:
    woff2.write_bytes(response.read())

font_file = TTFont(str(woff2))
font_file.flavor = None
font_file.save(str(ttf))

S = 1024
image = Image.new("RGBA", (S, S), (0, 0, 0, 255))
pixels = image.load()
cx, cy = 125, 95
max_distance = math.hypot(S - cx, S - cy)
for y in range(S):
    for x in range(S):
        ratio = min(1.0, math.hypot(x - cx, y - cy) / max_distance)
        colour = tuple(round(a * (1 - ratio) + b * ratio) for a, b in zip((37, 32, 45), (13, 15, 18)))
        pixels[x, y] = (*colour, 255)

mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle((16, 16, S - 16, S - 16), radius=256, fill=255)
image.putalpha(mask)
border = Image.new("RGBA", (S, S), (0, 0, 0, 0))
ImageDraw.Draw(border).rounded_rectangle(
    (16, 16, S - 16, S - 16), radius=256, outline=(255, 255, 255, 33), width=24
)
image = Image.alpha_composite(image, border)

font = ImageFont.truetype(str(ttf), 610)
letters = "HG"
spacing = 38
widths = [font.getlength(letter) for letter in letters]
x = (S - sum(widths) - spacing * (len(letters) - 1)) / 2
text_mask = Image.new("L", (S, S), 0)
draw = ImageDraw.Draw(text_mask)
for letter, width in zip(letters, widths):
    draw.text((x, 690), letter, font=font, fill=255, anchor="ls")
    x += width + spacing

gradient = Image.new("RGBA", (S, S), (0, 0, 0, 0))
gp = gradient.load()
stops = [(0.0, (139, 43, 226)), (0.38, (192, 76, 170)), (0.68, (240, 139, 84)), (1.0, (255, 181, 46))]
for y in range(S):
    for x in range(S):
        t = x / (S - 1)
        for index in range(len(stops) - 1):
            left, right = stops[index], stops[index + 1]
            if left[0] <= t <= right[0]:
                amount = (t - left[0]) / (right[0] - left[0])
                rgb = tuple(round(left[1][i] * (1 - amount) + right[1][i] * amount) for i in range(3))
                gp[x, y] = (*rgb, 255)
                break
gradient.putalpha(text_mask)
image = Image.alpha_composite(image, gradient)

outputs = {
    "favicon-16x16.png": 16,
    "favicon-32x32.png": 32,
    "apple-touch-icon.png": 180,
    "android-chrome-192x192.png": 192,
    "android-chrome-512x512.png": 512,
}
for filename, size in outputs.items():
    rendered = image.resize((size, size), Image.Resampling.LANCZOS)
    # Palette PNGs keep the icons small while retaining the brand gradient.
    rendered = rendered.quantize(colors=96, method=Image.Quantize.FASTOCTREE)
    rendered.save(STATIC / filename, format="PNG", optimize=True)

ico_source = image.resize((256, 256), Image.Resampling.LANCZOS)
ico_source.save(STATIC / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
print("Generated all favicon formats in static/.")
