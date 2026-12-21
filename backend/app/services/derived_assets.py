"""
Storage for assets Prism generates about a project.

Prism renders board thumbnails itself. Those renders used to be written into
``<checkout>/assets/thumbnail/``, inside the user's own Git working tree. That
left every checkout permanently dirty, meant ``git pull`` could refuse to fast
forward once upstream touched the same path, and put Prism's output in the way
of anyone running ``git add -A`` in the repository. For a tool whose whole
premise is that Git stays the source of truth, writing into the source of truth
is the one thing it must not do.

Generated assets therefore live outside every checkout, under the Prism data
directory, keyed by the project's location on disk. The checkout stays exactly
as Git left it.
"""

from __future__ import annotations

import fcntl
import hashlib
import io
import json
import logging
import os
import re
import shutil
import stat
import tempfile
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator, Optional

from app.core import errors
from app.core.config import settings

logger = logging.getLogger(__name__)

# Thumbnails Prism wrote into checkouts before generated assets were moved out.
# Matched so they can be cleaned up, never so they can be reused.
_LEGACY_THUMBNAIL_PATTERNS = ("thumbnail.*.webp", "thumbnail.png")
_GENERATED_THUMBNAIL_RE = re.compile(r"^thumbnail\.[0-9a-f]{8,}\.webp$")

THUMBNAIL_MEDIA_TYPE = "image/webp"


def derived_root() -> Path:
    """Root of the Prism-owned derived asset tree."""
    return Path(settings.KICAD_PROJECTS_ROOT) / ".kicad-prism" / "derived"


def _has_sibling_project(project_path: Path, anchor: str) -> bool:
    """Whether another KiCad project shares this directory with ``anchor``.

    KiCad permits it, and Prism imports each `.kicad_pro` as its own project,
    so the directory alone no longer identifies one.
    """
    stem = Path(anchor).stem.strip().casefold()
    if not stem:
        return False
    try:
        stems = {item.stem.casefold() for item in project_path.glob("*.kicad_pro")}
    except OSError:
        return False
    return any(other != stem for other in stems)


def _project_key(project_path: str | Path, anchor: Optional[str] = None) -> str:
    """Stable directory name for a project checkout.

    Keyed by resolved path rather than project id because assets are generated
    during import, before the project row exists.

    The anchor is always part of the key when there is one. Deciding it by
    whether a sibling happens to exist made a project's identity depend on its
    neighbours: adding a second `.kicad_pro` moved the key and made an
    uploaded thumbnail unreachable, and removing one orphaned what had been
    stored under the anchor. Thumbnails written before anchors existed are
    reached through `_legacy_key` instead, and adopted on first use.
    """
    resolved = Path(project_path).resolve()
    key = str(resolved)
    if anchor:
        key = f"{key}\0{Path(anchor).name}"
    return hashlib.sha256(key.encode("utf-8")).hexdigest()[:32]


def _legacy_key(project_path: str | Path) -> str:
    """The pre-anchor key: the checkout path and nothing else."""
    return hashlib.sha256(
        str(Path(project_path).resolve()).encode("utf-8")
    ).hexdigest()[:32]


def _adopt_legacy_store(project_path: str | Path, anchor: Optional[str]) -> None:
    """Move a pre-anchor thumbnail directory onto its project's anchored key.

    Everything already on disk was stored under the bare checkout path. A lone
    project has to keep finding it or every existing thumbnail -- uploads
    included -- disappears on upgrade. Moving rather than reading through means
    it is adopted once and permanently, so a sibling appearing later cannot
    strand it again.

    Nothing is adopted when the directory holds more than one project: the
    bare-path thumbnail could belong to either, and handing the same image to
    both is the confusion this anchoring exists to end.
    """
    if not anchor:
        return
    resolved = Path(project_path).resolve()
    root = derived_root() / "thumbnails"
    anchored = root / _project_key(resolved, anchor)
    if anchored.exists():
        return
    legacy = root / _legacy_key(resolved)
    if not legacy.is_dir():
        return
    if _has_sibling_project(resolved, anchor):
        return
    try:
        anchored.parent.mkdir(parents=True, exist_ok=True)
        legacy.rename(anchored)
    except OSError as error:
        # A failed adoption must not fail the read that triggered it; the
        # project simply renders a fresh thumbnail.
        logger.warning("Could not adopt legacy thumbnail store: %s", error)


def thumbnail_dir(project_path: str | Path, anchor: Optional[str] = None) -> Path:
    _adopt_legacy_store(project_path, anchor)
    return derived_root() / "thumbnails" / _project_key(project_path, anchor)


# A render and an uploaded image are stored side by side under distinct
# prefixes, so replacing one never disturbs the other. That is what lets a user
# drop their upload and get the render back without waiting for kicad-cli.
_PREFIXES = {"generated": "thumbnail", "custom": "custom"}


def _prefix(kind: str) -> str:
    try:
        return _PREFIXES[kind]
    except KeyError:
        raise ValueError(f"Unknown thumbnail kind: {kind}") from None


def store_thumbnail(
    project_path: str | Path,
    source: Path,
    *,
    kind: str = "generated",
    anchor: Optional[str] = None,
) -> tuple[Path, str, int]:
    """Move ``source`` into the derived store, returning (path, digest, size).

    Replaces any thumbnail of the same kind already held for this project, so
    each kind keeps at most one file and stale digests cannot be served.
    """
    prefix = _prefix(kind)
    encoded = source.read_bytes()
    digest = hashlib.sha256(encoded).hexdigest()
    directory = thumbnail_dir(project_path, anchor)
    directory.mkdir(parents=True, exist_ok=True)
    target = directory / f"{prefix}.{digest[:16]}.webp"
    source.replace(target)
    # Render/encode staging files are created with NamedTemporaryFile and are
    # therefore mode 0600 on Linux.  ``replace`` preserves that mode, but the
    # generated asset is served by nginx (a different uid from the worker), so
    # a successfully rendered thumbnail otherwise becomes unreadable at the
    # final hand-off.  The derived store contains public workspace thumbnails,
    # not credentials; make the completed artifact readable by its serving
    # process while keeping it non-executable and owner-writable only.
    target.chmod(0o644)
    for stale in directory.glob(f"{prefix}.*.webp"):
        if stale != target:
            stale.unlink(missing_ok=True)
    return target, digest, target.stat().st_size


def resolve_thumbnail_file(
    project_path: str | Path,
    filename: str,
    *,
    kind: str = "generated",
    anchor: Optional[str] = None,
) -> Optional[Path]:
    """Resolve a known thumbnail filename directly without directory globs.

    Falls back to ``find_thumbnail`` when the direct file is missing (for
    example, if a legacy store still needs adoption or the filename was
    rewritten).
    """
    prefix = _prefix(kind)
    candidate_name = Path(filename).name
    if candidate_name == filename and candidate_name.startswith(f"{prefix}.") and candidate_name.endswith(".webp"):
        direct = derived_root() / "thumbnails" / _project_key(project_path, anchor) / candidate_name
        if direct.is_file():
            return direct
    return find_thumbnail(project_path, kind=kind, anchor=anchor)


def find_thumbnail(
    project_path: str | Path,
    *,
    kind: str = "generated",
    anchor: Optional[str] = None,
) -> Optional[Path]:
    """Return the stored thumbnail of ``kind``, if there is one."""
    prefix = _prefix(kind)
    directory = thumbnail_dir(project_path, anchor)
    if not directory.is_dir():
        return None
    for candidate in sorted(directory.glob(f"{prefix}.*.webp")):
        if candidate.is_file():
            return candidate
    return None


def discard_thumbnail(
    project_path: str | Path, *, kind: str, anchor: Optional[str] = None
) -> bool:
    """Drop the stored thumbnail of ``kind``. Returns whether one was removed."""
    prefix = _prefix(kind)
    directory = thumbnail_dir(project_path, anchor)
    if not directory.is_dir():
        return False
    removed = False
    for candidate in directory.glob(f"{prefix}.*.webp"):
        candidate.unlink(missing_ok=True)
        removed = True
    return removed


#: Bounds on an uploaded image. The byte cap keeps a large upload from being
#: read into memory at all; the pixel cap stops a small, highly compressed file
#: from expanding into gigabytes once decoded.
MAX_UPLOAD_BYTES = 12 * 1024 * 1024
MAX_UPLOAD_PIXELS = 64_000_000
THUMBNAIL_BOX = (640, 480)


class ThumbnailImageError(errors.BadRequest, ValueError):
    """An uploaded file could not be used as a thumbnail (400)."""


def store_uploaded_thumbnail(
    project_path: str | Path, data: bytes, *, anchor: Optional[str] = None
) -> tuple[Path, str, int]:
    """Normalise an uploaded image and store it as the project's custom thumbnail.

    The upload is decoded and re-encoded rather than stored as received. Prism
    serves thumbnails back to every member of the workspace, and handing back
    bytes a user supplied means serving whatever else was hidden in them — a
    polyglot file that a browser sniffs as HTML, or metadata the uploader did
    not mean to publish. Re-encoding produces a file whose only content is the
    pixels, in the one format the rest of the pipeline already emits.
    """
    from PIL import Image, UnidentifiedImageError

    if not data:
        raise ThumbnailImageError("The uploaded file is empty.")
    if len(data) > MAX_UPLOAD_BYTES:
        raise ThumbnailImageError(
            f"The image is larger than {MAX_UPLOAD_BYTES // (1024 * 1024)} MB."
        )

    directory = thumbnail_dir(project_path, anchor)
    directory.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        dir=directory, prefix=".thumbnail-upload-", suffix=".webp", delete=False
    ) as handle:
        encoded_path = Path(handle.name)

    try:
        with Image.open(io.BytesIO(data)) as image:
            width, height = image.size
            if width * height > MAX_UPLOAD_PIXELS:
                raise ThumbnailImageError("The image has too many pixels to process.")
            # Flatten to RGB: WebP has no palette mode, and an alpha channel
            # would show as black once the card draws it over a light surface.
            if image.mode in ("RGBA", "LA", "P"):
                converted = image.convert("RGBA")
                flattened = Image.new("RGB", converted.size, (255, 255, 255))
                flattened.paste(converted, mask=converted.split()[-1])
                image = flattened
            elif image.mode != "RGB":
                image = image.convert("RGB")
            image.thumbnail(THUMBNAIL_BOX, Image.Resampling.LANCZOS)
            for quality in (82, 72, 62):
                image.save(encoded_path, format="WEBP", quality=quality, method=6)
                if encoded_path.stat().st_size <= 250 * 1024:
                    break
        return store_thumbnail(
            project_path, encoded_path, kind="custom", anchor=anchor
        )
    except UnidentifiedImageError as error:
        raise ThumbnailImageError("That file is not an image Prism can read.") from error
    except OSError as error:  # truncated or otherwise undecodable image data
        raise ThumbnailImageError("That image could not be decoded.") from error
    finally:
        encoded_path.unlink(missing_ok=True)


# -- renders -----------------------------------------------------------------
#
# A render is a PNG an agent asked for, keyed by the hash of its normalised
# request (``design_render``). It sits beside thumbnails but in its own tree:
# a render is immutable once written, and there are up to ``RENDER_BUDGET`` of
# them per project rather than one thumbnail. The record that describes it is
# a JSON file next to the PNG, written atomically, so a reader never observes
# half a render.

RENDER_BUDGET = 100


def render_dir(project_path: str | Path, anchor: Optional[str] = None) -> Path:
    """The directory holding one project's renders."""

    return derived_root() / "renders" / _project_key(project_path, anchor)


def render_paths(
    project_path: str | Path,
    render_id: str,
    anchor: Optional[str] = None,
) -> tuple[Path, Path]:
    """``(png, record)`` paths for one render id; nothing is created."""

    directory = render_dir(project_path, anchor)
    return directory / f"{render_id}.png", directory / f"{render_id}.json"


def _write_atomic(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(f".{path.name}.tmp")
    with open(temporary, "wb") as handle:
        handle.write(data)
        handle.flush()
    temporary.replace(path)


def store_render(
    project_path: str | Path,
    render_id: str,
    png: bytes,
    record: dict,
    *,
    anchor: Optional[str] = None,
) -> tuple[Path, int]:
    """Store one finished render: its PNG and its JSON record."""

    png_path, record_path = render_paths(project_path, render_id, anchor)
    _write_atomic(png_path, png)
    png_path.chmod(0o644)
    payload = json.dumps(record, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    _write_atomic(record_path, payload)
    return png_path, len(png)


def write_render_record(
    project_path: str | Path,
    render_id: str,
    record: dict,
    *,
    anchor: Optional[str] = None,
) -> Path:
    """Write a render's JSON record without touching its PNG."""

    _, record_path = render_paths(project_path, render_id, anchor)
    _write_atomic(
        record_path,
        json.dumps(record, separators=(",", ":"), ensure_ascii=False).encode("utf-8"),
    )
    return record_path


def find_render(
    project_path: str | Path,
    render_id: str,
    *,
    anchor: Optional[str] = None,
) -> Optional[dict]:
    """A render's record, or ``None`` when it has none."""

    _, record_path = render_paths(project_path, render_id, anchor)
    try:
        return json.loads(record_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def find_render_png(
    project_path: str | Path,
    render_id: str,
    *,
    anchor: Optional[str] = None,
) -> Optional[Path]:
    """The stored PNG of a render, or ``None``."""

    png_path, _ = render_paths(project_path, render_id, anchor)
    return png_path if png_path.is_file() else None


def prune_renders(
    project_path: str | Path,
    *,
    keep: int = RENDER_BUDGET,
    anchor: Optional[str] = None,
) -> int:
    """Drop the oldest renders past ``keep``; returns how many were removed.

    ``createdAt`` is the record's clock; a record without one falls back to the
    file's mtime, so an interrupted write cannot pin an entry forever.
    """

    directory = render_dir(project_path, anchor)
    if not directory.is_dir():
        return 0
    entries: list[tuple[float, Path]] = []
    for record_path in directory.glob("*.json"):
        try:
            record = json.loads(record_path.read_text(encoding="utf-8"))
            created = float(record.get("createdAt") or 0)
        except (OSError, ValueError, TypeError):
            created = 0
        if created <= 0:
            try:
                created = record_path.stat().st_mtime
            except OSError:
                continue
        entries.append((created, record_path))
    removed = 0
    for _, record_path in sorted(entries, key=lambda item: item[0])[: max(0, len(entries) - keep)]:
        record_path.unlink(missing_ok=True)
        record_path.with_suffix(".png").unlink(missing_ok=True)
        removed += 1
    return removed


# -- design checks -----------------------------------------------------------
#
# The canonical ERC and DRC reports of one revision, keyed by the hash of
# (project, commit, KiCad version, design-rules hash): a JSON record per
# key, written atomically. ``design_checks`` owns the contents.

CHECKS_BUDGET = 60


def checks_dir(project_path: str | Path, anchor: Optional[str] = None) -> Path:
    """The directory holding one project's design-check records."""

    return derived_root() / "checks" / _project_key(project_path, anchor)


def checks_path(project_path: str | Path, checks_id: str, anchor: Optional[str] = None) -> Path:
    """The record path for one check id; nothing is created."""

    if not _HEX64_RE.fullmatch(checks_id):
        raise ValueError("a checks id is 64 lowercase hex digits")
    return checks_dir(project_path, anchor) / f"{checks_id}.json"


@contextmanager
def checks_lock(project_path: str | Path, *, anchor: Optional[str] = None) -> Iterator[None]:
    """Serialize read-modify-write of one project's check records across processes."""

    directory = checks_dir(project_path, anchor)
    directory.mkdir(parents=True, exist_ok=True)
    with open(directory / ".lock", "a+b") as handle:
        fcntl.flock(handle, fcntl.LOCK_EX)
        try:
            yield
        finally:
            fcntl.flock(handle, fcntl.LOCK_UN)


def write_checks_record(
    project_path: str | Path, checks_id: str, record: dict, *, anchor: Optional[str] = None
) -> Path:
    """Write one design-check record (status, job, canonical reports)."""

    path = checks_path(project_path, checks_id, anchor)
    _write_atomic(path, json.dumps(record, separators=(",", ":"), ensure_ascii=False, sort_keys=True).encode("utf-8"))
    return path


def find_checks(project_path: str | Path, checks_id: str, *, anchor: Optional[str] = None) -> Optional[dict]:
    """A design-check record, or ``None`` when there is none."""

    try:
        return json.loads(checks_path(project_path, checks_id, anchor).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def prune_checks(project_path: str | Path, *, keep: int = CHECKS_BUDGET, anchor: Optional[str] = None) -> int:
    """Drop the oldest design-check records past ``keep``; returns how many were removed."""

    directory = checks_dir(project_path, anchor)
    if not directory.is_dir():
        return 0
    entries: list[tuple[float, Path]] = []
    for path in directory.glob("*.json"):
        try:
            entries.append((path.stat().st_mtime, path))
        except OSError:
            continue
    removed = 0
    for _, path in sorted(entries, key=lambda item: item[0])[: max(0, len(entries) - keep)]:
        path.unlink(missing_ok=True)
        removed += 1
    return removed


def discard(project_path: str | Path, anchor: Optional[str] = None) -> None:
    """Drop every derived asset for a project checkout."""
    shutil.rmtree(thumbnail_dir(project_path, anchor), ignore_errors=True)
    shutil.rmtree(render_dir(project_path, anchor), ignore_errors=True)
    shutil.rmtree(checks_dir(project_path, anchor), ignore_errors=True)


# -- release studio cached members -------------------------------------------

RELEASE_MEMBERS_MAX_BYTES = 512 * 1024 * 1024
RELEASE_MEMBERS_MIN_AGE_SECONDS = 60.0
_SAFE_CACHE_SEGMENT_RE = re.compile(r"^[A-Za-z0-9._-]{1,128}$")
_HEX64_RE = re.compile(r"^[0-9a-f]{64}$")


def _safe_cache_segment(value: str) -> str:
    if _SAFE_CACHE_SEGMENT_RE.fullmatch(value) and value not in (".", ".."):
        return value
    return hashlib.sha256(value.encode("utf-8")).hexdigest()[:32]


def release_members_root() -> Path:
    """Root directory holding digest-verified extracted Release Studio members."""
    return derived_root() / "release_members"


def release_member_path(project_id: str, build_id: str, released_digest: str) -> Optional[Path]:
    """Cache path for one verified member, or ``None`` if ``released_digest`` is invalid."""
    normalized = released_digest.strip().lower()
    if not _HEX64_RE.fullmatch(normalized):
        return None
    return (
        release_members_root()
        / _safe_cache_segment(project_id)
        / _safe_cache_segment(build_id)
        / f"{normalized}.bin"
    )


def touch_release_member(path: Path) -> None:
    """Refresh mtime so LRU eviction keeps recently served release members."""
    try:
        os.utime(path, None)
    except OSError:
        pass


def prune_release_members(
    max_bytes: int = RELEASE_MEMBERS_MAX_BYTES,
    *,
    min_age_seconds: float = RELEASE_MEMBERS_MIN_AGE_SECONDS,
) -> int:
    """Evict least-recently-used cached release members to stay under ``max_bytes``."""
    root = release_members_root()
    if max_bytes <= 0 or not root.is_dir():
        return 0
    now = time.time()
    entries: list[tuple[float, Path, int]] = []
    total = 0
    for candidate in root.rglob("*.bin"):
        try:
            st = candidate.lstat()
        except OSError:
            continue
        if not stat.S_ISREG(st.st_mode):
            continue
        total += st.st_size
        if now - st.st_mtime >= min_age_seconds:
            entries.append((st.st_mtime, candidate, st.st_size))
    if total <= max_bytes:
        return 0
    removed = 0
    for _mtime, candidate, size in sorted(entries, key=lambda item: item[0]):
        if total <= max_bytes:
            break
        try:
            candidate.unlink(missing_ok=True)
            total -= size
            removed += 1
        except OSError:
            continue
    # Clean empty build/project subdirectories best-effort.
    try:
        project_dirs = list(root.iterdir())
    except OSError:
        project_dirs = []
    for project_dir in project_dirs:
        if not project_dir.is_dir():
            continue
        try:
            build_dirs = list(project_dir.iterdir())
        except OSError:
            build_dirs = []
        for build_dir in build_dirs:
            if build_dir.is_dir():
                try:
                    build_dir.rmdir()
                except OSError:
                    pass
        try:
            project_dir.rmdir()
        except OSError:
            pass
    return removed


def store_release_member(
    project_id: str,
    build_id: str,
    released_digest: str,
    data: bytes,
    *,
    max_bytes: int = RELEASE_MEMBERS_MAX_BYTES,
    min_age_seconds: float = RELEASE_MEMBERS_MIN_AGE_SECONDS,
) -> Optional[Path]:
    """Atomically cache a digest-verified member on disk and enforce the size cap."""
    target = release_member_path(project_id, build_id, released_digest)
    if target is None:
        return None
    try:
        target.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(
            dir=target.parent,
            prefix=f".{target.name}.",
            suffix=".tmp",
            delete=False,
        ) as handle:
            tmp_path = Path(handle.name)
            handle.write(data)
            handle.flush()
        try:
            tmp_path.chmod(0o644)
            tmp_path.replace(target)
        except BaseException:
            tmp_path.unlink(missing_ok=True)
            raise
    except OSError:
        logger.warning("Could not cache verified release member at %s", target, exc_info=True)
        return None
    try:
        prune_release_members(max_bytes=max_bytes, min_age_seconds=min_age_seconds)
    except Exception:
        logger.warning("Could not prune cached release members", exc_info=True)
    return target


def discard_release_members(project_id: str) -> None:
    """Drop all cached Release Studio members belonging to ``project_id``."""
    shutil.rmtree(release_members_root() / _safe_cache_segment(project_id), ignore_errors=True)


def purge_legacy_in_tree_thumbnails(project_path: str | Path, repo) -> list[str]:
    """Remove thumbnails an older Prism wrote into the checkout.

    Only files matching Prism's own generated naming *and* untracked by Git are
    touched: an untracked file at that path was written by Prism and never
    committed, so removing it cannot lose anyone's work. A thumbnail the team
    actually committed is tracked, stays put, and continues to take precedence
    over anything Prism renders.
    """
    directory = Path(project_path) / "assets" / "thumbnail"
    if not directory.is_dir():
        return []

    candidates: list[Path] = []
    for pattern in _LEGACY_THUMBNAIL_PATTERNS:
        candidates.extend(path for path in directory.glob(pattern) if path.is_file())
    if not candidates:
        return []

    try:
        tracked_output = repo.git.ls_files("--", str(directory))
    except Exception:
        # Without a reliable tracked-file list, leave the checkout alone.
        return []
    tracked = {
        (Path(repo.working_tree_dir) / line).resolve()
        for line in tracked_output.splitlines()
        if line.strip()
    }

    removed: list[str] = []
    for candidate in candidates:
        if candidate.resolve() in tracked:
            continue
        if candidate.name != "thumbnail.png" and not _GENERATED_THUMBNAIL_RE.match(candidate.name):
            continue
        candidate.unlink(missing_ok=True)
        removed.append(candidate.name)

    if removed:
        logger.info(
            "Removed %d Prism-generated thumbnail(s) from the checkout at %s",
            len(removed),
            project_path,
        )
        try:
            next(directory.iterdir())
        except StopIteration:
            directory.rmdir()
    return removed
