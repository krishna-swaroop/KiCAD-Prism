"""Back up and restore a Prism installation as one archive.

    python3 scripts/prism_backup.py create
    python3 scripts/prism_backup.py verify prism-backup-20260727-101500.tar.gz
    python3 scripts/prism_backup.py restore prism-backup-20260727-101500.tar.gz

A PostgreSQL dump on its own is not a restorable backup of Prism. Component
assets -- symbols, footprints, 3D models, previews and revision payloads -- live
on disk under ``data/projects/.kicad-prism/components``, and the database holds
the rows that point at them. Restore one without the other and every component
in the catalog exists with a broken reference to its files.

So the two are captured together. ``create`` copies the files while Prism runs,
then stops the application, with PostgreSQL still up, only to dump the database
and to copy what changed meanwhile: the pair describes one moment. ``--hot``
skips the stop at the cost of that guarantee.

``--quick`` is the archive to take just before an upgrade: the database and the
files only Prism has, without the project repositories, while Prism keeps
running. It restores over the installation it came from, not onto an empty host.

Beside those: the Release Studio signing key (``data/secrets``) and Caddy's
certificate volume when the deployment has them, the installer's generated
Compose overlay and Caddyfile, operator Caddy sites, and the ``.env``.

Staging happens next to the output archive, not in the system temp directory,
so the free space needed is on the disk the operator chose.

Regenerable content is left out. Design bundles, KiCad database-library exports
and caches all rebuild from the authoritative data, and on a
working installation they are the bulk of the bytes. Job artifacts are kept:
Release Studio's released files live among them.
"""

from __future__ import annotations

import argparse
import contextlib
import hashlib
import io
import itertools
import json
import os
import shutil
import signal
import stat
import subprocess
import sys
import tarfile
import tempfile
import time
import unicodedata
import zlib
from collections.abc import Callable, Iterator
from datetime import datetime, timezone
from pathlib import Path
from typing import BinaryIO

sys.path.insert(0, str(Path(__file__).resolve().parent))


class _PlainTui:
    """Plain ASCII output for when this file is run without ``prism_deploy``,
    e.g. fetched alone with ``git show <tag>:scripts/prism_backup.py``."""

    class Abort(Exception):
        pass

    write = staticmethod(lambda text="": print(text, flush=True))
    info = hint = staticmethod(lambda text: _PlainTui.write(f"  {text}"))
    note = staticmethod(lambda text: _PlainTui.write(f"  * {text}"))
    ok = staticmethod(lambda text, detail="": _PlainTui.write(f"  ok {text}  {detail}".rstrip()))
    warn = staticmethod(lambda text, detail="": _PlainTui.write(f"  !  {text}  {detail}".rstrip()))
    fail = staticmethod(lambda text, detail="": _PlainTui.write(f"  x  {text}  {detail}".rstrip()))
    banner = staticmethod(lambda title, subtitle="": _PlainTui.write(f"\n== {title}  {subtitle}".rstrip()))

    @staticmethod
    def panel(title: str, rows: list[tuple[str, str]]) -> None:
        _PlainTui.write(f"-- {title}")
        for label, value in rows:
            _PlainTui.write(f"   {label:<12} {value}")

    @staticmethod
    def confirm(label: str, *, default: bool = True, **_: object) -> bool:
        while True:
            try:
                raw = input(f"  {label} [{'Y/n' if default else 'y/N'}] ").strip().lower()
            except EOFError as exc:
                raise _PlainTui.Abort() from exc
            if raw in ("", "y", "yes", "n", "no"):
                return default if not raw else raw.startswith("y")


try:
    from prism_deploy import tui  # noqa: E402
except ImportError:
    tui = _PlainTui  # type: ignore[assignment]


MANIFEST_NAME = "manifest.json"
MANIFEST_SCHEMA = "prism.backup.a1"
DUMP_NAME = "postgres.dump"
# The SHA-256 of each file in projects.tar.gz, for `sha256sum -c` in the unpacked folder.
FILE_LIST_NAME = "projects.sha256"

# A rollback restores an older archive over a database a newer release has
# migrated. `pg_restore --clean` drops only the objects the archive knows, so a
# newer table with a foreign key onto one of them makes the restore fail. Drop
# every schema but `public` first, in the same transaction as the restore, so
# the database ends up holding exactly the archive's content.
DROP_SCHEMAS_QUERY = (
    "SELECT format('DROP SCHEMA IF EXISTS %I CASCADE;', nspname) FROM pg_namespace "
    "WHERE nspname NOT LIKE 'pg\\_%' AND nspname NOT IN ('information_schema', 'public')"
)
RESTORE_SCRIPT = """\
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cat > "$work/dump"
pg_restore --clean --if-exists -f "$work/restore.sql" "$work/dump"
psql -U "$1" -d "$2" -tA -c "$3" > "$work/drop.sql"
cat "$work/drop.sql" "$work/restore.sql" | psql -U "$1" -d "$2" -q -v ON_ERROR_STOP=1 --single-transaction > /dev/null
"""

# Everything here is authoritative: losing it means losing work. Each payload
# is the host directory the backend service bind-mounts at the given container
# path; where that directory lives is read from the selected Compose
# configuration, not assumed.
PAYLOAD_MOUNTS: tuple[tuple[str, str], ...] = (
    ("projects", "/app/projects"),
    ("ssh", "/root/.ssh"),
)
PAYLOAD_SERVICE = "backend"

# Authoritative too, but absent from older deployments and release bundles, so
# archived when the backend mounts them and skipped with a note otherwise.
# `data/secrets` holds the Release Studio signing key.
OPTIONAL_PAYLOAD_MOUNTS: tuple[tuple[str, str], ...] = (
    ("secrets", "/run/secrets/prism"),
)

# Caddy's ACME account and issued certificates. Losing them means reissuing,
# which public CAs rate-limit. Captured through the caddy service itself, so
# the volume's project-prefixed name never has to be guessed.
CADDY_SERVICE = "caddy"
CADDY_DATA_TARGET = "/data"
CADDY_DATA_NAME = "caddy_data.tar.gz"
CADDY_RESTORE_SCRIPT = """\
rm -rf /data/.prism-incoming && mkdir /data/.prism-incoming
tar -xzf - -C /data/.prism-incoming
find /data -mindepth 1 -maxdepth 1 ! -name .prism-incoming -exec rm -rf {} \\;
cd /data/.prism-incoming && find . -mindepth 1 -maxdepth 1 -exec mv {} /data/ \\;
cd /data && rmdir /data/.prism-incoming
"""

# Deployment configuration the installer or the operator wrote. Archived when
# present; restored only with `restore --with-config`, because replacing the
# Compose overlay under a running restore changes what is being restored into.
CONFIG_NAME = "config.tar.gz"
CONFIG_PATHS = (
    "generated/Caddyfile", "generated/docker-compose.generated.yml", "generated/deploy-plan.json",
    "generated/tailscale-serve.json", "Caddyfile", "sites",
)

# Build identity worth recording from the running containers. Only these keys
# are read from a container's environment; everything else there is secret.
IDENTITY_KEYS = ("PRISM_RELEASE", "PRISM_REVISION")
IDENTITY_LABELS = {"PRISM_RELEASE": "org.opencontainers.image.version",
                   "PRISM_REVISION": "org.opencontainers.image.revision"}
UNKNOWN_IDENTITY = {"", "development", "unknown"}

# Released Release Studio files and build evidence, which the database pins, next
# to job outputs. Objects are named by their content and never change.
ARTIFACT_STORE = ".kicad-prism/artifacts"

# Stores that archives made by v5.4.0-alpha and older left out. Restoring such an
# archive keeps the live ones. A file there is only ever replaced by a repaired
# copy of itself, so the live one wins over any copy left by an earlier attempt.
MISSING_FROM_OLDER_ARCHIVES = (ARTIFACT_STORE, ".kicad-prism/validation")

# Regenerable, and excluded from the projects payload. Each rebuilds from the
# database, the repositories and the component store. Name a directory here only
# if nothing in it is work: a directory left out of this list is archived.
REGENERABLE = (
    ".kicad-prism/bundles",
    ".kicad-prism/bundle-models-cache",
    ".kicad-prism/commit-blobs",
    ".kicad-prism/design-compare/revision-cache",
    ".kicad-prism/fabrication-svg-cache",
    ".kicad-prism/gzip-copies",
    ".kicad-prism/hlr-cache",
    ".kicad-prism/layout-cache",
    ".kicad-prism/placement-bundles",
    ".kicad-prism/refill-cache",
    ".kicad-prism/semantic-cache",  # written by releases before v5, read by none since
    ".kicad-prism/sim/meshes",
    ".kicad-prism/upgrade-cache",
    ".kicad-prism/viewer-subsheets",
    ".kicad-prism/exports",
    ".kicad-prism/cache",
    ".kicad-prism/tmp",
)

# What ``--quick`` copies: every store whose files the database points at. Files
# there are added, and replaced only whole or by a repaired copy of themselves,
# so they can be read while Prism runs. Checkouts and hosted Git repositories
# change in place and need the full backup's pause.
QUICK_STORES = (
    ARTIFACT_STORE,
    ".kicad-prism/comment-attachments",
    ".kicad-prism/components",
    ".kicad-prism/derived/thumbnails",
    ".kicad-prism/sim",
    ".kicad-prism/validation",
)
QUICK_NAME = "stores.tar.gz"
# The settings that move those stores, with where each points by default.
STORE_SETTINGS = {
    "CATALOG_ARTIFACT_ROOT": "/app/projects/.kicad-prism/artifacts",
    "COMMENT_ATTACHMENT_ROOT": "/app/projects/.kicad-prism/comment-attachments",
    "PRISM_JOB_ARTIFACT_ROOT": "/app/projects/.kicad-prism",
}
# A file changed this recently is read again by the next pass: a rewrite within
# the clock's resolution would otherwise look unchanged.
SETTLED_SECONDS = 5
PROGRESS_SECONDS = 30
SPOOL_BYTES = 64 * 1024 * 1024
# What a full backup leaves free at the least on the disk it is written to.
SPARE_BYTES = 10**9

APPLICATION_SERVICES = ("frontend", "backend", "prism-worker", "catalog-worker")

PAYLOAD_COMPRESSLEVEL = 6
# The outer archive wraps payloads that are already compressed.
ARCHIVE_COMPRESSLEVEL = 1


class BackupError(RuntimeError):
    pass


# ---------------------------------------------------------------------------
# Pure helpers
# ---------------------------------------------------------------------------


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def read_env(path: Path) -> dict[str, str]:
    """Parse a Compose ``.env``. Values are taken literally, as Compose does."""
    values: dict[str, str] = {}
    if not path.is_file():
        return values
    for line in path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        key, _, value = stripped.partition("=")
        values[key.strip()] = value.strip()
    return values


def is_regenerable(relative: str) -> bool:
    """Whether a path inside ``data/projects`` rebuilds from authoritative state.

    ``tarfile`` presents member names as ``./a/b``. Strip that prefix as a
    prefix, not as a character set: the store itself lives under ``.kicad-prism``
    and ``lstrip("./")`` would eat its leading dot.
    """
    normalised = relative.replace(os.sep, "/")
    if normalised.startswith("./"):
        normalised = normalised[2:]
    normalised = normalised.lstrip("/")
    return any(
        normalised == prefix or normalised.startswith(prefix + "/")
        for prefix in REGENERABLE
    )


def compose_files(root: Path, explicit: list[str] | None = None) -> list[str]:
    """Resolve the Compose files for an installation.

    Release bundles ship ``compose.yml``; source checkouts use
    ``docker-compose.yml`` plus whatever the installer generated.
    """
    if explicit:
        return list(explicit)
    if (root / "compose.yml").is_file():
        return ["compose.yml"]
    if not (root / "docker-compose.yml").is_file():
        raise BackupError(
            f"No compose.yml or docker-compose.yml in {root}. "
            "Run from the deployment directory or pass --root."
        )
    files = ["docker-compose.yml"]
    for candidate in ("docker-compose.proxy.yml", "generated/docker-compose.generated.yml"):
        if (root / candidate).is_file():
            files.append(candidate)
    return files


def env_file_for(root: Path, explicit: str | None = None) -> str:
    if explicit:
        return explicit
    for candidate in ("generated/.env", ".env"):
        if (root / candidate).is_file():
            return candidate
    raise BackupError(f"No .env found in {root}; pass --env-file.")


def build_manifest(
    *,
    created_at: str,
    root: Path,
    env: dict[str, str],
    versions: dict[str, str],
    entries: dict[str, str],
    hot: bool,
    quick: bool = False,
    payloads: list[tuple[str, str]] = (),
    containers: dict[str, dict[str, str]] | None = None,
    build: dict[str, str] | None = None,
    extras: dict[str, object] | None = None,
) -> dict:
    """Describe the archive well enough to refuse a bad restore later.

    ``containers``, ``build`` and ``extras`` were added after the first
    archives were written; readers treat them as optional.
    """
    targets = dict(PAYLOAD_MOUNTS + OPTIONAL_PAYLOAD_MOUNTS)
    return {
        "schema": MANIFEST_SCHEMA,
        "created_at": created_at,
        "source": str(root),
        "hot": hot,
        "quick": quick,
        "payloads": {
            name: {"source": relative, "target": targets[name]}
            for name, relative in payloads
        },
        "build": dict(build or {}),
        "containers": dict(containers or {}),
        "extras": dict(extras or {}),
        "postgres": {
            "user": env.get("POSTGRES_USER", "kicad_prism"),
            "database": env.get("POSTGRES_DB", "kicad_prism"),
            "image": env.get("PRISM_POSTGRES_IMAGE", "postgres:17-alpine"),
        },
        "images": {
            key: value
            for key, value in env.items()
            if key.endswith("_IMAGE") and value
        },
        "versions": versions,
        "checksums": entries,
    }


def compare_versions(manifest: dict, current: dict[str, str]) -> list[str]:
    """Problems that should stop a restore, in the operator's words."""
    problems: list[str] = []
    if str(manifest.get("schema")) != MANIFEST_SCHEMA:
        problems.append(
            f"archive schema {manifest.get('schema')!r} is not {MANIFEST_SCHEMA!r}"
        )
    archived = manifest.get("versions", {}) or {}
    for name, label in (("workspace_schema", "workspace"), ("catalog_schema", "catalog")):
        archived_value = archived.get(name)
        current_value = current.get(name)
        if archived_value is None or current_value is None:
            continue
        try:
            archived_version, current_version = int(archived_value), int(current_value)
        except (TypeError, ValueError):
            # This function decides whether to touch the deployment at all, so
            # a version it cannot read is a reason to stop, not a traceback.
            problems.append(
                f"the archive's {label} schema version {archived_value!r} is not a "
                "number, so it cannot be compared against this build"
            )
            continue
        if archived_version > current_version:
            problems.append(
                f"the archive's {label} schema is version {archived_value}, "
                f"newer than this build's {current_value}; restoring it would "
                "downgrade the database below what wrote it"
            )
    return problems


# ---------------------------------------------------------------------------
# Docker plumbing
# ---------------------------------------------------------------------------


def compose_command(root: Path, files: list[str], env_file: str) -> list[str]:
    command = ["docker", "compose", "--env-file", env_file]
    for name in files:
        command += ["-f", name]
    return command


def run(
    command: list[str], root: Path, *, capture: bool = False, shielded: bool = False
) -> subprocess.CompletedProcess:
    """Run ``command``. ``shielded`` keeps Ctrl-C from ending it or this process meanwhile."""
    own_group: dict = {}
    if shielded:
        # Ignoring the signal here is not enough: Docker installs its own handler.
        own_group = (
            {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP} if os.name == "nt" else {"start_new_session": True}
        )
        previous = signal.signal(signal.SIGINT, signal.SIG_IGN)
    try:
        return subprocess.run(
            command,
            cwd=root,
            check=False,
            stdout=subprocess.PIPE if capture else None,
            stderr=subprocess.PIPE if capture else None,
            **own_group,
        )
    finally:
        if shielded:
            signal.signal(signal.SIGINT, previous)


def compose_config(compose: list[str], root: Path) -> dict:
    """The merged Compose configuration, as ``docker compose config`` sees it."""
    result = run(compose + ["config", "--format", "json"], root, capture=True)
    if result.returncode != 0:
        raise BackupError(
            "Could not read the Compose configuration: "
            + result.stderr.decode("utf-8", "replace").strip()
        )
    try:
        config = json.loads(result.stdout.decode("utf-8", "replace"))
    except json.JSONDecodeError as error:
        raise BackupError(f"Compose configuration is not valid JSON: {error}") from error
    return config if isinstance(config, dict) else {}


def _service_mounts(config: dict, service_name: str) -> dict[str, dict] | None:
    service = (config.get("services") or {}).get(service_name)
    if not isinstance(service, dict):
        return None
    return {
        str(volume.get("target") or ""): volume
        for volume in service.get("volumes") or []
        if isinstance(volume, dict)
    }


def _bind_source(volume: dict, target: str, root: Path) -> str:
    """The deployment-relative directory behind a bind mount, or BackupError."""
    if volume.get("type") != "bind":
        raise BackupError(
            f"{target} is a {volume.get('type') or 'non-bind'} mount; only bind mounts inside "
            "the deployment directory are supported."
        )
    resolved_root = root.resolve()
    source = Path(str(volume.get("source") or ""))
    if not source.is_absolute():
        source = resolved_root / source
    try:
        relative = source.resolve().relative_to(resolved_root)
    except ValueError as exc:
        raise BackupError(f"{target} is mounted from {source}, outside {root}; refusing to archive it.") from exc
    if relative == Path("."):
        raise BackupError(f"{target} is mounted from the deployment directory itself; refusing to archive it.")
    return relative.as_posix()


def resolve_payloads(
    compose: list[str], root: Path, config: dict | None = None
) -> list[tuple[str, str]]:
    """The host directories behind each authoritative mount, relative to ``root``.

    Read from ``docker compose config`` so overlays that move project storage
    or SSH keys are honoured. Anything that cannot be archived as a directory
    inside the deployment (a named volume, a mount outside ``root``, a missing
    mount) is refused rather than silently replaced by the default path.
    """
    if config is None:
        config = compose_config(compose, root)
    mounts = _service_mounts(config, PAYLOAD_SERVICE)
    if mounts is None:
        raise BackupError(f"The Compose configuration defines no `{PAYLOAD_SERVICE}` service.")
    payloads: list[tuple[str, str]] = []
    for name, target in PAYLOAD_MOUNTS:
        volume = mounts.get(target)
        if volume is None:
            raise BackupError(f"`{PAYLOAD_SERVICE}` mounts nothing at {target}; cannot locate the {name} storage.")
        payloads.append((name, _bind_source(volume, target, root)))
    _refuse_overlap(payloads)
    return payloads


def resolve_optional_payloads(
    config: dict, root: Path, required: list[tuple[str, str]]
) -> tuple[list[tuple[str, str]], list[str]]:
    """Optional payloads this deployment mounts, plus a note for each skipped.
    A layout refused for a required payload only skips an optional one."""
    mounts = _service_mounts(config, PAYLOAD_SERVICE) or {}
    found: list[tuple[str, str]] = []
    notes: list[str] = []
    for name, target in OPTIONAL_PAYLOAD_MOUNTS:
        volume = mounts.get(target)
        if volume is None:
            notes.append(f"{name}: `{PAYLOAD_SERVICE}` mounts nothing at {target}; skipped")
            continue
        try:
            relative = _bind_source(volume, target, root)
            _refuse_overlap(required + found + [(name, relative)])
        except BackupError as error:
            notes.append(f"{name}: {error} Skipped.")
            continue
        found.append((name, relative))
    return found, notes


def _refuse_overlap(payloads: list[tuple[str, str]]) -> None:
    # Restore stages each payload beside its destination and swaps them in
    # one at a time, so two payloads whose directories nest would have the
    # first swap delete the second one's staging. Refuse that layout up front.
    for (name, relative), (other_name, other_relative) in itertools.combinations(payloads, 2):
        path, other = Path(relative), Path(other_relative)
        if path == other or path in other.parents or other in path.parents:
            raise BackupError(
                f"The {name} storage ({relative}) and the {other_name} storage ({other_relative}) overlap; "
                "each must be a separate directory."
            )


def has_caddy_data(config: dict) -> bool:
    """Whether the caddy service keeps its state in a volume at /data."""
    volume = (_service_mounts(config, CADDY_SERVICE) or {}).get(CADDY_DATA_TARGET)
    return bool(volume) and volume.get("type") == "volume"


def caddy_command(compose: list[str], entrypoint: str, *args: str) -> list[str]:
    """A one-off container of the caddy service, with its volumes but no ports or deps."""
    return compose + [
        "run", "--rm", "--no-deps", "-T", "--entrypoint", entrypoint, CADDY_SERVICE, *args,
    ]


def config_files(root: Path) -> list[str]:
    """Deployment configuration present under ``root``, as archive member names."""
    found: list[str] = []
    for relative in CONFIG_PATHS:
        path = root / relative
        if path.is_file():
            found.append(relative)
        elif path.is_dir():
            found += sorted(
                child.relative_to(root).as_posix()
                for child in path.rglob("*")
                if child.is_file()
            )
    return found


def deployment_identity(
    inspected: list[dict], env: dict[str, str]
) -> tuple[dict[str, dict[str, str]], dict[str, str]]:
    """Which images the deployment runs, and which build they came from.

    ``inspected`` is ``docker inspect`` output for the deployment's
    containers. Only image references and the ``IDENTITY_KEYS`` are read: a
    container's environment otherwise holds the deployment's secrets.
    """
    containers: dict[str, dict[str, str]] = {}
    from_containers: dict[str, str] = {}
    from_labels: dict[str, str] = {}
    for item in inspected:
        if not isinstance(item, dict):
            continue
        config = item.get("Config") or {}
        labels = config.get("Labels") or {}
        name = str(item.get("Name") or "").lstrip("/")
        service = str(labels.get("com.docker.compose.service") or name)
        if not service:
            continue
        containers[service] = {
            "container": name,
            "image": str(config.get("Image") or ""),
            "image_id": str(item.get("Image") or ""),
        }
        for entry in config.get("Env") or []:
            key, _, value = str(entry).partition("=")
            if key in IDENTITY_KEYS and value not in UNKNOWN_IDENTITY:
                # The backend reports what /api/health/ready reports.
                if service == PAYLOAD_SERVICE or key not in from_containers:
                    from_containers[key] = value
        for key, label in IDENTITY_LABELS.items():
            value = str(labels.get(label) or "")
            if value not in UNKNOWN_IDENTITY:
                from_labels.setdefault(key, value)

    build: dict[str, str] = {}
    for key in IDENTITY_KEYS:
        for source, values in (("container", from_containers), ("image label", from_labels), ("env file", env)):
            value = values.get(key, "")
            if value and value not in UNKNOWN_IDENTITY:
                build[key] = value
                build[f"{key}_source"] = source
                break
    return containers, build


def inspect_containers(compose: list[str], root: Path) -> list[dict]:
    """``docker inspect`` for every container of this deployment, running or not."""
    listed = run(compose + ["ps", "--all", "--quiet"], root, capture=True)
    if listed.returncode != 0:
        return []
    ids = (listed.stdout or b"").decode("utf-8", "replace").split()
    if not ids:
        return []
    inspected = run(["docker", "inspect", *ids], root, capture=True)
    if inspected.returncode != 0:
        return []
    try:
        data = json.loads((inspected.stdout or b"").decode("utf-8", "replace"))
    except json.JSONDecodeError:
        return []
    return data if isinstance(data, list) else []


def other_installation(inspected: list[dict], here: Path) -> str:
    """The folder this Compose project was started from, if that is not ``here`` and still exists.

    The project name decides which containers and database volume a command means. A
    copied ``.env`` can carry the live installation's name into a trial copy.
    """
    for item in inspected:
        labels = ((item.get("Config") or {}).get("Labels") or {}) if isinstance(item, dict) else {}
        folder = str(labels.get("com.docker.compose.project.working_dir") or "")
        try:
            if folder and Path(folder).is_dir() and not Path(folder).samefile(here):
                return folder
        except OSError:  # not ours to look into, so not ours
            return folder
    return ""


def database_volume(config: dict, root: Path) -> str:
    """The name of the volume PostgreSQL keeps its data in, if that volume exists already."""
    for volume in (_service_mounts(config, "postgres") or {}).values():
        declared = (config.get("volumes") or {}).get(str(volume.get("source") or "")) or {}
        name = str(declared.get("name") or "")
        if volume.get("type") == "volume" and name:
            if run(["docker", "volume", "inspect", name], root, capture=True).returncode == 0:
                return name
    return ""


def present_application_services(compose: list[str], root: Path) -> list[str]:
    """Application services this deployment actually defines.

    Deployment schemes differ in what they run, and a backup must not fail
    because a service it wanted to pause is not part of this installation.
    """
    result = run(compose + ["config", "--services"], root, capture=True)
    if result.returncode != 0:
        return list(APPLICATION_SERVICES)
    defined = set(result.stdout.decode("utf-8", "replace").split())
    return [service for service in APPLICATION_SERVICES if service in defined]


def schema_versions(compose: list[str], root: Path, env: dict[str, str]) -> dict[str, str]:
    """Read both migration ledgers straight from PostgreSQL."""
    user = env.get("POSTGRES_USER", "kicad_prism")
    database = env.get("POSTGRES_DB", "kicad_prism")
    query = (
        "SELECT "
        "COALESCE((SELECT max(version)::text FROM workspace.ws_schema_migrations), '0') "
        "|| ' ' || "
        "COALESCE((SELECT max(version)::text FROM catalog.catalog_schema_versions), '0')"
    )
    result = run(
        compose + ["exec", "-T", "postgres", "psql", "-U", user, "-d", database, "-tAc", query],
        root,
        capture=True,
    )
    if result.returncode != 0:
        return {}
    parts = result.stdout.decode("utf-8", "replace").strip().split()
    if len(parts) != 2:
        return {}
    return {"workspace_schema": parts[0], "catalog_schema": parts[1]}


def database_size(compose: list[str], root: Path, env: dict[str, str]) -> int:
    """Bytes the database takes, which a compressed dump stays below; 0 if unknown."""
    user = env.get("POSTGRES_USER", "kicad_prism")
    database = env.get("POSTGRES_DB", "kicad_prism")
    result = run(
        compose + ["exec", "-T", "postgres", "psql", "-U", user, "-d", database, "-tAc",
                   "SELECT pg_database_size(current_database())"],
        root,
        capture=True,
    )
    answer = (result.stdout or b"").decode("utf-8", "replace").strip()
    return int(answer) if result.returncode == 0 and answer.isdigit() else 0


def require_free_space(folder: Path, needed: int) -> None:
    """Prism may run from the same disk, so a backup must not be what fills it."""
    needed, free = needed + SPARE_BYTES, shutil.disk_usage(folder).free
    if free < needed:
        raise BackupError(
            f"{folder} has {free / 1e9:.1f} GB free and the backup may still need {needed / 1e9:.1f} GB. "
            "Use --output to write to another disk."
        )


def dump_database(compose: list[str], root: Path, env: dict[str, str], target: Path) -> None:
    user = env.get("POSTGRES_USER", "kicad_prism")
    database = env.get("POSTGRES_DB", "kicad_prism")
    with target.open("wb") as handle:
        result = subprocess.run(
            compose + ["exec", "-T", "postgres", "pg_dump", "-U", user, "-d", database, "-Fc"],
            cwd=root,
            stdout=handle,
            stderr=subprocess.PIPE,
            check=False,
        )
    if result.returncode != 0:
        raise BackupError(
            "pg_dump failed: " + result.stderr.decode("utf-8", "replace").strip()
        )
    if target.stat().st_size == 0:
        raise BackupError("pg_dump produced an empty file; refusing to call this a backup.")


def extract_all(handle: tarfile.TarFile, target: Path, members: list[tarfile.TarInfo] | None = None) -> None:
    """Extract with the member sanitising filter where the runtime has one.

    Python 3.14 rejects unfiltered extraction outright. Older runtimes have no
    ``filter`` argument at all, and operators run this on whatever host they
    have, so ask for the safe behaviour and fall back rather than refuse.
    """
    try:
        handle.extractall(target, members, filter="data")
    except TypeError:
        handle.extractall(target, members)


def _same_content(expected: BinaryIO, path: Path) -> bool:
    try:
        with path.open("rb") as found:
            while True:
                chunk = expected.read(1024 * 1024)
                if chunk != found.read(len(chunk) or 1):
                    return False
                if not chunk:
                    return True
    except FileNotFoundError:
        return False


def damaged_files(payload: Path, unpacked: Path) -> list[str]:
    """The files in ``unpacked`` that are not what ``payload`` holds."""
    intact: dict[str, bool] = {}
    links: dict[str, str] = {}
    with tarfile.open(payload, "r:gz") as handle:
        progress = Progress()
        for member in handle:
            if member.isfile():
                # A quick archive can hold a file twice; the last one was unpacked last.
                intact.pop(member.name, None)
                with handle.extractfile(member) as expected:
                    intact[member.name] = _same_content(expected, unpacked / member.name)
                progress.add(1, member.size)
            elif member.islnk():
                links[member.name] = member.linkname
    # Where README and readme are one file, the last one is what is there.
    last: dict[str, str] = {}
    for name in intact:
        last[unicodedata.normalize("NFC", name).casefold()] = name
    for name, is_intact in intact.items():
        other = last[unicodedata.normalize("NFC", name).casefold()]
        if not is_intact and other != name and (unpacked / name).exists() and (unpacked / name).samefile(unpacked / other):
            intact[name] = True
            tui.warn(f"{_shown(name)} and {_shown(other)} are one file on this disk; only the second was restored.")
    for name, target in links.items():
        if not intact.get(target, True):
            intact[name] = False
        elif not (unpacked / target).is_file():
            intact[name] = False
        else:
            with (unpacked / target).open("rb") as expected:
                intact[name] = _same_content(expected, unpacked / name)
    return sorted(name for name, is_intact in intact.items() if not is_intact)


def _shown(name: str) -> str:
    """A name that can be printed even when it is not valid UTF-8."""
    return name.encode("utf-8", "backslashreplace").decode("utf-8")


def unpack_checked(payload: Path, unpacked: Path) -> None:
    """Unpack ``payload`` and compare every file with it.

    The archive's checksums say nothing about what was written from it, and a host with
    bad memory does change a bit in one file of many. Such a file is written again.
    """
    with tarfile.open(payload, "r:gz") as handle:
        extract_all(handle, unpacked)
    damaged = damaged_files(payload, unpacked)
    for _attempt in range(3):
        if not damaged:
            return
        for name in damaged[:20]:
            tui.warn(f"{_shown(name)} is not what the archive holds; writing it again.")
        tui.info("That points at this host's memory or disk. Check both.")
        try:
            for name in damaged:
                with contextlib.suppress(FileNotFoundError):
                    os.chmod(unpacked / name, stat.S_IREAD | stat.S_IWRITE)  # Windows keeps read-only files
                    (unpacked / name).unlink()
            again = set(damaged)
            with tarfile.open(payload, "r:gz") as handle:
                extract_all(handle, unpacked, [member for member in handle if member.name in again])
        except OSError as error:
            raise BackupError(
                f"Could not write a damaged file again: {error}. Nothing was replaced, but the application is stopped."
            ) from error
        damaged = damaged_files(payload, unpacked)
    if damaged:
        raise BackupError(
            f"{len(damaged)} file(s) from {payload.name} keep coming out damaged, so nothing was replaced. "
            "The application is stopped. Check this host's memory and disk."
        )


def archive_directory(source: Path, target: Path) -> None:
    with tarfile.open(target, "w:gz", compresslevel=PAYLOAD_COMPRESSLEVEL) as archive:
        archive.add(source, arcname=".")


class Progress:
    """Says every half minute how far a long step is, one line each, so that it reads well in a log too."""

    def __init__(self, total: int = 0) -> None:
        self.total, self.files, self.bytes = total, 0, 0
        self.due = time.monotonic() + PROGRESS_SECONDS

    def add(self, files: int, size: int) -> None:
        self.files += files
        self.bytes += size
        if time.monotonic() < self.due:
            return
        self.due = time.monotonic() + PROGRESS_SECONDS
        of_total = f" of {self.total:,}" if self.total >= self.files else ""
        # Callers take an OSError for a file that cannot be read, not for a closed pipe.
        with contextlib.suppress(OSError):
            tui.hint(f"{time.strftime('%H:%M:%S')}  {self.files:,}{of_total} files, {self.bytes / 1e9:.1f} GB")


def refuse_moved_stores(config: dict) -> None:
    """``QUICK_STORES`` are the default places. A store that a setting moves elsewhere
    would be left out without a word, so refuse instead."""
    for service in APPLICATION_SERVICES:
        environment = ((config.get("services") or {}).get(service) or {}).get("environment") or {}
        for name, default in STORE_SETTINGS.items():
            value = str(environment.get(name) or "").strip().rstrip("/")
            if value and value != default:
                raise BackupError(f"{name} is set to {value}, which --quick does not cover. Use a full backup instead.")


def _still_listed(path: str) -> bool:
    """Whether a path that cannot be found is nevertheless there.

    Windows reports a path that is too long as missing, and so does any system a
    dangling link. Neither was removed by Prism.
    """
    parent, name = os.path.split(path)
    if not name:
        return False
    try:
        return name in os.listdir(parent)
    except FileNotFoundError:
        return _still_listed(parent)


def quick_files(projects: Path) -> Iterator[str]:
    """The path inside ``projects`` of each file in ``QUICK_STORES``."""

    def failed(error: OSError) -> None:
        if not isinstance(error, FileNotFoundError) or _still_listed(str(error.filename)):
            raise error

    for store in QUICK_STORES:
        if not os.path.lexists(projects / store):
            continue
        for folder, folders, names in os.walk(projects / store, onerror=failed):
            for name in folders:
                if os.path.islink(os.path.join(folder, name)):
                    raise BackupError(f"{os.path.join(folder, name)} is a symbolic link; take a full backup instead.")
            for name in names:
                relative = os.path.relpath(os.path.join(folder, name), projects).replace(os.sep, "/")
                if not name.endswith(PARTIAL_SUFFIX) and not is_regenerable(relative):
                    yield relative


def add_changed_files(archive: tarfile.TarFile, projects: Path, seen: dict[str, tuple[int, int]], spool: Path,
                      total: int = 0) -> int:
    """Add every file that is not in ``seen`` as it is now; return how many.

    Each file is read before its header is written, so one that grows or shrinks
    meanwhile cannot break the archive. It differs from ``seen`` afterwards, and
    the next pass adds it again: on extraction the last copy wins.
    """
    added, progress = 0, Progress(total)
    for relative in quick_files(projects):
        path = projects / relative
        with tempfile.SpooledTemporaryFile(max_size=SPOOL_BYTES, dir=spool) as content:
            try:
                found = os.stat(path)
                version = (found.st_size, found.st_mtime_ns)
                if seen.get(relative) == version:
                    continue
                with _open_shared(path) as source:
                    shutil.copyfileobj(source, content, 1024 * 1024)
            except FileNotFoundError:
                if _still_listed(str(path)):
                    raise
                continue  # Prism removed it
            info = tarfile.TarInfo(relative)
            info.size, info.mtime = content.tell(), found.st_mtime
            content.seek(0)
            archive.addfile(info, content)
        progress.add(1, info.size)
        added += 1
        if time.time() - found.st_mtime > SETTLED_SECONDS:
            seen[relative] = version
    return added


def repositories(projects: Path) -> list[str]:
    """The Git repositories in project storage: checkouts, and the ones Prism hosts."""
    found = [f".kicad-prism/git/{path.name}" for path in (projects / ".kicad-prism/git").glob("*.git")]
    for folder, folders, names in os.walk(projects):
        depth = len(Path(folder).relative_to(projects).parts)
        if ".git" in folders or ".git" in names:
            found.append(Path(folder).relative_to(projects).as_posix())
            folders.clear()
        elif depth >= 3:
            folders.clear()
        elif depth == 0 and ".kicad-prism" in folders:
            folders.remove(".kicad-prism")
    return sorted(found)


def capture_quick(projects: Path, staging: Path, dump: Callable[[], None]) -> None:
    """Copy the stores while Prism runs, so that the dump's files are all there.

    The files go first because they take longest, then the dump, then whatever was
    added in between. A file the dump lists existed before it, so the second pass
    has it; one added later is only surplus.
    """
    seen: dict[str, tuple[int, int]] = {}
    with tarfile.open(staging / QUICK_NAME, "w:gz", compresslevel=PAYLOAD_COMPRESSLEVEL) as archive:
        first = add_changed_files(archive, projects, seen, staging, sum(1 for _ in quick_files(projects)))
        dump()
        second = add_changed_files(archive, projects, seen, staging)
    tui.ok(QUICK_NAME, f"{first} files, then {second} new or changed since")


def add_missing_files(stores: Path, projects: Path, staging: Path) -> list[str]:
    """Put back what ``projects`` lacks. A file that is there stays as it is; return
    the ones whose size is not the archive's, for the operator to look at."""
    unpacked = staging / "stores"
    unpacked.mkdir()
    unpack_checked(stores, unpacked)
    # Not copytree: it would also give the live directories the unpacked ones' modes.
    differing = []
    for folder, _folders, names in os.walk(unpacked):
        target = projects / os.path.relpath(folder, unpacked)
        for name in names:
            target.mkdir(parents=True, exist_ok=True)
            source = os.path.join(folder, name)
            _put_missing(source, str(target / name))
            if os.path.getsize(source) != os.path.getsize(target / name):
                differing.append(os.path.relpath(source, unpacked).replace(os.sep, "/"))
    return sorted(differing)


def _open_shared(path: Path) -> BinaryIO:
    """Open for reading without getting in the way of a running Prism.

    Windows refuses to delete or rename an open file unless whoever opened it
    allowed that, and Python does not. Replacing one can fail even so, hence the
    advice to take backups at a quiet time there.
    """
    if os.name != "nt":
        return path.open("rb")
    import _winapi
    import msvcrt

    share_read_write_delete, open_existing, attribute_normal = 0x7, 3, 0x80

    def opener(name: str, _flags: int) -> int:
        try:
            handle = _winapi.CreateFile(
                name, _winapi.GENERIC_READ, share_read_write_delete, 0, open_existing, attribute_normal, 0
            )
        except OSError as error:
            error.filename = name  # which it leaves out
            raise
        return msvcrt.open_osfhandle(handle, os.O_RDONLY | os.O_BINARY | os.O_NOINHERIT)

    return open(path, "rb", opener=opener)


class _Hashed:
    """A reader that hashes what passes through it."""

    def __init__(self, source: BinaryIO) -> None:
        self.source, self.digest = source, hashlib.sha256()

    def read(self, size: int = -1) -> bytes:
        chunk = self.source.read(size)
        self.digest.update(chunk)
        return chunk


class ProjectCopy:
    """Project storage, copied into one spool file while Prism runs.

    Each pass reads only what changed since the one before. The last pass runs
    with Prism stopped and alone decides what is archived, so a file that was
    removed meanwhile, such as a Git lock, is not in the archive. Nothing is
    compressed until ``write``, after Prism is back.
    """

    def __init__(self, projects: Path, spool: Path) -> None:
        self.projects = projects
        self.staging = self._identity(spool.parent, os.lstat(spool.parent))
        self.spool = spool.open("w+b")
        self.spooled = 0
        # Member name -> version, tar header, place in the spool, SHA-256.
        self.copied: dict[str, tuple[tuple[int, ...], tarfile.TarInfo, int, str]] = {}
        self.members: list[tuple[tarfile.TarInfo, int, str]] = []
        self.unsettled: list[str] = []
        self.kept = 0  # bytes of the files the latest pass found
        self._headers = tarfile.open(fileobj=io.BytesIO(), mode="w")

    @staticmethod
    def _gone(error: OSError, path: Path) -> bool:
        return isinstance(error, FileNotFoundError) and not _still_listed(str(path))

    @staticmethod
    def _identity(path: Path, found: os.stat_result) -> tuple[int, int]:
        """Which folder this is, whatever it is called here. A junction is the folder it leads to."""
        if getattr(found, "st_reparse_tag", 0):
            found = os.stat(path)
        return found.st_dev, found.st_ino

    def _walk(self, final: bool) -> Iterator[tuple[str, os.stat_result]]:
        """Everything to archive, each folder before what is in it.

        Not ``os.walk``: whether that enters a Windows junction depends on the
        Python version, and one it skips would be archived empty.
        """
        pending: list[tuple[str, tuple[tuple[int, int], ...]]] = [(".", ())]
        while pending:
            name, parents = pending.pop()
            path = self.projects / name
            try:
                found = os.lstat(path)
                inside: list[str] = []
                if stat.S_ISDIR(found.st_mode):
                    identity = self._identity(path, found)
                    if identity == self.staging:
                        raise BackupError(f"{path} is where this backup is being written. Use --output to write it elsewhere.")
                    if identity in parents:
                        raise BackupError(f"{path} leads back to a folder it is in. Remove that link first.")
                    parents += (identity,)
                    inside = sorted(os.listdir(path), reverse=True)
            except OSError as error:
                if final and not self._gone(error, path):
                    raise
                continue
            yield name, found
            children = (f"{name}/{entry}" for entry in inside)
            pending += [(child, parents) for child in children if not is_regenerable(child)]

    def size(self) -> tuple[int, int]:
        """How many files there are, and their bytes."""
        sizes = [found.st_size for _, found in self._walk(False) if stat.S_ISREG(found.st_mode)]
        return len(sizes), sum(sizes)

    @staticmethod
    def _version(found: os.stat_result) -> tuple[int, ...]:
        # The change time and the file number catch a file swapped for another one
        # of the same size whose modification time was kept.
        return (found.st_size, found.st_mtime_ns, found.st_ctime_ns, found.st_ino, found.st_mode)

    def _header(self, name: str) -> tarfile.TarInfo | None:
        # Without this, tarfile records a second hard link to a file as a link to
        # the first, which the last pass may have dropped.
        self._headers.inodes.clear()
        return self._headers.gettarinfo(str(self.projects / name), arcname=name)

    def _spool(self, chunk: bytes) -> None:
        """Append ``chunk``; an empty one only makes sure that the rest is on the disk."""
        try:
            if chunk:
                self.spool.write(chunk)
                self.spooled += len(chunk)
            else:
                self.spool.flush()
        except OSError as error:
            # Not an OSError, which would pass for a file that cannot be read now.
            raise BackupError(f"Could not write to the staging folder: {error}") from error

    def _read(self, name: str) -> bool:
        """Copy one file; return whether it stayed the same meanwhile."""
        path = self.projects / name
        started = time.time()
        version = self._version(os.lstat(path))
        header = self._header(name)
        place = self.spooled
        digest = hashlib.sha256()
        with _open_shared(path) as source:
            while chunk := source.read(1024 * 1024):
                digest.update(chunk)
                self._spool(chunk)
        header.size = self.spooled - place
        # A date in the future is as settled as an old one: a rewrite sets it to now.
        settled = all(abs(started - changed / 1e9) > SETTLED_SECONDS for changed in version[1:3])
        self.copied[name] = (version if settled else (), header, place, digest.hexdigest())
        return self._version(os.lstat(path)) == version

    def update(self, *, final: bool = False, total: int = 0) -> int:
        """Copy every new or changed file; return how many."""
        self.members, self.unsettled, self.kept, count = [], [], 0, 0
        progress = Progress(total)
        for name, found in self._walk(final):
            try:
                if not stat.S_ISREG(found.st_mode):
                    header = self._header(name) if final else None
                    if header is not None:
                        self.members.append((header, 0, ""))
                    continue
                known = self.copied.get(name)
                if known is None or known[0] != self._version(found):
                    count += 1
                    if not self._read(name) and final and not self._read(name) and not self._read(name):
                        self.unsettled.append(name)
                self.kept += self.copied[name][1].size
                progress.add(1, self.copied[name][1].size)
                if final:
                    self.members.append(self.copied[name][1:])
            except OSError as error:
                # While Prism runs a file may be locked or half gone. The last
                # pass meets it again, and there only a removed one is no error.
                self.copied.pop(name, None)
                if final and not self._gone(error, self.projects / name):
                    raise
        self._spool(b"")
        return count

    def write(self, target: Path, checksums: Path) -> None:
        """Pack what the last pass found, and list each file's SHA-256 as ``sha256sum`` does."""
        with tarfile.open(target, "w:gz", compresslevel=PAYLOAD_COMPRESSLEVEL) as archive, checksums.open(
            "w", encoding="utf-8", errors="surrogateescape", newline="\n"
        ) as listing:
            progress = Progress(sum(1 for _, _, digest in self.members if digest))
            for header, place, digest in self.members:
                if not digest:
                    archive.addfile(header)
                    continue
                self.spool.seek(place)
                content = _Hashed(self.spool)
                archive.addfile(header, content)
                progress.add(1, header.size)
                if content.digest.hexdigest() != digest:
                    raise BackupError(
                        f"{header.name} came back from the staging folder different from what was written. "
                        "Check this host's memory and disk."
                    )
                escaped = header.name.replace("\\", "\\\\").replace("\n", "\\n").replace("\r", "\\r")
                listing.write(f"{'' if escaped == header.name else chr(92)}{digest}  {escaped}\n")

    def close(self) -> None:
        # It flushes, which fails again after the full disk that ended the copy.
        with contextlib.suppress(OSError):
            self.spool.close()


def staging_directory(near: Path, purpose: str) -> tempfile.TemporaryDirectory:
    """A scratch directory beside ``near``, on its filesystem, rather than in the
    system temp directory (often a small system drive, ``%TEMP%`` on Windows)."""
    near.mkdir(parents=True, exist_ok=True)
    return tempfile.TemporaryDirectory(dir=near, prefix=f".prism-{purpose}-")


def remove_tree(folder: Path, *, ignore_errors: bool = False) -> None:
    """Delete a folder. Windows refuses to delete read-only files, such as Git's objects."""

    def again(function: Callable, path: str, _error: object) -> None:
        try:
            os.chmod(path, stat.S_IWRITE)
            function(path)
        except OSError:
            if not ignore_errors:
                raise

    if os.name != "nt":
        shutil.rmtree(folder, ignore_errors=ignore_errors)
    elif sys.version_info >= (3, 12):
        shutil.rmtree(folder, onexc=again)
    else:
        shutil.rmtree(folder, onerror=again)


def previous_directory(destination: Path) -> Path:
    """Where ``swap_directory`` moves the live copy aside."""
    return destination.parent / f".{destination.name}.previous"


def kept_directory(destination: Path) -> Path:
    """Where ``keep_live_stores`` holds on to files until a restore has succeeded."""
    return destination.parent / f".{destination.name}.kept"


PARTIAL_SUFFIX = ".prism-partial"


def _put(source: str, target: str) -> str:
    """Link ``source`` at ``target``, or copy it; ``target`` is always whole or as it was."""
    if os.path.exists(target) and os.path.samefile(source, target):
        return target
    partial = target + PARTIAL_SUFFIX
    try:
        if os.path.lexists(partial):
            os.unlink(partial)
        try:
            os.link(source, partial)
        except OSError:  # a filesystem without hard links
            shutil.copy2(source, partial)
        os.replace(partial, target)
    except OSError:
        if os.path.lexists(partial):
            os.unlink(partial)
        raise
    return target


def _put_missing(source: str, target: str) -> str:
    return target if os.path.exists(target) else _put(source, target)


def keep_live_stores(incoming: Path, destination: Path) -> None:
    """Put the live ``MISSING_FROM_OLDER_ARCHIVES`` into an unpacked archive without them.

    An older archive would otherwise drop released files the database still
    lists. They are gathered in ``.kept`` first, which only a successful restore
    deletes: ``.incoming`` and ``.previous`` are both discarded by a retry, so
    neither may hold the only copy. ``.previous`` is read because a swap that was
    cut short leaves the live files there.
    """
    for store in MISSING_FROM_OLDER_ARCHIVES:
        if (incoming / store).exists():
            continue
        kept = kept_directory(destination) / store
        for source, target, put in (
            (destination / store, kept, _put),
            (previous_directory(destination) / store, kept, _put_missing),
            (kept, incoming / store, _put),
        ):
            if source.is_dir():
                shutil.copytree(
                    source, target, copy_function=put, dirs_exist_ok=True,
                    ignore=shutil.ignore_patterns("*" + PARTIAL_SUFFIX),
                )


def swap_directory(incoming: Path, destination: Path) -> None:
    """Put ``incoming`` at ``destination``, keeping the live copy until the swap succeeds.

    The live directory is moved aside rather than removed first, so a rename
    that fails leaves it exactly where it was and the incoming copy intact.
    """
    previous = previous_directory(destination)
    if previous.exists():
        remove_tree(previous)
    if destination.is_dir():
        destination.replace(previous)
    try:
        incoming.replace(destination)
    except OSError:
        if previous.exists():
            previous.replace(destination)
        raise
    if previous.exists():
        remove_tree(previous, ignore_errors=True)


# ---------------------------------------------------------------------------
# Commands
# ---------------------------------------------------------------------------


def capture_caddy_data(compose: list[str], root: Path, target: Path) -> None:
    with target.open("wb") as handle:
        result = subprocess.run(
            caddy_command(compose, "tar", "-czf", "-", "-C", CADDY_DATA_TARGET, "."),
            cwd=root,
            stdout=handle,
            stderr=subprocess.PIPE,
            check=False,
        )
    if result.returncode != 0 or target.stat().st_size == 0:
        raise BackupError(
            "Could not archive the Caddy data volume: "
            + result.stderr.decode("utf-8", "replace").strip()
        )


def archive_config(root: Path, members: list[str], target: Path) -> None:
    with tarfile.open(target, "w:gz", compresslevel=PAYLOAD_COMPRESSLEVEL) as archive:
        for relative in members:
            archive.add(root / relative, arcname=relative, recursive=False)


def create(args: argparse.Namespace) -> int:
    root: Path = args.root.resolve()
    env_file = env_file_for(root, args.env_file)
    files = compose_files(root, args.compose_file)
    compose = compose_command(root, files, env_file)
    env = read_env(root / env_file)

    created_at = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    output = (args.output or root / f"prism-backup-{created_at}.tar.gz").resolve()

    tui.banner("Prism backup", str(output.name))
    tui.info(f"Deployment  {root}")
    tui.info(f"Compose     {' '.join(files)}")
    tui.info(f"Environment {env_file}")
    tui.info(f"Staging     {output.parent}")
    tui.write()

    config = compose_config(compose, root)
    payloads = resolve_payloads(compose, root, config)
    for name, relative in payloads:
        if not (root / relative).is_dir():
            raise BackupError(f"{relative} ({name} storage) does not exist; refusing to write an incomplete backup.")
        tui.info(f"{name:<11} {relative}")
    quick = bool(getattr(args, "quick", False))
    projects = root / dict(payloads)["projects"]
    optional, skipped = resolve_optional_payloads(config, root, payloads)
    if quick:
        refuse_moved_stores(config)
        payloads, optional = [], []
        skipped = ["Quick: no project or hosted repositories, SSH keys, signing key or certificates."]
    for name, relative in optional:
        if (root / relative).is_dir():
            payloads.append((name, relative))
            tui.info(f"{name:<11} {relative}")
        else:
            skipped.append(f"{name}: {relative} does not exist; skipped")
    caddy = has_caddy_data(config) and not quick
    if not caddy and not quick:
        skipped.append("caddy data: no caddy service with a /data volume; skipped")
    config_members = config_files(root)
    for note in skipped:
        tui.hint(note)
    tui.write()

    containers, build = deployment_identity(inspect_containers(compose, root), env)
    if build:
        tui.info(
            f"Build       {build.get('PRISM_RELEASE', 'unknown')} "
            f"{build.get('PRISM_REVISION', '')[:12]}".rstrip()
        )
    else:
        tui.warn("Could not determine the running build; the manifest will not name it.")

    services = present_application_services(compose, root)
    stopped: list[str] = []
    if quick:
        tui.note("Prism keeps running")
    elif args.hot:
        tui.warn("Hot backup: the database and the files may not describe one moment.")
    elif not services:
        tui.warn("No application services found; capturing without pausing anything.")

    for name, relative in [] if quick else payloads:
        if any(folder.exists() and folder.samefile(root / relative) for folder in output.parents):
            raise BackupError(f"{output} is inside {relative} ({name} storage), which is being backed up. Write it elsewhere.")
    partial = output.with_name(output.name + ".partial")
    restart_failed = False
    with staging_directory(output.parent, "backup") as staging_name, contextlib.ExitStack() as cleanup:
        staging = Path(staging_name)

        def dump() -> None:
            tui.note("Dumping PostgreSQL")
            dump_database(compose, root, env, staging / DUMP_NAME)
            tui.ok(f"{DUMP_NAME}", f"{(staging / DUMP_NAME).stat().st_size / 1e6:.1f} MB")

        spool = staging / "projects.spool"
        copy = None if quick else ProjectCopy(projects, spool)
        if copy is not None:
            # Windows cannot remove the staging folder while the spool is open.
            cleanup.callback(copy.close)
            # The spool and the packed files; then, without the spool, the packed files
            # and the archive. The dump is there beside the archive's copy of it.
            dumps = 2 * database_size(compose, root, env)
            files, size = copy.size()
            require_free_space(output.parent, 2 * size + dumps)
        paused_at, all_stopped = 0.0, False
        try:
            tui.write()
            if quick:
                capture_quick(projects, staging, dump)
            else:
                if not args.hot and services:
                    tui.note("Copying project storage while Prism runs")
                # The first pass takes long enough for much to change; the second
                # leaves the pause only the last moments.
                tui.ok("first pass", f"{copy.update(total=files)} files")
                tui.ok("second pass", f"{copy.update()} new or changed")
                # Again: files read twice take their place twice, and Prism writes too.
                require_free_space(output.parent, copy.kept + dumps)
                if not args.hot and services:
                    tui.note("Stopping the application so the dump and the files agree")
                    tui.hint("PostgreSQL stays up. Use --hot to skip, without the guarantee.")
                    paused_at, stopped = time.monotonic(), services
                    if run(compose + ["stop", *services], root).returncode != 0:
                        raise BackupError("Could not stop the application services.")
                    all_stopped = True
                dump()
                tui.ok("last pass", f"{copy.update(final=True)} new or changed")
                for name, relative in payloads:
                    if name != "projects":
                        archive_directory(root / relative, staging / f"{name}.tar.gz")

            versions = schema_versions(compose, root, env)
        finally:
            if stopped:
                # Printing fails when the reader of a pipe is gone, as after Ctrl-C on
                # `... | tee`. Nothing may keep the start below from running.
                with contextlib.suppress(OSError):
                    tui.write()
                    tui.note("Restarting the application, please wait")
                if not all_stopped:
                    # After Ctrl-C Docker goes on stopping them. A start would find them
                    # still running, do nothing, and leave them to go down afterwards.
                    run(compose + ["stop", *stopped], root, capture=True, shielded=True)
                started = run(compose + ["start", *stopped], root, capture=True, shielded=True)
                if started.returncode != 0:
                    restart_failed = True
                    tui.write((started.stderr or b"").decode("utf-8", "replace").strip())
                    tui.fail(
                        "Could not restart the application services.",
                        "Inspect the service logs and start them by hand:",
                    )
                    tui.hint(f"{' '.join(compose)} start {' '.join(stopped)}")
                else:
                    tui.ok("Application started", f"stopped for {time.monotonic() - paused_at:.0f} s")
                tui.write()

        if copy is not None:
            require_free_space(output.parent, copy.kept + (staging / DUMP_NAME).stat().st_size)
            tui.note("Packing project storage")
            for name in copy.unsettled[:20]:
                tui.warn(f"{name} kept changing while it was read, so its copy may be half old and half new.")
            copy.write(staging / "projects.tar.gz", staging / FILE_LIST_NAME)
            copy.close()
            spool.unlink()
            for name, relative in payloads:
                tui.ok(f"{name}.tar.gz", f"{(staging / f'{name}.tar.gz').stat().st_size / 1e6:.1f} MB from {relative}")

        if versions:
            tui.ok(
                "schema ledgers",
                f"workspace {versions['workspace_schema']}, catalog {versions['catalog_schema']}",
            )
        else:
            tui.warn("Could not read the schema ledgers; the manifest will not pin them.")

        if caddy:
            capture_caddy_data(compose, root, staging / CADDY_DATA_NAME)
            tui.ok(CADDY_DATA_NAME, f"{(staging / CADDY_DATA_NAME).stat().st_size / 1e6:.1f} MB")
        if config_members:
            archive_config(root, config_members, staging / CONFIG_NAME)
            tui.ok(CONFIG_NAME, ", ".join(config_members))

        shutil.copy2(root / env_file, staging / "env")
        tui.ok("env", env_file)

        entries = {
            path.name: sha256_file(path)
            for path in sorted(staging.iterdir())
            if path.is_file()
        }
        extras: dict[str, object] = {}
        if caddy:
            extras["caddy_data"] = CADDY_DATA_NAME
        if quick:
            extras["repositories"] = repositories(projects)
        if config_members:
            extras["config"] = {"archive": CONFIG_NAME, "files": config_members}
        manifest = build_manifest(
            created_at=created_at,
            root=root,
            env=env,
            versions=versions,
            entries=entries,
            hot=bool(args.hot),
            quick=quick,
            payloads=payloads,
            containers=containers,
            build=build,
            extras=extras,
        )
        (staging / MANIFEST_NAME).write_text(
            json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8"
        )

        tui.note("Writing the archive")
        try:
            with tarfile.open(partial, "w:gz", compresslevel=ARCHIVE_COMPRESSLEVEL) as archive:
                for path in sorted(staging.iterdir()):
                    archive.add(path, arcname=path.name)
            partial.replace(output)
        finally:
            if partial.exists():
                partial.unlink()

    tui.write()
    tui.ok(f"Wrote {output}", f"{output.stat().st_size / 1e6:.1f} MB")
    if quick:
        tui.info("It restores over this installation only, and contains tokens. Keep the")
        tui.info("last full backup as well.")
    else:
        tui.info("Store it off this host, encrypted: it contains repositories, tokens")
        tui.info("and private keys.")
    tui.write()
    tui.hint(f"Check it now:  python3 scripts/prism_backup.py verify {output.name}")
    if restart_failed:
        tui.write()
        tui.fail("Backup written, but the application did not restart.")
        tui.info("The archive is complete. Inspect the service logs, then start")
        tui.info("the application again:")
        tui.hint(f"{' '.join(compose)} start {' '.join(stopped)}")
        return 1
    return 0


def load_manifest(archive: Path) -> dict:
    with tarfile.open(archive, "r:gz") as handle:
        member = handle.extractfile(MANIFEST_NAME)
        if member is None:
            raise BackupError(f"{archive} has no {MANIFEST_NAME}; it is not a Prism backup.")
        return json.loads(member.read().decode("utf-8"))


def checksum_problems(manifest: dict, staging: Path) -> list[tuple[str, str]]:
    """Compare an extracted archive against the checksums its manifest records.

    Shared with restore, which must run this before it replaces anything: the
    manifest lives in its own member, so it stays readable even when a payload
    beside it was truncated in transit.
    """
    problems: list[tuple[str, str]] = []
    for name, expected in sorted((manifest.get("checksums") or {}).items()):
        path = staging / name
        if not path.is_file():
            problems.append((name, "missing from the archive"))
        elif sha256_file(path) != expected:
            problems.append((name, "checksum does not match the manifest"))
    return problems


class _GzipCheck:
    """Unpacks a gzip member as it goes by and compares it with the checksum gzip recorded while packing.

    The manifest's checksums are taken from the finished payload, so they match one that a host with bad memory
    packed wrongly. Python's ``tarfile`` stops at the last member and never reads gzip's own checksum.
    """

    def __init__(self) -> None:
        self._stream = zlib.decompressobj(wbits=31)
        self.problem = ""

    def update(self, chunk: bytes) -> None:
        while chunk and not self.problem and not self._stream.eof:
            self._unpack(chunk)
            chunk = self._stream.unconsumed_tail

    def _unpack(self, chunk: bytes) -> bytes:
        try:
            return self._stream.decompress(chunk, 16 * 1024 * 1024)
        except zlib.error:
            self.problem = "damaged when it was packed; check this host's memory and take a new backup"
            return b""

    def finish(self) -> str:
        # What the size limit held back when the last chunk went in.
        while not self.problem and not self._stream.eof and self._unpack(b""):
            pass
        if not self.problem and not self._stream.eof:
            self.problem = "ends too early"
        return self.problem


def archive_checksum_problems(manifest: dict, archive: Path) -> tuple[list[tuple[str, str]], dict[str, int]]:
    """Hash each member straight out of the archive, without unpacking it.

    Returns the problems and each member's size. Verify needs no scratch
    space this way, which matters when the archive is most of a disk.
    """
    expected = manifest.get("checksums") or {}
    sizes: dict[str, int] = {}
    actual: dict[str, str] = {}
    damaged: dict[str, str] = {}
    with tarfile.open(archive, "r:gz") as handle:
        for member in handle:
            if member.name not in expected or not member.isfile():
                continue
            stream = handle.extractfile(member)
            if stream is None:
                continue
            digest = hashlib.sha256()
            packed = _GzipCheck() if member.name.endswith(".gz") else None
            for chunk in iter(lambda s=stream: s.read(1024 * 1024), b""):
                digest.update(chunk)
                if packed:
                    packed.update(chunk)
            actual[member.name] = digest.hexdigest()
            if packed and packed.finish():
                damaged[member.name] = packed.problem
            sizes[member.name] = member.size
    problems: list[tuple[str, str]] = []
    for name, value in sorted(expected.items()):
        if name not in actual:
            problems.append((name, "missing from the archive"))
        elif actual[name] != value:
            problems.append((name, "checksum does not match the manifest"))
        elif name in damaged:
            problems.append((name, damaged[name]))
    return problems, sizes


def verify(args: argparse.Namespace) -> int:
    archive: Path = args.archive.resolve()
    manifest = load_manifest(archive)
    build = manifest.get("build") or {}

    tui.banner("Verify backup", archive.name)
    rows = [
        ("Created", manifest.get("created_at", "unknown")),
        ("Source", manifest.get("source", "unknown")),
        ("Database", manifest.get("postgres", {}).get("database", "unknown")),
        ("Consistency", "quick (Prism's own files only)" if manifest.get("quick")
         else "hot (services running)" if manifest.get("hot") else "quiesced"),
    ]
    if build:
        rows.append(("Release", build.get("PRISM_RELEASE", "unknown")))
        rows.append(("Revision", build.get("PRISM_REVISION", "unknown")))
    tui.panel("Archive", rows)

    problems_list, sizes = archive_checksum_problems(manifest, archive)
    problems = dict(problems_list)
    failures = len(problems)
    for name in sorted((manifest.get("checksums") or {})):
        if name in problems:
            tui.fail(name, problems[name])
        else:
            tui.ok(name, f"{sizes.get(name, 0) / 1e6:.1f} MB")

    tui.write()
    if failures:
        tui.fail(f"{failures} problem(s). Do not rely on this archive.")
        return 1
    tui.ok("Archive is intact")
    if manifest.get("hot"):
        tui.warn("Taken hot, so the database and files may disagree at the margins.")
    return 0


def restore_config(staging: Path, root: Path) -> list[str]:
    """Write the archived configuration files over the deployment's, one file at a time."""
    restored: list[str] = []
    unpacked = staging / "config"
    unpacked.mkdir()
    with tarfile.open(staging / CONFIG_NAME, "r:gz") as handle:
        extract_all(handle, unpacked)
    for source in sorted(path for path in unpacked.rglob("*") if path.is_file()):
        relative = source.relative_to(unpacked)
        destination = root / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        incoming = destination.with_name(destination.name + ".incoming")
        shutil.copy2(source, incoming)
        incoming.replace(destination)
        restored.append(relative.as_posix())
    return restored


def restore(args: argparse.Namespace) -> int:
    root: Path = args.root.resolve()
    archive: Path = args.archive.resolve()
    env_file = env_file_for(root, args.env_file)
    files = compose_files(root, args.compose_file)
    compose = compose_command(root, files, env_file)
    env = read_env(root / env_file)
    manifest = load_manifest(archive)
    # Where the live services keep their data, from the same Compose
    # configuration they run with. Resolved before anything is confirmed so
    # an unsupported layout stops the restore while nothing has changed.
    config = compose_config(compose, root)
    payloads = resolve_payloads(compose, root, config)
    containers = inspect_containers(compose, root)
    # Compose records the folder of the first Compose file.
    other = "" if getattr(args, "moved", False) else other_installation(containers, (root / files[0]).parent)
    if other:
        raise BackupError(
            f"The Compose project `{config.get('name', '')}` is the installation in {other}. Restoring here would "
            "replace its database. Nothing was changed. For a separate copy, give this one a project name of its own "
            "and remove COMPOSE_PROJECT_NAME from its environment file. If that installation was moved here, add --moved."
        )
    quick = bool(manifest.get("quick"))
    projects = root / dict(payloads)["projects"]
    absent: list[str] = []
    if quick:
        refuse_moved_stores(config)
        expected = (manifest.get("extras") or {}).get("repositories") or []
        absent = sorted(set(expected) - set(repositories(projects)))
        if not (projects / ".kicad-prism").is_dir() or (expected and len(absent) == len(expected)):
            raise BackupError(
                "A quick archive has no project repositories and restores only over the installation "
                f"it came from, but {projects} holds none of them. Restore a full backup first."
            )
    required = {name for name, _ in payloads}
    archived = set(manifest.get("checksums") or {})
    optional, skipped = resolve_optional_payloads(config, root, payloads)
    for name, relative in optional:
        if f"{name}.tar.gz" in archived:
            payloads.append((name, relative))
        else:
            skipped.append(f"{name}: not in this archive; {relative} is left as it is")
    restore_caddy = CADDY_DATA_NAME in archived and has_caddy_data(config)
    if CADDY_DATA_NAME in archived and not restore_caddy:
        skipped.append("caddy data: this deployment has no caddy service with a /data volume")
    restore_settings = CONFIG_NAME in archived and bool(getattr(args, "with_config", False))
    if CONFIG_NAME in archived and not restore_settings:
        skipped.append(f"configuration: kept as it is (archived in {CONFIG_NAME}; --with-config restores it)")

    tui.banner("Restore backup", archive.name)
    tui.info(f"Into        {root}")
    tui.info(f"Project     {config.get('name', 'unknown')}")
    tui.info(f"Taken       {manifest.get('created_at', 'unknown')}")
    if quick:
        payloads, skipped = [], [note for note in skipped if note.startswith("configuration")]
        tui.info(f"projects    only files missing from {projects.relative_to(root)}; nothing there is replaced")
        for name in absent:
            tui.warn(f"{name} is gone since the backup, which does not hold it.")
    for name, relative in payloads:
        tui.info(f"{name:<11} {relative}")
    if restore_caddy:
        tui.info("caddy data  the caddy service's /data volume")
    if restore_settings:
        tui.info(f"config      {', '.join((manifest.get('extras') or {}).get('config', {}).get('files', [])) or CONFIG_NAME}")
    for note in skipped:
        tui.hint(note)
    tui.write()

    # Before PostgreSQL starts, which creates the volume.
    volume = "" if containers else database_volume(config, root)

    # Start PostgreSQL and wait until its healthcheck reports ready before
    # reading the ledgers. Asking a stopped or still-booting server and then
    # treating the silence as agreement disabled this check in the one case
    # that most needs it: restoring onto a fresh host.
    if run(compose + ["up", "-d", "--wait", "postgres"], root).returncode != 0:
        tui.fail(
            "Could not start PostgreSQL or it did not become healthy.",
            "Nothing was changed.",
        )
        tui.info("Inspect the PostgreSQL container logs, then retry the restore.")
        return 1
    current = schema_versions(compose, root, env)
    problems = compare_versions(manifest, current)
    if problems:
        for problem in problems:
            tui.fail(problem)
        tui.write()
        tui.info("Restore this archive with the release that produced it.")
        return 1
    if not current:
        tui.warn("Could not read this deployment's schema ledgers.")
        tui.info("The check that refuses an archive newer than this build did not")
        tui.info("run. On an empty database that is expected; otherwise stop and")
        tui.info("find out why before continuing.")
        tui.write()

    if quick:
        tui.warn("This replaces the database. Everything entered since the backup is discarded.")
    else:
        tui.warn("This replaces the database and the storage listed above in place.")
        tui.info("Everything currently in this deployment is discarded.")
    if volume:
        tui.warn(f"There is a database already, in the volume {volume}, but no container that says whose.")
        tui.info("Go on only if it belongs to this installation and not to one in another folder.")
    tui.write()
    if not args.yes and not tui.confirm("Proceed?", default=False):
        tui.warn("Cancelled. Nothing changed.")
        return 130

    # Unpacked inside the deployment, on the filesystem the data is swapped
    # into, rather than in a system temp directory that may not have room.
    with staging_directory(root, "restore") as staging_name:
        staging = Path(staging_name)
        with tarfile.open(archive, "r:gz") as handle:
            extract_all(handle, staging)

        # Nothing in the deployment is touched until the archive has proved it
        # can replace what it is about to remove. A truncated payload used to
        # be discovered after rmtree had already deleted the live copy.
        tui.write()
        tui.note("Checking the archive")
        damage = checksum_problems(manifest, staging)
        if damage:
            for name, reason in damage:
                tui.fail(name, reason)
            tui.write()
            tui.fail("Archive is damaged. Nothing was changed.")
            return 1
        tui.ok("archive is intact")

        # Nothing destructive happens while the application can still write.
        # A stop that fails leaves writers alive, so the restore ends here with
        # the deployment exactly as it was.
        tui.write()
        tui.note("Stopping the application")
        services = present_application_services(compose, root)
        if restore_caddy:
            # Caddy writes its volume while it runs.
            services.append(CADDY_SERVICE)
        if services and run(compose + ["stop", *services], root).returncode != 0:
            tui.fail("Could not stop the application services. Nothing was changed.")
            return 1

        # Unpack beside each destination first, so a failure here leaves the
        # live directory untouched, and swap only once the database is in.
        incoming: list[tuple[Path, Path, str]] = []
        if quick:
            try:
                differing = add_missing_files(staging / QUICK_NAME, projects, staging)
            except OSError as error:
                raise BackupError(
                    f"Could not put the missing files back: {error}. The database was not changed, "
                    "but the application is stopped."
                ) from error
            if differing:
                tui.warn(f"{len(differing)} file(s) differ in size from the backup and were kept as they are:")
                for name in differing[:20]:
                    tui.hint(name)
                tui.info(f"If one is damaged, take the backup's copy out of {QUICK_NAME} in the archive.")
        for name, relative in payloads:
            payload = staging / f"{name}.tar.gz"
            if not payload.is_file():
                if name not in required:
                    continue
                raise BackupError(f"The archive has no {name} payload; refusing a partial restore.")
            destination = root / relative
            unpacked = destination.parent / f".{destination.name}.incoming"
            if unpacked.exists():
                remove_tree(unpacked)
            unpacked.mkdir(parents=True, exist_ok=True)
            tui.note(f"Unpacking and checking {name}")
            unpack_checked(payload, unpacked)
            if name == "projects":
                try:
                    keep_live_stores(unpacked, destination)
                except OSError as error:
                    raise BackupError(
                        f"Could not keep the files in {relative} that this archive lacks: {error}. "
                        "Nothing was replaced, but the application is stopped."
                    ) from error
            incoming.append((destination, unpacked, relative))

        # Stage 1: the database, as one transaction. Without
        # --single-transaction a restore keeps going past a failed object and
        # leaves a database that is neither the old one nor the archive's;
        # with it, the first error rolls everything back and the live
        # database is exactly what it was.
        user = env.get("POSTGRES_USER", "kicad_prism")
        database = env.get("POSTGRES_DB", "kicad_prism")
        tui.note("Restoring PostgreSQL")
        with (staging / DUMP_NAME).open("rb") as handle:
            result = subprocess.run(
                compose
                + ["exec", "-T", "-e", "PGOPTIONS=-c client_min_messages=warning", "postgres",
                   "sh", "-ec", RESTORE_SCRIPT, "restore", user, database, DROP_SCHEMAS_QUERY],
                cwd=root,
                stdin=handle,
                check=False,
            )
        if result.returncode != 0:
            for _, unpacked, _ in incoming:
                remove_tree(unpacked, ignore_errors=True)
            tui.fail("pg_restore reported errors.", "Inspect the output above before starting.")
            tui.write()
            tui.info("The restore ran as one transaction and was rolled back, so the")
            tui.info("database, project storage and SSH keys are as they were before.")
            if quick:
                tui.info("Missing files were put back, which does no harm.")
            return result.returncode
        tui.ok("database restored")

        # Stage 2: swap the files in. The database is already the archive's,
        # so a failure here is reported as a half-applied restore, and the
        # unpacked payloads that did not get swapped are left in place to
        # finish by hand rather than deleted.
        swapped: list[str] = []
        try:
            for destination, unpacked, relative in incoming:
                swap_directory(unpacked, destination)
                swapped.append(relative)
                tui.ok(relative)
        except OSError as error:
            tui.fail("Could not replace project storage.", str(error))
            tui.write()
            tui.info("The database holds the archive's content. Replaced so far:")
            for relative in swapped:
                tui.ok(relative)
            for _destination, unpacked, relative in incoming:
                if relative not in swapped:
                    tui.warn(f"{relative} not replaced; the archive's copy is at {unpacked}")
            tui.info("Move each remaining .incoming directory over its destination,")
            tui.info("then start the application.")
            return 1
        for destination, _unpacked, _relative in incoming:
            remove_tree(kept_directory(destination), ignore_errors=True)

        # Stage 3: Caddy's certificates and the deployment configuration.
        # Both are rebuildable by hand, so a failure here is reported with the
        # data already in place rather than undone.
        if restore_caddy:
            with (staging / CADDY_DATA_NAME).open("rb") as handle:
                result = subprocess.run(
                    caddy_command(compose, "sh", "-ec", CADDY_RESTORE_SCRIPT),
                    cwd=root,
                    stdin=handle,
                    check=False,
                )
            if result.returncode != 0:
                tui.fail("Could not restore the Caddy data volume.", "Database and storage were restored.")
                tui.info(f"Caddy reissues certificates on start, or load {CADDY_DATA_NAME} by hand.")
                return 1
            tui.ok("caddy data")
        if restore_settings:
            for relative in restore_config(staging, root):
                tui.ok(relative)

    tui.write()
    tui.note("Starting the application")
    tui.info("Schema migrations run at startup; watch the backend log.")
    if run(compose + ["up", "-d", "--wait"], root).returncode != 0:
        # The data is restored; only the startup afterwards failed. Say so
        # rather than reporting success, and do not undo the restore: the
        # archive's content is now the deployment's content.
        tui.write()
        tui.fail("Restored, but the application did not start healthy.")
        tui.info("The database, project storage and SSH keys now hold the archive's")
        tui.info("content. Inspect the service logs, then start the application again:")
        tui.hint(f"{' '.join(compose)} up -d --wait")
        return 1
    tui.write()
    tui.ok("Restore complete")
    tui.info("Verify: login, a project, the catalog, and one 3D view.")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="prism-backup", description=__doc__)
    parser.add_argument("--root", type=Path, default=Path.cwd(), help="deployment directory")
    parser.add_argument("--env-file", help="environment file, relative to --root")
    parser.add_argument("--compose-file", action="append", help="repeatable, relative to --root")
    sub = parser.add_subparsers(dest="command", required=True)

    creator = sub.add_parser("create", help="write a backup archive")
    creator.add_argument("--output", type=Path, help="archive path")
    pace = creator.add_mutually_exclusive_group()
    pace.add_argument(
        "--quick",
        action="store_true",
        help="before an upgrade: the database and Prism's own files, without stopping it",
    )
    pace.add_argument(
        "--hot",
        action="store_true",
        help="do not stop the application first (faster, no consistency guarantee)",
    )
    creator.set_defaults(handler=create)

    verifier = sub.add_parser("verify", help="check an archive against its manifest")
    verifier.add_argument("archive", type=Path)
    verifier.set_defaults(handler=verify)

    restorer = sub.add_parser("restore", help="restore an archive into this deployment")
    restorer.add_argument("archive", type=Path)
    restorer.add_argument("--yes", action="store_true", help="do not ask for confirmation")
    restorer.add_argument(
        "--with-config",
        action="store_true",
        help="also write the archived generated/ files and sites/ over this deployment's",
    )
    restorer.add_argument(
        "--moved",
        action="store_true",
        help="this installation ran from another folder before, which is still there",
    )
    restorer.set_defaults(handler=restore)

    args = parser.parse_args(argv)
    try:
        return int(args.handler(args))
    except (BackupError, OSError) as error:
        # A restore reports the failures it can explain itself; for any other the
        # traceback says how far it got.
        if isinstance(error, OSError) and args.command == "restore":
            raise
        tui.write()
        tui.fail(str(error))
        return 1
    except tui.Abort:
        tui.write()
        tui.warn("Cancelled.")
        return 130


if __name__ == "__main__":
    sys.exit(main())
