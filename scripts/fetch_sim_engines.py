#!/usr/bin/env python3
"""Install the pinned Simulation Studio engines (Prism-Simulation-Studio release assets).

Prism does not build the engines. It pins one release in
``backend/sim-engines.lock.json`` (tag and each platform's archive sha256) and
installs that release's ``bin/`` and its licences where ``PRISM_SIM_BIN_DIR``
points. The image build and developers run the same command:

    python3 scripts/fetch_sim_engines.py --dest <dir> [--platform linux-x64]

A sha256 mismatch or a missing build exits 1. Standard library only.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import platform
import shutil
import sys
import tarfile
import tempfile
import urllib.request
from pathlib import Path

LOCK = Path(__file__).resolve().parent.parent / "backend" / "sim-engines.lock.json"
DOWNLOADS = "https://github.com"
#: Kept beside the binaries: what they are, and the licences they come under.
BESIDE = ("engines.json", "build.json", "LICENSE", "THIRD-PARTY-NOTICES.md", "THIRD-PARTY-LICENCES.txt")


def host_platform() -> str:
    system = platform.system().lower()
    machine = platform.machine().lower()
    arch = {"x86_64": "x64", "amd64": "x64", "aarch64": "arm64", "arm64": "arm64"}.get(machine, machine)
    return f"{'macos' if system == 'darwin' else system}-{arch}"


def download_asset(repository: str, tag: str, name: str) -> bytes:
    url = f"{DOWNLOADS}/{repository}/releases/download/{tag}/{name}"
    request = urllib.request.Request(url, headers={"User-Agent": "prism-fetch-sim-engines"})
    with urllib.request.urlopen(request, timeout=300) as response:
        return response.read()


def install(archive: Path, dest: Path) -> list[str]:
    with tempfile.TemporaryDirectory(prefix="sim-engines-") as tmp:
        with tarfile.open(archive) as bundle:
            bundle.extractall(tmp, filter="data")
        bins = list(Path(tmp).glob("*/bin/*"))
        if not bins:
            raise SystemExit(f"{archive.name} has no bin/ directory")
        dest.mkdir(parents=True, exist_ok=True)
        for binary in bins:
            target = dest / binary.name
            shutil.copyfile(binary, target)
            target.chmod(0o755)
        for extra in BESIDE:
            found = list(Path(tmp).glob(f"*/{extra}"))
            if found:
                shutil.copyfile(found[0], dest / extra)
        return sorted(binary.name for binary in bins)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dest", required=True, type=Path)
    parser.add_argument("--lock", type=Path, default=LOCK)
    parser.add_argument("--platform", default=None, help="linux-x64, linux-arm64 or macos-arm64 (default: this host)")
    args = parser.parse_args()

    lock = json.loads(args.lock.read_text())
    target = args.platform or host_platform()
    asset = lock["assets"].get(target)
    if asset is None:
        print(f"fetch-sim-engines: {lock['tag']} has no {target} build", file=sys.stderr)
        return 1
    payload = download_asset(lock["repository"], lock["tag"], asset["archive"])
    digest = hashlib.sha256(payload).hexdigest()
    if digest != asset["sha256"]:
        print(f"fetch-sim-engines: {asset['archive']} sha256 {digest} != pinned {asset['sha256']}", file=sys.stderr)
        return 1
    with tempfile.TemporaryDirectory(prefix="sim-engines-dl-") as tmp:
        archive = Path(tmp) / asset["archive"]
        archive.write_bytes(payload)
        names = install(archive, args.dest)
    print(f"fetch-sim-engines: {lock['repository']} {lock['tag']} ({target}) -> {args.dest}: {', '.join(names)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
