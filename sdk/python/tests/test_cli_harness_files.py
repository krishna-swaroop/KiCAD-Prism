"""``prism systems output``: what a ZIP of all files had to go without is said."""

from __future__ import annotations

import io
import zipfile
from argparse import Namespace
from pathlib import Path

from prism import cli_systems


class Client:
    def get_harness_output(self, *_args: object, **_query: object) -> bytes:
        out = io.BytesIO()
        with zipfile.ZipFile(out, "w") as made:
            for file in cli_systems._OUTPUTS:
                if file != "formboard.pdf":
                    made.writestr("CBL_r3_" + file.replace("drawing.", "drawing-to-scale."), "x")
        return out.getvalue()


def test_a_zip_names_what_it_lacks(tmp_path: Path, capsys) -> None:
    target = tmp_path / "all.zip"
    args = Namespace(system="s", harness="h1", file="all.zip", revision=None, paper=None, label=None, label_size=None, to_scale=True, output=str(target))
    assert cli_systems._output(Client(), args) == 0
    said = capsys.readouterr()
    assert (said.out.strip(), said.err.strip()) == (str(target), "without formboard.pdf")
    assert zipfile.is_zipfile(target)
