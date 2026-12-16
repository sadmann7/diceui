import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as BaseColorPicker from "@/registry/bases/base/ui/color-picker";
import * as BaseEditable from "@/registry/bases/base/ui/editable";
import * as BaseMarquee from "@/registry/bases/base/ui/marquee";
import * as RadixColorPicker from "@/registry/bases/radix/ui/color-picker";
import * as RadixEditable from "@/registry/bases/radix/ui/editable";
import * as RadixMarquee from "@/registry/bases/radix/ui/marquee";
import * as UiSdkColorPicker from "@/registry/bases/ui-sdk/ui/color-picker";
import * as UiSdkEditable from "@/registry/bases/ui-sdk/ui/editable";
import * as UiSdkMarquee from "@/registry/bases/ui-sdk/ui/marquee";

const originalEyeDropper = window.EyeDropper;

afterEach(() => {
  window.EyeDropper = originalEyeDropper;
});

describe.each([
  ["radix", RadixEditable],
  ["base", BaseEditable],
  ["ui-sdk", UiSdkEditable],
])("EditableTrigger consumer event handlers (%s)", (_, editable) => {
  test("calls consumer onClick and onDoubleClick without dropping them", () => {
    const onClick = vi.fn();
    const onDoubleClick = vi.fn();
    const onEditingChange = vi.fn();

    render(
      <editable.Editable
        defaultValue="Hello"
        triggerMode="dblclick"
        onEditingChange={onEditingChange}
      >
        <editable.EditableArea>
          <editable.EditablePreview />
          <editable.EditableInput />
        </editable.EditableArea>
        <editable.EditableTrigger
          onClick={onClick}
          onDoubleClick={onDoubleClick}
        >
          Edit
        </editable.EditableTrigger>
      </editable.Editable>,
    );

    const trigger = screen.getByRole("button", { name: "Edit" });
    fireEvent.click(trigger);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onEditingChange).not.toHaveBeenCalled();

    fireEvent.doubleClick(trigger);
    expect(onDoubleClick).toHaveBeenCalledTimes(1);
    expect(onEditingChange).toHaveBeenCalledWith(true);
  });
});

describe.each([
  ["radix", RadixMarquee],
  ["base", BaseMarquee],
  ["ui-sdk", UiSdkMarquee],
])("Marquee consumer event handlers (%s)", (_, marquee) => {
  test("calls consumer onKeyDown regardless of pauseOnKeyboard", () => {
    const onKeyDown = vi.fn();

    render(
      <marquee.Marquee onKeyDown={onKeyDown}>
        <marquee.MarqueeContent>
          <marquee.MarqueeItem>Item</marquee.MarqueeItem>
        </marquee.MarqueeContent>
      </marquee.Marquee>,
    );

    fireEvent.keyDown(screen.getByRole("marquee"), { key: "Enter" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });
});

describe.each([
  ["radix", RadixColorPicker],
  ["base", BaseColorPicker],
  ["ui-sdk", UiSdkColorPicker],
])("ColorPickerEyeDropper consumer event handlers (%s)", (_, colorPicker) => {
  test("calls consumer onClick and respects defaultPrevented", () => {
    const open = vi.fn(async () => ({ sRGBHex: "#ff0000" }));
    window.EyeDropper = class {
      open = open;
    };

    const onClick = vi.fn((event: React.MouseEvent) => {
      event.preventDefault();
    });

    render(
      <colorPicker.ColorPicker defaultValue="#000000">
        <colorPicker.ColorPickerEyeDropper onClick={onClick}>
          Pick
        </colorPicker.ColorPickerEyeDropper>
      </colorPicker.ColorPicker>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Pick" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
  });
});

describe("ColorPicker slider consumer event handlers (base)", () => {
  test.each([
    ["hue", BaseColorPicker.ColorPickerHueSlider],
    ["alpha", BaseColorPicker.ColorPickerAlphaSlider],
  ])("lets consumer onValueChange cancel the %s change", (_, Slider) => {
    const onColorChange = vi.fn();
    const onValueChange = vi.fn(
      (
        _value: number | readonly number[],
        eventDetails: { cancel: () => void },
      ) => {
        eventDetails.cancel();
      },
    );

    render(
      <BaseColorPicker.ColorPicker
        defaultValue="#00ff00"
        onValueChange={onColorChange}
      >
        <Slider onValueChange={onValueChange} />
      </BaseColorPicker.ColorPicker>,
    );

    const slider = screen.getByRole("slider");
    const initialValue = slider.getAttribute("aria-valuenow");
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onColorChange).not.toHaveBeenCalled();
    expect(slider).toHaveAttribute("aria-valuenow", initialValue);
  });
});
