# Smaller copies of the gallery's photos for the grid, and the grid's <img> tags that use them.
# The grid shows each photo small (about 130px wide on a phone, at most about 460px on a
# computer), so it loads a copy 480 or 960 pixels wide, whichever is sharp on the screen; the
# full photo loads only when a photo is opened. Copies that exist are kept.
# Run it after adding photos: uv run --with pillow python scripts/gallery_thumbs.py
import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
GALLERY = ROOT / "gallery"
PAGE = ROOT / "gallery.html"
WIDTHS = (480, 960)
QUALITY = 82

def copies(name: str) -> list[tuple[str, int]]:
    """The photo's copies, smallest first, then the photo itself: (path, width)"""
    photo = GALLERY / f"{name}.webp"
    with Image.open(photo) as im:
        width, height = im.size
        out = []
        for w in WIDTHS:
            if w >= width:
                break
            copy = GALLERY / f"{name}-{w}.webp"
            if not copy.exists():
                h = round(height * w / width)
                im.convert("RGB").resize((w, h), Image.LANCZOS).save(copy, "WEBP", quality=QUALITY, method=6)
            out.append((f"gallery/{copy.name}", w))
    out.append((f"gallery/{photo.name}", width))
    return out

def tag(match: re.Match) -> str:
    name, width, height = match["name"], match["width"], match["height"]
    sources = copies(name)
    srcset = ", ".join(f"{path} {w}w" for path, w in sources)
    # js/gallery.js starts each photo loading (from data-src and data-srcset) once the rows are
    # laid out and the photo is near the screen, after setting its exact size on screen
    return (f'<img data-src="{sources[0][0]}" data-srcset="{srcset}" '
            f'alt="" width="{width}" height="{height}" decoding="async">')

html = PAGE.read_text()
pattern = re.compile(r'<img (?:data-)?src="gallery/(?P<name>[0-9a-f]{10})(?:-\d+)?\.webp"[^>]*?width="(?P<width>\d+)" height="(?P<height>\d+)"[^>]*>')
html, count = pattern.subn(tag, html)
PAGE.write_text(html)
print(f"{count} photos")
