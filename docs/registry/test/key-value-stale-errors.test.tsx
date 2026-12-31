import type * as React from "react";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";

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
  "KeyValue (%s) stale errors",
  (
    _,
    {
      KeyValue,
      KeyValueError,
      KeyValueItem,
      KeyValueKeyInput,
      KeyValueList,
      KeyValueRemove,
      KeyValueValueInput,
    },
  ) => {
    function renderKeyValue(
      props: Partial<React.ComponentProps<typeof BaseKeyValue.KeyValue>> = {},
    ) {
      render(
        <KeyValue
          defaultValue={[
            { id: "1", key: "API_KEY", value: "" },
            { id: "2", key: "", value: "" },
          ]}
          {...props}
        >
          <KeyValueList>
            <KeyValueItem>
              <KeyValueKeyInput aria-label="Key" />
              <KeyValueValueInput aria-label="Value" />
              <KeyValueRemove />
              <KeyValueError field="key" />
            </KeyValueItem>
          </KeyValueList>
        </KeyValue>,
      );

      return { user: userEvent.setup() };
    }

    test("clears a duplicate key error when the other row's key changes", async () => {
      const { user } = renderKeyValue();
      const [firstKey, secondKey] = screen.getAllByLabelText("Key");

      await user.type(secondKey!, "API_KEY");
      expect(screen.getByText("Duplicate key")).toBeInTheDocument();
      expect(secondKey).toHaveAttribute("aria-invalid", "true");

      await user.type(firstKey!, "_OLD");

      expect(screen.queryByText("Duplicate key")).not.toBeInTheDocument();
      expect(secondKey).toHaveAttribute("aria-invalid", "false");
    });

    test("clears a duplicate key error when the other row is removed", async () => {
      const { user } = renderKeyValue();
      const [, secondKey] = screen.getAllByLabelText("Key");

      await user.type(secondKey!, "API_KEY");
      expect(screen.getByText("Duplicate key")).toBeInTheDocument();

      await user.click(screen.getAllByRole("button", { name: "Remove" })[0]!);

      expect(screen.getAllByRole("listitem")).toHaveLength(1);
      expect(screen.queryByText("Duplicate key")).not.toBeInTheDocument();
    });

    test("keeps a duplicate key error while the keys still match", async () => {
      const { user } = renderKeyValue();
      const [, secondKey] = screen.getAllByLabelText("Key");
      const [firstValue] = screen.getAllByLabelText("Value");

      await user.type(secondKey!, "API_KEY");
      await user.type(firstValue!, "1234");

      expect(secondKey).toHaveAttribute("aria-invalid", "true");
    });

    test("shows no error on a row that was never edited", async () => {
      const { user } = renderKeyValue({
        onKeyValidate: (key) => (key === "" ? "Key is required" : undefined),
      });
      const [firstKey] = screen.getAllByLabelText("Key");

      await user.type(firstKey!, "_OLD");

      expect(screen.queryByText("Key is required")).not.toBeInTheDocument();
    });
  },
);
