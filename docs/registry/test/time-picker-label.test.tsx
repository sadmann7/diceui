import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";

import * as BaseTimePicker from "@/registry/bases/base/ui/time-picker";
import * as RadixTimePicker from "@/registry/bases/radix/ui/time-picker";
import * as UiSdkTimePicker from "@/registry/bases/ui-sdk/ui/time-picker";

describe.each([
  ["radix", RadixTimePicker],
  ["base", BaseTimePicker],
  ["ui-sdk", UiSdkTimePicker],
])(
  "TimePicker (%s) label",
  (
    _,
    { TimePicker, TimePickerInput, TimePickerInputGroup, TimePickerLabel },
  ) => {
    function renderTimePicker() {
      return render(
        <>
          <TimePicker locale="en-GB" id="meeting-time" defaultValue="10:30">
            <TimePickerLabel>Meeting time</TimePickerLabel>
            <TimePickerInputGroup>
              <TimePickerInput segment="hour" aria-label="Hour" />
              <TimePickerInput segment="minute" aria-label="Minute" />
            </TimePickerInputGroup>
          </TimePicker>
          <TimePicker locale="en-GB">
            <TimePickerLabel id="other-time-label">Other time</TimePickerLabel>
            <TimePickerInputGroup>
              <TimePickerInput segment="hour" aria-label="Other hour" />
            </TimePickerInputGroup>
          </TimePicker>
        </>,
      );
    }

    test("names the input group", () => {
      renderTimePicker();

      expect(
        screen.getByRole("group", { name: "Meeting time" }),
      ).toContainElement(screen.getByLabelText("Hour"));
      expect(
        screen.getByRole("group", { name: "Other time" }),
      ).toContainElement(screen.getByLabelText("Other hour"));
    });

    test("focuses the first segment when the label is clicked", async () => {
      renderTimePicker();

      await userEvent.setup().click(screen.getByText("Meeting time"));

      expect(screen.getByLabelText("Hour")).toHaveFocus();
    });

    test("puts the id on the root", () => {
      const { container } = renderTimePicker();

      expect(container.querySelector("#meeting-time")).toHaveAttribute(
        "data-slot",
        "time-picker",
      );
    });
  },
);
