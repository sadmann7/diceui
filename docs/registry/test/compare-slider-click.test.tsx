import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import * as BaseCompareSlider from "@/registry/bases/base/ui/compare-slider";
import * as RadixCompareSlider from "@/registry/bases/radix/ui/compare-slider";
import * as UiSdkCompareSlider from "@/registry/bases/ui-sdk/ui/compare-slider";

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
    ) {
      const onValueChange = vi.fn();
      render(
        <CompareSlider orientation={orientation} onValueChange={onValueChange}>
          <CompareSliderBefore data-testid="before">Before</CompareSliderBefore>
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
  },
);
