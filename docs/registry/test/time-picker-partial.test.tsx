import "@testing-library/jest-dom/vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as BaseTimePicker from "@/registry/bases/base/ui/time-picker";
import * as RadixTimePicker from "@/registry/bases/radix/ui/time-picker";
import * as UiSdkTimePicker from "@/registry/bases/ui-sdk/ui/time-picker";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.getAnimations ??= () => [];

describe.each([
  ["radix", RadixTimePicker],
  ["base", BaseTimePicker],
  ["ui-sdk", UiSdkTimePicker],
])(
  "TimePicker (%s) partial time",
  (
    _,
    {
      TimePicker,
      TimePickerContent,
      TimePickerHour,
      TimePickerInput,
      TimePickerInputGroup,
      TimePickerLabel,
      TimePickerMinute,
      TimePickerTrigger,
    },
  ) => {
    afterEach(() => {
      vi.useRealTimers();
    });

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
          <button type="button" onClick={() => setValue("")}>
            Clear
          </button>
        </>
      );
    }

    function getSegments() {
      return ["Hour", "Minute"].map(
        (name) => screen.getByLabelText<HTMLInputElement>(name).value,
      );
    }

    test("shows the rest of the time it fills in after a typed segment", async () => {
      vi.useFakeTimers({ now: new Date(2026, 0, 1, 14, 41), toFake: ["Date"] });
      const { user, onValueChange, getSubmitted } = renderTimePicker();

      await user.click(screen.getByLabelText("Hour"));
      await user.keyboard("9");

      expect(getSegments()).toEqual(["09", "41"]);
      expect(getSubmitted()).toBe("09:41");
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("09:41");
      expect(screen.getByLabelText("Minute")).toHaveFocus();

      await user.keyboard("15");

      expect(getSegments()).toEqual(["09", "15"]);
      expect(getSubmitted()).toBe("09:15");
    });

    test("empties the value when a segment is cleared, and keeps the rest until focus leaves", async () => {
      vi.useFakeTimers({ now: new Date(2026, 0, 1, 8, 15), toFake: ["Date"] });
      const { user, onValueChange, getSubmitted } = renderTimePicker({
        defaultValue: "09:30",
      });

      await user.click(screen.getByLabelText("Minute"));
      await user.keyboard("{Backspace}");
      await user.click(screen.getByLabelText("Hour"));

      expect(getSegments()).toEqual(["09", "--"]);
      expect(getSubmitted()).toBe("");
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("");

      await user.click(screen.getByLabelText("Minute"));
      await user.keyboard("15");

      expect(getSubmitted()).toBe("09:15");

      await user.keyboard("{Backspace}");
      await user.click(screen.getByRole("button", { name: "Outside" }));
      await act(async () => {});

      expect(getSegments()).toEqual(["--", "--"]);
      expect(getSubmitted()).toBe("");
    });

    test.each([
      ["hour", "14"],
      ["minute", "7"],
      ["second", "00"],
    ] as const)(
      "clears the whole %s after its value is typed again",
      async (segment, keys) => {
        const user = userEvent.setup();
        render(
          <TimePicker locale="en-GB" showSeconds defaultValue="14:07:00">
            <TimePickerInputGroup>
              <TimePickerInput segment={segment} aria-label="Segment" />
            </TimePickerInputGroup>
          </TimePicker>,
        );
        const input = screen.getByLabelText("Segment");

        await user.click(input);
        await user.keyboard(`${keys}{Backspace}`);

        expect(input).toHaveValue("--");
      },
    );

    test("clears the whole segment when the next one is disabled", async () => {
      const user = userEvent.setup();
      render(
        <TimePicker locale="en-US" defaultValue="09:30">
          <TimePickerInputGroup>
            <TimePickerInput segment="minute" aria-label="Minute" />
            <TimePickerInput segment="period" aria-label="Period" disabled />
          </TimePickerInputGroup>
        </TimePicker>,
      );
      const minute = screen.getByLabelText("Minute");

      await user.click(minute);
      await user.keyboard("30{Backspace}");

      expect(minute).toHaveValue("--");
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

    test("drops a half-filled time when focus leaves from the trigger or popover", async () => {
      const user = userEvent.setup();
      render(
        <>
          <TimePicker locale="en-GB" defaultValue="09:30">
            <TimePickerInputGroup>
              <TimePickerInput segment="hour" aria-label="Hour" />
              <TimePickerInput segment="minute" aria-label="Minute" />
              <TimePickerTrigger />
            </TimePickerInputGroup>
            <TimePickerContent>
              <TimePickerHour />
              <TimePickerMinute />
            </TimePickerContent>
          </TimePicker>
          <button type="button">Outside</button>
        </>,
      );
      const trigger = document.querySelector(
        "[data-slot=time-picker-trigger]",
      ) as HTMLElement;

      await user.click(screen.getByLabelText("Minute"));
      await user.keyboard("{Backspace}");
      await user.click(trigger);
      await act(async () => {});

      expect(getSegments()).toEqual(["09", "--"]);

      await user.keyboard("{Escape}");
      await act(async () => {});

      expect(getSegments()).toEqual(["09", "--"]);

      act(() => screen.getByText("Outside").focus());

      expect(getSegments()).toEqual(["--", "--"]);
    });

    test("keeps a half-filled time when its label is clicked", async () => {
      const user = userEvent.setup();
      render(
        <div tabIndex={-1}>
          <TimePicker locale="en-GB" defaultValue="09:30">
            <TimePickerLabel>Time</TimePickerLabel>
            <TimePickerInputGroup>
              <TimePickerInput segment="hour" aria-label="Hour" />
              <TimePickerInput segment="minute" aria-label="Minute" />
            </TimePickerInputGroup>
          </TimePicker>
        </div>,
      );

      await user.click(screen.getByLabelText("Minute"));
      await user.keyboard("{Backspace}");
      await user.click(screen.getByText("Time"));

      expect(getSegments()).toEqual(["09", "--"]);
    });

    test("clears a half-filled time when the parent clears the value", async () => {
      const user = userEvent.setup();
      render(<ControlledTimePicker />);

      await user.click(screen.getByLabelText("Minute"));
      await user.keyboard("{Backspace}");
      await user.click(screen.getByRole("button", { name: "Clear" }));

      expect(getSegments()).toEqual(["--", "--"]);
    });

    test("shows the controlled time when the parent refuses to empty it", async () => {
      const { user, onValueChange } = renderTimePicker({ value: "09:30" });

      await user.click(screen.getByLabelText("Minute"));
      await user.keyboard("{Backspace}");
      await user.click(screen.getByRole("button", { name: "Outside" }));

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("");
      expect(getSegments()).toEqual(["09", "30"]);
    });

    test.each(["**", "??", "--"])(
      "types over the placeholder %s",
      async (segmentPlaceholder) => {
        const { user } = renderTimePicker({ segmentPlaceholder });

        await user.click(screen.getByLabelText("Hour"));
        await user.keyboard("1");

        expect(screen.getByLabelText("Hour")).toHaveValue("01");
      },
    );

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
