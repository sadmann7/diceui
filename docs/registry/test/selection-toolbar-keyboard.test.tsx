import "@testing-library/jest-dom/vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";

import * as BaseSelectionToolbar from "@/registry/bases/base/ui/selection-toolbar";
import * as RadixSelectionToolbar from "@/registry/bases/radix/ui/selection-toolbar";
import * as UiSdkSelectionToolbar from "@/registry/bases/ui-sdk/ui/selection-toolbar";

describe.each([
  ["radix", RadixSelectionToolbar],
  ["base", BaseSelectionToolbar],
  ["ui-sdk", UiSdkSelectionToolbar],
])(
  "SelectionToolbar (%s) keyboard",
  (_, { SelectionToolbar, SelectionToolbarItem }) => {
    function getToolbar({ loop = true, disabled = ["Link"] } = {}) {
      return (
        <>
          <button>Before</button>
          <SelectionToolbar open loop={loop}>
            {["Bold", "Italic", "Link", "Copy"].map((name) => (
              <SelectionToolbarItem
                key={name}
                disabled={disabled.includes(name)}
              >
                {name}
              </SelectionToolbarItem>
            ))}
          </SelectionToolbar>
        </>
      );
    }

    function getTabStops() {
      return within(screen.getByRole("toolbar", { hidden: true }))
        .getAllByRole("button", { hidden: true })
        .filter((item) => item.tabIndex === 0)
        .map((item) => item.textContent);
    }

    test("arrows skip disabled items and wrap", async () => {
      const user = userEvent.setup();
      render(getToolbar());

      act(() => screen.getByText("Bold").focus());
      expect(screen.getByText("Bold")).toHaveFocus();
      await user.keyboard("{ArrowRight}{ArrowRight}");
      expect(screen.getByText("Copy")).toHaveFocus();
      await user.keyboard("{ArrowRight}");
      expect(screen.getByText("Bold")).toHaveFocus();
      await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
      expect(screen.getByText("Bold")).toHaveFocus();
      await user.keyboard("{End}");
      expect(screen.getByText("Copy")).toHaveFocus();
      await user.keyboard("{Home}");
      expect(screen.getByText("Bold")).toHaveFocus();
    });

    test("arrows stop at the ends without loop", async () => {
      const user = userEvent.setup();
      render(getToolbar({ loop: false }));

      act(() => screen.getByText("Bold").focus());
      await user.keyboard("{ArrowLeft}");
      expect(screen.getByText("Bold")).toHaveFocus();
      await user.keyboard("{End}{ArrowRight}");
      expect(screen.getByText("Copy")).toHaveFocus();
    });

    test("the last item keeps the tab stop until it is disabled", async () => {
      const user = userEvent.setup();
      const { rerender } = render(getToolbar());

      act(() => screen.getByText("Bold").focus());
      await user.keyboard("{ArrowRight}");
      act(() => screen.getByText("Before").focus());
      expect(getTabStops()).toEqual(["Italic"]);

      rerender(getToolbar({ disabled: ["Italic"] }));
      await waitFor(() => expect(getTabStops()).toEqual(["Bold"]));
    });

    test("the shortcut focuses the last item with a visible ring", async () => {
      const user = userEvent.setup();
      render(getToolbar());

      act(() => screen.getByText("Bold").focus());
      await user.keyboard("{ArrowRight}");
      act(() => screen.getByText("Before").focus());
      const focus = vi.spyOn(screen.getByText("Italic"), "focus");
      fireEvent.keyDown(screen.getByText("Before"), {
        key: "F10",
        altKey: true,
      });

      expect(screen.getByText("Italic")).toHaveFocus();
      expect(focus).toHaveBeenCalledExactlyOnceWith({
        preventScroll: true,
        focusVisible: true,
      });
    });

    test("arrow keys inside an item stay with its content", async () => {
      const user = userEvent.setup();
      render(
        <SelectionToolbar open data-slot="custom">
          <SelectionToolbarItem>Bold</SelectionToolbarItem>
          <SelectionToolbarItem>
            <span tabIndex={-1}>Size</span>
          </SelectionToolbarItem>
        </SelectionToolbar>,
      );

      act(() => screen.getByText("Size").focus());
      await user.keyboard("{ArrowRight}");

      expect(screen.getByText("Size")).toHaveFocus();
      expect(screen.getByRole("toolbar", { hidden: true })).toHaveAttribute(
        "data-slot",
        "custom",
      );
    });
  },
);

test("SelectionToolbar (ui-sdk) arrows skip hidden items and reach focusable disabled ones", async () => {
  const { SelectionToolbar, SelectionToolbarItem } = UiSdkSelectionToolbar;
  const user = userEvent.setup();
  render(
    <SelectionToolbar open>
      <SelectionToolbarItem>Bold</SelectionToolbarItem>
      <SelectionToolbarItem>Italic</SelectionToolbarItem>
      <SelectionToolbarItem disabled focusableWhenDisabled>
        Link
      </SelectionToolbarItem>
    </SelectionToolbar>,
  );
  Object.assign(screen.getByText("Italic"), { checkVisibility: () => false });

  act(() => screen.getByText("Bold").focus());
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Link")).toHaveFocus();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Bold")).toHaveFocus();
});
