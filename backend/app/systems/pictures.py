"""The pictures people bring into a system for its harness drawings.

A picture is made anew from what was sent: turned upright, no larger than it prints, and without what a camera writes
beside it, such as where it was taken. It is named by its own digest and kept for good, since a revision may print it.
"""

from __future__ import annotations

import hashlib
import io
import os
import re
import tempfile
from pathlib import Path

from app.core import errors
from app.core.config import settings

MAX_BYTES = 15 * 2**20
#: As wide or high as one is kept: over 200 dots per inch where it is printed largest.
_MOST_SIDE = 1600
#: What a small file may unpack into. A JPEG is read at a fraction of its size.
_MOST_PIXELS = {"JPEG": 120_000_000, "PNG": 40_000_000, "WEBP": 40_000_000}
#: A PNG over this is a photograph, which a JPEG holds in a tenth.
_MOST_PNG = 1_500_000
NAME = re.compile(r"[0-9a-f]{64}\.(png|jpg)")
MEDIA = {"png": "image/png", "jpg": "image/jpeg"}


class PictureNotFound(errors.NotFound):
    code = "system_picture_not_found"
    default_detail = "This system has no such picture"


class NotAPicture(errors.Invalid):
    code = "picture_unsupported"
    default_detail = "This is not a picture Prism can read. Use PNG, JPEG or WebP"


def _made(data: bytes) -> tuple[bytes, str]:
    from PIL import Image, ImageOps

    side = (_MOST_SIDE, _MOST_SIDE)
    try:
        with Image.open(io.BytesIO(data), formats=("PNG", "JPEG", "WEBP")) as sent:
            most = _MOST_PIXELS[sent.format or ""]
            if sent.width * sent.height > most:
                raise NotAPicture(f"This picture has over {most // 10**6} million pixels")
            photo = sent.format != "PNG"
            small: Image.Image = sent
            if sent.mode.startswith("I"):
                # 16 bits of grey.
                small = sent.convert("I").point(lambda grey: grey * (1 / 256)).convert("L")
            elif sent.mode in ("1", "P", "PA"):
                small = sent.convert("RGBA")
            # Made smaller before anything that holds it twice.
            small.thumbnail(side, Image.Resampling.LANCZOS)
            upright = ImageOps.exif_transpose(small).convert("RGBA")
    except errors.DomainError:
        raise
    except Exception as error:  # noqa: BLE001 - whatever the library raised, the file is not a picture it can read
        raise NotAPicture() from error
    # Sheets are white.
    flat = Image.new("RGB", upright.size, "white")
    flat.paste(upright, mask=upright.getchannel("A"))
    out = io.BytesIO()
    if not photo:
        flat.save(out, format="PNG", optimize=True)
        photo = out.tell() > _MOST_PNG
    if photo:
        out = io.BytesIO()
        flat.save(out, format="JPEG", quality=88)
    return out.getvalue(), "jpg" if photo else "png"


class SystemPictures:
    def __init__(self, root: Path | None = None) -> None:
        self._root = root

    def _folder(self, system_id: str) -> Path:
        root = self._root or Path(settings.KICAD_PROJECTS_ROOT) / ".kicad-prism" / "system-pictures"
        # The id is checked by whoever calls; a digest keeps any other from naming a path.
        return root / hashlib.sha256(system_id.encode()).hexdigest()[:32]

    def add(self, system_id: str, data: bytes) -> str:
        """Its name from now on, the same for the same picture."""
        body, kind = _made(data)
        name = f"{hashlib.sha256(body).hexdigest()}.{kind}"
        folder = self._folder(system_id)
        folder.mkdir(parents=True, exist_ok=True)
        if not (folder / name).is_file():
            with tempfile.NamedTemporaryFile(dir=folder, delete=False) as held:
                held.write(body)
            os.replace(held.name, folder / name)
        return name

    def file(self, system_id: str, name: str) -> Path:
        path = self._folder(system_id) / name
        if not NAME.fullmatch(name) or not path.is_file():
            raise PictureNotFound()
        return path


__all__ = ["MAX_BYTES", "MEDIA", "NAME", "NotAPicture", "PictureNotFound", "SystemPictures"]
