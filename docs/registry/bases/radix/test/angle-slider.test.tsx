import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import * as BaseAngleSlider from "@/registry/bases/base/ui/angle-slider";
import * as RadixAngleSlider from "@/registry/bases/radix/ui/angle-slider";

afterEach(cleanup);

const bases = [
  ["radix", RadixAngleSlider],
  ["base", BaseAngleSlider],
] as const;

describe.each(bases)("AngleSlider (%s)", (_baseName, Parts) => {
  function getRangePath(container: HTMLElement) {
    return container.querySelector<SVGPathElement>(
      '[data-slot="angle-slider-range"]',
    );
  }

  test("renders a full-circle range path on End and clears it on Home", () => {
    const { container } = render(
      <Parts.AngleSlider defaultValue={[180]} min={0} max={360} step={1}>
        <Parts.AngleSliderTrack>
          <Parts.AngleSliderRange />
        </Parts.AngleSliderTrack>
        <Parts.AngleSliderThumb />
        <Parts.AngleSliderValue />
      </Parts.AngleSlider>,
    );

    const thumb = screen.getByRole("slider");
    expect(thumb).toHaveAttribute("aria-valuenow", "180");
    expect(getRangePath(container)?.getAttribute("d")).toBe(
      "M 80 20 A 60 60 0 0 1 80 140",
    );

    fireEvent.focus(thumb);
    fireEvent.keyDown(thumb, { key: "End" });

    expect(thumb).toHaveAttribute("aria-valuenow", "360");
    const fullPath = getRangePath(container)?.getAttribute("d");
    expect(fullPath).toBe("M 80 20 A 60 60 0 1 1 80 140 A 60 60 0 1 1 80 20 Z");

    fireEvent.keyDown(thumb, { key: "Home" });
    expect(thumb).toHaveAttribute("aria-valuenow", "0");
    expect(getRangePath(container)).toBeNull();

    fireEvent.keyDown(thumb, { key: "End" });
    expect(thumb).toHaveAttribute("aria-valuenow", "360");
    expect(getRangePath(container)?.getAttribute("d")).toBe(
      "M 80 20 A 60 60 0 1 1 80 140 A 60 60 0 1 1 80 20 Z",
    );
  });

  test("transitions cleanly between 359 and 360 with arrow keys", () => {
    const { container } = render(
      <Parts.AngleSlider defaultValue={[359]} min={0} max={360} step={1}>
        <Parts.AngleSliderTrack>
          <Parts.AngleSliderRange />
        </Parts.AngleSliderTrack>
        <Parts.AngleSliderThumb />
      </Parts.AngleSlider>,
    );

    const thumb = screen.getByRole("slider");
    const arcAt359 = getRangePath(container)?.getAttribute("d") ?? "";
    expect(arcAt359.match(/ A /g)).toHaveLength(1);
    expect(arcAt359).toContain("A 60 60 0 1 1");

    fireEvent.focus(thumb);
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    expect(thumb).toHaveAttribute("aria-valuenow", "360");
    expect(getRangePath(container)?.getAttribute("d")).toBe(
      "M 80 20 A 60 60 0 1 1 80 140 A 60 60 0 1 1 80 20 Z",
    );

    fireEvent.keyDown(thumb, { key: "ArrowLeft" });
    expect(thumb).toHaveAttribute("aria-valuenow", "359");
    expect(getRangePath(container)?.getAttribute("d")).toBe(arcAt359);
  });

  test("keeps a single arc on End for partial-arc sliders", () => {
    const { container } = render(
      <Parts.AngleSlider
        defaultValue={[50]}
        min={0}
        max={100}
        startAngle={-135}
        endAngle={135}
      >
        <Parts.AngleSliderTrack>
          <Parts.AngleSliderRange />
        </Parts.AngleSliderTrack>
        <Parts.AngleSliderThumb />
      </Parts.AngleSlider>,
    );

    const thumb = screen.getByRole("slider");
    fireEvent.focus(thumb);
    fireEvent.keyDown(thumb, { key: "End" });

    expect(thumb).toHaveAttribute("aria-valuenow", "100");
    const d = getRangePath(container)?.getAttribute("d") ?? "";
    expect(d.match(/ A /g)).toHaveLength(1);
    expect(d).toContain("A 60 60 0 1 1");
    expect(d).not.toContain("Z");
  });

  test("draws the range between the thumb and min when inverted", () => {
    const { container } = render(
      <Parts.AngleSlider defaultValue={[90]} min={0} max={360} inverted>
        <Parts.AngleSliderTrack>
          <Parts.AngleSliderRange />
        </Parts.AngleSliderTrack>
        <Parts.AngleSliderThumb />
      </Parts.AngleSlider>,
    );

    const d = getRangePath(container)?.getAttribute("d") ?? "";
    const match =
      /^M ([\d.-]+) ([\d.-]+) A 60 60 0 0 1 ([\d.-]+) ([\d.-]+)$/.exec(d);
    expect(match).not.toBeNull();
    expect(Number(match?.[1])).toBeCloseTo(20, 5);
    expect(Number(match?.[2])).toBeCloseTo(80, 5);
    expect(Number(match?.[3])).toBeCloseTo(80, 5);
    expect(Number(match?.[4])).toBeCloseTo(20, 5);
  });
});
