export type CrossProbeContext = "SCH" | "PCB" | "3D" | "BOM";
export type EcadCrossProbeContext = Extract<CrossProbeContext, "SCH" | "PCB">;
export type CrossProbeMode = "hover" | "select" | "focus";
export type CrossProbeKind = "designator" | "net" | "crossIndex" | "uuid";
export type CrossProbeFailureReason =
    | "cross-probe-disabled"
    | "missing-probe-value"
    | "designator-not-found"
    | "uuid-not-found"
    | "target-not-available"
    | "not-implemented"
    | "internal-error";

export interface CrossProbeRequest {
    sourceContext: CrossProbeContext;
    targetContext?: CrossProbeContext;
    mode: CrossProbeMode;
    kind: CrossProbeKind;
    value: string;
    sheet?: string;
    page?: string;
    designator?: string;
    net?: string;
    netCode?: number;
    pin?: string;
    crossIndex?: string;
    uuid?: string;
    uuids?: string[];
    componentUid?: string;
    netUid?: string;
    terminalUid?: string;
}

export interface CrossProbeTargetHint {
    context: CrossProbeContext;
    sheet?: string;
    page?: string;
    designator?: string;
    net?: string;
    crossIndex?: string;
    uuid?: string;
}

export interface CrossProbeResult {
    resolved: boolean;
    reason?: CrossProbeFailureReason;
    request: CrossProbeRequest;
    targetHint?: CrossProbeTargetHint;
}

export interface KiCanvasSelectDetail {
    item: unknown;
    previous: unknown;
    sourceContext?: CrossProbeContext;
    semantic?: EcadSemanticSelectionDetail;
}

/** Modifier keys held during the click, as observed by the viewer. */
export interface EcadSelectionModifiers {
    shift: boolean;
    ctrl: boolean;
    meta: boolean;
    alt: boolean;
}

/**
 * What the gesture means for the highlighted-net set: a shift-click on a
 * net-bearing item is `toggle`; everything else is `replace`.
 */
export type EcadSelectionOperation = "replace" | "toggle";

export interface EcadSemanticSelectionDetail {
    sourceContext: "SCH" | "PCB";
    itemType: string;
    operation?: EcadSelectionOperation;
    modifiers?: EcadSelectionModifiers;
    uuid?: string;
    crossIndex?: string;
    reference?: string;
    pin?: string;
    net?: string;
    netCode?: number;
    sheet?: string;
    page?: string;
    /** The item's own name where it is not a reference, net or pin: a sheet's. */
    name?: string;
    projectPath?: string;
    sheetPath?: string;
    filename?: string;
    layer?: string;
    x?: number;
    y?: number;
    bounds?: [number, number, number, number];
}

export interface EcadSchematicPageState {
    projectPath: string;
    sheetPath: string;
    filename: string;
    parentProjectPath?: string;
    name?: string;
    page?: string;
    depth: number;
    active: boolean;
}

export interface EcadPcbLayerState {
    /** Canonical KiCad layer name (e.g. "User.9"); the key for viewer calls. */
    name: string;
    /** The board's custom name for the layer, present only when it differs. */
    userName?: string;
    color: string;
    visible: boolean;
    highlighted: boolean;
}

/**
 * Object kinds the viewer can show or hide on the board. The first four are
 * footprint text layers; the label kinds drive the zoom-gated pad-number and
 * net-name overlays (KiCad's "Show pad numbers" / "Show net names").
 */
export type EcadPcbObjectVisibilityKind =
    | "references"
    | "values"
    | "footprintText"
    | "hiddenText"
    | "padNumbers"
    | "padNetNames"
    | "trackNetNames";

/** What copper colours tell apart. */
export type EcadPcbColorMode = "layer" | "net";

export interface EcadPcbViewState {
    layers: EcadPcbLayerState[];
    objectOpacity: Record<"tracks" | "vias" | "pads" | "zones", number>;
    objectVisibility: Record<EcadPcbObjectVisibilityKind, boolean>;
    highlightTracks: boolean;
    /** Absent from a viewer that cannot colour copper by net. */
    colorMode?: EcadPcbColorMode;
}

/**
 * Routing summary for one board net, as `getNetStatistics` reports it.
 * `routedLength` is millimetres along track centrelines (straight and arc
 * tracks; pads and via barrels excluded); `layers` is every copper layer a
 * track of the net sits on, in board stack order.
 */
export interface EcadNetStatistics {
    net: string;
    netCode: number;
    routedLength: number;
    layers: string[];
    trackCount: number;
    viaCount: number;
}

/** A board net as the viewer's highlight API refers to it. */
/** A net's schematic items per sheet instance, for the schematic highlight. */
export interface SchematicNetMembers {
    name: string;
    /** CSS colour; the viewer picks one when absent. */
    color?: string;
    pages: Array<{ sheetPath: string; uuids: string[] }>;
}

/**
 * The schematic items of one netclass per sheet instance. The viewer styles
 * them from the `.kicad_pro` netclass named here (colour, wire and bus width,
 * line style) wherever an item sets none of its own; unlisted items are in
 * Default. The name may be a composite KiCad's netlist writes (`HV,Default`).
 */
export interface SchematicNetclassMembers {
    netClass: string;
    pages: Array<{ sheetPath: string; uuids: string[] }>;
}

export interface EcadNetRef {
    /** Board net name. */
    name: string;
    /** Board-local code, valid only for the loaded board; a hint. */
    netCode?: number;
    /** Copper item uuids of the net, for names the board does not carry. */
    uuids?: readonly string[];
}

export interface EcadHighlightChangeDetail {
    /** The resulting set, in insertion order. */
    nets: EcadNetRef[];
    /** Why the viewer changed the set itself. */
    source: "gesture" | "crossprobe" | "clear";
}

export interface EcadNetStatisticsRef {
    name?: string;
    netCode?: number;
}

/** ecad-viewer's InsetCamera, as a 3D scene receives it. */
export interface EcadInsetCamera {
    center: { x: number; y: number };
    zoom: number;
    rotation: number;
    mirror: boolean;
    view3d?: boolean;
    tilt?: number;
}

export type EcadInset3DState = "ready" | "loading" | "unavailable";

/** ecad-viewer's InsetScene3D: a host's 3D board drawing PCB insets. */
export interface EcadInsetScene3D {
    state(): EcadInset3DState;
    load(): void;
    render(camera: EcadInsetCamera, canvas: HTMLCanvasElement, bottom: boolean, key: string): boolean;
    release?(key: string): void;
    subscribe(listener: () => void): () => void;
}

export interface EcadViewportInsets {
    left?: number;
    right?: number;
    top?: number;
    bottom?: number;
}

export type EcadCommentContext = "SCH" | "PCB";

export type EcadCommentAnchor =
    | { kind: "world"; x: number; y: number; page?: string }
    | { kind: "source-item"; uuid: string; page?: string; relativePoint?: [number, number] };

export interface EcadCommentAnchorResolution {
    id: string;
    state: "resolved" | "missing" | "not-loaded";
    location?: { x: number; y: number; page?: string; bounds?: [number, number, number, number] };
}

export interface EcadCommentOverlaySet {
    context: EcadCommentContext;
    comments: Array<{
        id: string;
        anchor: EcadCommentAnchor;
        areaBounds?: [number, number, number, number];
        accessibilityLabel?: string;
        metadata?: unknown;
    }>;
}

export interface EcadCommentOverlayHitDetail {
    commentId: string;
    context: "SCH" | "PCB";
    x: number;
    y: number;
    bounds?: [number, number, number, number];
    page?: string;
    metadata?: unknown;
}

export interface EcadCommentAreaDetail {
    context: "SCH" | "PCB";
    x: number;
    y: number;
    bounds: [number, number, number, number];
    page?: string;
    layer?: string;
}

export interface EcadPreparedDiffTarget {
    id: string;
    kind: "change" | "group" | "changes";
    category: "added" | "removed" | "modified" | "conflict";
    label: string;
    memberIds: string[];
    sourceIds: string[];
    bounds: [number, number, number, number];
    sourceSide: "reference" | "comparison";
    routing: boolean;
    overlayLines: Array<Array<[number, number]>>;
}

export type EcadDiffResolutionReason =
    | "missing-source-id"
    | "item-not-found"
    | "source-id-ambiguous"
    | "duplicate-change-target"
    | "paint-bounds-not-found";

export interface EcadDiffResolutionDiagnostic {
    changeId: string;
    sourceId?: string;
    side: "reference" | "comparison";
    reason: EcadDiffResolutionReason;
    /** Paint items claiming this source id. */
    matchCount?: number;
    /** KiCad type name, for grouping failures by object kind. */
    typeName?: string;
}

/** Resolution counters after native identity has been matched and painted. */
export interface EcadDiffResolutionSummary {
    changes: number;
    sourceResolved: number;
    ambiguousSourceIds: number;
    duplicateChangeTargets: number;
    targets: number;
    targetsWithPaintedBounds: number;
    targetsUsingProvidedBounds: number;
    targetsNonFocusable: number;
    visuals: number;
    visualsWithPaintedBounds: number;
    visualsUsingProvidedBounds: number;
    visualsNonFocusable: number;
}

export interface EcadDocumentComparisonPreparation {
    comparisonKey: string;
    context: "SCH" | "PCB";
    document: { path: string; docType: string; changes: unknown[] };
    targets: ReadonlyMap<string, EcadPreparedDiffTarget>;
    diagnostics: Array<EcadDiffResolutionDiagnostic>;
    resolution?: EcadDiffResolutionSummary;
    prepareMs: number;
    sourceCacheHit: boolean;
    /** True when the reference revision has no matching document file. */
    missingReference?: boolean;
    /** True when the comparison revision has no matching document file. */
    missingComparison?: boolean;
}

export interface EcadDocumentComparisonSelectionResult {
    status: "applied" | "missing" | "superseded";
    requestId: number;
    target?: EcadPreparedDiffTarget;
    clickToFrameMs: number;
    paintCount: number;
    parserCount: number;
}

export type EcadDocumentComparisonSelection =
    | { kind: "change" | "group"; id: string }
    | { kind: "changes"; ids: string[] };

export type EcadComparisonPresentation =
    | "composite"
    | "reference"
    | "comparison";

export interface EcadComparisonPresentationResult {
    presentation: EcadComparisonPresentation;
    preparation: EcadDocumentComparisonPreparation;
    switchMs: number;
    parserCount: number;
    paintCount: number;
}

export interface EcadComparisonSessionMetrics {
    prepareMs: number;
    parserCount: number;
    switchCount: number;
    lastSwitchMs: number;
    maxSwitchMs: number;
    lastSwitchParserCount: number;
    retainedViewports: number;
    retainedScenes: number;
    sourceBytes: number;
    heapBytesAtPrepare?: number;
    heapBytesCurrent?: number;
}

export interface EcadComparisonSession {
    readonly comparisonKey: string;
    readonly preparation: EcadDocumentComparisonPreparation;
    setPresentation(
        presentation: EcadComparisonPresentation,
        viewport?: ECadViewerElement,
    ): Promise<EcadComparisonPresentationResult>;
    getPreparation(
        viewport?: ECadViewerElement,
    ): EcadDocumentComparisonPreparation | null;
    getSchematicPages(): {
        reference: EcadSchematicPageState[];
        comparison: EcadSchematicPageState[];
    };
    getMetrics(): EcadComparisonSessionMetrics;
    dispose(): void;
}

export interface EcadDocumentComparisonRequest {
    comparisonKey: string;
    reference: {
        revisionKey: string;
        sources: Array<{ filename: string; content: string }>;
    };
    comparison: {
        revisionKey: string;
        sources: Array<{ filename: string; content: string }>;
    };
    diff: unknown;
    /** Native KiCad requires bbox; Prism resolves geometry after paint. */
    diffFormat?: "native-kicad" | "prism";
    documentPath?: string;
    /** Exact hierarchical schematic project path for the reference revision. */
    referenceSheetPath?: string;
    /** Exact hierarchical schematic project path for the comparison revision. */
    comparisonSheetPath?: string;
    /** Compatibility alias for clients that do not send side-specific paths. */
    activeSheetPath?: string;
}

/** Value-based camera state from <ecad-viewer> (world center + zoom + rotation). */
export interface CameraState {
    x: number;
    y: number;
    zoom: number;
    rotation: number;
}

export interface EcadTransitionTraceDetail {
    sequence: number;
    timestamp: string;
    event: string;
    status?: "start" | "ready" | "missing" | "superseded" | "error";
    generation?: number;
    revisionKey?: string | null;
    requestedPage?: string | null;
    resolvedPage?: {
        projectPath: string;
        sheetPath: string;
        filename: string;
        parentProjectPath?: string;
        name?: string;
        page?: string;
    } | null;
    activePage?: string | null;
    detail?: Record<string, unknown>;
}

export type EcadMeasureUnits = "mm" | "mil";

export interface EcadMeasureSnap {
    kind: "pad" | "via" | "track-end" | "edge-corner" | "track" | "edge" | "free";
    /** Board millimetres. */
    x: number;
    y: number;
    /** "U1 · 25", "via", "track", "board edge"; empty for a free point. */
    label: string;
    net: string | null;
}

export interface EcadMeasurement {
    a: EcadMeasureSnap;
    b: EcadMeasureSnap;
    /** Millimetres; dx and dy are absolute. */
    distance: number;
    dx: number;
    dy: number;
    /** Degrees above the horizontal, 0–90. */
    angle: number;
}

export interface EcadMeasureState {
    phase: "idle" | "placing" | "done";
    /** While placing, B is the point under the pointer. */
    measurement: EcadMeasurement | null;
    hover: EcadMeasureSnap | null;
}

/** `ecad-viewer:inset-mode` and `ecad-viewer:measure-mode`. */
export interface EcadModeChangeDetail {
    on: boolean;
}

export interface ECadViewerElement extends HTMLElement {
    readonly isReady: boolean;
    /** Design-variant API (packet 3.4); required by the vendored bundle. */
    setVariant(name: string | null): boolean;
    getVariant(): string | null;
    getVariants(): Array<{ name: string; description: string | null }>;
    replaceSources(update: { revisionKey: string; sources: Array<{ filename: string; content: string }> }): Promise<void>;
    appendSources(update: { revisionKey: string; sources: Array<{ filename: string; content: string }> }): Promise<void>;
    setActive(active: boolean): void;
    setViewportInsets(insets: EcadViewportInsets | null): void;
    /**
     * Cross-document insets: hovering a pin or pad opens a live view of the
     * other document. Link the schematic and PCB elements with setInsetPeer;
     * `I` toggles inset mode (event "ecad-viewer:inset-mode", detail.on).
     */
    enableInsets?(): void;
    setInsetPeer?(peer: ECadViewerElement | null): void;
    setInsetMode?(on: boolean): void;
    readonly insetMode?: boolean;
    /** Close the inset preview, else all insets; true if anything closed. */
    escapeInsets?(): boolean;
    closeInsets?(): boolean;
    /**
     * PCB measure mode: click two points to measure between them; pads,
     * vias and tracks snap, Shift places a free point. `Cmd/Ctrl+Shift+M`
     * toggles it (event "ecad-viewer:measure-mode", detail.on); every change
     * of points emits "ecad-viewer:measure" with an EcadMeasureState.
     */
    setMeasureMode?(on: boolean): void;
    readonly measureMode?: boolean;
    /** Clear the points, else leave measure mode; true if anything happened. */
    escapeMeasure?(): boolean;
    setMeasureUnits?(units: EcadMeasureUnits): void;
    readonly measureState?: EcadMeasureState | null;
    /** IN-61: the host's 3D board for this element's PCB insets (T). */
    setInset3D?(scene: EcadInsetScene3D | null): void;
    resize?(): void;
    /**
     * Drop the inspected object; the highlighted nets too unless
     * `keepHighlights` is set.
     */
    clearSelection(options?: { keepHighlights?: boolean }): void;
    /**
     * Replace the board's highlighted nets. Resolved by name, then code, then
     * copper uuids; unresolved refs are reported. Never moves the camera
     * unless `focus` is set, and emits no highlight-change for it.
     */
    setHighlightedNets?(
        nets: readonly EcadNetRef[],
        options?: { focus?: boolean },
    ): { applied: EcadNetRef[]; unresolved: EcadNetRef[] };
    getHighlightedNets?(): EcadNetRef[];
    /**
     * Highlight nets on the schematic: everything dims and each net's members
     * are drawn over it on whichever sheet is open. Empty clears it.
     */
    setSchematicHighlightedNets?(nets: readonly SchematicNetMembers[]): Promise<void>;
    /** Netclass styling for the schematic; an empty list puts every item in Default. */
    setSchematicNetClasses?(entries: readonly SchematicNetclassMembers[]): Promise<void>;
    /**
     * The world view: every sheet the net of a label, sheet entry or power
     * symbol reaches, on one canvas, with the connections between them. `~`
     * opens it from the schematic; Escape closes it.
     */
    showWorldView?(page: string, uuid: string): Promise<boolean>;
    hideWorldView?(): void;
    /** Fit the board camera to the highlighted copper. False when empty. */
    focusHighlightedNets?(): boolean;
    /**
     * Routing summary for a board net, resolved by name first and net code
     * second. Null until the board has loaded or when the net is not on it.
     */
    getNetStatistics?(ref: EcadNetStatisticsRef): EcadNetStatistics | null;
    setCommentMode?(enabled: boolean): void;
    setCommentOverlays(request: EcadCommentOverlaySet): EcadCommentAnchorResolution[];
    clearCommentOverlays(context?: EcadCommentContext): void;
    loadDocumentComparison(
        request: EcadDocumentComparisonRequest,
    ): Promise<EcadDocumentComparisonPreparation>;
    prepareComparison(
        request: EcadDocumentComparisonRequest,
    ): Promise<EcadComparisonSession>;
    selectDocumentDiff(
        selection: EcadDocumentComparisonSelection,
    ): Promise<EcadDocumentComparisonSelectionResult>;
    previewDocumentDiff?(
        selection: EcadDocumentComparisonSelection | null,
    ): void;
    clearDocumentDiffSelection?(): void;
    /** Abort in-flight comparison loads without tearing down painted presentation. */
    abortDocumentComparisonLoad?(): void;
    clearDocumentComparison(): void;
    zoomToLocation(x: number, y: number): void;
    switchPage(pageId: string): void;
    /** Resolves once the project has loaded (parse + first paint). */
    readonly ready: Promise<void>;
    /** Switch schematic page and resolve once applied. Awaits readiness first. */
    showPage?(pageId: string): Promise<void>;
    /** Fit the active viewer to a world-space bbox; resolves the settled camera. */
    focusBBox?(x: number, y: number, w: number, h: number): Promise<CameraState | null>;
    /** Focus an item by uuid; resolves the settled camera or null. */
    focusItem?(uuid: string, opts?: { select?: boolean; pad?: number }): Promise<CameraState | null>;
    /**
     * Label / global-label instances that share `name` (for Selection Next/Prev).
     */
    findLabelInstances?(name: string): Array<{
        uuid: string;
        sheet: string;
        name: string;
        kind?: "global" | "net" | "hierarchical" | "sheet-pin";
    }>;
    /** Switch sheet if needed, frame the label uuid, and emit selection. */
    focusLabelInstance?(uuid: string): Promise<boolean>;
    /** Convenience cross-probe by designator/uuid in the active viewer. Prefer requestCrossProbe. */
    crossProbe?(reference: string): Promise<CameraState | null>;
    /** Active tab's camera as a plain value, or null before load. Settable. */
    camera?: CameraState | null;
    navigateSchematicPage?(direction: -1 | 1): boolean;
    navigateSchematicParent?(): boolean;
    getSchematicPages?(): EcadSchematicPageState[];
    getActiveSchematicPage?(): {
        projectPath: string;
        sheetPath: string;
        filename: string;
        name?: string;
        page?: string;
    } | null;
    getPcbViewState?(): EcadPcbViewState | null;
    setPcbLayerVisibility?(name: string, visible: boolean): boolean;
    setPcbLayerHighlight?(name: string | null): boolean;
    applyPcbLayerPreset?(preset: "front" | "back" | "copper" | "outer-copper" | "inner-copper" | "drawings" | "all" | "none"): void;
    setPcbObjectOpacity?(kind: "tracks" | "vias" | "pads" | "zones", opacity: number): void;
    setPcbObjectVisibility?(kind: EcadPcbObjectVisibilityKind, visible: boolean): void;
    setPcbTrackHighlight?(enabled: boolean): void;
    /** Returns whether the mode changed. */
    setPcbColorMode?(mode: EcadPcbColorMode): boolean;
    getScreenLocation(x: number, y: number): { x: number; y: number } | null;
    requestCrossProbe(request: CrossProbeRequest): Promise<
        | { ok: true; targetContext: "SCH" | "PCB"; generation: number }
        | {
              ok: false;
              reason: "empty-value" | "load-error" | "target-unavailable" | "not-found";
              targetContext?: "SCH" | "PCB";
              generation: number;
              message?: string;
          }
    >;
}

declare global {
    interface HTMLElementTagNameMap {
        "ecad-viewer": ECadViewerElement;
    }

    interface HTMLElementEventMap {
        "ecad-viewer:crossprobe:request": CustomEvent<CrossProbeRequest>;
        "ecad-viewer:crossprobe:result": CustomEvent<CrossProbeResult>;
        "ecad-viewer:selection": CustomEvent<EcadSemanticSelectionDetail>;
        "ecad-viewer:crossprobe": CustomEvent<EcadSemanticSelectionDetail>;
        "ecad-viewer:highlight-change": CustomEvent<EcadHighlightChangeDetail>;
        "ecad-viewer:view-state-change": CustomEvent<void>;
        "ecad-viewer:comment-overlay-click": CustomEvent<EcadCommentOverlayHitDetail>;
        "ecad-viewer:document-comparison-ready": CustomEvent<EcadDocumentComparisonPreparation>;
        "ecad-viewer:document-comparison-frame": CustomEvent<EcadDocumentComparisonSelectionResult>;
        "ecad-viewer:transition-trace": CustomEvent<EcadTransitionTraceDetail>;
        "ecad-viewer:comment-area": CustomEvent<EcadCommentAreaDetail>;
        "ecad-viewer:inset-mode": CustomEvent<EcadModeChangeDetail>;
        "ecad-viewer:measure-mode": CustomEvent<EcadModeChangeDetail>;
        "ecad-viewer:measure": CustomEvent<EcadMeasureState>;
        "kicanvas:select": CustomEvent<KiCanvasSelectDetail>;
        camerachange: CustomEvent<CameraState>;
    }

    namespace JSX {
        interface IntrinsicElements {
            'ecad-viewer-embedded': React.DetailedHTMLProps<
                React.HTMLAttributes<HTMLElement> & {
                    url?: string;
                    'is-bom'?: string;
                },
                HTMLElement
            >;
            'ecad-viewer': React.DetailedHTMLProps<
                React.HTMLAttributes<ECadViewerElement> & {
                    url?: string;
                    "show-header"?: boolean | "true" | "false";
                "header-sections"?: string;
                "show-selection-panel"?: string;
                "hide-chrome"?: boolean | "true" | "false";
                "source-mode"?: "auto" | "host";
                },
                ECadViewerElement
            >;
            'ecad-source': React.DetailedHTMLProps<
                React.HTMLAttributes<HTMLElement> & {
                    src?: string;
                },
                HTMLElement
            >;
            'ecad-blob': React.DetailedHTMLProps<
                React.HTMLAttributes<HTMLElement> & {
                    filename?: string;
                    content?: string;
                },
                HTMLElement
            >;
        }
    }
}
