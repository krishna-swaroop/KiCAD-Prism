import { fetchJson } from "@/lib/api";

import * as api from "./api";
import {
    addElement, addPicked, autoArrange, connect, mergeInferred, removeElement, setSolved, treeOf, updateElement,
    type ElementKind, type ElementPatch, type InferredTree, type PlacedPick, type Point, type TreeEdge, type TreeElement, type TreeState,
} from "./dc-drop/power-tree-model";
import type { Candidates } from "./dc-drop/candidates";
import { boardIndex, candidatesFor, createSetup, loadTree, saveTree, type StudioTab } from "./dc-drop/power-tree-session";
import { withSetting } from "./dc-drop/settings";
import { withFact } from "./dc-drop/tree-facts";
import type { BoardIndex } from "./dc-drop/board-index";
import { readSignoff, runAll } from "./signoff/signoff-api";
import type { RunAllResult, SignoffReport } from "./signoff/signoff-model";
import type { PiAcSummary, PiFinding, PiResult } from "./pi/pi-result";
import { CHILD_RUN_EVENT } from "./pi/use-pi-run";
import type {
    Converter,
    JsonPatchOperation,
    Load,
    Probe,
    Provenance,
    Rail,
    SetupReadiness,
    SetupRecord,
    SetupRecordSummary,
    SetupReport,
    SimCatalog,
    SimRun,
    SimSetup,
    Source,
    Terminal,
} from "./types";

/**
 * `window.prismSimStudio`: the Simulation Studio's script API (sim-adr-0017).
 * It drives the same endpoints and the same power-tree functions as the UI
 * with the signed-in session, so anything a click does a script can do:
 *
 *   const s = await prismSimStudio.newSetup("Max load", { seed: "inferred" });
 *   const { elements } = await prismSimStudio.tree(s.setup_id);
 *   await prismSimStudio.updateElement(s.setup_id, "load:u1-0v9", { values: { current_a: 3 } });
 *   await prismSimStudio.updateElement(s.setup_id, "converter:u3-3v3", { values: { efficiency: 0.9, switching_hz: 5e5 }, source: "datasheet" });
 *   await prismSimStudio.setFact(s.setup_id, "converters/u3-3v3/efficiency",      // or a curve, one per input voltage
 *     [{ input_v: 12, points: [{ output_a: 0.1, efficiency: 0.85 }, { output_a: 3, efficiency: 0.9 }] }], { source: "datasheet" });
 *   const { missing } = await prismSimStudio.readiness(s.setup_id);   // every fact the questions still need
 *   await prismSimStudio.setFact(s.setup_id, "loads/u1-0v9/step", { amplitude_a: 2, rise_time_s: 1e-8 });
 *   await prismSimStudio.setFact(s.setup_id, "part_facts/main:U1/max_junction_c", 105, { source: "datasheet", note: "p. 7" });
 *   await prismSimStudio.runAll(s.setup_id);                         // everything ready without a current result
 *   const { state, rows, findings } = await prismSimStudio.signoff(s.setup_id);
 *   await prismSimStudio.validate(s.setup_id);
 *   await prismSimStudio.preflight(s.setup_id);
 *   await prismSimStudio.submit(s.setup_id);
 *   await prismSimStudio.refreshImpedance(s.setup_id);       // one pi-ac check per rail
 *   const run = await prismSimStudio.submit(s.setup_id, "z-3v3");
 *   (await prismSimStudio.results(run.run_id)).loads;        // worst margin per load
 *
 * Elements are named `kind:id` (`rail:3v3`, `converter:u3-3v3`, `load:u1-0v9`,
 * `source:j1-20v0`). Writes read the current ETag first, so each call is
 * still guarded. It is installed while the Simulation Studio tab is mounted.
 */
export interface SimStudioScriptApi {
    readonly version: "a1";
    readonly projectId: string;
    catalog(): Promise<SimCatalog>;
    list(): Promise<SetupRecordSummary[]>;
    draft(name: string, options?: { kind?: string; commit?: string }): Promise<SetupRecord>;
    read(setupId: string): Promise<SetupRecord>;
    patch(setupId: string, operations: JsonPatchOperation[]): Promise<SetupRecord>;
    replace(setupId: string, setup: SimSetup): Promise<SetupRecord>;
    remove(setupId: string): Promise<void>;
    validate(setupId: string): Promise<SetupReport>;
    preflight(setupId: string): Promise<SetupReport>;
    /**
     * Per question (DC drop, impedance, decoupling, droop, thermal, converter layout, sign-off), whether the power tree answers it,
     * and each missing fact: what it is, why, and the JSON Patch that enters it once its nulls are filled in.
     */
    readiness(setupId: string): Promise<SetupReadiness>;
    /** Per rail, part and question whether it passes, from the latest run of each analysis, with every finding and assumed value. */
    signoff(setupId: string): Promise<SignoffReport>;
    /** Queue every analysis that is ready and has no current result; `skipped` says what blocks the others. */
    runAll(setupId: string): Promise<RunAllResult>;
    /**
     * Set one fact by its key, with where it came from (`user` when left out): `rails/3v3/limits/ripple_pct`,
     * `loads/u7/step`, `part_facts/main:U5/dissipation_w`, `limits/board_c`, `thermal_environment`, `library`.
     * `undefined` removes it. Part models are set with `patch` on `/components`.
     */
    setFact(setupId: string, key: string, value: unknown, provenance?: Provenance): Promise<SetupRecord>;
    addRail(setupId: string, rail: Rail): Promise<SetupRecord>;
    addTerminal(setupId: string, terminal: Terminal): Promise<SetupRecord>;
    addSource(setupId: string, source: Source): Promise<SetupRecord>;
    addLoad(setupId: string, load: Load): Promise<SetupRecord>;
    addConverter(setupId: string, converter: Converter): Promise<SetupRecord>;
    addProbe(setupId: string, probe: Probe): Promise<SetupRecord>;
    setAnalysisRails(setupId: string, rails: string[], analysisId?: string): Promise<SetupRecord>;
    /** Pad references (`main:REF.PAD`) on a net, from the project's semantic index. */
    pads(net: string): Promise<string[]>;
    /** Show a setup in the Studio. */
    open(setupId: string): void;

    // Power tree (the Setup tab's canvas)
    /** A new DC drop setup, adaptive mesh on, from the inferred tree or blank. */
    newSetup(name: string, options?: { seed?: "inferred" | "blank"; commit?: string }): Promise<SetupRecord>;
    /** The tree Prism infers from the netlist; `notes` say what it could not settle. */
    inferPowerTree(commit?: string): Promise<InferredTree>;
    /** `replace` swaps in the inferred tree; `add` keeps yours and adds what is missing. */
    applyInferred(setupId: string, mode?: "replace" | "add"): Promise<SetupRecord>;
    tree(setupId: string): Promise<{ elements: TreeElement[]; edges: TreeEdge[] }>;
    /** Adds an element; incomplete ones wait on the canvas until assigned and connected. Returns its node id. */
    addElement(setupId: string, kind: ElementKind, fields?: ElementPatch, position?: Point): Promise<string>;
    /** Per element kind, the parts and nets the canvas offers, best first, with why (rails, converters, sources, loads). */
    candidates(commit?: string): Promise<Candidates>;
    /** Adds an element filled in from a candidate's `pick` (rails by net, added when missing). Returns its node id. */
    addPicked(setupId: string, pick: PlacedPick, position?: Point): Promise<string>;
    /** Part, net, rails or values of an element. Returns its (possibly new) node id. */
    updateElement(setupId: string, node: string, patch: ElementPatch): Promise<string>;
    /** source→rail, rail→converter, converter→rail or rail→load. */
    connect(setupId: string, from: string, to: string): Promise<string>;
    removeElement(setupId: string, node: string): Promise<void>;
    setSolved(setupId: string, railId: string, solved: boolean): Promise<SetupRecord>;
    autoArrange(setupId: string): Promise<void>;
    /** One analysis setting, e.g. ("mesh", "max_adaptive_passes", 40); `undefined` restores the default. */
    setSetting(setupId: string, section: string, key: string, value: unknown): Promise<SetupRecord>;
    /** Studio view: open a simulation (`null` for the cards), switch tab, select a canvas element. */
    showSimulation(kind: string | null): void;
    showTab(tab: StudioTab): void;
    select(node: string | null): void;
    /** Freeze the setup's current revision and queue one analysis (default `dc`). */
    submit(setupId: string, analysisId?: string): Promise<SimRun>;
    runs(): Promise<SimRun[]>;
    /** Show a finished run's result in the Studio. */
    view(runId: string): void;

    // Impedance (pi-ac)
    /** Rebuild the per-rail impedance checks (`z-<rail>`) from the power tree; keeps targets, probes and settings. */
    refreshImpedance(setupId: string): Promise<SetupRecord>;
    /** A pi-ac run's summary: extraction, each load's worst margin and verdict, parts, modes, couplings and findings. */
    results(runId: string): Promise<PiAcSummary>;
    /** A pi-ac run's findings, optionally for one load or of one severity. */
    findings(runId: string, filter?: { load?: string; severity?: PiFinding["severity"] }): Promise<PiFinding[]>;
    /** Queue the plane voltage of a pi-ac run at `fHz`, 1 A into the part `drive`. */
    field(runId: string, fHz: number, drive: string): Promise<SimRun>;
    /** Queue a pi-ac run's frozen setup with a JSON Patch applied (part models, targets); the saved setup is untouched. */
    whatIf(runId: string, operations: JsonPatchOperation[]): Promise<SimRun>;
    /** A run's field views and what-ifs, newest first. */
    children(runId: string): Promise<SimRun[]>;
    /**
     * Store a part's Touchstone or SPICE file; a component's model then names
     * it (`ac.file`) and pins the hash (`file_sha256: {name: sha256}`).
     */
    uploadModelFile(name: string, content: string | Blob): Promise<api.ModelFile>;
}

declare global {
    interface Window {
        prismSimStudio?: SimStudioScriptApi;
    }
}

interface SemanticTerminal {
    reference?: string;
    pin?: string;
    netName?: string | null;
    pcbPadUuid?: string;
}

type Hooks = {
    /** A setup changed or was created; the UI reloads it. */
    onChange(setupId: string | null): void;
    onOpen(setupId: string): void;
    onView?(runId: string): void;
    onSimulation?(kind: string | null): void;
    onTab?(tab: StudioTab): void;
    onSelect?(node: string | null): void;
    commit?: string;
    /** The branch head, for a setup that follows HEAD. */
    headCommit?: string;
};

export function createSimStudioScriptApi(projectId: string, hooks: Hooks): SimStudioScriptApi {
    const changed = <T extends SetupRecord>(record: T): T => {
        hooks.onChange(record.setup_id);
        return record;
    };
    const patch = async (setupId: string, operations: JsonPatchOperation[]) => {
        const current = await api.readSetup(projectId, setupId);
        return changed(await api.patchSetup(projectId, setupId, current.etag, operations));
    };
    const append = (collection: string) => (setupId: string, item: unknown) =>
        patch(setupId, [{ op: "add", path: `/${collection}/-`, value: item }]);

    // A setup that follows HEAD has no commit of its own. Key its board reads
    // by the resolved head, or a moved head leaves scripts editing against the
    // board they first loaded.
    const commit = hooks.commit ?? hooks.headCommit;
    const commitOf = (record: SetupRecord) => record.source.commit ?? commit;
    /** Load the tree and board, apply one model edit, save what changed. */
    const editTree = async (
        setupId: string, change: (state: TreeState, board: BoardIndex) => TreeState | { state: TreeState; node: string },
    ) => {
        const current = await loadTree(projectId, setupId);
        const board = await boardIndex(projectId, commitOf(current.record));
        const result = change({ setup: current.record.setup, layout: current.layout }, board);
        const next = "state" in result ? result.state : result;
        const saved = await saveTree(projectId, current, next);
        hooks.onChange(setupId);
        return { record: saved.record, node: "node" in result ? result.node : undefined };
    };

    return {
        version: "a1",
        projectId,
        catalog: api.readCatalog,
        list: () => api.listSetups(projectId),
        draft: async (name, options = {}) =>
            changed(await api.draftSetup(projectId, options.kind ?? "dc-drop", name, { commit: options.commit ?? commit })),
        read: (setupId) => api.readSetup(projectId, setupId),
        patch,
        replace: async (setupId, setup) => {
            const current = await api.readSetup(projectId, setupId);
            return changed(await api.replaceSetup(projectId, setupId, current.etag, setup));
        },
        remove: async (setupId) => {
            const current = await api.readSetup(projectId, setupId);
            await api.deleteSetup(projectId, setupId, current.etag);
            hooks.onChange(null);
        },
        validate: (setupId) => api.checkSetup(projectId, setupId, "validate"),
        preflight: (setupId) => api.checkSetup(projectId, setupId, "preflight"),
        readiness: (setupId) => api.readReadiness(projectId, setupId),
        signoff: (setupId) => readSignoff(projectId, setupId),
        runAll: async (setupId) => {
            const current = await api.readSetup(projectId, setupId);
            const result = await runAll(projectId, setupId, current.etag);
            hooks.onChange(setupId);
            return result;
        },
        setFact: async (setupId, key, value, provenance) => {
            if (key.startsWith("components/")) throw new Error("A part's model is set with patch() on /components.");
            const current = await api.readSetup(projectId, setupId);
            return changed(await api.replaceSetup(projectId, setupId, current.etag, withFact(current.setup, key, value, provenance)));
        },
        addRail: append("rails"),
        addTerminal: append("terminals"),
        addSource: append("sources"),
        addLoad: append("loads"),
        addConverter: append("converters"),
        addProbe: append("probes"),
        setAnalysisRails: async (setupId, rails, analysisId = "dc") => {
            const current = await api.readSetup(projectId, setupId);
            const index = current.setup.analyses.findIndex((analysis) => analysis.id === analysisId);
            if (index < 0) throw new Error(`No analysis ${analysisId} in ${setupId}`);
            return changed(await api.patchSetup(projectId, setupId, current.etag, [
                { op: "replace", path: `/analyses/${index}/rails`, value: rails },
            ]));
        },
        pads: async (net) => {
            const query = commit ? `?commit=${encodeURIComponent(commit)}` : "";
            const index = await fetchJson<{ terminals?: SemanticTerminal[] }>(
                `/api/projects/${encodeURIComponent(projectId)}/semantic-index/identity${query}`,
                undefined,
                "Could not load the board's pads",
            );
            return (index.terminals ?? [])
                .flatMap((terminal) => (terminal.netName === net && terminal.pcbPadUuid && terminal.reference && terminal.pin
                    ? [`main:${terminal.reference}.${terminal.pin}`] : []))
                .sort();
        },
        open: (setupId) => hooks.onOpen(setupId),
        newSetup: async (name, options = {}) => {
            const created = await createSetup(projectId, name, options.seed ?? "inferred", options.commit ?? commit);
            hooks.onChange(created.record.setup_id);
            return created.record;
        },
        inferPowerTree: (commitArg) => api.readPowerTree(projectId, commitArg ?? commit),
        applyInferred: async (setupId, mode = "add") => {
            const record = await api.readSetup(projectId, setupId);
            const inferred = await api.readPowerTree(projectId, commitOf(record));
            return (await editTree(setupId, (state) => {
                const merged = mergeInferred(state, inferred, mode);
                return mode === "replace" ? autoArrange(merged) : merged;
            })).record;
        },
        tree: async (setupId) => {
            const current = await loadTree(projectId, setupId);
            return treeOf({ setup: current.record.setup, layout: current.layout });
        },
        addElement: async (setupId, kind, fields = {}, position) =>
            (await editTree(setupId, (state, board) => addElement(state, board, kind, fields, position))).node!,
        candidates: (commitArg) => candidatesFor(projectId, commitArg ?? commit),
        addPicked: async (setupId, pick, position) =>
            (await editTree(setupId, (state, board) => addPicked(state, board, pick, position))).node!,
        updateElement: async (setupId, node, patch) =>
            (await editTree(setupId, (state, board) => updateElement(state, board, node, patch))).node!,
        connect: async (setupId, from, to) =>
            (await editTree(setupId, (state, board) => connect(state, board, from, to))).node!,
        removeElement: async (setupId, node) => {
            await editTree(setupId, (state) => removeElement(state, node));
        },
        setSolved: async (setupId, railId, solved) => (await editTree(setupId, (state) => setSolved(state, railId, solved))).record,
        autoArrange: async (setupId) => {
            await editTree(setupId, (state) => autoArrange(state));
        },
        setSetting: async (setupId, section, key, value) =>
            (await editTree(setupId, (state) => ({ ...state, setup: withSetting(state.setup, section, key, value) }))).record,
        showSimulation: (kind) => hooks.onSimulation?.(kind),
        showTab: (tab) => hooks.onTab?.(tab),
        select: (node) => hooks.onSelect?.(node),
        submit: async (setupId, analysisId = "dc") => {
            const current = await api.readSetup(projectId, setupId);
            const run = await api.submitSetup(projectId, setupId, current.etag, analysisId);
            hooks.onChange(setupId);
            return run;
        },
        runs: () => api.listRuns(projectId),
        view: (runId) => hooks.onView?.(runId),
        refreshImpedance: async (setupId) => {
            const current = await api.readSetup(projectId, setupId);
            return changed(await api.refreshImpedance(projectId, setupId, current.etag));
        },
        results: async (runId) => (await api.readResult<PiResult>(projectId, runId)).summary,
        findings: async (runId, filter = {}) => (await api.readResult<PiResult>(projectId, runId)).summary.findings
            .filter((item) => (!filter.load || item.load === filter.load) && (!filter.severity || item.severity === filter.severity)),
        field: async (runId, fHz, drive) => announced(runId, await api.submitField(projectId, runId, fHz, drive)),
        whatIf: async (runId, operations) => announced(runId, await api.submitWhatIf(projectId, runId, operations)),
        children: (runId) => api.listChildren(projectId, runId),
        uploadModelFile: (name, content) =>
            api.uploadModelFile(projectId, typeof content === "string" ? new Blob([content], { type: "text/plain" }) : content, name),
    };
}

/** `run` after telling the views that `parentId` has a new child run. */
function announced(parentId: string, run: SimRun): SimRun {
    window.dispatchEvent(new CustomEvent(CHILD_RUN_EVENT, { detail: parentId }));
    return run;
}

/** Installs the API on `window` and returns the function that removes it again. */
export function installSimStudioScriptApi(projectId: string, hooks: Hooks): () => void {
    const scriptApi = createSimStudioScriptApi(projectId, hooks);
    window.prismSimStudio = scriptApi;
    return () => {
        if (window.prismSimStudio === scriptApi) delete window.prismSimStudio;
    };
}
