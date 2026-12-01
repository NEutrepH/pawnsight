"""Icônes de l'app (écran d'accueil) : le pion ambre de Pawnsight sur fond sombre.

Usage : python3 tools/make_icons.py   (écrit dans public/icons/)
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
S = 1024
BG = (23, 23, 23)  # --chrome
AMBER = (251, 191, 36)  # --amber

# Même pion que public/favicon.svg (repère 64 x 64) : une tête ronde posée sur un corps.
HEAD = (32, 18, 8)
BODY = [
    (37.3, 24), (41, 30), (37, 30), (39, 44), (45, 44), (48, 50), (48, 54),
    (16, 54), (16, 50), (19, 44), (25, 44), (27, 30), (23, 30), (26.7, 24),
]


def icon(cover):
    """cover : part du côté de l'image occupée par le repère 64 x 64."""
    img = Image.new("RGB", (S, S), BG)

    # halo ambre très doux derrière le pion
    halo = Image.new("L", (S, S), 0)
    r = S * 0.36 * cover
    ImageDraw.Draw(halo).ellipse([S / 2 - r, S / 2 - r, S / 2 + r, S / 2 + r], fill=70)
    halo = halo.filter(ImageFilter.GaussianBlur(S * 0.09))
    img.paste(Image.new("RGB", (S, S), AMBER), (0, 0), halo)

    d = ImageDraw.Draw(img)
    k = S * cover / 64
    off = (S - 64 * k) / 2

    def T(x, y):
        return (off + x * k, off + y * k)

    d.polygon([T(x, y) for x, y in BODY], fill=AMBER)
    cx, cy, hr = HEAD
    d.ellipse([*T(cx - hr, cy - hr), *T(cx + hr, cy + hr)], fill=AMBER)
    return img


def save(img, size, name):
    img.resize((size, size), Image.LANCZOS).save(OUT / name, optimize=True)


OUT.mkdir(parents=True, exist_ok=True)
full = icon(0.86)
save(full, 512, "icon-512.png")
save(full, 192, "icon-192.png")
save(full, 180, "apple-touch-icon.png")
# Android découpe les icônes « maskable » en cercle : le pion reste dans la zone sûre.
save(icon(0.64), 512, "icon-maskable-512.png")
print("icônes écrites dans", OUT)
