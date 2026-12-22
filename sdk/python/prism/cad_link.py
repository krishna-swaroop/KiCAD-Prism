"""Keeps a harness and its drawing in SolidCraft in step.

The harness is one 3D sketch: a spline per bundle, sharing a point wherever bundles
meet, so that dragging a branch point takes every bundle on it along. A bundle whose
diameter Prism knows also has a tube, sized by a parameter. What was drawn is noted
in the design (``io.prism.link``), so a saved design is recognised when it is opened
again. Nothing else in the design is touched, and a shape someone has drawn is only
replaced when asked to.
"""

from __future__ import annotations

import math
from typing import Any, Mapping

from .solidcraft import SolidCraft, SolidCraftError

KEY = "io.prism.link"


class Drawing:
    """One harness in one open design."""

    def __init__(self, cad: SolidCraft, design: Mapping[str, Any], system: str, harness: str) -> None:
        self.cad, self.design, self.document = cad, design, design["document_id"]
        self._owner = f"{system}/{harness}"
        self._harness = harness

    def _state(self, *, sketches: bool) -> dict[str, Any]:
        return self.cad.inspect(self.document, sketches=sketches)

    def _drawn(self) -> tuple[dict[str, Any], dict[str, Any] | None, dict[str, dict[str, Any]]]:
        """The design's notes, this harness's note, and the curves still in its sketch."""
        state = self._state(sketches=True)
        notes = dict(state.get("metadata", {}).get(KEY) or {})
        own = notes.get(self._owner)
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
            bundle_of = {note["curve"]: bundle for bundle, note in own["bundles"].items()}
            for curve_id, wire in curves.items():
                curve = self.cad.curve(self.document, own["sketch"], wire)
                if curve_id in bundle_of and _same(own["bundles"][bundle_of[curve_id]].get("first"), curve):
                    continue
                name = f"{self._harness}/{bundle_of[curve_id]}" if curve_id in bundle_of else f"{own['name']} {curve_id}"
                found.append({"name": name, "curves": [curve]})
        return found

    def busy(self) -> bool:
        """Whether someone is in a sketch or another design, where drawing would get in their way."""
        active = any(d["document_id"] == self.document and d.get("active") for d in self.cad.designs())
        return not active or self._state(sketches=False).get("active_sketch") is not None

    def draw(self, view: Mapping[str, Any], layout: Mapping[str, Any], *, redraw: bool = False) -> list[str]:
        """Bring the drawing up to the harness: missing bundles, then diameters. Says what was done and what was not."""
        harness = next(h for h in view["harnesses"] if h["id"] == self._harness)
        bundles = {b["id"]: b for b in harness["bundles"]}
        notes, own, curves = self._drawn()
        own = own or {"sketch": None, "name": harness["name"], "bundles": {}}
        drawn = {b: n for b, n in own["bundles"].items() if n["curve"] in curves}
        stale = [b for b, n in drawn.items() if b not in bundles or {n["a"], n["b"]} != {bundles[b]["a"], bundles[b]["b"]}]
        said = []
        if stale and not redraw:
            said.append(f"{_names(stale)} changed shape in Prism; run with --redraw to replace what is drawn")
        # A point is where the bundles that keep their shape have it, else where the layout does.
        at = {}
        for bundle, note in drawn.items():
            if bundle not in stale:
                at[note["a"]], at[note["b"]] = curves[note["curve"]]["start"], curves[note["curve"]]["end"]
        replaced = stale if redraw else []
        missing = [b for b in bundles if b not in drawn or b in replaced]
        # A bundle next to one that has changed waits for it, or it would meet the old shape.
        if stale and not redraw:
            loose = {p for b in stale for p in (drawn[b]["a"], drawn[b]["b"], *(bundles[b][s] for s in "ab" if b in bundles))}
            missing = [b for b in missing if not loose & {bundles[b]["a"], bundles[b]["b"]}]
        points = [e["id"] for e in (*harness["ends"], *harness["nodes"])]
        if missing or replaced:
            self._sketch(own, replaced, [bundles[b] for b in missing], lambda p: at.get(p) or _place(layout, self._harness, p, points))
            notes[self._owner] = own
            curves = next(s for s in self._state(sketches=True)["sketches"] if s["id"] == own["sketch"])["wires"]
            for bundle in missing:
                note = own["bundles"][bundle]
                note["first"] = self.cad.curve(self.document, own["sketch"], next(w for w in curves if w["id"] == note["curve"]))
            self.cad.command("document.metadata.set", self.document, key=KEY, value=notes)
            if missing:
                said.append(f"drew {_names(missing)}")
        said += self._tubes(own, bundles, notes)
        return said

    def _sketch(self, own: dict[str, Any], replaced: list[str], bundles: list[Mapping[str, Any]], place: Any) -> None:
        run = self.cad.command
        for bundle in replaced:
            tube = own["bundles"][bundle].get("tube")
            if tube is not None:
                run("timeline.delete", self.document, feature=tube)
                run("parameters.change", self.document, delete=self._parameter(bundle))
        if own["sketch"] is None:
            own["sketch"] = run("sketch.create3d", self.document, name=own["name"])["sketch"]
        else:
            run("sketch.edit", self.document, sketch=own["sketch"])
        try:
            if replaced:
                run("sketch.delete", self.document, entities=[own["bundles"][b]["curve"] for b in replaced])
                for bundle in replaced:
                    del own["bundles"][bundle]
            for bundle in bundles:
                a, b = place(bundle["a"]), place(bundle["b"])
                middle = [(p + q) / 2 for p, q in zip(a, b)]
                curve, = run("sketch.spline3d", self.document, points=[a, middle, b])["curves"]
                own["bundles"][bundle["id"]] = {"curve": curve, "a": bundle["a"], "b": bundle["b"]}
        except BaseException:
            run("sketch.cancel", self.document)
            raise
        run("sketch.finish", self.document)

    def _parameter(self, bundle: str) -> str:
        return f"{self._harness}_{bundle}_od"

    def _tubes(self, own: dict[str, Any], bundles: Mapping[str, Mapping[str, Any]], notes: dict[str, Any]) -> list[str]:
        """Give each bundle of known diameter a tube, and keep the ones there are to size."""
        said, sized, made = [], [], False
        for bundle, note in own["bundles"].items():
            diameter = bundles.get(bundle, {}).get("diameterMm")
            if not diameter or note.get("mm") == diameter:
                continue
            parameter = self._parameter(bundle)
            try:
                if "mm" in note:
                    self.cad.command("parameters.change", self.document, name=parameter, expression=f"{diameter} mm")
                else:
                    self.cad.command("parameters.add", self.document, name=parameter, expression=f"{diameter} mm")
                    try:
                        made_tube = self.cad.command("solid.pipe", self.document, path_sketch=own["sketch"], path=[note["curve"]], diameter=parameter,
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
