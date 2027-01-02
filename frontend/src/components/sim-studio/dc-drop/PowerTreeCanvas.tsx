import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Background, Panel, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type FinalConnectionState, type Node, type NodeChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Info, LayoutGrid, Loader2, Plus, Sparkles } from "lucide-react";

import { DiagramZoomControls } from "@/components/canvas/diagram-zoom-controls";
import { FloatingToolbar } from "@/components/canvas/floating-toolbar";
import { ToolbarButton } from "@/components/canvas/toolbar-button";
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useHotkeys } from "@/hooks/use-hotkeys";

import type { SignoffCheck } from "../signoff/signoff-model";
import type { ConfirmedWarning, SetupWarning, WarningLink } from "../types";
import { useLatest } from "../use-latest";

import type { BoardIndex } from "./board-index";
import type { Candidates, Pick, PickContext } from "./candidates";
import { ElementInspector } from "./ElementInspector";
import { ElementPalette } from "./element-palette";
import { channelsOf, flowsOf, railLinks, voltsOf } from "./power-tree-flow";
import { arrange, foldLoads, linkTap, railSpans, SIZE } from "./power-tree-layout";
import {
    addPicked, autoArrange, connect, nodeId, parseNode, removeElement, setSolved, treeOf, updateElement,
    type ElementKind, type Point, type TreeElement, type TreeState,
} from "./power-tree-model";
import { ELEMENT_STYLE, NODE_TYPES, type ElementNodeData, type FoldNodeData } from "./power-tree-nodes";
import { EDGE_TYPES, wireWidth, type WireData } from "./power-tree-wires";
import { warningHasNode, type NodeWarningSummary } from "./readiness";

export type TreeEdit = (state: TreeState, board: BoardIndex) => TreeState | { state: TreeState; node: string };

type Props = {
    state: TreeState;
    board: BoardIndex | null;
    /** What to offer per element kind (the power-tree candidates). */
    candidates: Candidates;
    canEdit: boolean;
    active: boolean;
    selected: string | null;
    onSelect: (node: string | null) => void;
    /** Apply an edit and save it; rejects with the reason it was refused. */
    onEdit: (edit: TreeEdit) => Promise<void>;
    onInfer: (mode: "replace" | "add") => void;
    inferring: boolean;
    /** Nodes to bring into view (search); `seq` re-triggers the same set. */
    focus: { nodes: string[]; seq: number } | null;
    /** Per element, how many facts it lacks. */
    gaps: Map<string, number>;
    /** Per element, its active warning/error summary. */
    nodeWarnings?: Map<string, NodeWarningSummary>;
    /** Active readiness warnings on the setup. */
    warnings?: SetupWarning[];
    /** Confirmed readiness warnings on the setup. */
    confirmedWarnings?: ConfirmedWarning[];
    onSecondary?: (link: WarningLink) => void;
    /** Per element, its sign-off checks. */
    checks: Map<string, SignoffCheck[]>;
    onCheck: (check: SignoffCheck, element: TreeElement) => void;
};

const NO_CHECKS: SignoffCheck[] = [];
const NO_WARNINGS: SetupWarning[] = [];
const NO_CONFIRMED: ConfirmedWarning[] = [];

const ADD: { kind: ElementKind; key: string; title: string }[] = [
    { kind: "source", key: "s", title: "Add an input supply: a connector that feeds a rail" },
    { kind: "rail", key: "r", title: "Add a rail: a power net and its voltage" },
    { kind: "converter", key: "c", title: "Add a converter: a switching or linear regulator between two rails" },
    { kind: "load", key: "l", title: "Add a load: a part drawing current from a rail" },
];

export function PowerTreeCanvas(props: Props) {
    return (
        <ReactFlowProvider>
            <Canvas {...props} />
        </ReactFlowProvider>
    );
}

/** An open palette: what it offers, where it sits (px in the canvas), where the pick goes (flow), and what to wire it to. */
interface PaletteState {
    kinds: ElementKind[];
    context?: PickContext;
    screen: { left: number; top: number };
    at?: Point;
    from?: string;
}

function Canvas({ state, board, candidates, canEdit, active, selected, onSelect, onEdit, onInfer, inferring, focus, gaps, nodeWarnings, warnings = NO_WARNINGS, confirmedWarnings = NO_CONFIRMED, onSecondary, checks, onCheck }: Props) {
    const flow = useReactFlow();
    const wrapper = useRef<HTMLDivElement>(null);
    const { elements, edges } = useMemo(() => treeOf(state), [state]);
    const { flows, folds, foldOf, wires, places, away } = useMemo(() => {
        const links = railLinks(elements, board);
        const flows = flowsOf(elements, links);
        const folds = foldLoads(elements, flows);
        const foldOf = new Map([...folds.values()].flatMap(({ fold }) => fold?.loads.map((load) => [load.node, fold.node] as const) ?? []));
        const { positions: places, away } = arrange(elements, links, folds, flows);
        const wires = [
            ...edges.flatMap((edge) => (foldOf.has(edge.target) || away.has(edge.source) ? [] : [{ ...edge, part: undefined as string | undefined }])),
            ...links.map(({ from, to, part }) => ({ id: `${from}->${to}`, source: nodeId("rail", from), target: nodeId("rail", to), part })),
            ...[...folds.values()].flatMap(({ fold }) => (fold ? [{ id: fold.node, source: nodeId("rail", fold.rail), target: fold.node, part: undefined }] : [])),
        ];
        return { flows, folds, foldOf, wires, places, away };
    }, [elements, edges, board]);
    const [dragging, setDragging] = useState<Record<string, Point>>({});
    // The canvas is controlled, so React Flow's measured sizes must be fed
    // back into every node it is given, or it keeps rebuilt nodes hidden.
    const [measured, setMeasured] = useState<Record<string, { width: number; height: number }>>({});

    const channels = useMemo(() => channelsOf(elements, state.setup, board), [elements, state.setup, board]);

    const latestCheck = useLatest(onCheck);
    const openCheck = useCallback((check: SignoffCheck, element: TreeElement) => latestCheck.current(check, element), [latestCheck]);

    const latestSelect = useLatest(onSelect);
    const pickNode = useCallback((node: string) => latestSelect.current(node), [latestSelect]);

    const placeOf = useCallback((node: string): Point => dragging[node] ?? state.layout.positions[node] ?? places[node] ?? { x: 0, y: 0 },
        [dragging, state.layout.positions, places]);
    const spans = useMemo(() => railSpans(wires,
        (node) => ({ top: placeOf(node).y, height: SIZE[node.startsWith("fold:") ? "load" : parseNode(node).kind].height }),
        (node) => node.startsWith("rail:")), [wires, placeOf]);

    const highlighted = useMemo(() => new Set(selected === null && focus?.nodes.length ? focus.nodes : []), [selected, focus]);

    const nodes: Node[] = useMemo(() => {
        const volts = voltsOf(elements);
        const dataOf = (element: TreeElement): ElementNodeData => ({
            element, canEdit, onCheck: openCheck,
            part: (element.component && board?.parts.get(element.component)?.value) || "",
            channel: channels.get(element.node),
            flow: flows.get(element.node),
            volts: [volts.get(element.input_rail ?? ""), volts.get(element.output_rail ?? "")],
            away: elements.find((item) => item.kind === "rail" && item.id === away.get(element.node)),
            onSelect: pickNode,
            height: spans.get(element.node)?.height,
            gaps: gaps.get(element.node) ?? 0,
            warnings: nodeWarnings?.get(element.node),
            checks: checks.get(element.node) ?? NO_CHECKS,
        });
        const common = (id: string) => ({ id, draggable: canEdit, ...(measured[id] ? { measured: measured[id] } : {}) });
        return [
            ...elements.flatMap((element) => {
                if (foldOf.has(element.node)) return [];
                const { x, y } = placeOf(element.node);
                return [{
                    ...common(element.node), type: element.kind, data: dataOf(element), selected: element.node === selected || highlighted.has(element.node),
                    position: { x, y: spans.get(element.node)?.top ?? y },
                }];
            }),
            ...[...folds.values()].flatMap(({ fold }) => (fold ? [{
                ...common(fold.node), type: "fold", position: placeOf(fold.node),
                data: { loads: fold.loads.map(dataOf), selected, highlighted, onSelect: pickNode } satisfies FoldNodeData,
            }] : [])),
        ];
    }, [elements, folds, foldOf, flows, channels, away, spans, placeOf, board, gaps, nodeWarnings, checks, openCheck, pickNode, selected, highlighted, canEdit, measured]);

    const flowEdges: Edge[] = useMemo(() => {
        const picked = selected && (foldOf.get(selected) ?? selected);
        // The selection's supply path, and what it feeds itself.
        const lit = new Set(wires.flatMap((wire) => (wire.source === picked ? [wire.id] : [])));
        const path = picked ? [picked] : [];
        for (const node of path) {
            for (const wire of wires) {
                if (wire.target !== node || lit.has(wire.id)) continue;
                lit.add(wire.id);
                path.push(wire.source);
            }
        }
        // A wire carries what its element draws, or gives.
        const carried = wires.map(({ source, target }) => {
            const loads = target.startsWith("fold:") ? [...folds.values()].find(({ fold }) => fold?.node === target)?.fold?.loads.map((load) => load.node) : undefined;
            const all = (loads ?? [target]).map((node) => flows.get(node));
            // What a feeder gives its rail: the rail's current, shared.
            const share = !source.startsWith("rail:") ? elements.filter((item) => `rail:${item.kind === "source" ? item.rail : item.kind === "converter" ? item.output_rail : ""}` === target).length : 1;
            return { amps: all.reduce((sum, item) => sum + (item?.amps ?? 0), 0) / share, known: all.every((item) => item?.known) };
        });
        const largest = Math.max(0, ...carried.map((item) => item.amps));
        return wires.map(({ id, source, target, part }, index) => {
            const { amps, known } = carried[index];
            const span = target.startsWith("rail:") && source.startsWith("rail:") ? spans.get(target) : undefined;
            return {
                id, source, target, type: "wire", zIndex: lit.has(id) ? 1 : 0,
                data: { from: source.startsWith("rail:") ? "bar" : "element", arrow: !target.startsWith("rail:"), part, y: span && linkTap(span) } satisfies WireData,
                style: {
                    stroke: lit.has(id) ? "hsl(var(--primary))" : "hsl(var(--foreground) / 0.55)", strokeWidth: wireWidth(amps, largest),
                    ...(known ? {} : { strokeDasharray: "5 4" }),
                },
            };
        });
    }, [elements, wires, folds, foldOf, flows, spans, selected]);

    useEffect(() => {
        if (!focus?.nodes.length) return;
        void flow.fitView({ nodes: focus.nodes.map((id) => ({ id: foldOf.get(id) ?? id })), padding: 0.6, maxZoom: 1.4, duration: 300 });
    }, [focus, flow]); // eslint-disable-line react-hooks/exhaustive-deps

    const centre = (): Point => {
        const box = wrapper.current?.getBoundingClientRect();
        if (!box) return { x: 0, y: 0 };
        const point = flow.screenToFlowPosition({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
        return { x: Math.round(point.x - 110 + (Math.random() - 0.5) * 40), y: Math.round(point.y - 30 + (Math.random() - 0.5) * 40) };
    };
    const [palette, setPalette] = useState<PaletteState | null>(null);
    // The toolbar's palette opens under the toolbar; a pick lands mid-view.
    const add = (kind: ElementKind) => {
        if (!canEdit) return;
        setPalette({ kinds: [kind], screen: { left: 12, top: 52 } });
    };
    const place = (pick: Pick) => {
        const open = palette;
        setPalette(null);
        if (!open) return;
        const at = open.at ?? centre();
        void onEdit((current, b) => {
            let placed = addPicked(current, b, pick);
            // Dragged off an output: wire the new rail to it, when the rail could be committed.
            try {
                if (open.from) placed = connect(placed.state, b, open.from, placed.node);
            } catch { /* It stays unwired. */ }
            // The tree finds the place of what is wired.
            const { state: next, node } = placed;
            if (treeOf(next).edges.some((edge) => edge.source === node || edge.target === node)) return placed;
            return { node, state: { ...next, layout: { ...next.layout, positions: { ...next.layout.positions, [node]: at } } } };
        }).catch(() => undefined);
    };
    // A connection dropped on empty canvas: offer what that end can feed or draw from.
    const onConnectEnd = (event: MouseEvent | TouchEvent, connection: FinalConnectionState) => {
        if (!canEdit || connection.isValid || !connection.fromNode || !wrapper.current) return;
        const point = "changedTouches" in event ? event.changedTouches[0] : event;
        const box = wrapper.current.getBoundingClientRect();
        const at = flow.screenToFlowPosition({ x: point.clientX, y: point.clientY });
        const from = parseNode(connection.fromNode.id);
        const screen = {
            left: Math.max(8, Math.min(point.clientX - box.left, box.width - 392)),
            top: Math.max(8, Math.min(point.clientY - box.top, box.height - 420)),
        };
        if (from.kind === "rail" && connection.fromHandle?.type === "source") {
            const rail = state.setup.rails.find((item) => item.id === from.id);
            const net = rail ? rail.net.slice(rail.net.indexOf(":") + 1) : undefined;
            setPalette({ kinds: ["load", "converter"], context: net ? { rail: net } : undefined, screen, at: { x: Math.round(at.x), y: Math.round(at.y - 30) } });
        } else if (from.kind !== "rail") {
            const element = elements.find((item) => item.node === connection.fromNode?.id);
            const output = connection.fromHandle?.type === "source";
            setPalette({
                kinds: ["rail"], screen, at: { x: Math.round(at.x), y: Math.round(at.y - 30) }, from: connection.fromNode.id,
                context: output && (from.kind === "source" || from.kind === "converter") ? { from: { kind: from.kind, component: element?.component } } : undefined,
            });
        }
    };
    const rearrange = () => {
        if (!canEdit) return;
        void onEdit((current) => autoArrange(current)).then(() => window.setTimeout(() => void flow.fitView({ padding: 0.15, duration: 300 }), 50));
    };
    const remove = () => {
        if (!canEdit || !selected) return;
        const node = selected;
        onSelect(null);
        void onEdit((current) => removeElement(current, node)).catch(() => undefined);
    };

    useHotkeys([
        ...ADD.map((item) => ({ combo: item.key, handler: () => add(item.kind) })),
        { combo: "shift+i", handler: () => canEdit && onInfer(elements.length ? "add" : "replace") },
        { combo: "a", handler: rearrange },
        { combo: "delete", handler: remove },
        { combo: "backspace", handler: remove },
        { combo: "escape", handler: () => onSelect(null), allowInInputs: true },
    ], { enabled: active });

    const onNodesChange = (changes: NodeChange[]) => {
        const sizes = changes.filter((change) => change.type === "dimensions" && change.dimensions);
        if (sizes.length) {
            setMeasured((current) => {
                const next = { ...current };
                for (const change of sizes) if (change.type === "dimensions" && change.dimensions) next[change.id] = change.dimensions;
                return next;
            });
        }
        setDragging((current) => {
            let next = current;
            for (const change of changes) {
                if (change.type === "position" && change.position) next = { ...next, [change.id]: change.position };
            }
            return next;
        });
    };
    const onNodeDragStop = (_event: unknown, _node: Node, moved: Node[]) => {
        const positions = Object.fromEntries(moved.map((node) => [node.id, { x: Math.round(node.position.x), y: Math.round(node.position.y) }]));
        void onEdit((current) => ({ ...current, layout: { ...current.layout, positions: { ...current.layout.positions, ...positions } } }))
            .finally(() => setDragging({}));
    };

    const element = elements.find((item) => item.node === selected) ?? null;
    const notes = state.layout.notes ?? [];

    return (
        <div ref={wrapper} className="relative h-full min-h-0 bg-background" data-testid="power-tree-canvas">
            <ReactFlow
                nodes={nodes}
                edges={flowEdges}
                nodeTypes={NODE_TYPES}
                edgeTypes={EDGE_TYPES}
                nodesConnectable={canEdit}
                connectOnClick={false}
                elementsSelectable
                onNodesChange={onNodesChange}
                onNodeDragStop={onNodeDragStop}
                onConnectEnd={onConnectEnd}
                onConnect={(connection) => {
                    if (!connection.source || !connection.target) return;
                    void onEdit((current, b) => connect(current, b, connection.source, connection.target)).catch(() => undefined);
                }}
                onNodeClick={(_event, node) => node.type !== "fold" && onSelect(node.id)}
                onPaneClick={() => { onSelect(null); setPalette(null); }}
                deleteKeyCode={null}
                fitView
                fitViewOptions={{ padding: 0.15 }}
                minZoom={0.15}
                proOptions={{ hideAttribution: true }}
            >
                <Background gap={24} color="hsl(var(--border))" />
                <Panel position="top-left">
                    <FloatingToolbar label="Add elements">
                        {ADD.map((item) => {
                            const style = ELEMENT_STYLE[item.kind];
                            return (
                                <ToolbarButton key={item.kind} title={`${item.title} (${item.key.toUpperCase()})`} aria-label={`Add ${style.label}`}
                                    disabled={!canEdit} onClick={() => add(item.kind)}>
                                    <style.icon className="size-3.5" aria-hidden /> {style.label}
                                </ToolbarButton>
                            );
                        })}
                    </FloatingToolbar>
                </Panel>
                <Panel position="bottom-left"><DiagramZoomControls /></Panel>
                <Panel position="bottom-right">
                    <FloatingToolbar label="Arrange">
                        <InferMenu canEdit={canEdit} empty={elements.length === 0} inferring={inferring} onInfer={onInfer} />
                        <ToolbarButton title="Auto-arrange (A)" disabled={!canEdit || elements.length === 0} onClick={rearrange}>
                            <LayoutGrid className="size-4" aria-hidden /> Arrange
                        </ToolbarButton>
                        {notes.length > 0 && <NotesButton notes={notes} />}
                    </FloatingToolbar>
                </Panel>
                {element && (
                    <InspectorPanel
                        element={element} setup={state.setup} board={board} candidates={candidates} canEdit={canEdit}
                        checks={checks.get(element.node) ?? NO_CHECKS} warnings={warnings} confirmedWarnings={confirmedWarnings}
                        onSecondary={onSecondary} onCheck={(check) => onCheck(check, element)}
                        onPatch={(patch) => void onEdit((current, b) => updateElement(current, b, element.node, patch)).catch(() => undefined)}
                        onSolved={(solved) => void onEdit((current) => setSolved(current, element.id, solved)).catch(() => undefined)}
                        onRemove={remove} onClose={() => onSelect(null)}
                    />
                )}
            </ReactFlow>
            {palette && (
                <ElementPalette
                    key={`${palette.kinds.join("+")}@${palette.screen.left},${palette.screen.top}`}
                    kinds={palette.kinds}
                    candidates={candidates}
                    board={board}
                    setup={state.setup}
                    context={palette.context}
                    className="absolute"
                    style={{ left: palette.screen.left, top: palette.screen.top }}
                    onPick={place}
                    onClose={() => setPalette(null)}
                />
            )}
            {elements.length === 0 && !palette && (
                <EmptyState canEdit={canEdit} inferring={inferring} onInfer={() => onInfer("replace")} onAdd={add} />
            )}
        </div>
    );
}

function InspectorPanel({ element, setup, board, candidates, canEdit, checks, warnings, confirmedWarnings, onSecondary, onCheck, onPatch, onSolved, onRemove, onClose }: {
    element: TreeElement;
    setup: TreeState["setup"];
    board: BoardIndex | null;
    candidates: Candidates;
    canEdit: boolean;
    checks: SignoffCheck[];
    warnings: SetupWarning[];
    confirmedWarnings: ConfirmedWarning[];
    onSecondary?: (link: WarningLink) => void;
    onCheck: (check: SignoffCheck) => void;
    onPatch: (patch: Parameters<typeof updateElement>[3]) => void;
    onSolved: (solved: boolean) => void;
    onRemove: () => void;
    onClose: () => void;
}) {
    const elementWarnings = warnings.filter((item) => warningHasNode(item, element.node));
    const elementConfirmed = confirmedWarnings.filter((item) => warningHasNode(item, element.node));
    return (
        // Keep clear of the bottom toolbar and scroll inside on short viewports.
        <Panel position="top-right" className="z-float flex max-h-[calc(100%-4.5rem)] flex-col">
            <ElementInspector
                key={element.node} element={element} setup={setup} board={board} candidates={candidates} canEdit={canEdit}
                checks={checks} warnings={elementWarnings} confirmedWarnings={elementConfirmed}
                onSecondary={onSecondary} onCheck={onCheck} onPatch={onPatch} onSolved={onSolved} onRemove={onRemove} onClose={onClose}
            />
        </Panel>
    );
}

function InferMenu({ canEdit, empty, inferring, onInfer }: {
    canEdit: boolean;
    empty: boolean;
    inferring: boolean;
    onInfer: (mode: "replace" | "add") => void;
}) {
    const icon = inferring ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />;
    if (empty) {
        return (
            <ToolbarButton title="Fill the canvas with the power tree inferred from the netlist (Shift+I)" disabled={!canEdit || inferring}
                onClick={() => onInfer("replace")}>
                {icon} Infer
            </ToolbarButton>
        );
    }
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <ToolbarButton title="Bring in the power tree inferred from the netlist" disabled={!canEdit || inferring}>
                    {icon} Infer
                </ToolbarButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem onSelect={() => onInfer("add")} title="Keeps your elements and values" className="justify-between">
                    Add missing <span className="text-xs text-muted-foreground">Shift+I</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onInfer("replace")} title="Discards currents and efficiencies you set" className="text-destructive focus:text-destructive">
                    Replace tree
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function NotesButton({ notes }: { notes: { code: string; message: string }[] }) {
    return (
        <Popover>
            <PopoverTrigger asChild>
                <ToolbarButton title="What the inference could not settle">
                    <Info className="size-4" aria-hidden /> {notes.length}
                </ToolbarButton>
            </PopoverTrigger>
            <PopoverContent align="end" className="max-h-80 w-96 overflow-auto text-xs">
                <p className="mb-2 text-sm font-semibold">Inference notes</p>
                <ul className="space-y-1.5">
                    {notes.map((note) => <li key={`${note.code}:${note.message}`}>{note.message}</li>)}
                </ul>
            </PopoverContent>
        </Popover>
    );
}

function EmptyState({ canEdit, inferring, onInfer, onAdd }: {
    canEdit: boolean;
    inferring: boolean;
    onInfer: () => void;
    onAdd: (kind: ElementKind) => void;
}) {
    return (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="pointer-events-auto w-[22rem] rounded-lg border bg-card p-5 text-center text-card-foreground shadow-sm">
                <p className="text-sm font-semibold">Build the board's power tree</p>
                <Button className="mt-4 w-full" disabled={!canEdit || inferring} onClick={onInfer}>
                    {inferring ? <Loader2 className="mr-2 size-4 animate-spin" aria-hidden /> : <Sparkles className="mr-2 size-4" aria-hidden />}
                    Start from the inferred power tree
                </Button>
                <p className="mt-4 text-xs text-muted-foreground">or add</p>
                <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                    {ADD.map((item) => (
                        <Button key={item.kind} variant="outline" size="sm" className="h-7 gap-1.5 px-2 text-xs" disabled={!canEdit} onClick={() => onAdd(item.kind)}>
                            <Plus className="size-3" aria-hidden /> {ELEMENT_STYLE[item.kind].label}
                            <kbd className="inline-flex h-5 min-w-[1.25rem] items-center justify-center border bg-muted px-1 font-sans text-[11px] font-medium text-muted-foreground">
                                {item.key.toUpperCase()}
                            </kbd>
                        </Button>
                    ))}
                </div>
            </div>
        </div>
    );
}
