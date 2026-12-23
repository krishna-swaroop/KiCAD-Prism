import { FindingList, RunNotes } from "../../suite/finding-list";
import { factsBehind, gapsFor, loadNodes } from "../../suite/gaps";
import type { ShownFinding } from "../../suite/quantities";
import type { DcChecks, ResultWarning } from "../../suite/summaries";
import { MissingLinks, VerdictBadge } from "../../suite/verdict";
import type { MissingFact, SetupReadiness, SimSetup } from "../../types";

import { orderedLoads, partOfLoad } from "./checks-model";
import { volts } from "./results-model";
import type { Focus } from "./side-panel";

/** The answer first: each load's drop against its limit, then what was found. */
export function ChecksPanel({ checks, warnings, setup, report, onFact, onFocus, onShow }: {
    checks: DcChecks;
    warnings?: ResultWarning[];
    /** The setup the run froze. */
    setup: SimSetup;
    report: SetupReadiness | null;
    onFact: (fact: MissingFact) => void;
    onFocus: (focus: Focus) => void;
    onShow: (finding: ShownFinding) => void;
}) {
    const net = (rail: string) => setup.rails.find((item) => item.id === rail)?.net.split(":").pop() ?? rail;
    return (
        <div className="h-full space-y-4 overflow-y-auto p-1 text-xs">
            <table className="w-full tabular-nums">
                <thead className="text-muted-foreground">
                    <tr><th className="px-1 py-1 text-left font-normal">Load</th><th className="px-1 text-right font-normal">Drop</th><th className="px-1 text-right font-normal">Limit</th>
                        <th className="px-1 text-left font-normal">Worst pin</th><th className="px-1 text-right font-normal">Verdict</th></tr>
                </thead>
                <tbody>
                    {orderedLoads(checks.loads).map((item) => {
                        const part = partOfLoad(setup, item.load);
                        const gaps = item.verdict === "unjudged" ? gapsFor(report, "dc-drop", loadNodes(setup, { id: item.load, part, rail: item.rail })) : [];
                        return (
                            <tr key={item.load} className="border-t align-top">
                                <td className="px-1 py-1.5">
                                    <button type="button" title="Show on the board" onClick={() => onFocus({ component: part, net: part ? undefined : net(item.rail) })} className="font-mono text-primary underline-offset-2 hover:underline">{part ?? item.load}</button>
                                    <div className="font-mono text-muted-foreground">{net(item.rail)}</div>
                                </td>
                                <td className="px-1 py-1.5 text-right">{volts(item.drop_v)}</td>
                                <td className="px-1 py-1.5 text-right text-muted-foreground">{item.limit_drop_v !== undefined ? volts(item.limit_drop_v) : item.min_v !== undefined ? `≥ ${volts(item.min_v)}` : "–"}</td>
                                <td className="px-1 py-1.5 font-mono">{item.worst_pin?.split(":").pop() ?? "–"}</td>
                                <td className="px-1 py-1.5 text-right"><VerdictBadge verdict={item.verdict} /><MissingLinks facts={gaps} onFact={onFact} /></td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            <section className="space-y-1.5">
                <h3 className="px-1 font-semibold">Findings</h3>
                <FindingList findings={checks.findings} onShow={onShow} onFact={onFact} factsOf={(finding) => factsBehind(report, "dc-drop", finding)} />
            </section>
            <div className="px-1"><RunNotes warnings={warnings} /></div>
        </div>
    );
}
