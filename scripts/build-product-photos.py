#!/usr/bin/env python3
"""Bake the storefront's existing 3:2 framing into responsive WebP copies.

Run with Pillow (tested with Pillow 13.0 and libwebp 1.6):
    python scripts/build-product-photos.py

Original artwork is read-only; URLs in product details / share metadata stay unchanged.
"""

import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
MANIFEST = ROOT / "src/data/responsive-product-photos.json"
OUT_DIR = PUBLIC / "products/responsive"
# Match the vertical focus used by ProductPhoto.astro for the uncropped source.
SOURCES = {
    "audifonos-enc-hifi.webp": 51,
    "beats-solo-4.webp": 42,
    "dron-novixa.webp": 39,
    "lanzador-hidrogel.webp": 40,
    "pocketprint-thumb.webp": 47,
}
BREAKPOINTS = (384, 544)


def storefront_crop(image: Image.Image, focus_y: int) -> Image.Image:
    """Match centered object-fit:cover in a 3:2 box at the given Y position."""
    output_width = min(image.width, round(image.height * 3 / 2))
    output_height = min(image.height, round(image.width * 2 / 3))
    x = round((image.width - output_width) / 2)
    y = round((image.height - output_height) * focus_y / 100)
    return image.crop((x, y, x + output_width, y + output_height))


def build() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for name, focus_y in SOURCES.items():
        source = PUBLIC / "products" / name
        with Image.open(source) as image:
            crop = storefront_crop(image.convert("RGB"), focus_y)
        variants = []
        for width in sorted({min(width, crop.width) for width in (*BREAKPOINTS, crop.width)}):
            height = round(crop.height * width / crop.width)
            sized = crop if width == crop.width else crop.resize((width, height), Image.Resampling.LANCZOS)
            target = OUT_DIR / f"{source.stem}-{width}.webp"
            sized.save(target, "WEBP", quality=89, method=6)
            variants.append({"src": "/" + target.relative_to(PUBLIC).as_posix(), "width": width, "height": height})
        manifest["/" + source.relative_to(PUBLIC).as_posix()] = variants
        print(f"{name}: {source.stat().st_size:,} B → " + ", ".join(
            f"{v['width']}px: {(PUBLIC / v['src'].lstrip('/')).stat().st_size:,} B" for v in variants
        ))
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    build()
