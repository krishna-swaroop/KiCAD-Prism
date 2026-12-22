"""Keeps a harness and its drawing in SolidCraft in step.

The harness is one 3D sketch: a spline per bundle, sharing a point wherever bundles
meet, so that dragging a branch point takes every bundle on it along. A bundle whose
diameter Prism knows also has a tube, sized by a parameter. What was drawn is noted
in the design (``io.prism.link``), so a saved design is recognised when it is opened
again. Nothing else in the design is touched, and a shape someone has drawn is only
replaced when asked to.

Someone may also shape the harness another way there: a leg that leaves from elsewhere, a
bundle drawn anew. Prism reads what the sketch then says, and once that has been taken the
curves already there become the bundles' own.
"""

from __future__ import annotations

import math
from collections import Counter
from pathlib import Path
from typing import Any, Mapping

from .solidcraft import SolidCraft, SolidCraftError

KEY = "io.prism.link"
#: Ends closer than this are one point.
MEET_MM = 0.05


class Drawing:
    """One harness in one open design."""

    def __init__(self, cad: SolidCraft, design: Mapping[str, Any], system: str, harness: str, *, cache: Path) -> None:
        self.cad, self.design, self.document = cad, design, design["document_id"]
        self._owner = f"{system}/{harness}"
        self._harness = harness
        self._cache = cache
        self._seen: dict[str, list[float]] = {}

    def _state(self, *, sketches: bool) -> dict[str, Any]:
        return self.cad.inspect(self.document, sketches=sketches)

    def _drawn(self) -> tuple[dict[str, Any], dict[str, Any] | None, dict[str, dict[str, Any]]]:
        """The design's notes, this harness's note, and the curves still in its sketch."""
        state = self._state(sketches=True)
        notes = dict(state.get("metadata", {}).get(KEY) or {})
        own = _note(notes.get(self._owner))
        sketch = next((s for s in state.get("sketches") or [] if own and s["id"] == own["sketch"]), None)
        return notes, own if sketch else None, {w["id"]: w for w in sketch["wires"]} if sketch else {}

    def routes(self) -> list[dict[str, Any]]:
        """Every path in the design, the harness's own under their bundles' names.

        A bundle still as Prism first drew it is left out: Layout is not to scale, so
        its length means nothing until someone has moved it.
        """
        _, own, curves = self._drawn()
        found = self.cad.routes(self.document, skip=own["sketch"] if own else None)
        if own:
            measured = {c: self.cad.curve(self.document, own["sketch"], wire) for c, wire in curves.items()}
            users = Counter(c for note in own["bundles"].values() for c in note["curves"])
            for bundle, note in own["bundles"].items():
                # A curve two bundles lie along has no one length.
                if all(c in measured and users[c] == 1 for c in note["curves"]) and not any(_same(own["first"].get(c), measured[c]) for c in note["curves"]):
                    found.append({"name": f"{self._harness}/{bundle}", "curves": [measured[c] for c in note["curves"]]})
            found += [{"name": f"{own['name']} {c}", "curves": [curve]} for c, curve in measured.items() if c not in users]
        return found

    def sketch(self) -> dict[str, Any] | None:
        """How the harness is drawn now, for Prism to tell where it branches."""
        _, own, curves = self._drawn()
        if not own:
            return None
        pieces = []
        for curve, wire in curves.items():
            measured = self.cad.curve(self.document, own["sketch"], wire)
            pieces.append({"curve": curve, **measured, "asDrawn": _same(own["first"].get(curve), measured)})
        if _parts(pieces) > 1:
            pieces = self._cut(own["sketch"], pieces)
        return {"pieces": pieces, "places": self._places(own, curves),
                "drawn": [{"bundle": b, "a": n["a"], "b": n["b"], "curves": n["curves"]} for b, n in own["bundles"].items()]}

    def _cut(self, sketch: int, pieces: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """The curves cut wherever another one ends partway along them."""
        try:
            paths = self.cad.paths(self.document, sketch, self._cache)
        except (SolidCraftError, OSError, ValueError):
            return pieces
        ends = [(p["curve"], p[side]) for p in pieces for side in ("from", "to")]
        out = []
        for piece in pieces:
            path = paths.get(piece["curve"], [])
            whole = sum(math.dist(p, q) for p, q in zip(path, path[1:]))
            stops = {}
            for curve, end in ends:
                if curve == piece["curve"] or min(math.dist(end, piece["from"]), math.dist(end, piece["to"])) < MEET_MM:
                    continue
                along = _along(path, end)
                if along is not None:
                    stops.setdefault(round(along, 1), (along, end))
            at, start = 0.0, piece["from"]
            for along, end in [*sorted(stops.values(), key=lambda s: s[0]), (whole, piece["to"])]:
                share = (along - at) / whole if whole else 1.0
                out.append({**piece, "from": start, "to": end, "lengthMm": piece["lengthMm"] * share})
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
        notes, own, curves = self._drawn()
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
        notes[self._owner] = own
        self.cad.command("document.metadata.set", self.document, key=KEY, value=notes)
        return True

    def _untube(self, bundle: str, note: Mapping[str, Any]) -> None:
        if note.get("tube") is not None:
            self.cad.command("timeline.delete", self.document, feature=note["tube"])
            self.cad.command("parameters.change", self.document, delete=self._parameter(bundle))

    def busy(self) -> bool:
        """Whether someone is in a sketch or another design, where drawing would get in their way."""
        active = any(d["document_id"] == self.document and d.get("active") for d in self.cad.designs())
        return not active or self._state(sketches=False).get("active_sketch") is not None

    def draw(self, view: Mapping[str, Any], layout: Mapping[str, Any], *, redraw: bool = False, reshaped: bool = False) -> list[str]:
        """Bring the drawing up to the harness: missing bundles, then diameters. Says what was done and what was not.

        While it is ``reshaped``, someone has drawn it another way that Prism has not taken, and nothing is added to it.
        """
        harness = next(h for h in view["harnesses"] if h["id"] == self._harness)
        bundles = {b["id"]: b for b in harness["bundles"]}
        notes, own, curves = self._drawn()
        own = own or {"sketch": None, "name": harness["name"], "bundles": {}, "ends": {}, "first": {}}
        if reshaped and not redraw:
            return [f"{own['name']} is drawn another way here; accept it in Prism, or run with --redraw to replace it", *self._tubes(own, bundles, notes)]
        drawn = {b: n for b, n in own["bundles"].items() if all(c in curves for c in n["curves"])}
        stale = [b for b, n in drawn.items() if b not in bundles or {n["a"], n["b"]} != {bundles[b]["a"], bundles[b]["b"]}]
        said = []
        if stale and not redraw:
            said.append(f"{_names(stale)} changed shape in Prism; run with --redraw to replace what is drawn")
        # A point is where the bundles that keep their shape have it, else where the layout does.
        kept = {p for bundle, note in drawn.items() if bundle not in stale for p in (note["a"], note["b"])}
        at = {p: place for p, place in self._places(own, curves).items() if p in kept}
        replaced = stale if redraw else []
        if redraw and reshaped:
            replaced, at = list(own["bundles"]), {}
        missing = [b for b in bundles if b not in drawn or b in replaced]
        # A bundle next to one that has changed waits for it, or it would meet the old shape.
        if stale and not redraw:
            loose = {p for b in stale for p in (drawn[b]["a"], drawn[b]["b"], *(bundles[b][s] for s in "ab" if b in bundles))}
            missing = [b for b in missing if not loose & {bundles[b]["a"], bundles[b]["b"]}]
        points = [e["id"] for e in (*harness["ends"], *harness["nodes"])]
        if missing or replaced:
            self._sketch(own, replaced, list(curves) if redraw and reshaped else [c for b in replaced for c in own["bundles"][b]["curves"]], [bundles[b] for b in missing], lambda p: at.get(p) or _place(layout, self._harness, p, points))
            notes[self._owner] = own
            curves = next(s for s in self._state(sketches=True)["sketches"] if s["id"] == own["sketch"])["wires"]
            for bundle in missing:
                curve, = own["bundles"][bundle]["curves"]
                own["first"][curve] = self.cad.curve(self.document, own["sketch"], next(w for w in curves if w["id"] == curve))
            self.cad.command("document.metadata.set", self.document, key=KEY, value=notes)
            if missing:
                said.append(f"drew {_names(missing)}")
        said += self._tubes(own, bundles, notes)
        return said

    def _sketch(self, own: dict[str, Any], replaced: list[str], curves: list[str], bundles: list[Mapping[str, Any]], place: Any) -> None:
        run = self.cad.command
        for bundle in replaced:
            self._untube(bundle, own["bundles"][bundle])
        if own["sketch"] is None:
            own["sketch"] = run("sketch.create3d", self.document, name=own["name"])["sketch"]
        else:
            run("sketch.edit", self.document, sketch=own["sketch"])
        try:
            gone = list(dict.fromkeys(curves))
            if gone:
                run("sketch.delete", self.document, entities=gone)
            for bundle in replaced:
                del own["bundles"][bundle]
            own["first"] = {c: first for c, first in own["first"].items() if c not in gone}
            own["ends"] = {p: left for p, ends in own["ends"].items() if (left := [e for e in ends if e[0] not in gone])}
            for bundle in bundles:
                a, b = place(bundle["a"]), place(bundle["b"])
                middle = [(p + q) / 2 for p, q in zip(a, b)]
                curve, = run("sketch.spline3d", self.document, points=[a, middle, b])["curves"]
                own["bundles"][bundle["id"]] = {"curves": [curve], "a": bundle["a"], "b": bundle["b"]}
                own["ends"].setdefault(bundle["a"], []).append([curve, "start"])
                own["ends"].setdefault(bundle["b"], []).append([curve, "end"])
        except BaseException:
            run("sketch.cancel", self.document)
            raise
        run("sketch.finish", self.document)

    def _parameter(self, bundle: str) -> str:
        return f"{self._harness}_{bundle}_od"

    def _tubes(self, own: dict[str, Any], bundles: Mapping[str, Mapping[str, Any]], notes: dict[str, Any]) -> list[str]:
        """Give each bundle of known diameter a tube, and keep the ones there are to size."""
        said, sized, made, taken = [], [], False, set()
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
            try:
                if "mm" in note:
                    self.cad.command("parameters.change", self.document, name=parameter, expression=f"{diameter} mm")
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
        if made:
            notes[self._owner] = own
            self.cad.command("document.metadata.set", self.document, key=KEY, value=notes)
            said.append(f"sized {_names(sized)}")
        return said


def _note(own: Mapping[str, Any] | None) -> dict[str, Any] | None:
    """A harness's note, one from before bundles could run along several curves brought up to date."""
    if own is None or "ends" in own:
        return dict(own) if own else None
    note = {**own, "bundles": {}, "ends": {}, "first": {}}
    for bundle, old in own["bundles"].items():
        note["bundles"][bundle] = {**{k: v for k, v in old.items() if k not in ("curve", "first")}, "curves": [old["curve"]]}
        if old.get("first"):
            note["first"][old["curve"]] = old["first"]
        note["ends"].setdefault(old["a"], []).append([old["curve"], "start"])
        note["ends"].setdefault(old["b"], []).append([old["curve"], "end"])
    return note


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


def _same(first: Mapping[str, Any] | None, now: Mapping[str, Any]) -> bool:
    """Whether a curve is as it was first drawn, to a hundredth of a millimetre."""
    if first is None:
        return False
    was, new = ([*c["from"], *c["to"], c["lengthMm"]] for c in (first, now))
    return all(abs(p - q) < 0.01 for p, q in zip(was, new))


def _names(bundles: list[str]) -> str:
    return ", ".join(b.upper() for b in bundles)


def _place(layout: Mapping[str, Any], harness: str, point: str, points: list[str]) -> list[float]:
    """Where Layout has the point, on the ground plane; round a circle when nobody has laid it out."""
    placed = layout.get(f"{harness}/{point}") or {}
    if "lx" in placed and "ly" in placed:
        return [float(placed["lx"]), -float(placed["ly"]), 0.0]
    turn = 2 * math.pi * points.index(point) / len(points)
    return [round(150 * math.cos(turn), 3), round(150 * math.sin(turn), 3), 0.0]
