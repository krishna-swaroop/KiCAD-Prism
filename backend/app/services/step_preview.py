"""Bound the lifetime and output of a native STEP preview conversion."""
from __future__ import annotations

import subprocess
import sys
import tempfile
from pathlib import Path

from app.core import errors
from app.services.process_tree import group_popen_kwargs, kill_tree

CONVERSION_SECONDS = 30
MAX_GLB_BYTES = 64 * 1024 * 1024
MAX_CONVERSION_MEMORY = 2 * 1024 * 1024 * 1024
# A static child program, independent of the API process's current directory.
# Set limits here, not preexec_fn in the threaded parent. Native children inherit them.
_CONVERT = """
import sys
from pathlib import Path
if sys.platform.startswith("linux"):  # macOS rejects RLIMIT_AS
    import resource
    memory, output = int(sys.argv[3]), int(sys.argv[4])
    resource.setrlimit(resource.RLIMIT_AS, (memory, memory))
    resource.setrlimit(resource.RLIMIT_FSIZE, (output, output))
import geometer
Path(sys.argv[2]).write_bytes(geometer.step_to_glb(Path(sys.argv[1])))
"""


def convert_step(data: bytes) -> bytes:
    with tempfile.TemporaryDirectory(prefix="prism-step-preview-") as directory:
        source, target = Path(directory) / "input.step", Path(directory) / "model.glb"
        source.write_bytes(data)
        process = subprocess.Popen(
            [sys.executable, "-c", _CONVERT, str(source), str(target), str(MAX_CONVERSION_MEMORY), str(MAX_GLB_BYTES)],
            stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            **group_popen_kwargs(),
        )
        try:
            process.wait(timeout=CONVERSION_SECONDS)
        except subprocess.TimeoutExpired as error:
            kill_tree(process)
            raise errors.BadRequest("STEP preview exceeded the 30 second conversion limit", status_code=422) from error
        if process.returncode != 0 or not target.is_file():
            raise errors.BadRequest("This STEP file could not be converted for preview", status_code=422)
        if target.stat().st_size > MAX_GLB_BYTES:
            raise errors.BadRequest("Converted model exceeds the 64 MiB preview limit", status_code=413)
        result = target.read_bytes()
        if not result.startswith(b"glTF"):
            raise errors.BadRequest("This STEP file could not be converted for preview", status_code=422)
        return result
