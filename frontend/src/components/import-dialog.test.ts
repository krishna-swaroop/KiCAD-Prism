import { describe, expect, it } from "vitest";

import type { PrismJobStatus } from "@/lib/jobs";

import {
  analysisResultOf,
  importedProjectIdsOf,
  importReviewTitle,
  isAccessFailure,
  isProjectAlreadyImported,
  projectKeyOf,
  projectsPerDirectory,
  selectableProjectKeys,
  type DiscoveredProject,
} from "./import-dialog";

const project = (
  overrides: Partial<DiscoveredProject> & Pick<DiscoveredProject, "name">,
): DiscoveredProject => ({
  relative_path: ".",
  has_schematic: true,
  has_pcb: true,
  ...overrides,
});

describe("importReviewTitle", () => {
  it("reports an empty analysis instead of claiming multiple projects", () => {
    expect(importReviewTitle({ import_type: "type2", projects: [] })).toBe(
      "No Projects Detected",
    );
  });

  it("preserves the single and multiple project titles", () => {
    const power = project({ name: "Power" });
    expect(importReviewTitle({ import_type: "type1", projects: [power] })).toBe(
      "Single Project Detected",
    );
    expect(importReviewTitle({ import_type: "type2", projects: [power] })).toBe(
      "Multiple Projects Detected",
    );
  });
});

describe("selecting projects that share a directory", () => {
  // Two KiCad projects in a repository root both report "." as their location.
  // Selection used to be keyed on that, so ticking one ticked both and only one
  // of the two could ever be imported.
  const base = project({
    name: "base",
    project_key: ".::base.kicad_pro",
    project_file: "base.kicad_pro",
  });
  const top = project({
    name: "top",
    project_key: ".::top.kicad_pro",
    project_file: "top.kicad_pro",
  });

  it("offers both projects for import", () => {
    expect(selectableProjectKeys([base, top], new Set())).toEqual([
      ".::base.kicad_pro",
      ".::top.kicad_pro",
    ]);
  });

  it("marks only the imported one as done", () => {
    const imported = new Set([".::base.kicad_pro"]);
    const perDirectory = projectsPerDirectory([base, top]);
    expect(isProjectAlreadyImported(base, imported, perDirectory)).toBe(true);
    expect(isProjectAlreadyImported(top, imported, perDirectory)).toBe(false);
    expect(selectableProjectKeys([base, top], imported)).toEqual([
      ".::top.kicad_pro",
    ]);
  });
});

describe("projects registered before Prism recorded project files", () => {
  it("still counts as imported when it is alone in its directory", () => {
    const only = project({ name: "board", relative_path: "hardware/board" });
    const perDirectory = projectsPerDirectory([only]);
    expect(
      isProjectAlreadyImported(only, new Set(["hardware/board"]), perDirectory),
    ).toBe(true);
  });

  it("does not mark a sibling that shares its directory as imported", () => {
    const base = project({ name: "base", project_key: ".::base.kicad_pro" });
    const top = project({ name: "top", project_key: ".::top.kicad_pro" });
    const perDirectory = projectsPerDirectory([base, top]);
    expect(isProjectAlreadyImported(top, new Set(["."]), perDirectory)).toBe(false);
  });

  it("falls back to the directory when the backend sends no key", () => {
    const legacy = project({ name: "board", relative_path: "hardware/board" });
    expect(projectKeyOf(legacy)).toBe("hardware/board");
  });
});

describe("reading analyse and import jobs from the unified status", () => {
  const job = (partial: Partial<PrismJobStatus> & Pick<PrismJobStatus, "status">): PrismJobStatus => ({
    job_id: "job-1",
    kind: "project_import",
    stage: partial.status,
    message: "",
    percent: 0,
    ...partial,
  });

  it("finds the analysis in the result metadata", () => {
    const analysis = { import_type: "type1", projects: [], repo_name: "boards" };
    expect(analysisResultOf(job({ status: "completed", result_metadata: { result: analysis } }))).toEqual(analysis);
    expect(analysisResultOf(job({ status: "completed" }))).toBeUndefined();
  });

  it("lists the imported project ids", () => {
    expect(importedProjectIdsOf(job({ status: "completed", result_metadata: { project_ids: ["p1", "p2"] } })))
      .toEqual(["p1", "p2"]);
    expect(importedProjectIdsOf(job({ status: "completed" }))).toEqual([]);
  });

  it("offers the access fix only for a failed job with the git access code", () => {
    expect(isAccessFailure(job({ status: "failed", error_code: "git_access" }))).toBe(true);
    expect(isAccessFailure(job({ status: "failed", error_code: "handler_failed" }))).toBe(false);
    expect(isAccessFailure(job({ status: "cancelled", error_code: "git_access" }))).toBe(false);
  });
});
