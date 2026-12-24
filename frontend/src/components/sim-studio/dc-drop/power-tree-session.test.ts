import { beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "../api";
import type { SetupRecord, SimSetup } from "../types";
import { emptyLayout } from "./power-tree-model";
import { createSetup } from "./power-tree-session";

vi.mock("../api");

const setup = {
    rails: [{ id: "3v3", net: "main:+3V3", voltage_v: 3.3 }], terminals: [], sources: [], loads: [], converters: [], analyses: [{ id: "dc", kind: "dc-drop", rails: ["3v3"] }],
} as unknown as SimSetup;
const record = { setup_id: "s1", etag: '"1"', setup } as SetupRecord;
const notes = [{ message: "VCCRAM states no voltage." }];

describe("createSetup", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.mocked(api.draftSetup).mockResolvedValue(record);
        vi.mocked(api.readLayout).mockResolvedValue({ version: 1, positions: {}, pending: [], notes });
    });

    it("lays out the tree the server read from the netlist and keeps its notes", async () => {
        const made = await createSetup("p", "Full load", "inferred", "abc");
        expect(api.draftSetup).toHaveBeenCalledWith("p", "dc-drop", "Full load", { commit: "abc", seed: "inferred" });
        expect(api.replaceSetup).not.toHaveBeenCalled();
        expect(made.layout.notes).toEqual(notes);
        expect(made.layout.positions["rail:3v3"]).toBeDefined();
        expect(api.writeLayout).toHaveBeenCalledWith("p", "s1", made.layout);
    });

    it("leaves a blank setup alone", async () => {
        expect(await createSetup("p", "Mine", "blank")).toEqual({ record, layout: emptyLayout() });
        expect(api.writeLayout).not.toHaveBeenCalled();
    });
});
