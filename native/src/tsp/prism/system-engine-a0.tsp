import "@typespec/json-schema";
import "./common.tsp";
import "./occurrences-a0.tsp";
import "./system-interface-v1.tsp";

using TypeSpec.JsonSchema;
using Prism.Contracts.Common;

/**
 * System Builder's engine as `prism-kicad system --request` runs it
 * (PHASE1-DESIGN D21, amended 2026-12-03; cli-spec.md §5.11): one request in,
 * one result out. The backend reads boards, the catalog and releases and keeps
 * the stored documents; the engine applies op batches, derives the system view,
 * traces a pin and reviews changes. It ports `backend/app/systems/` at
 * f8e90f985 and gives the same answers on that engine's recorded cases
 * (`src/rs/prism-systems/tests/parity/`).
 *
 * The view, its delta, a trace and a change review are parity documents
 * (conventions.md §4, §5, §10): they keep the names and the `null`s the
 * backend's API, SDK and MCP tools already serve. Lengths are millimetres as
 * the catalog stores them, in each connector's footprint frame (KiCad's Y
 * down, front side) or its device frame.
 */
namespace Prism.Contracts.SystemEngineA0;

// -------------------------------------------------------------------- enums

/** What an occurrence places. */
enum SystemOccurrenceKind {
  /** A KiCad board pinned to a commit. */
  board,

  /** A catalog device pinned to a released revision. */
  device,

  /** A system release placed as a package. */
  package,
}

/** How far a source could be read. */
enum SystemSourceStatus {
  /** Read. */
  ready,

  /** The board's design bundle is still being built; ask again. */
  pending,

  /** The source cannot be read; `detail` says why. */
  failed,

  /** The caller does not have permission to read this source. */
  restricted,
}

/** Whether a view is complete. */
enum SystemViewStatus {
  /** Every source was read. */
  ready,

  /** A board is still being prepared: the view is partial. */
  pending,
}

/** How a mated pair's keys relate (D16). */
enum SystemKeyRelation {
  /** B's key points the same way as A's. */
  aligned,

  /** B's key points the other way. */
  opposite,

  /** Either way: geometry maps only when both agree. */
  either,
}

/** A connection's mapping state. */
enum SystemConnectionStatus {
  /** Every pin of both connectors has a partner. */
  mapped,

  /** Some pins have no partner. */
  partial,

  /** No mapping: pair data or datums are missing. */
  unmapped,

  /** An end is not ready yet. */
  `unknown`,
}

/** Where a connection's mapping came from. */
enum SystemMappingBasis {
  /** The connectors' datums and the pair's key relation. */
  geometry,

  /** The catalog pair's pin map. */
  pinMap: "pin-map",

  /** The mapping the system's author set (`set-mapping`, D35). */
  system,

  /** Logical connection pins paired by matching net names. */
  netMatch: "net-match",

  /** Logical connection pins paired by pin order when net names do not match. */
  byOrder: "by-order",
}

/** How an authored mapping joins pins (D35). */
enum SystemAuthoredMappingKind {
  /** Each pin meets the pin with the same number. */
  byNumber: "by-number",

  /** The author's pin map. */
  pinMap: "pin-map",
}

/** A pin mapping the system's author decided for a mate (D35). */
model SystemAuthoredMapping {
  /** By number or by pin map. */
  kind: SystemAuthoredMappingKind;

  /** A pin → B pin; the keys are A's pin numbers, in the author's order. Present only for `pin-map`. */
  pinMap?: Record<string>;
}

/** Which component a catalog import takes. */
model SystemImportSelection {
  /** The board component's reference designator. */
  reference: string;
}

/** A catalog import that resolves a finding (D35). */
model SystemImportAction {
  /** `catalog-import`: the catalog's project import of one component. */
  kind: "catalog-import";

  /** The import scope. */
  scope: "component";

  /** The project to import from. */
  projectId: string;

  /** The commit the system pins. */
  sourceRevision: string;

  /** The component to import. */
  selection: SystemImportSelection;
}

/** The `set-harness-end-parts` op an end-parts action carries. */
model SystemEndPartsOp {
  /** The op. */
  `op`: "set-harness-end-parts";

  /** The harness. */
  harness: string;

  /** The harness end. */
  end: string;

  /** The proposed housing MPN; absent when the catalog proposes none. */
  housing?: string;

  /** The proposed contact MPN; absent when the catalog proposes none. */
  contact?: string;
}

/** Set an end's housing and contact to the catalog's first proposals (PHASE2-DESIGN §5). */
model SystemEndPartsAction {
  /** `set-harness-end-parts`: apply `op` as it is. */
  kind: "set-harness-end-parts";

  /** The op to apply. */
  `op`: SystemEndPartsOp;
}

/** The `make-cable` op a twist action carries. */
model SystemMakeCableOp {
  /** The op. */
  `op`: "make-cable";

  /** The harness. */
  harness: string;

  /** The pair's wires, in order: positive leg, then negative. */
  wires: string[];

  /** The new cable's name, the pair's signal stem. */
  name: string;
}

/** Twist a differential pair's two wires together as an unjacketed cable (F7). */
model SystemMakeCableAction {
  /** `make-cable`: apply `op` as it is. */
  kind: "make-cable";

  /** The op to apply. */
  `op`: SystemMakeCableOp;
}

/** The pose a set-pose action proposes: millimetres and degrees. */
model SystemPoseValue {
  /** X, mm. */
  x: float64;

  /** Y, mm. */
  y: float64;

  /** Z, mm. */
  z: float64;

  /** Rotation about X, degrees. */
  rx: float64;

  /** Rotation about Y, degrees. */
  ry: float64;

  /** Rotation about Z, degrees. */
  rz: float64;
}

/** The `set-pose` op a place action carries. */
model SystemSetPoseOp {
  /** The op. */
  `op`: "set-pose";

  /** The occurrence. */
  id: string;

  /** The proposed pose: beside the placed boards. */
  pose: SystemPoseValue;
}

/** Place an unplaced occurrence beside the placed ones so its harnesses can route. */
model SystemSetPoseAction {
  /** `set-pose`: apply `op` as it is. */
  kind: "set-pose";

  /** The op to apply. */
  `op`: SystemSetPoseOp;
}

/** What resolves a finding when Prism can do it for the user (D35). */
@oneOf
union SystemFindingAction {
  /** A catalog import. */
  catalogImport: SystemImportAction,

  /** Set an end's parts. */
  endParts: SystemEndPartsAction,

  /** Twist a pair. */
  makeCable: SystemMakeCableAction,

  /** Place an occurrence. */
  setPose: SystemSetPoseAction,
}

/** A finding's severity. */
enum SystemSeverity {
  /** Blocks a release. */
  error,

  /** Needs a look. */
  warning,

  /** For information. */
  info,
}

// ------------------------------------------------------------ shared models

/** A connector datum (D15): origin, mating normal and key direction, mm. */
model SystemDatum {
  /** The origin, ordered `[x, y, z]`. */
  @minItems(3)
  @maxItems(3)
  origin: float64[];

  /** The unit mating normal, ordered `[x, y, z]`. */
  @minItems(3)
  @maxItems(3)
  normal: float64[];

  /** The unit key direction, ordered `[x, y, z]`. */
  @minItems(3)
  @maxItems(3)
  key: float64[];
}

/** A pad in its connector's frame, mm. */
model SystemPad {
  /** The pin number the pad belongs to. */
  pin: string;

  /** X, mm. */
  x: float64;

  /** Y, mm. */
  y: float64;
}

/** A pin as the view shows it. */
model SystemPin {
  /** The pin number. */
  number: string;

  /** The pin name; null when the source has none. */
  name: string | null;

  /** The electrical type; null when the source has none. */
  type: string | null;

  /** The board net; null for a device pin or an unconnected one. */
  net: string | null;
}

/** One end of a connection, sub-port or export. */
model SystemEnd {
  /** The occurrence id. */
  occ: string;

  /** The connector name: a board reference, a device connector or a package port. */
  conn: string;

  /** One sub-port of the connector; absent for the whole connector. */
  subport?: string;
}

/**
 * A pinned or offered source. A board has `projectId`, `commit` and `follow`;
 * a device `componentId` and `revisionId`; a package `systemId` and `release`.
 * A change names only the field it moves.
 */
model SystemSource {
  /** The board's project. */
  projectId?: string;

  /** The board's commit. */
  commit?: string;

  /** Whether the board's branch tip is offered for review. */
  follow?: boolean;

  /** The device's catalog component. */
  componentId?: string;

  /** The device's catalog revision. */
  revisionId?: string;

  /** The package's system. */
  systemId?: string;

  /** The package's release number. */
  @minValue(1)
  release?: int32;
}

// ------------------------------------------------------------------ request

/** A board at one commit. */
model SystemBoardSource {
  /** How far it could be read. */
  status: SystemSourceStatus;

  /** Why it failed; absent otherwise. */
  detail?: string;

  /** Its system-interface projection; present when ready. */
  systemInterface?: Prism.Contracts.SystemInterfaceV1.SystemInterfaceV1;

  /** Its occurrences projection; present when ready. */
  occurrences?: Prism.Contracts.OccurrencesA0.OccurrencesA0;
}

/** A system release as a nesting system reads it. */
model SystemRelease {
  /** Its frozen exports, the package's ports, in the release's order. */
  exports: SystemExport[];

  /** Every system it contains, at any depth, sorted; absent is none. */
  contains?: string[];

  /** Each placed body's box in its root body frame, in the release scene's occurrence-id order; absent in releases made before they were frozen, or with no placed body. */
  bodyBoxesMm?: SystemModelBox[];

  /** True when the caller is not authorized to read this release. */
  restricted?: boolean;
}

/** A catalog part. */
model SystemPart {
  /** The catalog component. */
  componentId: string;

  /** The MPN as the catalog files it. */
  mpn: string;

  /** The part name; absent when it has none. */
  name?: string;

  /** The manufacturer; absent when it has none. */
  manufacturer?: string;

  /** Whether its category files it as a connector. */
  connector: boolean;

  /** `board`, `panel` or `cable` (D30); absent when unset. */
  mount?: string;

  /** Its connector datum; absent when it has none or it cannot be read. */
  datum?: SystemDatum;

  /** Why the datum cannot be read; absent when it can or there is none. */
  datumError?: string;

  /**
   * Footprint id → its datum for connectors placed with that footprint (D61); it wins over
   * `datum`. A board footprint matches a key by its full `Lib:Name` id first, then a key that is
   * only the name, then the one key whose name after the colon is the same. Absent when none.
   */
  footprintDatums?: Record<SystemFootprintDatum>;

  /** Its harness fields (catalog migration 15); absent when it has no harness role. */
  harness?: SystemPartHarness;
}

/** A part's datum for one footprint (D61). */
model SystemFootprintDatum {
  /** The datum; absent when it cannot be read. */
  datum?: SystemDatum;

  /** Why the datum cannot be read; absent when it can. */
  datumError?: string;
}

/** A part's harness fields, as `harness_fields.harness_facts` reads them (PHASE2-DESIGN §5). */
model SystemPartHarness {
  /** `housing`, `contact`, `cable` or another harness role. */
  role: string;

  /** How many cavities a housing has; absent when unset. */
  cavities?: int32;

  /** The contact family a housing takes or a contact belongs to; absent when unset. */
  contactFamily?: string;

  /** The thickest gauge a contact takes, as filed; absent when unset. */
  gaugeMinAwg?: string;

  /** The thinnest gauge a contact takes, as filed; absent when unset. */
  gaugeMaxAwg?: string;

  /** How many wires a cable carries; absent when unset. */
  conductors?: int32;

  /** A wire's or cable's outer diameter in mm, for the bend check (D56); absent when unset. */
  odMm?: float64;

  /** Whether a cable has a shield; absent when unset. */
  shielded?: boolean;

  /** Minimum bundle diameter a covering fits, in mm; absent when unset. */
  diameterMinMm?: float64;

  /** Maximum bundle diameter a covering fits, in mm; absent when unset. */
  diameterMaxMm?: float64;

  /** Heat-shrink recovery ratio; absent when unset. */
  shrinkRatio?: float64;

  /** Rated continuous current per contact or conductor, in amps; absent when unset. */
  currentRatingA?: float64;

  /** Rated working voltage, in volts; absent when unset. */
  voltageRatingV?: float64;

  /** Contact resistance per mated contact, in milliohms; absent when unset. */
  contactResistanceMohm?: float64;

  /** Conductor DC resistance, in ohms per metre at 20 °C; absent when unset. */
  dcResistanceOhmPerM?: float64;

  /** Maximum rated operating temperature, in °C; absent when unset. */
  tempRatingC?: float64;
}

/** One device connector pin. */
model SystemDevicePin {
  /** The pin number. */
  pin: string;

  /** The pin name; absent when it has none. */
  name?: string;

  /** The electrical type; absent when it has none. */
  type?: string;
}

/** One device connector, from its stored interface (P1-03). */
model SystemDeviceConnector {
  /** The connector name. */
  name: string;

  /** The connector's catalog MPN; absent when it names none. */
  part?: string;

  /** MPNs of the parts it mates with (`Prism.<conn>.MatingPart`), in the field's order; absent when it names none. */
  matingParts?: string[];

  /** Its datum in the device frame; absent when it has none. */
  datum?: SystemDatum;

  /** Its pins, in the interface's order. */
  pins: SystemDevicePin[];

  /** Its pads, in the interface's order. */
  pads: SystemPad[];
}

/** A release-blocking device error. */
model SystemDeviceError {
  /** The error code. */
  code: string;

  /** What is wrong. */
  message: string;
}

/** A device revision as the catalog holds it. */
model SystemDevice {
  /** Whether the revision is on the component the system names. */
  found: boolean;

  /** Whether the part is a system device. */
  isDevice: boolean;

  /** Its connectors, in the interface's order; empty when it is not a device. */
  connectors: SystemDeviceConnector[];

  /** Its release-blocking errors, in the catalog's order. */
  errors: SystemDeviceError[];

  /** The component's released revision; absent when none is released. */
  latestReleased?: string;

  /** Its first converted 3D model's box, placed by the footprint's model entry, in the footprint library frame (KiCad: Y down), mm; absent without a converted model. Suggested harness routes keep clear of it. */
  modelBoxMm?: SystemModelBox;
}

/** An axis-aligned box, mm. */
model SystemModelBox {
  /** The least corner, in axis order `[x, y, z]`. */
  minMm: float64[];

  /** The greatest corner, in axis order `[x, y, z]`. */
  maxMm: float64[];
}

/** Pair data seen from one part (D16, D29). */
model SystemPair {
  /** The mated gap, mm; absent when unset. */
  matedGapMm?: float64;

  /** The mated gap's tolerance, mm; absent when unset. */
  matedGapTolMm?: float64;

  /** How the keys relate; absent when unset. */
  keyRelation?: SystemKeyRelation;

  /** This part's pin → the partner's pin, keys in the catalog's order; absent when there is none. */
  pinMap?: Record<string>;
}

/** The catalog facts a request needs. */
model SystemCatalog {
  /** Parts; the keys are lowercased MPNs. */
  parts: Record<SystemPart>;

  /** Device revisions; the keys are `componentId|revisionId`. */
  devices: Record<SystemDevice>;

  /** Pair data seen from part `a`; the keys are `a|b` component ids. */
  pairs: Record<SystemPair>;

  /** Contact MPNs per contact family, sorted by MPN; the keys are lowercased families. Absent when no end needs contacts. */
  contacts?: Record<string[]>;
}

/** Every source a request's documents pin or are offered. */
model SystemSources {
  /** Boards; the keys are `projectId@commit`. */
  boards: Record<SystemBoardSource>;

  /** Releases; the keys are `systemId@release`, and a missing key is a release that does not exist. */
  releases: Record<SystemRelease>;

  /** The catalog facts. */
  catalog: SystemCatalog;

  /** Branch tips of followed boards; the keys are project ids. */
  tips: Record<string>;

  /** Latest release numbers; the keys are system ids. */
  latestReleases: Record<int32>;
}

/** What to keep of a view. */
model SystemViewFilter {
  /** Only this occurrence and what touches it. */
  occurrence?: string;

  /** Only this connection, its nets and findings. */
  connection?: string;

  /** Only the system net with this id, name or label (names ignore case). */
  net?: string;

  /** Only findings of this severity or worse. */
  severity?: SystemSeverity;
}

/** Apply an op batch, all or nothing (PHASE1-DESIGN §4.3). */
model SystemApplyOperation {
  /** The operation. */
  kind: "apply";

  /** The stored `prism.system.v4` document as JSON text. */
  document: string;

  /** The op batch as a JSON array text; the engine checks each op and refuses the first bad one by index. */
  ops: string;

  /** Who applies it, recorded on accepted findings. */
  actor: string;

  /** When, recorded on accepted findings. */
  now: string;

  /** Where the system sits among releases; present, a package that would contain the system itself is refused (`cycle`). */
  nesting?: SystemNesting;

  /** The document's sources; present, a B2B connection to a connector whose mount is `cable` is refused (`cable-connector`, D32). */
  sources?: SystemSources;
}

/** The edited system and the releases that contain it. */
model SystemNesting {
  /** The system's id. */
  system: string;

  /** Every release (`systemId@number`) that contains the system at any depth, in any order. */
  containing?: string[];
}

/** Derive a document's view. */
model SystemViewOperation {
  /** The operation. */
  kind: "view";

  /** The `prism.system.v4` document as JSON text. */
  document: string;

  /** Another document as JSON text; when present, the result's `delta` compares the view with this one's. */
  baseline?: string;

  /** The sources of both documents. */
  sources: SystemSources;

  /** What to keep of the view; the delta is of the whole views. */
  filter?: SystemViewFilter;
}

/** How deep a trace expands inside each board. */
enum SystemTraceDepth {
  /** Connector pins only. */
  connector,

  /** Include board ICs, test points, and passives. */
  silicon,
}

/** Trace one pin or net through the system. */
model SystemTraceOperation {
  /** The operation. */
  kind: "trace";

  /** The `prism.system.v4` document as JSON text. */
  document: string;

  /** The document's sources. */
  sources: SystemSources;

  /** `occurrence/connector/pin`, `occurrence/ref/pin` (silicon depth), or `net:<id>`. */
  pin: string;

  /** The stored views of the releases packages pin, at any depth; the keys are `systemId@release`. The trace goes on inside them. */
  frozen?: Record<SystemFrozenView>;

  /** Whether to stop at board connectors (`connector`) or expand to silicon ICs and test points (`silicon`). */
  depth?: SystemTraceDepth;

  /** When true at silicon depth, bridge 2-pin non-DNP series passives (R, L, FB, F, D) between non-power nets. */
  bridgePassives?: boolean;
}

/** What a trace reads of a release's stored view. */
model SystemFrozenView {
  /** Its occurrences, in view order. */
  occurrences: SystemFrozenOccurrence[];

  /** Its connections, in view order. */
  connections: SystemFrozenConnection[];

  /** Its harnesses, in view order. */
  harnesses: SystemFrozenHarness[];

  /** Its exports, in view order. */
  exports: SystemFrozenExport[];
}

/** An occurrence of a stored view. */
model SystemFrozenOccurrence {
  /** The occurrence id. */
  id: string;

  /** Its name. */
  name: string;

  /** What it is. */
  kind: SystemOccurrenceKind;

  /** Its pinned source. */
  source: SystemSource;

  /** Its connectors, in view order. */
  connectors: SystemFrozenConnector[];
}

/** A connector of a stored view. */
model SystemFrozenConnector {
  /** The connector name. */
  name: string;

  /** Its pins, in connector order. */
  pins: SystemPin[];
}

/** A connection of a stored view. */
model SystemFrozenConnection {
  /** The connection id. */
  id: string;

  /** End A. */
  a: SystemEnd;

  /** End B. */
  b: SystemEnd;

  /** The mapped pin rows, in mapping order. */
  pins: SystemFrozenPinRow[];
}

/** A mapped pin pair. */
model SystemFrozenPinRow {
  /** A's pin. */
  a: SystemPin;

  /** B's pin. */
  b: SystemPin;
}

/** A harness of a stored view. */
model SystemFrozenHarness {
  /** The harness id. */
  id: string;

  /** Its name. */
  name: string;

  /** Each item's designator; the keys are item ids. */
  designators: Record<string>;

  /** Its nodes, in harness order. */
  nodes: SystemFrozenNode[];

  /** Its wires, in harness order. */
  wires: SystemFrozenWire[];
}

/** A harness node of a stored view. */
model SystemFrozenNode {
  /** The node id. */
  id: string;

  /** `breakout` or `splice`. */
  kind: string;
}

/** A wire of a stored view. */
model SystemFrozenWire {
  /** The wire id. */
  id: string;

  /** End A. */
  a: SystemFrozenWireEnd;

  /** End B. */
  b: SystemFrozenWireEnd;
}

/** A wire end of a stored view. */
model SystemFrozenWireEnd {
  /** The harness end or node id. */
  end: string;

  /** The bound occurrence; empty when unbound or a node. */
  occ: string;

  /** The bound connector; empty when unbound or a node. */
  conn: string;

  /** Backshell or open; null when it takes a cavity. */
  termination: SystemHarnessTermination | null;

  /** The pin its cavity mates with; null when there is none. */
  pin: SystemPin | null;
}

/** An export of a stored view. */
model SystemFrozenExport {
  /** The port's name. */
  name: string;

  /** What it exports. */
  end: SystemEnd;
}

/** Review the available changes. */
model SystemChangesOperation {
  /** The operation. */
  kind: "changes";

  /** The `prism.system.v4` document as JSON text. */
  document: string;

  /** The pinned sources and the offered ones. */
  sources: SystemSources;

  /** Only this occurrence's change; absent for all. */
  occurrence?: string;
}

/** What a release of the document would freeze, and what stops it (PHASE1-DESIGN §8). */
model SystemReleaseOperation {
  /** The operation. */
  kind: "release";

  /** The `prism.system.v4` document as JSON text. */
  document: string;

  /** The document's sources. */
  sources: SystemSources;

  /** The system's id, to find a package that contains it. */
  systemId: string;
}

/** One engine operation. */
@oneOf
union SystemOperation {
  /** Apply an op batch. */
  apply: SystemApplyOperation,

  /** Derive the view. */
  view: SystemViewOperation,

  /** Trace a pin. */
  trace: SystemTraceOperation,

  /** Review changes. */
  changes: SystemChangesOperation,

  /** Check and freeze a release. */
  release: SystemReleaseOperation,
}

/** The input of `prism-kicad system --request`. */
@jsonSchema
@id("urn:prism:schema:prism.system_engine.request:a0")
@extension("title", "System engine request a0")
model SystemEngineRequestA0 {
  /** Schema id. */
  schema: "prism.system_engine.request.a0";

  /** What to do. */
  operation: SystemOperation;
}

// ------------------------------------------------------------------- view

/** A catalog part as a connector names it. */
model SystemPartRef {
  /** The catalog component. */
  componentId: string;

  /** Its MPN. */
  mpn: string;

  /** Its name; null when it has none. */
  name: string | null;

  /** Its manufacturer; null when it has none. */
  manufacturer: string | null;
}

/** A connector of an occurrence. */
model SystemConnector {
  /** Its name. */
  name: string;

  /** Its MPN; null when it has none. */
  mpn: string | null;

  /** Its catalog part; null when the MPN is not in the catalog. */
  part: SystemPartRef | null;

  /** Its mount; null when unknown. */
  mount: string | null;

  /** Whether a datum is known for it. */
  hasDatum: boolean;

  /** How many pins it has. */
  pinCount: Count;

  /** Its pins, in the source's order. */
  pins: SystemPin[];
}

/** An occurrence with its source status and connectors. */
model SystemViewOccurrence {
  /** Its id. */
  id: string;

  /** Its name. */
  name: string;

  /** What it places. */
  kind: SystemOccurrenceKind;

  /** Its pinned source. */
  source: SystemSource;

  /** How far its source could be read. */
  status: SystemSourceStatus;

  /** The newer source offered for review; null when there is none. */
  change: SystemSource | null;

  /** Its connectors, in the source's order. */
  connectors: SystemConnector[];
}

/** The pair data a connection used. */
model SystemPairData {
  /** The mated gap, mm; null when unset. */
  matedGapMm: float64 | null;

  /** Its tolerance, mm; null when unset. */
  matedGapTolMm: float64 | null;

  /** How the keys relate; null when unset. */
  keyRelation: SystemKeyRelation | null;

  /** Pin map; the keys are A's pins, in the catalog's order. Null when there is none. */
  pinMap: Record<string> | null;
}

/** One mapped pin pair. */
model SystemPinRow {
  /** A's pin. */
  a: SystemPin;

  /** B's pin. */
  b: SystemPin;

  /** The system net id it joins. */
  net: string;
}

/** Which end of a connection. */
enum SystemConnectionSide {
  /** The A end. */
  a,

  /** The B end. */
  b,
}

/** A pin the mapping gives no partner. */
model SystemUnpairedPin {
  /** Its end. */
  side: SystemConnectionSide;

  /** The pin. */
  pin: SystemPin;
}

/** Electrical and routing intent attached to a logical connection. */
model SystemLogicalRequirements {
  /** Signal class (e.g. Power, Digital, Analog, RF, Pyro). */
  signalClass?: string;

  /** Maximum expected current in amperes. */
  maxCurrentA?: float64;

  /** Maximum allowable voltage drop in millivolts. */
  maxDropMv?: float64;

  /** Whether the link requires shielding. */
  shielded?: boolean;

  /** Whether the link requires twisted-pair construction. */
  twistedPair?: boolean;

  /** EMC segregation class. */
  emcClass?: string;

  /** Freeform engineering notes. */
  note?: string;
}

/** Physical harness realization status for a logical connection. */
enum SystemLogicalAllocationStatus {
  /** No harness wires realize this logical link yet. */
  unallocated,

  /** Some pins are wired in a harness, others remain unrouted. */
  partial,

  /** Every mapped pin pair is realized by harness wires. */
  routed,
}

/** Physical harness allocation summary and 3D airwire anchors for a logical connection. */
model SystemLogicalAllocation {
  /** Realization status. */
  status: SystemLogicalAllocationStatus;

  /** Number of mapped pins realized in physical harness wires. */
  wiredPins: Count;

  /** Total number of pins on the logical link. */
  totalPins: Count;

  /** Harness ids carrying wires for this logical link, in document order. */
  harnessIds: string[];

  /** Estimated outer diameter in mm based on pin count and requirements. */
  estimatedOdMm?: float64;

  /** Placed 3D anchor of endpoint A in root frame (mm), ordered `[x, y, z]`, for 3D airwires. */
  @minItems(3)
  @maxItems(3)
  pointAMm?: float64[];

  /** Placed 3D anchor of endpoint B in root frame (mm), ordered `[x, y, z]`, for 3D airwires. */
  @minItems(3)
  @maxItems(3)
  pointBMm?: float64[];
}

/** Emergent shared 3D routing corridor summary along an authored pathway. */
model SystemCorridor {
  /** Pathway id. */
  pathwayId: string;

  /** Pathway display name. */
  name: string;

  /** Co-routed `harness/bundle` ids snapped along this pathway, in document order. */
  bundleIds: string[];

  /** Combined packed outer diameter of all co-routed bundles in mm. */
  combinedOdMm: float64;

  /** Distinct EMC signal classes present in this corridor, sorted lexicographically. */
  emcClasses: string[];

  /** Human-readable EMC co-routing conflict description; absent when clean. */
  emcConflict?: string;
}

/** A connection with its pin mapping. */
model SystemViewConnection {
  /** Its id. */
  id: string;

  /** `b2b` direct mate, or `logical` decoupled electrical link. */
  kind: string;

  /** The A end. */
  a: SystemEnd;

  /** The B end. */
  b: SystemEnd;

  /** Its mapping state. */
  status: SystemConnectionStatus;

  /** Where the mapping came from; null when unmapped. */
  basis: SystemMappingBasis | null;

  /** The authored mapping; null when the catalog decides. */
  mapping: SystemAuthoredMapping | null;

  /** The catalog pair data; null when the parts are unknown or not paired. */
  pair: SystemPairData | null;

  /** The mapped pairs, in natural order of A's pin. */
  pins: SystemPinRow[];

  /** Pins without a partner when mapped or partial: A's, then B's, each in connector order. */
  unpaired: SystemUnpairedPin[];

  /** Electrical and routing requirements on a logical connection. */
  requirements?: SystemLogicalRequirements;

  /** Physical harness realization status and 3D airwire anchors for a logical connection. */
  allocation?: SystemLogicalAllocation;
}

/** One board net in a system net. */
model SystemLocalNet {
  /** The occurrence. */
  occ: string;

  /** The board net. */
  net: string;
}

/** A system net. */
model SystemNet {
  /** `net:` and its smallest node. */
  id: string;

  /** The one short net name its board nets share; null when they differ or it has none. */
  name: string | null;

  /** Its name, the names joined by ` / `, or its first node. */
  label: string;

  /** Its board nets, in node order. */
  nets: SystemLocalNet[];

  /** Its net-less pins as `occ/conn/pin`, in node order. */
  pins: string[];
}

/** What a release freezes for a package port. */
model SystemExported {
  /** The connector's MPN; null when it has none. */
  mpn: string | null;

  /** Its mount; null when unknown. */
  mount: string | null;

  /** Its datum in the inner connector's own library frame (KiCad's, Y down); null when none is known. */
  datum: SystemDatum | null;

  /** The exported pins' pads, in the connector's order. */
  pads: SystemPad[];

  /**
   * The connector frame in this system's root body frame (P3-02b, D53): `origin`,
   * `normal` (the frame's z) and `key` (its x), right-handed (Y up), so a nesting
   * system places the package by it as it is, without the library mirror `datum`
   * needs. Absent when the connector has no datum, when nothing places its
   * occurrence, and in releases made before P3-02b; a mate on such a port places
   * nothing (`place.datum-missing`).
   */
  bodyDatum?: SystemDatum;
}

/** An export with the pins it exposes. */
model SystemExport {
  /** Its id. */
  id: string;

  /** Its name. */
  name: string;

  /** What it exports. */
  end: SystemEnd;

  /** The pins it exposes: the sub-port's in its order, else the connector's. */
  pins: SystemPin[];

  /** What a release freezes; null when the end is missing or not ready. */
  connector: SystemExported | null;

  /** The occurrence names it comes from, in nesting order, outermost first: its end's occurrence, then that connector's own path when the end is a nested package's port (F20). */
  path: string[];
}

/** Who accepted a finding. */
model SystemAcceptance {
  /** Why. */
  note: string;

  /** Who. */
  by: string;

  /** When. */
  at: string;
}

/** A finding with its stable key. */
model SystemFinding {
  /** `code:subject`, stable across recomputation. */
  key: string;

  /** The finding code (PHASE1-DESIGN §6). */
  code: string;

  /** Its severity. */
  severity: SystemSeverity;

  /** What is wrong. */
  message: string;

  /** The ids it concerns, sorted. */
  items: string[];

  /** What resolves it; null when only the user can. */
  action: SystemFindingAction | null;

  /** Its acceptance; null when open. */
  accepted: SystemAcceptance | null;

  /** SHA-256 prefix over the underlying fault payload; reopens stale acceptances when faults change. */
  fingerprint?: string;
}

/** Open findings per severity, and how many are accepted. */
model SystemCounts {
  /** Open errors. */
  error: Count;

  /** Open warnings. */
  warning: Count;

  /** Open infos. */
  info: Count;

  /** Accepted findings. */
  accepted: Count;
}

/** The derived view of a system. */
model SystemView {
  /** Whether every source was read. */
  status: SystemViewStatus;

  /** Occurrences, in document order. */
  occurrences: SystemViewOccurrence[];

  /** Connections, in document order. */
  connections: SystemViewConnection[];

  /** System nets, ordered by label ignoring case, then id. */
  nets: SystemNet[];

  /** Exports, in document order. */
  exports: SystemExport[];

  /** Sub-ports the boards' nets suggest (D33), by occurrence and connector order; never stored until accepted. */
  subportSuggestions: SystemSubportSuggestion[];

  /** B2B mates the catalog suggests (D28), ordered by key; never stored until accepted. */
  suggestions: SystemMateSuggestion[];

  /** Harnesses (phase 2), in document order; absent when the system has none. */
  harnesses?: SystemHarness[];

  /** Emergent shared 3D pathway corridors with combined packed OD and EMC checks, in document order; absent when none. */
  corridors?: SystemCorridor[];

  /** 3D placement (phase 3): every occurrence's pose in the root's body frame; absent when the system has no occurrences. */
  placement?: SystemPlacement;

  /** Findings, ordered worst first, then by key. */
  findings: SystemFinding[];

  /** Finding counts. */
  counts: SystemCounts;
}

/** Why two connectors are suggested as a mate. */
enum SystemMateBasis {
  /** Their parts are paired in the catalog. */
  catalogPair: "catalog-pair",

  /** One names the other's MPN as a mating part. */
  matingPart: "mating-part",
}

/** 3D placement (PHASE3-DESIGN §8, D49–D52). */
model SystemPlacement {
  /** The root occurrence: the document's `rootOccurrence`, else its first occurrence. */
  root: string;

  /** Each occurrence's pose, in document order. */
  occurrences: SystemPlacementOccurrence[];

  /** Mates outside the placement tree, with how far each closes its loop, in connection-id order. */
  loops: SystemPlacementLoop[];
}

/** How an occurrence is placed. */
enum SystemPlacementSource {
  /** The root occurrence: the frame everything else is in. */
  root: "root",

  /** Placed through a mate's datum chain. */
  mate: "mate",

  /** Placed by its stored free pose. */
  free: "free",

  /** Nothing places it: at the root's origin. */
  unplaced: "unplaced",
}

/** One occurrence's pose. */
model SystemPlacementOccurrence {
  /** The occurrence id. */
  occ: string;

  /** `root`, `mate` (through `via`), `free` (its stored pose) or `unplaced` (at the root's origin, no data to place it). */
  source: SystemPlacementSource;

  /** The mate that places it, when `source` is `mate`. */
  via?: string;

  /** The pose in the root's body frame. */
  pose: SystemPose;
}

/** A rigid pose: position in mm, angles in degrees about fixed X, then Y, then Z, and the same as a column-major 4×4 matrix. */
model SystemPose {
  /** Position x, mm. */
  x: float64;

  /** Position y, mm. */
  y: float64;

  /** Position z, mm. */
  z: float64;

  /** Rotation about X, degrees. */
  rx: float64;

  /** Rotation about Y, degrees. */
  ry: float64;

  /** Rotation about Z, degrees. */
  rz: float64;

  /** The 4×4 matrix in column-major order: column 0 (x axis), 1, 2, then the translation column. */
  @minItems(16)
  @maxItems(16)
  matrix: float64[];
}

/** A mate that closes a loop: where it would put its child against where the placement tree did. */
model SystemPlacementLoop {
  /** The connection id. */
  connection: string;

  /** Translation between the two poses, mm. */
  offsetMm: float64;

  /** Rotation between the two poses, degrees, in the root's body frame. */
  angleDeg: Degrees;
}

/** A suggested B2B mate (D28) between two free rigid connectors. */
model SystemMateSuggestion {
  /** `sug:<occA>/<connA>~<occB>/<connB>`, sides sorted. */
  key: string;

  /** The first end. */
  a: SystemEnd;

  /** The second end. */
  b: SystemEnd;

  /** Why they are suggested. */
  basis: SystemMateBasis;

  /** Its group of competing candidates, numbered from 1 in key order. */
  group: int32;

  /** Whether a connector of it has another candidate; `accept-suggestions` with `all` takes only unambiguous ones. */
  ambiguous: boolean;

  /** Whether the pair has a mated gap and key relation, so the mate will map. */
  complete: boolean;

  /** How well the two boards' nets agree across the pins, to choose between rivals. */
  nets: SystemNetAgreement;
}

/** Pin pairs of a suggested mate whose nets agree: through the pair's pin map, else pin n to pin n. */
model SystemNetAgreement {
  /** Pin pairs with a net on both sides and the same name without its sheet path. */
  @minValue(0)
  agree: int32;

  /** Pin pairs with a net on both sides. */
  @minValue(0)
  compared: int32;
}

/** Where a suggested sub-port comes from. */
enum SystemSubportBasis {
  /** The pins whose nets belong to one hierarchical sheet. */
  sheet: "sheet",

  /** The pins whose net names share a stem (`CAN_H`, `CAN_L`). */
  netFamily: "net-family",
}

/** The op that accepts a sub-port suggestion; the client adds the new sub-port's `id`. */
model SystemSubportAccept {
  /** Always `accept-subport-suggestion`. */
  `op`: "accept-subport-suggestion";

  /** The suggestion's key. */
  key: string;

  /** The occurrence. */
  occ: string;

  /** The connector. */
  conn: string;

  /** The sub-port's name. */
  name: string;

  /** Its pin numbers, in connector order. */
  pins: string[];
}

/** A suggested sub-port (D33). */
model SystemSubportSuggestion {
  /** `sps:<occ>/<conn>/<source>`. */
  key: string;

  /** The occurrence. */
  occ: string;

  /** The connector. */
  conn: string;

  /** The suggested name. */
  name: string;

  /** Where it comes from. */
  basis: SystemSubportBasis;

  /** Pin numbers, in connector order. */
  pins: string[];

  /** The pins' nets, in the same order. */
  nets: string[];

  /** The op that stores it. */
  accept: SystemSubportAccept;
}

/** Findings raised and cleared. */
model SystemFindingsDelta {
  /** New findings, sorted by key. */
  raised: SystemFinding[];

  /** Keys of findings gone, sorted. */
  cleared: string[];
}

/** A connection whose status changed. */
model SystemStatusChange {
  /** The connection. */
  id: string;

  /** Its status before; null when it did not exist. */
  before: SystemConnectionStatus | null;

  /** Its status after; null when it no longer exists. */
  after: SystemConnectionStatus | null;
}

/** Net counts before and after. */
model SystemNetCounts {
  /** Before. */
  before: Count;

  /** After. */
  after: Count;
}

/** Finding counts before and after. */
model SystemCountsChange {
  /** Before. */
  before: SystemCounts;

  /** After. */
  after: SystemCounts;
}

/** What a batch or a change does to the view (D25). */
model SystemDelta {
  /** Findings raised and cleared. */
  findings: SystemFindingsDelta;

  /** Connections whose status changed, sorted by id. */
  connections: SystemStatusChange[];

  /** Net counts. */
  nets: SystemNetCounts;

  /** Finding counts. */
  counts: SystemCountsChange;

  /** The after side's status. */
  status: SystemSourceStatus;
}

// ------------------------------------------------------------ trace, review

/** The system net a traced pin is on. */
model SystemTraceNet {
  /** Its id. */
  id: string;

  /** Its name; null when its board nets' names differ. */
  name: string | null;

  /** Its label. */
  label: string;
}

/** One pin joined to the traced pin. */
model SystemTraceMember {
  /** The occurrence id. */
  occ: string;

  /** The occurrence name. */
  occurrence: string;

  /** The connector. */
  conn: string;

  /** The pin number. */
  number: string;

  /** The pin name; null when it has none. */
  name: string | null;

  /** The electrical type; null when it has none. */
  type: string | null;

  /** The board net; null when it has none. */
  net: string | null;

  /** Component role (`connector`, `ic`, `test_point`, `passive`, `component`); present in silicon depth. */
  role?: string;

  /** Component MPN when available (silicon depth). */
  mpn?: string;

  /** True when the component is marked DNP (silicon depth). */
  dnp?: boolean;
}

/** Every pin joined to one pin. */
model SystemTrace {
  /** Its system net; null when the pin is on no mapped mate. */
  net: SystemTraceNet | null;

  /** The joined pins, by occurrence id, then connector and pin order. */
  members: SystemTraceMember[];

  /** The joined pins once each, with how each was reached, in breadth-first order from the start. */
  hops: SystemTraceHop[];
}

/** How a traced pin was reached. */
enum SystemTraceViaKind {
  /** The traced pin. */
  start,

  /** Into a package: from its port to the inner pin it exports. */
  port,

  /** A board's or device's net. */
  net,

  /** A package's inner net. */
  package,

  /** A mate's pin row. */
  mate,

  /** A harness wire. */
  wire,

  /** A 2-pin non-DNP series passive bridged in silicon trace mode. */
  passive_bridge,
}

/** How a traced pin was reached. */
model SystemTraceVia {
  /** What joined it to the hop before. */
  kind: SystemTraceViaKind;

  /** The mate's id, `harness/wire`, or `occ/ref`; null otherwise. */
  id: string | null;

  /** The net's name, the harness name and wire designator, passive ref/value, or the port's name; null otherwise. */
  label: string | null;

  /** Optional physical detail (AWG/colour/cable/length/patch vias on a wire, or MPN on a passive bridge). */
  detail?: string;
}

/** A traced pin, in reach order. */
model SystemTraceHop {
  ...SystemTraceMember;

  /** How it was reached. */
  via: SystemTraceVia;

  /** The index of the hop before it; null for the start. */
  from: int32 | null;

  /** For a package's port: the inner occurrences it comes from, in order, outermost first. */
  path?: string[];

  /** Inside packages: the package occurrences' names, in order, outermost first; absent on the system's own pins. */
  within?: string[];
}

/** A pin whose name or net changed. */
model SystemPinChange {
  /** The pin. */
  pin: string;

  /** Before; null when it had none. */
  from: string | null;

  /** After; null when it has none. */
  to: string | null;
}

/** A connector's MPN changed. */
model SystemMpnChange {
  /** Before; null when it had none. */
  from: string | null;

  /** After; null when it has none. */
  to: string | null;
}

/** A connector boolean attribute changed (such as DNP). */
model SystemBoolChange {
  /** Before. */
  from: boolean;

  /** After. */
  to: boolean;
}

/** What changed on a kept connector. */
model SystemConnectorChange {
  /** The connector. */
  name: string;

  /** Pins added, sorted. */
  pinsAdded: string[];

  /** Pins removed, sorted. */
  pinsRemoved: string[];

  /** Pins renamed, sorted by pin. */
  pinsRenamed: SystemPinChange[];

  /** Nets changed, sorted by pin. */
  netsChanged: SystemPinChange[];

  /** Electrical pin types changed, sorted by pin. */
  pinTypesChanged?: SystemPinChange[];

  /** The MPN change; null when it is the same. */
  mpnChanged: SystemMpnChange | null;

  /** The DNP flag change; null when it is the same. */
  dnpChanged?: SystemBoolChange | null;

  /** Whether the datum or a pad moved. */
  datumMoved: boolean;
}

/** The connector differences of one occurrence. */
model SystemInterfaceDiff {
  /** Connectors added, sorted. */
  connectorsAdded: string[];

  /** Connectors removed, sorted. */
  connectorsRemoved: string[];

  /** Connectors changed, sorted by name. */
  connectorsChanged: SystemConnectorChange[];
}

/** The op that accepts a change. */
model SystemAccept {
  /** Always `accept-change`. */
  `op`: "accept-change";

  /** The occurrence. */
  id: string;

  /** The new commit or revision, or the new release number. */
  to: string | int32;
}

/** One available change. */
model SystemChange {
  /** The occurrence. */
  occurrence: string;

  /** Its name. */
  name: string;

  /** What it places. */
  kind: SystemOccurrenceKind;

  /** The pinned value of the field the change moves. */
  from: SystemSource;

  /** The offered value. */
  to: SystemSource;

  /** How far the offered source could be read. */
  status: SystemSourceStatus;

  /** Why it failed; null otherwise. */
  detail: string | null;

  /** The connector differences. */
  `interface`: SystemInterfaceDiff;

  /** Connections on changed or removed connectors, sorted. */
  connections: string[];

  /** Exports on changed or removed connectors, sorted. */
  exports: string[];

  /** Harnesses ending on changed or removed connectors, sorted. */
  harnesses?: string[];

  /** What accepting does to the view. */
  delta: SystemDelta;

  /** The op that accepts it. */
  accept: SystemAccept;
}

// ------------------------------------------------------------------ result

/** An op batch was applied. */
model SystemAppliedResult {
  /** The answer. */
  kind: "applied";

  /** The new document as JSON text. */
  document: string;
}

/** An op could not be applied, so nothing was. */
model SystemRefusal {
  /** The op's index in the batch; −1 for an empty batch. */
  @minValue(-1)
  index: int32;

  /** The op's name, or `batch`. */
  `op`: string;

  /** The reason code. */
  reason: string;

  /** What is wrong. */
  detail: string;
}

/** An op batch was refused. */
model SystemRefusedResult {
  /** The answer. */
  kind: "refused";

  /** The first refused op. */
  refusal: SystemRefusal;
}

/** A derived view. */
model SystemViewResult {
  /** The answer. */
  kind: "view";

  /** The view, filtered as asked. */
  view: SystemView;

  /** The whole view compared with the baseline's; absent without a baseline. */
  delta?: SystemDelta;
}

/** A trace. */
model SystemTraceResult {
  /** The answer. */
  kind: "trace";

  /** The trace; absent when the system has no such pin. */
  trace?: SystemTrace;
}

/** A change review. */
model SystemChangesResult {
  /** The answer. */
  kind: "changes";

  /** The available changes, sorted by occurrence id. */
  changes: SystemChange[];
}

/** What stops a release. */
enum SystemReleaseBlockerReason {
  /** A source is still being prepared. */
  pending,

  /** The view has unaccepted errors. */
  errors,

  /** A package contains the system itself. */
  cycle,
}

/** Why a release cannot be made. */
model SystemReleaseBlocker {
  /** Why. */
  reason: SystemReleaseBlockerReason;

  /** What, in words. */
  detail: string;
}

/**
 * A release's frozen scene (P3-02b, D53): every occurrence's pose in the system's
 * root body frame. A package occurrence names the release whose own scene goes
 * inside it, so a reader flattens nesting one release at a time:
 * `pose(inner) = pose(package) ∘ pose(inner in the package's root)`.
 */
model SystemReleaseScene {
  /** The root occurrence: its body frame is the package's body frame. */
  root: string;

  /** Every occurrence, in document order. */
  occurrences: SystemSceneOccurrence[];

  /** Each placed body's box in the root body frame, in occurrence-id order; absent with no placed body. */
  bodyBoxesMm?: SystemModelBox[];
}

/** One occurrence of a frozen scene. */
model SystemSceneOccurrence {
  /** The occurrence id. */
  occ: string;

  /** What it is. */
  kind: SystemOccurrenceKind;

  /** The pinned source, without `follow`. */
  source: SystemSource;

  /** How the release placed it; `unplaced` is at the root's origin with no data to place it. */
  placedBy: SystemPlacementSource;

  /** The pose in the root's body frame. */
  pose: SystemPose;
}

/** A release as the system would make it now. */
model SystemReleaseResult {
  /** The answer. */
  kind: "release";

  /** The whole view the release freezes. */
  view: SystemView;

  /** Every system its packages contain, at any depth, sorted. */
  contains: string[];

  /** The scene the release freezes (P3-02b, D53); null when the system has no occurrences. */
  scene: SystemReleaseScene | null;

  /** Empty when the release can be made; pending, errors, cycle, in that order. */
  blockers: SystemReleaseBlocker[];
}

/** One engine answer. */
@oneOf
union SystemResult {
  /** Applied. */
  applied: SystemAppliedResult,

  /** Refused. */
  refused: SystemRefusedResult,

  /** A view. */
  view: SystemViewResult,

  /** A trace. */
  trace: SystemTraceResult,

  /** A review. */
  changes: SystemChangesResult,

  /** A release. */
  release: SystemReleaseResult,
}

/** What `prism-kicad system` prints on stdout. */
@jsonSchema
@id("urn:prism:schema:prism.system_engine.result:a0")
@extension("title", "System engine result a0")
model SystemEngineResultA0 {
  /** Schema id. */
  schema: "prism.system_engine.result.a0";

  /** The answer. */
  result: SystemResult;
}

// ------------------------------------------------------------------ harnesses (phase 2)

/** A harness as the view shows it (PHASE2-DESIGN §4). */
model SystemHarness {
  /** The harness id. */
  id: string;

  /** The harness name. */
  name: string;

  /** How the designators are numbered (F16). */
  numbering: SystemHarnessNumbering;

  /** Designators (F16): the keys are the harness's port, node, bundle, wire and cable ids, the values `C1`, `W3`, `CB1`…, keys in id order. */
  designators: Record<string>;

  /** Ends, in document order. */
  ends: SystemHarnessEnd[];

  /** Breakouts and patch connectors, in document order. */
  nodes: SystemHarnessNode[];

  /** Bundles, in document order. */
  bundles: SystemHarnessBundle[];

  /** Wires, in document order. */
  wires: SystemHarnessWire[];

  /** Assemblies: the bundle graph cut at patch connectors, in number order from 1. */
  assemblies: SystemHarnessAssembly[];

  /** Cables and twisted groups (F7), in document order. */
  cables: SystemHarnessCable[];

  /** Parts and wire per assembly, in order of first use: ends, patch connectors, then wire segments. */
  bom: SystemHarnessBomLine[];
}

/** A side of the harness block. */
enum SystemHarnessEndSide {
  /** The left side. */
  left: "left",

  /** The right side. */
  right: "right",
}

/** Whether an end's connector was found. */
enum SystemHarnessEndStatus {
  /** The connector exists. */
  ok: "ok",

  /** The occurrence has no such connector. */
  missing: "missing",

  /** The occurrence's source is not ready. */
  notRead: "unknown",

  /** A port bound to no connector yet (D-H1). */
  unbound: "unbound",
}

/** A harness end and the connector it mates with. */
model SystemHarnessEnd {
  /** The end id, unique in its harness: a port of the harness block. */
  id: string;

  /** The occurrence id; empty while the end is unbound. */
  occ: string;

  /** The occurrence's name; empty while the end is unbound. */
  occurrence: string;

  /** The connector name; empty while the end is unbound. */
  conn: string;

  /** The sub-port the end binds (D-H11); null when it binds the whole connector or nothing. */
  subport: string | null;

  /** Where a nested package's port comes from inside it, in nesting order, outermost first (F20); absent for a board's or device's connector. */
  path?: string[];

  /** The block side the port sits on. */
  side: SystemHarnessEndSide;

  /** Whether the connector was found. */
  status: SystemHarnessEndStatus;

  /** The connector's MPN; null when it has none. */
  mpn: string | null;

  /** The connector's mount; null when unknown. */
  mount: string | null;

  /** The housing MPN; null until chosen. */
  housing: string | null;

  /** The contact MPN; null until chosen. */
  contact: string | null;

  /** The backshell accessory's MPN; null when none. */
  backshell: string | null;

  /** The connector's other parts (F6), in kind order. */
  accessories: SystemHarnessAccessory[];

  /** Parts the catalog proposes, best first. */
  proposals: SystemHarnessProposals;

  /** The assembly the end belongs to. */
  assembly: string;

  /** Every pin of the connector, or of its sub-port, in connector order, with the wire on its cavity. */
  cavities: SystemHarnessCavity[];

  /** The board connector's mating datum in the system's root frame (D-H13), where the harness connector sits; null while the occurrence is unplaced or the part has no datum. */
  pose: SystemDatum | null;
}

/** Parts the catalog proposes for an end. */
model SystemHarnessProposals {
  /** Housing MPNs, best first (ordered by preference). */
  housing: string[];

  /** Contact MPNs, best first (ordered by preference). */
  contact: string[];
}

/** A cavity: the pin it mates with, and the wire on it. */
model SystemHarnessCavity {
  ...SystemPin;

  /** The wire id; null when the cavity is empty. */
  wire: string | null;

  /** The cavity's own contact MPN (F6); null when it takes the end's. */
  contact: string | null;

  /** Its pads' centres in the board connector's footprint frame, mm (F13), in footprint pad order; empty for a device or package port. */
  pads: SystemHarnessPadCentre[];

  /** Its first pad on the board connector's mating face, ordered `[x, y, z]`, in the root frame, mm: where its wire terminates in 3D. Null while unplaced or without a footprint or datum. */
  atMm: float64[] | null;
}

/** A pad centre, `[x, y]` in mm. */
@minItems(2)
@maxItems(2)
model SystemHarnessPadCentre is float64[];

/** A breakout or a patch connector. */
model SystemHarnessNode {
  /** The node id. */
  id: string;

  /** `breakout`, `patch` or `splice`. */
  kind: string;

  /** The node name. */
  name: string;

  /** A patch connector's ways; null otherwise or when unset. */
  ways: Count | null;

  /** The patch plug MPN; null when unset. */
  plug: string | null;

  /** The patch receptacle MPN; null when unset. */
  receptacle: string | null;

  /** A splice's MPN; null otherwise or when unset. */
  mpn: string | null;

  /** Wires through it, or meeting at a splice. */
  used: Count;

  /** A patch's two assemblies, in order plug side first; a breakout's or splice's one. */
  assemblies: string[];
}

/** A bundle between two ends or nodes. */
model SystemHarnessBundle {
  /** The bundle id. */
  id: string;

  /** One end or node id. */
  a: string;

  /** The other end or node id. */
  b: string;

  /** Its typed length in mm; null until typed. */
  lengthMm: float64 | null;

  /** Its route's polyline length in mm (D55); null without a route or with an end not placed. */
  routedMm: float64 | null;

  /** Its route's tightest turn radius in mm (D56); null when the route does not bend. */
  minBendMm: float64 | null;

  /** The polyline in route order: the `a` anchor, each waypoint, then the `b` anchor; each point is `[x, y, z]` in mm in the root frame. Null while an anchor is not placed. */
  pointsMm: float64[][] | null;

  /** For a bundle with no route: suggested waypoints in route order from `a` to `b`, each `[x, y, z]` in mm in the root frame, that leave each connector along its datum normal and keep clear of the placed bodies. Null when routed, while an anchor is not placed, or when no path is found. A suggestion is never a route; its length is used only while no length is typed (D55). */
  suggestedMm: float64[][] | null;

  /** Which length its wires use: typed wins over routed, routed over the suggested route (D55). */
  lengthSource: SystemLengthSource;

  /** The length its wires use in mm; null when none is known. */
  usedMm: float64 | null;

  /** Its assembly; null when a patch connector is on both of its ends. */
  assembly: string | null;

  /** Wires routed through it, in document order. */
  wires: string[];

  /** Its covering (F6); null when bare. */
  covering: SystemHarnessCovering | null;

  /** The packed cross section (F12), whose outline is the bundle OD the bend check uses; null when any member has no OD or no wire runs through. */
  section: SystemHarnessSection | null;
}

/** A bundle's cross section (F12): its members packed in the smallest circle found. */
model SystemHarnessSection {
  /** The outline's diameter: the bundle OD, mm. */
  packedMm: float64;

  /** The members, ordered largest first, then by id. */
  members: SystemHarnessSectionMember[];
}

/** What a cross-section member is. */
enum SystemHarnessSectionKind {
  /** One wire at its part's OD. */
  wire,

  /** A jacketed cable, or one of a catalog cable part's cables, with the wires it carries. */
  cable,

  /** Two or more wires of an unjacketed cable, twisted about one axis. */
  twist,
}

/** One circle of a cross section: a wire, or a cable with the wires it carries here. */
model SystemHarnessSectionMember {
  /** A wire or a cable. */
  kind: SystemHarnessSectionKind;

  /** The wire id, the harness cable id, or `MPN#n` for a catalog cable part. */
  id: string;

  /** The wires it carries, in the order they run through the bundle. */
  wires: string[];

  /** Its outer diameter, mm. */
  dMm: float64;

  /** Its centre's x about the outline's centre, mm. */
  xMm: float64;

  /** Its centre's y about the outline's centre, mm. */
  yMm: float64;

  /** A twist's lay length, mm; null when unset or not a twist. */
  layMm: float64 | null;
}

/** Solid or stranded copper. */
enum SystemWireConductor {
  /** One solid conductor. */
  solid,

  /** Many strands. */
  stranded,
}

/** A wire's construction (F21); every field optional. */
model SystemWireSpec {
  /** Solid or stranded. */
  conductor?: SystemWireConductor;

  /** The strand count. */
  strands?: Count;

  /** One strand's diameter, mm. */
  strandMm?: float64;

  /** The insulation wall, mm. */
  wallMm?: float64;

  /** The insulation material. */
  insulation?: string;
}

/** What a connector accessory is. */
enum SystemAccessoryKind {
  /** A backshell or strain relief. */
  backshell,

  /** A boot over the connector's rear. */
  boot,

  /** A dust cover or cap for the unmated connector. */
  dustCover: "dust-cover",

  /** A secondary lock (TPA or CPA). */
  lock,

  /** A seal: interface or wire seal. */
  seal,

  /** A plug in each unwired cavity. */
  cavityPlug: "cavity-plug",
}

/** A connector accessory (F6). */
model SystemHarnessAccessory {
  /** What it is. */
  kind: SystemAccessoryKind;

  /** The part. */
  mpn: string;

  /** How many: as typed, one by default; a cavity plug's is the end's unwired cavities. */
  @minValue(0)
  qty: int32;
}

/** What a bundle covering is. */
enum SystemCoveringKind {
  /** Woven or expandable sleeving. */
  sleeve,

  /** Heat-shrink tubing. */
  heatShrink: "heat-shrink",

  /** Tape wrap. */
  tape,

  /** Conduit. */
  conduit,

  /** An overbraid. */
  braid,
}

/** A bundle's covering along its length (F6). */
model SystemHarnessCovering {
  /** What it is. */
  kind: SystemCoveringKind;

  /** The part; null until chosen. */
  mpn: string | null;
}

/** One end of a wire with the pin it lands on. */
model SystemHarnessWireEnd {
  /** The end id, or the splice node id. */
  end: string;

  /** The occurrence id; empty at a splice. */
  occ: string;

  /** The connector name; empty at a splice. */
  conn: string;

  /** The cavity: the mated connector's pin number; empty at a splice or a termination. */
  cavity: string;

  /** Where the end lands without a cavity; null when it takes a cavity or a splice. */
  termination: SystemHarnessTermination | null;

  /** The pin; null when the connector has no such pin. */
  pin: SystemPin | null;
}

/** How a harness numbers its designators (F16). */
enum SystemHarnessNumbering {
  /** In the order things were added. */
  static,

  /** By place on the harness schematic: top to bottom, then left to right. */
  position,
}

/** A wire end that takes no cavity. */
enum SystemHarnessTermination {
  /** On the connector's backshell: a shield or drain. */
  backshell,

  /** Cut back and left floating. */
  open,
}

/** A point of a wire segment: an end or node, and the cavity there. */
model SystemHarnessSegmentPoint {
  /** The end or node id. */
  point: string;

  /** The cavity. */
  cavity: string;
}

/** A wire's piece inside one assembly. */
model SystemHarnessSegment {
  /** `w1` when no patch splits the wire, else `w1.1`, `w1.2`, … */
  id: string;

  /** Where it starts. */
  `from`: SystemHarnessSegmentPoint;

  /** Where it ends. */
  to: SystemHarnessSegmentPoint;

  /** Bundle ids, in route order. */
  bundles: string[];

  /** Its assembly; null when it runs only between patch connectors. */
  assembly: string | null;

  /** Its length in mm; null until every bundle on it has one. */
  lengthMm: float64 | null;
}

/** Insulation colour. */
model SystemWireColour {
  /** The base colour. */
  base: string;

  /** The stripe colour, when there is one. */
  stripe?: string;
}

/** A wire from cavity to cavity. */
model SystemHarnessWire {
  /** The wire id. */
  id: string;

  /** The A end. */
  a: SystemHarnessWireEnd;

  /** The B end. */
  b: SystemHarnessWireEnd;

  /** The typed signal, else the nets' shared short name, else both, else the pin names. */
  signal: string;

  /** The signal was typed on the wire (F10). */
  signalTyped: boolean;

  /** The system net id; null when a pin is missing. */
  net: string | null;

  /** The gauge; null when unset. */
  awg: Count | null;

  /** The colour; null when unset. */
  colour: SystemWireColour | null;

  /** The wire type MPN; null when unset. */
  type: string | null;

  /** Its construction over the harness default's (F21); null when neither gives one. */
  spec: SystemWireSpec | null;

  /** The conductor's diameter, mm; null without a gauge or strand data. */
  conductorMm: float64 | null;

  /** The outer diameter, mm: the type part's, else conductor and wall; null without either. */
  odMm: float64 | null;

  /** The cable it is a core of; null when loose. */
  cable: SystemWireCable | null;

  /** Bundle ids, in order from A to B; null when the ends are not joined. */
  route: string[] | null;

  /** Its pieces per assembly, in order from A to B. */
  segments: SystemHarnessSegment[];

  /** The whole length in mm; null until known. */
  lengthMm: float64 | null;

  /** `typed` when every bundle on its route is typed, `routed` when any is routed, `suggested` when any follows a suggested route, else `none`. */
  lengthSource: SystemLengthSource;

  /** Optional design load current carried by this wire, in amps. */
  currentA?: float64;
}

/** Where a harness length comes from (D55). */
enum SystemLengthSource {
  /** Typed by hand. */
  typed: "typed",

  /** Measured along the 3D route. */
  routed: "routed",

  /** Measured along the suggested route of a bundle with no route stored. */
  suggested: "suggested",

  /** Not known yet. */
  none: "none",
}

/** An assembly: what is built and tested as one piece. */
model SystemHarnessAssembly {
  /** `<harness>.a<n>`. */
  id: string;

  /** `Assembly <n>`. */
  name: string;

  /** End ids, in document order. */
  ends: string[];

  /** Breakout ids, in document order. */
  nodes: string[];

  /** Segment ids, in wire order. */
  segments: string[];
}

/** A cable or twisted group (F7) and its cores. */
model SystemHarnessCable {
  /** The cable id. */
  id: string;

  /** The cable name. */
  name: string;

  /** Jacketed; false for wires twisted together. */
  jacket: boolean;

  /** It has a shield, wired as core `S`. */
  shield: boolean;

  /** The cable MPN; null when unset. */
  mpn: string | null;

  /** Cores in number order, the shield last. */
  cores: SystemCableCore[];

  /** The longest core's length; null while no core's length is known. */
  lengthMm: float64 | null;
}

/** One core of a cable. */
model SystemCableCore {
  /** `1`, `2`… or `S` for the shield. */
  core: string;

  /** The wire. */
  wire: string;
}

/** A wire's cable and core. */
model SystemWireCable {
  /** The cable id. */
  id: string;

  /** The cable name. */
  name: string;

  /** The core. */
  core: string;

  /** The cable name and core, `CB1.2`. */
  label: string;

  /** The cable is jacketed. */
  jacket: boolean;
}

/** One BOM line per assembly. */
model SystemHarnessBomLine {
  /** The assembly; null when unknown. */
  assembly: string | null;

  /** `housing`, `contact`, an accessory kind (`backshell`, `boot`, `dust-cover`, `lock`, `seal`, `cavity-plug`), `patch-plug`, `patch-receptacle`, `splice`, `wire`, `cable` or `covering`. */
  kind: string;

  /** The part or wire type MPN; null when unset. */
  mpn: string | null;

  /** Pieces, or millimetres of wire or cable. */
  quantity: float64;

  /** `pcs` or `mm`. */
  unit: string;

  /** A wire line's gauge; null for parts or an unset gauge. */
  awg: Count | null;

  /** A wire line's colour, `base` or `base/stripe`; null for parts or an unset colour. */
  colour: string | null;

  /** End, node or segment ids, in order of use. */
  refs: string[];

  /** Wire segments whose length is still unknown. */
  unknownLength: Count;
}
