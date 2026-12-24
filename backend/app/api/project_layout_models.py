"""Request and response models of the layout review routes.

They follow ``prism-kicad layout`` field by field (cli-spec.md §5.11): its
requests are camelCase and its answers keep the engine's own spelling, so a row
of one answer can be passed back as a mark. Lengths are millimetres in board
coordinates, y down; ``<list>_omitted`` counts the rows a ``limit`` left out.
"""

from __future__ import annotations

from typing import Annotated, Any, Dict, List, Literal, Optional, Union

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

from app.api.project_design_query import DesignRevisionOut

Name = Annotated[str, StringConstraints(min_length=1, max_length=500)]
Point = Annotated[List[float], Field(min_length=2, max_length=2, description="[x, y] in mm")]
Segment = Annotated[List[Point], Field(min_length=2, max_length=2)]
Box = Annotated[List[float], Field(min_length=4, max_length=4, description="[x, y, width, height] in mm")]
NetPatterns = Annotated[List[Name], Field(min_length=1, max_length=500, description="Net names, or patterns with * and ?")]
LayerSet = Union[Name, Annotated[List[Name], Field(min_length=1, max_length=64)]]
Limit = Annotated[int, Field(ge=1, le=1000, description="The most rows of each list")]


class _Request(BaseModel):
    model_config = ConfigDict(extra="forbid")


# ---------------------------------------------------------------- requests


class LayoutDigestRequest(_Request):
    limit: Optional[Limit] = None


class LayoutTarget(_Request):
    """One of a part (with a pin, or a pattern of pin names), a pad ``REF.PIN``, a net or a point."""

    component: Optional[Name] = None
    pin: Optional[Name] = None
    pinName: Optional[Name] = Field(default=None, description="A regular expression over the part's pin names.")
    net: Optional[Name] = None
    pad: Optional[Name] = None
    point: Optional[Point] = None


class LayoutNearRequest(_Request):
    op: Literal["near"]
    around: LayoutTarget
    radius: float = Field(ge=0, le=10_000)
    kinds: Optional[List[Literal["component", "pad", "via", "net"]]] = None
    layers: Optional[LayerSet] = None
    limit: Optional[Limit] = None


class LayoutDistanceRequest(_Request):
    op: Literal["distance"]
    a: LayoutTarget
    b: LayoutTarget
    layers: Optional[Literal["same", "adjacent", "any"]] = None


class LayoutAtRequest(_Request):
    op: Literal["at"]
    point: Point
    layers: Optional[LayerSet] = None


class LayoutViasRequest(_Request):
    op: Literal["vias"]
    around: Optional[LayoutTarget] = None
    radius: Optional[float] = Field(default=None, ge=0, le=10_000)
    region: Optional[Box] = None
    limit: Optional[Limit] = None


class LayoutNearestTo(_Request):
    refPattern: Optional[Name] = Field(default=None, description="A regular expression over references, for example ^C.")
    netOf: Optional[Name] = Field(default=None, description="'from' for the pin's own net, or a net name.")


class LayoutNearestRequest(_Request):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    op: Literal["nearest"]
    from_: LayoutTarget = Field(alias="from")
    to: LayoutNearestTo
    metric: Optional[Literal["euclid", "routed"]] = None
    limit: Optional[Limit] = None


class LayoutAreaRequest(_Request):
    op: Literal["area"]
    net: Name
    layers: Optional[LayerSet] = None


class LayoutCouplingRequest(_Request):
    op: Literal["coupling"]
    nets: NetPatterns
    against: Optional[NetPatterns] = None
    gapBelow: Optional[Union[float, Annotated[str, StringConstraints(max_length=20)]]] = Field(
        default=None, description="Millimetres, or a multiple of the track width such as '2w'."
    )
    minOverlap: Optional[float] = Field(default=None, ge=0)
    broadside: Optional[bool] = None
    limit: Optional[Limit] = None


LayoutGeometryRequest = Annotated[
    Union[
        LayoutNearRequest,
        LayoutDistanceRequest,
        LayoutAtRequest,
        LayoutViasRequest,
        LayoutNearestRequest,
        LayoutAreaRequest,
        LayoutCouplingRequest,
    ],
    Field(discriminator="op"),
]


class LayoutRouteTopologyRequest(_Request):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    nets: NetPatterns
    from_: Optional[LayoutTarget] = Field(default=None, alias="from")
    to: Optional[List[Name]] = Field(default=None, max_length=500, description="Parts or pads to report paths to.")
    report: Optional[List[Literal["paths", "stubs", "islands", "unrouted"]]] = None
    limit: Optional[Limit] = None


class LayoutReference(_Request):
    nets: NetPatterns


class LayoutReferencePlaneRequest(_Request):
    nets: NetPatterns
    reference: LayoutReference
    sides: Optional[Literal["nearest-both", "nearest-one"]] = None
    guard: Optional[float] = Field(default=None, ge=0, le=100)
    minLength: Optional[float] = Field(default=None, ge=0)
    report: Optional[List[Literal["uncovered", "splits", "layerChanges", "edgeProximity"]]] = None
    limit: Optional[Limit] = None


class LayoutUnder(_Request):
    components: List[Name] = Field(min_length=1, max_length=500)


class LayoutRectangle(_Request):
    x: float
    y: float
    width: float = Field(gt=0)
    height: float = Field(gt=0)


class LayoutPlaneVoidsRequest(_Request):
    under: Optional[LayoutUnder] = None
    region: Optional[LayoutRectangle] = None
    layers: Optional[LayerSet] = None
    reference: LayoutReference
    limit: Optional[Limit] = None


class LayoutAround(_Request):
    component: Optional[Name] = None
    net: Optional[Name] = None
    pad: Optional[Name] = None
    point: Optional[Point] = None
    listed: Optional[bool] = Field(default=None, description="Also around the listed nets' tracks, pads and vias.")


class LayoutWindow(_Request):
    """A box, or a margin around something."""

    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    box: Optional[Box] = None
    around: Optional[LayoutAround] = None
    margin: Optional[float] = Field(default=None, ge=0, le=1000)

    @model_validator(mode="after")
    def _one_form(self) -> "LayoutWindow":
        if (self.box is None) == (self.around is None):
            raise ValueError("a region takes either box or around")
        if self.box is not None and self.margin is not None:
            raise ValueError("margin goes with around")
        return self


class LayoutShownNets(_Request):
    show: Optional[Literal["all", "listed", "touching"]] = None
    list: Optional[NetPatterns] = None
    exact: Optional[List[Name]] = Field(default=None, max_length=5000, description="Net names as they are, without patterns.")


class LayoutFade(_Request):
    others: Optional[float] = Field(default=None, ge=0, le=1)
    layersBelowTop: Optional[float] = Field(default=None, ge=0, le=1)


class LayoutLabels(_Request):
    pads: Optional[Literal["ref.pin", "pinName", "none"]] = None
    parts: Optional[Literal["ref", "none"]] = None


class LayoutConnectedTo(_Request):
    """Draw what a part or a net connects to in the schematic, by the walks of the design queries."""

    component: Optional[Name] = Field(default=None, description="A reference: its nets and its neighbours' nets.")
    net: Optional[Name] = Field(default=None, description="A net name: that net and what its series passives reach.")
    depth: Optional[int] = Field(default=None, ge=1, le=2, description="Hops from the part (default 1).")
    includePowerNets: bool = Field(default=False, description="Also draw the power nets, which are otherwise only named.")

    @model_validator(mode="after")
    def _one_start(self) -> "LayoutConnectedTo":
        if (self.component is None) == (self.net is None):
            raise ValueError("connectedTo takes either component or net")
        if self.net is not None and self.depth is not None:
            raise ValueError("depth goes with component")
        return self


class LayoutRenderRequest(_Request):
    region: Optional[Union[Literal["board"], LayoutWindow]] = Field(
        default=None, description="Default: the connected nets and their part with connectedTo, else the board."
    )
    connectedTo: Optional[LayoutConnectedTo] = None
    layers: Optional[LayerSet] = Field(default=None, description="Copper layers, the last on top; 'all'. Default: front and back.")
    nets: Optional[LayoutShownNets] = None
    colorBy: Optional[Literal["net", "layer", "netClass"]] = None
    fade: Optional[LayoutFade] = None
    zones: Optional[Literal["outline", "fill", "off"]] = None
    labels: Optional[LayoutLabels] = None
    marks: Optional[List[Dict[str, Any]]] = Field(
        default=None, max_length=500, description="Rows of the other layout answers, or {at|segment|box, label, color}."
    )
    width: Optional[int] = Field(default=None, ge=64, le=8192, description="Pixels.")
    longSide: Optional[int] = Field(default=None, ge=64, le=8192, description="Pixels of the longer side, instead of width.")
    theme: Optional[Literal["dark", "light"]] = None
    format: Literal["svg", "png"] = "svg"


# ----------------------------------------------------------------- answers


class LayoutRect(BaseModel):
    x: float
    y: float
    width: float
    height: float


class LayoutBoardSize(BaseModel):
    bbox_mm: LayoutRect
    area_mm2: float
    copper_to_copper_thickness_mm: Optional[float] = None


class LayoutAdjacentLayer(BaseModel):
    layer: str
    dielectric_mm: Optional[float] = None
    eps_r: Optional[float] = None


class LayoutCopperLayer(BaseModel):
    layer: str
    slice: str
    thickness_mm: Optional[float] = None
    above: Optional[LayoutAdjacentLayer] = None
    below: Optional[LayoutAdjacentLayer] = None
    primitives: Dict[str, int]
    copper_coverage_estimate: Optional[float] = Field(default=None, description="Share of the board covered, by sampling.")


class LayoutStackup(BaseModel):
    source: str
    copper_layers: List[LayoutCopperLayer]


class LayoutPart(BaseModel):
    ref: str
    value: str
    pins: int
    side: Literal["front", "back"]
    at: Point
    dnp: bool


class LayoutParts(BaseModel):
    count: int
    front: int
    back: int
    dnp: int
    densest: List[LayoutPart]


class LayoutNetSummary(BaseModel):
    net: str
    pads: int
    vias: int
    zone_fills: int
    routed_layers: List[str]


class LayoutNets(BaseModel):
    count: int
    routed: int
    role_rule: str
    ground: List[LayoutNetSummary]
    power: List[LayoutNetSummary]
    power_omitted: int
    top_signal_fanout: List[LayoutNetSummary]


class LayoutDiffPair(BaseModel):
    base: str
    positive: str
    negative: str
    positive_mm: Optional[float] = None
    negative_mm: Optional[float] = None


class LayoutDigest(BaseModel):
    design_key: Optional[str] = None
    board: LayoutBoardSize
    stackup: LayoutStackup
    components: LayoutParts
    vias: int
    nets: LayoutNets
    diff_pairs: List[LayoutDiffPair]


class LayoutPiece(BaseModel):
    """One piece of copper; ``op_index`` tells it from any other of the board."""

    kind: str
    layer: str
    net: str
    ref: Optional[str] = None
    pad: Optional[str] = None
    pin_name: Optional[str] = None
    op_index: int


class LayoutPlacedPiece(LayoutPiece):
    at: Point
    distance_mm: float


class LayoutNearPart(BaseModel):
    ref: str
    value: str
    distance_mm: float
    side: Literal["front", "back"]
    dnp: bool
    at: Point


class LayoutNearNet(BaseModel):
    net: str
    role: str
    distance_mm: float
    nearest: LayoutPiece


class LayoutNear(BaseModel):
    op: Literal["near"]
    around: str
    radius_mm: float
    components: Optional[List[LayoutNearPart]] = None
    components_omitted: Optional[int] = None
    pads: Optional[List[LayoutPlacedPiece]] = None
    pads_omitted: Optional[int] = None
    vias: Optional[List[LayoutPlacedPiece]] = None
    vias_omitted: Optional[int] = None
    nets: Optional[List[LayoutNearNet]] = None
    nets_omitted: Optional[int] = None


class LayoutMark(BaseModel):
    segment: Segment
    label: str


class LayoutDistance(BaseModel):
    op: Literal["distance"]
    a: str
    b: str
    layers: str
    distance_mm: Optional[float] = None
    note: Optional[str] = None
    point_a: Optional[Point] = None
    point_b: Optional[Point] = None
    layer_a: Optional[str] = None
    layer_b: Optional[str] = None
    binding_a: Optional[LayoutPiece] = None
    binding_b: Optional[LayoutPiece] = None
    mark: Optional[LayoutMark] = None


class LayoutHole(BaseModel):
    kind: str
    net: str
    at: Point
    drill_mm: float
    plated: bool
    span: List[str]
    op_index: int


class LayoutAt(BaseModel):
    op: Literal["at"]
    point: Point
    copper: List[LayoutPiece]
    holes: List[LayoutHole]


class LayoutViaNet(BaseModel):
    net: str
    role: str
    count: int
    size_drill_mm: Dict[str, int]
    spans: Dict[str, int]
    at: List[Point]


class LayoutVias(BaseModel):
    op: Literal["vias"]
    total: int
    nets: List[LayoutViaNet]


class LayoutNearestPiece(LayoutPiece):
    distance_mm: Optional[float] = None
    points: Optional[Segment] = None
    length_mm: Optional[float] = None
    via_count: Optional[int] = None
    barrel_mm: Optional[float] = None
    viaPour: Optional[bool] = None
    pour_span_mm: Optional[float] = None


class LayoutNearestPin(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    from_: LayoutPiece = Field(alias="from")
    nearest: List[LayoutNearestPiece]


class LayoutNearest(BaseModel):
    op: Literal["nearest"]
    metric: Literal["euclid", "routed"]
    pins: List[LayoutNearestPin]


class LayoutNetArea(BaseModel):
    net: str
    per_layer_mm2: Dict[str, float]
    total_mm2: float


class LayoutArea(BaseModel):
    op: Literal["area"]
    nets: List[LayoutNetArea]


class LayoutWitness(BaseModel):
    segment: Segment


class LayoutCouplingRun(BaseModel):
    net: str
    aggressor: str
    relation: Literal["same-layer", "broadside"]
    layer: str
    aggressor_layer: str
    overlap_mm: float
    min_gap_mm: Optional[float] = None
    dielectric_mm: Optional[float] = None
    diff_pair: bool
    witness: LayoutWitness


class LayoutCoupling(BaseModel):
    op: Literal["coupling"]
    runs: List[LayoutCouplingRun]
    runs_omitted: int


LayoutGeometry = Annotated[
    Union[LayoutNear, LayoutDistance, LayoutAt, LayoutVias, LayoutNearest, LayoutArea, LayoutCoupling],
    Field(discriminator="op"),
]


class LayoutDelayInput(BaseModel):
    source: str
    ps_per_mm: Optional[float] = None
    via_ps: Optional[float] = None
    inputs: Dict[str, Any] = Field(description="What the delay was computed from; the keys depend on the source.")


class LayoutPathSegment(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    type: Literal["track", "via", "pour"]
    layer: Optional[str] = None
    width_mm: Optional[float] = None
    length_mm: Optional[float] = None
    from_: Optional[Point] = Field(default=None, alias="from")
    to: Optional[Point] = None
    at: Optional[Point] = None
    from_layer: Optional[str] = None
    to_layer: Optional[str] = None
    barrel_mm: Optional[float] = None
    span_mm: Optional[float] = None


class LayoutPath(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    from_: Optional[str] = Field(default=None, alias="from")
    to: str
    connected: bool
    length_mm: Optional[float] = None
    per_layer_mm: Optional[Dict[str, float]] = None
    via_count: Optional[int] = None
    barrel_mm: Optional[float] = None
    viaPour: Optional[bool] = None
    pour_span_mm: Optional[float] = None
    delayPs: Optional[float] = Field(default=None, description="An estimate; delaySource says from what.")
    delaySource: Optional[str] = None
    delayInputs: Optional[List[LayoutDelayInput]] = None
    delayExcludesPour: Optional[bool] = None
    segments: Optional[List[LayoutPathSegment]] = None


class LayoutStub(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    from_: Point = Field(alias="from")
    to: Point
    length_mm: float
    layers: List[str]
    termination: str
    pads: Optional[List[str]] = None


class LayoutIsland(BaseModel):
    pads: List[str]
    kinds: List[str]
    layers: List[str]
    region_mm: LayoutRect


class LayoutUnrouted(BaseModel):
    pad: str
    reason: str


class LayoutRouteMetrics(BaseModel):
    route_length_mm: float
    via_count: int


class LayoutRoute(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    net: str
    net_class: Optional[str] = None
    role: str
    from_: List[str] = Field(alias="from")
    routed_length_mm: float
    via_count: int
    routed_layers: List[str]
    route_metrics: Optional[LayoutRouteMetrics] = None
    paths: Optional[List[LayoutPath]] = None
    paths_omitted: Optional[int] = None
    stubs: Optional[List[LayoutStub]] = None
    stubs_omitted: Optional[int] = None
    islands: Optional[List[LayoutIsland]] = None
    unrouted: Optional[List[LayoutUnrouted]] = None
    note: Optional[str] = None


class LayoutRouteTopology(BaseModel):
    nets: List[LayoutRoute]


class LayoutReferenceLayer(BaseModel):
    layer: str
    copper_net: Optional[str] = None


class LayoutUncovered(BaseModel):
    net: str
    layer: str
    reference_layers: List[LayoutReferenceLayer]
    edge_only: bool
    length_mm: float
    start: Optional[Point] = None
    end: Optional[Point] = None
    intervals: List[Segment]
    region_mm: LayoutRect
    at_own_hole: bool


class LayoutSplit(BaseModel):
    net: str
    layer: str
    reference_layer: str
    at: Point
    between: List[str]
    gap_mm: float


class LayoutSideReference(BaseModel):
    layer: str
    net: str


class LayoutStitchingVia(BaseModel):
    at: Point
    distance_mm: float
    kind: str
    op_index: int


class LayoutBridgingPart(BaseModel):
    ref: str
    value: str
    at: Point
    distance_mm: float


class LayoutLayerChange(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    net: str
    at: Point
    from_layer: str
    to_layer: str
    reference_before: Optional[LayoutSideReference] = None
    reference_after: Optional[LayoutSideReference] = None
    return_: str = Field(alias="return")
    stitching_via: Optional[LayoutStitchingVia] = None
    bridging_part: Optional[LayoutBridgingPart] = None


class LayoutEdgeProximity(BaseModel):
    net: str
    layer: str
    reference_layer: str
    distance_mm: float
    overhangs: bool
    witness: LayoutWitness


class LayoutReferencePlane(BaseModel):
    nets: List[str]
    reference: List[str]
    sides: str
    guard_mm: float
    min_length_mm: float
    uncovered: Optional[List[LayoutUncovered]] = None
    uncovered_omitted: Optional[int] = None
    splits: Optional[List[LayoutSplit]] = None
    splits_omitted: Optional[int] = None
    layerChanges: Optional[List[LayoutLayerChange]] = None
    layerChanges_omitted: Optional[int] = None
    edgeProximity: Optional[List[LayoutEdgeProximity]] = None
    edgeProximity_omitted: Optional[int] = None


class LayoutVoid(BaseModel):
    bbox: LayoutRect
    area_mm2: float


class LayoutPadVoids(BaseModel):
    pad: str
    net: str
    pad_layer: str
    layer: str
    at: Point
    coverage: float = Field(description="Share of the pad's area over reference copper, 0 to 1.")
    voids: List[LayoutVoid]


class LayoutNeck(BaseModel):
    width_mm: float
    segment: Segment


class LayoutRegionVoids(BaseModel):
    layer: str
    area_mm2: float
    open_fraction: Optional[float] = None
    void_count: int
    largest_void: Optional[LayoutVoid] = None
    narrowest_neck: Optional[LayoutNeck] = None


class LayoutPlaneVoids(BaseModel):
    reference: List[str]
    pads: Optional[List[LayoutPadVoids]] = None
    pads_omitted: Optional[int] = None
    region_mm: Optional[LayoutRect] = None
    layers: Optional[List[LayoutRegionVoids]] = None


class LayoutLegendRow(BaseModel):
    net: Optional[str] = Field(default=None, description="Null for a layer's or a net class's own colour.")
    color: str
    layers: List[str]
    role: Optional[str] = None


class LayoutLabelRow(BaseModel):
    label: str
    net: str
    pin_name: Optional[str] = None
    x_mm: float
    y_mm: float
    placement: str


class LayoutConnected(BaseModel):
    """What ``connectedTo`` resolved to."""

    reference: Optional[str] = None
    net: Optional[str] = None
    depth: Optional[int] = None
    nets: List[str] = Field(description="The nets asked for, the start's own first.")
    parts: List[str]
    powerNets: List[str] = Field(description="Power nets reached; drawn only with includePowerNets.")
    netsLeftOut: int = Field(description="Nets of large neighbours that do not tie back to the start.")
    onBoard: Optional[bool] = Field(default=None, description="Whether the part has a footprint of its own to frame.")


class LayoutPicture(BaseModel):
    width_px: int
    height_px: int
    scale_mm_per_px: float
    region_mm: LayoutRect
    layers: List[str]
    legend: List[LayoutLegendRow]
    labels: List[LayoutLabelRow]
    nets_without_copper: List[str]
    connected: Optional[LayoutConnected] = None
    svg: Optional[str] = None
    png: Optional[str] = Field(default=None, description="The PNG file, base64.")


# ------------------------------------------------------- answers with revision


class LayoutDigestOut(BaseModel):
    revision: DesignRevisionOut
    digest: LayoutDigest


class LayoutGeometryOut(BaseModel):
    revision: DesignRevisionOut
    geometry: LayoutGeometry


class LayoutRouteTopologyOut(BaseModel):
    revision: DesignRevisionOut
    topology: LayoutRouteTopology


class LayoutReferencePlaneOut(BaseModel):
    revision: DesignRevisionOut
    plane: LayoutReferencePlane


class LayoutPlaneVoidsOut(BaseModel):
    revision: DesignRevisionOut
    voids: LayoutPlaneVoids


class LayoutPictureOut(BaseModel):
    revision: DesignRevisionOut
    picture: LayoutPicture
