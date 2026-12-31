import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "@/registry/bases/ui-sdk/ui/responsive-dialog";

const DESKTOP_WIDTH = window.innerWidth;

beforeEach(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.getAnimations ??= () => [];
});

afterEach(() => {
  window.innerWidth = DESKTOP_WIDTH;
});

test.each([
  ["drawer", 390, "[data-slot=drawer-viewport]"],
  ["drawer", 390, "[data-slot=drawer-backdrop]"],
  ["dialog", DESKTOP_WIDTH, "[data-slot=dialog-backdrop]"],
])(
  "returns focus to the trigger when a tap closes the %s at %ipx on %s",
  async (_, width, outside) => {
    window.innerWidth = width;
    const user = userEvent.setup();
    render(
      <main tabIndex={-1}>
        <ResponsiveDialog>
          <ResponsiveDialogTrigger>Open</ResponsiveDialogTrigger>
          <ResponsiveDialogContent>
            <ResponsiveDialogTitle>Title</ResponsiveDialogTitle>
          </ResponsiveDialogContent>
        </ResponsiveDialog>
      </main>,
    );

    const trigger = screen.getByRole("button", { name: "Open" });
    await user.click(trigger);
    const target = document.querySelector(outside);
    if (!target) throw new Error("Nothing to tap outside the dialog");

    const touch = { pointerType: "touch", isPrimary: true, button: 0 };
    fireEvent.pointerDown(target, touch);
    fireEvent.pointerUp(target, touch);
    // jsdom doesn't move focus on mousedown the way a browser does.
    if (fireEvent.mouseDown(target)) screen.getByRole("main").focus();
    fireEvent.mouseUp(target);
    fireEvent.click(target);

    await waitFor(() => expect(trigger).toHaveFocus());
  },
);
