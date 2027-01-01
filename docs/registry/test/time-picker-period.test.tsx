import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
  "TimePicker (%s) period",
  (_, { TimePicker, TimePickerInput, TimePickerInputGroup }) => {
    function renderTimePicker(defaultValue?: string) {
      const onValueChange = vi.fn();
      const { container } = render(
        <form>
          <TimePicker
            locale="en-US"
            name="time"
            defaultValue={defaultValue}
            onValueChange={onValueChange}
          >
            <TimePickerInputGroup>
              <TimePickerInput segment="hour" aria-label="Hour" />
              <TimePickerInput segment="minute" aria-label="Minute" />
              <TimePickerInput segment="period" aria-label="Period" />
            </TimePickerInputGroup>
          </TimePicker>
          <button type="button">Outside</button>
        </form>,
      );
      return {
        user: userEvent.setup(),
        onValueChange,
        getFormValue: () =>
          container.querySelector<HTMLInputElement>('input[name="time"]')
            ?.value,
      };
    }

    test.each(["p", "a", "2", "{ArrowUp}", "{ArrowDown}"])(
      "keeps an empty picker empty when the period gets %s",
      async (keys) => {
        const { user, onValueChange, getFormValue } = renderTimePicker();

        await user.click(screen.getByLabelText("Period"));
        await user.keyboard(keys);
        await user.click(screen.getByRole("button", { name: "Outside" }));

        expect(onValueChange).not.toHaveBeenCalled();
        expect(getFormValue()).toBe("");
      },
    );

    test.each([
      ["Hour", "10"],
      ["Minute", "30"],
      ["Period", "AM"],
    ])("keeps %s selected after an ignored key", async (label, value) => {
      const { user } = renderTimePicker("10:30");
      const input = screen.getByLabelText<HTMLInputElement>(label);

      await user.click(input);
      await user.keyboard("x");

      expect(input).toHaveValue(value);
      expect([input.selectionStart, input.selectionEnd]).toEqual([0, 2]);
    });

    test.each(["{Backspace}", "{Delete}"])(
      "keeps showing the period of the time after %s",
      async (key) => {
        const { user, onValueChange, getFormValue } = renderTimePicker("22:30");
        const input = screen.getByLabelText<HTMLInputElement>("Period");

        await user.click(input);
        await user.keyboard(key);

        expect(input).toHaveValue("PM");
        expect([input.selectionStart, input.selectionEnd]).toEqual([0, 2]);
        expect(onValueChange).not.toHaveBeenCalled();

        await user.keyboard("{ArrowUp}");

        expect(input).toHaveValue("AM");
        expect(getFormValue()).toBe("10:30");
      },
    );

    test("shows no period while the picker is empty", async () => {
      const { user } = renderTimePicker();

      await user.click(screen.getByLabelText("Period"));
      await user.keyboard("p");

      expect(screen.getByLabelText("Period")).toHaveValue("--");
    });

    test.each(["Hour", "Minute", "Period"])(
      "leaves %s on Escape",
      async (label) => {
        const { user, onValueChange } = renderTimePicker("10:30");

        await user.click(screen.getByLabelText(label));
        await user.keyboard("{Escape}");

        expect(document.body).toHaveFocus();
        expect(onValueChange).not.toHaveBeenCalled();
      },
    );

    test.each(["{Escape}", "{Tab}"])(
      "asks for a refused period once when %s leaves the field",
      async (key) => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(
          <TimePicker
            locale="en-US"
            value="10:30"
            onValueChange={onValueChange}
          >
            <TimePickerInputGroup>
              <TimePickerInput segment="period" aria-label="Period" />
            </TimePickerInputGroup>
          </TimePicker>,
        );

        await user.click(screen.getByLabelText("Period"));
        await user.keyboard(`p${key}`);

        expect(screen.getByLabelText("Period")).not.toHaveFocus();
        expect(onValueChange).toHaveBeenCalledExactlyOnceWith("22:30");
      },
    );

    test("changes the period once the picker has an hour", async () => {
      const { user, onValueChange, getFormValue } = renderTimePicker("10:30");

      await user.click(screen.getByLabelText("Period"));
      await user.keyboard("p");

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("22:30");
      expect(getFormValue()).toBe("22:30");
    });
  },
);
