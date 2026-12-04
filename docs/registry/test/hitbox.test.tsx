import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { Hitbox as BaseHitbox } from "@/registry/bases/base/components/hitbox";
import BaseHitboxDebugDemo from "@/registry/bases/base/examples/hitbox-debug-demo";
import BaseHitboxDemo from "@/registry/bases/base/examples/hitbox-demo";
import BaseHitboxPositionsDemo from "@/registry/bases/base/examples/hitbox-positions-demo";
import BaseHitboxRadiiDemo from "@/registry/bases/base/examples/hitbox-radii-demo";
import BaseHitboxSizesDemo from "@/registry/bases/base/examples/hitbox-sizes-demo";
import { Checkbox as BaseCheckbox } from "@/registry/bases/base/ui/checkbox";
import { Hitbox as RadixHitbox } from "@/registry/bases/radix/components/hitbox";
import RadixHitboxDebugDemo from "@/registry/bases/radix/examples/hitbox-debug-demo";
import RadixHitboxDemo from "@/registry/bases/radix/examples/hitbox-demo";
import RadixHitboxPositionsDemo from "@/registry/bases/radix/examples/hitbox-positions-demo";
import RadixHitboxRadiiDemo from "@/registry/bases/radix/examples/hitbox-radii-demo";
import RadixHitboxSizesDemo from "@/registry/bases/radix/examples/hitbox-sizes-demo";
import { Checkbox as RadixCheckbox } from "@/registry/bases/radix/ui/checkbox";

afterEach(cleanup);

describe("Hitbox demos", () => {
  test.each([
    ["base hitbox-demo", BaseHitboxDemo, 3],
    ["base hitbox-debug-demo", BaseHitboxDebugDemo, 2],
    ["base hitbox-positions-demo", BaseHitboxPositionsDemo, 7],
    ["base hitbox-radii-demo", BaseHitboxRadiiDemo, 5],
    ["base hitbox-sizes-demo", BaseHitboxSizesDemo, 4],
    ["radix hitbox-demo", RadixHitboxDemo, 3],
    ["radix hitbox-debug-demo", RadixHitboxDebugDemo, 2],
    ["radix hitbox-positions-demo", RadixHitboxPositionsDemo, 7],
    ["radix hitbox-radii-demo", RadixHitboxRadiiDemo, 5],
    ["radix hitbox-sizes-demo", RadixHitboxSizesDemo, 4],
  ])(
    "%s applies hitbox classes directly to each checkbox without a wrapper",
    (_name, Demo, expectedCount) => {
      render(<Demo />);

      const checkboxes = screen.getAllByRole("checkbox");
      expect(checkboxes).toHaveLength(expectedCount);

      for (const checkbox of checkboxes) {
        expect(checkbox).toHaveClass("after:absolute", "after:content-['']");
        expect(checkbox).toHaveAttribute("data-slot", "checkbox");
        expect(checkbox.parentElement).not.toHaveAttribute(
          "data-slot",
          "hitbox",
        );
        expect(checkbox.parentElement).not.toHaveClass("after:absolute");
      }
    },
  );
});

describe.each([
  [
    "base wrapping",
    (props: React.ComponentProps<typeof BaseHitbox>) => (
      <BaseHitbox {...props}>
        <BaseCheckbox />
      </BaseHitbox>
    ),
  ],
  [
    "base render",
    (props: React.ComponentProps<typeof BaseHitbox>) => (
      <BaseHitbox {...props} render={<BaseCheckbox />} />
    ),
  ],
  [
    "radix",
    (props: React.ComponentProps<typeof RadixHitbox>) => (
      <RadixHitbox {...props}>
        <RadixCheckbox />
      </RadixHitbox>
    ),
  ],
])("Hitbox (%s)", (_base, renderHitboxCheckbox) => {
  test("merges onto the checkbox and keeps its data-slot", () => {
    render(renderHitboxCheckbox({ position: "all" }));

    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toHaveClass("after:absolute", "after:content-['']");
    expect(checkbox).toHaveAttribute("data-slot", "checkbox");
    expect(checkbox.parentElement).not.toHaveClass("after:absolute");
  });

  test.each([
    "all",
    "top",
    "bottom",
    "left",
    "right",
    "vertical",
    "horizontal",
  ] as const)(
    "replaces the checkbox's default after inset classes for position=%s",
    (position) => {
      render(renderHitboxCheckbox({ position }));

      const checkbox = screen.getByRole("checkbox");
      expect(checkbox).not.toHaveClass("after:-inset-x-3");
      expect(checkbox).not.toHaveClass("after:-inset-y-2");
      expect(checkbox.className).toMatch(/after:inset-\[/);
    },
  );
});
