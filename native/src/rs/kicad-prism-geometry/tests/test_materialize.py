"""The installed wheel reads a board of every KiCad version it promises."""

from pathlib import Path
from typing import get_args

import kicad_prism_geometry
import pytest

PACKAGE = Path(__file__).resolve().parents[1]
REPO = PACKAGE.parents[3]
FIXTURES = REPO / "fixtures" / "release-studio"
USB_PD = FIXTURES / "usb-pd" / "USB-PD-Trigger-Board.kicad_pcb"
BOARDS = {  # KiCad version: (board, copper layers)
    7: (FIXTURES / "cynthion" / "cynthion.kicad_pcb", 6),
    8: (PACKAGE / "tests" / "boards" / "kicad8.kicad_pcb", 4),
    9: (USB_PD, 2),
    10: (PACKAGE / "tests" / "boards" / "kicad10.kicad_pcb", 4),
}


def codes(doc):
    return {d["code"] for d in doc["diagnostics"]}


@pytest.mark.parametrize("version", BOARDS)
def test_reads_a_board(version):
    path, layers = BOARDS[version]
    doc = kicad_prism_geometry.materialize(path.read_text(encoding="utf-8"))
    assert set(doc) == set(kicad_prism_geometry.Document.__annotations__)
    copper = [s["key"] for s in doc["stack"]["slices"] if s["role"] == "conductor"]
    assert len(copper) == layers
    surfaces = [op for op in doc["operations"] if op["kind"] == "surface"]
    assert {op["slice_key"] for op in surfaces if op["material"] == "copper"} >= set(copper)
    assert any(op["kind"] == "hole" for op in doc["operations"])
    assert "GND" in {n["name"] for n in doc["nets"]}
    assert not codes(doc) & {"text_not_plotted", "board_format_untested"}


@pytest.mark.parametrize("version, age", [(20211014, "older than KiCad 7"), (20260616, "newer than KiCad 10")])
def test_a_board_of_another_kicad_version_has_a_warning(version, age):
    text = USB_PD.read_text(encoding="utf-8").replace("(version 20241229)", f"(version {version})")
    doc = kicad_prism_geometry.materialize(text)
    [warning] = [d for d in doc["diagnostics"] if d["code"] == "board_format_untested"]
    assert warning["severity"] == "warning"
    assert age in warning["message"]


def test_only_the_products_asked_for():
    doc = kicad_prism_geometry.materialize(USB_PD.read_text(encoding="utf-8"), products=["copper"])
    assert {op["material"] for op in doc["operations"]} == {"copper"}


@pytest.mark.parametrize("text", ["", "(kicad_pcb (version", "(kicad_sch)"])
def test_an_unreadable_board_is_a_board_error(text):
    with pytest.raises(kicad_prism_geometry.BoardError):
        kicad_prism_geometry.materialize(text)


def test_every_product_is_accepted():
    products = get_args(kicad_prism_geometry.Product)
    doc = kicad_prism_geometry.materialize(USB_PD.read_text(encoding="utf-8"), products=products)
    assert doc["scope"]["complete"]


@pytest.mark.parametrize("products", [[], ["coper"]])
def test_a_wrong_product_is_not_blamed_on_the_board(products):
    with pytest.raises(ValueError) as error:
        kicad_prism_geometry.materialize(USB_PD.read_text(encoding="utf-8"), products=products)
    assert not isinstance(error.value, kicad_prism_geometry.BoardError)


def test_board_error_is_a_value_error():
    assert issubclass(kicad_prism_geometry.BoardError, ValueError)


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
