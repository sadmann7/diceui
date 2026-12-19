import "@testing-library/jest-dom/vitest";
import type * as React from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import * as BaseCompareSlider from "@/registry/bases/base/ui/compare-slider";
import * as RadixCompareSlider from "@/registry/bases/radix/ui/compare-slider";
import * as UiSdkCompareSlider from "@/registry/bases/ui-sdk/ui/compare-slider";

interface SliderProps {
  step?: number;
  interaction?: "hover" | "drag";
  onPointerDown?: React.PointerEventHandler<HTMLDivElement>;
  onPointerUp?: React.PointerEventHandler<HTMLDivElement>;
}

const rect = { left: 0, top: 0, width: 200, height: 100 };

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    ...rect,
    x: rect.left,
    y: rect.top,
    right: rect.left + rect.width,
    bottom: rect.top + rect.height,
    toJSON: () => rect,
  });
  HTMLElement.prototype.setPointerCapture = vi.fn();
  HTMLElement.prototype.releasePointerCapture = vi.fn();
});

describe.each([
  ["radix", RadixCompareSlider],
  ["base", BaseCompareSlider],
  ["ui-sdk", UiSdkCompareSlider],
])(
  "CompareSlider (%s) click",
  (
    _,
    {
      CompareSlider,
      CompareSliderAfter,
      CompareSliderBefore,
      CompareSliderHandle,
    },
  ) => {
    function renderCompareSlider(
      orientation: "horizontal" | "vertical" = "horizontal",
      props: SliderProps = {},
    ) {
      const onValueChange = vi.fn();
      render(
        <CompareSlider
          orientation={orientation}
          onValueChange={onValueChange}
          {...props}
        >
          <CompareSliderBefore data-testid="before">
            Before
            <a href="#details">
              <span>Details</span>
            </a>
            <button type="button">Zoom</button>
          </CompareSliderBefore>
          <CompareSliderAfter data-testid="after">After</CompareSliderAfter>
          <CompareSliderHandle data-testid="handle" />
        </CompareSlider>,
      );
      return { onValueChange, slider: screen.getByRole("slider") };
    }

    test("moves the handle to a clicked point", () => {
      const { onValueChange, slider } = renderCompareSlider();

      fireEvent.pointerDown(slider, { pointerId: 1, button: 0, clientX: 50 });
      fireEvent.pointerUp(slider, { pointerId: 1, button: 0, clientX: 50 });

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(25);
      expect(slider).toHaveAttribute("aria-valuenow", "25");
      expect(screen.getByTestId("handle")).toHaveStyle({ left: "25%" });
      expect(screen.getByTestId("before")).toHaveStyle({
        clipPath: "inset(0 0 0 25%)",
      });
      expect(screen.getByTestId("after")).toHaveStyle({
        clipPath: "inset(0 75% 0 0)",
      });
    });

    test("moves the handle to a clicked point when vertical", () => {
      const { slider } = renderCompareSlider("vertical");

      fireEvent.pointerDown(slider, { pointerId: 1, button: 0, clientY: 80 });

      expect(slider).toHaveAttribute("aria-valuenow", "80");
      expect(screen.getByTestId("handle")).toHaveStyle({ top: "80%" });
    });

    test("blocks a native drag of the content while pressed", () => {
      const { slider } = renderCompareSlider();
      const before = screen.getByTestId("before");

      expect(fireEvent.dragStart(before)).toBe(true);

      fireEvent.pointerDown(slider, { pointerId: 1, button: 0, clientX: 140 });

      expect(fireEvent.dragStart(before)).toBe(false);
      expect(slider).toHaveAttribute("aria-valuenow", "70");
    });

    test("ignores a secondary button press", () => {
      const { onValueChange, slider } = renderCompareSlider();

      fireEvent.pointerDown(slider, { pointerId: 1, button: 2, clientX: 50 });

      expect(onValueChange).not.toHaveBeenCalled();
      expect(slider).toHaveAttribute("aria-valuenow", "50");
    });

    test("rounds a clicked point to the step", () => {
      const { onValueChange, slider } = renderCompareSlider("horizontal", {
        step: 10,
      });

      fireEvent.pointerDown(slider, { pointerId: 1, button: 0, clientX: 75 });

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(40);
      expect(slider).toHaveAttribute("aria-valuenow", "40");
    });

    test("rounds a dragged point to a fractional step", () => {
      const { slider } = renderCompareSlider("horizontal", { step: 0.1 });

      fireEvent.pointerDown(slider, { pointerId: 1, button: 0, clientX: 33 });
      fireEvent.pointerMove(slider, { pointerId: 1, clientX: 61.37 });

      expect(slider).toHaveAttribute("aria-valuenow", "30.7");
    });

    test("reaches 100 when the step doesn't divide it", () => {
      const { slider } = renderCompareSlider("horizontal", { step: 30 });

      fireEvent.pointerDown(slider, { pointerId: 1, button: 0, clientX: 194 });

      expect(slider).toHaveAttribute("aria-valuenow", "100");
    });

    test("ignores a step of zero", () => {
      const { slider } = renderCompareSlider("horizontal", { step: 0 });

      fireEvent.pointerDown(slider, { pointerId: 1, button: 0, clientX: 75 });

      expect(slider).toHaveAttribute("aria-valuenow", "37.5");
    });

    test.each([
      ["link", () => screen.getByText("Details")],
      ["button", () => screen.getByText("Zoom")],
    ])("leaves a press on a %s inside the slider to it", (_, getControl) => {
      const { onValueChange, slider } = renderCompareSlider();
      const control = getControl();

      fireEvent.pointerDown(control, { pointerId: 1, button: 0, clientX: 20 });
      fireEvent.pointerMove(control, { pointerId: 1, clientX: 30 });
      fireEvent.pointerUp(control, { pointerId: 1, button: 0, clientX: 30 });

      expect(onValueChange).not.toHaveBeenCalled();
      expect(slider).toHaveAttribute("aria-valuenow", "50");
      expect(slider.setPointerCapture).not.toHaveBeenCalled();
    });

    test("stops dragging when an onPointerUp handler prevents the default", () => {
      const { slider } = renderCompareSlider("horizontal", {
        onPointerUp: (event) => event.preventDefault(),
      });

      fireEvent.pointerDown(slider, { pointerId: 1, button: 0, clientX: 40 });
      fireEvent.pointerUp(slider, { pointerId: 1, button: 0, clientX: 40 });
      fireEvent.pointerMove(slider, { pointerId: 1, clientX: 160 });

      expect(slider).toHaveAttribute("aria-valuenow", "20");
      expect(slider.releasePointerCapture).toHaveBeenCalledWith(1);
    });

    test("calls pointer handlers when the interaction is hover", () => {
      const onPointerDown = vi.fn();
      const onPointerUp = vi.fn();
      const { slider } = renderCompareSlider("horizontal", {
        interaction: "hover",
        onPointerDown,
        onPointerUp,
      });

      fireEvent.pointerDown(slider, { pointerId: 1, button: 0, clientX: 40 });
      fireEvent.pointerUp(slider, { pointerId: 1, button: 0, clientX: 40 });

      expect(onPointerDown).toHaveBeenCalledOnce();
      expect(onPointerUp).toHaveBeenCalledOnce();
    });
  },
);
