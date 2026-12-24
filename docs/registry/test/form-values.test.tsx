import { act, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { renderToString } from "react-dom/server";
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
  disabled?: boolean;
  value?: T;
  defaultValue?: T;
}

interface Field<T = unknown> {
  value: T;
  submitted: string;
  nextValue: T;
  nextSubmitted: string;
  render: (props: FieldProps<T>) => React.ReactElement;
}

function getField<T>(field: Field<T>) {
  return field as Field;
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
])("Form values (%s)", (_, ui) => {
  const items = [{ id: "1", key: "API_KEY", value: "dice" }];
  const nextItems = [{ id: "1", key: "API_KEY", value: "ui" }];

  const fields: [string, Field][] = [
    [
      "Editable",
      getField<string>({
        value: "Kickflip",
        submitted: "Kickflip",
        nextValue: "",
        nextSubmitted: "",
        render: (props) => (
          <ui.Editable {...props}>
            <ui.EditablePreview />
          </ui.Editable>
        ),
      }),
    ],
    [
      "Rating",
      getField<number>({
        value: 3,
        submitted: "3",
        nextValue: 0,
        nextSubmitted: "0",
        render: (props) => (
          <ui.Rating {...props}>
            <ui.RatingItem />
          </ui.Rating>
        ),
      }),
    ],
    [
      "TimePicker",
      getField<string>({
        value: "14:30",
        submitted: "14:30",
        nextValue: "",
        nextSubmitted: "",
        render: (props) => (
          <ui.TimePicker {...props}>
            <ui.TimePickerInputGroup />
          </ui.TimePicker>
        ),
      }),
    ],
    [
      "PhoneInput",
      getField<string>({
        value: "+14155552671",
        submitted: "+14155552671",
        nextValue: "",
        nextSubmitted: "",
        render: (props) => <ui.PhoneInput {...props} />,
      }),
    ],
    [
      "ColorPicker",
      getField<string>({
        value: "#ff0000",
        submitted: "#ff0000",
        nextValue: "#00ff00",
        nextSubmitted: "#00ff00",
        render: (props) => <ui.ColorPicker {...props} />,
      }),
    ],
    [
      "inline ColorPicker",
      getField<string>({
        value: "#ff0000",
        submitted: "#ff0000",
        nextValue: "#00ff00",
        nextSubmitted: "#00ff00",
        render: (props) => <ui.ColorPicker inline {...props} />,
      }),
    ],
    [
      "KeyValue",
      getField({
        value: items,
        submitted: JSON.stringify(items),
        nextValue: nextItems,
        nextSubmitted: JSON.stringify(nextItems),
        render: (props) => <ui.KeyValue {...props} />,
      }),
    ],
    [
      "AngleSlider",
      getField<number[]>({
        value: [45],
        submitted: "45",
        nextValue: [90],
        nextSubmitted: "90",
        render: (props) => (
          <ui.AngleSlider {...props}>
            <ui.AngleSliderThumb />
          </ui.AngleSlider>
        ),
      }),
    ],
  ];

  function renderForm(children?: React.ReactNode) {
    const onInput = vi.fn();
    const getForm = (children?: React.ReactNode) => (
      <form data-testid="form" onInput={onInput}>
        {children}
      </form>
    );
    const { rerender } = render(getForm(children));
    const form = screen.getByTestId<HTMLFormElement>("form");
    return {
      form,
      onInput,
      rerender: (children: React.ReactNode) => rerender(getForm(children)),
      getSubmitted: () => new FormData(form).getAll("field"),
    };
  }

  describe.each(fields)("%s", (_, field) => {
    test("submits the untouched default value without an input event", () => {
      const { getSubmitted, onInput } = renderForm(
        field.render({ name: "field", defaultValue: field.value }),
      );

      expect(getSubmitted()).toEqual([field.submitted]);
      expect(onInput).not.toHaveBeenCalled();
    });

    test("submits the default value of a field mounted later", () => {
      const { getSubmitted, onInput, rerender } = renderForm();

      rerender(field.render({ name: "field", defaultValue: field.value }));

      expect(getSubmitted()).toEqual([field.submitted]);
      expect(onInput).not.toHaveBeenCalled();
    });

    test("submits the controlled value and each change to it", () => {
      const { getSubmitted, onInput, rerender } = renderForm(
        field.render({ name: "field", value: field.value }),
      );
      expect(getSubmitted()).toEqual([field.submitted]);

      rerender(field.render({ name: "field", value: field.nextValue }));

      expect(getSubmitted()).toEqual([field.nextSubmitted]);
      expect(onInput).toHaveBeenCalledOnce();
    });

    test("submits the shown value after a form reset", () => {
      const { form, getSubmitted, rerender } = renderForm(
        field.render({ name: "field", value: field.value }),
      );
      act(() => form.reset());
      expect(getSubmitted()).toEqual([field.submitted]);

      rerender(field.render({ name: "field", value: field.nextValue }));
      act(() => form.reset());
      expect(getSubmitted()).toEqual([field.nextSubmitted]);
    });

    test("submits nothing while disabled", () => {
      const { getSubmitted } = renderForm(
        field.render({
          name: "field",
          defaultValue: field.value,
          disabled: true,
        }),
      );

      expect(getSubmitted()).toEqual([]);
    });

    test("renders the value on the server", () => {
      const container = document.createElement("div");
      container.innerHTML = renderToString(
        <form>
          {field.render({ name: "field", defaultValue: field.value })}
        </form>,
      );
      const form = container.querySelector("form");
      if (!form) throw new Error("Form not rendered");

      expect(new FormData(form).getAll("field")).toEqual([field.submitted]);
    });
  });

  test("submits every thumb of a range AngleSlider", () => {
    const { getSubmitted, form } = renderForm(
      <ui.AngleSlider name="field" defaultValue={[30, 60]}>
        <ui.AngleSliderThumb index={0} />
        <ui.AngleSliderThumb index={1} />
      </ui.AngleSlider>,
    );

    expect(getSubmitted()).toEqual([]);
    expect(new FormData(form).getAll("field[]")).toEqual(["30", "60"]);
  });

  test("doesn't block submission when an AngleSlider value is off step", () => {
    const { form } = renderForm(
      <ui.AngleSlider name="field" defaultValue={[45]} step={10}>
        <ui.AngleSliderThumb />
      </ui.AngleSlider>,
    );

    expect(form.checkValidity()).toBe(true);
  });

  test("submits an edited value", () => {
    const { getSubmitted, onInput } = renderForm(
      <ui.Rating name="field" defaultValue={3} clearable>
        {[1, 2, 3, 4, 5].map((value) => (
          <ui.RatingItem key={value} />
        ))}
      </ui.Rating>,
    );
    const fourth = screen.getAllByRole("radio")[3] as HTMLElement;

    fireEvent.click(fourth);
    expect(getSubmitted()).toEqual(["4"]);

    fireEvent.click(fourth);
    expect(getSubmitted()).toEqual(["0"]);
    expect(onInput).toHaveBeenCalledTimes(2);
  });
});
