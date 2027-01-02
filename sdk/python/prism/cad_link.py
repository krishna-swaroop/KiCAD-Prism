"""Keeps a harness and its drawing in SolidCraft in step.

The harness is one 3D sketch: a spline per bundle, sharing a point wherever bundles
meet, so that dragging a branch point takes every bundle on it along. A bundle whose
diameter Prism knows also has a tube, sized by a parameter. What was drawn is noted
in the design (``io.prism.link.`` and the harness), so a saved design is recognised when
it is opened again. Nothing else in the design is touched, and a shape someone has drawn is only
replaced when asked to.

An end starts on its connector and goes where that goes, in Prism or in the design; the shape
someone gave the rest of a bundle stays.

Someone may also shape the harness another way there: a leg that leaves from elsewhere, a
bundle drawn anew. Prism reads what the sketch then says, and once that has been taken the
curves already there become the bundles' own.
"""

from __future__ import annotations

import copy
import json
import math
from collections import Counter
from pathlib import Path
from typing import Any, Collection, Mapping, Sequence

from .cad_place import Placement
from .cad_seats import Seat, arrange, carried, curve, exit_of
from .solidcraft import SolidCraft, SolidCraftError

#: Each harness has a note of its own under this: SolidCraft takes 64 KB a note, and 256 KB in all. Designs from before
#: have them all in one.
KEY = "io.prism.link"
_MOST_NOTED = 60_000
#: Ends closer than this are one point.
MEET_MM = 0.05
#: The samples SolidCraft 0.70 takes from one drawn point of a 3D spline to the next; a straight one has only its ends.
_SAMPLES = 24
_MOST_POINTS = 500
#: The most points Prism takes along one curve.
_MOST_TRACED = 2000
#: What someone has given a bundle in Prism: the points it runs through, and where the branches at its ends are.
Want = list[Any]
NO_WANT: Want = [None, None, None]


def _notes(state: Mapping[str, Any]) -> dict[str, Any]:
    """What is noted of each harness drawn in the design."""
    metadata = state.get("metadata") or {}
    return {**(metadata.get(KEY) or {}), **{key[len(KEY) + 1:].replace(".", "/"): note for key, note in metadata.items() if key.startswith(f"{KEY}.")}}


class Look:
    """A design at one moment, read once for every harness in it."""

    def __init__(self, cad: SolidCraft, document: str, parts: Placement) -> None:
        self._cad, self._document, self._parts = cad, document, parts
        self.state = cad.inspect(document, sketches=True)
        self._curves: dict[int, dict[str, dict[str, Any]]] | None = None
        self._others: list[dict[str, Any]] | None = None
        self._poses: dict[str, Any] | None = None

    def _own(self) -> set[int]:
        found = set()
        for note in _notes(self.state).values():
            if isinstance(note.get("sketch"), int):
                found.add(note["sketch"])
            elif doing := note.get("doing"):
                # A link was cut off before it could note which sketch it had made.
                found |= {s["id"] for s in self.state.get("sketches") or [] if s["id"] not in doing["sketches"] and s["name"] == note.get("name")}
        return found

    def curves(self, sketch: int, wires: Mapping[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
        if self._curves is None:
            own = self._own() | {sketch}
            try:
                self._curves = self._cad.all_curves(self._document, {s["id"]: s["wires"] for s in self.state.get("sketches") or [] if s["id"] in own and s.get("wires")})
            except SolidCraftError:
                # One that cannot be measured fails them all, so each is measured by itself.
                self._curves = {}
        found = self._curves.get(sketch, {})
        return {c: found[c] for c in wires} if wires.keys() <= found.keys() else self._cad.curves(self._document, sketch, list(wires.values()))

    def others(self, sketch: int | None) -> list[dict[str, Any]]:
        """The sketches and cable routes that are no harness's own."""
        if self._others is None:
            own = self._own() | ({sketch} if sketch is not None else set())
            self._others = self._cad.routes(self._document, skip=own or None, state=self.state)
        return list(self._others)

    def poses(self) -> dict[str, Any]:
        if self._poses is None:
            self._poses = self._parts.poses()
        return self._poses


class Drawing:
    """One harness in one open design."""

    def __init__(self, cad: SolidCraft, design: Mapping[str, Any], system: str, harness: str, *, cache: Path) -> None:
        self.cad, self.design, self.document = cad, design, design["document_id"]
        self._owner = f"{system}/{harness}"
        self._harness = harness
        self._cache = cache
        self._seen: dict[str, list[float]] = {}
        #: The notes of an older design, all in one, while this harness's is among them.
        self._older: dict[str, Any] | None = None
        #: Bundles just drawn over what someone had shaped here, which Prism is still to hear of.
        self.redrawn: set[str] = set()
        # The curves as they were when last read point by point, and those points.
        self._read: tuple[list[dict[str, Any]], dict[str, list[list[float]]]] = ([], {})
        self._parts = Placement(cad, design, system, cache=cache, download=lambda *_: None, upload=lambda *_: "", read_only=True)

    def _state(self, *, sketches: bool) -> dict[str, Any]:
        return self.cad.inspect(self.document, sketches=sketches)

    def _drawn(self, state: dict[str, Any] | None = None) -> tuple[dict[str, Any], dict[str, Any] | None, dict[str, dict[str, Any]], dict[str, Any]]:
        """The design's notes, this harness's note, the curves still in its sketch, and the inspected state."""
        inspected = state if state is not None else self._state(sketches=True)
        notes = _notes(inspected)
        older = (inspected.get("metadata") or {}).get(KEY) or {}
        self._older = older if self._owner in older else None
        own = notes.get(self._owner)
        for unsure in own.pop("kept", ()) if own else ():
            # Nobody knows who shaped these, so they are someone's own.
            own.get("first", {}).pop(unsure, None)
        if own and "doing" in own:
            own = self._mended(own, inspected.get("sketches") or [])
        sketch = next((s for s in inspected.get("sketches") or [] if own and s["id"] == own["sketch"]), None)
        return notes, own if sketch else None, {w["id"]: w for w in sketch["wires"]} if sketch else {}, inspected

    def _note(self, notes: dict[str, Any], own: dict[str, Any], **doing: Any) -> None:
        """Keep the harness's note in the design. ``doing``: what is about to be drawn, in case the link is cut off before it is noted."""
        # Without the points, what is found after a cut is taken for someone's own, which is safe.
        for left in (doing, {k: v for k, v in doing.items() if k != "through"}, {k: v for k, v in doing.items() if k not in ("through", "wants")}):
            note = {**own, "doing": left} if left else own
            if len(json.dumps(_short(note), separators=(",", ":"))) < _MOST_NOTED:
                break
        self._store(note)
        if not doing:
            notes[self._owner] = own

    def _store(self, note: Mapping[str, Any] | None) -> None:
        """Keep this harness's note as it is given, or take it out."""
        # SolidCraft takes letters, digits, dots, dashes and underscores.
        key = f"{KEY}.{self._owner.replace('/', '.')}"
        if note is not None:
            self.cad.command("document.metadata.set", self.document, key=key, value=_short(note))
        else:
            self.cad.command("document.metadata.remove", self.document, key=key)
        if self._older is not None:
            self.cad.command("document.metadata.set", self.document, key=KEY, value={o: n for o, n in self._older.items() if o != self._owner})
            self._older = None

    def _mended(self, own: dict[str, Any], sketches: list[dict[str, Any]]) -> dict[str, Any]:
        """The note of a drawing the link was cut off from, by what is in the design now.

        A curve Prism was drawing that runs through the points it was to have is as Prism drew it. Any other was shaped
        since, and is someone's own.
        """
        own = copy.deepcopy(own)
        doing = own.pop("doing")
        planned = doing.get("bundles", ())

        def drawn(sketch: Mapping[str, Any]) -> dict[str, dict[str, Any]]:
            """The curves Prism has drawn in the sketch since the note, by bundle."""
            fresh = [w for w in sketch.get("wires") or [] if w["id"] not in doing.get("wires", ())]
            return {b["id"]: w for b in planned for w in fresh
                    if math.dist(w["start"], b["at"][0]) < MEET_MM and math.dist(w["end"], b["at"][1]) < MEET_MM}

        if own["sketch"] is None:
            sketch = next((s for s in sketches if s["id"] not in doing["sketches"] and drawn(s)), None)
        else:
            sketch = next((s for s in sketches if s["id"] == own["sketch"]), None)
        if sketch is None:
            return own
        own["sketch"], curves, made = sketch["id"], {w["id"]: w for w in sketch["wires"]}, drawn(sketch)
        for bundle in planned:
            if bundle["id"] in made:
                curve, a, b = made[bundle["id"]]["id"], bundle["a"], bundle["b"]
                own["bundles"][bundle["id"]] = {"curves": [curve], "a": a, "b": b}
                own["ends"].setdefault(a, []).append([curve, "start"])
                own["ends"].setdefault(b, []).append([curve, "end"])
        own["ends"] = {p: left for p, ends in own["ends"].items() if (left := [e for e in ends if e[0] in curves])}
        for end, seat in doing["seats"].items():
            held = own["ends"].get(end)
            if held and all(math.dist(curves[c][side], seat[0]) < MEET_MM for c, side in held):
                own.setdefault("seats", {})[end] = seat
        through = {made[name]["id"] if name in made else name: points for name, points in doing.get("through", {}).items()}
        lies = self._lie(own["sketch"], curves, through)
        for c, now in self._measure_curves(own["sketch"], {c: w for c, w in curves.items() if c in through}).items():
            if c in lies:
                own["first"][c] = now
            elif c in own["first"] and not _same(own["first"][c], now):
                del own["first"][c]
        for bundle, want in doing.get("wants", {}).items():
            # One that is as it was before is still to be drawn.
            note = own["bundles"].get(bundle)
            if note and all(c in lies or c in through and c not in own["first"] for c in note["curves"]):
                _shape(own, bundle, want)
        return own

    def _lie(self, sketch: int, curves: Mapping[str, dict[str, Any]], through: Mapping[str, list[list[float]]]) -> set[str]:
        """Those of the curves that run through these points."""
        ends = {c: points for c, points in through.items() if c in curves and points
                and max(math.dist(curves[c]["start"], points[0]), math.dist(curves[c]["end"], points[-1])) < MEET_MM}
        if not ends:
            return set()
        try:
            paths = self.cad.paths(self.document, sketch, self._cache, wires=list(curves.values()))
        except (SolidCraftError, OSError, ValueError):
            return set()
        return {c for c, points in ends.items() if all(_along(paths.get(c, []), p) is not None for p in points)}

    def _open(self, notes: Mapping[str, Any], name: str, /, **params: Any) -> dict[str, Any]:
        """Open a sketch to draw in. One that is refused may be because someone else's is open, which is left as it is."""
        try:
            return self.cad.command(name, self.document, **params)
        except SolidCraftError:
            self._store(notes.get(self._owner))
            raise

    def _take_back(self, notes: Mapping[str, Any]) -> None:
        """Leave the sketch and its note as they were. Without an answer, the note of what was being drawn stays."""
        try:
            self.cad.command("sketch.cancel", self.document)
            self._store(notes.get(self._owner))
        except SolidCraftError:
            pass

    def _measure_curves(self, sketch: int, curves: Mapping[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
        if not curves:
            return {}
        return self.cad.curves(self.document, sketch, list(curves.values()))

    def look(self) -> Look:
        return Look(self.cad, self.document, self._parts)

    def routes(self) -> list[dict[str, Any]]:
        """Every path in the design, the harness's own under their bundles' names.

        A bundle still as Prism first drew it is left out: Layout is not to scale, so
        its length means nothing until someone has moved it.
        """
        look = self.look()
        own, _curves, measured = self._measured(look)
        return self._routes(own, measured, look)

    def read(self, look: Look | None = None) -> dict[str, Any]:
        """The paths and how the harness is drawn, from one look at the design: the open app answers one question a frame."""
        look = look or self.look()
        own, curves, measured = self._measured(look)
        return {"routes": self._routes(own, measured, look), "sketch": self._sketched(own, curves, measured),
                "agreed": sorted(b for b, n in own["bundles"].items() if self._agreed(own, n, measured)) if own else [],
                "shapes": {b: {"points": w[0], "a": w[1], "b": w[2]} for b, w in (own.get("shapes") or {}).items() if b in own["bundles"]} if own else {}}

    @staticmethod
    def _agreed(own: Mapping[str, Any], note: Mapping[str, Any], measured: Mapping[str, Any]) -> bool:
        """Whether a bundle still runs here as Prism last took it."""
        agreed = own.get("agreed") or {}
        return bool(note["curves"]) and all(c in agreed and c in measured and _same(agreed[c], measured[c]) for c in note["curves"])

    def _measured(self, look: Look) -> tuple[dict[str, Any] | None, dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
        _all, own, curves, _state = self._drawn(state=look.state)
        return own, curves, look.curves(own["sketch"], curves) if own and curves else {}

    def _routes(self, own: dict[str, Any] | None, measured: Mapping[str, dict[str, Any]], look: Look) -> list[dict[str, Any]]:
        found = look.others(own["sketch"] if own else None)
        if own:
            users = Counter(c for note in own["bundles"].values() for c in note["curves"])
            for bundle, note in own["bundles"].items():
                # A curve two bundles lie along has no one length.
                if all(c in measured and users[c] == 1 for c in note["curves"]) and not any(_same(own["first"].get(c), measured[c]) for c in note["curves"]):
                    found.append({"name": f"{self._harness}/{bundle}", "curves": [measured[c] for c in note["curves"]]})
            found += [{"name": f"{own['name']} {c}", "curves": [curve]} for c, curve in measured.items() if c not in users]
        return found

    def sketch(self) -> dict[str, Any] | None:
        """How the harness is drawn now, for Prism to tell where it branches."""
        own, curves, measured = self._measured(self.look())
        return self._sketched(own, curves, measured)

    def _sketched(self, own: dict[str, Any] | None, curves: Mapping[str, Any], measured: Mapping[str, dict[str, Any]]) -> dict[str, Any] | None:
        if not own:
            return None
        pieces = [{"curve": c, **found, "asDrawn": _same(own["first"].get(c), found)} for c, found in measured.items()]
        if _parts(pieces) > 1 or not all(p["asDrawn"] for p in pieces):
            pieces = self._traced(own["sketch"], pieces, list(curves.values()))
        return {"pieces": pieces, "places": self._places(own, curves),
                "drawn": [{"bundle": b, "a": n["a"], "b": n["b"], "curves": n["curves"]} for b, n in own["bundles"].items()]}

    def _traced(self, sketch: int, pieces: list[dict[str, Any]], wires: list[dict[str, Any]] | None = None) -> list[dict[str, Any]]:
        """The curves with the points along them, cut wherever another one ends partway."""
        # Reading the points takes a copy of the whole design.
        if self._read[0] != pieces:
            try:
                self._read = (pieces, self.cad.paths(self.document, sketch, self._cache, wires=wires))
            except (SolidCraftError, OSError, ValueError):
                return pieces
        paths = self._read[1]
        ends = [(p["curve"], p[side]) for p in pieces for side in ("from", "to")]
        out = []
        for piece in pieces:
            path = paths.get(piece["curve"], [])
            whole = sum(math.dist(p, q) for p, q in zip(path, path[1:]))
            stops = {}
            for other, end in ends:
                if other == piece["curve"] or min(math.dist(end, piece["from"]), math.dist(end, piece["to"])) < MEET_MM:
                    continue
                along = _along(path, end)
                if along is not None:
                    stops.setdefault(round(along, 1), (along, end))
            at, start = 0.0, piece["from"]
            for along, end in [*sorted(stops.values(), key=lambda s: s[0]), (whole, piece["to"])]:
                share = (along - at) / whole if whole else 1.0
                part = {**piece, "from": start, "to": end, "lengthMm": piece["lengthMm"] * share}
                if not piece["asDrawn"] and len(path) > 1:
                    part["points"] = _thinned(_between(path, at, along, start, end))
                out.append(part)
                at, start = along, end
        return out

    def _places(self, own: Mapping[str, Any], curves: Mapping[str, Any]) -> dict[str, list[float]]:
        """Where each point is: where most of the curves that ended on it still do, else where it was last seen."""
        places = {}
        for point, ends in own["ends"].items():
            now = [curves[c][side] for c, side in ends if c in curves]
            if now:
                best = Counter(tuple(round(v, 2) for v in p) for p in now).most_common(1)[0][0]
                self._seen[point] = next(p for p in now if tuple(round(v, 2) for v in p) == best)
            first = next((own["first"][c]["from" if side == "start" else "to"] for c, side in ends if c in own["first"]), None)
            place = self._seen.get(point, first)
            if place is not None:
                places[point] = place
        return places

    def adopt(self, shape: Mapping[str, Any] | None) -> bool:
        """Note which curves each bundle runs along, once Prism has the harness as it is drawn."""
        if not shape or shape["state"] != "same":
            return False
        notes, own, curves, _state = self._drawn()
        if not own:
            return False
        bundles = {b["id"]: {"curves": b["curves"], "a": b["a"], "b": b["b"]} for b in shape["bundles"]}
        if bundles == {b: {k: n[k] for k in ("curves", "a", "b")} for b, n in own["bundles"].items()}:
            return False
        for bundle, note in own["bundles"].items():
            if bundle in bundles and note["curves"] == bundles[bundle]["curves"]:
                bundles[bundle] = {**note, **bundles[bundle]}
            else:
                self._untube(bundle, note)
        own["bundles"] = bundles
        own["ends"] = {point: [[c, side] for c, wire in curves.items() for side in ("start", "end") if math.dist(wire[side], at) < MEET_MM]
                       for point, at in shape["points"].items()}
        own["first"] = {c: first for c, first in own["first"].items() if c in curves}
        self._note(notes, own)
        return True

    def _untube(self, bundle: str, note: Mapping[str, Any]) -> None:
        if note.get("tube") is not None:
            # Someone may have deleted either by hand.
            for name, what, gone in (("timeline.delete", {"feature": note["tube"]}, "no feature"),
                                     ("parameters.change", {"delete": self._parameter(bundle)}, "unknown parameter")):
                try:
                    self.cad.command(name, self.document, **what)
                except SolidCraftError as failure:
                    if gone not in str(failure):
                        raise

    def busy(self) -> bool:
        """Whether someone is in a sketch, a component or another design, where drawing would get in their way or land.
        The link that brings the parts in works inside one component after another."""
        active = any(d["document_id"] == self.document and d.get("active") for d in self.cad.designs())
        return (not active or self._state(sketches=False).get("active_sketch") is not None
                or bool(self.cad.command("component.list", self.document).get("active")))

    def follow(self, view: Mapping[str, Any], layout: Mapping[str, Any], look: Look | None = None) -> list[str]:
        """Take the ends to where their connectors now are in the design."""
        harness = next(h for h in view["harnesses"] if h["id"] == self._harness)
        seats = self._seats(view, harness, look)
        notes, own, curves, _state = self._drawn(state=look.state if look else None) if seats else ({}, None, {}, {})
        if own and "doing" in notes[self._owner]:
            self._note(notes, own)
        return self._followed(notes, own, curves, harness, seats, _flat(layout, harness)) if own else []

    def _followed(self, notes: dict[str, Any], own: dict[str, Any], curves: Mapping[str, dict[str, Any]], harness: Mapping[str, Any],
                  seats: Mapping[str, Seat], flat: Mapping[str, list[float]]) -> list[str]:
        moved = self._follow(notes, own, curves, {e["id"] for e in harness["ends"]}, seats, flat)
        if not moved:
            return []
        self._note(notes, own)
        return [f"moved the ends of {own['name']} at {', '.join(e['name'] or e['id'].upper() for e in harness['ends'] if e['id'] in moved)}"]

    def draw(self, view: Mapping[str, Any], layout: Mapping[str, Any], *, redraw: bool = False, reshaped: bool = False,
             same: Collection[str] = (), keep: Collection[str] = ()) -> list[str]:
        """Bring the drawing up to the harness: missing bundles, what was shaped in Prism, then diameters. Says what was done and
        what was not.

        While it is ``reshaped``, someone has drawn it another way that Prism has not taken, and nothing is added to it. Prism has the
        ``same`` bundles as they are here, and those to ``keep`` are drawn as it has them whatever was done to them here.
        """
        harness = next(h for h in view["harnesses"] if h["id"] == self._harness)
        bundles = {b["id"]: b for b in harness["bundles"]}
        notes, own, curves, _state = self._drawn()
        if own and "doing" in notes[self._owner]:
            self._note(notes, own)
        own = own or {"sketch": None, "name": harness["name"], "bundles": {}, "ends": {}, "first": {}, "seats": {}}
        seats, flat = self._seats(view, harness), _flat(layout, harness)
        said = [] if redraw and reshaped else self._followed(notes, own, curves, harness, seats, flat)
        if said:
            curves = self._wires(own)
        if reshaped and not redraw:
            return [*said, f"{own['name']} is drawn another way here; accept it in Prism, or run with --redraw to replace it", *self._tubes(own, bundles, notes)]
        drawn = {b: n for b, n in own["bundles"].items() if all(c in curves for c in n["curves"])}
        # A length alone may be the same by chance.
        from_cad = {b["id"] for b in harness["bundles"] if (b.get("run") or {}).get("source") == "cad"}
        if taken := [c for b in same if b in drawn and b in from_cad for c in drawn[b]["curves"]]:
            now = self._measure_curves(own["sketch"], {c: curves[c] for c in taken})
            was = own.get("agreed") or {}
            if any(not _same(was.get(c), now[c]) for c in taken):
                own["agreed"] = {**was, **now}
                self._note(notes, own)
        put = _put(harness)
        on_cad = _on_cad(harness)
        wants = {b: _want(bundle, put, on_cad, (own.get("shapes") or {}).get(b, NO_WANT)) for b, bundle in bundles.items()}
        stale = [b for b, n in drawn.items() if b not in bundles or {n["a"], n["b"]} != {bundles[b]["a"], bundles[b]["b"]}]
        if stale and not redraw:
            said.append(f"{_names(stale)} changed shape in Prism; run with --redraw to replace what is drawn")
        # A point is where the bundles that keep their shape have it, else on its connector.
        kept = {p for bundle, note in drawn.items() if bundle not in stale for p in (note["a"], note["b"])}
        at = {**put, **{p: place for p, place in self._places(own, curves).items() if p in kept}}
        replaced = stale if redraw else []
        if redraw and reshaped:
            replaced, at = list(own["bundles"]), dict(put)
        missing = [b for b in bundles if b not in drawn or b in replaced]
        # A bundle next to one that has changed waits for it, or it would meet the old shape.
        if stale and not redraw:
            loose = {p for b in stale for p in (drawn[b]["a"], drawn[b]["b"], *(bundles[b][s] for s in "ab" if b in bundles))}
            missing = [b for b in missing if not loose & {bundles[b]["a"], bundles[b]["b"]}]
        if missing or replaced:
            places = arrange([(b["a"], b["b"]) for b in bundles.values()], {e["id"] for e in harness["ends"]},
                             {**{e: list(s[0]) for e, s in seats.items()}, **at}, flat)
            self._sketch(notes, own, replaced, list(curves) if redraw and reshaped else [c for b in replaced for c in own["bundles"][b]["curves"]],
                         [bundles[b] for b in missing], places, seats, wants)
            curves = self._wires(own)
            added_wires = {own["bundles"][b]["curves"][0]: curves[own["bundles"][b]["curves"][0]] for b in missing}
            own["first"].update(self._measure_curves(own["sketch"], added_wires))
            self._note(notes, own)
            if missing:
                said.append(f"drew {_names(missing)}")
        if not stale or redraw:
            said += self._reshape(notes, own, curves, harness, wants, put, seats, flat, set(keep))
        said += self._tubes(own, bundles, notes)
        return said

    def _sketch(self, notes: Mapping[str, Any], own: dict[str, Any], replaced: list[str], curves: list[str], bundles: list[Mapping[str, Any]],
                places: Mapping[str, list[float]], seats: Mapping[str, Seat], wants: Mapping[str, Want]) -> None:
        run, before = self.cad.command, copy.deepcopy(notes)
        for bundle in replaced:
            self._untube(bundle, own["bundles"][bundle])
        now = self._state(sketches=True).get("sketches") or []
        through = {b["id"]: curve(places[b["a"]], places[b["b"]], seats.get(b["a"]), seats.get(b["b"]), wants[b["id"]][0]) for b in bundles}
        drawn = {b["id"]: _reached(wants[b["id"]], places[b["a"]], places[b["b"]]) for b in bundles}
        self._note({**notes}, own, wants=drawn, sketches=[s["id"] for s in now], wires=[w["id"] for s in now if s["id"] == own["sketch"] for w in s.get("wires") or []],
                   bundles=[{"id": b["id"], "a": b["a"], "b": b["b"], "at": [list(places[b["a"]]), list(places[b["b"]])]} for b in bundles], through=_near(through),
                   seats={p: [*map(list, seats[p])] for b in bundles for p in (b["a"], b["b"]) if p in seats})
        if own["sketch"] is None:
            own["sketch"] = self._open(before, "sketch.create3d", name=own["name"])["sketch"]
        else:
            self._open(before, "sketch.edit", sketch=own["sketch"])
        try:
            gone = list(dict.fromkeys(curves))
            if gone:
                run("sketch.delete", self.document, entities=gone)
            for bundle in replaced:
                del own["bundles"][bundle]
            own["first"] = {c: first for c, first in own["first"].items() if c not in gone}
            own["ends"] = {p: left for p, ends in own["ends"].items() if (left := [e for e in ends if e[0] not in gone])}
            for bundle in bundles:
                a, b = bundle["a"], bundle["b"]
                made, = run("sketch.spline3d", self.document, points=through[bundle["id"]])["curves"]
                _shape(own, bundle["id"], drawn[bundle["id"]])
                own["bundles"][bundle["id"]] = {"curves": [made], "a": a, "b": b}
                own["ends"].setdefault(a, []).append([made, "start"])
                own["ends"].setdefault(b, []).append([made, "end"])
                own.setdefault("seats", {}).update({p: [*map(list, seats[p])] for p in (a, b) if p in seats})
        except BaseException:
            self._take_back(before)
            raise
        run("sketch.finish", self.document)

    def _reshape(self, notes: dict[str, Any], own: dict[str, Any], curves: Mapping[str, dict[str, Any]], harness: Mapping[str, Any],
                 wants: Mapping[str, Want], put: Mapping[str, list[float]], seats: Mapping[str, Seat], flat: Mapping[str, list[float]],
                 keep: set[str]) -> list[str]:
        """Draw anew what has been shaped in Prism since. What someone has shaped here since Prism last had it stays, unless it
        is one to ``keep`` as Prism has it."""
        shapes, drawn = own.get("shapes") or {}, {b: n for b, n in own["bundles"].items() if b in wants and all(c in curves for c in n["curves"])}
        # A bundle Prism has from a design runs there as it does here, or did.
        from_cad = {b["id"] for b in harness["bundles"] if (b.get("run") or {}).get("source") == "cad"}
        was = copy.deepcopy((own.get("shapes"), own.get("taken"), own.get("agreed")))
        self._taken(own, drawn, from_cad, wants, harness)
        shapes = own.get("shapes") or {}
        noted = {b: list(shapes.get(b, NO_WANT)) for b in drawn}
        on: dict[str, set[str]] = {}
        for b, note in drawn.items():
            for p in (note["a"], note["b"]):
                on.setdefault(p, set()).add(b)
        here = self._places(own, curves)

        def there(want: Sequence[float], point: str) -> bool:
            return point in here and math.dist(want, here[point]) < MEET_MM

        sides = ((1, "a"), (2, "b"))
        for b in [b for b in drawn if b not in from_cad and (b in keep or wants[b] != noted[b])]:
            for k, side in sides:
                p = drawn[b][side]
                if wants[b][k] is not None and not there(wants[b][k], p):
                    # Someone has taken the branch elsewhere here, so nothing on it is as Prism has it.
                    for other in on[p] - from_cad:
                        noted[other][next(n for n, s in sides if drawn[other][s] == p)] = None
        for b, shape in noted.items():
            _shape(own, b, shape)
        if was != (own.get("shapes"), own.get("taken"), own.get("agreed")):
            self._note(notes, own)
        changed = [b for b in drawn if b not in from_cad and (b in keep or wants[b] != noted[b])]
        if not changed:
            return []
        measured = self._measure_curves(own["sketch"], {c: curves[c] for b in changed for c in drawn[b]["curves"]})
        plain = {b for b in changed if all(_same(own["first"].get(c), measured[c]) for c in drawn[b]["curves"])}
        go = {b for b in changed if b in keep or b in plain or self._agreed(own, drawn[b], measured)}
        held = [b for b in changed if b not in go]
        said = [f"{_names(held)} changed here and in Prism; choose which to keep there"] if held else []
        # A branch goes only when everything on it may, and what is to go to it waits until then. An end is back on its connector.
        while stuck := {b for b in go for k, side in sides if wants[b][k] is not None and wants[b][k] != noted[b][k]
                        and not on[drawn[b][side]] <= go and not there(wants[b][k], drawn[b][side])}:
            go -= stuck
        if not go:
            return said
        free = {p for p, bundles in on.items() if bundles <= go}
        fixed = {**put, **{e: list(seat[0]) for e, seat in seats.items()}}
        known = {**{p: at for p, at in here.items() if p not in free}, **{p: fixed[p] for p in free if p in fixed}}
        points = {p: flat.get(p, at) for p, at in here.items()}
        places = arrange([(n["a"], n["b"]) for n in own["bundles"].values() if n["a"] in points and n["b"] in points],
                         {e["id"] for e in harness["ends"]}, known, points)
        through = {b: curve(places[drawn[b]["a"]], places[drawn[b]["b"]], seats.get(drawn[b]["a"]), seats.get(drawn[b]["b"]), wants[b][0]) for b in go}
        # Points that only move take the tube along. Another number of them needs another curve.
        moved = [b for b in sorted(go) if len(drawn[b]["curves"]) == 1 and self._size(drawn[b]["curves"][0], curves[drawn[b]["curves"][0]].get("points")) == len(through[b])]
        anew = [b for b in sorted(go) if b not in moved]
        if moved:
            was_noted = copy.deepcopy(notes)
            self._note({**notes}, own, seats={}, wants={b: wants[b] for b in moved}, through=_near({drawn[b]["curves"][0]: through[b] for b in moved}))
            self._open(was_noted, "sketch.edit", sketch=own["sketch"])
            try:
                for b in moved:
                    for index, to in enumerate(through[b]):
                        self.cad.command("sketch.move3d", self.document, wire=drawn[b]["curves"][0], index=index, to=to)
            except BaseException:
                self._take_back(was_noted)
                raise
            self.cad.command("sketch.finish", self.document)
            for b in moved:
                _shape(own, b, wants[b])
        if anew:
            by_id = {b["id"]: b for b in harness["bundles"]}
            self._sketch(notes, own, anew, [c for b in anew for c in drawn[b]["curves"]], [by_id[b] for b in anew], places, seats, wants)
        now = self._wires(own)
        mine = [c for b in go for c in own["bundles"][b]["curves"]]
        own["first"].update(self._measure_curves(own["sketch"], {c: now[c] for c in mine if c in now}))
        own["agreed"] = {c: at for c, at in (own.get("agreed") or {}).items() if c in now and c not in mine}
        own["taken"] = {b: was for b, was in (own.get("taken") or {}).items() if b in own["bundles"] and b not in go}
        self._note(notes, own)
        self.redrawn |= go & keep
        return [*said, f"shaped {_names(sorted(go))} as in Prism"]

    @staticmethod
    def _taken(own: dict[str, Any], drawn: Mapping[str, Mapping[str, Any]], from_cad: set[str], wants: Mapping[str, Want], harness: Mapping[str, Any]) -> None:
        """Remember what a bundle was drawn from while Prism has its path from here. Undoing that, or typing a length, gives it no
        other shape in Prism: what is here is again something to take."""
        taken = own.setdefault("taken", {})
        at = {n["id"]: n.get("at") for n in harness.get("nodes") or []}
        for bundle, note in drawn.items():
            put = [at.get(note["a"]), at.get(note["b"])]
            if bundle in from_cad:
                before = taken.get(bundle) or (own.get("shapes") or {}).get(bundle, NO_WANT)
                taken[bundle] = [before[0], *put]
                _shape(own, bundle, NO_WANT)
            elif was := taken.pop(bundle, None):
                if wants[bundle][0] in (None, was[0]) and put == was[1:]:
                    if wants[bundle][0] is None:
                        # Its points may still come back.
                        taken[bundle] = was
                    _shape(own, bundle, wants[bundle])
                    own["agreed"] = {c: now for c, now in (own.get("agreed") or {}).items() if c not in note["curves"]}

    def _wires(self, own: Mapping[str, Any]) -> dict[str, dict[str, Any]]:
        return {w["id"]: w for w in next(s for s in self._state(sketches=True)["sketches"] if s["id"] == own["sketch"])["wires"]}

    def _seats(self, view: Mapping[str, Any], harness: Mapping[str, Any], look: Look | None = None) -> dict[str, Seat]:
        """Where each end's connector is. A part moved in the design counts before Prism has taken the move."""
        seats = {e["id"]: (e["at"]["pointMm"], e["at"]["normal"]) for e in harness["ends"] if e.get("at")}
        if not seats:
            return {}
        was, now = {p["id"]: p for p in view.get("places") or []}, look.poses() if look else self._parts.poses()
        on = {e["id"]: e.get("patch") or e.get("occ") for e in harness["ends"]}
        return {e: carried(seat, was[on[e]], now[on[e]]) if on[e] in was and on[e] in now else seat for e, seat in seats.items()}

    def _follow(self, notes: Mapping[str, Any], own: dict[str, Any], curves: Mapping[str, dict[str, Any]], ends: set[str],
                seats: Mapping[str, Seat], flat: Mapping[str, list[float]]) -> list[str]:
        """Take each end to where its connector now is, and say which went.

        An end someone has taken off its connector stays where they put it. A curve still as Prism
        drew it is drawn anew between its ends; any other keeps its shape but for the ends.
        """
        before = own.setdefault("seats", {})
        if not any(e in own["ends"] and _shifted(before.get(e), s) for e, s in seats.items()):
            return []
        measured = self._measure_curves(own["sketch"], curves)
        fresh = {c for c, now in measured.items() if _same(own["first"].get(c), now)}
        # Of those, the ones that may be drawn anew.
        plain = fresh

        def goes(end: str) -> bool:
            held = [(c, side) for c, side in own["ends"].get(end, []) if c in measured]
            if not held or not _shifted(before.get(end), seats[end]):
                return False
            if end not in before:
                # Drawn before ends had a place of their own.
                return all(c in plain for c, _ in held)
            return all(math.dist(curves[c][side], before[end][0]) < MEET_MM for c, side in held)

        moved = [e for e in seats if goes(e)]
        if not moved:
            return []
        held = self._places(own, curves)
        shaped = {p for p, at in own["ends"].items() if any(c in measured and c not in plain for c, _ in at)}
        known = {p: at for p, at in held.items() if p not in moved and (p in shaped or p in seats or p in before)}
        known |= {e: list(seats[e][0]) for e in moved}
        # A branch someone has put somewhere in Prism stays there.
        known |= {p: at for b, (_, *put) in (own.get("shapes") or {}).items() if b in own["bundles"]
                  for p, at in zip((own["bundles"][b]["a"], own["bundles"][b]["b"]), put) if at and p in held and p not in shaped}
        points = {p: flat.get(p, at) for p, at in held.items()}
        edges = [(n["a"], n["b"]) for n in own["bundles"].values() if n["a"] in points and n["b"] in points]
        places = arrange(edges, ends, known, points)
        on: dict[str, dict[str, str]] = {}
        for point, at in own["ends"].items():
            for c, side in at:
                on.setdefault(c, {})[side] = point
        moved_set = set(moved)
        shaped_by = {n["curves"][0]: (own.get("shapes") or {}).get(b, NO_WANT)[0] for b, n in own["bundles"].items() if len(n["curves"]) == 1}
        run, was_noted = self.cad.command, copy.deepcopy(notes)
        ends_of = {c: curve(places[on_c["start"]], places[on_c["end"]], seats.get(on_c["start"]), seats.get(on_c["end"]), shaped_by.get(c))
                   for c, on_c in on.items() if c in plain and len(on_c) == 2 and (
                       moved_set & {*on_c.values()} or any(math.dist(places[p], curves[c][side]) > MEET_MM for side, p in on_c.items()))}
        agreed = own.get("agreed") or {}
        as_taken = {c for c, now in measured.items() if c in agreed and _same(agreed[c], now)}
        self._note({**notes}, own, through=_near(ends_of), seats={e: [*map(list, seats[e])] for e in moved})
        # Keep move3d sequential outside batch so SolidCraft's MCP lock is not held across sketch.finish's pipe rebuild.
        self._open(was_noted, "sketch.edit", sketch=own["sketch"])
        try:
            for c, sides in on.items():
                if c not in measured or len(sides) < 2 or c in plain and c not in ends_of:
                    continue
                a, b = sides["start"], sides["end"]
                size = self._size(c, curves[c].get("points")) if c in plain or {a, b} & moved_set else 0
                through = curve(places[a], places[b], seats.get(a), seats.get(b), shaped_by.get(c))
                if c in plain and size == len(through):
                    for index, to in enumerate(through):
                        run("sketch.move3d", self.document, wire=c, index=index, to=to)
                    continue
                for end, other, index, inner in ((a, b, 0, 1), (b, a, size - 1, size - 2)):
                    if end in moved:
                        for step in self._shift_steps(c, index, inner if size > 3 else None, before.get(end), seats[end], places[other]):
                            run(step["id"], self.document, **step["params"])
        except BaseException:
            self._take_back(was_noted)
            raise
        run("sketch.finish", self.document)
        now = self._wires(own)
        fresh_wires = {c: now[c] for c in fresh if c in now}
        own["first"].update(self._measure_curves(own["sketch"], fresh_wires))
        if as_taken:
            own["agreed"] = {**agreed, **self._measure_curves(own["sketch"], {c: now[c] for c in as_taken if c in now})}
        before.update({e: [*map(list, seats[e])] for e in moved})
        return moved

    def _shift_steps(self, wire: str, index: int, inner: int | None, was: Any, seat: Seat, other: list[float]) -> list[dict[str, Any]]:
        """Move commands for a curve's end and the point that keeps it straight out of the connector."""
        steps = [{"id": "sketch.move3d", "params": {"wire": wire, "index": index, "to": list(seat[0])}}]
        if inner is None:
            return steps
        if was and math.dist(was[1], seat[1]) < 1e-3:
            steps.append({"id": "sketch.move3d", "params": {"wire": wire, "index": inner, "by": [p - q for p, q in zip(seat[0], was[0])]}})
        else:
            steps.append({"id": "sketch.move3d", "params": {"wire": wire, "index": inner, "to": exit_of(seat, other)}})
        return steps

    def _size(self, wire: str, sampled: int | None) -> int:
        """How many points a curve goes through, from how many it is ``sampled`` at.

        If that does not divide, ask for one point after another until SolidCraft refuses, which shows as an error in its window.
        """
        if sampled == 2:
            return 2
        if sampled and sampled > _SAMPLES and (sampled - 1) % _SAMPLES == 0:
            return (sampled - 1) // _SAMPLES + 1
        size = 0
        while size < _MOST_POINTS:
            try:
                self.cad.command("sketch.move3d", self.document, wire=wire, index=size, by=[0, 0, 0])
            except SolidCraftError:
                break
            size += 1
        return size

    def _parameter(self, bundle: str) -> str:
        return f"{self._harness}_{bundle}_od"

    def _left(self, parameter: str, curves: list[str]) -> int | None:
        """The tube an undo in SolidCraft left behind when it took the note of it back. A parameter without its tube goes."""
        state = self.cad.command("document.inspect", self.document, timeline="summary")
        if all(p["name"] != parameter for p in state.get("params", ())):
            return None
        for feature in state["timeline"]:
            if feature["type"] == "PipeFeature":
                made = self.cad.command("timeline.inspect", self.document, feature=feature["id"])["definition"]
                if made.get("diameter") == parameter:
                    if made["path"] == list(curves):
                        return feature["id"]
                    self.cad.command("timeline.delete", self.document, feature=feature["id"])
        self.cad.command("parameters.change", self.document, delete=parameter)
        return None

    def _tubes(self, own: dict[str, Any], bundles: Mapping[str, Mapping[str, Any]], notes: dict[str, Any]) -> list[str]:
        """Give each bundle of known diameter a tube, and keep the ones there are to size."""
        said, sized, made, taken = [], [], False, set()
        param_batch: list[tuple[str, dict[str, Any], float]] = []
        # Bundles along one curve share a tube, as thick as the thickest.
        for bundle, note in sorted(own["bundles"].items(), key=lambda item: "mm" not in item[1]):
            if taken & set(note["curves"]):
                continue
            taken |= set(note["curves"])
            along = [b for b, n in own["bundles"].items() if set(n["curves"]) & set(note["curves"])]
            diameter = max((bundles.get(b, {}).get("diameterMm") or 0 for b in along), default=0)
            if not diameter or note.get("mm") == diameter:
                continue
            parameter = self._parameter(bundle)
            if "mm" in note:
                param_batch.append((bundle, note, diameter))
                continue
            try:
                if (left := self._left(parameter, note["curves"])) is not None:
                    self.cad.command("parameters.change", self.document, name=parameter, expression=f"{diameter} mm")
                    note["tube"] = left
                else:
                    self.cad.command("parameters.add", self.document, name=parameter, expression=f"{diameter} mm")
                    try:
                        made_tube = self.cad.command("solid.pipe", self.document, path_sketch=own["sketch"], path=note["curves"], diameter=parameter,
                                         operation="new", name=bundle.upper(), body_name=bundle.upper())
                    except SolidCraftError:
                        self.cad.command("parameters.change", self.document, delete=parameter)
                        raise
                    note["tube"] = made_tube["feature"]
            except SolidCraftError as failure:
                said.append(f"{bundle.upper()} has no tube: {failure}")
                continue
            note["mm"], made = diameter, True
            sized.append(bundle)
        if param_batch:
            steps = [{"id": "parameters.change", "params": {"name": self._parameter(b), "expression": f"{d} mm"}}
                     for b, _n, d in param_batch]
            try:
                self.cad.batch(steps, self.document, coalesce_parameters=True)
                for b, n, d in param_batch:
                    n["mm"], made = d, True
                    sized.append(b)
            except SolidCraftError as failure:
                said.append(f"{_names([b for b, _, _ in param_batch])} not resized: {failure}")
        if made:
            self._note(notes, own)
            said.append(f"sized {_names(sized)}")
        return said


def _on_cad(harness: Mapping[str, Any]) -> set[str]:
    """The ends of the bundles shaped in CAD."""
    return {p for b in harness["bundles"] if (b.get("run") or {}).get("source") == "cad" for p in (b["a"], b["b"])}


def _put(harness: Mapping[str, Any]) -> dict[str, list[float]]:
    """The branches someone has put somewhere in Prism. One on a bundle shaped in CAD is where that ends."""
    on_cad = _on_cad(harness)
    return {n["id"]: list(n["at"]) for n in harness.get("nodes") or [] if n.get("at") and n["id"] not in on_cad}


def _want(bundle: Mapping[str, Any], put: Mapping[str, list[float]], on_cad: Collection[str], was: Want) -> Want:
    """What a bundle is to be drawn from. A branch that is now where CAD has it asks for nothing new."""
    points = bundle.get("points")
    return [[list(p) for p in points] if points is not None else None,
            *(was[k] if bundle[side] in on_cad else put.get(bundle[side]) for k, side in ((1, "a"), (2, "b")))]


def _reached(want: Want, a: Sequence[float], b: Sequence[float]) -> Want:
    """What has been drawn of a want with its ends here: a branch others hold somewhere else has still to go."""
    return [want[0], *(at if at and math.dist(at, here) < MEET_MM else None for at, here in zip(want[1:], (a, b)))]


def _near(through: Mapping[str, list[Any]]) -> dict[str, list[Any]]:
    """The points near enough to know a curve by: a note holds only so much."""
    return {c: [[round(v, 2) for v in p] for p in points] for c, points in through.items()}


def _shape(own: dict[str, Any], bundle: str, want: Want) -> None:
    """Note what a bundle was drawn from."""
    shapes = own.setdefault("shapes", {})
    if want == NO_WANT:
        shapes.pop(bundle, None)
    else:
        shapes[bundle] = want


def _short(value: Any) -> Any:
    """A note without the digits nobody reads: a design holds 256 KB of them."""
    if isinstance(value, float):
        return round(value, 5)
    if isinstance(value, Mapping):
        return {key: _short(v) for key, v in value.items()}
    return [_short(v) for v in value] if isinstance(value, (list, tuple)) else value


def _parts(pieces: list[dict[str, Any]]) -> int:
    """How many separate pieces the curves make, end to end."""
    groups: list[list[list[float]]] = []
    for piece in pieces:
        ends = [piece["from"], piece["to"]]
        on = [g for g in groups if any(math.dist(p, q) < MEET_MM for p in g for q in ends)]
        groups = [g for g in groups if g not in on] + [[*ends, *(p for g in on for p in g)]]
    return len(groups)


def _along(path: list[list[float]], point: list[float]) -> float | None:
    """How far along the path the point lies, or None when it is not on it."""
    best, at = None, 0.0
    for p, q in zip(path, path[1:]):
        size = math.dist(p, q)
        t = min(1.0, max(0.0, sum((w - u) * (v - u) for u, v, w in zip(p, q, point)) / size**2)) if size else 0.0
        gap = math.dist(point, [u + (v - u) * t for u, v in zip(p, q)])
        # A curve bulges a little from the straight lines between its points.
        if gap <= max(MEET_MM, 0.03 * size) and (best is None or gap < best[0]):
            best = (gap, at + size * t)
        at += size
    return best and best[1]


def _between(path: list[list[float]], first: float, last: float, start: list[float], end: list[float]) -> list[list[float]]:
    """The path from one distance along it to another, where the points ``start`` and ``end`` are."""
    at, inside = 0.0, []
    for p, q in zip(path, path[1:]):
        at += math.dist(p, q)
        if first + 0.01 < at < last - 0.01:
            inside.append(q)
    return [start, *inside, end]


def _thinned(path: list[list[float]]) -> list[list[float]]:
    """At most as many points as Prism takes, evenly picked."""
    step = max(1, math.ceil((len(path) - 1) / (_MOST_TRACED - 1)))
    return [*path[:-1:step], path[-1]]


def _shifted(was: Any, now: Seat) -> bool:
    return not was or math.dist(was[0], now[0]) > 0.01 or math.dist(was[1], now[1]) > 1e-3


def _same(first: Mapping[str, Any] | None, now: Mapping[str, Any]) -> bool:
    """Whether a curve is as it was first drawn, to a hundredth of a millimetre."""
    if first is None:
        return False
    was, new = ([*c["from"], *c["to"], c["lengthMm"]] for c in (first, now))
    return all(abs(p - q) < 0.01 for p, q in zip(was, new))


def _names(bundles: list[str]) -> str:
    return ", ".join(b.upper() for b in bundles)


def _flat(layout: Mapping[str, Any], harness: Mapping[str, Any]) -> dict[str, list[float]]:
    points = [e["id"] for e in (*harness["ends"], *harness["nodes"])]
    return {p: _place(layout, harness["id"], p, points) for p in points}


def _place(layout: Mapping[str, Any], harness: str, point: str, points: list[str]) -> list[float]:
    """Where Layout has the point, on the ground plane; round a circle when nobody has laid it out."""
    placed = layout.get(f"{harness}/{point}") or {}
    if "lx" in placed and "ly" in placed:
        return [float(placed["lx"]), -float(placed["ly"]), 0.0]
    turn = 2 * math.pi * points.index(point) / len(points)
    return [round(150 * math.cos(turn), 3), round(150 * math.sin(turn), 3), 0.0]
