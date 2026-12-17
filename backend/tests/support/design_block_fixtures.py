"""KiCad design block files for tests: a minimal schematic and board, and zip archives of them."""

from __future__ import annotations

import io
import uuid
import zipfile

BOARD = b'(kicad_pcb\n\t(version 20260206)\n\t(generator "pcbnew")\n)\n'


def schematic(*symbols: tuple[str, str, dict[str, str]]) -> bytes:
    """A schematic with one placed symbol per ``(lib_id, reference, extra properties)``."""
    body = []
    for lib_id, reference, extra in symbols:
        properties = {"Reference": reference, "Value": "x", **extra}
        props = "".join(f'\n\t\t(property "{name}" "{value}" (at 0 0 0))' for name, value in properties.items())
        body.append(f'\t(symbol\n\t\t(lib_id "{lib_id}")\n\t\t(at 0 0 0)\n\t\t(uuid "{uuid.uuid4()}"){props}\n\t)')
    return ('(kicad_sch\n\t(version 20260306)\n\t(generator "eeschema")\n\t(lib_symbols)\n'
            + "\n".join(body) + "\n)\n").encode()


def archive(files: dict[str, bytes]) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as handle:
        for name, payload in files.items():
            handle.writestr(name, payload)
    return buffer.getvalue()


SCHEMATIC = schematic(("Device:R", "R1", {}))
