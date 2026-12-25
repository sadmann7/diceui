import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import * as BaseTimePicker from "@/registry/bases/base/ui/time-picker";
import * as RadixTimePicker from "@/registry/bases/radix/ui/time-picker";
import * as UiSdkTimePicker from "@/registry/bases/ui-sdk/ui/time-picker";

Element.prototype.scrollIntoView = vi.fn();
Element.prototype.getAnimations ??= () => [];
HTMLElement.prototype.showPopover ??= function () {};
HTMLElement.prototype.hidePopover ??= function () {};

describe.each([
  ["radix", RadixTimePicker, { asChild: true, children: <section /> }],
  ["base", BaseTimePicker, { render: <section /> }],
  ["ui-sdk", UiSdkTimePicker, { render: <section /> }],
])(
  "TimePicker (%s) custom column element",
  (
    _,
    {
      TimePicker,
      TimePickerContent,
      TimePickerHour,
      TimePickerInput,
      TimePickerInputGroup,
      TimePickerMinute,
      TimePickerPeriod,
      TimePickerSecond,
      TimePickerTrigger,
    },
    columnProps: object,
  ) => {
    async function renderTimePicker() {
      const onValueChange = vi.fn();
      render(
        <TimePicker
          locale="en-US"
          showSeconds
          defaultOpen
          defaultValue="10:30:15"
          onValueChange={onValueChange}
        >
          <TimePickerInputGroup>
            <TimePickerInput segment="hour" aria-label="Hour" />
            <TimePickerTrigger aria-label="Open" />
          </TimePickerInputGroup>
          <TimePickerContent>
            <TimePickerHour {...columnProps} />
            <TimePickerMinute {...columnProps} />
            <TimePickerSecond {...columnProps} />
            <TimePickerPeriod {...columnProps} />
          </TimePickerContent>
        </TimePicker>,
      );
      await act(async () => {});
      return { onValueChange };
    }

    function getSelected(segment: string) {
      return document.querySelector(
        `section[data-slot="time-picker-${segment}"] [data-selected]`,
      );
    }

    test.each([
      ["hour", 12],
      ["minute", 60],
      ["second", 60],
      ["period", 2],
    ])("renders the %s items inside the element", async (segment, count) => {
      await renderTimePicker();

      const column = document.querySelector(
        `section[data-slot="time-picker-${segment}"]`,
      );
      expect(column?.querySelectorAll("button")).toHaveLength(count);
    });

    test("selects a value from the element", async () => {
      const { onValueChange } = await renderTimePicker();

      fireEvent.click(screen.getByRole("button", { name: "PM", hidden: true }));

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("22:30:15");
    });

    test("moves between the elements with the arrow keys", async () => {
      await renderTimePicker();
      const focus = vi.spyOn(HTMLElement.prototype, "focus");

      fireEvent.keyDown(getSelected("hour") as Element, { key: "ArrowRight" });
      await act(async () => {});

      expect(focus.mock.contexts).toContain(getSelected("minute"));
      focus.mockRestore();
    });
  },
);
