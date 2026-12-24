import type { DcDropAnalysis, SimSetup } from "../types";

/** The setup's DC drop analysis: the tree's own. Those derived from the tree sit beside it. */
export function dcAnalysis(setup: SimSetup): DcDropAnalysis | undefined {
    return setup.analyses.find((item): item is DcDropAnalysis => item.kind === "dc-drop");
}

/** The DC drop analysis of a setup being edited, added when it has none. */
export function editDcAnalysis(setup: SimSetup): DcDropAnalysis {
    const found = dcAnalysis(setup);
    if (found) return found;
    const added: DcDropAnalysis = { id: "dc", kind: "dc-drop", rails: [] };
    setup.analyses.unshift(added);
    return added;
}

/** The DC drop analysis's settings, by section (`mesh`, `terminals`, ...). */
export type Settings = Record<string, Record<string, unknown> | undefined>;

export function settingsOf(setup: SimSetup): Settings {
    return (dcAnalysis(setup)?.settings ?? {}) as Settings;
}

/** The setup with one setting set (`undefined` restores the engine default). */
export function withSetting(setup: SimSetup, section: string, key: string, value: unknown): SimSetup {
    const next = structuredClone(setup);
    const analysis = editDcAnalysis(next);
    const settings = { ...(analysis.settings ?? {}) } as Settings;
    const group = { ...(settings[section] ?? {}) };
    if (value === undefined) delete group[key];
    else group[key] = value;
    if (Object.keys(group).length) settings[section] = group;
    else delete settings[section];
    analysis.settings = settings;
    return next;
}
