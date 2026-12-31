import "@testing-library/jest-dom/vitest";
import { virtual } from "@guidepup/virtual-screen-reader";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import * as BaseTour from "@/registry/bases/base/ui/tour";
import * as RadixTour from "@/registry/bases/radix/ui/tour";
import * as UiSdkTour from "@/registry/bases/ui-sdk/ui/tour";

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
}

function getFocusGuards() {
  return document.querySelectorAll("[data-tour-focus-guard]");
}

describe.each([
  ["radix", RadixTour],
  ["base", BaseTour],
  ["ui-sdk", UiSdkTour],
])(
  "Tour (%s) focus",
  (
    _,
    {
      Tour,
      TourClose,
      TourDescription,
      TourNext,
      TourPortal,
      TourStep,
      TourTitle,
    },
  ) => {
    interface TourTestProps {
      defaultOpen?: boolean;
      stepProps?: { ref?: React.Ref<HTMLDivElement> };
      onCloseAutoFocus?: (event: Event) => void;
    }

    function TourTest({
      defaultOpen = false,
      stepProps,
      onCloseAutoFocus,
    }: TourTestProps) {
      const [open, setOpen] = React.useState(defaultOpen);

      return (
        <>
          <button type="button" id="start" onClick={() => setOpen(true)}>
            Start tour
          </button>
          <Tour
            open={open}
            onOpenChange={setOpen}
            onCloseAutoFocus={onCloseAutoFocus}
          >
            <TourPortal>
              <TourStep target="#start" {...stepProps}>
                <TourTitle>First step</TourTitle>
                <TourDescription>Start here</TourDescription>
                <TourNext />
              </TourStep>
              <TourStep target="#save">
                <TourTitle>Second step</TourTitle>
                <TourClose>Done</TourClose>
              </TourStep>
            </TourPortal>
          </Tour>
          <button type="button" id="save">
            Save
          </button>
        </>
      );
    }

    beforeEach(() => {
      vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    });

    afterEach(async () => {
      await virtual.stop();
      vi.restoreAllMocks();
    });

    test("adds no tab stops while closed", async () => {
      const user = userEvent.setup();
      render(<TourTest />);

      expect(getFocusGuards()).toHaveLength(0);

      await user.tab();
      expect(screen.getByRole("button", { name: "Start tour" })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
      await user.tab();
      expect(document.body).toHaveFocus();
    });

    test("removes its focus guards when it closes", async () => {
      const user = userEvent.setup();
      render(<TourTest defaultOpen />);
      expect(await screen.findByText("First step")).toBeInTheDocument();
      expect(getFocusGuards()).toHaveLength(2);

      await user.keyboard("{Escape}");
      await settle();

      expect(screen.queryByText("First step")).not.toBeInTheDocument();
      expect(getFocusGuards()).toHaveLength(0);
    });

    test("reads a page control on every Tab while closed", async () => {
      render(<TourTest />);
      await virtual.start({ container: document.body });

      await virtual.press("Tab");
      await virtual.press("Tab");

      expect(await virtual.spokenPhraseLog()).toEqual([
        "document",
        "button, Start tour",
        "button, Save",
      ]);
    });

    test("reads the step on open and the trigger on close", async () => {
      render(<TourTest />);
      await virtual.start({ container: document.body });

      await virtual.press("Tab");
      await virtual.press("Enter");
      await settle();
      await virtual.press("Escape");
      await settle();
      await virtual.press("Tab");

      expect(await virtual.spokenPhraseLog()).toEqual([
        "document",
        "button, Start tour",
        "dialog, First step, Start here",
        "button, Next step",
        "button, Start tour",
        "button, Save",
      ]);
    });

    test("names and describes each step from its own parts", async () => {
      const user = userEvent.setup();
      render(<TourTest defaultOpen />);

      expect(
        await screen.findByRole("dialog", { name: "First step" }),
      ).toHaveAccessibleDescription("Start here");

      await user.click(screen.getByRole("button", { name: "Next step" }));

      const step = await screen.findByRole("dialog", { name: "Second step" });
      expect(step).not.toHaveAccessibleDescription();
      expect(screen.getByText("Done")).toHaveAttribute(
        "data-slot",
        "tour-close",
      );
    });

    test("lets a step without a title set its own name", async () => {
      render(
        <Tour defaultOpen>
          <TourPortal>
            <TourStep target="body" aria-label="Welcome" />
          </TourPortal>
        </Tour>,
      );

      expect(
        await screen.findByRole("dialog", { name: "Welcome" }),
      ).toBeInTheDocument();
    });

    test("calls onCloseAutoFocus once and returns focus", async () => {
      const user = userEvent.setup();
      const onCloseAutoFocus = vi.fn();
      render(<TourTest onCloseAutoFocus={onCloseAutoFocus} />);
      const start = screen.getByRole("button", { name: "Start tour" });

      await user.click(start);
      await waitFor(() =>
        expect(screen.getByRole("button", { name: /next/i })).toHaveFocus(),
      );

      await user.keyboard("{Escape}");
      await settle();

      expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);
      expect(start).toHaveFocus();
    });

    test("returns focus to the trigger when closed on a later step", async () => {
      const user = userEvent.setup();
      const onCloseAutoFocus = vi.fn();
      render(<TourTest onCloseAutoFocus={onCloseAutoFocus} />);
      const start = screen.getByRole("button", { name: "Start tour" });

      await user.click(start);
      await user.click(await screen.findByRole("button", { name: /next/i }));
      expect(await screen.findByText("Second step")).toBeInTheDocument();

      await user.keyboard("{Escape}");
      await settle();

      expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);
      expect(start).toHaveFocus();
    });

    test("positions and traps focus in a step with a ref", async () => {
      const ref = React.createRef<HTMLDivElement>();
      render(<TourTest defaultOpen stepProps={{ ref }} />);
      expect(await screen.findByText("First step")).toBeInTheDocument();
      await settle();

      const step = document.querySelector<HTMLElement>("[data-slot=tour-step]");
      expect(ref.current).toBe(step);
      expect(step?.style.transform).toMatch(/^translate\(/);
      expect(screen.getByRole("button", { name: /next/i })).toHaveFocus();
    });
  },
);
