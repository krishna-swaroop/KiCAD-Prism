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

  /** The mapping the system's author set (`set-mapping`). */
  system,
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

  /** On an export: pins with the same group share a net in the exported system. Absent elsewhere. */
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

/** A system revision as a nesting system reads it. */
model SystemRevision {
  /** Its frozen exports, the package's ports, in the revision's order. */
  exports: SystemExport[];

  /** Every system it contains, at any depth, sorted; absent is none. */
  contains?: string[];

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
}

/** One device connector, from its stored interface. */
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

  /** The ids it concerns, sorted. */
  items: string[];

  /** What resolves it; null when only the user can. */
  action: SystemImportAction | null;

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

  /** Sub-ports the boards' nets suggest, by occurrence and connector order; never stored until accepted. */
  subportSuggestions: SystemSubportSuggestion[];

  /** Mates the catalog suggests, ordered by key; never stored until accepted. */
  suggestions: SystemMateSuggestion[];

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
