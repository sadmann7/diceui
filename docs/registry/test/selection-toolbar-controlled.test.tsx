import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import * as BaseSelectionToolbar from "@/registry/bases/base/ui/selection-toolbar";
import * as RadixSelectionToolbar from "@/registry/bases/radix/ui/selection-toolbar";
import * as UiSdkSelectionToolbar from "@/registry/bases/ui-sdk/ui/selection-toolbar";

describe.each([
  ["radix", RadixSelectionToolbar],
  ["base", BaseSelectionToolbar],
  ["ui-sdk", UiSdkSelectionToolbar],
])(
  "SelectionToolbar (%s) controlled",
  (_, { SelectionToolbar, SelectionToolbarItem }) => {
    function renderToolbar(open: boolean, onOpenChange = vi.fn()) {
      function getToolbar(nextOpen: boolean) {
        return (
          <SelectionToolbar open={nextOpen} onOpenChange={onOpenChange}>
            <SelectionToolbarItem aria-label="Bold">B</SelectionToolbarItem>
          </SelectionToolbar>
        );
      }
      const result = render(getToolbar(open));
      return {
        onOpenChange,
        rerender: (nextOpen: boolean) => result.rerender(getToolbar(nextOpen)),
      };
    }

    test("stays open when the parent rejects closing", () => {
      const { onOpenChange } = renderToolbar(true);

      fireEvent.keyDown(document, { key: "Escape" });

      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
      expect(screen.getByRole("toolbar")).toBeInTheDocument();
    });

    test("asks to open once while the parent keeps it closed", async () => {
      const onOpenChange = vi.fn();
      vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
        setTimeout(() => callback(performance.now()), 0),
      );
      let top = 10;
      Range.prototype.getBoundingClientRect = () =>
        DOMRect.fromRect({ x: 0, y: top, width: 40, height: 16 });
      render(
        <>
          <p>Some selectable text</p>
          <SelectionToolbar open={false} onOpenChange={onOpenChange}>
            <SelectionToolbarItem aria-label="Bold">B</SelectionToolbarItem>
          </SelectionToolbar>
        </>,
      );
      window
        .getSelection()
        ?.selectAllChildren(screen.getByText("Some selectable text"));

      for (const nextTop of [10, 20, 30]) {
        top = nextTop;
        fireEvent.mouseUp(document);
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
      }

      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    test("asks to open again after the parent closes it", async () => {
      const onOpenChange = vi.fn();
      vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
        setTimeout(() => callback(performance.now()), 0),
      );
      let top = 10;
      Range.prototype.getBoundingClientRect = () =>
        DOMRect.fromRect({ x: 0, y: top, width: 40, height: 16 });
      function getToolbar(open: boolean) {
        return (
          <>
            <p>Some selectable text</p>
            <SelectionToolbar open={open} onOpenChange={onOpenChange}>
              <SelectionToolbarItem aria-label="Bold">B</SelectionToolbarItem>
            </SelectionToolbar>
          </>
        );
      }
      const { rerender } = render(getToolbar(false));
      window
        .getSelection()
        ?.selectAllChildren(screen.getByText("Some selectable text"));

      fireEvent.mouseUp(document);
      await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
      rerender(getToolbar(true));
      rerender(getToolbar(false));
      top = 20;
      fireEvent.mouseUp(document);
      await act(() => new Promise((resolve) => setTimeout(resolve, 20)));

      expect(onOpenChange.mock.calls).toEqual([[true], [true]]);
      vi.unstubAllGlobals();
    });

    test("moves focus in on Alt+F10 and back on Escape", () => {
      render(
        <>
          <input aria-label="Editor" />
          <SelectionToolbar open>
            <SelectionToolbarItem aria-label="Bold">B</SelectionToolbarItem>
          </SelectionToolbar>
        </>,
      );
      const editor = screen.getByRole("textbox", { name: "Editor" });
      editor.focus();

      fireEvent.keyDown(editor, { key: "F10", altKey: true });
      expect(screen.getByRole("button", { name: "Bold" })).toHaveFocus();

      fireEvent.keyDown(screen.getByRole("button", { name: "Bold" }), {
        key: "Escape",
      });
      expect(editor).toHaveFocus();
    });

    test("doesn't call onOpenChange when the open prop changes", () => {
      const { onOpenChange, rerender } = renderToolbar(false);

      rerender(true);

      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.getByRole("toolbar")).toBeInTheDocument();
    });
  },
);
