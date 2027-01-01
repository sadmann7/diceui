import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { describe, expect, test, vi } from "vitest";

import BaseDemo from "@/registry/bases/base/examples/segmented-input-demo";
import BaseFormDemo from "@/registry/bases/base/examples/segmented-input-form-demo";
import BaseRgbDemo from "@/registry/bases/base/examples/segmented-input-rgb-demo";
import BaseVerticalDemo from "@/registry/bases/base/examples/segmented-input-vertical-demo";
import RadixDemo from "@/registry/bases/radix/examples/segmented-input-demo";
import RadixFormDemo from "@/registry/bases/radix/examples/segmented-input-form-demo";
import RadixRgbDemo from "@/registry/bases/radix/examples/segmented-input-rgb-demo";
import RadixVerticalDemo from "@/registry/bases/radix/examples/segmented-input-vertical-demo";
import UiSdkDemo from "@/registry/bases/ui-sdk/examples/segmented-input-demo";
import UiSdkFormDemo from "@/registry/bases/ui-sdk/examples/segmented-input-form-demo";
import UiSdkRgbDemo from "@/registry/bases/ui-sdk/examples/segmented-input-rgb-demo";
import UiSdkVerticalDemo from "@/registry/bases/ui-sdk/examples/segmented-input-vertical-demo";

describe.each([
  ["radix", RadixDemo, RadixFormDemo, RadixRgbDemo, RadixVerticalDemo],
  ["base", BaseDemo, BaseFormDemo, BaseRgbDemo, BaseVerticalDemo],
  ["ui-sdk", UiSdkDemo, UiSdkFormDemo, UiSdkRgbDemo, UiSdkVerticalDemo],
])("segmented input demos (%s)", (_, Demo, FormDemo, RgbDemo, VerticalDemo) => {
  test.each([
    ["Enter your details", "First name", Demo],
    ["Phone Number", "Country code", FormDemo],
    ["RGB Color", "Red channel (0-255)", RgbDemo],
    ["Mailing Address", "Street address", VerticalDemo],
  ])(
    "clicking the %s label focuses its first field",
    async (label, field, LabeledDemo) => {
      render(<LabeledDemo />);

      await userEvent.click(screen.getByText(label));

      expect(screen.getByRole("textbox", { name: field })).toHaveFocus();
    },
  );

  test("submitting the form shows the phone number", async () => {
    const onSuccess = vi.spyOn(toast, "success");
    onSuccess.mockClear();
    render(<FormDemo />);

    await userEvent.type(screen.getByLabelText("Area code"), "555");
    await userEvent.type(
      screen.getByRole("textbox", { name: "Phone number" }),
      "1234567",
    );
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(onSuccess).toHaveBeenCalledExactlyOnceWith(
      "Phone number: +1 555-1234567",
    );
  });
});
