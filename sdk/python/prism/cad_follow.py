"""Keeps a harness, or every harness of a system, in step with one open design."""

from __future__ import annotations

import json
import time
from collections import Counter
from pathlib import Path
from typing import Any, Callable, Iterable, Mapping

from .cad_link import Drawing, Look
from .client import PrismError
from .solidcraft import SolidCraft, SolidCraftError

#: Seconds between looks at Prism.
ASK_S = 0.1
#: How long the design must be still, after a run of edits, before it is read.
STILL_S = 0.12
#: After this long without one, an edit is read at once.
QUIET_S = 0.2
#: The longest a design that is slow to read is waited for.
LONGEST_WAIT_S = 15.0
#: Prism takes a design it has not heard from for 10 seconds as closed.
SEEN_S = 3.0
#: Seconds until a harness Prism would not take is tried again.
AGAIN_S = 30.0
#: The most things of a kind a message names.
_NAMED = 10

_HELD = {"not-joined": "a connector is not joined", "loose-end": "a curve ends on nothing", "loop": "two ways round between connectors",
         "same-point": "two connectors at one point", "changed-in-both": "it has changed here and in Prism"}


class Follower:
    """``harness``: the one to follow; None for all of them."""

    def __init__(self, client: Any, cad: SolidCraft, design: Mapping[str, Any], system: str, harness: str | None, *, cache: Path,
                 read_only: bool, redraw: set[str] | None, say: Callable[[str], None]) -> None:
        self._client, self._cad, self._design, self._system, self._only = client, cad, design, system, harness
        self._cache, self._read_only, self._say = cache, read_only, say
        #: Harnesses still to draw anew, whatever is there; None for every one.
        self.to_redraw = redraw
        self._document = design["document_id"]
        self._drawings: dict[str, Drawing] = {}
        self._names: dict[str, str] = {}
        self._etag: str | None = None
        self._view: dict[str, Any] | None = None
        self._layout: dict[str, Any] = {}
        #: What of each harness its drawing depends on, as it was last seen; and those to draw since.
        self._facts: dict[str, str] = {}
        self._todo: list[str] = []
        #: What the design has of each harness, and what Prism was last told and made of it.
        self._bodies: dict[str, dict[str, Any]] = {}
        self._told: dict[str, dict[str, Any]] = {}
        self._found: dict[str, dict[str, Any]] = {}
        #: Harnesses Prism would not take, such as those another design is linked to, and when they were last tried.
        self._refused: dict[str, float] = {}
        #: What went wrong with a harness in the design, when and what was said of it.
        self._failed: dict[str, tuple[float, set[str]]] = {}
        #: Harnesses whose last read failed, and when: what Prism has of them may be out of date.
        self._unread: dict[str, float] = {}
        #: Bundles to draw as Prism has them, over what was done to them here, by harness.
        self._keep: dict[str, set[str]] = {}
        #: What could not be drawn so last time, and what there was then: it is not tried again before something changes.
        self._tried: dict[str, tuple[Any, ...]] = {}
        self._waiting = False
        self._asked, self._heard = 0.0, time.monotonic()
        #: The revision of the design last read, and the last one noticed.
        self._read_at: int | None = None
        self._noticed: int | None = None
        self._changed_at = self._slow_s = 0.0

    # -- Prism -------------------------------------------------------------

    def step(self, *, once: bool = False) -> None:
        """One look at each side. ``once``: everything there is to do."""
        if once or time.monotonic() - self._asked >= ASK_S:
            self._asked = time.monotonic()
            self._ask()
        due = [] if self._read_only else [h for h in self._todo if time.monotonic() - self._failed.get(h, (-AGAIN_S, set()))[0] >= AGAIN_S]
        waiting, self._waiting = self._waiting, bool(due) and self._busy()
        if self._waiting:
            if not waiting:
                self._say(f"Waiting to draw: finish the sketch or component, or bring {self._design['name']} to the front")
            due = []
        # One at a time: a large system takes minutes to draw the first time, and Prism is to hear from the rest.
        now, later = (due, []) if once else (due[:1], due[1:])
        for harness in now:
            if harness in self._drawings and self._draw(harness):
                self._todo.remove(harness)
        self._look(once)
        for harness in [h for h, at in self._unread.items() if time.monotonic() - at >= SEEN_S]:
            self._read(harness)
        self._tell(once, later)

    def _ask(self) -> None:
        if self._read_only and self._only is not None:
            # Nothing of the harness in Prism is needed to read what is drawn.
            self._add({self._only: self._only})
            return
        system = self._client.get_system_if_changed(self._system, self._etag)
        if system is None:
            return
        view = self._client.get_system_view(self._system, harness=self._only)
        self._view, self._layout, self._etag = view, system["document"].get("layout") or {}, system["etag"]
        found = {h["id"]: h for h in view["harnesses"]}
        if self._only is not None and self._only not in found:
            raise PrismError(404, "system_harness_not_found", "No such harness in this system")
        self._add({h: harness.get("name") or h for h, harness in found.items()})
        places = {p["id"]: p for p in view.get("places") or []}
        for harness in [h for h in self._drawings if h not in found]:
            for kept in (self._drawings, self._bodies, self._told, self._found, self._facts, self._refused, self._failed, self._unread, self._keep, self._tried):
                kept.pop(harness, None)
            self._say(f"{self._design['name']}: {self._names[harness]} is no longer in Prism; its drawing stays")
        self._todo = [h for h in self._todo if h in found]
        unplaced: list[str] = []
        for h, harness in found.items():
            facts = json.dumps([harness.get("name"), harness["ends"], harness.get("bundles"), harness.get("nodes"),
                                [places.get(e.get("patch") or e.get("occ")) for e in harness["ends"]],
                                {k: v for k, v in self._layout.items() if k.startswith(f"{h}/")}], sort_keys=True)
            if self._facts.get(h) != facts:
                self._facts[h] = facts
                self._failed.pop(h, None)
                if h not in self._todo:
                    self._todo.append(h)
                unplaced += [self._named(h, e["name"]) for e in harness["ends"] if e.get("name") and not e.get("at")]
        if unplaced and not self._read_only:
            self._say(f"Not placed in 3D: {_some(unplaced)}")

    def _add(self, names: Mapping[str, str]) -> None:
        for harness, name in names.items():
            self._names[harness] = name
            if harness not in self._drawings:
                self._drawings[harness] = Drawing(self._cad, self._design, self._system, harness, cache=self._cache)
                # It is not in what was read so far.
                self._read_at = None

    def _named(self, harness: str, what: str) -> str:
        return what if self._only is not None else f"{self._names[harness]}: {what}"

    def _put(self, harness: str) -> dict[str, Any] | None:
        """Tell Prism what the design has of a harness. Answers what it makes of it, or None when it will not have it."""
        body, drawing = self._bodies[harness], self._drawings[harness]
        redrawn = sorted(drawing.redrawn)
        try:
            found = self._client.put_harness_cad(self._system, harness, body={**body, "redrawn": redrawn} if redrawn else body)
        except PrismError as failure:
            if self._only is not None or failure.status not in (404, 409, 422):
                raise
            # One harness that cannot be followed does not stop the others.
            if harness not in self._refused:
                self._say(f"{self._design['name']}: {self._names[harness]} is not followed: {failure.detail}")
            self._refused[harness] = time.monotonic()
            self._told.pop(harness, None)
            self._found.pop(harness, None)
            return None
        if self._refused.pop(harness, None) is not None and harness not in self._todo:
            self._todo.append(harness)
        self._told[harness], self._found[harness] = body, found
        drawing.redrawn.difference_update(redrawn)
        self._kept(harness, found.get("keep"))
        return found

    def _kept(self, harness: str, bundles: Iterable[str] | None) -> None:
        if bundles:
            self._keep[harness] = set(bundles)
            if harness not in self._todo and self._tried.get(harness) != (self._keep[harness], self._etag, self._bodies.get(harness)):
                self._todo.append(harness)
        else:
            self._keep.pop(harness, None)
            self._tried.pop(harness, None)

    def _tell(self, once: bool, waiting: list[str]) -> None:
        """What has changed in the design; for the rest, that it is still open. Those ``waiting`` are about to be drawn,
        and told of then."""
        now = time.monotonic()
        changed = [h for h, body in self._bodies.items()
                   if (self._told.get(h) != body or self._drawings[h].redrawn) and h not in waiting and now - self._refused.get(h, -AGAIN_S) >= AGAIN_S]
        for n, harness in enumerate(changed):
            self._put(harness)
            if not once and time.monotonic() - now >= 1 and n + 1 < len(changed):
                # The rest next time, so that Prism hears from all of them often enough.
                changed = changed[:n + 1]
                break
        else:
            if changed and self._found and not waiting:
                self._say(self._summary())
        if len(changed) == len(self._bodies):
            self._heard = now
        elif now - self._heard >= SEEN_S:
            mine = list(self._told)
            try:
                seen = self._client.put_cad_seen(self._system, body={"design": self._id, "harnesses": mine}) if mine else {"harnesses": []}
                still = set(seen["harnesses"])
                for harness in still:
                    self._kept(harness, (seen.get("keep") or {}).get(harness))
            except PrismError as failure:
                # An older Prism wants them whole, and a system that is gone says so then.
                if failure.status not in (404, 405):
                    raise
                still = set()
            for harness in mine:
                if harness not in still:
                    self._put(harness)
            self._heard = time.monotonic()

    @property
    def _id(self) -> str:
        return self._design.get("path") or self._document

    def _summary(self) -> str:
        counts: Counter[str] = Counter()
        wrong: dict[str, list[str]] = {"cannot be measured": [], "drawn twice": [], "branch another way, to accept in Prism": [], "cannot be taken": []}
        for harness, found in self._found.items():
            for bundle in found.get("bundles") or []:
                counts[bundle["state"]] += 1
                if where := {"broken": "cannot be measured", "ambiguous": "drawn twice"}.get(bundle["state"]):
                    wrong[where].append(self._named(harness, bundle["bundle"].upper()))
            shape = found.get("shape") or {}
            if shape.get("state") == "proposed":
                wrong["branch another way, to accept in Prism"].append(self._names[harness])
            elif shape.get("state") == "held":
                wrong["cannot be taken"].append(f"{self._names[harness]} ({_HELD.get(shape.get('reason'), 'unclear')})")
        many = "" if self._only is not None else f"{len(self._found)} {'harness' if len(self._found) == 1 else 'harnesses'}; "
        return (f"{self._design['name']}: {many}{counts['same']} agree, {counts['changed']} differ, {counts['missing']} not routed"
                + "".join(f"; {what}: {_some(names)}" for what, names in wrong.items() if names))

    # -- the design --------------------------------------------------------

    def _busy(self) -> bool:
        return next(iter(self._drawings.values())).busy()

    def _read(self, harness: str, look: Look | None = None) -> bool:
        began = time.monotonic()
        try:
            found = self._drawings[harness].read(look)
        except SolidCraftError as failure:
            self._wrong(harness, "cannot be read", failure)
            self._unread[harness] = time.monotonic()
            return False
        self._unread.pop(harness, None)
        self._bodies[harness] = {"tool": "solidcraft", "draws": not self._read_only, "design": {"id": self._id, "name": self._design["name"]}, **found}
        if len(self._drawings) == 1:
            self._slow_s = time.monotonic() - began
        return True

    def _wrong(self, harness: str, what: str, failure: SolidCraftError) -> None:
        """Say what went wrong with one harness, once. Raised where there is only the one, or SolidCraft is gone."""
        if self._only is not None and what != "not drawn":
            raise failure
        self._cad.revision(self._document)
        said = f"{self._named(harness, what)}: {failure}"
        before = self._failed.get(harness, (0.0, set()))[1]
        if said not in before:
            self._say(said)
        self._failed[harness] = (time.monotonic(), before | {said})

    def _draw(self, harness: str) -> bool:
        """Bring one drawing up to Prism. Whether that is done with."""
        drawing = self._drawings[harness]
        before = self._cad.revision(self._document)
        if (harness not in self._bodies or harness in self._unread or before != self._read_at) and not self._read(harness):
            return False
        for _ in range(3):
            if (found := self._put(harness)) is None:
                # Taken up again once Prism will have it.
                return True
            # What is drawn is never older than the shape Prism answered with: it may have been accepted meanwhile.
            asked = self._etag
            self._ask()
            if harness not in self._drawings:
                return False
            if self._etag == asked:
                break
        shape = found.get("shape") or {}
        # Prism may have had another path of a bundle when it said that one was the same.
        same = [b["bundle"] for b in found.get("bundles") or [] if b["state"] == "same"] if self._etag == asked else []
        redraw = self.to_redraw is None or harness in self.to_redraw
        assert self._view is not None
        done = True
        try:
            drawing.adopt(shape)
            for line in drawing.draw(self._view, self._layout, redraw=redraw, reshaped=shape.get("state") in ("proposed", "held"),
                                     same=same,
                                     keep=self._keep.get(harness, set()) - drawing.redrawn):
                self._say(f"{self._design['name']}: {self._named(harness, line)}")
        except SolidCraftError as failure:
            self._wrong(harness, "not drawn", failure)
            done = False
        else:
            self._failed.pop(harness, None)
            self._drawn(harness)
        after = self._cad.revision(self._document)
        if after != before:
            self._read(harness)
        if (keep := self._keep.get(harness, set())) - drawing.redrawn:
            self._tried[harness] = (keep, self._etag, self._bodies.get(harness))
        # With more than one, someone may have changed another meanwhile, and all are still to be read.
        if len(self._drawings) == 1:
            self._read_at = after
        return done

    def _drawn(self, harness: str) -> None:
        if self.to_redraw is None:
            self.to_redraw = set(self._drawings)
        self.to_redraw.discard(harness)

    def _look(self, once: bool) -> None:
        """Read the design when it has changed: at once after a quiet while, else when it is still."""
        now, at = self._cad.revision(self._document), time.monotonic()
        if now == self._read_at or not self._drawings:
            return
        if now != self._noticed:
            quiet, self._noticed, self._changed_at = at - self._changed_at >= QUIET_S, now, at
            # Where a look takes long, it waits until the design has been still for as long.
            if not once and (not quiet or self._slow_s >= STILL_S):
                return
        elif at - self._changed_at < max(STILL_S, min(self._slow_s, LONGEST_WAIT_S)) and not once:
            return
        look = self._look_at()
        if self._view is not None and not self._read_only and not self._busy():
            moved = False
            for harness, drawing in self._drawings.items():
                try:
                    lines = drawing.follow(self._view, self._layout, look)
                except SolidCraftError as failure:
                    self._wrong(harness, "its ends could not follow", failure)
                    lines, moved = [], True
                for line in lines:
                    moved = True
                    self._say(f"{self._design['name']}: {self._named(harness, line)}")
            if moved:
                now = self._cad.revision(self._document)
                look = self._look_at()
        began = time.monotonic()
        for harness in self._drawings:
            self._read(harness, look)
        self._read_at, self._slow_s = now, time.monotonic() - began

    def _look_at(self) -> Look:
        return next(iter(self._drawings.values())).look()


def _some(names: list[str]) -> str:
    return ", ".join(names[:_NAMED]) + (f" and {len(names) - _NAMED} more" if len(names) > _NAMED else "")
