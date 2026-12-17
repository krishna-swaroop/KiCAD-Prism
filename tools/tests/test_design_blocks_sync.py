"""The agent installs Prism's released design blocks into KiCad (issue #1374).

KiCad 10 reads its global ``design-block-lib-table`` at start and keeps rows an
external program wrote there (verified on 10.0.8), so the agent owns a set of
rows and a local library per Prism library, and nothing else.
"""

import hashlib
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from prism_agent import design_blocks  # noqa: E402

SERVER = "https://prism.example.com"
FOREIGN_ROW = '  (lib (name "Mine")(type "KiCad")(uri "/home/me/my.kicad_blocks")(options "")(descr "my \\"own\\" (blocks)"))\n'
KICAD_TABLE = "(design_block_lib_table\n  (version 7)\n" + FOREIGN_ROW + ")\n"


def sha(payload: bytes) -> str:
    return hashlib.sha256(payload).hexdigest()


class Server:
    """The released list and file downloads of a fake Prism."""

    def __init__(self):
        self.files: dict[tuple[str, str, str], bytes] = {}
        self.libraries: list[dict] = []
        self.fetched: list[tuple[str, str, str]] = []

    def release(self, library: str, name: str, revision: str, *, board: bool = True) -> None:
        block_id = f"id-{library}-{name}"
        files = {"schematic": f"(kicad_sch {revision})".encode(), "metadata": b"{}"}
        if board:
            files["board"] = f"(kicad_pcb {revision})".encode()
        for kind, payload in files.items():
            self.files[(block_id, revision, kind)] = payload
        entry = {
            "block_id": block_id, "name": name, "revision_id": revision,
            "files": {"schematic": sha(files["schematic"]), "board": sha(files["board"]) if board else "",
                      "metadata": sha(files["metadata"])},
        }
        target = next((lib for lib in self.libraries if lib["library"] == library), None)
        if target is None:
            target = {"library": library, "kicad_nickname": f"Prism_{library}", "blocks": []}
            self.libraries.append(target)
        target["blocks"] = [block for block in target["blocks"] if block["name"] != name] + [entry]

    def fetch(self, block_id: str, revision_id: str, kind: str) -> bytes:
        self.fetched.append((block_id, revision_id, kind))
        return self.files[(block_id, revision_id, kind)]


@pytest.fixture
def kicad(tmp_path):
    config = tmp_path / "kicad" / "10.0"
    config.mkdir(parents=True)
    (config / design_blocks.TABLE_NAME).write_text(KICAD_TABLE, encoding="utf-8")
    return config


def run(server: Server, kicad: Path, tmp_path: Path) -> dict:
    return design_blocks.sync(SERVER, server.libraries, server.fetch, config_dir=kicad, root=tmp_path / "data")


def test_released_blocks_become_a_kicad_library_beside_the_users_own(kicad, tmp_path):
    server = Server()
    server.release("power", "buck", "r1")
    server.release("power", "ldo", "r1", board=False)
    result = run(server, kicad, tmp_path)

    assert result["added_libraries"] == ["Prism_power"] and result["restart_required"]
    library = design_blocks.server_dir(SERVER, tmp_path / "data") / "Prism_power.kicad_blocks"
    assert (library / "buck.kicad_block" / "buck.kicad_pcb").read_bytes() == b"(kicad_pcb r1)"
    assert (library / "buck.kicad_block" / "buck.kicad_sch").read_bytes() == b"(kicad_sch r1)"
    assert (library / "buck.kicad_block" / "buck.json").is_file()
    assert sorted(p.name for p in (library / "ldo.kicad_block").iterdir()) == ["ldo.json", "ldo.kicad_sch"]

    table = (kicad / design_blocks.TABLE_NAME).read_text(encoding="utf-8")
    assert FOREIGN_ROW in table
    assert f'(lib (name "Prism_power")(type "KiCad")(uri "{library.resolve()}")' in table
    assert table.endswith(")\n")


def test_a_second_sync_downloads_and_rewrites_nothing(kicad, tmp_path):
    server = Server()
    server.release("power", "buck", "r1")
    run(server, kicad, tmp_path)
    library = design_blocks.server_dir(SERVER, tmp_path / "data") / "Prism_power.kicad_blocks"
    written = [kicad / design_blocks.TABLE_NAME, library / design_blocks.MANIFEST_NAME]
    before = [path.stat().st_mtime_ns for path in written]
    server.fetched.clear()

    result = run(server, kicad, tmp_path)

    assert server.fetched == []
    assert (result["added_libraries"], result["updated_blocks"], result["restart_required"]) == ([], 0, False)
    assert [path.stat().st_mtime_ns for path in written] == before


def test_a_changed_local_file_is_installed_again(kicad, tmp_path):
    server = Server()
    server.release("power", "buck", "r1")
    run(server, kicad, tmp_path)
    block = design_blocks.server_dir(SERVER, tmp_path / "data") / "Prism_power.kicad_blocks" / "buck.kicad_block"
    (block / "buck.kicad_pcb").write_bytes(b"edited by hand")

    assert run(server, kicad, tmp_path)["updated_blocks"] == 1
    assert (block / "buck.kicad_pcb").read_bytes() == b"(kicad_pcb r1)"


def test_a_row_in_a_directory_whose_name_starts_with_ours_is_not_ours(tmp_path):
    table = tmp_path / design_blocks.TABLE_NAME
    other = tmp_path / "h.example.com" / "Prism_power.kicad_blocks"
    row = f'(lib (name "Prism_power")(type "KiCad")(uri "{other}")(options "")(descr ""))'
    table.write_text(f"(design_block_lib_table\n  (version 7)\n  {row}\n)\n", encoding="utf-8")

    design_blocks.update_table(table, {}, tmp_path / "h")

    assert row in table.read_text(encoding="utf-8")


@pytest.mark.parametrize(
    "change",
    [
        {"kicad_nickname": "Prism_../../x"},
        {"blocks": [{"block_id": "b", "revision_id": "r", "name": "../buck", "files": {"schematic": "0" * 64}}]},
        {"blocks": [{"block_id": "b", "revision_id": "r", "name": "buck", "files": {"schematic": "0" * 64, "script": "0" * 64}}]},
        {"blocks": [{"block_id": "b", "revision_id": "r", "name": "buck", "files": {"board": "0" * 64}}]},
    ],
)
def test_an_unsafe_server_answer_changes_nothing(kicad, tmp_path, change):
    server = Server()
    server.release("power", "buck", "r1")
    server.libraries[0].update(change)
    table = (kicad / design_blocks.TABLE_NAME).read_bytes()

    with pytest.raises(design_blocks.DesignBlockSyncError):
        run(server, kicad, tmp_path)

    assert (kicad / design_blocks.TABLE_NAME).read_bytes() == table
    assert not (tmp_path / "data").exists()


def test_a_new_release_replaces_the_block_and_a_withdrawn_one_goes(kicad, tmp_path):
    server = Server()
    server.release("power", "buck", "r1")
    server.release("power", "ldo", "r1")
    run(server, kicad, tmp_path)

    server.release("power", "buck", "r2", board=False)
    server.libraries[0]["blocks"] = [b for b in server.libraries[0]["blocks"] if b["name"] != "ldo"]
    result = run(server, kicad, tmp_path)

    library = design_blocks.server_dir(SERVER, tmp_path / "data") / "Prism_power.kicad_blocks"
    assert (result["updated_blocks"], result["removed_blocks"]) == (1, 1)
    assert (library / "buck.kicad_block" / "buck.kicad_sch").read_bytes() == b"(kicad_sch r2)"
    assert not (library / "buck.kicad_block" / "buck.kicad_pcb").exists()
    assert not (library / "ldo.kicad_block").exists()


def test_a_library_with_nothing_released_leaves_the_table_and_the_disk(kicad, tmp_path):
    server = Server()
    server.release("power", "buck", "r1")
    server.release("analog", "opamp", "r1")
    run(server, kicad, tmp_path)

    server.libraries = [lib for lib in server.libraries if lib["library"] == "analog"]
    run(server, kicad, tmp_path)

    table = (kicad / design_blocks.TABLE_NAME).read_text(encoding="utf-8")
    assert "Prism_power" not in table and "Prism_analog" in table and FOREIGN_ROW in table
    assert not (design_blocks.server_dir(SERVER, tmp_path / "data") / "Prism_power.kicad_blocks").exists()


def test_a_corrupt_download_keeps_the_installed_block(kicad, tmp_path):
    server = Server()
    server.release("power", "buck", "r1")
    run(server, kicad, tmp_path)
    server.release("power", "buck", "r2")
    server.files[("id-power-buck", "r2", "board")] = b"tampered"

    with pytest.raises(design_blocks.DesignBlockSyncError, match="does not match"):
        run(server, kicad, tmp_path)

    library = design_blocks.server_dir(SERVER, tmp_path / "data") / "Prism_power.kicad_blocks"
    assert (library / "buck.kicad_block" / "buck.kicad_pcb").read_bytes() == b"(kicad_pcb r1)"


def test_a_nickname_that_another_library_uses_is_refused_and_nothing_changes(kicad, tmp_path):
    # Two servers with a library of the same name give the same nickname, and
    # KiCad does not load a table with two rows of one nickname.
    first, second = Server(), Server()
    first.release("power", "buck", "r1")
    second.release("power", "buck", "r9")
    design_blocks.sync(SERVER, first.libraries, first.fetch, config_dir=kicad, root=tmp_path / "data")
    table = (kicad / design_blocks.TABLE_NAME).read_bytes()
    other = "https://other.example.com:8443"

    with pytest.raises(design_blocks.DesignBlockSyncError, match="already has a design block library named Prism_power"):
        design_blocks.sync(other, second.libraries, second.fetch, config_dir=kicad, root=tmp_path / "data")

    assert (kicad / design_blocks.TABLE_NAME).read_bytes() == table
    assert second.fetched == []
    assert not design_blocks.server_dir(other, tmp_path / "data").exists()


def test_without_a_kicad_configuration_the_user_is_told_to_run_kicad(tmp_path, monkeypatch):
    monkeypatch.setattr(design_blocks.remote_library, "kicad_config_dir", lambda *_args: None)
    with pytest.raises(design_blocks.DesignBlockSyncError, match="Run KiCad once"):
        design_blocks.sync(SERVER, [], Server().fetch, root=tmp_path)


def test_the_table_a_real_kicad_wrote_is_kept(tmp_path):
    """The table KiCad 10.0.8 wrote in the prototype, with one row of the agent's."""
    owned = tmp_path / "owned"
    table = tmp_path / design_blocks.TABLE_NAME
    table.write_text(
        "(design_block_lib_table\n  (version 7)\n"
        '  (lib (name "Prism_proto")(type "KiCad")(uri "' + str(owned.resolve()) + '/Prism_proto.kicad_blocks")'
        '(options "")(descr "Prism design blocks"))\n'
        '  (lib (name "Stock")(type "KiCad")(uri "${KICAD10_DESIGN_BLOCK_DIR}/stock.kicad_blocks")(options "")(descr ""))\n'
        ")\n",
        encoding="utf-8",
    )
    added = design_blocks.update_table(table, {}, owned)
    assert added == []
    assert table.read_text(encoding="utf-8") == (
        "(design_block_lib_table\n  (version 7)\n"
        '  (lib (name "Stock")(type "KiCad")(uri "${KICAD10_DESIGN_BLOCK_DIR}/stock.kicad_blocks")(options "")(descr ""))\n'
        ")\n"
    )
