import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import * as BaseRating from "@/registry/bases/base/ui/rating";
import * as BaseSpeedDial from "@/registry/bases/base/ui/speed-dial";
import * as BaseSwap from "@/registry/bases/base/ui/swap";
import * as RadixRating from "@/registry/bases/radix/ui/rating";
import * as RadixSpeedDial from "@/registry/bases/radix/ui/speed-dial";
import * as RadixSwap from "@/registry/bases/radix/ui/swap";
import * as UiSdkRating from "@/registry/bases/ui-sdk/ui/rating";

describe.each([
  ["radix", RadixSwap, RadixRating, RadixSpeedDial],
  ["base", BaseSwap, BaseRating, BaseSpeedDial],
])(
  "Boolean data attributes (%s)",
  (_, { Swap, SwapOff, SwapOn }, rating, speedDial) => {
    test("renders data-disabled on a disabled swap", () => {
      render(
        <Swap disabled>
          <SwapOn>On</SwapOn>
          <SwapOff>Off</SwapOff>
        </Swap>,
      );

      expect(screen.getByRole("button")).toHaveAttribute("data-disabled", "");
    });

    test("leaves data-disabled off when enabled", () => {
      render(
        <Swap>
          <SwapOn>On</SwapOn>
          <SwapOff>Off</SwapOff>
        </Swap>,
      );

      expect(screen.getByRole("button")).not.toHaveAttribute("data-disabled");
    });

    test("toggles data-disabled as a presence attribute on speed dial", () => {
      const { container, rerender } = render(
        <speedDial.SpeedDial>
          <speedDial.SpeedDialTrigger>Open</speedDial.SpeedDialTrigger>
        </speedDial.SpeedDial>,
      );

      const root = container.querySelector('[data-slot="speed-dial"]');
      expect(root).not.toHaveAttribute("data-disabled");

      rerender(
        <speedDial.SpeedDial disabled>
          <speedDial.SpeedDialTrigger>Open</speedDial.SpeedDialTrigger>
        </speedDial.SpeedDial>,
      );

      expect(root).toHaveAttribute("data-disabled", "");
    });
  },
);

describe.each([
  ["radix", RadixRating],
  ["base", BaseRating],
  ["ui-sdk", UiSdkRating],
])("Rating data attributes (%s)", (_, rating) => {
  test("renders data-disabled and data-readonly", () => {
    render(
      <rating.Rating disabled readOnly>
        <rating.RatingItem />
      </rating.Rating>,
    );

    const root = screen.getByRole("radiogroup");
    expect(root).toHaveAttribute("data-disabled", "");
    expect(root).toHaveAttribute("data-readonly", "");
    expect(screen.getByRole("radio")).toHaveAttribute("data-disabled", "");
  });
});
