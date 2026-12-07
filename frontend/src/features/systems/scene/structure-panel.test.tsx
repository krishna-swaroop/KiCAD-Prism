import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { StructurePanel } from "./structure-panel";

describe("StructurePanel", () => {
  it("toggles ghost opacity on attached reference structures and surfaces BVH clashes", () => {
    const onUpdate = vi.fn();
    const onSelectClash = vi.fn();
    render(
      <StructurePanel
        structures={[{
          id: "s1",
          name: "sat-chassis.glb",
          url: "blob:test",
          opacity: 1,
          visible: true,
          scaleToMm: 1000,
          offsetMm: [0, 0, 0],
        }]}
        mechanicalOpacity={1}
        hasMechanicalBodies={false}
        clashes={[{
          harness: "h1",
          bundle: "b2",
          occurrence: "@structure/s1",
          atMm: [40, 20, 5],
          penetrationMm: 1.4,
        }]}
        onAttachFile={() => {}}
        onUpdateStructure={onUpdate}
        onRemoveStructure={() => {}}
        onMechanicalOpacityChange={() => {}}
        onSelectClash={onSelectClash}
        onClose={() => {}}
      />,
    );

    expect(screen.getByText("sat-chassis.glb")).toBeInTheDocument();
    expect(screen.getByText("1 detected")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ghost sat-chassis.glb" }));
    expect(onUpdate).toHaveBeenCalledWith("s1", { opacity: 0.25, visible: true });

    fireEvent.click(screen.getByRole("button", { name: /h1\/b2/ }));
    expect(onSelectClash).toHaveBeenCalledWith("h1", "b2");
  });
});
