import "@testing-library/jest-dom/vitest";
import { virtual } from "@guidepup/virtual-screen-reader";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

let selectionAnchor: Node | null = null;
let selectedText = "";

beforeEach(() => {
  selectionAnchor = document.body;
  selectedText = "Selected text";
  vi.spyOn(window, "getSelection").mockImplementation(
    () =>
      ({
        get rangeCount() {
          return selectedText ? 1 : 0;
        },
        toString: () => selectedText,
        removeAllRanges: () => {
          selectedText = "";
        },
        getRangeAt: () => ({
          commonAncestorContainer: selectionAnchor,
          getBoundingClientRect: () => ({
            top: 0,
            left: 0,
            width: 40,
            height: 16,
          }),
        }),
      }) as unknown as Selection,
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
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

    it("jumps from a keyboard selection and returns to it on Escape", async () => {
      const user = userEvent.setup();
      const container = React.createRef<HTMLDivElement>();
      const onSelectionChange = vi.fn();
      render(
        <>
          <div
            ref={container}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-label="Editor"
            tabIndex={0}
          >
            Selected text
          </div>
          <button type="button">Between</button>
          <SelectionToolbar
            container={container}
            onSelectionChange={onSelectionChange}
          >
            <SelectionToolbarItem disabled>Link</SelectionToolbarItem>
            <SelectionToolbarItem>Bold</SelectionToolbarItem>
            <SelectionToolbarItem>Italic</SelectionToolbarItem>
          </SelectionToolbar>
        </>,
      );
      const editor = screen.getByText("Selected text");
      selectionAnchor = editor;
      editor.focus();
      await user.keyboard("{Shift>}{End>}{/Shift}{/End}");
      expect(await screen.findByRole("toolbar")).toHaveAttribute(
        "aria-keyshortcuts",
        "Alt+F10",
      );
      expect(editor).toHaveFocus();

      await virtual.start({ container: document.body });
      try {
        expect(fireEvent.keyDown(editor, { key: "F10", altKey: true })).toBe(
          false,
        );
        expect(screen.getByRole("button", { name: "Bold" })).toHaveFocus();
        await user.keyboard("{ArrowRight}");
        expect(screen.getByRole("button", { name: "Italic" })).toHaveFocus();
        await user.keyboard("{Escape}");
        expect(await virtual.spokenPhraseLog()).toEqual(
          expect.arrayContaining([
            "button, Bold",
            "button, Italic",
            expect.stringContaining("Editor"),
          ]),
        );
        expect(editor).toHaveFocus();
        expect(window.getSelection()?.toString()).toBe("Selected text");
        expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
        expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(
          "Selected text",
        );
        window.getSelection()?.removeAllRanges();
        fireEvent(document, new Event("selectionchange"));
        expect(onSelectionChange).toHaveBeenLastCalledWith("");
      } finally {
        await virtual.stop();
      }
    });

    it("uses the current tab stop and an exact custom shortcut", async () => {
      const user = userEvent.setup();
      renderToolbar({ focusShortcut: "Control+Shift+F8" });
      expect(screen.getByRole("toolbar")).toHaveAttribute(
        "aria-keyshortcuts",
        "Control+Shift+F8",
      );
      const before = screen.getByRole("button", { name: "Before" });
      const italic = screen.getByRole("button", { name: "Italic" });
      act(() => italic.focus());
      before.focus();
      await user.keyboard("{Alt>}{F10}{/Alt}");
      await user.keyboard("{Control>}{F8}{Shift>}{Alt>}{F8}{/Alt}");
      expect(before).toHaveFocus();
      await user.keyboard("{F8}{/Shift}{/Control}");
      expect(italic).toHaveFocus();
    });

    it("leaves the shortcut available when disabled or no item can take focus", () => {
      renderToolbar({ focusShortcut: false });
      expect(screen.getByRole("toolbar")).not.toHaveAttribute(
        "aria-keyshortcuts",
      );
      expect(fireEvent.keyDown(document, { key: "F10", altKey: true })).toBe(
        true,
      );
      cleanup();
      renderToolbar({}, { disabledItems: [0, 1, 2, 3] });
      expect(fireEvent.keyDown(document, { key: "F10", altKey: true })).toBe(
        true,
      );
    });

    it("respects a shortcut handled by the editor", () => {
      renderToolbar();
      const before = screen.getByRole("button", { name: "Before" });
      before.focus();
      before.addEventListener("keydown", (event) => event.preventDefault());
      fireEvent.keyDown(before, { key: "F10", altKey: true });
      expect(before).toHaveFocus();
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

    it("returns focus to the previously focused element on Escape", async () => {
      const user = userEvent.setup();
      render(
        <div>
          <button type="button">Before</button>
          <SelectionToolbar>
            <SelectionToolbarItem aria-label="Bold">B</SelectionToolbarItem>
            <SelectionToolbarItem aria-label="Italic">I</SelectionToolbarItem>
          </SelectionToolbar>
        </div>,
      );

      fireEvent.mouseUp(document);
      const bold = await screen.findByRole("button", { name: "Bold" });
      const before = screen.getByRole("button", { name: "Before" });

      before.focus();
      await user.tab();
      expect(bold).toHaveFocus();

      await user.keyboard("{ArrowRight}{Escape}");
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
      expect(before).toHaveFocus();
    });

    it("returns focus when a controlled open closes it and forgets the origin", async () => {
      const user = userEvent.setup();

      function Harness() {
        const [open, setOpen] = React.useState(true);
        return (
          <div>
            <button type="button">First</button>
            <button type="button">Second</button>
            <button type="button" onClick={() => setOpen(true)}>
              Reopen
            </button>
            <SelectionToolbar open={open} onOpenChange={setOpen}>
              <SelectionToolbarItem
                aria-label="Bold"
                onSelect={() => setOpen(false)}
              >
                B
              </SelectionToolbarItem>
            </SelectionToolbar>
          </div>
        );
      }

      render(<Harness />);
      const first = screen.getByRole("button", { name: "First" });
      const second = screen.getByRole("button", { name: "Second" });

      first.focus();
      screen.getByRole("button", { name: "Bold" }).focus();
      await user.keyboard("{Enter}");
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
      expect(first).toHaveFocus();

      fireEvent.click(screen.getByRole("button", { name: "Reopen" }));
      const bold = await screen.findByRole("button", { name: "Bold" });
      second.focus();
      bold.focus();
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
      expect(second).toHaveFocus();
    });

    it("leaves focus alone when an outside click closes the toolbar", async () => {
      const user = userEvent.setup();
      render(
        <div>
          <button type="button">Before</button>
          <button type="button">Outside</button>
          <SelectionToolbar>
            <SelectionToolbarItem aria-label="Bold">B</SelectionToolbarItem>
          </SelectionToolbar>
        </div>,
      );

      fireEvent.mouseUp(document);
      const bold = await screen.findByRole("button", { name: "Bold" });
      const before = screen.getByRole("button", { name: "Before" });
      const outside = screen.getByRole("button", { name: "Outside" });
      const onBeforeFocus = vi.fn();
      before.addEventListener("focus", onBeforeFocus);

      before.focus();
      bold.focus();
      onBeforeFocus.mockClear();

      await user.click(outside);
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
      expect(outside).toHaveFocus();
      expect(onBeforeFocus).not.toHaveBeenCalled();
    });

    it("leaves focus alone on Escape when focus is outside the toolbar", async () => {
      const user = userEvent.setup();
      render(
        <div>
          <button type="button">Before</button>
          <button type="button">Outside</button>
          <SelectionToolbar>
            <SelectionToolbarItem aria-label="Bold">B</SelectionToolbarItem>
          </SelectionToolbar>
        </div>,
      );

      fireEvent.mouseUp(document);
      const bold = await screen.findByRole("button", { name: "Bold" });
      const before = screen.getByRole("button", { name: "Before" });
      const outside = screen.getByRole("button", { name: "Outside" });

      before.focus();
      bold.focus();
      outside.focus();

      await user.keyboard("{Escape}");
      expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
      expect(outside).toHaveFocus();
    });

    it("returns focus to the container on Escape when focus had no origin", async () => {
      const user = userEvent.setup();

      function Harness() {
        const containerRef = React.useRef<HTMLDivElement>(null);
        return (
          <div ref={containerRef} tabIndex={-1} data-testid="container">
            Some text
            <SelectionToolbar container={containerRef}>
              <SelectionToolbarItem aria-label="Bold">B</SelectionToolbarItem>
            </SelectionToolbar>
          </div>
        );
      }

      render(<Harness />);
      const container = screen.getByTestId("container");
      selectionAnchor = container;

      fireEvent.mouseUp(container);
      const bold = await screen.findByRole("button", { name: "Bold" });

      bold.focus();
      expect(bold).toHaveFocus();

      await user.keyboard("{Escape}");
      await waitFor(() =>
        expect(screen.queryByRole("toolbar")).not.toBeInTheDocument(),
      );
      expect(container).toHaveFocus();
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

    it("hides the toolbar while measuring and disables CSS transitions on the root", async () => {
      const measuringSnapshots: {
        visibility: string;
        opacity: string;
        pointerEvents: string;
      }[] = [];

      const observer = new MutationObserver(() => {
        const measuring = document.querySelector<HTMLElement>(
          '[data-state="measuring"]',
        );
        if (measuring) {
          measuringSnapshots.push({
            visibility: measuring.style.visibility,
            opacity: measuring.style.opacity,
            pointerEvents: measuring.style.pointerEvents,
          });
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
      });

      try {
        render(
          <SelectionToolbar>
            <SelectionToolbarItem aria-label="Bold">B</SelectionToolbarItem>
            <SelectionToolbarItem aria-label="Italic">I</SelectionToolbarItem>
          </SelectionToolbar>,
        );

        fireEvent.mouseUp(document);

        const toolbar = await screen.findByRole("toolbar");
        const wrapper = toolbar.parentElement;
        expect(wrapper).not.toBeNull();

        await waitFor(() => {
          expect(wrapper).toHaveAttribute("data-state", "positioned");
        });

        expect(measuringSnapshots.length).toBeGreaterThan(0);
        for (const snap of measuringSnapshots) {
          expect(snap).toEqual({
            visibility: "hidden",
            opacity: "0",
            pointerEvents: "none",
          });
        }

        expect(wrapper?.style.visibility).toBe("");
        expect(wrapper?.style.opacity).toBe("");
        expect(wrapper?.style.pointerEvents).toBe("");
        expect(toolbar).toHaveClass("transition-none");
        expect(toolbar).toHaveClass("animate-in");
        expect(screen.getByRole("button", { name: "Bold" })).toHaveClass(
          "transition-[color,background-color,border-color,box-shadow,translate]",
        );
      } finally {
        observer.disconnect();
      }
    });
  },
);
