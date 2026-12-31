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

const PASTED_LINES = "API_KEY=1234\nAPI_URL=https://example.com";

describe.each([
  ["radix", RadixKeyValue],
  ["base", BaseKeyValue],
  ["ui-sdk", UiSdkKeyValue],
])(
  "KeyValue (%s) read-only",
  (
    _,
    {
      KeyValue,
      KeyValueAdd,
      KeyValueItem,
      KeyValueKeyInput,
      KeyValueList,
      KeyValueRemove,
      KeyValueValueInput,
    },
  ) => {
    function renderKeyValue({
      readOnly = false,
      isKeyInputReadOnly = false,
      buttonProps = {},
    }: {
      readOnly?: boolean;
      isKeyInputReadOnly?: boolean;
      buttonProps?: { disabled?: boolean };
    } = {}) {
      const onValueChange = vi.fn();
      const onPaste = vi.fn();
      const onAdd = vi.fn();
      const onRemove = vi.fn();

      render(
        <KeyValue
          readOnly={readOnly}
          defaultValue={[
            { id: "1", key: "", value: "" },
            { id: "2", key: "NODE_ENV", value: "production" },
          ]}
          onValueChange={onValueChange}
          onPaste={onPaste}
          onAdd={onAdd}
          onRemove={onRemove}
        >
          <KeyValueList>
            <KeyValueItem>
              <KeyValueKeyInput
                aria-label="Key"
                readOnly={isKeyInputReadOnly}
              />
              <KeyValueValueInput aria-label="Value" />
              <KeyValueRemove {...buttonProps} />
            </KeyValueItem>
          </KeyValueList>
          <KeyValueAdd {...buttonProps} />
        </KeyValue>,
      );

      return {
        user: userEvent.setup(),
        onValueChange,
        onPaste,
        onAdd,
        onRemove,
      };
    }

    test("keeps the rows when several lines are pasted into a read-only list", async () => {
      const { user, onValueChange, onPaste } = renderKeyValue({
        readOnly: true,
      });

      await user.click(screen.getAllByLabelText("Key")[0]!);
      await user.paste(PASTED_LINES);

      expect(screen.getAllByRole("listitem")).toHaveLength(2);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onPaste).not.toHaveBeenCalled();
    });

    test("keeps the rows when several lines are pasted into a read-only key input", async () => {
      const { user, onValueChange } = renderKeyValue({
        isKeyInputReadOnly: true,
      });

      await user.click(screen.getAllByLabelText("Key")[0]!);
      await user.paste(PASTED_LINES);

      expect(screen.getAllByRole("listitem")).toHaveLength(2);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("keeps the rows when Add and Remove are clicked in a read-only list", async () => {
      const { user, onValueChange, onAdd, onRemove } = renderKeyValue({
        readOnly: true,
      });

      const addButton = screen.getByRole("button", { name: "Add" });
      const [removeButton] = screen.getAllByRole("button", { name: "Remove" });
      expect(addButton).toBeDisabled();
      expect(removeButton).toBeDisabled();

      await user.click(addButton);
      await user.click(removeButton!);

      expect(screen.getAllByRole("listitem")).toHaveLength(2);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onAdd).not.toHaveBeenCalled();
      expect(onRemove).not.toHaveBeenCalled();
    });

    test("keeps the rows when Add and Remove get their own disabled prop in a read-only list", async () => {
      const { user, onValueChange } = renderKeyValue({
        readOnly: true,
        buttonProps: { disabled: false },
      });

      const addButton = screen.getByRole("button", { name: "Add" });
      const [removeButton] = screen.getAllByRole("button", { name: "Remove" });
      expect(addButton).toBeDisabled();
      expect(removeButton).toBeDisabled();

      await user.click(addButton);
      await user.click(removeButton!);

      expect(screen.getAllByRole("listitem")).toHaveLength(2);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("keeps Add and Remove disabled when they are disabled in an editable list", () => {
      renderKeyValue({ buttonProps: { disabled: true } });

      expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
      expect(
        screen.getAllByRole("button", { name: "Remove" })[0],
      ).toBeDisabled();
    });

    test("still pastes several lines and adds and removes rows when editable", async () => {
      const { user, onPaste, onAdd, onRemove } = renderKeyValue();

      await user.click(screen.getAllByLabelText("Key")[0]!);
      await user.paste(PASTED_LINES);
      expect(screen.getAllByRole("listitem")).toHaveLength(3);
      expect(onPaste).toHaveBeenCalledOnce();

      await user.click(screen.getByRole("button", { name: "Add" }));
      expect(screen.getAllByRole("listitem")).toHaveLength(4);
      expect(onAdd).toHaveBeenCalledOnce();

      await user.click(screen.getAllByRole("button", { name: "Remove" })[0]!);
      expect(screen.getAllByRole("listitem")).toHaveLength(3);
      expect(onRemove).toHaveBeenCalledOnce();
    });
  },
);

test("keeps the rows of a read-only Radix list when Add and Remove render links", async () => {
  const { KeyValue, KeyValueAdd, KeyValueItem, KeyValueList, KeyValueRemove } =
    RadixKeyValue;
  const onValueChange = vi.fn();
  const user = userEvent.setup();

  render(
    <KeyValue
      readOnly
      defaultValue={[
        { id: "1", key: "API_KEY", value: "1234" },
        { id: "2", key: "NODE_ENV", value: "production" },
      ]}
      onValueChange={onValueChange}
    >
      <KeyValueList>
        <KeyValueItem>
          <KeyValueRemove asChild>
            <a href="#remove">Remove</a>
          </KeyValueRemove>
        </KeyValueItem>
      </KeyValueList>
      <KeyValueAdd asChild>
        <a href="#add">Add</a>
      </KeyValueAdd>
    </KeyValue>,
  );

  await user.click(screen.getByRole("link", { name: "Add" }));
  await user.click(screen.getAllByRole("link", { name: "Remove" })[0]!);

  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(onValueChange).not.toHaveBeenCalled();
});
