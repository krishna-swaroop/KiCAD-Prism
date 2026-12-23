import { render } from "@testing-library/react";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";

import { Kept, useShown } from "./kept";

describe("Kept", () => {
  it("makes a view when first shown, and hides it unchanged from then on", () => {
    const made = vi.fn();
    const gone = vi.fn();
    const View = ({ text }: { text: string }) => {
      useEffect(() => { made(); return gone; }, []);
      return <p>{`${text} ${useShown()}`}</p>;
    };
    const at = (shown: boolean, text: string) => <Kept shown={shown}>{() => <View text={text} />}</Kept>;
    const { container, rerender, unmount } = render(at(false, "a"));
    expect(container.innerHTML).toBe("");
    rerender(at(true, "b"));
    expect(container.textContent).toBe("b true");
    rerender(at(false, "c"));
    expect(container.textContent).toBe("b false");
    expect(container.firstElementChild?.classList.contains("invisible")).toBe(true);
    rerender(at(true, "d"));
    expect(container.textContent).toBe("d true");
    expect(made).toHaveBeenCalledTimes(1);
    expect(gone).not.toHaveBeenCalled();
    unmount();
    expect(gone).toHaveBeenCalledTimes(1);
  });
});
