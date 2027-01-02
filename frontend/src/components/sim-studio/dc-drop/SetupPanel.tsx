import { useRef } from "react";

import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";

import { SignoffPanel, type SignoffPanelProps } from "../signoff/SignoffPanel";
import type { MissingFact, SetupIssue, SetupReadiness, SetupWarning, SimSetup } from "../types";

import { BoardPanel } from "./BoardPanel";
import { useFactJump, useFacts } from "./fact-context";
import { MissingPanel } from "./MissingPanel";
import { SetupSettingsPane } from "./SetupSettingsPane";

export type SetupPanelTab = "signoff" | "missing" | "board" | "settings";

/** Beside the power tree: its verdict, what it lacks, the facts of the whole board, and the run's settings. */
export function SetupPanel({ tab, onTab, setup, canEdit, readiness, stale, onOpen, onAccept, onIssue, onWarning, onChange, signoff }: {
    tab: SetupPanelTab;
    onTab: (tab: SetupPanelTab) => void;
    setup: SimSetup;
    canEdit: boolean;
    readiness: { report: SetupReadiness | null; error: string | null; retry: () => void };
    /** The report is of an older revision. */
    stale: boolean;
    onOpen: (fact: MissingFact) => void;
    onAccept: (fact: MissingFact) => void;
    onIssue: (issue: SetupIssue) => void;
    onWarning: (warning: SetupWarning) => void;
    onChange: (setup: SimSetup) => void;
    signoff: SignoffPanelProps;
}) {
    const container = useRef<HTMLDivElement>(null);
    useFactJump(container, useFacts().focus);
    const count = (readiness.report?.missing.length ?? 0) + (readiness.report?.warnings?.length ?? 0) + (readiness.report?.overloads?.length ?? 0);
    return (
        <div ref={container} className="h-full min-h-0">
        <Tabs value={tab} onValueChange={(value) => onTab(value as SetupPanelTab)} className="flex h-full min-h-0 flex-col gap-0 bg-background">
            <div className="flex h-11 shrink-0 items-center border-b px-2">
                <StudioTabsList>
                    <StudioTabsTrigger value="signoff">Sign-off</StudioTabsTrigger>
                    <StudioTabsTrigger value="missing">Missing{count > 0 && <span className="tabular-nums">{count}</span>}</StudioTabsTrigger>
                    <StudioTabsTrigger value="board">Board</StudioTabsTrigger>
                    <StudioTabsTrigger value="settings">Settings</StudioTabsTrigger>
                </StudioTabsList>
            </div>
            <TabsContent value="signoff" className="flex min-h-0 flex-1 flex-col"><SignoffPanel {...signoff} /></TabsContent>
            <TabsContent value="missing" className="flex min-h-0 flex-1 flex-col">
                <MissingPanel report={readiness.report} error={readiness.error} stale={stale} onRetry={readiness.retry}
                    onOpen={onOpen} onAccept={onAccept} onIssue={onIssue} onWarning={onWarning} />
            </TabsContent>
            <TabsContent value="board" className="themed-scrollbar min-h-0 flex-1 overflow-y-auto"><BoardPanel /></TabsContent>
            <TabsContent value="settings" className="min-h-0 flex-1">
                <SetupSettingsPane setup={setup} canEdit={canEdit} onChange={onChange} />
            </TabsContent>
        </Tabs>
        </div>
    );
}
