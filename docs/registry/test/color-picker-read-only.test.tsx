import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import * as BaseColorPicker from "@/registry/bases/base/ui/color-picker";
import * as RadixColorPicker from "@/registry/bases/radix/ui/color-picker";
import * as UiSdkColorPicker from "@/registry/bases/ui-sdk/ui/color-picker";

global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.getAnimations ??= () => [];
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => {};

describe.each([
  ["radix", RadixColorPicker],
  ["base", BaseColorPicker],
  ["ui-sdk", UiSdkColorPicker],
])(
  "ColorPicker (%s)",
  (
    _,
    {
      ColorPicker,
      ColorPickerAlphaSlider,
      ColorPickerArea,
      ColorPickerEyeDropper,
      ColorPickerHueSlider,
      ColorPickerInput,
    },
  ) => {
    const open = vi.fn(() => Promise.resolve({ sRGBHex: "#00ff00" }));

    beforeEach(() => {
      window.EyeDropper = class {
        open = open;
      };
    });

    afterEach(() => {
      window.EyeDropper = undefined;
      open.mockClear();
    });

    function renderColorPicker(readOnly: boolean) {
      const onValueChange = vi.fn();
      const { container } = render(
        <ColorPicker
          inline
          readOnly={readOnly}
          defaultValue="#ff0000"
          onValueChange={onValueChange}
        >
          <ColorPickerArea />
          <ColorPickerHueSlider />
          <ColorPickerAlphaSlider />
          <ColorPickerEyeDropper />
          <ColorPickerInput />
        </ColorPicker>,
      );
      const area = container.querySelector("[data-slot=color-picker-area]");
      if (!area) throw new Error("Missing the color area");
      return { user: userEvent.setup(), onValueChange, area };
    }

    describe.each([
      { readOnly: false, calls: 1 },
      { readOnly: true, calls: 0 },
    ])("with readOnly $readOnly", ({ readOnly, calls }) => {
      test("the area", () => {
        const { onValueChange, area } = renderColorPicker(readOnly);

        fireEvent.pointerDown(area, { pointerId: 1, clientX: 0, clientY: 10 });

        expect(onValueChange).toHaveBeenCalledTimes(calls);
      });

      test.each([0, 1])("slider %i with the keyboard", async (index) => {
        const { user, onValueChange } = renderColorPicker(readOnly);
        const slider = screen.getAllByRole("slider")[index];
        if (!slider) throw new Error("Missing the slider");

        slider.focus();
        await user.keyboard(index === 0 ? "{ArrowRight}" : "{ArrowLeft}");

        expect(onValueChange).toHaveBeenCalledTimes(calls);
      });

      test("the inputs", async () => {
        const { user, onValueChange } = renderColorPicker(readOnly);
        const alphaInput = screen.getByLabelText(
          "Alpha transparency percentage",
        );

        await user.type(alphaInput, "5", {
          initialSelectionStart: 0,
          initialSelectionEnd: 3,
        });

        expect(onValueChange).toHaveBeenCalledTimes(calls);
        for (const input of screen.getAllByRole("textbox")) {
          expect(input.hasAttribute("readonly")).toBe(readOnly);
        }
      });

      test("the eye dropper", async () => {
        const { user, onValueChange } = renderColorPicker(readOnly);

        await user.click(
          screen.getByRole("button", { name: "Pick a color from the screen" }),
        );

        expect(open).toHaveBeenCalledTimes(calls);
        await vi.waitFor(() =>
          expect(onValueChange).toHaveBeenCalledTimes(calls),
        );
      });
    });

    test("follows a controlled value while read-only", () => {
      function getColorPicker(value: string) {
        return (
          <ColorPicker inline readOnly value={value}>
            <ColorPickerInput withoutAlpha />
          </ColorPicker>
        );
      }
      const { rerender } = render(getColorPicker("#ff0000"));

      rerender(getColorPicker("#0000ff"));

      expect(screen.getByLabelText("Hex color value")).toHaveValue("#0000ff");
    });

    test("reads a hue of 360 as red", () => {
      render(
        <form aria-label="Theme">
          <ColorPicker inline name="color" defaultValue="hsl(360, 100%, 50%)" />
        </form>,
      );

      expect(
        new FormData(screen.getByRole<HTMLFormElement>("form")).get("color"),
      ).toBe("#ff0000");
    });

    test("turns red when 360 is typed as the hue", () => {
      const onValueChange = vi.fn();
      render(
        <ColorPicker
          inline
          defaultFormat="hsl"
          defaultValue="hsl(120, 100%, 50%)"
          onValueChange={onValueChange}
        >
          <ColorPickerInput />
        </ColorPicker>,
      );

      fireEvent.change(screen.getByLabelText("Hue degree (0-360)"), {
        target: { value: "360" },
      });

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(
        "hsl(0, 100%, 50%)",
      );
    });
  },
);
