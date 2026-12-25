import "@testing-library/jest-dom/vitest";
import { render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as BasePhoneInput from "@/registry/bases/base/ui/phone-input";
import * as RadixPhoneInput from "@/registry/bases/radix/ui/phone-input";
import * as UiSdkPhoneInput from "@/registry/bases/ui-sdk/ui/phone-input";

afterEach(() => {
  vi.restoreAllMocks();
});

describe.each([
  ["radix", RadixPhoneInput],
  ["base", BasePhoneInput],
  ["ui-sdk", UiSdkPhoneInput],
])("PhoneInput (%s) countries", (_, { PhoneInput, PhoneInputField }) => {
  function getPhoneInput(value: string) {
    return (
      <PhoneInput value={value}>
        <PhoneInputField />
      </PhoneInput>
    );
  }

  test("doesn't rebuild the default country list on render", () => {
    const displayNames = vi.spyOn(Intl, "DisplayNames");

    const { rerender } = render(getPhoneInput("+1"));
    rerender(getPhoneInput("+12"));

    expect(displayNames).not.toHaveBeenCalled();
  });
});
