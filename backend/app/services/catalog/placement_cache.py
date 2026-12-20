"""Placement payloads kept on disk, so a part's files are rewritten once.

A manifest states the size and SHA-256 of every file KiCad will download, so
building one rewrites each symbol and footprint (stamping, model embedding), and
the download that follows rewrote the same file again. A rewritten payload is a
pure function of the stored file, the revision's metadata and the placement
settings, so it is published under ``.kicad-prism/placement-bundles`` by a key
naming all of them: the manifest and the download of any process share one
entry, and the download is streamed from disk by Nginx (``accel_file_response``).

3D models and SPICE files are not rewritten, and are read from the library as before.
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any, Callable

from app.core.config import settings
from app.services.catalog import embedded_model_copies, placement_payloads as payloads
from app.services.catalog.kicad_embedded_files import EMBED_MAX_RAW_MODEL_BYTES
from app.services.disk_file_cache import DiskFileCache

logger = logging.getLogger(__name__)

#: Bump when a rewrite changes its output without a new release; releases rename every key anyway.
CACHE_VERSION = "placement.a1"
MAX_ENTRIES = 4096
MAX_BYTES = 1024 * 1024 * 1024
_REWRITTEN_TYPES = frozenset({"symbol", "footprint"})
_META_KEYS = ("content_type", "size_bytes", "sha256", "name", "embedded_model_ids")

_cache = DiskFileCache("placement-bundles", max_entries=MAX_ENTRIES, max_bytes=MAX_BYTES)


class CachedAsset(dict):
    """A materialized asset whose ``payload`` is read from its cache file on first use.

    A manifest only needs the size and hash, and a download is streamed from
    ``payload_path``; only a caller that indexes ``payload`` pays for the read.
    """

    def __missing__(self, key: str) -> Any:
        if key == "payload":
            self["payload"] = Path(self["payload_path"]).read_bytes()
            return self["payload"]
        raise KeyError(key)


def _cacheable(asset: dict[str, Any], assets: list[dict[str, Any]]) -> bool:
    """Whether ``asset`` is rewritten from inputs the key can name."""

    if str(asset["asset_type"]) not in _REWRITTEN_TYPES or not asset.get("sha256"):
        return False
    # Test seams that change how a model is compressed change the bytes without changing any input.
    if payloads.compress_model is not payloads._ORIG_COMPRESS_MODEL:
        return False
    if embedded_model_copies.compress_model is not payloads._ORIG_COPIES_COMPRESS_MODEL:
        return False
    # A model whose file was purged is never embedded, even when an earlier
    # rewrite did: the placement must fall back to the external path as it always did.
    return all(
        model.get("sha256") and Path(str(model.get("canonical_path") or "")).is_file()
        for model in assets
        if model["asset_type"] == "3dmodel"
    )


def _key(asset: dict[str, Any], assets: list[dict[str, Any]], component: dict[str, Any] | None, embed_models: bool) -> str:
    """Everything that decides the rewritten bytes of ``asset`` in this placement."""

    common = [
        CACHE_VERSION,
        settings.PRISM_RELEASE,
        str(asset["asset_type"]),
        str(asset["id"]),
        str(asset["sha256"]),
        settings.REMOTE_PROVIDER_LIBRARY_PREFIX,
        settings.REMOTE_PROVIDER_DESTINATION_DIR,
    ]
    if asset["asset_type"] == "symbol":
        footprint = next((item for item in assets if item["asset_type"] == "footprint"), None)
        reference = (
            f"{payloads.remote_library_nickname(str(footprint['target_library']))}:{footprint['target_name']}"
            if footprint
            else None
        )
        return DiskFileCache.key_for(*common, payloads.symbol_rewrite_spec(reference, component, stamp=True))
    models = sorted(
        (
            str(model["id"]),
            str(model["sha256"]),
            str(model.get("canonical_path") or model.get("name") or ""),
        )
        for model in assets
        if model["asset_type"] == "3dmodel"
    )
    return DiskFileCache.key_for(
        *common,
        models,
        bool(embed_models),
        payloads.embed_max_compressed_bytes(),
        EMBED_MAX_RAW_MODEL_BYTES,
    )


def materialize_placement_asset(
    asset: dict[str, Any],
    assets_for_revision: list[dict[str, Any]],
    component: dict[str, Any] | None,
    *,
    embed_models: bool,
    compress: Callable[[bytes], bytes] | None,
    materialize: Callable[..., dict[str, Any]] = payloads.materialize_asset,
) -> dict[str, Any]:
    """``materialize_asset`` for placement, answered from the disk cache when it can be.

    The result carries ``payload_path``, the cache file holding the payload. A
    missing library file is not served from the cache, so a purged asset fails
    as it always did.
    """

    if not _cacheable(asset, assets_for_revision) or not Path(str(asset["canonical_path"])).is_file():
        return materialize(
            asset, assets_for_revision, component, stamp=True, embed_models=embed_models, compress=compress
        )
    key = _key(asset, assets_for_revision, component, embed_models)
    entry = _cache.get(key)
    if entry is not None and all(name in entry.meta for name in ("content_type", "size_bytes", "sha256", "name")):
        extra = {name: entry.meta[name] for name in _META_KEYS if name in entry.meta}
        return CachedAsset({**asset, **extra, "payload_path": str(entry.path)})
    with _cache.building(key):
        entry = _cache.get(key)
        if entry is not None:
            extra = {name: entry.meta[name] for name in _META_KEYS if name in entry.meta}
            return CachedAsset({**asset, **extra, "payload_path": str(entry.path)})
        built = materialize(
            asset, assets_for_revision, component, stamp=True, embed_models=embed_models, compress=compress
        )
        try:
            meta = {name: built[name] for name in _META_KEYS if name in built}
            published = _cache.put(key, built["payload"], meta)
        except OSError:
            logger.warning("Could not publish placement payload %s to the cache", asset.get("id"), exc_info=True)
            return built
    return {**built, "payload_path": str(published.path)}
