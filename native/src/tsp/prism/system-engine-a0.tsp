import "@typespec/json-schema";
import "./common.tsp";
import "./occurrences-a0.tsp";
import "./system-interface-v1.tsp";

using TypeSpec.JsonSchema;
using Prism.Contracts.Common;

/**
 * System Builder's engine as `prism-kicad system --request` runs it: one
 * request in, one result out. The backend reads boards, the catalog and stored
 * revisions, and keeps the documents; the engine applies op batches, derives
 * the system view, reviews changes and says what a revision would freeze.
 *
 * The view, its delta and a change review keep the names and the `null`s the
 * backend's API, SDK and MCP tools serve (conventions.md §4, §5, §10). Lengths
 * are millimetres as the catalog stores them, in each connector's footprint
 * frame (KiCad's Y down, front side) or its device frame.
 */
namespace Prism.Contracts.SystemEngineA0;

// -------------------------------------------------------------------- enums

/** What an occurrence places. */
enum SystemOccurrenceKind {
  /** A KiCad board pinned to a commit. */
  board,

  /** A catalog device pinned to a released revision. */
  device,

  /** A system revision placed as a package. */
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

/** How a mated pair's keys relate. */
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

  /** Two stack-through connectors: each pin goes straight through to the one with its number. */
  byNumber: "by-number",

  /** The mapping the system's author set (`set-mapping`). */
  system,

  /** The wires of the harness that carries a link nobody gave a mapping. */
  wires,
}

/** How an authored mapping joins pins. */
enum SystemAuthoredMappingKind {
  /** Each pin meets the pin with the same number. */
  byNumber: "by-number",

  /** The author's pin map. */
  pinMap: "pin-map",
}

/** A pin mapping the system's author decided for a mate. */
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

/** A catalog import that resolves a finding. */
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

/** An edit that resolves a finding. */
model SystemEditAction {
  /** `edit`: ops of this system. */
  kind: "edit";

  /** What it does, in a few words. */
  label: string;

  /** The ops to send, in order. */
  ops: SystemContactsOp[];
}

/** The op that gives harness ends a contact that fits. */
model SystemContactsOp {
  /** Always `set-harness-items`. */
  `op`: "set-harness-items";

  /** The harness. */
  harness: string;

  /** Always `ends`. */
  list: "ends";

  /** The ends, in any order. */
  ids: string[];

  /** What to set. */
  set: SystemContactsSet;
}

/** The contacts of a harness end. */
model SystemContactsSet {
  /** The contacts to choose from, in the author's order. */
  contacts: string[];

  /** The cavities that do not follow the choice; the keys are cavity numbers. */
  cavities: Record<SystemHarnessCavity>;
}

/** What resolves a finding. */
@oneOf
union SystemAction {
  /** Import a part. */
  `import`: SystemImportAction,

  /** Edit the system. */
  edit: SystemEditAction,
}

/** A finding's severity. */
enum SystemSeverity {
  /** Blocks a revision. */
  error,

  /** Needs a look. */
  warning,

  /** For information. */
  info,
}

// ------------------------------------------------------------ shared models

/** A connector datum: origin, mating normal and key direction, mm. */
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

  /** Pins with the same group share a net: on an export in the exported system, on a device inside it. Absent elsewhere. */
  @minValue(0)
  group?: int32;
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
 * a device `componentId` and `revisionId`; a package `systemId` and `revision`.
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

  /** The package's revision number. */
  @minValue(1)
  revision?: int32;
}

// ------------------------------------------------------------------ request

/** A part that stands well off its board. */
model SystemTallPart {
  /** Its reference on the board. */
  name: string;

  /** The box round it in the board's frame, but for z, which is from the board's underside. */
  boundsMm: SystemBounds;
}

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

  /** Its parts that stand well off it, in any order; absent when they are not known or not asked for. */
  tallParts?: SystemTallPart[];
}

/** Where one thing in a system revision sits. */
model SystemRevisionPlace {
  /** Its origin, mm. Order: x, y, z. */
  @minItems(3)
  @maxItems(3)
  translationMm: float64[];

  /** Its unit quaternion. Order: x, y, z, w. */
  @minItems(4)
  @maxItems(4)
  rotation: float64[];

  /** The box round it in its own frame; absent when its size is not known or not the caller's to see. */
  boundsMm?: SystemBounds;

  /** Its name when it is a board the caller may see. */
  board?: string;

  /** That board's parts that stand well off it, in any order; absent when they are not known. */
  tallParts?: SystemTallPart[];
}

/** A system revision as a nesting system reads it. */
model SystemRevision {
  /** Its frozen exports, the package's ports, in the revision's order. */
  exports: SystemExport[];

  /** Every system it contains, at any depth, sorted; absent is none. */
  contains?: string[];

  /** Where its occurrences and bodies sit, in any order; absent when it was made before they were kept. */
  places?: SystemRevisionPlace[];

  /** True when the caller is not authorized to read this revision. */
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

  /** `board`, `panel` or `cable`; absent when unset. */
  mount?: string;

  /** Its connector datum; absent when it has none or it cannot be read. */
  datum?: SystemDatum;

  /** Why the datum cannot be read; absent when it can or there is none. */
  datumError?: string;

  /**
   * Footprint id → its datum for connectors placed with that footprint; it wins over
   * `datum`. A board footprint matches a key by its full `Lib:Name` id first, then a key that is
   * only the name, then the one key whose name after the colon is the same. Absent when none.
   */
  footprintDatums?: Record<SystemFootprintDatum>;

  /** What it is in a harness; absent when it is no harness part. */
  harness?: SystemHarnessFacts;
}

/** A catalog part's harness facts. */
model SystemHarnessFacts {
  /** Such as `housing`, `contact` or `cable`. */
  role: string;

  /** The contact family a housing takes or a contact is of; absent when unset. */
  contactFamily?: string;

  /** The thinnest wire it takes, AWG; absent when unset. */
  gaugeMinAwg?: string;

  /** The thickest wire it takes, AWG; absent when unset. */
  gaugeMaxAwg?: string;

  /** The smallest conductor it takes, mm²; absent when unset. */
  areaMinMm2?: float64;

  /** The largest conductor it takes, mm²; absent when unset. */
  areaMaxMm2?: float64;

  /** Its diameter over the insulation or jacket, mm; absent when unset. */
  odMm?: float64;

  /** The smallest diameter it fits over, mm; absent when unset. */
  diameterMinMm?: float64;

  /** The largest diameter it fits over, mm; absent when unset. */
  diameterMaxMm?: float64;

  /** How many times smaller heat-shrink gets, such as 2 for 2:1; absent when unset. */
  shrinkRatio?: float64;

  /** How much insulation a contact, terminal or splice wants off, mm; absent when unset. */
  stripMm?: float64;

  /** How far a wire goes into a contact, terminal or splice, mm; absent when unset. */
  insertionMm?: float64;

  /** The way a wire takes through a backshell, mm; absent when unset. */
  entryMm?: float64;

  /** How thick a covering's wall is once it is on, mm; absent when unset. */
  wallMm?: float64;

  /** The voltage a wire or cable is rated for, V; absent when unset. */
  voltageV?: float64;

  /** The least radius a wire or cable may bend to, mm; absent when unset. */
  bendRadiusMm?: float64;
}

/** A part's datum for one footprint. */
model SystemFootprintDatum {
  /** The datum; absent when it cannot be read. */
  datum?: SystemDatum;

  /** Why the datum cannot be read; absent when it can. */
  datumError?: string;
}

/** One device connector pin. */
model SystemDevicePin {
  /** The pin number. */
  pin: string;

  /** The pin name; absent when it has none. */
  name?: string;

  /** The electrical type; absent when it has none. */
  type?: string;

  /** The device's pins with the same label, on any connector, are one net inside it; absent when it is joined to none. */
  joined?: string;
}

/** One device connector, from its stored interface. */
model SystemDeviceConnector {
  /** The connector name. */
  name: string;

  /** The connector's catalog MPN; absent when it names none. */
  part?: string;

  /** MPNs of the parts it mates with (`Prism.<conn>.MatingPart`), in the field's order; absent when it names none. */
  matingParts?: string[];

  /** MPNs of the contacts its mating part takes, in the maker's order; absent when it names none. */
  contacts?: string[];

  /** The MPN of its mating part's backshell; absent when it names none. */
  backshell?: string;

  /** Its datum in the device frame; absent when it has none. */
  datum?: SystemDatum;

  /** Its pins, in the interface's order. */
  pins: SystemDevicePin[];

  /** Its pads, in the interface's order. */
  pads: SystemPad[];
}

/** A revision-blocking device error. */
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

  /** Its revision-blocking errors, in the catalog's order. */
  errors: SystemDeviceError[];

  /** The component's released revision; absent when none is released. */
  latestReleased?: string;
}

/** Pair data seen from one part. */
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
}

/** Every source a request's documents pin or are offered. */
model SystemSources {
  /** Boards; the keys are `projectId@commit`. */
  boards: Record<SystemBoardSource>;

  /** Revisions; the keys are `systemId@revision`, and a missing key is a revision that does not exist. */
  revisions: Record<SystemRevision>;

  /** The catalog facts. */
  catalog: SystemCatalog;

  /** Branch tips of followed boards; the keys are project ids. */
  tips: Record<string>;

  /** Latest revision numbers; the keys are system ids. */
  latestRevisions: Record<int32>;
}

/** What to keep of a view. */
model SystemViewFilter {
  /** Only this occurrence and what touches it. */
  occurrence?: string;

  /** Only this connection, its nets and findings. */
  connection?: string;

  /** Only this harness, its links, nets and findings. */
  harness?: string;

  /** Only the system net with this id, name or label (names ignore case). */
  net?: string;

  /** Only findings of this severity or worse. */
  severity?: SystemSeverity;
}

/** Apply an op batch, all or nothing. */
model SystemApplyOperation {
  /** The operation. */
  kind: "apply";

  /** The stored `prism.system.v5` document as JSON text. */
  document: string;

  /** The op batch as a JSON array text; the engine checks each op and refuses the first bad one by index. */
  ops: string;

  /** Who applies it, recorded on accepted findings. */
  actor: string;

  /** When, recorded on accepted findings. */
  now: string;

  /** Where the system sits among revisions; present, a package that would contain the system itself is refused (`cycle`). */
  nesting?: SystemNesting;

  /** The document's sources; present, a mate to a connector whose mount is `cable` is refused (`cable-connector`). */
  sources?: SystemSources;
}

/** The edited system and the revisions that contain it. */
model SystemNesting {
  /** The system's id. */
  system: string;

  /** Every revision (`systemId@number`) that contains the system at any depth, in any order. */
  containing?: string[];
}

/** Derive a document's view. */
model SystemViewOperation {
  /** The operation. */
  kind: "view";

  /** The `prism.system.v5` document as JSON text. */
  document: string;

  /** Another document as JSON text; when present, the result's `delta` compares the view with this one's. */
  baseline?: string;

  /** The sources of both documents. */
  sources: SystemSources;

  /** What to keep of the view; the delta is of the whole views. */
  filter?: SystemViewFilter;
}

/** Review the available changes. */
model SystemChangesOperation {
  /** The operation. */
  kind: "changes";

  /** The `prism.system.v5` document as JSON text. */
  document: string;

  /** The pinned sources and the offered ones. */
  sources: SystemSources;

  /** Only this occurrence's change; absent for all. */
  occurrence?: string;
}

/** What a revision of the document would freeze, and what stops it. */
model SystemRevisionOperation {
  /** The operation. */
  kind: "revision";

  /** The `prism.system.v5` document as JSON text. */
  document: string;

  /** The document's sources. */
  sources: SystemSources;

  /** The system's id, to find a package that contains it. */
  systemId: string;
}

/** Where a trace starts: a net, or a pin of a connector or part. With `conn` and `pin`, `net` is ignored. */
model SystemTraceStart {
  /** The board's occurrence ids from the system down, joined by `/`; a package's for a pin of its port, or for an `item`; empty for an `item` of the system itself. */
  at: string;

  /** The board's net; null when a pin is given. */
  net?: string | null;

  /** The connector's or part's reference; null when a net is given. */
  conn?: string | null;

  /** The pin number; null when a net is given. */
  pin?: string | null;

  /** A wire or patch connector pin instead of a net or pin, as `h1/w7` or `pc1/12`; null otherwise. */
  item?: string | null;
}

/** Follow a net from board to board. */
model SystemTraceOperation {
  /** The operation. */
  kind: "trace";

  /** The `prism.system.v5` document as JSON text. */
  document: string;

  /** The document's sources and every board of its packages, at any depth. A board that is absent or `restricted` stays closed. */
  sources: SystemSources;

  /** The keys are `systemId@revision`; each value is that revision's frozen view as JSON text. Only those the reader may open. */
  packages: Record<string>;

  /** Where to start. */
  start: SystemTraceStart;

  /** Series parts to go on through, by the `id` a trace gives them. In any order. */
  through?: string[];
}

/** Find nets by any name they go by, or by a pin. */
model SystemNetsOperation {
  /** The operation. */
  kind: "nets";

  /** The `prism.system.v5` document as JSON text. */
  document: string;

  /** As a trace's. */
  sources: SystemSources;

  /** The keys are `systemId@revision`, as a trace's. */
  packages: Record<string>;

  /** Part of a net or pin name, a connector and pin such as `J4 12`, or a whole wire number such as `H1-W7`. */
  query: string;

  /** At most this many nets. */
  @minValue(1)
  limit: int32;
}

/** Review what a file of the mechanical team's CAD assembly does to the things taken from an earlier one. */
model SystemAssemblyOperation {
  /** The operation. */
  kind: "assembly";

  /** The `prism.system.v5` document as JSON text. */
  document: string;

  /** The file's placements as `prism-kicad system --step` listed them, as a JSON array. */
  placements: string;
}

/** Compare a harness's bundles with the cable routes of a CAD design. */
model SystemCadOperation {
  /** The operation. */
  kind: "cad";

  /** The `prism.system.v5` document as JSON text. */
  document: string;

  /** The harness's id. */
  harness: string;

  /** The design as `prism systems link` sent it, as JSON text. */
  link: string;
}

/** One engine operation. */
@oneOf
union SystemOperation {
  /** Apply an op batch. */
  apply: SystemApplyOperation,

  /** Derive the view. */
  view: SystemViewOperation,

  /** Review changes. */
  changes: SystemChangesOperation,

  /** Check and freeze a revision. */
  revision: SystemRevisionOperation,

  /** Follow a net. */
  trace: SystemTraceOperation,

  /** Find nets. */
  nets: SystemNetsOperation,

  /** Compare with CAD. */
  cad: SystemCadOperation,

  /** Review a CAD assembly. */
  assembly: SystemAssemblyOperation,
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
  /** The catalog component; null for a part the catalog does not have. */
  componentId: string | null;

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

/** A connection with its pin mapping. */
model SystemViewConnection {
  /** Its id. */
  id: string;

  /** `mate`: two connectors joined directly; or `link`: an electrical connection a harness carries. */
  kind: string;

  /** The A end. */
  a: SystemEnd;

  /** The B end. */
  b: SystemEnd;

  /** Its mapping state. */
  status: SystemConnectionStatus;

  /** Where the mapping came from; null when unmapped. */
  basis: SystemMappingBasis | null;

  /** The authored mapping; null when the catalog decides, or for a link nobody has mapped. */
  mapping: SystemAuthoredMapping | null;

  /** The catalog pair data; null when the parts are unknown or not paired. */
  pair: SystemPairData | null;

  /** The mapped pairs, in natural order of A's pin. */
  pins: SystemPinRow[];

  /** Pins without a partner: A's, then B's, each in connector order. */
  unpaired: SystemUnpairedPin[];

  /** Free pins whose net or pin names agree, unless the catalog maps the connection. In natural order of A's pin. They join no nets until the author maps them; absent when none. */
  proposed?: SystemProposedPair[];

  /** The ids of the harnesses that carry a link, in document order; their wires then join the nets, not the mapping, which says what they should join. */
  harnesses: string[];

  /** The patch connectors a link goes through, in order from `a` to `b`. */
  through: SystemThrough[];

  /** A link's way, stretch by stretch: one for each way its pins go, in the order met. Empty for a mate. */
  stretches: SystemStretch[];

  /** How many of a link's mapped pins are wired from end to end. */
  @minValue(0)
  wired: int32;

  /** The sides a mate takes of its stack-through connectors; absent when it has none. */
  faces?: SystemMateFaces;

  /** The space between a mate's two boards, mm; absent when nobody set it. */
  @minValue(0)
  gapMm?: float64;

  /** Whether a link is for testing only. */
  testOnly: boolean;
}

/** A side of a stack-through connector. */
enum SystemConnectorFace {
  /** The side with the sockets. */
  top,

  /** The side its pins come out of. */
  bottom,
}

/** The side each end of a mate takes; absent for an ordinary connector, and when no side is free. */
model SystemMateFaces {
  /** At the A end. */
  a?: SystemConnectorFace;

  /** At the B end. */
  b?: SystemConnectorFace;
}

/** A half of a patch connector. */
enum SystemPatchHalf {
  /** One half. */
  a,

  /** The other. */
  b,
}

/** A patch connector on a link's way. */
model SystemThrough {
  /** The patch connector's id. */
  patch: string;

  /** The half that faces the link's `a` end. */
  half: SystemPatchHalf;
}

/** A link between two stops: patch connectors, or its own ends. */
model SystemStretch {
  /** The patch connector it starts at; null at the link's `a` end. */
  from: string | null;

  /** The patch connector it finishes at; null at the link's `b` end. */
  to: string | null;

  /** The harness that carries it; null while none does. */
  harness: string | null;

  /** How many of the link's mapped pins go this way. */
  @minValue(0)
  pins: int32;

  /** How many of them have a wire here. */
  @minValue(0)
  wired: int32;
}

/** How a patch connector is made. */
enum SystemPatchKind {
  /** Two halves that mate, each on its harness. */
  plugSocket: "plug-socket",

  /** A part of its own that both harnesses mate, pin 1 to pin 1. */
  feedThrough: "feed-through",
}

/** How a patch connector is held. */
enum SystemPatchMounting {
  /** By nothing but its harnesses. */
  loose,

  /** On a panel or bracket. */
  panel,
}

/** A link's pin on a patch connector's pin. */
model SystemPatchLinkPin {
  /** The link's id. */
  link: string;

  /** The pin's number on the link's `a` connector. */
  pin: string;
}

/** A pin of a patch connector, the same on both halves. */
model SystemPatchPin {
  /** Its number. */
  number: string;

  /** The link pins it carries, in the author's order. */
  on: SystemPatchLinkPin[];

  /** What it carries, by name; null when nothing named is on it. */
  net: string | null;

  /** The wires on it at half `a`, as `h1/w3`, in document order. */
  a: string[];

  /** The wires on it at half `b`, in document order. */
  b: string[];
}

/** Where harnesses plug into each other. */
model SystemPatch {
  /** Its id. */
  id: string;

  /** Its name. */
  name: string;

  /** How it is made. */
  kind: SystemPatchKind;

  /** How it is held. */
  mounting: SystemPatchMounting;

  /** How many pins each half has. */
  @minValue(1)
  pinCount: int32;

  /** The feed-through's MPN; null when not chosen, or for a plug and socket. */
  part: string | null;

  /** The ids of the harnesses on each half, in order: half `a`'s, then half `b`'s, each in document order. */
  harnesses: string[][];

  /** Its pins, in order from 1. */
  pins: SystemPatchPin[];
}

/** A pin pair a link could join, for the author to accept. */
model SystemProposedPair {
  /** A's pin. */
  a: SystemPin;

  /** B's pin. */
  b: SystemPin;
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

/** What says where a connector is. */
enum SystemSeatSource {
  /** Its catalog datum. */
  catalog,

  /** Someone marked it on its shape. */
  marked,

  /** Its footprint: the body lies to one side of its contacts, and opens that way along the board. */
  body,

  /** The middle of its pads; it is taken to face out of its side of the board. */
  pads,
}

/** Where a connector is, and the way its mating part comes off it. */
model SystemSeat {
  /** The middle of its mating face, mm, in the frame of the system. Order: x, y, z. */
  @minItems(3)
  @maxItems(3)
  pointMm: float64[];

  /** The unit direction out of its mating face. Order: x, y, z. */
  @minItems(3)
  @maxItems(3)
  normal: float64[];

  /** What says so. */
  source: SystemSeatSource;

  /** Where each contact comes to the mating face, mm; absent when not known. Keys: pin numbers. Order: x, y, z. */
  pins?: Record<float64[]>;

  /** The mating part on it, for the end of a harness. */
  housing?: SystemHousing;
}

/** The body of a harness's connector: about as big as what it mates needs, not a maker's drawing. */
model SystemHousing {
  /** The middle of its mating face, mm, in the frame of the system. Order: x, y, z. */
  @minItems(3)
  @maxItems(3)
  atMm: float64[];

  /** The unit direction along its rows, towards pin 1. Order: x, y, z. */
  @minItems(3)
  @maxItems(3)
  key: float64[];

  /** Its size, mm. Order: along its rows, across them, and out of the connector it mates. */
  @minItems(3)
  @maxItems(3)
  sizeMm: float64[];
}

/** What a revision freezes for a package port. */
model SystemExported {
  /** The connector's MPN; null when it has none. */
  mpn: string | null;

  /** Its mount; null when unknown. */
  mount: string | null;

  /** Its datum in the inner connector's own library frame (KiCad's, Y down); null when none is known. */
  datum: SystemDatum | null;

  /** The exported pins' pads, in the connector's order. */
  pads: SystemPad[];

  /** Where it is in the system; null when nothing says so, absent when the revision was made before it was kept. */
  at?: SystemSeat | null;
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

  /** What a revision freezes; null when the end is missing or not ready. */
  connector: SystemExported | null;

  /** The occurrence names it comes from, in nesting order, outermost first: its end's occurrence, then that connector's own path when the end is a nested package's port. */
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

/** A pin whose net the schematic and the board do not agree on. */
model SystemPinNets {
  /** The pin's number. */
  number: string;

  /** Its net in the schematic; null when unconnected there. */
  schematic: string | null;

  /** The nets its pads are on, in the board's order; empty when they are on none. */
  pcb: string[];
}

/** A finding with its stable key. */
model SystemFinding {
  /** `code:subject`, stable across recomputation. */
  key: string;

  /** The finding code. */
  code: string;

  /** Its severity. */
  severity: SystemSeverity;

  /** What is wrong. */
  message: string;

  /** The ids it concerns, sorted; about a net, also one pin on it as `occurrence/connector/pin`. */
  items: string[];

  /** The pins it counts, in the connector's order, where the schematic and the board do not agree on the net; absent on others. */
  pins?: SystemPinNets[];

  /** What resolves it; null when only the user can. */
  action: SystemAction | null;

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

/** What decided where something sits. */
enum SystemPlaceSource {
  /** Someone set it, by hand or from CAD. */
  set: "set",

  /** A mate's pads line it up; the height is assumed. */
  mate: "mate",

  /** Nothing did: it is set beside the rest. */
  unplaced: "unplaced",
}

/** A box, mm. */
model SystemBounds {
  /** Its least corner. Order: x, y, z. */
  @minItems(3)
  @maxItems(3)
  minMm: float64[];

  /** Its greatest corner. Order: x, y, z. */
  @minItems(3)
  @maxItems(3)
  maxMm: float64[];
}

/** Where an occurrence or body sits in the system's frame: right-handed, Z out of a board's top, a board's zero halfway through it. */
model SystemPlace {
  /** The occurrence, body or patch connector. */
  id: string;

  /** What decided it. */
  source: SystemPlaceSource;

  /** The mate that lined it up; null when none did. */
  via: string | null;

  /** Its origin, mm. Order: x, y, z. */
  @minItems(3)
  @maxItems(3)
  translationMm: float64[];

  /** Its unit quaternion. Order: x, y, z, w. */
  @minItems(4)
  @maxItems(4)
  rotation: float64[];

  /** The CAD design it was read from; null when it was not. */
  measured: SystemMeasured | null;

  /** The box round it in its own frame; null when its size is not known. */
  boundsMm: SystemBounds | null;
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

  /** Harnesses, in document order. */
  harnesses: SystemHarness[];

  /** Patch connectors, in document order. */
  patches: SystemPatch[];

  /** What to buy and cut for the system: every harness's parts together in document order, then feed-throughs and connector savers. */
  bom: SystemBomLine[];

  /** Where every occurrence, then every body, sits, in document order. */
  places: SystemPlace[];

  /** Sub-ports the boards' nets suggest, by occurrence and connector order; never stored until accepted. */
  subportSuggestions: SystemSubportSuggestion[];

  /** Mates the catalog suggests, ordered by key; never stored until accepted. */
  suggestions: SystemMateSuggestion[];

  /** Findings, ordered worst first, then by key. */
  findings: SystemFinding[];

  /** Finding counts. */
  counts: SystemCounts;
}

// --------------------------------------------------------------- harnesses

/** What a wire or bundle that does not say otherwise takes. An absent field is unset. */
model SystemHarnessDefaults {
  /** The gauge, AWG. */
  awg?: int32;

  /** The conductor's area, mm²; never together with `awg`. */
  mm2?: float64;

  /** The wire part's MPN. */
  part?: string;

  /** The diameter over the insulation, mm. */
  odMm?: float64;

  /** Added to a routed wire at each end, mm. */
  endAllowanceMm?: float64;

  /** Least bend radius over a bundle's diameter. */
  bendRatio?: float64;
}

/** What an end is. */
enum SystemHarnessEndKind {
  /** Mates a connector of the system. */
  connector,

  /** Mates a half of a patch connector. */
  patch,

  /** One lug or stud that joins its wires. */
  terminal,

  /** Bare or supplier-terminated wires that stay apart. */
  lead,
}

/** A part fitted to an end, bundle or branch. */
model SystemHarnessFitting {
  /** What it is, such as `backshell` or `braid`. */
  kind: string;

  /** Its MPN; absent when not chosen. */
  part?: string;

  /** How much is cut, mm; absent is one piece, or a bundle's whole length. */
  lengthMm?: float64;
}

/** Any other part that goes with an end or a bundle. */
model SystemHarnessExtra {
  /** Its MPN; absent when not chosen. */
  part?: string;

  /** How many; absent for one. */
  @minValue(1)
  quantity?: int32;
}

/** What a cavity takes instead of the choice by size. An absent field follows the choice. */
model SystemHarnessCavity {
  /** How its wire finishes; absent when as at the rest of the connector. */
  finish?: SystemHarnessFinish;

  /** The contact's MPN. */
  contact?: string;

  /** The seal's MPN. */
  seal?: string;
}

/** A cavity: the pin it meets, its wires, and what is fitted in it. */
model SystemHarnessPin {
  /** Its number. */
  number: string;

  /** The pin's name; null when it has none. */
  name: string | null;

  /** The board's net; null when it has none. */
  net: string | null;

  /** Whether the board keeps the pin unconnected. */
  reserved: boolean;

  /** The ids of its wires, in document order. */
  wires: string[];

  /** The contact's MPN; null when none is chosen or none fits. */
  contact: string | null;

  /** The seal's MPN; null when none is chosen or none fits. */
  seal: string | null;

  /** The plug's MPN; null when it has a wire or no plug is chosen. */
  plug: string | null;

  /** `contact` and `seal` when one was chosen without knowing that it fits the wire. Order: contact, seal. Absent when none. */
  unchecked?: string[];
}

/** A wire of a part that is bought with wires. */
model SystemPinoutWire {
  /** The pin it is on. */
  pin: string;

  /** The pin of a ready-made cable's other connector; absent for a pre-wired connector. */
  to?: string;

  /** Its color; absent when the catalog has none. */
  color?: string;

  /** Its stripe's color; absent without one. */
  stripe?: string;

  /** Its gauge, AWG; absent when sized in mm², or unknown. */
  awg?: int32;

  /** Its conductor's area, mm²; absent when sized in AWG, or unknown. */
  mm2?: float64;
}

/** The wires a pre-wired connector or a ready-made cable is bought with. */
model SystemPinout {
  /** How long they are, mm; absent when the catalog has no length. */
  lengthMm?: float64;

  /** The wires, in the catalog's order. */
  wires: SystemPinoutWire[];
}

/** Parts that finish a harness on a connector together, by MPN. */
model SystemPartSet {
  /** What it is called in the catalog. */
  name: string;

  /** Whether it is the connector's usual one; absent when not. */
  default?: boolean;

  /** The housing; absent without one. */
  housing?: string;

  /** Contacts to choose from by wire size, in the author's order; absent when none. */
  contacts?: string[];

  /** Seals to choose from by wire diameter, in the author's order; absent when none. */
  seals?: string[];

  /** What closes an empty cavity; absent without one. */
  plug?: string;

  /** The backshell; absent without one. */
  backshell?: string;
}

/** A feed-through on a connector that wears in its place. */
model SystemSaver {
  /** Its MPN; absent when not chosen. */
  part?: string;
}

/** Where wires finish. */
model SystemHarnessEnd {
  /** Its id, unique in the harness. */
  id: string;

  /** Its fixed designator, such as `C1`. */
  designator: string;

  /** What it is. */
  kind: SystemHarnessEndKind;

  /** The author's own name for it; absent when unset. */
  label?: string;

  /** The occurrence it mates; absent unless `connector`. */
  occ?: string;

  /** The connector it mates; absent unless `connector`. */
  conn?: string;

  /** The patch connector it mates; absent unless `patch`. */
  patch?: string;

  /** The half of it; absent unless `patch`. */
  half?: SystemPatchHalf;

  /** How its wires finish when no housing mates it; absent for a housing, and unless `connector`. */
  finish?: SystemHarnessFinish;

  /** The housing's, terminal's or pre-wired connector's MPN; absent when not chosen. */
  part?: string;

  /** Contacts to choose from; each cavity takes the first that fits. Order: the author's. Absent when none. */
  contacts?: string[];

  /** Seals to choose from. Order: the author's. Absent when none. */
  seals?: string[];

  /** What closes an empty cavity; absent when unset. */
  plug?: string;

  /** Backshells, boots and the like, in the author's order; absent when none. */
  accessories?: SystemHarnessFitting[];

  /** Ferrites, clips and other parts that only the parts list knows of, in the author's order; absent when none. */
  parts?: SystemHarnessExtra[];

  /** The cavities that do not follow the choice; the keys are cavity numbers. Absent when none. */
  cavities?: Record<SystemHarnessCavity>;

  /** The lengths typed for all its wires; absent when none is. */
  lengths?: SystemOwnLengths;

  /** What it mates, in words; null for a terminal or lead. */
  name: string | null;

  /** The connector saver on what it mates; null without one. */
  saver: SystemSaver | null;

  /** The harness that brings the housing both share; absent when this one brings its own. */
  housingIn?: string;

  /** The ready-made cable it is a connector of, which brings all that is on its pins; absent when none. */
  comesWith?: string;

  /** The wires its part is bought with; absent unless it is pre-wired and the catalog has them. */
  pinout?: SystemPinout;

  /** Where it is in 3D; null when nothing says so, and for a terminal or lead. */
  at: SystemSeat | null;

  /** Which of the harness's parts it is in, from 1. A finished harness has one. */
  @minValue(1)
  assembly: int32;

  /** Its cavities, in the connector's order. */
  pins: SystemHarnessPin[];

  /**
   * Parts that mate the connector, while none is chosen. A device's own mating parts come first, in
   * its maker's order, then the catalog's, sorted by MPN.
   */
  proposedParts: SystemPartRef[];

  /** Contacts the device's maker lists for its mating part, in the maker's order; empty once some are chosen. */
  proposedContacts: SystemPartRef[];

  /** The backshell the device's maker lists for its mating part; null without one, or once one is fitted. */
  proposedBackshell: SystemPartRef | null;

  /** The part sets the catalog has for the connector it mates, in the author's order but for the default, which is first; absent without one, or once a housing or contact is chosen. */
  proposedSets?: SystemPartSet[];

  /** The lengths its wires take unless they say otherwise. */
  wireLengths: SystemEndLengths;
}

/** What a node is. */
enum SystemHarnessNodeKind {
  /** Where bundles meet. */
  branch,

  /** Joins its wires. */
  splice,

  /** Between its sides `1` and `2`. */
  resistor,

  /** Between its sides `a` (anode) and `k`. */
  diode,

  /** Between its sides `1` and `2`, which it joins until it blows. */
  fuse,
}

/** A point inside the harness. */
model SystemHarnessNode {
  /** Its id, unique in the harness. */
  id: string;

  /** Its fixed designator, such as `S1`. */
  designator: string;

  /** What it is. */
  kind: SystemHarnessNodeKind;

  /** The author's own name for it; absent when unset. */
  label?: string;

  /** Its MPN; absent when not chosen. */
  part?: string;

  /** The fuse's own MPN, where `part` is its holder; absent unless a `fuse`, and when not chosen. */
  fuse?: string;

  /** Its value; absent when unset. */
  value?: string;

  /** Where someone put it in 3D, mm, in the frame of the system; absent when nobody did. Order: x, y, z. */
  at?: float64[];

  /** Boots and the like, in the author's order; absent when none. */
  coverings?: SystemHarnessFitting[];

  /** Which of the harness's parts it is in, from 1. */
  @minValue(1)
  assembly: int32;
}

/** The CAD design a length came from. */
model SystemMeasured {
  /** The CAD tool, such as `solidcraft`. */
  tool: string;

  /** The design's name. */
  design: string;
}

/** A run between two ends or nodes. */
model SystemHarnessBundle {
  /** Its id, unique in the harness. */
  id: string;

  /** Its fixed designator, such as `B1`. */
  designator: string;

  /** The end or node it starts at. */
  a: string;

  /** The end or node it finishes at. */
  b: string;

  /** The author's own name for it; absent when unset. */
  label?: string;

  /** Its length, mm; absent when unknown. */
  lengthMm?: float64;

  /** The CAD design the length came from; absent when typed. */
  measured?: SystemMeasured;

  /** The length came from cutting or gathering bundles on the drawing: nobody has measured or typed it. Absent when not. */
  estimated?: boolean;

  /** The points someone had it run through in Prism, without its ends; absent when nobody did. Order: from its `a` end. */
  points?: float64[][];

  /** The `pathId` of the CAD path those were given on; absent when none. */
  replaces?: string;

  /** Sleeves, braids and tapes, in the author's order; absent when none. */
  coverings?: SystemHarnessFitting[];

  /** Ferrites, clips and other parts that only the parts list knows of, in the author's order; absent when none. */
  parts?: SystemHarnessExtra[];

  /** The ids of the wires in it, in document order. */
  wires: string[];

  /** Its estimated diameter over the coverings along all of it whose wall is known, mm; null while a wire's is unknown. */
  diameterMm: float64 | null;

  /** Its least bend radius, mm: the most that its wires, its cables or the bend ratio ask for; null when none does. */
  minBendMm: float64 | null;

  /** Where it runs in 3D; null while a connector it joins has no place. */
  run: SystemBundleRun | null;
}

/** What says where a bundle runs. */
enum SystemRunSource {
  /** Someone shaped it in CAD. Its ends follow what they are on. */
  cad,

  /** Someone gave it points to go through in Prism. */
  shaped,

  /** Nobody has: a curve through a few points shows what it joins. */
  estimated,
}

/** A bundle in 3D. */
model SystemBundleRun {
  /** Points along it, mm, in the frame of the system. Order: from its `a` end. */
  points: float64[][];

  /** What says so. */
  source: SystemRunSource;

  /** What tells its CAD path from any other; absent for a run that is from none. */
  pathId?: string;

  /** The diameter to draw it at, mm; sizes nobody gave are guessed. */
  diameterMm: float64;

  /** What runs in it, by its cross section. Order: largest first. */
  section: SystemBundleMember[];
}

/** A wire, twist or cable in a bundle's cross section. */
model SystemBundleMember {
  /** The wire's or cable's id. */
  id: string;

  /** Its middle from the bundle's, mm. */
  x: float64;

  /** Its middle from the bundle's, square to `x`, mm. */
  y: float64;

  /** Its diameter, mm. */
  d: float64;
}

/** How a wire finishes at a connector without a cavity. */
enum SystemHarnessLand {
  /** On the backshell or connector body. */
  backshell,

  /** Cut back and insulated. */
  open,
}

@doc("Lengths someone typed in place of the catalog's or the harness's. An absent field is unset.")
model SystemOwnLengths {
  /** Insulation taken off, mm; no part of the cut. */
  stripMm?: float64;

  /** How far the wire goes into its contact, terminal or splice, mm. */
  insertionMm?: float64;

  /** Its way through the backshell, mm. */
  entryMm?: float64;

  /** To spare, mm, in place of the harness's. */
  extraMm?: float64;
}

/** What a length was taken from. */
enum SystemLengthBasis {
  /** Typed for this end of the wire. */
  wire,

  /** Typed for all wires at the connector. */
  end,

  /** The catalog's, for the part there. */
  part,

  /** The harness's. */
  harness,
}

/** One length at the end of a wire. */
model SystemLengthTerm {
  /** The length, mm; null while nobody has said, and it then counts as nothing. */
  mm: float64 | null;

  /** What it was taken from; null when nothing gives it. `part` without `from` stands for several contacts. */
  basis: SystemLengthBasis | null;

  /** The MPN it is from, or several with commas between; absent unless the catalog's. */
  from?: string;

  /** What it would be without the length someone typed, mm; absent when nobody typed one, or nothing else gives one. */
  given?: float64;

  /** The MPN the catalog has no such length for; absent when none. */
  missing?: string;
}

/** The lengths at one end of a wire. Each is absent where there is nothing to have one. */
model SystemEndLengths {
  /** Insulation to take off; no part of the cut. */
  strip?: SystemLengthTerm;

  /** How far the wire goes into its contact, terminal or splice. */
  insertion?: SystemLengthTerm;

  /** Its way through the backshell. */
  entry?: SystemLengthTerm;

  /** To spare. */
  extra?: SystemLengthTerm;
}

/** What a cut that follows the bundles is made of: the bundles, and the insertion, entry and extra at each end. */
model SystemWireLengths {
  /** All the bundles the wire runs through, mm; null while one has no length, or it runs through none. */
  bundlesMm: float64 | null;

  /** At its `a` end. */
  a: SystemEndLengths;

  /** At its `b` end. */
  b: SystemEndLengths;
}

/** How wires finish on a board or device without a housing that mates it. */
enum SystemHarnessFinish {
  /** Ring terminals. */
  ring,

  /** Spade terminals. */
  spade,

  /** Ferrules. */
  ferrule,

  /** Nothing but solder. */
  solder,

  /** None of their own: the connector, which is the end's `part`, is bought with them in it. */
  prewired,
}

/** One end of a wire. */
model SystemWireEnd {
  /** The harness end or node. */
  at: string;

  /** The cavity, or a part's side; absent at a splice, terminal, lead or landing. */
  cavity?: string;

  /** How it finishes; absent when it takes a cavity. */
  land?: SystemHarnessLand;

  /** Its own lengths here; absent when it has none. */
  lengths?: SystemOwnLengths;
}

/** Where a wire's length comes from. */
enum SystemWireLengthBasis {
  /** It is bought that long, in a ready-made cable. */
  bought,

  /** Someone typed it. */
  typed,

  /** Its bundles' lengths. */
  bundles,
}

/** One conductor. */
model SystemWire {
  /** Its id, unique in the harness. */
  id: string;

  /** Its fixed designator, such as `W1`. */
  designator: string;

  /** Where it starts. */
  a: SystemWireEnd;

  /** Where it finishes. */
  b: SystemWireEnd;

  /** The author's own name for it; absent when unset. */
  label?: string;

  /** Its own gauge, AWG; absent when it follows the harness or is sized in mm². */
  awg?: int32;

  /** Its own conductor's area, mm²; absent when it follows the harness or is sized in AWG. */
  mm2?: float64;

  /** Its own part's MPN; absent when it follows the harness. */
  part?: string;

  /** Its own diameter, mm; absent when it follows its part or the harness. */
  odMm?: float64;

  /** Its color; absent when unset. */
  color?: string;

  /** Its stripe's color; absent when unset. */
  stripe?: string;

  /** The texts printed on it, in order from its `a` end; absent when none. */
  markers?: string[];

  /** Its typed cut length, mm; absent when it follows its bundles. */
  lengthMm?: float64;

  /** The cable it is a core of; absent when none. */
  cable?: string;

  /** Its core's name, `S` for the shield; absent when it is no core. */
  core?: string;

  /** The group it is twisted with; absent when none. */
  twist?: string;

  /** Whether it is meant to share its contact; absent when not. */
  shared?: boolean;

  /** Why it is as it is; absent when unset. */
  note?: string;

  /** The net it carries, by name; null when it has none. */
  signal: string | null;

  /** The system net it is part of; null when it is on none. */
  net: string | null;

  /** The gauge it takes, AWG; null when unknown or sized in mm². */
  gauge: int32 | null;

  /** The conductor's area it takes, mm²; null when unknown or sized in AWG. */
  sizeMm2: float64 | null;

  /** The MPN it is cut from; null when not chosen, or for a core. */
  cutFrom: string | null;

  /** The diameter it takes, mm; null when unknown. */
  diameterMm: float64 | null;

  /** The length to cut, mm; null when unknown. */
  cutMm: float64 | null;

  /** What a cut that follows the bundles is made of. */
  lengths: SystemWireLengths;

  /** The pre-wired connector's end or the ready-made cable it is bought with, so that nobody cuts it from a reel; absent when none. */
  comesWith?: string;

  /** Where the length comes from; null when unknown. */
  lengthBasis: SystemWireLengthBasis | null;

  /** The ids of the bundles it runs through, in order from its `a` end. */
  route: string[];

  /** Which of the harness's parts it is in, from 1. */
  @minValue(1)
  assembly: int32;
}

/** What a group of wires is. */
enum SystemCableKind {
  /** Cores in a jacket. */
  cable,

  /** Loose wires twisted together. */
  twist,
}

/** A cable or twisted group. */
model SystemCable {
  /** Its id, unique in the harness. */
  id: string;

  /** Its fixed designator, such as `CB1`. */
  designator: string;

  /** What it is. */
  kind: SystemCableKind;

  /** The author's own name for it; absent when unset. */
  label?: string;

  /** Its MPN; absent when not chosen. */
  part?: string;

  /** Whether it has a shield; absent when not. */
  shielded?: boolean;

  /** Whether it is bought ready-made with its connectors; absent when not. */
  bought?: boolean;

  /** The wires its part is bought with; absent unless it is ready-made and the catalog has them. */
  pinout?: SystemPinout;

  /** Its own diameter, mm; absent when it follows its part. */
  odMm?: float64;

  /** The ids of its wires, in document order. */
  wires: string[];

  /** The length to cut, mm; null while a wire's is unknown. */
  cutMm: float64 | null;
}

/** Why a wire is proposed. */
enum SystemWireBasis {
  /** The link's mapping joins these pins. */
  link,

  /** Their names agree. */
  name,

  /** Only their numbers agree. */
  number,
}

/** A wire the author could add. */
model SystemProposedWire {
  /** Where it would start. */
  a: SystemWireEnd;

  /** Where it would finish. */
  b: SystemWireEnd;

  /** The link that asks for it. */
  link: string;

  /** Why. */
  basis: SystemWireBasis;

  /** The net it would carry, by name; null when it has none. */
  signal: string | null;
}

/** One thing to buy or cut. */
model SystemHarnessBomLine {
  /** Such as `housing`, `contact`, `wire` or a fitting's own kind. */
  kind: string;

  /** Its MPN; null when not chosen. */
  mpn: string | null;

  /** Its manufacturer; null when unknown. */
  manufacturer: string | null;

  /** What it is, where the MPN does not say; null when there is nothing to add. */
  description: string | null;

  /** How many pieces. */
  quantity: Count;

  /** Their total length, mm, of those whose length is known; null for what is not cut. */
  lengthMm: float64 | null;

  /** How many pieces have an unknown length. */
  unknownLengths: Count;

  /** The designators of the items that take it, in document order. */
  items: string[];
}

/** One thing to buy or cut for the whole system. */
model SystemBomLine {
  /** Such as `housing`, `contact`, `wire`, `feed-through`, `connector-saver` or a fitting's own kind. */
  kind: string;

  /** Its MPN; null when not chosen. */
  mpn: string | null;

  /** Its manufacturer; null when unknown. */
  manufacturer: string | null;

  /** What it is, where the MPN does not say; null when there is nothing to add. */
  description: string | null;

  /** How many pieces. */
  quantity: Count;

  /** Their total length, mm, of those whose length is known; null for what is not cut. */
  lengthMm: float64 | null;

  /** How many pieces have an unknown length. */
  unknownLengths: Count;

  /** What takes them, in document order. */
  uses: SystemBomUse[];
}

/** How much of a line one harness takes, or the system itself. */
model SystemBomUse {
  /** The harness; null for a feed-through or a connector saver, which no harness brings. */
  harness: string | null;

  /** How many of the pieces. */
  quantity: Count;

  /** Their length, mm, of those whose length is known; null for what is not cut. */
  lengthMm: float64 | null;

  /** How many of them have an unknown length. */
  unknownLengths: Count;

  /** The items that take them, in document order. */
  items: SystemBomItem[];
}

/** An item that takes a part. */
model SystemBomItem {
  /** Its id in the harness, or in the system: a patch connector's id, or `occurrence/connector`. */
  id: string;

  /** What it is called. */
  name: string;
}

/** What a harness carries: a link, whole or between patch connectors. */
model SystemHarnessLink {
  /** The link's id. */
  link: string;

  /** The patch connector it starts at; absent at the link's `a` end. */
  from?: string;

  /** The patch connector it finishes at; absent at the link's `b` end. */
  to?: string;
}

/** A harness: what the document stores of it, and what follows. */
model SystemHarness {
  /** Its id. */
  id: string;

  /** Its name. */
  name: string;

  /** What the finished harness is ordered and filed under; absent when unset. */
  partNumber?: string;

  /** Its revision under that number, which is not the system's; absent when unset. */
  partRevision?: string;

  /** What it carries, in the author's order. */
  links: SystemHarnessLink[];

  /** What its wires and bundles take unless they say otherwise. */
  defaults: SystemHarnessDefaults;

  /** Its ends, in document order. */
  ends: SystemHarnessEnd[];

  /** Its branches, splices, resistors, diodes and fuses, in document order. */
  nodes: SystemHarnessNode[];

  /** Its bundles, in document order. */
  bundles: SystemHarnessBundle[];

  /** Its wires, in document order. */
  wires: SystemWire[];

  /** Its cables and twisted groups, in document order. */
  cables: SystemCable[];

  /** Wires that could be added, in link order; never stored until added. */
  proposed: SystemProposedWire[];

  /** What to buy and cut, in order of first use. */
  bom: SystemHarnessBomLine[];

  /** What a continuity tester should find on it by itself. */
  continuity: SystemHarnessContinuity;

  /** What whoever builds it has to know, in the order it is printed; absent without any. */
  notes?: SystemHarnessNote[];

  /** Pictures printed with the notes, in order; absent without any. */
  pictures?: SystemHarnessPicture[];
}

/** An instruction for the workshop. */
model SystemHarnessNote {
  /** What to do. */
  text: string;

  /** The ids of the items it is about, in the author's order; absent when it is about the whole harness. */
  at?: string[];
}

/** A picture someone brought into the system. */
model SystemHarnessPicture {
  /** Its name among the system's pictures. */
  file: string;

  /** What is under it; absent when unset. */
  caption?: string;

  /** The ids of the items it shows, in the author's order; absent when it names none. */
  at?: string[];
}

/** A harness as a tester should find it, with nothing plugged in: each net joined, and open to every other but through a part. */
model SystemHarnessContinuity {
  /** What its wires join, in the order of its ends; those no probe reaches come last. */
  nets: SystemNetCheck[];

  /** Its resistors, diodes and fuses, in document order. */
  parts: SystemPartCheck[];
}

/** Points the harness's own wires join. */
model SystemNetCheck {
  /** Where a probe reaches it, in the order of the ends and their pins; empty when it is all inside the harness. */
  points: SystemTestPoint[];

  /** The ids of its wires, in document order. */
  wires: string[];
}

/** Where a probe goes. */
model SystemTestPoint {
  /** The id of the harness end. */
  at: string;

  /** The cavity; null on a terminal, a lead or the backshell. */
  cavity: string | null;

  /** `backshell` when it is there; null in a cavity, on a terminal or on a lead. */
  land: SystemHarnessLand | null;

  /** On a lead, the wire to probe; null elsewhere. */
  wire: string | null;
}

/** A resistor, diode or fuse between two nets. */
model SystemPartCheck {
  /** The node's id. */
  id: string;

  /** Two nets, as their places in `nets`, in the order of its sides: `1` then `2`, or `a` then `k`. Null where no wire is. */
  nets: (Count | null)[];
}

/** Why two connectors are suggested as a mate. */
enum SystemMateBasis {
  /** Their parts are paired in the catalog. */
  catalogPair: "catalog-pair",

  /** One names the other's MPN as a mating part. */
  matingPart: "mating-part",
}

/** A suggested mate between two free rigid connectors. */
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

/** A suggested sub-port. */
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

/** What a batch or a change does to the view. */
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

// ------------------------------------------------------------------- review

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

  /** Changes to what a device joins a pin to inside it, sorted by pin. */
  pinJoinsChanged?: SystemPinChange[];

  /** The MPN change; null when it is the same. */
  mpnChanged: SystemMpnChange | null;

  /** The DNP flag change; null when it is the same. */
  dnpChanged?: SystemBoolChange | null;

  /** Whether the datum, a pad or its place on a package moved or turned. */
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

  /** The new commit or revision, or the new revision number. */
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

  /** Wires on pins that changed or went, as `h1/w1`, in document order. */
  wires: string[];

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

/** A change review. */
model SystemChangesResult {
  /** The answer. */
  kind: "changes";

  /** The available changes, sorted by occurrence id. */
  changes: SystemChange[];
}

/** What stops a revision. */
enum SystemRevisionBlockerReason {
  /** A source is still being prepared. */
  pending,

  /** The view has unaccepted errors. */
  errors,

  /** A package contains the system itself. */
  cycle,
}

/** Why a revision cannot be made. */
model SystemRevisionBlocker {
  /** Why. */
  reason: SystemRevisionBlockerReason;

  /** What, in words. */
  detail: string;
}

/** A revision as the system would make it now. */
model SystemRevisionResult {
  /** The answer. */
  kind: "revision";

  /** The whole view the revision freezes. */
  view: SystemView;

  /** Every system its packages contain, at any depth, sorted. */
  contains: string[];

  /** Empty when the revision can be made; pending, errors, cycle, in that order. */
  blockers: SystemRevisionBlocker[];
}

/** A package a traced board sits in. */
model SystemTraceWithin {
  /** Its name. */
  name: string;

  /** The revision it pins; null when it pins none. */
  revision: safeint | null;
}

/** A mate or link a trace crosses. */
model SystemTraceConnection {
  /** Its id, unique in its own system. */
  id: string;

  /** `mate` or `link`; `harness` where the wires join two connectors that no link does. */
  kind: string;

  /** The occurrence ids of the package it is drawn in, joined by `/`; empty in the traced system. */
  path: string;

  /** The harnesses crossed, in order; empty for a mate, or a link in no harness. */
  harnesses: SystemTraceHarness[];

  /** The patch connector pins gone through, as `PC1 12`, in order. */
  patches: string[];
}

/** The harness a trace crosses. */
model SystemTraceHarness {
  /** Its id. */
  id: string;

  /** Its name. */
  name: string;

  /** The designators of the wires crossed, in the order met. */
  wires: string[];

  /** The designators of the resistors, diodes and fuses gone through, in the order met. */
  parts: string[];
}

/** A pin of a connector or part. */
model SystemTracePinRef {
  /** The reference. */
  conn: string;

  /** The pin number. */
  number: string;
}

/** How a segment was reached. */
model SystemTraceReached {
  /** The index of the segment before it. */
  @minValue(0)
  segment: int32;

  /** The connection crossed; null through a series part. */
  connection: SystemTraceConnection | null;

  /** The series part gone through; null across a connection. */
  part: string | null;

  /** The pin left by. */
  a: SystemTracePinRef;

  /** The pin arrived at. */
  b: SystemTracePinRef;

  /** How many of the two segments' pins the connection joins. */
  @minValue(1)
  pins: int32;
}

/** The pin a connector pin meets. */
model SystemTraceFar {
  /** The index of its segment. */
  @minValue(0)
  segment: int32;

  /** Its connector. */
  conn: string;

  /** Its number. */
  number: string;

  /** What joins them. */
  connection: SystemTraceConnection;
}

/** Why a connector pin goes no further. */
enum SystemTraceStopReason {
  /** Nothing is on the connector. */
  unconnected,

  /** Something is on the connector, but not on this pin. */
  unmapped,

  /** The pin is on a port of the system. */
  exported,

  /** The far side is a board or package the reader may not see. */
  restricted,

  /** The far side is still being prepared. */
  pending,

  /** The far side cannot be read. */
  failed,

  /** The far connector no longer exists. */
  missing,

  /** The connector is in a harness, with no wire on this pin. */
  unwired,

  /** Its wire ends in no connector. */
  loose,

  /** Its wire stops at a resistor, diode or fuse in the harness. */
  part,
}

/** Where and why a trace ends. */
model SystemTraceStop {
  /** Why. */
  reason: SystemTraceStopReason;

  /** The far connector, the port's name, or the loose end or part in the harness; null when there is none. */
  at: string | null;
}

/** A connector pin on a segment. */
model SystemTracePin {
  /** The connector. */
  conn: string;

  /** The pin number. */
  number: string;

  /** The pin name; null when the source has none. */
  name: string | null;

  /** The electrical type; null when the source has none. */
  type: string | null;

  /** The schematic's net, when the copper has the pin on another; null when they agree. */
  schematicNet: string | null;

  /** What it meets, in connection order (the document's). */
  to: SystemTraceFar[];

  /** Why it goes no further; null when it does. */
  stop: SystemTraceStop | null;
}

/** An active part on a segment. */
model SystemTracePart {
  /** Its reference. */
  ref: string;

  /** Its value; null when it has none. */
  value: string | null;

  /** Its part number; null when it has none. */
  mpn: string | null;

  /** Whether it is left off the board. */
  dnp: boolean;

  /** Its pins on the net, sorted by number in natural order. */
  pins: SystemTracePartPin[];
}

/** A pin of an active part. */
model SystemTracePartPin {
  /** Its number. */
  number: string;

  /** Its name; null when the source has none. */
  name: string | null;

  /** Its electrical type; null when the source has none. */
  type: string | null;
}

/** A two-pin part between a segment's net and another, on the board or in a harness. */
model SystemTraceSeries {
  /** What `through` takes to go on past it. */
  id: string;

  /** Its reference. */
  ref: string;

  /** Its value; null when it has none. */
  value: string | null;

  /** Whether it is left off the board. */
  dnp: boolean;

  /** The net on its other side; empty when nothing there has one. */
  net: string;

  /** The name of the harness it is in; null for a part of the board. */
  harness: string | null;

  /** The index of the segment on its other side, once the trace went through; else null. */
  segment: int32 | null;
}

/** One net on one board or device. */
model SystemTraceSegment {
  /** The occurrence ids from the traced system down, joined by `/`. */
  at: string;

  /** The board's name. */
  name: string;

  /** `board` or `device`. */
  kind: string;

  /** Its pinned source. */
  source: SystemSource;

  /** The packages it is in. Order: outermost first. */
  within: SystemTraceWithin[];

  /** The net; null for a pin that has none. */
  net: string | null;

  /** How it was reached; null for the first. */
  from: SystemTraceReached | null;

  /** Its connector pins, sorted by reference, then number, both in natural order. */
  pins: SystemTracePin[];

  /** Its active parts, sorted by reference in natural order. */
  parts: SystemTracePart[];

  /** The series parts it could go on through, sorted by reference in natural order. */
  series: SystemTraceSeries[];
}

/** Everything a net reaches. */
model SystemTrace {
  /** `pending` while a board is still being prepared: the trace may be partial. */
  status: SystemViewStatus;

  /** The net's names along the way, each once, in segment order. */
  names: string[];

  /** Order: nearest first; the first is where it started. */
  segments: SystemTraceSegment[];
}

/** A trace. */
model SystemTraceResult {
  /** The answer. */
  kind: "trace";

  /** Null when the system has no such net or pin that the reader may see. */
  trace: SystemTrace | null;
}

/** A net that matches a search. */
model SystemNetHit {
  /** What matched. */
  start: SystemTraceStart;

  /** The net or pin that matched, in words. */
  label: string;

  /** The names of the packages it is in, then the board it matched on, or the wire's harness. Order: outermost first. */
  board: string[];

  /** The net's other names, in segment order. */
  names: string[];

  /** How many boards it reaches, that one included. */
  @minValue(1)
  boards: int32;

  /** How many connector pins are on it. */
  @minValue(0)
  pins: int32;
}

/** The nets that match a search. */
model SystemNetsResult {
  /** The answer. */
  kind: "nets";

  /** `pending` while a board is still being prepared. */
  status: SystemViewStatus;

  /** Order: best match first, then the ones on most boards. */
  nets: SystemNetHit[];

  /** How many match in all. */
  @minValue(0)
  total: int32;
}

/** How a bundle and its CAD route compare. */
enum SystemCadState {
  /** The lengths agree. */
  same,

  /** The route's length is not the bundle's, or the bundle has none. */
  changed,

  /** The route cannot be measured. */
  broken,

  /** Several routes have the bundle's name. */
  ambiguous,

  /** No route has the bundle's name. */
  missing,
}

/** A bundle and the CAD route named after it. */
model SystemCadBundle {
  /** The bundle's id. */
  bundle: string;

  /** How they compare. */
  state: SystemCadState;

  /** The route's length, mm; null unless measured. */
  lengthMm: float64 | null;

  /** The diameter CAD draws, mm; null when it has none. */
  odMm: float64 | null;

  /** Where the route runs, each point x, y, z in mm. Order: from the route's first anchor to its last. */
  path: float64[][];

  /** Why it cannot be measured: `lost-anchor`, `too-short`, `reversal`, `bend-does-not-fit`, `not-one-path` or `reshaped`; null otherwise. */
  reason: string | null;
}

/** Whether a harness's own sketch branches as the harness does. */
enum SystemCadStanding {
  /** It does. */
  same,

  /** It branches another way, which an edit can take. */
  proposed,

  /** The harness has changed since it was drawn, and the drawing has not. */
  behind,

  /** It cannot be taken as it is. */
  held,
}

/** Part of a bundle. */
model SystemCadPortion {
  /** The bundle's id. */
  bundle: string;

  /** How much of it, 0 to 1. */
  share: float64;
}

/** A bundle as it is drawn. */
model SystemCadShaped {
  /** The bundle it is, or is most of; null for a new one. */
  id: string | null;

  /** One end: a connector, a branch or a new branch. */
  a: string;

  /** The other end. */
  b: string;

  /** Its length, mm; null while part of it is as Prism drew it. */
  lengthMm: float64 | null;

  /** What it is made of. Order: the document's bundle order. */
  from: SystemCadPortion[];

  /** The curves it runs along. Order: along the bundle's parts. */
  curves: string[];

  /** Where it runs, mm. Order: from its `a` end; null while part of it is as Prism drew it, or the tool does not tell. */
  path: float64[][] | null;

  /** Whether it joins the same connectors as the bundle in Prism. */
  kept: boolean;
}

/** How a harness's own sketch branches. */
model SystemCadShape {
  /** How it compares with the harness. */
  state: SystemCadStanding;

  /** Why it is held: `not-joined`, `loose-end`, `loop`, `same-point` or `changed-in-both`; null otherwise. */
  reason: string | null;

  /** The connector or branch the reason is about; null when it is about none. */
  point: string | null;

  /** Every bundle as drawn; empty while held or behind. Order: the design's. */
  bundles: SystemCadShaped[];

  /** Where its connectors and branches are, in mm. Keys: a connector's or branch's id, or `new1`, `new2` and so on for a new branch. Order: x, y, z. */
  points: Record<float64[]>;
}

/** A harness against a CAD design. */
model SystemCadResult {
  /** The answer. */
  kind: "cad";

  /** Order: the document's bundle order. */
  bundles: SystemCadBundle[];

  /** Names of routes that belong to no bundle of this harness. Order: the design's. */
  unmatched: string[];

  /** How the harness's own sketch branches; null when it has none. */
  shape: SystemCadShape | null;
}

/** What became of a part something was taken from. */
enum SystemAssemblyState {
  /** Where it was. */
  same: "same",

  /** In another place. */
  moved: "moved",

  /** Under another name or in another assembly, where it was. */
  renamed: "renamed",

  /** One of several alike that have moved; someone says which. */
  unclear: "unclear",

  /** Not in the file. */
  gone: "gone",
}

/** A place in the assembly. */
model SystemAssemblyPlace {
  /** Its origin, mm. Order: x, y, z. */
  @minItems(3)
  @maxItems(3)
  translationMm: float64[];

  /** Its unit quaternion. Order: x, y, z, w. */
  @minItems(4)
  @maxItems(4)
  rotation: float64[];
}

/** Something taken from the assembly, against the file. */
model SystemAssemblyPart {
  /** The occurrence, body, patch connector or section. */
  id: string;

  /** What became of its part. */
  state: SystemAssemblyState;

  /** The part's path in the file; null when it is unclear or gone. */
  path: string | null;

  /** Where the part is now; null when it is unclear or gone. */
  at: SystemAssemblyPlace | null;

  /** Where that puts the thing; null when it has no place of its own. */
  pose: SystemAssemblyPlace | null;

  /** The paths it may be, when unclear. Order: the file's. */
  candidates: string[];
}

/** A file of the mechanical team's CAD assembly against the document. */
model SystemAssemblyResult {
  /** The answer. */
  kind: "assembly";

  /** Everything taken from the assembly. Order: id. */
  parts: SystemAssemblyPart[];

  /** Paths of the parts whose name has a use and that nothing is taken from. Order: the file's. */
  added: string[];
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

  /** A review. */
  changes: SystemChangesResult,

  /** A revision. */
  revision: SystemRevisionResult,

  /** A trace. */
  trace: SystemTraceResult,

  /** Nets found. */
  nets: SystemNetsResult,

  /** Bundles against CAD. */
  cad: SystemCadResult,

  /** The assembly's review. */
  assembly: SystemAssemblyResult,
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
