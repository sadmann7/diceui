import { act, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { beforeAll, describe, expect, test, vi } from "vitest";

import * as BaseAngleSlider from "@/registry/bases/base/ui/angle-slider";
import * as BaseColorPicker from "@/registry/bases/base/ui/color-picker";
import * as BaseEditable from "@/registry/bases/base/ui/editable";
import * as BaseKeyValue from "@/registry/bases/base/ui/key-value";
import * as BasePhoneInput from "@/registry/bases/base/ui/phone-input";
import * as BaseRating from "@/registry/bases/base/ui/rating";
import * as BaseTimePicker from "@/registry/bases/base/ui/time-picker";
import * as RadixAngleSlider from "@/registry/bases/radix/ui/angle-slider";
import * as RadixColorPicker from "@/registry/bases/radix/ui/color-picker";
import * as RadixEditable from "@/registry/bases/radix/ui/editable";
import * as RadixKeyValue from "@/registry/bases/radix/ui/key-value";
import * as RadixPhoneInput from "@/registry/bases/radix/ui/phone-input";
import * as RadixRating from "@/registry/bases/radix/ui/rating";
import * as RadixTimePicker from "@/registry/bases/radix/ui/time-picker";
import * as UiSdkAngleSlider from "@/registry/bases/ui-sdk/ui/angle-slider";
import * as UiSdkColorPicker from "@/registry/bases/ui-sdk/ui/color-picker";
import * as UiSdkEditable from "@/registry/bases/ui-sdk/ui/editable";
import * as UiSdkKeyValue from "@/registry/bases/ui-sdk/ui/key-value";
import * as UiSdkPhoneInput from "@/registry/bases/ui-sdk/ui/phone-input";
import * as UiSdkRating from "@/registry/bases/ui-sdk/ui/rating";
import * as UiSdkTimePicker from "@/registry/bases/ui-sdk/ui/time-picker";

interface FieldProps<T> {
  name: string;
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  readOnly?: boolean;
}

interface Field<T = unknown> {
  defaultValue: T;
  submitted: string;
  render: (props: FieldProps<T>) => React.ReactElement;
  change: () => void;
  getShown: () => unknown;
}

function getField<T>(field: Field<T>) {
  return field as Field;
}

function getValues(label: string) {
  return screen
    .getAllByLabelText<HTMLInputElement>(label)
    .map((input) => input.value);
}

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

describe.each([
  [
    "radix",
    {
      ...RadixAngleSlider,
      ...RadixColorPicker,
      ...RadixEditable,
      ...RadixKeyValue,
      ...RadixPhoneInput,
      ...RadixRating,
      ...RadixTimePicker,
    },
  ],
  [
    "base",
    {
      ...BaseAngleSlider,
      ...BaseColorPicker,
      ...BaseEditable,
      ...BaseKeyValue,
      ...BasePhoneInput,
      ...BaseRating,
      ...BaseTimePicker,
    },
  ],
  [
    "ui-sdk",
    {
      ...UiSdkAngleSlider,
      ...UiSdkColorPicker,
      ...UiSdkEditable,
      ...UiSdkKeyValue,
      ...UiSdkPhoneInput,
      ...UiSdkRating,
      ...UiSdkTimePicker,
    },
  ],
])("Form reset (%s)", (_, ui) => {
  const items = [{ id: "1", key: "API_KEY", value: "dice" }];

  const fields: [string, Field][] = [
    [
      "Editable",
      getField<string>({
        defaultValue: "Kickflip",
        submitted: "Kickflip",
        render: (props) => (
          <ui.Editable {...props}>
            <ui.EditableArea>
              <ui.EditablePreview data-testid="preview" />
              <ui.EditableInput />
            </ui.EditableArea>
          </ui.Editable>
        ),
        change: () => {
          fireEvent.click(screen.getByTestId("preview"));
          const input = screen.getByRole("textbox");
          fireEvent.change(input, { target: { value: "Heelflip" } });
          fireEvent.keyDown(input, { key: "Enter" });
        },
        getShown: () => screen.getByTestId("preview").textContent,
      }),
    ],
    [
      "Rating",
      getField<number>({
        defaultValue: 3,
        submitted: "3",
        render: (props) => (
          <ui.Rating {...props}>
            {[1, 2, 3, 4, 5].map((value) => (
              <ui.RatingItem key={value} />
            ))}
          </ui.Rating>
        ),
        change: () =>
          fireEvent.click(screen.getAllByRole("radio")[4] as HTMLElement),
        getShown: () =>
          screen
            .getAllByRole("radio")
            .filter((star) => star.dataset.state === "full").length,
      }),
    ],
    [
      "TimePicker",
      getField<string>({
        defaultValue: "14:30",
        submitted: "14:30",
        render: (props) => (
          <ui.TimePicker locale="en-GB" {...props}>
            <ui.TimePickerInputGroup>
              <ui.TimePickerInput segment="hour" aria-label="Hour" />
              <ui.TimePickerInput segment="minute" aria-label="Minute" />
            </ui.TimePickerInputGroup>
          </ui.TimePicker>
        ),
        change: () =>
          fireEvent.keyDown(screen.getByLabelText("Hour"), { key: "ArrowUp" }),
        getShown: () => [...getValues("Hour"), ...getValues("Minute")],
      }),
    ],
    [
      "PhoneInput",
      getField<string>({
        defaultValue: "+14155552671",
        submitted: "+14155552671",
        render: (props) => (
          <ui.PhoneInput {...props}>
            <ui.PhoneInputCountrySelect />
            <ui.PhoneInputField aria-label="Phone" />
          </ui.PhoneInput>
        ),
        change: () =>
          fireEvent.change(screen.getByLabelText("Phone"), {
            target: { value: "+442079460958" },
          }),
        getShown: () => [
          ...getValues("Phone"),
          screen.getByRole("button", { name: /^Country: / }).ariaLabel,
        ],
      }),
    ],
    [
      "ColorPicker",
      getField<string>({
        defaultValue: "#ff0000",
        submitted: "#ff0000",
        render: (props) => (
          <ui.ColorPicker inline {...props}>
            <ui.ColorPickerInput withoutAlpha />
          </ui.ColorPicker>
        ),
        change: () => {
          const input = screen.getByLabelText("Hex color value");
          fireEvent.change(input, { target: { value: "#00ff00" } });
          fireEvent.blur(input);
        },
        getShown: () => getValues("Hex color value"),
      }),
    ],
    [
      "KeyValue",
      getField({
        defaultValue: items,
        submitted: JSON.stringify(items),
        render: (props) => (
          <ui.KeyValue {...props}>
            <ui.KeyValueList>
              <ui.KeyValueItem>
                <ui.KeyValueKeyInput aria-label="Key" />
                <ui.KeyValueValueInput aria-label="Value" />
              </ui.KeyValueItem>
            </ui.KeyValueList>
            <ui.KeyValueAdd />
          </ui.KeyValue>
        ),
        change: () => {
          fireEvent.change(screen.getByLabelText("Value"), {
            target: { value: "ui" },
          });
          fireEvent.click(screen.getByRole("button", { name: /add/i }));
        },
        getShown: () => [...getValues("Key"), ...getValues("Value")],
      }),
    ],
    [
      "AngleSlider",
      getField<number[]>({
        defaultValue: [45],
        submitted: "45",
        render: ({ readOnly: _readOnly, ...props }) => (
          <ui.AngleSlider {...props}>
            <ui.AngleSliderThumb />
          </ui.AngleSlider>
        ),
        change: () =>
          fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" }),
        getShown: () => screen.getByRole("slider").ariaValueNow,
      }),
    ],
  ];

  function renderForm(children: React.ReactNode) {
    render(
      <form data-testid="form">
        {children}
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByTestId<HTMLFormElement>("form");
    return {
      form,
      getSubmitted: (name = "field") => new FormData(form).getAll(name),
      reset: () =>
        fireEvent.click(screen.getByRole("button", { name: "Reset" })),
    };
  }

  describe.each(fields)("%s", (_, field) => {
    test("restores the default value", () => {
      const { getSubmitted, reset } = renderForm(
        field.render({ name: "field", defaultValue: field.defaultValue }),
      );
      const shown = field.getShown();

      field.change();
      expect(field.getShown()).not.toEqual(shown);
      expect(getSubmitted()).not.toEqual([field.submitted]);

      reset();

      expect(field.getShown()).toEqual(shown);
      expect(getSubmitted()).toEqual([field.submitted]);
    });

    test("gives a controlled parent the value it started with", () => {
      const onValueChange = vi.fn();
      function Controlled() {
        const [value, setValue] = React.useState(field.defaultValue);
        return field.render({
          name: "field",
          value,
          onValueChange: (nextValue) => {
            onValueChange(nextValue);
            setValue(nextValue);
          },
        });
      }
      const { form, getSubmitted } = renderForm(<Controlled />);
      const shown = field.getShown();
      field.change();
      expect(getSubmitted()).not.toEqual([field.submitted]);
      onValueChange.mockClear();

      act(() => form.reset());

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(field.defaultValue);
      expect(field.getShown()).toEqual(shown);
      expect(getSubmitted()).toEqual([field.submitted]);
    });

    test("restores a field that became read-only", () => {
      function Lockable() {
        const [readOnly, setReadOnly] = React.useState(false);
        return (
          <>
            {field.render({
              name: "field",
              defaultValue: field.defaultValue,
              readOnly,
            })}
            <button type="button" onClick={() => setReadOnly(true)}>
              Lock
            </button>
          </>
        );
      }
      const { getSubmitted, reset } = renderForm(<Lockable />);
      field.change();
      fireEvent.click(screen.getByRole("button", { name: "Lock" }));
      expect(getSubmitted()).not.toEqual([field.submitted]);

      reset();

      expect(getSubmitted()).toEqual([field.submitted]);
    });

    test("keeps the value when another form is reset", () => {
      const { getSubmitted } = renderForm(
        field.render({ name: "field", defaultValue: field.defaultValue }),
      );
      const other = document.createElement("form");
      document.body.append(other);
      field.change();
      const submitted = getSubmitted();

      act(() => other.reset());
      other.remove();

      expect(getSubmitted()).toEqual(submitted);
    });
  });

  test.each([
    ["", ["--", "--"]],
    ["14:30", ["14", "30"]],
    ["14:--", ["14", "--"]],
  ])(
    "restores %j in a TimePicker with a half-filled time",
    (defaultValue, shown) => {
      const { form, getSubmitted } = renderForm(
        <ui.TimePicker locale="en-GB" name="field" defaultValue={defaultValue}>
          <ui.TimePickerInputGroup>
            <ui.TimePickerInput segment="hour" aria-label="Hour" />
            <ui.TimePickerInput segment="minute" aria-label="Minute" />
          </ui.TimePickerInputGroup>
        </ui.TimePicker>,
      );
      const minute = screen.getByLabelText<HTMLInputElement>("Minute");
      act(() => minute.focus());
      fireEvent.keyDown(minute, { key: "ArrowUp" });
      const hour = screen.getByLabelText<HTMLInputElement>("Hour");
      act(() => hour.focus());
      hour.select();
      fireEvent.keyDown(hour, { key: "Backspace" });
      expect(getValues("Hour")).toEqual(["--"]);
      expect(getSubmitted()).toEqual([""]);

      act(() => form.reset());

      expect([...getValues("Hour"), ...getValues("Minute")]).toEqual(shown);
      expect(getSubmitted()).toEqual([defaultValue]);
    },
  );

  test("drops a digit typed in a TimePicker before the reset", () => {
    const { form, getSubmitted } = renderForm(
      <ui.TimePicker locale="en-GB" name="field" defaultValue="14:30">
        <ui.TimePickerInputGroup>
          <ui.TimePickerInput segment="hour" aria-label="Hour" />
          <ui.TimePickerInput segment="minute" aria-label="Minute" />
        </ui.TimePickerInputGroup>
      </ui.TimePicker>,
    );
    const hour = screen.getByLabelText<HTMLInputElement>("Hour");
    act(() => hour.focus());
    fireEvent.change(hour, { target: { value: "1" } });
    expect(hour).toHaveValue("01");

    act(() => form.reset());

    expect(hour).toHaveValue("14");
    expect([hour.selectionStart, hour.selectionEnd]).toEqual([0, 2]);
    act(() => hour.blur());
    expect(getSubmitted()).toEqual(["14:30"]);

    act(() => hour.focus());
    fireEvent.change(hour, { target: { value: "1" } });
    act(() => {
      form.reset();
      hour.blur();
    });

    expect(hour).toHaveValue("14");
    expect(getSubmitted()).toEqual(["14:30"]);
  });

  test("drops text typed in a ColorPicker field before the reset", () => {
    const { form, getSubmitted } = renderForm(
      <ui.ColorPicker inline name="field" defaultValue="#ff0000">
        <ui.ColorPickerInput withoutAlpha />
      </ui.ColorPicker>,
    );
    const input = screen.getByLabelText("Hex color value");

    for (const text of ["#00ff00", "#00"]) {
      fireEvent.change(input, { target: { value: text } });
      expect(input).toHaveValue(text);

      act(() => form.reset());

      expect(input).toHaveValue("#ff0000");
      expect(getSubmitted()).toEqual(["#ff0000"]);
    }
  });

  test("keeps the restored value when an open Editable is canceled", () => {
    const { form, getSubmitted } = renderForm(
      <ui.Editable name="field" defaultValue="Kickflip">
        <ui.EditableArea>
          <ui.EditablePreview data-testid="preview" />
          <ui.EditableInput />
        </ui.EditableArea>
      </ui.Editable>,
    );
    fireEvent.click(screen.getByTestId("preview"));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Heelflip" },
    });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    fireEvent.click(screen.getByTestId("preview"));

    act(() => form.reset());
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });

    expect(screen.getByTestId("preview")).toHaveTextContent("Kickflip");
    expect(getSubmitted()).toEqual(["Kickflip"]);
  });

  test("restores every thumb of a range AngleSlider", () => {
    const onValueChange = vi.fn();
    const { getSubmitted, reset } = renderForm(
      <ui.AngleSlider
        name="field"
        defaultValue={[30, 60]}
        onValueChange={onValueChange}
      >
        <ui.AngleSliderThumb index={0} />
        <ui.AngleSliderThumb index={1} />
      </ui.AngleSlider>,
    );
    const [first, second] = screen.getAllByRole("slider");
    if (!first || !second) throw new Error("Thumbs not rendered");
    fireEvent.keyDown(first, { key: "ArrowLeft" });
    fireEvent.focus(second);
    fireEvent.keyDown(second, { key: "ArrowRight" });
    expect(getSubmitted("field[]")).toEqual(["29", "61"]);
    onValueChange.mockClear();

    reset();

    expect(getSubmitted("field[]")).toEqual(["30", "60"]);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith([30, 60]);
  });

  test("resets an AngleSlider outside the form it belongs to", () => {
    const { form, getSubmitted } = renderForm(null);
    form.id = "settings";
    render(
      <ui.AngleSlider name="field" form="settings" defaultValue={[45]}>
        <ui.AngleSliderThumb />
      </ui.AngleSlider>,
    );
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
    expect(getSubmitted()).toEqual(["46"]);

    act(() => form.reset());

    expect(getSubmitted()).toEqual(["45"]);
  });

  test("keeps the value when the reset is canceled", () => {
    render(
      <form data-testid="form" onReset={(event) => event.preventDefault()}>
        <ui.Rating name="field" defaultValue={3}>
          {[1, 2, 3, 4, 5].map((value) => (
            <ui.RatingItem key={value} />
          ))}
        </ui.Rating>
      </form>,
    );
    const form = screen.getByTestId<HTMLFormElement>("form");
    fireEvent.click(screen.getAllByRole("radio")[4] as HTMLElement);

    act(() => form.reset());

    expect(new FormData(form).getAll("field")).toEqual(["5"]);
  });

  test("restores the default country of a PhoneInput", () => {
    const onCountryChange = vi.fn();
    const { reset } = renderForm(
      <ui.PhoneInput
        name="field"
        defaultCountry="US"
        onCountryChange={onCountryChange}
      >
        <ui.PhoneInputCountrySelect />
        <ui.PhoneInputField aria-label="Phone" />
      </ui.PhoneInput>,
    );
    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: "+33612345678" },
    });
    expect(onCountryChange).toHaveBeenLastCalledWith("FR");

    reset();

    expect(onCountryChange).toHaveBeenLastCalledWith("US");
    expect(screen.getByLabelText("Phone")).toHaveValue("");
  });

  test("reports the country of a PhoneInput once, and only when it changes", () => {
    const onCountryChange = vi.fn();
    const { reset } = renderForm(
      <ui.PhoneInput
        name="field"
        defaultValue="+14155552671"
        onCountryChange={onCountryChange}
      >
        <ui.PhoneInputCountrySelect />
        <ui.PhoneInputField aria-label="Phone" />
      </ui.PhoneInput>,
    );
    onCountryChange.mockClear();

    reset();

    expect(onCountryChange).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: "+442079460958" },
    });
    onCountryChange.mockClear();

    reset();

    expect(onCountryChange).toHaveBeenCalledExactlyOnceWith("US");
  });
});
