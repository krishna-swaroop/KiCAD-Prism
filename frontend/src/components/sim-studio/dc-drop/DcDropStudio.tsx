import { type Ref, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import {
    ArrowLeft, Check, CheckCircle2, ChevronDown, Circle, Loader2, Play, Plus, ShieldAlert, Sparkles, SquareDashed, TriangleAlert, XCircle, Zap,
} from "lucide-react";
import { toast } from "sonner";

import { DesignSearchField } from "@/components/design-search-field";
import { ApiHttpError } from "@/lib/api";
import { usePoll } from "@/lib/server-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ResizablePanel } from "@/components/ui/resizable-panel";
import { Tabs } from "@/components/ui/tabs";
import type { DesignSearchHit } from "@/lib/design-search";
import { cn } from "@/lib/utils";
import type { PrismSemanticIndex } from "@/types/prism-selection";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { runAll } from "../signoff/signoff-api";
import { checksByNode, elementOfFact, elementOfPart, outdatedRuns, runAllText, targetOf, type RunAllResult, type SignoffAssumption, type SignoffCheck, type SignoffFinding } from "../signoff/signoff-model";
import { useSignoff } from "../signoff/use-signoff";
import { useLatest } from "../use-latest";
import * as api from "../api";
import type { ConfirmedWarning, MissingFact, SetupIssue, SetupRecordSummary, SetupReport, SetupWarning, SimRun, SimSetup, WarningLink } from "../types";

import { BoardIndex } from "./board-index";
import { PowerTreeCanvas, type TreeEdit } from "./PowerTreeCanvas";
import { addElement, mergeInferred, nodeId, parseNode, treeOf, type TreeState } from "./power-tree-model";
import { NO_CANDIDATES, type Candidates } from "./candidates";
import { boardIndex, candidatesFor, semanticIndexFor, createSetup, loadTree, saveTree, type StudioTab, type TreeRecord } from "./power-tree-session";
import { ResultsView } from "./results/ResultsView";
import { DecouplingView } from "../decoupling/DecouplingView";
import { DroopView } from "../droop/DroopView";
import { ThermalView } from "../thermal/ThermalView";
import { ConverterLayoutView } from "../converter-layout/ConverterLayoutView";
import { ImpedanceView } from "../pi/ImpedanceView";
import { FactProvider, type FactEditing, type FactFocus } from "./fact-context";
import { acceptProposal, elementFor, gapsByNode, missingKeys, warningsByNode } from "./readiness";
import { SetupPanel, type SetupPanelTab } from "./SetupPanel";
import { dcAnalysis } from "./settings";
import { useReadiness } from "./use-readiness";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";

export type { StudioTab } from "./power-tree-session";

export interface StudioControls {
    setupId: string | null;
    open: (setupId: string) => void;
    reload: () => void;
    select: (node: string | null) => void;
    setTab: (tab: StudioTab) => void;
    view: (runId: string) => void;
}

/** What the Studio panel gives the studio of every simulation kind. */
export type StudioProps = {
    projectId: string;
    canMutate: boolean;
    active: boolean;
    setupId: string | null;
    tab: StudioTab;
    /** The branch head, so a setup that follows HEAD reads (and caches) its resolved revision. */
    headCommit?: string;
    onSetupChange: (setupId: string | null) => void;
    onTabChange: (tab: StudioTab) => void;
    /** To the list of simulations, when there is more than one. */
    onBack?: () => void;
    /** Lets the page's script API drive this view. */
    controls?: Ref<StudioControls>;
};

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
const ignorePollError = () => undefined;
const EMPTY_BOARD = new BoardIndex(null);
const SUITE_VIEWS = { decoupling: DecouplingView, droop: DroopView, thermal: ThermalView, "converter-layout": ConverterLayoutView };
const SETTLED: Promise<unknown> = Promise.resolve();

type Checked = { report: SetupReport; revision: number };

/**
 * Power integrity: one setup at a time, with its power tree and facts
 * (Overview) and a tab per question. The setup's checks run after each save;
 * a run needs them to pass.
 */
// react-doctor-disable-next-line no-giant-component - the studio's orchestrator: tree, checks and runs share one setup record and its save queue
export function DcDropStudio({ projectId, canMutate, active, setupId, tab, headCommit, onSetupChange, onTabChange, onBack, controls }: StudioProps) {
    // Tagged with the project it was listed for, so a list from the project the
    // reviewer just left is never shown or auto-opened here.
    const [listing, setListing] = useState<{ projectId: string; items: SetupRecordSummary[] } | null>(null);
    const setups = listing?.projectId === projectId ? listing.items : null;
    const [tree, setTree] = useState<TreeRecord | null>(null);
    const treeRef = useRef<TreeRecord | null>(null);
    const queue = useRef<Promise<unknown>>(SETTLED);
    const [board, setBoard] = useState<BoardIndex | null>(null);
    const [candidates, setCandidates] = useState<Candidates>(NO_CANDIDATES);
    const [semanticIndex, setSemanticIndex] = useState<PrismSemanticIndex | null>(null);
    const [selected, setSelected] = useState<string | null>(null);
    const [focus, setFocus] = useState<{ nodes: string[]; seq: number } | null>(null);
    const [checks, setChecks] = useState<{ validate?: Checked; preflight?: Checked }>({});
    const [checking, setChecking] = useState<"validate" | "preflight" | "run" | null>(null);
    const [inferring, setInferring] = useState(false);
    const [creating, setCreating] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);
    const [runs, setRuns] = useState<SimRun[]>([]);
    const [viewedRun, setViewedRun] = useState<string | null>(null);
    const [panel, setPanel] = useState<SetupPanelTab>("signoff");
    const [factFocus, setFactFocus] = useState<FactFocus | null>(null);
    const [resultsViewer, setResultsViewer] = useState<PrismSemanticViewerElement | null>(null);

    const commit = tree?.record.source.commit;
    // A setup with no pinned commit follows the branch head. Key the canvas
    // reads by that resolved head so a moved head refetches the board index.
    // Before the branch list loads it is unknown and the reads go to HEAD; a
    // missing branch list must never leave the canvas without a board.
    const boardCommit = commit ?? headCommit;
    const setTreeState = (value: TreeRecord | null) => {
        treeRef.current = value;
        setTree(value);
    };

    // Listed, it opens the most recent setup when none is chosen.
    const opening = useLatest({ setupId, setups, onSetupChange });
    useEffect(() => {
        let cancelled = false;
        api.listSetups(projectId)
            .then((list) => {
                if (cancelled) return;
                const items = list.filter((item) => item.kind === "dc-drop");
                setListing({ projectId, items });
                if (!opening.current.setupId && items.length) opening.current.onSetupChange(items[0].setup_id);
            })
            .catch((error) => toast.error(message(error)));
        return () => { cancelled = true; };
    }, [opening, projectId, reloadKey]);

    // Per setup: its checks (kept per revision, so a reload of the same setup
    // keeps them), the selection, and whether Results has been opened (once it
    // has, it stays mounted).
    const [shownSetup, setShownSetup] = useState(setupId);
    const [resultsSeen, setResultsSeen] = useState(tab === "results");
    if (shownSetup !== setupId) {
        setShownSetup(setupId);
        setChecks({});
        setSelected(null);
        setResultsSeen(tab === "results");
    } else if (tab === "results" && !resultsSeen) {
        setResultsSeen(true);
    }

    useEffect(() => {
        if (!setupId) {
            setTreeState(null);
            return;
        }
        let cancelled = false;
        loadTree(projectId, setupId)
            .then((value) => { if (!cancelled) setTreeState(value); })
            .catch((error) => {
                if (cancelled) return;
                // A link to a setup of another project (or a deleted one): open this
                // project's own instead (once listed, when the list is still on its way).
                if (error instanceof ApiHttpError && error.isNotFound) {
                    const other = opening.current.setups?.find((item) => item.setup_id !== setupId);
                    onSetupChange(other?.setup_id ?? null);
                } else toast.error(message(error));
            });
        return () => { cancelled = true; };
    }, [opening, projectId, setupId, reloadKey, onSetupChange]);

    useEffect(() => {
        if (!tree) return;
        let cancelled = false;
        boardIndex(projectId, boardCommit)
            .then((value) => { if (!cancelled) setBoard(value); })
            .catch((error) => toast.error(message(error)));
        // Suggestions only: the canvas works without them.
        candidatesFor(projectId, boardCommit)
            .then((value) => { if (!cancelled) setCandidates(value); })
            .catch(() => undefined);
        semanticIndexFor(projectId, boardCommit)
            .then((value) => { if (!cancelled) setSemanticIndex(value); })
            .catch(() => undefined);
        return () => { cancelled = true; };
    }, [projectId, boardCommit, tree === null]); // eslint-disable-line react-hooks/exhaustive-deps

    const running = runs.some((run) => run.status === "queued" || run.status === "running");
    const fetchRuns = useCallback(async (signal?: AbortSignal) => {
        try {
            const value = await api.listRuns(projectId, signal);
            if (!signal?.aborted) setRuns(value);
        } catch {
            // Transient poll failures are retried on the next tick.
        }
    }, [projectId]);
    useEffect(() => {
        const controller = new AbortController();
        void fetchRuns(controller.signal);
        return () => controller.abort();
    }, [fetchRuns, reloadKey]);
    usePoll(active && running, fetchRuns, {
        intervalMs: 2500,
        whileVisible: true,
        onError: ignorePollError,
    });

    const allSetupRuns = useMemo(() => runs.filter((run) => run.setup_id === setupId), [runs, setupId]);
    const dcId = (tree && dcAnalysis(tree.record.setup)?.id) ?? "dc";
    // DC results and the run switcher are the DC drop analysis's runs only.
    const setupRuns = useMemo(() => allSetupRuns.filter((run) => run.analysis_id === dcId && !run.parent_run_id), [allSetupRuns, dcId]);
    useEffect(() => {
        if (viewedRun && setupRuns.some((run) => run.run_id === viewedRun)) return;
        setViewedRun(setupRuns.find((run) => run.status === "succeeded" || run.status === "failed")?.run_id ?? null);
    }, [setupRuns, viewedRun]);

    /** Apply an edit to the latest tree and save it; edits run one at a time. */
    const edit = useCallback((change: TreeEdit): Promise<void> => {
        const run = async () => {
            const current = treeRef.current;
            if (!current) throw new Error("No setup is open.");
            let result: ReturnType<TreeEdit>;
            try {
                result = change({ setup: current.record.setup, layout: current.layout }, board ?? EMPTY_BOARD);
            } catch (error) {
                toast.error(message(error));
                throw error;
            }
            const next = "state" in result ? result.state : result;
            setTreeState({ record: { ...current.record, setup: next.setup }, layout: next.layout });
            if ("node" in result) setSelected(result.node);
            try {
                setTreeState(await saveTree(projectId, current, next));
            } catch (error) {
                toast.error(message(error));
                setReloadKey((key) => key + 1);
                throw error;
            }
        };
        const task = queue.current.then(run, run);
        queue.current = task.catch(() => undefined);
        return task;
    }, [board, projectId]);

    const infer = useCallback(async (mode: "replace" | "add") => {
        setInferring(true);
        try {
            const inferred = await api.readPowerTree(projectId, commit);
            await edit((state) => mergeInferred(state, inferred, mode));
            toast.success(mode === "replace" ? "Power tree inferred from the netlist." : "Added what the netlist adds.");
        } catch (error) {
            toast.error(message(error));
        } finally {
            setInferring(false);
        }
    }, [commit, edit, projectId]);

    const record = tree?.record;
    const fresh = (checked?: Checked) => (checked && record && checked.revision === record.revision ? checked.report : null);
    const validated = fresh(checks.validate);
    const preflighted = fresh(checks.preflight);

    /** Run one check on the saved revision; `quiet` skips the toasts (the automatic checks). Returns its report. */
    const check = async (stage: "validate" | "preflight", quiet = false): Promise<SetupReport | null> => {
        if (!record) return null;
        setChecking(stage);
        try {
            await queue.current;
            const current = treeRef.current!.record;
            const report = await api.checkSetup(projectId, current.setup_id, stage);
            setChecks((value) => ({ ...value, [stage]: { report, revision: current.revision } }));
            if (!report.ok && !quiet) toast.error(`${stage === "validate" ? "Validation" : "Pre-flight"} found ${report.issues.filter((i) => i.severity === "error").length} problem(s).`);
            return report;
        } catch (error) {
            if (!quiet) toast.error(message(error));
            return null;
        } finally {
            setChecking(null);
        }
    };

    /** Both checks in order; the second needs the first to pass. */
    const checkAll = async (quiet: boolean, stopped = () => false) => {
        const first = await check("validate", quiet);
        if (first?.ok && !stopped()) await check("preflight", quiet);
    };
    // They run by themselves on each saved revision, so the button always says where the setup stands.
    const checkRef = useLatest(checkAll);
    const revisionKey = record ? `${record.setup_id}@${record.revision}` : null;
    useEffect(() => {
        if (!revisionKey) return;
        let cancelled = false;
        const timer = window.setTimeout(() => void checkRef.current(true, () => cancelled), 600);
        return () => { cancelled = true; window.clearTimeout(timer); };
    }, [checkRef, revisionKey]);

    const submit = async () => {
        if (!record) return;
        setChecking("run");
        try {
            await queue.current;
            const current = treeRef.current!.record;
            const run = await api.submitSetup(projectId, current.setup_id, current.etag, dcAnalysis(current.setup)?.id ?? "dc");
            setViewedRun(run.run_id);
            setReloadKey((key) => key + 1);
            onTabChange("results");
        } catch (error) {
            toast.error(message(error));
        } finally {
            setChecking(null);
        }
    };

    const selectNodes = useCallback((nodes: string[]) => {
        if (!nodes.length) return;
        setSelected(nodes[0]);
        setFocus((current) => ({ nodes, seq: (current?.seq ?? 0) + 1 }));
    }, []);

    const pickSearch = (hit: DesignSearchHit) => {
        if (tab === "results" && resultsViewer) {
            resultsViewer.setSelection?.(hit.kind === "component"
                ? { reference: hit.component?.reference }
                : { netName: hit.net?.name });
            return;
        }
        if (!tree) return;
        const { elements } = treeOf({ setup: tree.record.setup, layout: tree.layout });
        const matches = hit.kind === "component"
            ? elements.filter((element) => element.component === hit.component?.reference)
            : elements.filter((element) => element.kind === "rail" && element.net === hit.net?.name);
        if (matches.length) {
            onTabChange("setup");
            selectNodes(matches.map((element) => element.node));
        } else {
            toast.info(`${hit.title} is not in the power tree. Add it from the canvas toolbar.`);
        }
    };

    const readiness = useReadiness(projectId, record?.setup_id ?? null, record?.revision, boardCommit, active);
    const { report } = readiness;
    const gaps = useMemo(() => gapsByNode(report), [report]);
    const nodeWarnings = useMemo(() => warningsByNode(report), [report]);
    const missing = useMemo(() => missingKeys(report), [report]);

    const signoff = useSignoff(projectId, record?.setup_id ?? null, record?.revision, boardCommit, allSetupRuns, active);
    const outdated = useMemo(() => outdatedRuns(signoff.report), [signoff.report]);
    const signoffChecks = useMemo(() => checksByNode(signoff.report), [signoff.report]);

    /** Open the field that holds a missing fact, or put the element it needs on the canvas. */
    const openFact = (fact: MissingFact) => {
        onTabChange("setup");
        const element = elementFor(fact);
        if (element) {
            if (!canMutate) return;
            const { kind, ...init } = element;
            void edit((state, current) => addElement(state, current, kind, init)).catch(() => undefined);
            return;
        }
        if (fact.node === "board") setPanel("board");
        else selectNodes([fact.node]);
        setFactFocus((current) => ({ key: fact.key, seq: (current?.seq ?? 0) + 1 }));
    };
    /** Open the element and field where a readiness warning's value is edited, or frame its nodes on the tree. */
    const openWarning = (warning: Pick<SetupWarning | ConfirmedWarning, "node" | "nodes" | "fact_key">) => {
        onTabChange("setup");
        if (warning.node === "board") {
            if (warning.nodes?.length) {
                setSelected(null);
                setFactFocus(null);
                setFocus((current) => ({ nodes: warning.nodes!, seq: (current?.seq ?? 0) + 1 }));
            } else if (/^(?:limits|thermal_environment|library)(?:\/|$)/.test(warning.fact_key)) {
                setPanel("board");
                setFactFocus((current) => ({ key: warning.fact_key, seq: (current?.seq ?? 0) + 1 }));
            }
            return;
        }
        selectNodes([warning.node]);
        setFactFocus((current) => ({ key: warning.fact_key, seq: (current?.seq ?? 0) + 1 }));
    };
    /** Open a warning's secondary target (e.g. a part's voltage rating). */
    const openWarningLink = (link: WarningLink) => {
        onTabChange("setup");
        selectNodes([link.node]);
        setFactFocus((current) => ({ key: link.fact_key, seq: (current?.seq ?? 0) + 1 }));
    };
    const selectIssue = (issue: SetupIssue) => {
        if (!tree) return;
        const matchedWarning = report?.warnings?.find((item) => item.code === issue.code && item.message === issue.message);
        if (matchedWarning) {
            openWarning(matchedWarning);
            return;
        }
        const [, collection, index] = issue.path.split("/");
        const setup = tree.record.setup;
        const at = Number(index);
        let node: string | null = null;
        if (collection === "rails" && setup.rails[at]) node = nodeId("rail", setup.rails[at].id);
        if (collection === "loads" && setup.loads[at]) node = nodeId("load", setup.loads[at].id);
        if (collection === "converters" && setup.converters[at]) node = nodeId("converter", setup.converters[at].id);
        if (collection === "sources" && setup.sources[at]) {
            const source = setup.sources[at];
            const converter = setup.converters.find((item) => item.output_source === source.id);
            node = converter ? nodeId("converter", converter.id) : nodeId("source", source.id);
        }
        if (node) {
            onTabChange("setup");
            selectNodes([node]);
        }
    };
    /** Jump from a large DC drop back to the load's current (or its rail) on the power tree. */
    const openDropCurrent = (load: { id: string; rail: string }) => {
        onTabChange("setup");
        const setup = record?.setup;
        const own = setup?.loads.find((item) => item.id === load.id);
        if (own) {
            selectNodes([nodeId("load", own.id)]);
            setFactFocus((current) => ({ key: `loads/${own.id}/current_a`, seq: (current?.seq ?? 0) + 1 }));
        } else {
            selectNodes([nodeId("rail", load.rail)]);
        }
    };
    // Its paths count positions in the lists of the revision it was read from.
    const acceptFact = (fact: MissingFact) => void edit((state) => (
        report && treeRef.current?.record.revision === report.revision ? { ...state, setup: acceptProposal(state.setup, report, fact) } : state
    )).catch(() => undefined);

    const reload = useCallback(() => setReloadKey((key) => key + 1), []);

    /** Fact fields change the setup through the same save queue as the canvas. */
    const editSetup = useCallback((change: (setup: SimSetup) => SimSetup) =>
        void edit((state) => ({ ...state, setup: change(state.setup) })).catch(() => undefined), [edit]);
    const refreshImpedance = useCallback(async () => {
        try {
            await queue.current;
            const current = treeRef.current;
            if (!current) return;
            const record = await api.refreshImpedance(projectId, current.record.setup_id, current.record.etag);
            setTreeState({ ...current, record: { ...current.record, ...record } });
        } catch (error) {
            toast.error(message(error));
        }
    }, [projectId]);
    const [submitting, setSubmitting] = useState(false);
    const [piRail, setPiRail] = useState<string | null>(null);
    const [piHz, setPiHz] = useState<number | null>(null);
    const showRail = (analysisId: string) => { setPiRail(analysisId); setPiHz(null); };
    const runAnalysis = useCallback(async (analysisId: string) => {
        setSubmitting(true);
        try {
            await queue.current;
            const current = treeRef.current!.record;
            await api.submitSetup(projectId, current.setup_id, current.etag, analysisId);
            setReloadKey((key) => key + 1);
        } catch (error) {
            toast.error(message(error));
        } finally {
            setSubmitting(false);
        }
    }, [projectId]);
    const [ranAll, setRanAll] = useState<RunAllResult | null>(null);
    const startAll = async () => {
        setSubmitting(true);
        try {
            await queue.current;
            const current = treeRef.current!.record;
            const result = await runAll(projectId, current.setup_id, current.etag);
            setRanAll(result);
            setReloadKey((key) => key + 1);
            toast.info(runAllText(result));
        } catch (error) {
            toast.error(message(error));
        } finally {
            setSubmitting(false);
        }
    };
    /** Open a check's tab at its rail and, for DC drop, the run that judged it. */
    const openCheck = (check: Pick<SignoffCheck, "question" | "analysis_id" | "run_id">, rail?: string | null) => {
        if (!record) return;
        const target = targetOf(record.setup, check, rail);
        if (target.rail) showRail(target.rail);
        if (target.run) setViewedRun(target.run);
        onTabChange(target.tab);
    };
    const openFinding = (finding: SignoffFinding) => {
        if (finding.question !== "sign-off") return openCheck(finding, finding.rail);
        const part = record && finding.objects.map((ref) => elementOfPart(record.setup, ref)).find(Boolean);
        selectNodes(part ? [part] : finding.rail ? [nodeId("rail", finding.rail)] : []);
    };
    const openAssumption = (item: SignoffAssumption) => {
        const node = record && elementOfFact(record.setup, item.key);
        if (!node) return;
        if (node === "board") setPanel("board");
        else selectNodes([node]);
        setFactFocus((current) => ({ key: item.key, seq: (current?.seq ?? 0) + 1 }));
    };
    useImperativeHandle(controls, () => ({
        setupId,
        open: onSetupChange,
        reload,
        select: (node) => (node ? selectNodes([node]) : setSelected(null)),
        setTab: onTabChange,
        view: (runId) => { setViewedRun(runId); onTabChange("results"); },
    }), [setupId, onSetupChange, reload, selectNodes, onTabChange]);

    const state: TreeState | null = tree ? { setup: tree.record.setup, layout: tree.layout } : null;
    const shownRun = setupRuns.find((run) => run.run_id === viewedRun) ?? null;

    return (
        // the dark theme's red is a fill, too dark for the text, icons and marks of a failed check
        <div className="flex h-full min-h-0 flex-col dark:[--destructive:0_84%_60%]">
            <header className="flex h-11 shrink-0 items-center gap-1.5 overflow-hidden border-b px-2">
                {onBack && (
                    <Button variant="ghost" size="icon" className="size-8 shrink-0" onClick={onBack} title="All simulations" aria-label="All simulations">
                        <ArrowLeft className="size-4" aria-hidden />
                    </Button>
                )}
                <span className={cn("hidden shrink-0 items-center gap-1.5 text-sm font-semibold", tab === "results" ? "min-[1800px]:flex" : "2xl:flex")}><Zap className="size-4 text-primary" aria-hidden /> Power integrity <span className="font-normal text-muted-foreground">/</span></span>
                <SetupSwitcher setups={setups} current={record ?? null} canMutate={canMutate}
                    onPick={onSetupChange} onNew={() => setCreating(true)} />
                <Tabs value={tab} onValueChange={(value) => onTabChange(value as StudioTab)} className="shrink-0">
                    <StudioTabsList>
                        <StudioTabsTrigger value="setup">Overview</StudioTabsTrigger>
                        <StudioTabsTrigger value="results">
                            DC drop
                            {setupRuns.some((run) => run.status === "queued" || run.status === "running") && <Loader2 className="size-3 animate-spin" aria-hidden />}
                        </StudioTabsTrigger>
                        <StudioTabsTrigger value="impedance">Impedance</StudioTabsTrigger>
                        <StudioTabsTrigger value="decoupling">Decoupling</StudioTabsTrigger>
                        <StudioTabsTrigger value="droop">Droop</StudioTabsTrigger>
                        <StudioTabsTrigger value="thermal">Thermal</StudioTabsTrigger>
                        <StudioTabsTrigger value="converter-layout">Converter layout</StudioTabsTrigger>
                    </StudioTabsList>
                </Tabs>
                {tab === "results" && <RunSwitcher runs={setupRuns} current={shownRun} onPick={setViewedRun} />}
                <span className="min-w-0 flex-1" />
                <div className={cn("hidden w-64 min-w-[10rem] shrink", tab === "results" ? "min-[1500px]:block" : "min-[1400px]:block")}>
                    <DesignSearchField inline semanticIndex={semanticIndex} active={active} onPick={pickSearch} loading={!semanticIndex && !!tree} />
                </div>
                <ChecksButton validated={validated} preflighted={preflighted} busy={checking === "validate" || checking === "preflight"} disabled={!record}
                    onCheck={() => void checkAll(false)} onSelect={selectIssue} />
                {(tab === "setup" || tab === "results") && (
                    <Button size="sm" variant={tab === "setup" ? "outline" : "default"} className="h-8 shrink-0" disabled={!canMutate || !preflighted?.ok || checking !== null} onClick={() => void submit()}
                        title={preflighted?.ok ? "Run the DC drop analysis of this revision" : "Fix what the checks found first"}>
                        {checking === "run" ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" aria-hidden />}
                        {tab === "setup" ? "Run DC drop" : "Run"}
                    </Button>
                )}
            </header>

            {setups !== null && setups.length === 0 && !setupId ? (
                <NoSetups canMutate={canMutate} onNew={() => setCreating(true)} />
            ) : !state ? (
                <div className="flex flex-1 items-center justify-center"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
            ) : (
                <>
                {tab === "setup" && (
                <FactProvider value={{ projectId, setup: state.setup, board, canEdit: canMutate, onSetup: editSetup, focus: factFocus, missing } satisfies FactEditing}>
                <div className="flex min-h-0 flex-1">
                    <div className="min-w-0 flex-1">
                        <PowerTreeCanvas
                            state={state}
                            board={board}
                            candidates={candidates}
                            canEdit={canMutate}
                            active={active && tab === "setup" && !creating}
                            selected={selected}
                            onSelect={(node) => { setSelected(node); setFactFocus(null); setFocus(null); }}
                            onEdit={edit}
                            onInfer={(mode) => void infer(mode)}
                            inferring={inferring}
                            focus={focus}
                            gaps={gaps}
                            nodeWarnings={nodeWarnings}
                            warnings={report?.warnings ?? []}
                            confirmedWarnings={report?.confirmed_warnings ?? []}
                            onSecondary={openWarningLink}
                            checks={signoffChecks}
                            onCheck={(item, element) => openCheck(item, element.kind === "rail" ? parseNode(element.node).id : element.rail ?? element.output_rail)}
                        />
                    </div>
                    <ResizablePanel side="right" storageKey="prism.sim.dc.settings-width" defaultWidth={380} minWidth={340} maxWidth={720}
                        aria-label="Power tree facts and settings">
                        <SetupPanel tab={panel} onTab={(next) => { setPanel(next); setFactFocus(null); }} setup={state.setup} canEdit={canMutate}
                            readiness={readiness} stale={report?.revision !== record?.revision} onOpen={openFact} onAccept={acceptFact} onIssue={selectIssue}
                            onWarning={openWarning} onSecondary={openWarningLink} onConfirmed={openWarning}
                            onChange={(setup) => editSetup(() => setup)}
                            signoff={{
                                projectId, signoff, canRun: canMutate, starting: submitting,
                                skipped: ranAll && ranAll.setup_id === record?.setup_id && ranAll.revision === record.revision ? ranAll.skipped : [],
                                onRunAll: () => void startAll(), onCheck: openCheck, onFinding: openFinding, onAssumption: openAssumption,
                            }} />
                    </ResizablePanel>
                </div>
                </FactProvider>
                )}
                {tab === "impedance" && record && (
                    <ImpedanceView projectId={projectId} setupId={record.setup_id} setup={record.setup} outdated={outdated} runs={allSetupRuns} commit={boardCommit}
                        canMutate={canMutate} visible={active} onRefresh={refreshImpedance} onRun={runAnalysis}
                        running={submitting} rail={piRail} onRail={showRail} frequency={piHz} onFrequency={setPiHz} report={report} onFact={openFact} onElement={(node) => { onTabChange("setup"); selectNodes([node]); }} />
                )}
                {(tab === "decoupling" || tab === "droop" || tab === "thermal" || tab === "converter-layout") && record && (() => {
                    const View = SUITE_VIEWS[tab];
                    return (
                        <View projectId={projectId} setupId={record.setup_id} setup={record.setup} outdated={outdated} runs={allSetupRuns} commit={boardCommit}
                            canMutate={canMutate} visible={active} report={report} onFact={openFact} onSetup={editSetup} onRefresh={refreshImpedance}
                            onRun={runAnalysis} running={submitting} rail={piRail} onRail={showRail}
                            onImpedance={(analysisId, hz) => { setPiRail(analysisId); setPiHz(hz); onTabChange("impedance"); }} />
                    );
                })()}
                {/* Results stay mounted once opened (hidden on Setup), so switching tabs keeps the
                    board, the net and field being viewed and the camera instead of reloading them. */}
                {(tab === "results" || resultsSeen) && (
                    <div className={cn("flex min-h-0 flex-1 flex-col", tab !== "results" && "hidden")}>
                        {shownRun?.status === "succeeded"
                            ? <ResultsView key={shownRun.run_id} projectId={projectId} run={shownRun} canMutate={canMutate} onViewer={setResultsViewer}
                                visible={tab === "results"} report={report} onFact={openFact} onEditCurrent={openDropCurrent} />
                            : shownRun?.status === "failed" || shownRun?.status === "cancelled"
                                ? <FailedRun run={shownRun} onSetup={() => onTabChange("setup")} />
                                : <NoResult runs={setupRuns} />}
                    </div>
                )}
                </>
            )}

            <NewSetupDialog
                open={creating}
                onOpenChange={setCreating}
                onCreate={async (name, seed) => {
                    const created = await createSetup(projectId, name, seed, commit ?? undefined);
                    setReloadKey((key) => key + 1);
                    onSetupChange(created.record.setup_id);
                    onTabChange("setup");
                }}
            />
        </div>
    );
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Where the setup stands with its checks, which run by themselves after each save, and what they found. */
function ChecksButton({ validated, preflighted, busy, disabled, onCheck, onSelect }: {
    validated: SetupReport | null;
    preflighted: SetupReport | null;
    busy: boolean;
    disabled: boolean;
    onCheck: () => void;
    onSelect: (issue: SetupIssue) => void;
}) {
    const report = preflighted ?? validated;
    const issues = report?.issues ?? [];
    const errors = issues.filter((issue) => issue.severity === "error").length;
    const warnings = issues.length - errors;
    const done = preflighted || validated?.ok === false;
    const state = busy || (report && !done) ? "busy" : !report ? "idle" : errors || !report.ok ? "failed" : warnings ? "warned" : "passed";
    const look = {
        idle: { icon: <Circle className="size-3.5 text-muted-foreground" aria-hidden />, tone: "", count: "", text: "not run" },
        busy: { icon: <Loader2 className="size-3.5 animate-spin" aria-hidden />, tone: "", count: "", text: "running" },
        passed: { icon: <CheckCircle2 className="size-3.5 text-success" aria-hidden />, tone: "", count: "", text: "passed" },
        warned: { icon: <TriangleAlert className="size-3.5 text-warning" aria-hidden />, tone: "text-warning", count: warnings, text: `passed with ${plural(warnings, "warning")}` },
        failed: {
            icon: <XCircle className="size-3.5 text-destructive" aria-hidden />,
            tone: "text-destructive",
            count: errors,
            text: warnings > 0 ? `${plural(errors, "error")}, ${plural(warnings, "warning")}` : plural(errors, "error"),
        },
    }[state];
    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 shrink-0" disabled={disabled} aria-label={`Checks: ${look.text}`} title={`Checks ${look.text}`}>
                    {look.icon} Checks
                    {look.count !== "" && <span className={cn("tabular-nums", look.tone)}>{look.count}</span>}
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[28rem] p-0">
                <div className="flex items-center gap-2 border-b px-3 py-2 text-xs">
                    <span className="flex-1 font-medium first-letter:uppercase">{look.text}</span>
                    <Button variant="outline" size="xs" disabled={busy} onClick={onCheck}>Check again</Button>
                </div>
                {issues.length > 0 && (
                    <ul className="themed-scrollbar max-h-96 space-y-1 overflow-y-auto p-2 text-xs">
                        {issues.map((issue) => (
                            <li key={`${issue.code}:${issue.path}:${issue.message}`}>
                                <button type="button" onClick={() => onSelect(issue)} className="flex w-full gap-2 rounded px-2 py-1.5 text-left hover:bg-muted">
                                    {issue.severity === "error"
                                        ? <XCircle className="mt-0.5 size-3.5 shrink-0 text-destructive" aria-hidden />
                                        : <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />}
                                    <span>{issue.message}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </PopoverContent>
        </Popover>
    );
}

function shortDate(iso: string): string {
    return new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function SetupSwitcher({ setups, current, canMutate, onPick, onNew }: {
    setups: SetupRecordSummary[] | null;
    current: { setup_id: string; setup: SimSetup; revision: number } | null;
    canMutate: boolean;
    onPick: (setupId: string) => void;
    onNew: () => void;
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 min-w-0 max-w-[11rem] gap-1 text-xs">
                    <span className="truncate">{current?.setup.name ?? "No setup"}</span>
                    {current && <span className="text-[11px] tabular-nums text-muted-foreground">rev {current.revision}</span>}
                    <ChevronDown className="size-3.5" aria-hidden />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="themed-scrollbar max-h-[min(24rem,var(--radix-dropdown-menu-content-available-height))] w-64 overflow-y-auto">
                {canMutate && (
                    <>
                        <DropdownMenuItem onSelect={onNew} className="gap-2 text-xs font-medium text-primary focus:text-primary">
                            <Plus className="size-3.5" aria-hidden /> New setup
                        </DropdownMenuItem>
                        {(setups ?? []).length > 0 && <DropdownMenuSeparator />}
                    </>
                )}
                {(setups ?? []).map((item) => {
                    const currentItem = item.setup_id === current?.setup_id;
                    return (
                        <DropdownMenuItem key={item.setup_id} onSelect={() => onPick(item.setup_id)} className="gap-2 py-1.5">
                            <Check className={cn("size-3.5 shrink-0 text-primary", !currentItem && "invisible")} aria-hidden />
                            <div className="min-w-0 flex-1">
                                <p className={cn("truncate text-xs", currentItem && "font-medium")}>{item.name}</p>
                                <p className="text-[11px] tabular-nums text-muted-foreground">rev {item.revision} · {shortDate(item.updated_at)}</p>
                            </div>
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function NoSetups({ canMutate, onNew }: { canMutate: boolean; onNew: () => void }) {
    return (
        <div className="flex flex-1 items-center justify-center p-6">
            <div className="max-w-sm text-center">
                <p className="font-semibold">No power integrity setups yet</p>
                {canMutate && <Button className="mt-4" onClick={onNew}><Plus className="mr-1.5 size-4" aria-hidden /> New setup</Button>}
            </div>
        </div>
    );
}

const SEED_OPTIONS = [
    { value: "inferred" as const, icon: Sparkles, title: "Inferred power tree" },
    { value: "blank" as const, icon: SquareDashed, title: "Blank canvas" },
];

const DEFAULT_NAME = "Nominal";

function NewSetupDialog({ open, onOpenChange, onCreate }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreate: (name: string, seed: "inferred" | "blank") => Promise<void>;
}) {
    const [name, setName] = useState(DEFAULT_NAME);
    const [seed, setSeed] = useState<"inferred" | "blank">("inferred");
    const [busy, setBusy] = useState(false);
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>New power integrity setup</DialogTitle>
                    <DialogDescription className="sr-only">Each setup keeps its own power tree, loads and solver settings.</DialogDescription>
                </DialogHeader>
                <form className="space-y-4" onSubmit={(event) => {
                    event.preventDefault();
                    if (!name.trim()) return;
                    setBusy(true);
                    onCreate(name.trim(), seed)
                        .then(() => { setName(DEFAULT_NAME); onOpenChange(false); })
                        .catch((error) => toast.error(message(error)))
                        .finally(() => setBusy(false));
                }}>
                    <Input autoFocus onFocus={(event) => event.target.select()} aria-label="Setup name" placeholder="Name" value={name} onChange={(event) => setName(event.target.value)} />
                    <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Start from">
                        {SEED_OPTIONS.map((option) => (
                            <button key={option.value} type="button" role="radio" aria-checked={seed === option.value} onClick={() => setSeed(option.value)}
                                className={cn("flex flex-col items-start rounded-lg border p-3 text-left transition-colors",
                                    seed === option.value ? "border-primary bg-primary/5" : "hover:border-primary/50")}>
                                <option.icon className="mb-2 size-5 text-primary" aria-hidden />
                                <span className="text-sm font-medium">{option.title}</span>
                            </button>
                        ))}
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button type="submit" disabled={!name.trim() || busy}>
                            {busy && <Loader2 className="mr-1.5 size-4 animate-spin" aria-hidden />} Create
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

const runTime = (run: SimRun) => new Date(run.created_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

function RunSwitcher({ runs, current, onPick }: { runs: SimRun[]; current: SimRun | null; onPick: (runId: string) => void }) {
    if (!runs.length) return null;
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 shrink-0 gap-1.5 px-2">
                    {current ? <RunStatus run={current} /> : null}
                    <span className="text-xs">{current ? <>rev {current.setup_revision}<span className="hidden min-[1800px]:inline"> · {runTime(current)}</span></> : "Pick a run"}</span>
                    <ChevronDown className="size-3.5" aria-hidden />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72">
                {runs.map((run) => (
                    <DropdownMenuItem key={run.run_id} disabled={run.status === "queued" || run.status === "running"} onSelect={() => onPick(run.run_id)}
                        className={cn("gap-2", run.run_id === current?.run_id && "bg-accent")}>
                        <RunStatus run={run} />
                        <span className="text-xs">rev {run.setup_revision} · {runTime(run)}</span>
                        <span className="ml-auto text-[11px] text-muted-foreground">{run.status}</span>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function RunStatus({ run }: { run: SimRun }) {
    if (run.status === "queued" || run.status === "running") return <Loader2 className="size-3.5 animate-spin text-muted-foreground" aria-label={run.status} />;
    if (run.status === "succeeded") return <CheckCircle2 className="size-3.5 text-success" aria-label="succeeded" />;
    return <ShieldAlert className="size-3.5 text-destructive" aria-label={run.status} />;
}

function FailedRun({ run, onSetup }: { run: SimRun; onSetup: () => void }) {
    return (
        <div className="flex flex-1 items-center justify-center p-6">
            <div className="w-full max-w-xl rounded-lg border border-destructive/30 bg-destructive/5 p-5">
                <div className="flex items-center gap-2">
                    <ShieldAlert className="size-4 text-destructive" aria-hidden />
                    <p className="font-semibold">Run {run.status} (rev {run.setup_revision})</p>
                </div>
                <pre className="themed-scrollbar mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md bg-background/70 p-3 font-mono text-xs text-muted-foreground">
                    {run.message ?? "No reason recorded"}
                </pre>
                <Button variant="outline" size="sm" className="mt-4" onClick={onSetup}>Back to setup</Button>
            </div>
        </div>
    );
}

function NoResult({ runs }: { runs: SimRun[] }) {
    const active = runs.find((run) => run.status === "queued" || run.status === "running");
    return (
        <div className="flex flex-1 items-center justify-center p-6 text-center">
            {active ? (
                <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="size-5 animate-spin" aria-hidden />
                    <span className="capitalize">{active.status}</span>
                </div>
            ) : (
                <p className="text-sm text-muted-foreground">No results yet</p>
            )}
        </div>
    );
}
