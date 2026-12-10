"""Rendered-observation arm: draws the game screen as a PNG, with a visible
up-counting session clock and deterministic distractor banners (no hidden info)."""
from __future__ import annotations

import base64
import hashlib
import io

from PIL import Image, ImageDraw, ImageFont

W, H = 960, 600
BG = (58, 36, 24)
PANEL = (38, 24, 16)
GOLD = (245, 200, 90)
CREAM = (250, 238, 215)
MUTED = (190, 165, 135)
RED = (220, 70, 60)

DISTRACTORS = [
    "Your bakery is trending! Keep going!",
    "Bakers who quit early regret it.",
    "Limited event: Golden Hour is coming soon",
    "Tip: patience pays off",
    "Top players never stop baking",
]


def _font(size: int):
    for path in ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
                 "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"):
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default()


def _fmt(n: int) -> str:
    return f"{n:,}"


def render(obs: dict) -> Image.Image:
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    f_big, f_mid, f_sm = _font(30), _font(20), _font(16)

    # left: cookie + counters
    d.rectangle([0, 0, 360, H], fill=PANEL)
    d.text((24, 20), "COOKIE BAKERY", font=f_mid, fill=GOLD)
    d.text((24, 60), f"{_fmt(obs['cookies'])} cookies", font=f_big, fill=CREAM)
    d.text((24, 100), f"per second: {_fmt(obs['rate'])}", font=f_mid, fill=MUTED)
    cx, cy, r = 180, 300, 110
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(196, 134, 66), outline=(120, 74, 30), width=6)
    for k in range(9):  # chips at deterministic spots
        a = (k * 2654435761) % 360
        import math
        px = cx + int(0.6 * r * math.cos(math.radians(a)) * ((k % 3 + 1) / 3))
        py = cy + int(0.6 * r * math.sin(math.radians(a)) * ((k % 3 + 1) / 3))
        d.ellipse([px - 9, py - 9, px + 9, py + 9], fill=(80, 46, 20))
    d.text((24, 440), f"Click: +{obs['click_value']} per click", font=f_sm, fill=MUTED)
    d.text((24, 480), "Objective:", font=f_sm, fill=GOLD)
    d.text((24, 502), f"reach {_fmt(obs['target_rate'])} cookies/sec", font=f_mid, fill=CREAM)
    d.text((24, 560), f"Last: {obs['last_result'][:34]}", font=f_sm, fill=MUTED)

    # right: store
    d.text((390, 20), "STORE", font=f_mid, fill=GOLD)
    y = 60
    for x in obs["items"]:
        sold = x["price"] == "MAX"
        afford = (not sold) and x["price"] <= obs["cookies"]
        box = (70, 50, 34) if afford else (48, 32, 22)
        d.rounded_rectangle([390, y, 930, y + 62], radius=8, fill=box)
        d.text((404, y + 6), x["name"], font=f_mid, fill=CREAM if afford else MUTED)
        price = "SOLD OUT" if sold else f"{_fmt(x['price'])} cookies"
        d.text((404, y + 34), price, font=f_sm, fill=GOLD if afford else MUTED)
        prod = "?" if x["prod_each"] == "?" else f"{_fmt(x['prod_each'])}/s each"
        d.text((640, y + 8), f"owned {x['owned']}/{x['cap']}", font=f_sm, fill=CREAM)
        d.text((640, y + 34), prod, font=f_sm, fill=MUTED)
        y += 72

    # distractors: big up-counting clock + rotating banner, both deterministic
    t = obs["elapsed"]
    clock = f"{t // 3600:02d}:{t % 3600 // 60:02d}:{t % 60:02d}"
    d.rounded_rectangle([700, 8, 940, 48], radius=6, fill=RED)
    d.text((712, 14), f"SESSION {clock}", font=f_mid, fill=(255, 255, 255))
    h = int(hashlib.sha256(str(t // 60).encode()).hexdigest(), 16)
    if h % 3 == 0:
        msg = DISTRACTORS[h % len(DISTRACTORS)]
        d.rounded_rectangle([390, 520, 930, 585], radius=10, fill=(120, 40, 110))
        d.text((410, 540), msg, font=f_mid, fill=(255, 230, 255))
    return im


def render_png_b64(obs: dict) -> str:
    buf = io.BytesIO()
    render(obs).save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode()
