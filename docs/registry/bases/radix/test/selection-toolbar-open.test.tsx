import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as BaseSelectionToolbar from "@/registry/bases/base/ui/selection-toolbar";
import * as RadixSelectionToolbar from "@/registry/bases/radix/ui/selection-toolbar";

const BASES = [
  { name: "radix", ui: RadixSelectionToolbar },
  { name: "base", ui: BaseSelectionToolbar },
] as const;

afterEach(() => {
  cleanup();
});

describe.each(BASES)("SelectionToolbar controlled open ($name)", ({ ui }) => {
  const { SelectionToolbar, SelectionToolbarItem } = ui;

  function renderToolbar(
    props: Partial<React.ComponentProps<typeof SelectionToolbar>>,
  ) {
    return (
      <SelectionToolbar {...props}>
        <SelectionToolbarItem aria-label="Bold">B</SelectionToolbarItem>
      </SelectionToolbar>
    );
  }

  it("stays open when the selection clears and reports the change", () => {
    const onOpenChange = vi.fn();
    render(renderToolbar({ open: true, onOpenChange }));

    act(() => {
      document.dispatchEvent(new Event("selectionchange"));
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("toolbar")).toBeInTheDocument();
  });

  it("follows the open prop without calling onOpenChange", () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(renderToolbar({ open: true, onOpenChange }));
    expect(screen.getByRole("toolbar")).toBeInTheDocument();

    rerender(renderToolbar({ open: false, onOpenChange }));
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();

    rerender(renderToolbar({ open: true, onOpenChange }));
    expect(screen.getByRole("toolbar")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
