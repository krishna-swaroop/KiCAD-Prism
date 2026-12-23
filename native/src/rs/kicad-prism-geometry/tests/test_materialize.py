"""The installed wheel reads boards of every KiCad format it promises."""

from pathlib import Path

import kicad_prism_geometry
import pytest

PACKAGE = Path(__file__).resolve().parents[1]
REPO = PACKAGE.parents[3]
FIXTURES = REPO / "fixtures" / "release-studio"
BOARDS = {  # board: (copper layers, a net)
    "cynthion/cynthion.kicad_pcb": (6, "GND"),  # KiCad 7
    "usb-pd/USB-PD-Trigger-Board.kicad_pcb": (2, "GND"),  # KiCad 9
}


@pytest.mark.parametrize("board", BOARDS)
def test_reads_a_board(board):
    layers, net = BOARDS[board]
    doc = kicad_prism_geometry.materialize((FIXTURES / board).read_text(encoding="utf-8"))
    copper = [s["key"] for s in doc["stack"]["slices"] if s["role"] == "conductor"]
    assert len(copper) == layers
    surfaces = [op for op in doc["operations"] if op["kind"] == "surface"]
    assert {op["slice_key"] for op in surfaces if op["material"] == "copper"} >= set(copper)
    assert any(op["kind"] == "hole" for op in doc["operations"])
    assert net in {n["name"] for n in doc["nets"]}
    assert "text_not_plotted" not in {d["code"] for d in doc["diagnostics"]}


def test_only_the_products_asked_for():
    text = (FIXTURES / "usb-pd/USB-PD-Trigger-Board.kicad_pcb").read_text(encoding="utf-8")
    doc = kicad_prism_geometry.materialize(text, products=["copper"])
    assert {op["material"] for op in doc["operations"]} == {"copper"}


@pytest.mark.parametrize("text", ["", "(kicad_pcb (version", "(kicad_sch)"])
def test_an_unreadable_board_is_a_value_error(text):
    with pytest.raises(ValueError):
        kicad_prism_geometry.materialize(text)


def test_version():
    assert kicad_prism_geometry.__version__


def test_the_licences_are_the_repositorys():
    """The wheel can only include files below its own folder, so they are copies."""
    copies = {
        "LICENSE": "LICENSE",
        "NOTICE": "NOTICE",
        "LICENSE-kicad-monkey": "native/LICENSE",
        "FTL.TXT": "native/licenses/FTL.TXT",
        "ZINT-BSD-3.txt": "native/licenses/ZINT-BSD-3.txt",
    }
    assert {p.name for p in (PACKAGE / "licenses").iterdir()} == set(copies)
    for name, source in copies.items():
        assert (PACKAGE / "licenses" / name).read_bytes() == (REPO / source).read_bytes(), name
