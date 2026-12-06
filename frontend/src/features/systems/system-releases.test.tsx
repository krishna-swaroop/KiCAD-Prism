import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SystemReleases } from "./system-releases";

describe("system releases", () => {
  it("previews the shown revision's ICD in the app", () => {
    URL.createObjectURL = vi.fn(() => "blob:icd");
    URL.revokeObjectURL = vi.fn();
    const onDownload = vi.fn();
    const { rerender } = render(<SystemReleases revision={4} releases={[]} busy={new Set()} onDownload={onDownload}
      preview={null} onClosePreview={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Preview ICD" }));
    expect(onDownload).toHaveBeenCalledWith("pdf", null, true);
    rerender(<SystemReleases revision={4} releases={[]} busy={new Set()} onDownload={onDownload}
      preview={{ title: "Sys-ICD-rev4.pdf", pdf: new Blob(["%PDF"]) }} onClosePreview={() => {}} />);
    expect(screen.getByTitle("Sys-ICD-rev4.pdf")).toHaveAttribute("src", "blob:icd");
    rerender(<SystemReleases revision={4} releases={[]} busy={new Set()} onDownload={onDownload}
      preview={null} onClosePreview={() => {}} />);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:icd");
  });
});
