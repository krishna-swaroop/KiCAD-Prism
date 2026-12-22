"""What the 3D model files a board names look like now, where their folder can change under Prism.

A git library publishes one folder per commit, so its fingerprint already says
what is in it. A folder the environment sets, or a path library's, is the
administrator's: files come and go without Prism hearing of it (#1427). For
those, :func:`look` stats the files the board's placements name (never the
whole tree, which can hold tens of thousands) and digests, per variable, each
name as the board writes it with its size and modification time in whole
seconds: two mounts of one share can disagree below that. No folder path is in
the digest, and a file outside its variable's folder is never looked at.

A job looks directly. A status read asks :class:`Paced`, which reuses an answer
for a few seconds and gives a slow mount one second before it answers "not known".
"""

from __future__ import annotations

import errno
import hashlib
import json
import os
import stat
import threading
import time
from collections import OrderedDict
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Hashable, Mapping

from app.services import kicad_libraries, kicad_variables

_GONE = (errno.ENOENT, errno.ENOTDIR)


class Unreadable(Exception):
    """The folder cannot be judged now: a read error, or nothing in it (a mount that is not there)."""


@dataclass(frozen=True)
class References:
    """The distinct model paths of a board that name a variable, and the text variables they expand through."""

    paths: Mapping[str, frozenset[str]] = field(default_factory=dict)
    text_variables: Mapping[str, str] = field(default_factory=dict)


@dataclass(frozen=True)
class Look:
    """``digests`` per variable whose folder can change; ``newest`` the latest modification time seen.

    ``complete`` is false when a file could not be read for another reason than not being there.
    """

    digests: Mapping[str, str] = field(default_factory=dict)
    newest: float = 0.0
    complete: bool = True


def references(placements: Mapping[str, Any] | None, project: Mapping[str, Any] | None) -> References:
    text = kicad_variables.project_text_variables(project)
    return References(kicad_variables.model_paths(placements, text), text)


def look(found: References, libraries: kicad_libraries.Snapshot, *, strict: bool = False) -> Look:
    """Stat the referenced files behind each live variable: about one call per file and a few per folder.

    ``strict`` raises :class:`Unreadable` rather than read an unmounted or
    failing folder as one whose files were all removed.
    """

    named = {name for names in found.paths.values() for name in names}
    folders = {name: folder for name in named if (folder := libraries.live_folder(name)) is not None}
    if not folders:
        return Look()
    if strict:
        for folder in folders.values():
            _require_content(folder)
    contained: dict[tuple[str, frozenset[str]], bool] = {}
    rows: dict[str, list[Any]] = {name: [] for name in folders}
    newest, complete = 0.0, True
    for path, names in sorted(found.paths.items()):
        live = names & folders.keys()
        if not live:
            continue
        expanded = kicad_variables.expand(path, found.text_variables, libraries.folder_of)
        state: Any = None
        if expanded is not None and "${" not in expanded:
            roots = [libraries.folder_of(name) for name in sorted(names)]
            try:
                info = _stat(os.path.abspath(expanded.replace("\\", "/")), names, roots, contained)
            except OSError as error:
                if strict:
                    raise Unreadable(str(error.strerror)) from error
                complete, state = False, "unread"
            else:
                if info is not None:
                    state = [info.st_size, int(info.st_mtime)]
                    newest = max(newest, info.st_mtime)
        for name in live:
            rows[name].append([path, state])
    return Look({name: _digest(value) for name, value in rows.items()}, newest, complete)


def _digest(value: Any) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode("utf-8")).hexdigest()[:16]


def _require_content(folder: Path) -> None:
    try:
        with os.scandir(folder) as entries:
            if next(entries, None) is None:
                raise Unreadable("the folder is empty")
    except OSError as error:
        raise Unreadable(str(error.strerror)) from error


def _stat(
    target: str, names: frozenset[str], roots: list[Path | None], contained: dict[tuple[str, frozenset[str]], bool]
) -> os.stat_result | None:
    """The file's stat, or ``None`` when it is not there or not inside its variable's folder.

    Links are resolved once per folder, and per file only for one that is itself a link.
    """

    key = (os.path.dirname(target), names)
    if key not in contained:
        contained[key] = kicad_variables.inside(key[0], roots)
    if not contained[key]:
        return None
    try:
        info = os.lstat(target)
        if stat.S_ISLNK(info.st_mode):
            if not kicad_variables.inside(target, roots):
                return None
            info = os.stat(target)
    except OSError as error:
        if error.errno in _GONE:
            return None
        raise
    return info if stat.S_ISREG(info.st_mode) else None


def tag(record: Mapping[str, Any] | None) -> str:
    """Names what a models record was exported with, to tell whether a refresh changed anything."""

    record = record or {}
    return _digest([record.get("variables"), record.get("files")])


class Paced:
    """Answers kept for ``ttl`` seconds, each worked out on a thread the caller waits ``budget`` seconds for.

    Past the budget the caller gets ``None`` and the thread goes on, so a later
    read has the answer. One thread per key and ``threads`` in all: a mount
    that hangs holds those, and every other read answers ``None`` at once.
    """

    def __init__(self, *, ttl: float = 30.0, budget: float = 1.0, threads: int = 4, kept: int = 512) -> None:
        self.ttl, self.budget, self.threads, self.kept = ttl, budget, threads, kept
        self._lock = threading.Lock()
        self._answers: OrderedDict[Hashable, tuple[float, Any]] = OrderedDict()
        self._running: set[Hashable] = set()

    def get(self, key: Hashable, work: Callable[[], Any]) -> Any | None:
        with self._lock:
            held = self._answers.get(key)
            if held is not None and time.monotonic() - held[0] < self.ttl:
                return held[1]
            if key in self._running or len(self._running) >= self.threads:
                return None
            self._running.add(key)
        done = threading.Event()

        def run() -> None:
            answer = None
            try:
                answer = work()
            except Exception:  # noqa: BLE001 - not known is an answer; the next read past the TTL asks again
                answer = None
            finally:
                self.put(key, answer)
                with self._lock:
                    self._running.discard(key)
                done.set()

        try:
            threading.Thread(target=run, name="model-files", daemon=True).start()
        except RuntimeError:  # no thread to be had
            with self._lock:
                self._running.discard(key)
            return None
        if not done.wait(self.budget):
            return None
        with self._lock:
            held = self._answers.get(key)
        return held[1] if held is not None else None

    def put(self, key: Hashable, answer: Any) -> None:
        with self._lock:
            self._answers[key] = (time.monotonic(), answer)
            self._answers.move_to_end(key)
            while len(self._answers) > self.kept:
                self._answers.popitem(last=False)
