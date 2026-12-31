import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";

import * as BaseTimePicker from "@/registry/bases/base/ui/time-picker";
import * as RadixTimePicker from "@/registry/bases/radix/ui/time-picker";
import * as UiSdkTimePicker from "@/registry/bases/ui-sdk/ui/time-picker";

Element.prototype.scrollIntoView = vi.fn();
Element.prototype.getAnimations ??= () => [];
HTMLElement.prototype.showPopover ??= function () {};
HTMLElement.prototype.hidePopover ??= function () {};

describe.each([
  ["radix", RadixTimePicker],
  ["base", BaseTimePicker],
  ["ui-sdk", UiSdkTimePicker],
])(
  "TimePicker (%s) read-only",
  (
    _,
    {
      TimePicker,
      TimePickerClear,
      TimePickerContent,
      TimePickerHour,
      TimePickerInput,
      TimePickerInputGroup,
      TimePickerMinute,
      TimePickerPeriod,
      TimePickerTrigger,
    },
  ) => {
    function renderTimePicker(defaultValue: string, defaultOpen = false) {
      const onValueChange = vi.fn();
      render(
        <>
          <TimePicker
            locale="en-US"
            readOnly
            defaultValue={defaultValue}
            defaultOpen={defaultOpen}
            onValueChange={onValueChange}
          >
            <TimePickerInputGroup>
              <TimePickerInput segment="hour" aria-label="Hour" />
              <TimePickerInput segment="minute" aria-label="Minute" />
              <TimePickerInput segment="period" aria-label="Period" />
              <TimePickerTrigger aria-label="Open" />
            </TimePickerInputGroup>
            <TimePickerContent>
              <TimePickerHour />
              <TimePickerMinute />
              <TimePickerPeriod />
              <TimePickerClear />
            </TimePickerContent>
          </TimePicker>
          <button type="button">Outside</button>
        </>,
      );
      return { user: userEvent.setup(), onValueChange };
    }

    function getSegments() {
      return ["Hour", "Minute", "Period"].map(
        (name) => screen.getByLabelText<HTMLInputElement>(name).value,
      );
    }

    test.each([
      ["Hour", "{ArrowUp}"],
      ["Hour", "{ArrowDown}"],
      ["Hour", "{Backspace}"],
      ["Minute", "{Delete}"],
      ["Minute", "5"],
      ["Period", "p"],
      ["Period", "2"],
      ["Period", "{ArrowDown}"],
    ])("keeps the value when %s gets %s", async (segment, keys) => {
      const { user, onValueChange } = renderTimePicker("10:30");

      await user.click(screen.getByLabelText(segment));
      await user.keyboard(keys);

      expect(onValueChange).not.toHaveBeenCalled();
      expect(getSegments()).toEqual(["10", "30", "AM"]);
    });

    test("still moves between segments with the arrow keys", async () => {
      const { user } = renderTimePicker("10:30");

      await user.click(screen.getByLabelText("Hour"));
      await user.keyboard("{ArrowRight}");

      expect(screen.getByLabelText("Minute")).toHaveFocus();
    });

    test("keeps a partial value when a segment loses focus", async () => {
      const { user, onValueChange } = renderTimePicker("10:--");

      await user.click(screen.getByLabelText("Hour"));
      await user.click(screen.getByRole("button", { name: "Outside" }));
      await act(async () => {});

      expect(onValueChange).not.toHaveBeenCalled();
      expect(getSegments()).toEqual(["10", "--", "AM"]);
    });

    test.each(["3", "45", "PM", "Clear"])(
      "keeps the value when %s is pressed in the content",
      async (name) => {
        const { onValueChange } = renderTimePicker("10:30", true);
        await act(async () => {});

        fireEvent.click(screen.getByRole("button", { name, hidden: true }));

        expect(onValueChange).not.toHaveBeenCalled();
        expect(getSegments()).toEqual(["10", "30", "AM"]);
      },
    );

    test("keeps the value when the arrow keys move through a column", async () => {
      const { onValueChange } = renderTimePicker("10:30", true);
      await act(async () => {});

      const selectedHour = document.querySelector(
        '[data-slot="time-picker-hour"] [data-selected]',
      );
      fireEvent.keyDown(selectedHour as Element, { key: "ArrowDown" });

      expect(onValueChange).not.toHaveBeenCalled();
      expect(getSegments()).toEqual(["10", "30", "AM"]);
    });
  },
);
