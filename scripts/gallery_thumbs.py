import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
GALLERY = ROOT / "gallery"
PAGE = ROOT / "gallery.html"
COPY_WIDTHS = (480, 960)
QUALITY = 82

def copies_then_original(name: str) -> list[tuple[str, int]]:
    photo = GALLERY / f"{name}.webp"
    with Image.open(photo) as im:
        width, height = im.size
        files = []
        for copy_width in COPY_WIDTHS:
            if copy_width >= width:
                break
            copy = GALLERY / f"{name}-{copy_width}.webp"
            if not copy.exists():
                copy_height = round(height * copy_width / width)
                im.convert("RGB").resize((copy_width, copy_height), Image.LANCZOS).save(copy, "WEBP", quality=QUALITY, method=6)
            files.append((f"gallery/{copy.name}", copy_width))
    files.append((f"gallery/{photo.name}", width))
    return files

def lazy_img_tag(match: re.Match) -> str:
    name, width, height = match["name"], match["width"], match["height"]
    sources = copies_then_original(name)
    srcset = ", ".join(f"{path} {w}w" for path, w in sources)
    return (f'<img data-src="{sources[0][0]}" data-srcset="{srcset}" '
            f'alt="" width="{width}" height="{height}" decoding="async">')

html = PAGE.read_text()
img_pattern = re.compile(r'<img (?:data-)?src="gallery/(?P<name>[0-9a-f]{10})(?:-\d+)?\.webp"[^>]*?width="(?P<width>\d+)" height="(?P<height>\d+)"[^>]*>')
html, count = img_pattern.subn(lazy_img_tag, html)
PAGE.write_text(html)
print(f"{count} photos")
