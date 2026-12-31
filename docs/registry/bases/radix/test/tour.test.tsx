import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  Tour,
  TourClose,
  TourNext,
  TourPortal,
  TourStep,
  TourTitle,
} from "@/registry/bases/radix/ui/tour";

// jsdom lacks matchMedia, which getDefaultScrollBehavior reads.
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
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

const FirstStep = React.memo(function FirstStep() {
  return (
    <TourStep target="#first">
      <TourTitle>First step</TourTitle>
      <TourNext />
    </TourStep>
  );
});

const ThirdStep = React.memo(function ThirdStep() {
  return (
    <TourStep target="#third">
      <TourTitle>Third step</TourTitle>
    </TourStep>
  );
});

function TourTest({
  sideOffset,
  value,
  onStepEnter,
}: {
  sideOffset: number;
  value?: number;
  onStepEnter?: () => void;
}) {
  return (
    <>
      <div id="first">First</div>
      <div id="second">Second</div>
      <div id="third">Third</div>
      <Tour open value={value}>
        <TourPortal>
          <FirstStep />
          <TourStep
            target="#second"
            sideOffset={sideOffset}
            onStepEnter={onStepEnter}
          >
            <TourTitle>Second step</TourTitle>
          </TourStep>
          <ThirdStep />
        </TourPortal>
      </Tour>
    </>
  );
}

function CloseTest({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div id="first">First</div>
      <Tour open>
        <TourPortal>
          <TourStep target="#first">{children}</TourStep>
        </TourPortal>
      </Tour>
    </>
  );
}

describe("Tour", () => {
  beforeEach(() => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("updates memoized steps when the parent jumps ahead", async () => {
    const { rerender } = render(<TourTest sideOffset={8} value={0} />);
    expect(await screen.findByText("First step")).toBeInTheDocument();

    rerender(<TourTest sideOffset={8} value={2} />);

    expect(await screen.findByText("Third step")).toBeInTheDocument();
    expect(screen.queryByText("First step")).not.toBeInTheDocument();
  });

  it("keeps step order when one step's options change", async () => {
    const { rerender } = render(<TourTest sideOffset={8} value={1} />);
    expect(await screen.findByText("Second step")).toBeInTheDocument();

    rerender(<TourTest sideOffset={16} value={1} />);

    expect(await screen.findByText("Second step")).toBeInTheDocument();
    expect(screen.queryByText("Third step")).not.toBeInTheDocument();
  });

  it("calls the latest onStepEnter without re-registering the step", async () => {
    const user = userEvent.setup();
    const onStepEnter = vi.fn();
    const nextOnStepEnter = vi.fn();
    const { rerender } = render(
      <TourTest sideOffset={8} onStepEnter={onStepEnter} />,
    );
    expect(await screen.findByText("First step")).toBeInTheDocument();

    rerender(<TourTest sideOffset={8} onStepEnter={nextOnStepEnter} />);
    await user.click(screen.getByRole("button", { name: /next/i }));

    expect(await screen.findByText("Second step")).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
    expect(onStepEnter).not.toHaveBeenCalled();
    expect(nextOnStepEnter).toHaveBeenCalledTimes(1);
  });

  it("shows the close button's children instead of the icon", async () => {
    render(
      <CloseTest>
        <TourClose>Done</TourClose>
      </CloseTest>,
    );

    const close = await screen.findByRole("button", { name: "Close tour" });
    expect(close).toHaveTextContent("Done");
    expect(close.querySelector("svg")).not.toBeInTheDocument();
  });

  it("renders a custom close button with asChild", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <>
        <div id="first">First</div>
        <Tour open onOpenChange={onOpenChange}>
          <TourPortal>
            <TourStep target="#first">
              <TourClose asChild>
                <button type="button">Done</button>
              </TourClose>
            </TourStep>
          </TourPortal>
        </Tour>
      </>,
    );

    const close = await screen.findByRole("button", { name: "Close tour" });
    expect(close).toHaveTextContent("Done");
    await user.click(close);

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("keeps the icon on a close button without children", async () => {
    render(
      <CloseTest>
        <TourClose />
      </CloseTest>,
    );

    const close = await screen.findByRole("button", { name: "Close tour" });
    expect(close.querySelector("svg")).toBeInTheDocument();
  });
});
