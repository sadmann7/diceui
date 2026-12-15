import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";

import * as BaseKeyValue from "@/registry/bases/base/ui/key-value";
import * as RadixKeyValue from "@/registry/bases/radix/ui/key-value";
import * as UiSdkKeyValue from "@/registry/bases/ui-sdk/ui/key-value";

global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe.each([
  ["radix", RadixKeyValue],
  ["base", BaseKeyValue],
  ["ui-sdk", UiSdkKeyValue],
])(
  "KeyValue (%s) whitespace and trim",
  (
    _,
    {
      KeyValue,
      KeyValueError,
      KeyValueItem,
      KeyValueKeyInput,
      KeyValueList,
      KeyValueValueInput,
    },
  ) => {
    test("keeps trailing spaces and newlines while typing", async () => {
      const user = userEvent.setup();

      render(
        <KeyValue>
          <KeyValueList>
            <KeyValueItem>
              <KeyValueKeyInput aria-label="Key" />
              <KeyValueValueInput aria-label="Value" />
            </KeyValueItem>
          </KeyValueList>
        </KeyValue>,
      );

      const keyInput = screen.getByLabelText("Key");
      await user.type(keyInput, "foo ");
      expect(keyInput).toHaveValue("foo ");

      await user.type(keyInput, "bar");
      expect(keyInput).toHaveValue("foo bar");

      const valueInput = screen.getByLabelText("Value");
      await user.type(valueInput, "hello ");
      expect(valueInput).toHaveValue("hello ");

      await user.type(valueInput, "world{Enter}");
      expect(valueInput).toHaveValue("hello world\n");

      await user.type(valueInput, "second line");
      expect(valueInput).toHaveValue("hello world\nsecond line");
    });

    test("trims leading and trailing whitespace on blur when trim is true", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      const onKeyBlur = vi.fn();
      const onValueBlur = vi.fn();

      render(
        <KeyValue
          defaultValue={[{ id: "1", key: "", value: "" }]}
          onValueChange={onValueChange}
        >
          <KeyValueList>
            <KeyValueItem>
              <KeyValueKeyInput aria-label="Key" onBlur={onKeyBlur} />
              <KeyValueValueInput aria-label="Value" onBlur={onValueBlur} />
            </KeyValueItem>
          </KeyValueList>
        </KeyValue>,
      );

      const keyInput = screen.getByLabelText("Key");
      const valueInput = screen.getByLabelText("Value");

      await user.type(keyInput, "  foo bar  ");
      expect(keyInput).toHaveValue("  foo bar  ");

      await user.click(valueInput);
      expect(keyInput).toHaveValue("foo bar");
      expect(onKeyBlur).toHaveBeenCalledTimes(1);
      expect(onValueChange).toHaveBeenLastCalledWith([
        { id: "1", key: "foo bar", value: "" },
      ]);

      await user.type(valueInput, "  line 1{Enter}line 2  ");
      expect(valueInput).toHaveValue("  line 1\nline 2  ");

      await user.tab();
      expect(valueInput).toHaveValue("line 1\nline 2");
      expect(onValueBlur).toHaveBeenCalledTimes(1);
      expect(onValueChange).toHaveBeenLastCalledWith([
        { id: "1", key: "foo bar", value: "line 1\nline 2" },
      ]);

      const callCountBeforeNoopBlur = onValueChange.mock.calls.length;
      await user.click(keyInput);
      await user.tab();
      expect(onValueChange).toHaveBeenCalledTimes(callCountBeforeNoopBlur);
    });

    test("does not trim on blur when trim is false", async () => {
      const user = userEvent.setup();

      render(
        <KeyValue trim={false}>
          <KeyValueList>
            <KeyValueItem>
              <KeyValueKeyInput aria-label="Key" />
              <KeyValueValueInput aria-label="Value" />
            </KeyValueItem>
          </KeyValueList>
        </KeyValue>,
      );

      const keyInput = screen.getByLabelText("Key");
      const valueInput = screen.getByLabelText("Value");

      await user.type(keyInput, "  foo bar  ");
      await user.click(valueInput);
      expect(keyInput).toHaveValue("  foo bar  ");

      await user.type(valueInput, "  line 1{Enter}  ");
      await user.tab();
      expect(valueInput).toHaveValue("  line 1\n  ");
    });

    test("detects duplicate keys and runs validators on trimmed values when trim is true", async () => {
      const user = userEvent.setup();
      const onKeyValidate = vi.fn((key: string) =>
        key === "" ? "Key is required" : undefined,
      );
      const onValueValidate = vi.fn((value: string) =>
        value.length > 0 && value.length < 4 ? "Too short" : undefined,
      );

      render(
        <KeyValue
          defaultValue={[
            { id: "1", key: "API_KEY", value: "1234" },
            { id: "2", key: "", value: "" },
          ]}
          allowDuplicateKeys={false}
          onKeyValidate={onKeyValidate}
          onValueValidate={onValueValidate}
        >
          <KeyValueList>
            <KeyValueItem>
              <KeyValueKeyInput aria-label="Key" />
              <KeyValueValueInput aria-label="Value" />
              <KeyValueError field="key" />
              <KeyValueError field="value" />
            </KeyValueItem>
          </KeyValueList>
        </KeyValue>,
      );

      const [, secondKey] = screen.getAllByLabelText("Key");
      const [, secondValue] = screen.getAllByLabelText("Value");

      await user.type(secondKey!, "   ");
      expect(screen.getByText("Key is required")).toBeInTheDocument();

      await user.clear(secondKey!);
      await user.type(secondKey!, "API_KEY ");
      expect(screen.getByText("Duplicate key")).toBeInTheDocument();

      await user.type(secondKey!, "2");
      expect(screen.queryByText("Duplicate key")).not.toBeInTheDocument();
      expect(secondKey).toHaveValue("API_KEY 2");

      await user.type(secondValue!, "  ab  ");
      expect(screen.getByText("Too short")).toBeInTheDocument();

      await user.clear(secondValue!);
      await user.type(secondValue!, "abcd ");
      expect(screen.queryByText("Too short")).not.toBeInTheDocument();
    });

    test("treats keys with different whitespace as distinct when trim is false", async () => {
      const user = userEvent.setup();

      render(
        <KeyValue
          trim={false}
          allowDuplicateKeys={false}
          defaultValue={[
            { id: "1", key: "API_KEY", value: "" },
            { id: "2", key: "", value: "" },
          ]}
        >
          <KeyValueList>
            <KeyValueItem>
              <KeyValueKeyInput aria-label="Key" />
              <KeyValueValueInput aria-label="Value" />
              <KeyValueError field="key" />
            </KeyValueItem>
          </KeyValueList>
        </KeyValue>,
      );

      const [, secondKey] = screen.getAllByLabelText("Key");
      await user.type(secondKey!, "API_KEY ");
      expect(screen.queryByText("Duplicate key")).not.toBeInTheDocument();
    });

    test("submits trimmed values in the hidden form input before blur", async () => {
      const user = userEvent.setup();

      const { container } = render(
        <form>
          <KeyValue name="env" defaultValue={[{ id: "1", key: "", value: "" }]}>
            <KeyValueList>
              <KeyValueItem>
                <KeyValueKeyInput aria-label="Key" />
                <KeyValueValueInput aria-label="Value" />
              </KeyValueItem>
            </KeyValueList>
          </KeyValue>
        </form>,
      );

      const keyInput = screen.getByLabelText("Key");
      await user.type(keyInput, "foo ");
      expect(keyInput).toHaveValue("foo ");

      const hiddenInput = container.querySelector<HTMLInputElement>(
        'input[type="hidden"][name="env"]',
      );
      expect(hiddenInput).not.toBeNull();
      expect(JSON.parse(hiddenInput!.value)).toEqual([
        { id: "1", key: "foo", value: "" },
      ]);
    });

    test("does not mutate readOnly values on blur", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      render(
        <KeyValue
          readOnly
          defaultValue={[{ id: "1", key: " foo ", value: " bar " }]}
          onValueChange={onValueChange}
        >
          <KeyValueList>
            <KeyValueItem>
              <KeyValueKeyInput aria-label="Key" />
              <KeyValueValueInput aria-label="Value" />
            </KeyValueItem>
          </KeyValueList>
        </KeyValue>,
      );

      const keyInput = screen.getByLabelText("Key");
      await user.click(keyInput);
      await user.tab();

      expect(keyInput).toHaveValue(" foo ");
      expect(onValueChange).not.toHaveBeenCalled();
    });
  },
);
