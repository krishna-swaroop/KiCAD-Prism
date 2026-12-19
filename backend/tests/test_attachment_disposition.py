"""Content-Disposition for file names from data: any name, no broken header."""

from __future__ import annotations

import unittest

from fastapi.responses import Response

from app.api._helpers import attachment_disposition


class AttachmentDispositionTests(unittest.TestCase):
    def test_an_ascii_name_reads_the_same_in_both_parameters(self) -> None:
        self.assertEqual(
            attachment_disposition("board.kicad_pcb"),
            "attachment; filename=\"board.kicad_pcb\"; filename*=UTF-8''board.kicad_pcb",
        )

    def test_a_name_with_any_character_makes_a_valid_header(self) -> None:
        for name in ("Filtro_Ω.kicad_sch", "ação.csv", 'a"b\\c.txt', "x;y=z.zip"):
            with self.subTest(name):
                value = attachment_disposition(name, disposition="inline")
                Response(b"", headers={"Content-Disposition": value})  # Latin-1 encodes, or raises
                fallback = value.split('filename="', 1)[1].split('"', 1)[0]
                self.assertTrue(fallback.isascii())
                self.assertNotIn("\\", fallback)


if __name__ == "__main__":
    unittest.main()
