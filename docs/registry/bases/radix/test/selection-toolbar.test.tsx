import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DirectionProvider as BaseDirectionProvider } from "@/registry/bases/base/ui/direction";
import * as BaseSelectionToolbar from "@/registry/bases/base/ui/selection-toolbar";
import { DirectionProvider as RadixDirectionProvider } from "@/registry/bases/radix/ui/direction";
import * as RadixSelectionToolbar from "@/registry/bases/radix/ui/selection-toolbar";

type SelectionToolbarModule =
  | typeof RadixSelectionToolbar
  | typeof BaseSelectionToolbar;

const BASES: readonly {
  name: string;
  ui: SelectionToolbarModule;
  DirectionProvider:
    | typeof RadixDirectionProvider
    | typeof BaseDirectionProvider;
}[] = [
  {
    name: "radix",
    ui: RadixSelectionToolbar,
    DirectionProvider: RadixDirectionProvider,
  },
  {
    name: "base",
    ui: BaseSelectionToolbar,
    DirectionProvider: BaseDirectionProvider,
  },
];

afterEach(() => {
  cleanup();
});

describe.each(BASES)(
  "SelectionToolbar ($name)",
  ({ ui, DirectionProvider }) => {
    const {
      SelectionToolbar,
      SelectionToolbarItem,
      SelectionToolbarSeparator,
    } = ui;

    function renderToolbar(
      props: Partial<React.ComponentProps<typeof SelectionToolbar>> = {},
      options: {
        disabledItems?: number[];
        onSelect?: (text: string, event: Event) => void;
        onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
      } = {},
    ) {
      const disabledSet = new Set(options.disabledItems ?? []);

      return render(
        <div>
          <button type="button">Before</button>
          <SelectionToolbar open {...props}>
            <SelectionToolbarItem
              aria-label="Bold"
              disabled={disabledSet.has(0)}
              onSelect={options.onSelect}
              onKeyDown={options.onKeyDown}
            >
              B
            </SelectionToolbarItem>
            <SelectionToolbarItem
              aria-label="Italic"
              disabled={disabledSet.has(1)}
              onSelect={options.onSelect}
            >
              I
            </SelectionToolbarItem>
            <SelectionToolbarSeparator />
            <SelectionToolbarItem
              aria-label="Link"
              disabled={disabledSet.has(2)}
              onSelect={options.onSelect}
            >
              L
            </SelectionToolbarItem>
            <SelectionToolbarItem
              aria-label="Copy"
              disabled={disabledSet.has(3)}
              onSelect={options.onSelect}
            >
              C
            </SelectionToolbarItem>
          </SelectionToolbar>
          <button type="button">After</button>
        </div>,
      );
    }

    it("exposes toolbar role, horizontal orientation, and roving tabindex", () => {
      renderToolbar();

      const toolbar = screen.getByRole("toolbar");
      expect(toolbar).toHaveAttribute("aria-orientation", "horizontal");
      expect(toolbar).toHaveAttribute("dir", "ltr");

      const bold = screen.getByRole("button", { name: "Bold" });
      const italic = screen.getByRole("button", { name: "Italic" });
      const link = screen.getByRole("button", { name: "Link" });
      const copy = screen.getByRole("button", { name: "Copy" });

      expect(bold).toHaveAttribute("tabindex", "0");
      expect(italic).toHaveAttribute("tabindex", "-1");
      expect(link).toHaveAttribute("tabindex", "-1");
      expect(copy).toHaveAttribute("tabindex", "-1");
    });

    it("moves focus with ArrowRight, ArrowLeft, Home, and End and loops by default", async () => {
      const user = userEvent.setup();
      renderToolbar();

      const bold = screen.getByRole("button", { name: "Bold" });
      const italic = screen.getByRole("button", { name: "Italic" });
      const link = screen.getByRole("button", { name: "Link" });
      const copy = screen.getByRole("button", { name: "Copy" });

      bold.focus();
      expect(bold).toHaveFocus();

      await user.keyboard("{ArrowRight}");
      expect(italic).toHaveFocus();
      expect(italic).toHaveAttribute("tabindex", "0");
      expect(bold).toHaveAttribute("tabindex", "-1");

      await user.keyboard("{ArrowRight}");
      expect(link).toHaveFocus();

      await user.keyboard("{ArrowRight}");
      expect(copy).toHaveFocus();

      await user.keyboard("{ArrowRight}");
      expect(bold).toHaveFocus();

      await user.keyboard("{ArrowLeft}");
      expect(copy).toHaveFocus();

      await user.keyboard("{Home}");
      expect(bold).toHaveFocus();

      await user.keyboard("{End}");
      expect(copy).toHaveFocus();
    });

    it("does not wrap when loop is false", async () => {
      const user = userEvent.setup();
      renderToolbar({ loop: false });

      const bold = screen.getByRole("button", { name: "Bold" });
      const copy = screen.getByRole("button", { name: "Copy" });

      bold.focus();
      await user.keyboard("{ArrowLeft}");
      expect(bold).toHaveFocus();

      await user.keyboard("{End}");
      expect(copy).toHaveFocus();

      await user.keyboard("{ArrowRight}");
      expect(copy).toHaveFocus();
    });

    it("reverses arrow keys in RTL via dir prop and DirectionProvider", async () => {
      const user = userEvent.setup();
      const { unmount } = renderToolbar({ dir: "rtl" });

      const toolbar = screen.getByRole("toolbar");
      expect(toolbar).toHaveAttribute("dir", "rtl");

      const bold = screen.getByRole("button", { name: "Bold" });
      const italic = screen.getByRole("button", { name: "Italic" });
      const copy = screen.getByRole("button", { name: "Copy" });

      bold.focus();
      await user.keyboard("{ArrowLeft}");
      expect(italic).toHaveFocus();

      await user.keyboard("{ArrowRight}");
      expect(bold).toHaveFocus();

      await user.keyboard("{ArrowRight}");
      expect(copy).toHaveFocus();

      await user.keyboard("{Home}");
      expect(bold).toHaveFocus();

      await user.keyboard("{End}");
      expect(copy).toHaveFocus();

      unmount();

      render(
        <DirectionProvider dir="rtl" direction="rtl">
          <SelectionToolbar open>
            <SelectionToolbarItem aria-label="First">1</SelectionToolbarItem>
            <SelectionToolbarItem aria-label="Second">2</SelectionToolbarItem>
          </SelectionToolbar>
        </DirectionProvider>,
      );

      const first = screen.getByRole("button", { name: "First" });
      const second = screen.getByRole("button", { name: "Second" });
      expect(screen.getByRole("toolbar")).toHaveAttribute("dir", "rtl");

      first.focus();
      await user.keyboard("{ArrowLeft}");
      expect(second).toHaveFocus();
    });

    it("skips disabled items for initial tab stop, arrows, Home, and End", async () => {
      const user = userEvent.setup();
      renderToolbar({}, { disabledItems: [0, 2, 3] });

      const bold = screen.getByRole("button", { name: "Bold" });
      const italic = screen.getByRole("button", { name: "Italic" });
      const link = screen.getByRole("button", { name: "Link" });
      const copy = screen.getByRole("button", { name: "Copy" });

      expect(bold).toHaveAttribute("tabindex", "-1");
      expect(italic).toHaveAttribute("tabindex", "0");
      expect(link).toHaveAttribute("tabindex", "-1");
      expect(copy).toHaveAttribute("tabindex", "-1");

      cleanup();
      renderToolbar({}, { disabledItems: [1] });

      const bold2 = screen.getByRole("button", { name: "Bold" });
      const link2 = screen.getByRole("button", { name: "Link" });
      const copy2 = screen.getByRole("button", { name: "Copy" });

      bold2.focus();
      await user.keyboard("{ArrowRight}");
      expect(link2).toHaveFocus();

      await user.keyboard("{ArrowLeft}");
      expect(bold2).toHaveFocus();

      await user.keyboard("{End}");
      expect(copy2).toHaveFocus();

      await user.keyboard("{Home}");
      expect(bold2).toHaveFocus();
    });

    it("reassigns tab stop when active item becomes disabled or unmounts", () => {
      function DynamicToolbar({
        disableFirst,
        hideSecond,
      }: {
        disableFirst: boolean;
        hideSecond: boolean;
      }) {
        return (
          <SelectionToolbar open>
            <SelectionToolbarItem aria-label="First" disabled={disableFirst}>
              1
            </SelectionToolbarItem>
            {!hideSecond && (
              <SelectionToolbarItem aria-label="Second">2</SelectionToolbarItem>
            )}
            <SelectionToolbarItem aria-label="Third">3</SelectionToolbarItem>
          </SelectionToolbar>
        );
      }

      const { rerender } = render(
        <DynamicToolbar disableFirst={false} hideSecond={false} />,
      );

      expect(screen.getByRole("button", { name: "First" })).toHaveAttribute(
        "tabindex",
        "0",
      );

      rerender(<DynamicToolbar disableFirst hideSecond={false} />);
      expect(screen.getByRole("button", { name: "First" })).toHaveAttribute(
        "tabindex",
        "-1",
      );
      expect(screen.getByRole("button", { name: "Second" })).toHaveAttribute(
        "tabindex",
        "0",
      );

      rerender(<DynamicToolbar disableFirst hideSecond />);
      expect(screen.getByRole("button", { name: "Third" })).toHaveAttribute(
        "tabindex",
        "0",
      );
    });

    it("acts as a single tab stop and remembers last focused item on re-entry", async () => {
      const user = userEvent.setup();
      renderToolbar();

      const before = screen.getByRole("button", { name: "Before" });
      const after = screen.getByRole("button", { name: "After" });
      const bold = screen.getByRole("button", { name: "Bold" });
      const link = screen.getByRole("button", { name: "Link" });

      before.focus();
      await user.tab();
      expect(after).toHaveFocus();

      // Portal appends toolbar after the app root in document.body.
      await user.tab();
      expect(bold).toHaveFocus();

      await user.keyboard("{ArrowRight}{ArrowRight}");
      expect(link).toHaveFocus();

      await user.tab({ shift: true });
      expect(after).toHaveFocus();

      await user.tab();
      expect(link).toHaveFocus();
    });

    it("ignores navigation keys with modifiers and respects defaultPrevented", async () => {
      const user = userEvent.setup();
      renderToolbar(
        {},
        {
          onKeyDown: (event) => {
            if (event.key === "End") {
              event.preventDefault();
            }
          },
        },
      );

      const bold = screen.getByRole("button", { name: "Bold" });
      bold.focus();

      await user.keyboard("{Control>}{ArrowRight}{/Control}");
      expect(bold).toHaveFocus();

      await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
      expect(bold).toHaveFocus();

      await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
      expect(bold).toHaveFocus();

      await user.keyboard("{Meta>}{Home}{/Meta}");
      expect(bold).toHaveFocus();

      await user.keyboard("{End}");
      expect(bold).toHaveFocus();
    });

    it("activates item with Enter and Space even after a mouse click", async () => {
      const user = userEvent.setup();
      const onSelect = vi.fn();
      renderToolbar({}, { onSelect });

      const bold = screen.getByRole("button", { name: "Bold" });

      fireEvent.pointerDown(bold, { pointerType: "mouse" });
      fireEvent.pointerUp(bold, { pointerType: "mouse" });
      fireEvent.click(bold);
      expect(onSelect).toHaveBeenCalledTimes(1);

      bold.focus();
      await user.keyboard("{Enter}");
      expect(onSelect).toHaveBeenCalledTimes(2);

      await user.keyboard(" ");
      expect(onSelect).toHaveBeenCalledTimes(3);
    });

    it("cancels mouse selection when onPointerUp prevents default", () => {
      const onSelect = vi.fn();
      render(
        <SelectionToolbar open>
          <SelectionToolbarItem
            aria-label="Bold"
            onSelect={onSelect}
            onPointerUp={(event) => event.preventDefault()}
          >
            B
          </SelectionToolbarItem>
        </SelectionToolbar>,
      );

      const bold = screen.getByRole("button", { name: "Bold" });
      fireEvent.pointerDown(bold, { pointerType: "mouse" });
      fireEvent.pointerUp(bold, { pointerType: "mouse" });
      fireEvent.click(bold);

      expect(onSelect).not.toHaveBeenCalled();
    });
  },
);
