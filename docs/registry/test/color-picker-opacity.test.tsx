import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, test, vi } from "vitest";

import * as BaseColorPicker from "@/registry/bases/base/ui/color-picker";
import * as RadixColorPicker from "@/registry/bases/radix/ui/color-picker";
import * as UiSdkColorPicker from "@/registry/bases/ui-sdk/ui/color-picker";

global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe.each([
  ["radix", RadixColorPicker],
  ["base", BaseColorPicker],
  ["ui-sdk", UiSdkColorPicker],
])(
  "ColorPicker (%s) opacity",
  (_, { ColorPicker, ColorPickerInput, ColorPickerSwatch }) => {
    function getAlphaInput() {
      return screen.getByLabelText("Alpha transparency percentage");
    }

    function getSubmitted() {
      const form = screen.getByRole<HTMLFormElement>("form");
      return new FormData(form).get("color");
    }

    test.each([
      { defaultValue: "rgba(12, 130, 246, 0.5)", submitted: "#0c82f680" },
      { defaultValue: "#0c82f680", submitted: "#0c82f680" },
      { defaultValue: "#f008", submitted: "#ff000088" },
      { defaultValue: "rgb(12, 130, 246)", submitted: "#0c82f6" },
      { defaultValue: "#0c82f6", submitted: "#0c82f6" },
    ])("submits $defaultValue as $submitted", ({ defaultValue, submitted }) => {
      render(
        <form aria-label="Theme">
          <ColorPicker inline name="color" defaultValue={defaultValue} />
        </form>,
      );

      expect(getSubmitted()).toBe(submitted);
    });

    test("submits an opacity picked after mount", () => {
      render(
        <form aria-label="Theme">
          <ColorPicker inline name="color" defaultValue="#ff0000">
            <ColorPickerInput />
          </ColorPicker>
        </form>,
      );

      fireEvent.change(getAlphaInput(), { target: { value: "50" } });

      expect(getSubmitted()).toBe("#ff000080");
    });

    test("reports the opacity in a hex value", () => {
      const onValueChange = vi.fn();
      render(
        <ColorPicker
          inline
          defaultValue="#ff0000"
          onValueChange={onValueChange}
        >
          <ColorPickerInput />
          <ColorPickerSwatch />
        </ColorPicker>,
      );

      fireEvent.change(getAlphaInput(), { target: { value: "50" } });

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("#ff000080");
      expect(
        screen.getByRole("img", { name: "Current color: #ff000080" }),
      ).toBeInTheDocument();
    });

    test.each(["#00ff0080", "#0f08"])(
      "ignores %s typed into the hex field",
      (typed) => {
        const onValueChange = vi.fn();
        render(
          <ColorPicker
            inline
            defaultValue="#ff0000"
            onValueChange={onValueChange}
          >
            <ColorPickerInput />
          </ColorPicker>,
        );

        fireEvent.change(screen.getByLabelText("Hex color value"), {
          target: { value: typed },
        });

        expect(onValueChange).not.toHaveBeenCalled();
      },
    );

    test("keeps the opacity of a controlled hex value across a round trip", () => {
      const onValueChange = vi.fn();
      function Demo() {
        const [value, setValue] = React.useState("#ff0000");
        return (
          <ColorPicker
            inline
            value={value}
            onValueChange={(nextValue) => {
              onValueChange(nextValue);
              setValue(nextValue);
            }}
          >
            <ColorPickerInput />
          </ColorPicker>
        );
      }
      render(<Demo />);

      for (let alpha = 99; alpha >= 0; alpha--) {
        fireEvent.change(getAlphaInput(), { target: { value: String(alpha) } });
        fireEvent.blur(getAlphaInput());
        expect(getAlphaInput()).toHaveValue(String(alpha));
      }
      expect(onValueChange).toHaveBeenCalledTimes(100);
    });

    test("becomes opaque again when a controlled value is reset", () => {
      function Demo() {
        const [value, setValue] = React.useState("#3b82f6");
        return (
          <>
            <ColorPicker inline value={value} onValueChange={setValue}>
              <ColorPickerInput />
            </ColorPicker>
            <button type="button" onClick={() => setValue("#3b82f6")}>
              Reset
            </button>
          </>
        );
      }
      render(<Demo />);
      fireEvent.change(getAlphaInput(), { target: { value: "50" } });
      fireEvent.blur(getAlphaInput());

      fireEvent.click(screen.getByRole("button", { name: "Reset" }));

      expect(getAlphaInput()).toHaveValue("100");
    });
  },
);
