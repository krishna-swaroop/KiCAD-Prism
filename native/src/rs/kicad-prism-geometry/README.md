# kicad-prism-geometry

Reads a KiCad board (`.kicad_pcb`, KiCad 7 to 10) in Python, without KiCad installed. You get its copper as exact shapes (circles, stadiums, rounded rectangles, arcs, zone fills) with their layer and net, plus holes, the board outline and the stackup.

It is a thin binding of the geometry code in [KiCad Prism](https://github.com/krishna-swaroop/KiCAD-Prism), for other tools to use.

```python
from pathlib import Path
import kicad_prism_geometry

doc = kicad_prism_geometry.materialize(Path("board.kicad_pcb").read_text(encoding="utf-8"))
for op in doc["operations"]:
    print(op["kind"], op.get("slice_key"), op.get("net_key"), op["shape"]["kind"])
```

- Lengths are integer nanometres. Y points down, as in KiCad.
- Zones are taken as they are filled in the file.
- `doc["diagnostics"]` lists what could not be read completely. Show it to your users. A board from an older or newer KiCad is still read, with the diagnostic `board_format_untested`.
- `products` selects what you get: `copper`, `holes`, `dielectric` (these three are the default), `solder_mask`, `paste`, `silkscreen` and `components`.
- A board that cannot be read raises `BoardError`, a `ValueError`.
- The document's fields are described in [`MaterializationDocumentA1.json`](https://github.com/krishna-swaroop/KiCAD-Prism/blob/dev/native/contracts/generated/schema/MaterializationDocumentA1.json).

## Versions

Any change to what the package returns for a board, or to the fields, raises its version. Below 1.0, a change that can break a caller raises the minor version and any other change the patch version. `doc["producer"]["version"]` is not this version and does not follow these rules.

## Build and test

```bash
uvx maturin@1.9.6 build --release -o dist
uv run --no-project --with dist/*.whl --with pytest pytest tests
```

`document-pin.json` holds the version and digests of what it returns. When they no longer match, a test of `prism-kicad-core` fails. Raise `version` in `Cargo.toml`, then run in `native/`:

```bash
PRISM_GEOMETRY_BLESS=1 cargo test -p prism-kicad-core --test board_materialization package_pin
```

`tests/test_hertzon_fields.py` lists the fields that Hertzon, the first user, reads. Tell its maintainers before you change one.

## Release

Push a `kicad-prism-geometry-v<version>` tag on the commit to release. It builds the wheels and attaches them to a GitHub release.
