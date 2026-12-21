import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import * as BaseCompareSlider from "@/registry/bases/base/ui/compare-slider";
import * as RadixCompareSlider from "@/registry/bases/radix/ui/compare-slider";
import * as UiSdkCompareSlider from "@/registry/bases/ui-sdk/ui/compare-slider";

describe.each([
  ["radix", RadixCompareSlider],
  ["base", BaseCompareSlider],
  ["ui-sdk", UiSdkCompareSlider],
])(
  "CompareSlider (%s) keyboard",
  (_, { CompareSlider, CompareSliderAfter, CompareSliderBefore }) => {
    function renderCompareSlider(
      orientation: "horizontal" | "vertical" = "horizontal",
    ) {
      render(
        <CompareSlider orientation={orientation}>
          <CompareSliderBefore>
            Before
            <input aria-label="Caption" />
          </CompareSliderBefore>
          <CompareSliderAfter>After</CompareSliderAfter>
        </CompareSlider>,
      );
      return screen.getByRole("slider");
    }

    test.each([
      ["ArrowRight", false, 51],
      ["ArrowUp", false, 51],
      ["ArrowLeft", false, 49],
      ["ArrowDown", false, 49],
      ["PageUp", false, 60],
      ["PageDown", false, 40],
      ["ArrowUp", true, 60],
      ["ArrowDown", true, 40],
    ])(
      "%s with shift %s moves a horizontal slider to %d",
      (key, shiftKey, expected) => {
        const slider = renderCompareSlider();

        fireEvent.keyDown(slider, { key, shiftKey });

        expect(slider).toHaveAttribute("aria-valuenow", String(expected));
      },
    );

    test.each([
      ["ArrowUp", false, 49],
      ["ArrowLeft", false, 49],
      ["ArrowDown", false, 51],
      ["ArrowRight", false, 51],
      ["PageUp", false, 40],
      ["PageDown", false, 60],
      ["ArrowUp", true, 40],
      ["ArrowDown", true, 60],
    ])(
      "%s with shift %s moves a vertical slider to %d",
      (key, shiftKey, expected) => {
        const slider = renderCompareSlider("vertical");

        fireEvent.keyDown(slider, { key, shiftKey });

        expect(slider).toHaveAttribute("aria-valuenow", String(expected));
      },
    );

    test("steps down from 100 to the nearest step below it", () => {
      render(
        <CompareSlider defaultValue={100} step={30}>
          <CompareSliderBefore>Before</CompareSliderBefore>
          <CompareSliderAfter>After</CompareSliderAfter>
        </CompareSlider>,
      );
      const slider = screen.getByRole("slider");

      fireEvent.keyDown(slider, { key: "ArrowLeft" });
      expect(slider).toHaveAttribute("aria-valuenow", "90");

      fireEvent.keyDown(slider, { key: "ArrowLeft" });
      expect(slider).toHaveAttribute("aria-valuenow", "60");

      fireEvent.keyDown(slider, { key: "End" });
      fireEvent.keyDown(slider, { key: "ArrowRight" });
      expect(slider).toHaveAttribute("aria-valuenow", "100");
    });

    test("snaps an off-step value onto the step grid", () => {
      render(
        <CompareSlider defaultValue={33.3} step={0.1}>
          <CompareSliderBefore>Before</CompareSliderBefore>
          <CompareSliderAfter>After</CompareSliderAfter>
        </CompareSlider>,
      );
      const slider = screen.getByRole("slider");

      fireEvent.keyDown(slider, { key: "ArrowRight" });
      expect(slider).toHaveAttribute("aria-valuenow", "33.4");

      fireEvent.keyDown(slider, { key: "ArrowLeft" });
      fireEvent.keyDown(slider, { key: "ArrowLeft" });
      expect(slider).toHaveAttribute("aria-valuenow", "33.2");
    });

    test("moves by one with a step of zero", () => {
      render(
        <CompareSlider step={0}>
          <CompareSliderBefore>Before</CompareSliderBefore>
          <CompareSliderAfter>After</CompareSliderAfter>
        </CompareSlider>,
      );
      const slider = screen.getByRole("slider");

      fireEvent.keyDown(slider, { key: "ArrowRight" });
      expect(slider).toHaveAttribute("aria-valuenow", "51");
    });

    test("leaves arrow keys in a control inside the slider alone", () => {
      const slider = renderCompareSlider();
      const input = screen.getByLabelText("Caption");

      expect(fireEvent.keyDown(input, { key: "ArrowLeft" })).toBe(true);
      expect(slider).toHaveAttribute("aria-valuenow", "50");
    });
  },
);
