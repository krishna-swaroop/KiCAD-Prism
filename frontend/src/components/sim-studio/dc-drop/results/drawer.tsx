import { lazy, Suspense } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import type { RunResult } from "../../run-overlay";
import type { SimRun, SimSetup } from "../../types";

import type { ProfilePoint } from "./board-pane";
import { leaf, viaId } from "./checks-model";
import { amps, density, percent, volts, watts } from "./format";
import { Row, Table } from "./result-table";
import type { Focus, ResultsModel } from "./results-model";

const DistributionPlot = lazy(() => import("./plots").then((module) => ({ default: module.DistributionPlot })));
const MeshPlot = lazy(() => import("./plots").then((module) => ({ default: module.MeshPlot })));
const ProfilePlot = lazy(() => import("./plots").then((module) => ({ default: module.ProfilePlot })));
const PowerFlow = lazy(() => import("./power-flow").then((module) => ({ default: module.PowerFlow })));

export type DrawerTab = "rails" | "converters" | "flow" | "vias" | "profile" | "distribution" | "mesh";

const TITLES: Record<DrawerTab, string> = {
    rails: "Rails", converters: "Converters", flow: "Power flow", vias: "Vias", profile: "A to B", distribution: "Current density", mesh: "Mesh",
};

type Props = {
    projectId: string;
    run: SimRun;
    result: RunResult;
    model: ResultsModel;
    tab: DrawerTab;
    /** Collapsed, only the tab strip shows; a tab click opens the drawer on it. */
    open: boolean;
    onTab: (tab: DrawerTab) => void;
    onOpen: (open: boolean) => void;
    net: string | null;
    quantity: string;
    profilePoints: [ProfilePoint, ProfilePoint] | null;
    onFocus: (focus: Focus) => void;
    setup: SimSetup;
    /** The hot spot or via marked on the board. */
    mark: string | null;
    onMark: (id: string) => void;
};

/** The tabs a result has something for, in reading order. */
export const drawerTabs = (model: ResultsModel): DrawerTab[] => (Object.keys(TITLES) as DrawerTab[])
    .filter((tab) => (tab !== "converters" && tab !== "flow") || model.converters.length > 0);

/**
 * What is wider than the panel beside the board: tables of the whole run and
 * its plots. It collapses to its tab strip: a tab opens it on that tab, the
 * open tab (or the chevron) closes it again.
 */
export function Drawer({ projectId, run, result, model, tab, open, onTab, onOpen, net, quantity, profilePoints, onFocus, setup, mark, onMark }: Props) {
    const tabs = drawerTabs(model);
    const shown = tabs.includes(tab) ? tab : tabs[0];
    const pick = (item: DrawerTab) => {
        if (open && item === shown) {
            onOpen(false);
            return;
        }
        onTab(item);
        onOpen(true);
    };
    const of = { projectId, run, result, net };
    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className={cn("flex items-center px-2", open && "border-b")}>
                <Tabs value={open ? shown : ""} className="min-w-0 flex-1">
                    <TabsList variant="line">
                        {tabs.map((item) => (
                            <TabsTrigger key={item} value={item} onClick={() => pick(item)}
                                className="data-[state=active]:text-primary dark:data-[state=active]:text-primary after:!bg-primary data-[state=active]:font-semibold"
                                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); pick(item); } }}>
                                {TITLES[item]}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </Tabs>
                <Button variant="ghost" size="icon" className="size-7 shrink-0" aria-label={open ? "Collapse the analysis drawer" : "Expand the analysis drawer"}
                    aria-expanded={open} title={open ? "Collapse" : "Expand"} onClick={() => onOpen(!open)}>
                    {open ? <ChevronDown aria-hidden /> : <ChevronUp aria-hidden />}
                </Button>
            </div>
            {open && (
                <div className="min-h-0 flex-1 overflow-auto">
                    <Suspense fallback={null}>
                        {shown === "rails" && <RailsTab model={model} onFocus={onFocus} />}
                        {shown === "converters" && <ConvertersTab model={model} onFocus={onFocus} />}
                        {shown === "flow" && <PowerFlow model={model} onFocus={onFocus} />}
                        {shown === "vias" && <ViasTab model={model} mark={mark} onMark={onMark} />}
                        {shown === "profile" && <ProfilePlot {...of} quantity={quantity} points={profilePoints} />}
                        {shown === "distribution" && <DistributionPlot key={net} {...of} limit={setup.limits?.current_density_a_per_mm2} />}
                        {shown === "mesh" && <MeshPlot realization={result.realization} />}
                    </Suspense>
                </div>
            )}
        </div>
    );
}

const Net = ({ children }: { children: string }) => <span className="font-mono">{children}</span>;

function RailsTab({ model, onFocus }: { model: ResultsModel; onFocus: (focus: Focus) => void }) {
    return (
        <Table head={["Rail", "Voltage", "Current", "Copper loss", "Peak density", "Largest drop", "At", "Limit"]}>
            {model.rails.map((rail) => (
                <Row key={rail.id} onClick={() => onFocus({ net: rail.net })}
                    cells={[<Net>{rail.net}</Net>, `${rail.voltageV} V`, amps(rail.currentA), watts(rail.copperLossW), density(rail.maxJ),
                        <span className={rail.worst?.verdict === "fail" ? "font-medium text-destructive" : undefined}>{volts(rail.worst?.dropV)}</span>, <Net>{rail.worst?.part ?? "–"}</Net>, volts(rail.worst?.limitV)]} />
            ))}
            {model.returns.map((item) => (
                <Row key={item.net} onClick={() => onFocus({ net: item.net })} cells={[<Net>{item.net}</Net>, "Return", "–", watts(item.copperLossW), density(item.maxJ), "–", "–", "–"]} />
            ))}
        </Table>
    );
}

function ConvertersTab({ model, onFocus }: { model: ResultsModel; onFocus: (focus: Focus) => void }) {
    const net = (id?: string) => model.rails.find((rail) => rail.id === id)?.net ?? id ?? "–";
    return (
        <Table head={["Converter", "From", "To", "Input", "Output", "Efficiency", "Loss"]}>
            {model.converters.map((c) => (
                <Row key={c.id} onClick={() => onFocus({ component: c.component })}
                    cells={[<Net>{c.component ?? c.id}</Net>, <Net>{net(c.inRail)}</Net>, <Net>{net(c.outRail)}</Net>, `${volts(c.inV)}, ${amps(c.inA)}`, `${volts(c.outV)}, ${amps(c.outA)}`, percent(c.efficiency),
                        c.converged ? watts(c.lossW) : <span className="text-warning">{watts(c.lossW)}, not settled</span>]} />
            ))}
        </Table>
    );
}

function ViasTab({ model: { checks }, mark, onMark }: { model: ResultsModel; mark: string | null; onMark: (id: string) => void }) {
    if (!checks.vias.length) return <p className="p-4 text-sm text-muted-foreground">No via currents</p>;
    return (
        <Table head={["Via", "Net", "Current", "Limit", "Against its neighbours"]}>
            {checks.vias.map((via) => (
                <Row key={via.operation_index} selected={mark === viaId(via.operation_index)} onClick={() => onMark(viaId(via.operation_index))}
                    cells={[`#${via.operation_index}`, <Net>{leaf(via.net)}</Net>, <span className={via.verdict === "fail" ? "font-medium text-destructive" : undefined}>{amps(via.current_a)}</span>,
                        amps(via.limit_a), via.crowding === undefined ? "–" : `${via.crowding.toFixed(1)} ×`]} />
            ))}
        </Table>
    );
}
