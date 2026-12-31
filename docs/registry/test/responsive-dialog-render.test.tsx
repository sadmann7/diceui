import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";

import { Button as BaseButton } from "@/registry/bases/base/ui/button";
import * as BaseResponsiveDialog from "@/registry/bases/base/ui/responsive-dialog";
import { Button as UiSdkButton } from "@/registry/bases/ui-sdk/ui/button";
import * as UiSdkResponsiveDialog from "@/registry/bases/ui-sdk/ui/responsive-dialog";

const DESKTOP_WIDTH = window.innerWidth;

beforeAll(() => {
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

  // jsdom can't open a popover, so its stylesheet keeps the UI SDK dialog hidden.
  const openPopoverStyle = document.createElement("style");
  openPopoverStyle.textContent =
    "[popover][data-open] { display: block !important; }";
  document.head.append(openPopoverStyle);
});

afterAll(() => {
  window.innerWidth = DESKTOP_WIDTH;
});

describe.each([
  ["base", BaseResponsiveDialog, BaseButton],
  ["ui-sdk", UiSdkResponsiveDialog, UiSdkButton],
])(
  "ResponsiveDialog (%s) render",
  (
    _,
    {
      ResponsiveDialog,
      ResponsiveDialogClose,
      ResponsiveDialogContent,
      ResponsiveDialogDescription,
      ResponsiveDialogTitle,
      ResponsiveDialogTrigger,
    },
    Button,
  ) => {
    describe.each([
      ["desktop", DESKTOP_WIDTH, "dialog"],
      ["phone", 390, "drawer"],
    ])("on a %s", (_viewport, width, variant) => {
      beforeAll(() => {
        window.innerWidth = width;
      });

      test("shows the children of a trigger and close that use render", async () => {
        const user = userEvent.setup();
        render(
          <ResponsiveDialog>
            <ResponsiveDialogTrigger render={<Button variant="outline" />}>
              Open
            </ResponsiveDialogTrigger>
            <ResponsiveDialogContent>
              <ResponsiveDialogTitle>Title</ResponsiveDialogTitle>
              <ResponsiveDialogDescription>
                Description
              </ResponsiveDialogDescription>
              <ResponsiveDialogClose render={<Button variant="outline" />}>
                Cancel
              </ResponsiveDialogClose>
            </ResponsiveDialogContent>
          </ResponsiveDialog>,
        );

        const trigger = screen.getByRole("button", { name: "Open" });
        expect(trigger).toHaveAttribute("data-variant", variant);
        await user.click(trigger);

        expect(
          await screen.findByRole("button", { name: "Cancel" }),
        ).toHaveAttribute("data-variant", variant);
      });

      test("shows the children of a trigger and close without render", async () => {
        const user = userEvent.setup();
        render(
          <ResponsiveDialog>
            <ResponsiveDialogTrigger>Open</ResponsiveDialogTrigger>
            <ResponsiveDialogContent>
              <ResponsiveDialogTitle>Title</ResponsiveDialogTitle>
              <ResponsiveDialogDescription>
                Description
              </ResponsiveDialogDescription>
              <ResponsiveDialogClose>Cancel</ResponsiveDialogClose>
            </ResponsiveDialogContent>
          </ResponsiveDialog>,
        );

        const trigger = screen.getByRole("button", { name: "Open" });
        expect(trigger).toHaveAttribute("data-variant", variant);
        await user.click(trigger);

        expect(
          await screen.findByRole("button", { name: "Cancel" }),
        ).toHaveAttribute("data-variant", variant);
      });

      test("keeps the children set on the rendered element", async () => {
        const user = userEvent.setup();
        render(
          <ResponsiveDialog>
            <ResponsiveDialogTrigger
              render={<Button variant="outline">Open</Button>}
            />
            <ResponsiveDialogContent>
              <ResponsiveDialogTitle>Title</ResponsiveDialogTitle>
              <ResponsiveDialogDescription>
                Description
              </ResponsiveDialogDescription>
              <ResponsiveDialogClose
                render={<Button variant="outline">Cancel</Button>}
              />
            </ResponsiveDialogContent>
          </ResponsiveDialog>,
        );

        const trigger = screen.getByRole("button", { name: "Open" });
        expect(trigger).toHaveAttribute("data-variant", variant);
        await user.click(trigger);

        expect(
          await screen.findByRole("button", { name: "Cancel" }),
        ).toHaveAttribute("data-variant", variant);
      });
    });
  },
);
