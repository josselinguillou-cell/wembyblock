#!/usr/bin/env python3
"""Génère toutes les icônes du site à partir de app/icon.svg.

    pip install cairosvg pillow
    python scripts/generate_icons.py
"""

import io
from pathlib import Path

import cairosvg
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SVG = (ROOT / "app/icon.svg").read_text(encoding="utf-8")


def render(size: int, svg: str = SVG) -> Image.Image:
    """Rendu quatre fois plus grand puis réduit, pour des traits nets en petit."""
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=4 * size, output_height=4 * size)
    return Image.open(io.BytesIO(png)).convert("RGBA").resize((size, size), Image.Resampling.LANCZOS)


for size in (192, 512):
    render(size).save(ROOT / f"public/icon-{size}.png")

# iOS arrondit lui-même les coins et noircit la transparence : fond plein, sans coins.
square = SVG.replace('rx="104"', 'rx="0"')
if square == SVG:
    raise SystemExit("app/icon.svg : le fond aux coins arrondis (rx=104) est introuvable")
render(180, square).convert("RGB").save(ROOT / "app/apple-icon.png")

sizes = [render(s) for s in (16, 32, 48)]
sizes[-1].save(ROOT / "public/favicon.ico", sizes=[i.size for i in sizes], append_images=sizes[:-1])
print("public/favicon.ico, app/apple-icon.png, public/icon-192.png et public/icon-512.png générés")
