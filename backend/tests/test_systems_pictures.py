"""Pictures for harness drawings: what is kept of one, and what is refused."""

from __future__ import annotations

import io
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image

from app.release_studio.documents.layout import Image as Placed, Rect
from app.release_studio.documents.pdf import _image_object
from app.systems import pictures


def photo(size: tuple[int, int] = (40, 20), kind: str = "JPEG", mode: str = "RGB", **rest: object) -> bytes:
    out = io.BytesIO()
    Image.new(mode, size, (200, 10, 10) if mode == "RGB" else (0, 0, 0, 0)).save(out, format=kind, **rest)
    return out.getvalue()


class PictureTests(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.pictures = pictures.SystemPictures(Path(tmp.name))

    def kept(self, data: bytes) -> tuple[str, Image.Image]:
        name = self.pictures.add("sys_1", data)
        return name, Image.open(self.pictures.file("sys_1", name))

    def test_a_photograph_is_turned_upright_and_loses_what_the_camera_wrote(self) -> None:
        exif = Image.Exif()
        exif[0x0112] = 6  # lying on its side
        exif[0x010F] = "Camera"
        exif.get_ifd(0x8825)[1] = "N"
        name, found = self.kept(photo(exif=exif))
        self.assertTrue(name.endswith(".jpg"))
        self.assertEqual((found.size, dict(found.getexif())), ((20, 40), {}))
        self.assertEqual(name, self.pictures.add("sys_1", photo(exif=exif)))

    def test_a_drawing_stays_sharp_on_white_and_no_larger_than_it_prints(self) -> None:
        name, found = self.kept(photo((3200, 800), "PNG", "RGBA"))
        self.assertTrue(name.endswith(".png"))
        self.assertEqual((found.size, found.mode, found.getpixel((5, 5))), ((1600, 400), "RGB", (255, 255, 255)))

    def test_what_is_no_picture_or_too_large_is_refused(self) -> None:
        for bad in (b"", b"<svg/>", photo()[:60], photo(kind="GIF")):
            with self.subTest(bad=bad[:5]), self.assertRaises(pictures.NotAPicture):
                self.pictures.add("sys_1", bad)
        with patch.dict(pictures._MOST_PIXELS, JPEG=100), self.assertRaisesRegex(pictures.NotAPicture, "million pixels"):
            self.pictures.add("sys_1", photo())

    def test_sixteen_bits_of_grey_stay_grey(self) -> None:
        sent = io.BytesIO()
        Image.new("I;16", (40, 20), 20000).save(sent, format="PNG")
        self.assertEqual(self.kept(sent.getvalue())[1].getpixel((5, 5)), (78, 78, 78))

    def test_every_kind_of_png_is_read(self) -> None:
        for mode in ("1", "L", "LA", "P"):
            sent = io.BytesIO()
            Image.new(mode, (3200, 1600), 0).save(sent, format="PNG")
            with self.subTest(mode=mode):
                self.assertEqual(self.kept(sent.getvalue())[1].size, (1600, 800))

    def test_a_photograph_sent_as_a_png_is_kept_as_a_jpeg(self) -> None:
        sent = io.BytesIO()
        Image.effect_noise((1000, 1000), 90).convert("RGB").save(sent, format="PNG")
        with patch.object(pictures, "_MOST_PNG", 100_000):
            self.assertTrue(self.kept(sent.getvalue())[0].endswith(".jpg"))

    def test_a_system_has_only_its_own(self) -> None:
        name = self.pictures.add("sys_1", photo())
        for system, file in (("sys_2", name), ("sys_1", "0" * 64 + ".png"), ("sys_1", "../" + name)):
            with self.subTest(system=system, file=file), self.assertRaises(pictures.PictureNotFound):
                self.pictures.file(system, file)

    def test_a_pdf_holds_a_photograph_as_it_is(self) -> None:
        data = photo()
        made = _image_object(Placed(Rect(0, 0, 10, 5), data, 40, 20))
        self.assertIn(b"/DCTDecode", made)
        self.assertIn(data, made)
        self.assertIn(b"/FlateDecode", _image_object(Placed(Rect(0, 0, 10, 5), photo(kind="PNG"), 40, 20)))


if __name__ == "__main__":
    unittest.main()
