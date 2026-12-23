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
- `doc["diagnostics"]` lists what could not be read completely. Show it to your users.
- The document's fields are in `native/contracts/`, schema `kicad_monkey.materialization`. A change to them raises this package's minor version while it is below 1.0.

## Build and test

```bash
uvx maturin@1.9.6 build --release -o dist
uv run --no-project --with dist/*.whl --with pytest pytest tests
```

A `kicad-prism-geometry-v<version>` tag builds the wheels and attaches them to a GitHub release.
