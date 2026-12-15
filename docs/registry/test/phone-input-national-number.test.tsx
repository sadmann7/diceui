import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";

import * as BasePhoneInput from "@/registry/bases/base/ui/phone-input";
import * as RadixPhoneInput from "@/registry/bases/radix/ui/phone-input";

describe.each([
  ["radix", RadixPhoneInput],
  ["base", BasePhoneInput],
])("PhoneInput (%s) national number", (_, { PhoneInput, PhoneInputField }) => {
  function renderPhoneInput(defaultCountry?: string) {
    const onValueChange = vi.fn();
    const onCountryChange = vi.fn();
    render(
      <PhoneInput
        defaultCountry={defaultCountry}
        onValueChange={onValueChange}
        onCountryChange={onCountryChange}
      >
        <PhoneInputField />
      </PhoneInput>,
    );
    return { onValueChange, onCountryChange };
  }

  test("keeps a number typed without + in the selected country", async () => {
    const { onValueChange, onCountryChange } = renderPhoneInput("US");

    await userEvent.type(screen.getByRole("textbox"), "2025550123");

    expect(onValueChange).toHaveBeenLastCalledWith("+12025550123");
    expect(onCountryChange).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox")).toHaveValue("+1 202 555 012 3");
  });

  test("doesn't repeat a dial code typed without +", async () => {
    const { onValueChange, onCountryChange } = renderPhoneInput("US");

    await userEvent.type(screen.getByRole("textbox"), "12025550123");

    expect(onValueChange).toHaveBeenLastCalledWith("+12025550123");
    expect(onCountryChange).not.toHaveBeenCalled();
  });

  test("keeps a national number that starts with the dial code", async () => {
    const { onValueChange } = renderPhoneInput("KZ");

    await userEvent.type(screen.getByRole("textbox"), "7012345678");

    expect(onValueChange).toHaveBeenLastCalledWith("+77012345678");
  });

  test("adds the dial code to a pasted national number", async () => {
    const { onValueChange } = renderPhoneInput("IN");

    await userEvent.click(screen.getByRole("textbox"));
    await userEvent.paste("9123456789");

    expect(onValueChange).toHaveBeenLastCalledWith("+919123456789");
  });

  test("doesn't repeat the dial code of a pasted full number", async () => {
    const { onValueChange } = renderPhoneInput("GB");

    await userEvent.click(screen.getByRole("textbox"));
    await userEvent.paste("44 20 7946 0018");

    expect(onValueChange).toHaveBeenLastCalledWith("+442079460018");
  });

  test("keeps the number when the + is deleted", () => {
    const { onValueChange } = renderPhoneInput("GB");
    const input = screen.getByRole("textbox");

    fireEvent.change(input, { target: { value: "+442079460018" } });
    fireEvent.change(input, { target: { value: "44 207 946 001 8" } });

    expect(onValueChange).toHaveBeenLastCalledWith("+442079460018");
  });

  test("keeps a country that shares its dial code", async () => {
    const { onValueChange, onCountryChange } = renderPhoneInput("CA");

    await userEvent.type(screen.getByRole("textbox"), "6135550123");

    expect(onValueChange).toHaveBeenLastCalledWith("+16135550123");
    expect(onCountryChange).not.toHaveBeenCalled();
  });

  test("detects the country from a number typed with +", async () => {
    const { onValueChange, onCountryChange } = renderPhoneInput("US");

    await userEvent.type(screen.getByRole("textbox"), "+4930123456");

    expect(onValueChange).toHaveBeenLastCalledWith("+4930123456");
    expect(onCountryChange).toHaveBeenLastCalledWith("DE");
  });
});
