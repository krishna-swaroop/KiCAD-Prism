"""Simulation Studio setups: draft, edit, validate and preflight (sim-adr-0017)."""

from __future__ import annotations

import hashlib
import json
import threading
import weakref
from collections import OrderedDict
from dataclasses import replace
from typing import TYPE_CHECKING, Any, Callable, Optional

from pydantic import ValidationError

from app.core import errors, preconditions
from app.services.design_bundle.errors import DesignDataFailed, DesignDataPending
from app.sim_studio import copper_connectivity, derivation, drafting, fact_edit, part_bodies, power_tree, readiness, tree_edit, validation
from app.sim_studio.board_facts import BoardFacts, from_semantic_index
from app.sim_studio.json_patch import PatchError, apply_patch
from app.sim_studio.models import DraftSetupRequest, SimSetup
from app.sim_studio.fact_edit import FactEntry
from app.sim_studio.readiness import SetupReadiness, TreeUpdate
from app.sim_studio.run_store import RunStore, public as public_run
from app.sim_studio.store import ETAG_KIND, LayoutStore, SetupStore
from app.sim_studio.tree_edit import TreeChange

if TYPE_CHECKING:
    from app.services.design_bundle.reader import OpenedRevision
    from app.sim_studio.signoff_service import SignoffService


class InvalidSetup(errors.Invalid):
    code = "sim_setup_invalid"


FactsLoader = Callable[[Any, Optional[str]], BoardFacts]


#: Board facts of recently used index files, newest last.
_FACTS_CACHE: "OrderedDict[tuple[str, ...], BoardFacts]" = OrderedDict()
_FACTS_CACHE_SIZE = 8
_FACTS_LOCK = threading.Lock()


class _KeyLockEntry:
    __slots__ = ("lock", "waiters")

    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.waiters = 0


_FACTS_KEY_LOCKS: dict[tuple[str, ...], _KeyLockEntry] = {}

#: Inferred power trees of recently used board facts, newest last. A power tree is a pure
#: function of its facts, and the facts object is itself cached per design bundle, so the
#: entry is keyed on that object: it goes stale only when the bundle (and with it the facts
#: object) is replaced. The weak reference guards an ``id`` reused after the facts are freed.
_POWER_TREES: "OrderedDict[int, tuple[weakref.ReferenceType[BoardFacts], dict[str, Any]]]" = OrderedDict()
_POWER_TREE_CACHE_SIZE = 8
_POWER_TREES_LOCK = threading.Lock()

_ENGINES_LOCK = threading.Lock()
_ENGINES_CACHE: dict[str, list[dict[str, Any]]] = {}


def cached_engine_descriptors(loader: Callable[[], list[dict[str, Any]]] | None = None) -> list[dict[str, Any]]:
    """Cache non-empty ``sim-worker engines`` descriptors per process (keyed by ``PRISM_SIM_BIN_DIR``).

    Empty results (e.g. transient timeouts or not-yet-installed binaries) are
    never cached permanently so subsequent requests recover cleanly.
    """
    from app.core.config import settings
    from app.sim_studio import runs

    if loader is None:
        loader = runs.engine_descriptors
    bin_dir = str(settings.PRISM_SIM_BIN_DIR or "")
    with _ENGINES_LOCK:
        cached = _ENGINES_CACHE.get(bin_dir)
        if cached is not None:
            return [dict(item) for item in cached]
    loaded = list(loader())
    if loaded:
        with _ENGINES_LOCK:
            _ENGINES_CACHE[bin_dir] = [dict(item) for item in loaded]
    return loaded


def clear_engine_descriptors_cache() -> None:
    with _ENGINES_LOCK:
        _ENGINES_CACHE.clear()


def _cached(key: tuple[str, ...], load: Callable[[], BoardFacts]) -> BoardFacts:
    with _FACTS_LOCK:
        cached = _FACTS_CACHE.get(key)
        if cached is not None:
            _FACTS_CACHE.move_to_end(key)
            return cached
        entry = _FACTS_KEY_LOCKS.get(key)
        if entry is None:
            entry = _KeyLockEntry()
            _FACTS_KEY_LOCKS[key] = entry
        entry.waiters += 1
    try:
        with entry.lock:
            with _FACTS_LOCK:
                cached = _FACTS_CACHE.get(key)
                if cached is not None:
                    _FACTS_CACHE.move_to_end(key)
                    return cached
            loaded = load()
            with _FACTS_LOCK:
                _FACTS_CACHE[key] = loaded
                _FACTS_CACHE.move_to_end(key)
                while len(_FACTS_CACHE) > _FACTS_CACHE_SIZE:
                    _FACTS_CACHE.popitem(last=False)
                return loaded
    finally:
        with _FACTS_LOCK:
            entry.waiters -= 1
            if entry.waiters <= 0 and _FACTS_KEY_LOCKS.get(key) is entry:
                _FACTS_KEY_LOCKS.pop(key, None)


def _bundle_facts(opened: OpenedRevision) -> BoardFacts:
    from app.services import semantic_index_bundle

    facts = from_semantic_index(opened.read_json(semantic_index_bundle.MEMBER))
    return replace(facts, bodies=part_bodies.of_archive(opened.archive)) if opened.archive is not None else facts


def semantic_index_facts(project: Any, commit: Optional[str]) -> BoardFacts:
    """The board facts of one revision, derived once per index.

    From the commit's design bundle when its semantic index is built: the
    native projection names each pin's role (``pinType``), which power-tree
    inference needs, and it is the bundle a run of the setup solves. Else
    the project's semantic index file, which the legacy builder writes
    without pin roles. Every setup request needs the facts, and the canvas
    sends several at once, so they are cached by the index they came from.
    """

    from app.services import semantic_index_bundle, semantic_index_service
    from app.services.design_bundle import reader

    try:
        opened = reader.open_revision(str(project.id), commit or None, queue=True)
        state = opened.readiness([semantic_index_bundle.MEMBER])[semantic_index_bundle.MEMBER].state
    except LookupError:
        state = "unavailable"
    if state == "ready" and opened.bundle_key:
        # The models stage ends after the index is there, so what it wrote is part of the key.
        models = opened.archive.member(part_bodies.MODELS) if opened.archive is not None else None
        return _cached(("bundle", str(project.id), opened.bundle_key, str(models["sha256"]) if models else ""),
                       lambda: _bundle_facts(opened))
    path, _key = semantic_index_service.artifact_file(project, commit)[:2]
    stat = path.stat()
    return _cached(("file", str(path), str(stat.st_mtime_ns)), lambda: from_semantic_index(json.loads(path.read_bytes())))


def canonical_sha256(document: dict[str, Any]) -> str:
    text = json.dumps(document, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _pointer(location: tuple[Any, ...]) -> str:
    return "".join("/" + str(part).replace("~", "~0").replace("/", "~1") for part in location)


def _named(pointer: str, document: Any) -> str:
    """A pointer with the ids of the elements it passes, not their positions: ``loads/u7-3v3/step``."""

    names, node = [], document
    for token in pointer.split("/")[1:]:
        token = token.replace("~1", "/").replace("~0", "~")
        if isinstance(node, list) and token.isdigit() and int(token) < len(node):
            node = node[int(token)]
            token = str(node.get("id") or token) if isinstance(node, dict) else token
        else:
            node = node.get(token) if isinstance(node, dict) else None
        names.append(token)
    return "/".join(names)


def parse_setup(document: Any) -> SimSetup:
    """The document as a ``SimSetup``, or 422 naming every field that does not fit the contract."""

    try:
        return SimSetup.model_validate(document)
    except ValidationError as exc:
        problems = [
            {"path": _pointer(tuple(part for part in error["loc"] if part not in {"function-after"})),
             "message": error["msg"]}
            for error in exc.errors()
        ]
        summary = "; ".join(f"{_named(item['path'], document) or '/'}: {item['message']}" for item in problems[:5])
        raise InvalidSetup(f"The setup does not match prism.sim.setup a0: {summary}", problems=problems) from exc


def record(row: dict[str, Any]) -> dict[str, Any]:
    source = {"project_path": row["project_path"]}
    if row.get("source_commit"):
        source["commit"] = row["source_commit"]
    return {
        "schema": "prism.sim.setup-record",
        "version": "a0",
        "setup_id": row["setup_id"],
        "project_id": row["project_id"],
        "etag": preconditions.etag(ETAG_KIND, row["setup_id"], row["revision"]),
        "revision": int(row["revision"]),
        "kind": row["kind"],
        "source": source,
        "created_by": row["created_by"],
        "created_at": row["created_at"].isoformat(),
        "updated_at": row["updated_at"].isoformat(),
        "setup": row["document"],
    }


def summary(row: dict[str, Any]) -> dict[str, Any]:
    source = {"project_path": row["project_path"]}
    if row.get("source_commit"):
        source["commit"] = row["source_commit"]
    return {
        "setup_id": row["setup_id"],
        "etag": preconditions.etag(ETAG_KIND, row["setup_id"], row["revision"]),
        "revision": int(row["revision"]),
        "kind": row["kind"],
        "source": source,
        "updated_at": row["updated_at"].isoformat(),
        "name": row["name"],
    }


class SimStudioService:
    def __init__(
        self, store: SetupStore | None = None, facts: FactsLoader = semantic_index_facts,
        runs: RunStore | None = None, layouts: LayoutStore | None = None,
    ) -> None:
        self.store = store or SetupStore()
        self.runs = runs or RunStore()
        self.layouts = layouts or LayoutStore()
        self._facts = facts

    def facts(self, project: Any, commit: Optional[str]) -> BoardFacts:
        return self._facts(project, commit)

    def catalog(self) -> dict[str, Any]:
        return {
            "schema": "prism.sim.catalog",
            "version": "a0",
            "entries": [entry.model_dump(mode="json") for entry in drafting.CATALOG],
        }

    def list(self, project_id: str) -> list[dict[str, Any]]:
        return [summary(row) for row in self.store.list(project_id)]

    def read(self, project_id: str, setup_id: str) -> dict[str, Any]:
        return record(self.store.read(project_id, setup_id))

    def draft(self, project: Any, project_path: str, request: DraftSetupRequest, actor: str) -> dict[str, Any]:
        if request.kind not in drafting.AVAILABLE_KINDS:
            raise errors.Invalid(f"{request.kind!r} cannot be set up yet.", code="sim_kind_unavailable")
        facts = self._facts(project, request.commit)
        drafted = drafting.draft(request.kind, request.name, facts, request.seed)
        if request.seed == "inferred":
            drafted = derivation.derive(drafted, facts)
        document = parse_setup(drafted).document()
        row = self.store.create(
            project_id=str(project.id), kind=request.kind, name=request.name, source_commit=request.commit,
            project_path=project_path, document=document, created_by=actor,
        )
        if request.seed == "inferred" and (notes := self.power_tree(project, request.commit)["notes"]):
            # What the netlist could not settle: the canvas shows it, whoever made the setup.
            self.layouts.write(row["setup_id"], {"version": 1, "positions": {}, "pending": [], "notes": notes})
        return record(row)

    def _board(self, project: Any, setup_id: str) -> BoardFacts | None:
        """The setup's board, or ``None`` when its revision cannot be read now: an edit is still saved then."""

        commit = self.store.read(str(project.id), setup_id).get("source_commit")
        try:
            return self._facts(project, commit)
        except (LookupError, OSError, RuntimeError, ValueError, DesignDataPending, DesignDataFailed):
            return None

    def _save(self, project: Any, setup_id: str, expected_revision: Optional[int],
              change: Callable[[dict[str, Any]], Any]) -> dict[str, Any]:
        """Store ``change`` of the setup with its derived analyses in step with the new tree."""

        # Read before the row is locked: the board may have to be loaded.
        board = self._board(project, setup_id)

        def derived(current: dict[str, Any]) -> dict[str, Any]:
            document = parse_setup(fact_edit.forget_replaced_models(current, change(current))).document()
            return document if board is None else parse_setup(derivation.derive(document, board)).document()

        return record(self.store.update(str(project.id), setup_id, expected_revision=expected_revision, change=derived))

    def replace(self, project: Any, setup_id: str, expected_revision: Optional[int], document: Any) -> dict[str, Any]:
        return self._save(project, setup_id, expected_revision, lambda _old: document)

    def resave(self, project: Any, setup_id: str, expected_revision: Optional[int]) -> dict[str, Any]:
        """The setup with its derived analyses in step with its tree; writes nothing when they already are."""

        return self._save(project, setup_id, expected_revision, lambda document: document)

    def patch(self, project: Any, setup_id: str, expected_revision: Optional[int], operations: Any) -> dict[str, Any]:
        def change(current: dict[str, Any]) -> dict[str, Any]:
            try:
                return apply_patch(current, operations)
            except PatchError as exc:
                raise InvalidSetup(f"The patch does not apply: {exc}", code="sim_setup_patch_failed") from exc

        return self._save(project, setup_id, expected_revision, change)

    def edit_tree(self, project: Any, setup_id: str, expected_revision: Optional[int], changes: list[TreeChange]) -> TreeUpdate:
        """Add, change and remove elements by part and net; all of the changes or none."""

        board = self._facts(project, self.store.read(str(project.id), setup_id).get("source_commit"))
        touched: list[str] = []

        def change(current: dict[str, Any]) -> dict[str, Any]:
            document, touched[:] = tree_edit.apply(current, changes, board)
            return document

        self._save(project, setup_id, expected_revision, change)
        return self._updated(project, setup_id, touched)

    def enter_facts(self, project: Any, setup_id: str, expected_revision: Optional[int], entries: list[FactEntry]) -> TreeUpdate:
        """Enter facts by key with where they came from. One that does not fit is refused by name; the others are entered."""

        commit = self.store.read(str(project.id), setup_id).get("source_commit")
        board, inferred = self._facts(project, commit), self.power_tree(project, commit)
        written: list[str] = []
        refused: dict[str, str] = {}

        def entered(current: dict[str, Any], some: list[FactEntry]) -> tuple[dict[str, Any], list[str]]:
            document, keys = fact_edit.apply(current, some, readiness.read(current, board, inferred), board)
            return parse_setup(document).document(), keys

        def change(current: dict[str, Any]) -> dict[str, Any]:
            written[:], document = [], current
            refused.clear()
            try:
                document, written[:] = entered(current, entries)
                return document
            except (fact_edit.FactError, InvalidSetup):
                pass
            for entry in entries:
                try:
                    document, keys = entered(document, [entry])
                    written.extend(keys)
                except (fact_edit.FactError, InvalidSetup) as exc:
                    refused[entry.key] = str(exc).removeprefix(f"{entry.key}: ")
            if not written:
                raise fact_edit.FactError("; ".join(f"{key[:200]}: {why}" for key, why in list(refused.items())[:20]))
            return document

        self._save(project, setup_id, expected_revision, change)
        return self._updated(project, setup_id, written).model_copy(update={"refused": refused})

    def _updated(self, project: Any, setup_id: str, changed: list[str]) -> TreeUpdate:
        """What an edit left: the questions it opened, and what is wrong with the tree now."""

        report = self.readiness(project, setup_id)
        warning_messages = {item.message for item in report.warnings}
        problems = {item.message: None for question in report.questions for item in question.problems if item.message not in warning_messages}
        return TreeUpdate(
            setup_id=setup_id, revision=report.revision, etag=report.etag, changed=changed,
            questions={item.question: item.status for item in report.questions}, missing=report.lacking(), problems=list(problems),
            overloads=[item.message for item in report.overloads],
            warnings=[item.message for item in report.warnings],
        )

    def power_tree(self, project: Any, commit: Optional[str]) -> dict[str, Any]:
        """The power tree Prism infers from the netlist, as setup fragments plus notes,
        and per element kind the parts and nets the canvas offers (``candidates``)."""

        facts = self._facts(project, commit)
        key = id(facts)
        with _POWER_TREES_LOCK:
            entry = _POWER_TREES.get(key)
            if entry is not None and entry[0]() is facts:
                _POWER_TREES.move_to_end(key)
                return entry[1]
        # The result is shared between callers: serialise it, never edit it.
        inferred = {**power_tree.infer(facts).document(), "candidates": power_tree.candidates(facts)}
        with _POWER_TREES_LOCK:
            _POWER_TREES[key] = (weakref.ref(facts), inferred)
            _POWER_TREES.move_to_end(key)
            while len(_POWER_TREES) > _POWER_TREE_CACHE_SIZE:
                _POWER_TREES.popitem(last=False)
        return inferred

    def read_layout(self, project_id: str, setup_id: str) -> dict[str, Any]:
        self.store.read(project_id, setup_id)
        return self.layouts.read(setup_id)

    def write_layout(self, project_id: str, setup_id: str, layout: dict[str, Any]) -> dict[str, Any]:
        self.store.read(project_id, setup_id)
        return self.layouts.write(setup_id, layout)

    def delete(self, project_id: str, setup_id: str, expected_revision: Optional[int]) -> None:
        self.store.delete(project_id, setup_id, expected_revision=expected_revision)

    def _copper(self, project: Any, commit: Optional[str], setup: SimSetup, facts: BoardFacts) -> dict[str, copper_connectivity.NetCopper]:
        nets = copper_connectivity.nets_to_check(setup, facts)
        return copper_connectivity.load_for_revision(str(project.id), commit, nets)

    def check(self, project: Any, setup_id: str, stage: str) -> dict[str, Any]:
        row = self.store.read(str(project.id), setup_id)
        setup = parse_setup(row["document"])
        commit = row.get("source_commit")
        facts = self._facts(project, commit)
        if stage == "preflight":
            issues = validation.preflight(setup, facts, copper=self._copper(project, commit, setup, facts))
        else:
            issues = validation.validate(setup, facts)
        return validation.report(stage, canonical_sha256(row["document"]), issues)

    def submit(
        self, project: Any, setup_id: str, expected_revision: Optional[int], analysis_id: str, actor: str,
    ) -> dict[str, Any]:
        from app.sim_studio import runs

        return runs.submit(project, setup_id, expected_revision, analysis_id, actor,
                           self._facts, setups=self.store, runs=self.runs)

    def submit_child(self, project: Any, run_id: str, variant: dict[str, Any], actor: str) -> dict[str, Any]:
        from app.sim_studio import runs

        return runs.submit_child(project, run_id, variant, actor, self._facts, runs=self.runs)

    def submit_what_if(self, project: Any, run_id: str, operations: list[dict[str, Any]], entries: list[FactEntry], actor: str) -> dict[str, Any]:
        """The run again with ``operations``, then ``entries``, on the setup it froze."""

        if entries:
            row = self.runs.read(run_id, str(project.id))
            commit = row.get("source_commit")
            board, frozen = self._facts(project, commit), row["setup_document"]
            patched = apply_patch(frozen, operations)
            changed, _ = fact_edit.apply(patched, entries, readiness.read(patched, board, self.power_tree(project, commit)), board)
            operations = fact_edit.patch_between(frozen, parse_setup(changed).document())
        return self.submit_child(project, run_id, {"what_if": operations}, actor)

    def list_children(self, project_id: str, run_id: str) -> list[dict[str, Any]]:
        self.runs.read(run_id, project_id)
        return [public_run(row) for row in self.runs.children(run_id)]

    def refresh_analyses(self, project: Any, setup_id: str, expected_revision: Optional[int]) -> dict[str, Any]:
        """Rebuild the setup's derived analyses from its power tree and the board (``derivation``)."""

        project_id = str(project.id)
        board = self._facts(project, self.store.read(project_id, setup_id).get("source_commit"))

        def derived(current: dict[str, Any]) -> dict[str, Any]:
            document = parse_setup(derivation.derive(current, board)).document()
            if not any(item["kind"] == "pi-ac" for item in document["analyses"]):
                raise ValueError("The power tree has no rail with loads, so there is nothing to check.")
            return document

        return record(self.store.update(project_id, setup_id, expected_revision=expected_revision, change=derived))

    def readiness(self, project: Any, setup_id: str) -> SetupReadiness:
        """What the setup's power tree can answer, and what it lacks (``readiness``)."""

        row = self.store.read(str(project.id), setup_id)
        commit = row.get("source_commit")
        facts = self._facts(project, commit)
        setup = parse_setup(row["document"])
        return readiness.read(
            row["document"], facts, self.power_tree(project, commit), setup_id=setup_id,
            revision=int(row["revision"]), etag=preconditions.etag(ETAG_KIND, setup_id, row["revision"]),
            copper=self._copper(project, commit, setup, facts),
        )

    @property
    def signoff(self) -> "SignoffService":
        """The verdict per rail, part and question, and what follows from it (``signoff_service``)."""

        from app.sim_studio.signoff_service import SignoffService

        return SignoffService(self)

    def pi_sites(self, project: Any, setup_id: str) -> list[dict[str, Any]]:
        """Each impedance check's decoupling sites with their board values and models."""

        from app.sim_studio import pi_validation

        row = self.store.read(str(project.id), setup_id)
        setup = parse_setup(row["document"])
        return pi_validation.site_list(setup, self._facts(project, row.get("source_commit")))

    def list_runs(self, project_id: str) -> list[dict[str, Any]]:
        return [public_run(row) for row in self.runs.list(project_id)]

    def read_run(self, project_id: str, run_id: str) -> dict[str, Any]:
        return public_run(self.runs.read(run_id, project_id))

    def run_row(self, project_id: str, run_id: str) -> dict[str, Any]:
        return self.runs.read(run_id, project_id)


sim_studio = SimStudioService()
