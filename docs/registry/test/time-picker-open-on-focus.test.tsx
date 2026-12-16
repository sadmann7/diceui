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
  ["radix", RadixTimePicker],
  ["base", BaseTimePicker],
  ["ui-sdk", UiSdkTimePicker],
])(
  "TimePicker (%s) openOnFocus",
  (
    _,
    {
      TimePicker,
      TimePickerContent,
      TimePickerHour,
      TimePickerInput,
      TimePickerInputGroup,
      TimePickerTrigger,
    },
  ) => {
    test("stays open when another segment is pressed", async () => {
      const onOpenChange = vi.fn();
      render(
        <TimePicker locale="en-GB" openOnFocus onOpenChange={onOpenChange}>
          <TimePickerInputGroup>
            <TimePickerInput segment="hour" aria-label="Hour" />
            <TimePickerInput segment="minute" aria-label="Minute" />
          </TimePickerInputGroup>
          <TimePickerContent>
            <TimePickerHour />
          </TimePickerContent>
        </TimePicker>,
      );

      await act(async () => {
        screen.getByLabelText("Hour").focus();
      });
      expect(onOpenChange).toHaveBeenLastCalledWith(true);

      const minute = screen.getByLabelText("Minute");
      await act(async () => {
        fireEvent.pointerDown(minute);
        fireEvent.mouseDown(minute);
        fireEvent.pointerUp(minute);
        fireEvent.mouseUp(minute);
        fireEvent.click(minute);
        await new Promise((resolve) => setTimeout(resolve, 50));
      });

      expect(onOpenChange).not.toHaveBeenCalledWith(false);
    });

    test("closes when focus moves outside the input group", async () => {
      const onOpenChange = vi.fn();
      render(
        <>
          <TimePicker locale="en-GB" openOnFocus onOpenChange={onOpenChange}>
            <TimePickerInputGroup>
              <TimePickerInput segment="hour" aria-label="Hour" />
              <TimePickerInput segment="minute" aria-label="Minute" />
              <TimePickerTrigger aria-label="Open" />
            </TimePickerInputGroup>
            <TimePickerContent>
              <TimePickerHour />
            </TimePickerContent>
          </TimePicker>
          <button type="button">Outside</button>
        </>,
      );

      for (const element of [
        screen.getByLabelText("Hour"),
        screen.getByLabelText("Minute"),
        screen.getByLabelText("Open"),
        screen.getByRole("button", { name: "Outside" }),
      ]) {
        await act(async () => {
          element.focus();
          await new Promise((resolve) => setTimeout(resolve, 50));
        });
      }

      expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([
        true,
        false,
      ]);
    });

    test.each(["hour", "period"] as const)(
      "closes and focuses the trigger on Escape in the %s segment",
      async (segment) => {
        const onOpenChange = vi.fn();
        render(
          <TimePicker locale="en-US" openOnFocus onOpenChange={onOpenChange}>
            <TimePickerInputGroup>
              <TimePickerInput segment={segment} aria-label="Segment" />
              <TimePickerTrigger aria-label="Open" />
            </TimePickerInputGroup>
            <TimePickerContent>
              <TimePickerHour />
            </TimePickerContent>
          </TimePicker>,
        );

        const input = screen.getByLabelText("Segment");
        await act(async () => {
          input.focus();
          await new Promise((resolve) => setTimeout(resolve, 50));
        });
        await act(async () => {
          fireEvent.keyDown(input, { key: "Escape" });
          await new Promise((resolve) => setTimeout(resolve, 50));
        });

        expect(onOpenChange).toHaveBeenLastCalledWith(false);
        expect(screen.getByLabelText("Open")).toHaveFocus();
      },
    );
  },
);

describe("TimePicker (base) openOnFocus Tab", () => {
  test("moves focus from the last segment to the trigger", async () => {
    const {
      TimePicker,
      TimePickerContent,
      TimePickerHour,
      TimePickerInput,
      TimePickerInputGroup,
      TimePickerTrigger,
    } = BaseTimePicker;
    const onOpenChange = vi.fn();
    render(
      <TimePicker locale="en-GB" openOnFocus onOpenChange={onOpenChange}>
        <TimePickerInputGroup>
          <TimePickerInput segment="hour" aria-label="Hour" />
          <TimePickerInput segment="minute" aria-label="Minute" />
          <TimePickerTrigger aria-label="Open" />
        </TimePickerInputGroup>
        <TimePickerContent>
          <TimePickerHour />
        </TimePickerContent>
      </TimePicker>,
    );

    const hour = screen.getByLabelText("Hour");
    const minute = screen.getByLabelText("Minute");
    await act(async () => {
      hour.focus();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fireEvent.keyDown(hour, { key: "Tab" })).toBe(true);

    await act(async () => {
      minute.focus();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    await act(async () => {
      fireEvent.keyDown(minute, { key: "Tab" });
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(screen.getByLabelText("Open")).toHaveFocus();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
