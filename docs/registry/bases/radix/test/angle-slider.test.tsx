import "@testing-library/jest-dom/vitest";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import * as BaseAngleSlider from "@/registry/bases/base/ui/angle-slider";
import * as RadixAngleSlider from "@/registry/bases/radix/ui/angle-slider";

afterEach(cleanup);

const bases = [
  ["radix", RadixAngleSlider],
  ["base", BaseAngleSlider],
] as const;

describe.each(bases)("AngleSlider (%s)", (_baseName, Parts) => {
  test("draws the range between the thumb and min when inverted", () => {
    const { container } = render(
      <Parts.AngleSlider defaultValue={[90]} min={0} max={360} inverted>
        <Parts.AngleSliderTrack>
          <Parts.AngleSliderRange />
        </Parts.AngleSliderTrack>
        <Parts.AngleSliderThumb />
      </Parts.AngleSlider>,
    );

    const d =
      container
        .querySelector('[data-slot="angle-slider-range"]')
        ?.getAttribute("d") ?? "";
    const match =
      /^M ([\d.-]+) ([\d.-]+) A 60 60 0 0 1 ([\d.-]+) ([\d.-]+)$/.exec(d);
    expect(match).not.toBeNull();
    expect(Number(match?.[1])).toBeCloseTo(20, 5);
    expect(Number(match?.[2])).toBeCloseTo(80, 5);
    expect(Number(match?.[3])).toBeCloseTo(80, 5);
    expect(Number(match?.[4])).toBeCloseTo(20, 5);
  });
});
