import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import * as BaseResponsiveDialog from "@/registry/bases/base/ui/responsive-dialog";
import * as RadixResponsiveDialog from "@/registry/bases/radix/ui/responsive-dialog";
import * as UiSdkResponsiveDialog from "@/registry/bases/ui-sdk/ui/responsive-dialog";

const DESKTOP_WIDTH = window.innerWidth;

beforeEach(() => {
  window.innerWidth = 390;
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
  HTMLElement.prototype.showPopover ??= function () {};
  HTMLElement.prototype.hidePopover ??= function () {};
});

afterEach(() => {
  window.innerWidth = DESKTOP_WIDTH;
  vi.restoreAllMocks();
});

test.each([
  ["radix", RadixResponsiveDialog],
  ["base", BaseResponsiveDialog],
  ["ui-sdk", UiSdkResponsiveDialog],
])(
  "keeps showCloseButton out of the drawer element (%s)",
  async (
    _,
    {
      ResponsiveDialog,
      ResponsiveDialogContent,
      ResponsiveDialogDescription,
      ResponsiveDialogTitle,
    },
  ) => {
    const onError = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <ResponsiveDialog defaultOpen>
        <ResponsiveDialogContent showCloseButton={false}>
          <ResponsiveDialogTitle>Title</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Description</ResponsiveDialogDescription>
        </ResponsiveDialogContent>
      </ResponsiveDialog>,
    );
    await screen.findByText("Title");

    expect(onError.mock.calls.flat()).not.toContain("showCloseButton");
  },
);
