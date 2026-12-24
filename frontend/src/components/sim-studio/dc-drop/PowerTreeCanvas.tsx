import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Background, BaseEdge, MarkerType, Panel, ReactFlow, ReactFlowProvider, useReactFlow,
    type Edge, type EdgeProps, type FinalConnectionState, type Node, type NodeChange,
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
import { cn } from "@/lib/utils";

import type { SignoffCheck } from "../signoff/signoff-model";
import { useLatest } from "../use-latest";

import type { BoardIndex } from "./board-index";
import { netLeaf } from "./board-index";
import type { Candidates, Pick, PickContext } from "./candidates";
import { ElementInspector } from "./ElementInspector";
import { ElementPalette } from "./element-palette";
import {
    NODE_WIDTH, addPicked, autoArrange, connect, parseNode, removeElement, setSolved, treeOf, updateElement,
    type ElementKind, type Point, type TreeElement, type TreeState,
} from "./power-tree-model";
import { EDGE_STROKE, ELEMENT_STYLE, NODE_TYPES, type ElementNodeData } from "./power-tree-nodes";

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
    /** Per element, its sign-off checks. */
    checks: Map<string, SignoffCheck[]>;
    onCheck: (check: SignoffCheck, element: TreeElement) => void;
};

const NO_CHECKS: SignoffCheck[] = [];

const ADD: { kind: ElementKind; key: string; title: string }[] = [
    { kind: "source", key: "s", title: "Add an input supply: a connector that feeds a rail" },
    { kind: "rail", key: "r", title: "Add a rail: a power net and its voltage" },
    { kind: "converter", key: "c", title: "Add a converter: a switching or linear regulator between two rails" },
    { kind: "load", key: "l", title: "Add a load: a part drawing current from a rail" },
];

/** A wire that runs along the gap above its target's row. */
function AboveEdge({ sourceX, sourceY, targetX, targetY, data, style, markerEnd }: EdgeProps) {
    const y = data?.above as number;
    return <BaseEdge path={`M ${sourceX} ${sourceY} H ${sourceX + 35} V ${y} H ${targetX - 15} V ${targetY} H ${targetX}`} style={style} markerEnd={markerEnd} />;
}
const EDGE_TYPES = { above: AboveEdge };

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

function Canvas({ state, board, candidates, canEdit, active, selected, onSelect, onEdit, onInfer, inferring, focus, gaps, checks, onCheck }: Props) {
    const flow = useReactFlow();
    const wrapper = useRef<HTMLDivElement>(null);
    const { elements, edges } = useMemo(() => treeOf(state), [state]);
    const fallback = useMemo(() => autoArrange(state).layout.positions, [state]);
    const [dragging, setDragging] = useState<Record<string, Point>>({});
    // The canvas is controlled, so React Flow's measured sizes must be fed
    // back into every node it is given, or it keeps rebuilt nodes hidden.
    const [measured, setMeasured] = useState<Record<string, { width: number; height: number }>>({});

    const railLabel = useMemo(() => {
        const labels = new Map(state.setup.rails.map((rail) => [rail.id, `${netLeaf(rail.net.slice(rail.net.indexOf(":") + 1))}`]));
        return (id?: string) => (id ? labels.get(id) ?? id : "?");
    }, [state.setup.rails]);

    const latestCheck = useLatest(onCheck);
    const openCheck = useCallback((check: SignoffCheck, element: TreeElement) => latestCheck.current(check, element), [latestCheck]);

    const nodes: Node[] = useMemo(() => elements.map((element) => ({
        id: element.node,
        type: element.kind,
        position: dragging[element.node] ?? state.layout.positions[element.node] ?? fallback[element.node] ?? { x: 0, y: 0 },
        data: { element, railLabel, gaps: gaps.get(element.node) ?? 0, checks: checks.get(element.node) ?? NO_CHECKS, onCheck: openCheck } satisfies ElementNodeData,
        selected: element.node === selected,
        draggable: canEdit,
        ...(measured[element.node] ? { measured: measured[element.node] } : {}),
    })), [elements, dragging, state.layout.positions, fallback, railLabel, gaps, checks, openCheck, selected, canEdit, measured]);

    const flowEdges: Edge[] = useMemo(() => edges.map((edge) => {
        const lit = selected !== null && (edge.source === selected || edge.target === selected);
        const color = lit ? "hsl(var(--primary))" : EDGE_STROKE;
        const place = (node: string) => dragging[node] ?? state.layout.positions[node] ?? fallback[node];
        const [from, to] = [place(edge.source), place(edge.target)];
        // Past the first column of a rail's loads the wire runs above the row, not behind the cards in front.
        const above = from && to && edge.target.startsWith("load:") && to.x - from.x > NODE_WIDTH * 2 ? to.y - 9 : undefined;
        return {
            id: edge.id, source: edge.source, target: edge.target, type: above === undefined ? "smoothstep" : "above", data: { above },
            style: { stroke: color, strokeWidth: lit ? 2 : 1.5 },
            markerEnd: { type: MarkerType.ArrowClosed, color, width: 14, height: 14 },
        };
    }), [edges, selected, dragging, state.layout.positions, fallback]);

    useEffect(() => {
        if (!focus?.nodes.length) return;
        void flow.fitView({ nodes: focus.nodes.map((id) => ({ id })), padding: 0.6, maxZoom: 1.4, duration: 300 });
    }, [focus, flow]);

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
            const placed = addPicked(current, b, pick, at);
            if (!open.from) return placed;
            // Dragged off an output: wire the new rail to it, when the rail could be committed.
            try {
                return connect(placed.state, b, open.from, placed.node);
            } catch {
                return placed;
            }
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
    const arrange = () => {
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
        { combo: "a", handler: arrange },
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
        void onEdit((current) => ({ ...current, layout: { ...current.layout, positions: { ...fallback, ...current.layout.positions, ...positions } } }))
            .finally(() => setDragging({}));
    };

    const element = elements.find((item) => item.node === selected) ?? null;
    const notes = state.layout.notes ?? [];

    return (
        <div ref={wrapper} className="theme-light relative h-full min-h-0 bg-background" data-testid="power-tree-canvas">
            <ReactFlow
                nodes={nodes}
                edges={flowEdges}
                nodeTypes={NODE_TYPES}
                edgeTypes={EDGE_TYPES}
                colorMode="light"
                nodesConnectable={canEdit}
                elementsSelectable
                onNodesChange={onNodesChange}
                onNodeDragStop={onNodeDragStop}
                onConnectEnd={onConnectEnd}
                onConnect={(connection) => {
                    if (!connection.source || !connection.target) return;
                    void onEdit((current, b) => connect(current, b, connection.source, connection.target)).catch(() => undefined);
                }}
                onNodeClick={(_event, node) => onSelect(node.id)}
                onPaneClick={() => { onSelect(null); setPalette(null); }}
                deleteKeyCode={null}
                fitView
                fitViewOptions={{ padding: 0.15 }}
                minZoom={0.15}
                proOptions={{ hideAttribution: true }}
            >
                <Background gap={16} />
                <Panel position="top-left">
                    <FloatingToolbar label="Add elements">
                        {ADD.map((item) => {
                            const style = ELEMENT_STYLE[item.kind];
                            return (
                                <ToolbarButton key={item.kind} title={`${item.title} (${item.key.toUpperCase()})`} aria-label={`Add ${style.label}`}
                                    disabled={!canEdit} onClick={() => add(item.kind)}>
                                    <style.icon className={cn("size-3.5", style.text)} aria-hidden /> {style.label}
                                </ToolbarButton>
                            );
                        })}
                    </FloatingToolbar>
                </Panel>
                <Panel position="bottom-left"><DiagramZoomControls /></Panel>
                <Panel position="bottom-right">
                    <FloatingToolbar label="Arrange">
                        <InferMenu canEdit={canEdit} empty={elements.length === 0} inferring={inferring} onInfer={onInfer} />
                        <ToolbarButton title="Auto-arrange (A)" disabled={!canEdit || elements.length === 0} onClick={arrange}>
                            <LayoutGrid className="size-4" aria-hidden /> Arrange
                        </ToolbarButton>
                        {notes.length > 0 && <NotesButton notes={notes} />}
                    </FloatingToolbar>
                </Panel>
                {element && (
                    // Short of the toolbar at the bottom.
                    <Panel position="top-right" className="flex max-h-[calc(100%-5.5rem)] flex-col">
                        <ElementInspector
                            key={element.node}
                            element={element}
                            setup={state.setup}
                            board={board}
                            candidates={candidates}
                            canEdit={canEdit}
                            onPatch={(patch) => void onEdit((current, b) => updateElement(current, b, element.node, patch))
                                .catch(() => undefined)}
                            onSolved={(solved) => void onEdit((current) => setSolved(current, element.id, solved)).catch(() => undefined)}
                            onRemove={remove}
                            onClose={() => onSelect(null)}
                        />
                    </Panel>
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
