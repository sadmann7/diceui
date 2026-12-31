import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import * as BaseSegmentedInput from "@/registry/bases/base/ui/segmented-input";
import * as RadixSegmentedInput from "@/registry/bases/radix/ui/segmented-input";
import * as UiSdkSegmentedInput from "@/registry/bases/ui-sdk/ui/segmented-input";

describe.each([
  ["radix", RadixSegmentedInput],
  ["base", BaseSegmentedInput],
  ["ui-sdk", UiSdkSegmentedInput],
])(
  "SegmentedInput (%s) positions",
  (_, { SegmentedInput, SegmentedInputItem }) => {
    function getPositions() {
      return screen
        .getAllByRole("textbox")
        .map((item) => item.getAttribute("data-position"));
    }

    test.each([
      ["first", [false, true, true, true]],
      ["middle", [true, false, true, true]],
      ["last", [true, true, true, false]],
    ])("skips a hidden %s item when it rounds the corners", (_name, shown) => {
      render(
        <SegmentedInput>
          {shown.map((isShown, index) =>
            isShown ? (
              <SegmentedInputItem key={index} aria-label={`Item ${index}`} />
            ) : null,
          )}
        </SegmentedInput>,
      );

      expect(getPositions()).toEqual(["first", "middle", "last"]);
    });

    test("treats the only shown item as isolated", () => {
      const isShown = false;

      render(
        <SegmentedInput>
          {isShown && <SegmentedInputItem aria-label="Hidden" />}
          <SegmentedInputItem aria-label="Shown" />
        </SegmentedInput>,
      );

      expect(getPositions()).toEqual(["isolated"]);
    });

    test("keeps the horizontal offsets out of a vertical group", () => {
      render(
        <SegmentedInput orientation="vertical">
          <SegmentedInputItem aria-label="Street" />
          <SegmentedInputItem aria-label="City" />
          <SegmentedInputItem aria-label="Zip code" />
        </SegmentedInput>,
      );

      const [first, middle, last] = screen.getAllByRole("textbox");
      for (const item of [first, middle, last]) {
        expect(item?.className).not.toMatch(
          /cn-segmented-input-item-position|-ml-px|border-l-0|rounded-[lr]-none/,
        );
      }
      expect(first).toHaveClass("rounded-b-none");
      expect(middle).toHaveClass("-mt-px", "rounded-none", "border-t-0");
      expect(last).toHaveClass("-mt-px", "rounded-t-none", "border-t-0");
    });

    test("joins the items of a horizontal group side by side", () => {
      render(
        <SegmentedInput>
          <SegmentedInputItem aria-label="Red" />
          <SegmentedInputItem aria-label="Green" />
          <SegmentedInputItem aria-label="Blue" />
        </SegmentedInput>,
      );

      const [first, middle, last] = screen.getAllByRole("textbox");
      expect(first).toHaveClass("cn-segmented-input-item-position-first");
      expect(middle).toHaveClass("cn-segmented-input-item-position-middle");
      expect(last).toHaveClass("cn-segmented-input-item-position-last");
      expect(middle).not.toHaveClass("-mt-px");
    });
  },
);
