import "@testing-library/jest-dom/vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, test, vi } from "vitest";

import * as BaseTimePicker from "@/registry/bases/base/ui/time-picker";
import * as RadixTimePicker from "@/registry/bases/radix/ui/time-picker";
import * as UiSdkTimePicker from "@/registry/bases/ui-sdk/ui/time-picker";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe.each([
  ["radix", RadixTimePicker],
  ["base", BaseTimePicker],
  ["ui-sdk", UiSdkTimePicker],
])(
  "TimePicker (%s) partial time",
  (_, { TimePicker, TimePickerInput, TimePickerInputGroup }) => {
    function renderTimePicker(
      props: Partial<React.ComponentProps<typeof TimePicker>> = {},
    ) {
      const onValueChange = vi.fn();
      const { container } = render(
        <form>
          <TimePicker
            locale="en-GB"
            name="time"
            onValueChange={onValueChange}
            {...props}
          >
            <TimePickerInputGroup>
              <TimePickerInput segment="hour" aria-label="Hour" />
              <TimePickerInput segment="minute" aria-label="Minute" />
            </TimePickerInputGroup>
          </TimePicker>
          <button type="button">Outside</button>
        </form>,
      );
      const form = container.querySelector("form") as HTMLFormElement;
      return {
        user: userEvent.setup(),
        onValueChange,
        getSubmitted: () => new FormData(form).get("time"),
      };
    }

    function ControlledTimePicker({
      onValueChange,
      ...props
    }: React.ComponentProps<typeof TimePicker>) {
      const [value, setValue] = React.useState("09:30");
      return (
        <>
          <TimePicker
            locale="en-GB"
            value={value}
            onValueChange={(nextValue) => {
              onValueChange?.(nextValue);
              setValue(nextValue);
            }}
            {...props}
          >
            <TimePickerInputGroup>
              <TimePickerInput segment="hour" aria-label="Hour" />
              <TimePickerInput segment="minute" aria-label="Minute" />
            </TimePickerInputGroup>
          </TimePicker>
          <button type="button" onClick={() => setValue("14:45")}>
            Set
          </button>
        </>
      );
    }

    function getSegments() {
      return ["Hour", "Minute"].map(
        (name) => screen.getByLabelText<HTMLInputElement>(name).value,
      );
    }

    test("submits nothing until the typed time is complete", async () => {
      const { user, onValueChange, getSubmitted } = renderTimePicker();

      await user.click(screen.getByLabelText("Hour"));
      await user.keyboard("9");

      expect(getSegments()).toEqual(["09", "--"]);
      expect(getSubmitted()).toBe("");
      expect(onValueChange).not.toHaveBeenCalled();

      await user.keyboard("41");

      expect(getSegments()).toEqual(["09", "41"]);
      expect(getSubmitted()).toBe("09:41");
      expect(onValueChange).toHaveBeenLastCalledWith("09:41");
    });

    test("empties the value when a segment is cleared, and keeps the rest", async () => {
      const { user, onValueChange, getSubmitted } = renderTimePicker({
        defaultValue: "09:30",
      });

      await user.click(screen.getByLabelText("Minute"));
      await user.keyboard("{Backspace}");
      await user.click(screen.getByRole("button", { name: "Outside" }));
      await act(async () => {});

      expect(getSegments()).toEqual(["09", "--"]);
      expect(getSubmitted()).toBe("");
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("");

      await user.click(screen.getByLabelText("Minute"));
      await user.keyboard("15");

      expect(getSubmitted()).toBe("09:15");
    });

    test("keeps a cleared segment beside the rest of a controlled time", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<ControlledTimePicker onValueChange={onValueChange} />);

      await user.click(screen.getByLabelText("Minute"));
      await user.keyboard("{Backspace}");

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("");
      expect(getSegments()).toEqual(["09", "--"]);

      await user.click(screen.getByRole("button", { name: "Set" }));

      expect(getSegments()).toEqual(["14", "45"]);
    });

    test("shows the controlled time when the parent refuses to empty it", async () => {
      const { user, onValueChange } = renderTimePicker({ value: "09:30" });

      await user.click(screen.getByLabelText("Minute"));
      await user.keyboard("{Backspace}");
      await user.click(screen.getByRole("button", { name: "Outside" }));

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("");
      expect(getSegments()).toEqual(["09", "30"]);
    });

    test("makes room for placeholders with wide letters", () => {
      renderTimePicker({ segmentPlaceholder: { hour: "hh", minute: "mm" } });

      const { style } = screen.getByRole("group");

      expect(style.getPropertyValue("--time-picker-hour-input-width")).toBe(
        "2ch",
      );
      expect(style.getPropertyValue("--time-picker-minute-input-width")).toBe(
        "calc(0ch + 1.8em)",
      );
    });
  },
);
