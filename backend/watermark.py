"""
Tionix logo as a watermark on device photos (collection and return proofs).

The logo is drawn faintly across the middle of the photo before the file is
kept, so every stored device photo carries it. Selfies and signatures are not
touched. Uses Pillow (the standard Python imaging library). If Pillow is not
installed or the picture can't be read (e.g. HEIC), the photo is kept as it
was: the upload never fails because of the watermark.
"""
import os

LOGO_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "tionix-watermark.png")
OPACITY = 0.28          # how strong the logo shows (0 = invisible, 1 = solid)
WIDTH_SHARE = 0.55      # logo width as a share of the photo width

try:
    from PIL import Image, ImageOps
except ImportError:      # Pillow missing: watermarking is skipped
    Image = None


def add_watermark(path: str) -> bool:
    """Put the Tionix logo on the image file at path, in place. True when done."""
    if Image is None or not os.path.isfile(LOGO_PATH):
        return False
    try:
        with Image.open(path) as im:
            fmt = (im.format or "").upper()
            im = ImageOps.exif_transpose(im)          # phone photos: keep them upright
            base = im.convert("RGBA")
        logo = Image.open(LOGO_PATH).convert("RGBA")
        w = max(1, int(base.width * WIDTH_SHARE))
        h = max(1, int(logo.height * w / logo.width))
        logo = logo.resize((w, h), Image.LANCZOS)
        alpha = logo.getchannel("A").point(lambda a: int(a * OPACITY))
        logo.putalpha(alpha)
        base.alpha_composite(logo, ((base.width - w) // 2, (base.height - h) // 2))
        if fmt in ("JPEG", "JPG") or path.lower().endswith((".jpg", ".jpeg")):
            base.convert("RGB").save(path, "JPEG", quality=90)
        elif fmt == "WEBP" or path.lower().endswith(".webp"):
            base.save(path, "WEBP", quality=90)
        else:
            base.save(path, "PNG")
        return True
    except Exception:
        return False
