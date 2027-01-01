import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FolderNameDialog } from "./folder-name-dialog";

afterEach(cleanup);

const open = (props: Partial<Parameters<typeof FolderNameDialog>[0]> = {}) => {
  const onSubmit = vi.fn();
  render(
    <FolderNameDialog
      title="Rename Folder"
      description="Update folder name."
      submitLabel="Save"
      submittingLabel="Saving..."
      isSubmitting={false}
      onClose={vi.fn()}
      onSubmit={onSubmit}
      {...props}
    />,
  );
  return { input: screen.getByPlaceholderText<HTMLInputElement>("Folder name"), onSubmit };
};

describe("FolderNameDialog", () => {
  it("opens a rename with the caret after the name, not with the name selected", () => {
    const { input } = open({ initialName: "Alpha" });
    expect(document.activeElement).toBe(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([5, 5]);
  });

  it("sends the trimmed name on Enter, and nothing when it is blank", () => {
    const { input, onSubmit } = open();
    expect(document.activeElement).toBe(input);
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: " Radio " } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith("Radio");
  });
});
