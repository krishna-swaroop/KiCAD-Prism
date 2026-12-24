import { watts } from "../dc-drop/results/results-model";
import { Bar } from "../suite/bar";
import { celsius } from "../suite/quantities";
import type { ThermalSummary } from "../suite/summaries";
import type { SimSetup } from "../types";

import { heatShares, sinkName } from "./thermal-model";

export const kelvin = (value: number) => `${value.toFixed(Math.abs(value) < 10 ? 1 : 0).replace("-", "\u2212")} K`;

/** What raises one part above ambient: its own heat, its neighbours', the copper's. */
export function HeatedBy({ summary, component, onSelect }: { summary: ThermalSummary; component: string; onSelect: (component: string) => void }) {
    const heated = heatShares(summary, component);
    if (!heated?.shares.length) return null;
    const most = Math.max(...heated.shares.map((item) => Math.abs(item.riseK)));
    return (
        <ul className="space-y-0.5 border-t border-border/60 pt-2" aria-label="Heated by">
            <li className="flex pb-0.5 text-muted-foreground"><span className="flex-1">Heated by</span><span className="tabular-nums">{kelvin(heated.riseK)} above ambient</span></li>
            {heated.shares.map((item) => {
                const other = item.component && item.component !== component ? item.component : null;
                return (
                    <li key={item.name} className="grid grid-cols-[minmax(0,1fr)_6rem_3.5rem] items-center gap-2 tabular-nums" title={item.kPerW === undefined ? undefined : `${Number(item.kPerW.toPrecision(3))} K/W`}>
                        {other
                            ? <button type="button" onClick={() => onSelect(other)} className="truncate text-left font-mono hover:text-primary hover:underline">{item.name}</button>
                            : <span className="truncate">{item.name}</span>}
                        <Bar share={Math.abs(item.riseK) / most} tone={item.component === component ? "plain" : "quiet"} />
                        <span className="text-right">{kelvin(item.riseK)}</span>
                    </li>
                );
            })}
        </ul>
    );
}

/** Where the board's heat goes: to the air, by radiation, and out through each mount and heatsink. */
export function HeatOut({ summary, setup }: { summary: ThermalSummary; setup: SimSetup | null }) {
    const { energy_balance: energy, sinks = [] } = summary;
    const rows: [string, number, string][] = [
        ["Air", energy.convection_w, ""], ["Radiation", energy.radiation_w, ""],
        ...sinks.map((sink): [string, number, string] => [sinkName(sink, setup), sink.heat_w, `Held at ${celsius(sink.temperature_c)}, touches ${celsius(sink.contact_max_c)}`]),
    ];
    return (
        <section className="space-y-1.5">
            <h3 className="flex font-semibold"><span className="flex-1">Heat leaves by</span><span className="font-normal tabular-nums text-muted-foreground">{watts(energy.losses_w)}</span></h3>
            <dl className="space-y-1">
                {rows.map(([name, heat, title]) => (
                    <div key={name} className="flex gap-2 tabular-nums" title={title || undefined}><dt className="flex-1 truncate">{name}</dt><dd>{watts(heat).replace("-", "\u2212")}</dd></div>
                ))}
            </dl>
        </section>
    );
}
