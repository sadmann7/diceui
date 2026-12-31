import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";

import * as BaseEditable from "@/registry/bases/base/ui/editable";
import * as RadixEditable from "@/registry/bases/radix/ui/editable";
import * as UiSdkEditable from "@/registry/bases/ui-sdk/ui/editable";

describe.each([
  ["radix", RadixEditable],
  ["base", BaseEditable],
  ["ui-sdk", UiSdkEditable],
])(
  "Editable (%s) maxLength",
  (_, { Editable, EditableArea, EditableInput, EditablePreview }) => {
    function renderEditable(rootMaxLength?: number, inputMaxLength?: number) {
      render(
        <Editable defaultValue="" defaultEditing maxLength={rootMaxLength}>
          <EditableArea>
            <EditablePreview />
            <EditableInput maxLength={inputMaxLength} />
          </EditableArea>
        </Editable>,
      );
      return screen.getByRole("textbox");
    }

    test("stops typing at the root's maxLength", async () => {
      const user = userEvent.setup();
      const input = renderEditable(4);

      await user.type(input, "dice ui");

      expect(input).toHaveAttribute("maxlength", "4");
      expect(input).toHaveValue("dice");
    });

    test("prefers the input's own maxLength", async () => {
      const user = userEvent.setup();
      const input = renderEditable(4, 2);

      await user.type(input, "dice ui");

      expect(input).toHaveValue("di");
    });

    test("leaves the input unlimited without a maxLength", async () => {
      const user = userEvent.setup();
      const input = renderEditable();

      await user.type(input, "dice ui");

      expect(input).not.toHaveAttribute("maxlength");
      expect(input).toHaveValue("dice ui");
    });
  },
);
