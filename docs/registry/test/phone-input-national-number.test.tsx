import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";

import * as BasePhoneInput from "@/registry/bases/base/ui/phone-input";
import * as RadixPhoneInput from "@/registry/bases/radix/ui/phone-input";
import * as UiSdkPhoneInput from "@/registry/bases/ui-sdk/ui/phone-input";

describe.each([
  ["radix", RadixPhoneInput],
  ["base", BasePhoneInput],
  ["ui-sdk", UiSdkPhoneInput],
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

  test.each([
    ["FR", "33 6 12 34 56 78", "+33612345678"],
    ["JM", "1 876 555 1234", "+18765551234"],
    ["GB", "44 20 7946 0018", "+442079460018"],
    ["NL", "31 6 12345678", "+31612345678"],
    ["IL", "972 50 123 4567", "+972501234567"],
    ["DE", "49 30 1234567", "+49301234567"],
    ["AT", "43 1 234567", "+431234567"],
    ["RS", "381 64 1234567", "+381641234567"],
    ["ID", "62 21 1234567", "+62211234567"],
  ])(
    "doesn't repeat the dial code of a pasted %s number",
    async (country, number, expected) => {
      const { onValueChange } = renderPhoneInput(country);

      await userEvent.click(screen.getByRole("textbox"));
      await userEvent.paste(number);

      expect(onValueChange).toHaveBeenLastCalledWith(expected);
    },
  );

  test.each([
    ["FR", "33 6 12 34 56 78", "+33612345678"],
    ["JM", "1 876 555 1234", "+18765551234"],
    ["GB", "44 20 7946 0018", "+442079460018"],
  ])(
    "doesn't repeat the dial code of a typed %s number",
    async (country, number, expected) => {
      const { onValueChange } = renderPhoneInput(country);

      await userEvent.type(screen.getByRole("textbox"), number);

      expect(onValueChange).toHaveBeenLastCalledWith(expected);
    },
  );

  test.each([
    ["FR", "6 12 34 56 78", "+33612345678"],
    ["JM", "876 555 1234", "+18765551234"],
    ["JM", "555 1234", "+18765551234"],
    ["GB", "20 7946 0018", "+442079460018"],
    ["IT", "392 123 4567", "+393921234567"],
  ])(
    "adds the dial code to a typed %s national number",
    async (country, number, expected) => {
      const { onValueChange } = renderPhoneInput(country);

      await userEvent.type(screen.getByRole("textbox"), number);

      expect(onValueChange).toHaveBeenLastCalledWith(expected);
    },
  );

  test.each([
    ["DE", "04921 123456", "+494921123456"],
    ["SE", "046 222 33 44", "+46462223344"],
    ["GB", "07700 900123", "+447700900123"],
    ["RU", "8 912 345 67 89", "+79123456789"],
    ["RU", "812 123 4567", "+78121234567"],
  ])(
    "drops the trunk prefix of a typed %s national number",
    async (country, number, expected) => {
      const { onValueChange } = renderPhoneInput(country);

      await userEvent.type(screen.getByRole("textbox"), number);

      expect(onValueChange).toHaveBeenLastCalledWith(expected);
    },
  );

  test("keeps the dial code when a national number is deleted", async () => {
    const { onValueChange } = renderPhoneInput("GB");

    await userEvent.type(
      screen.getByRole("textbox"),
      "20{Backspace}{Backspace}",
    );

    expect(onValueChange).toHaveBeenLastCalledWith("+44");
  });

  test("keeps the number when deleting after the country changes", async () => {
    const { onValueChange, onCountryChange } = renderPhoneInput("US");
    const input = screen.getByRole("textbox");

    await userEvent.type(input, "8765551234");

    expect(onValueChange).toHaveBeenLastCalledWith("+18765551234");
    expect(onCountryChange).toHaveBeenLastCalledWith("JM");

    await userEvent.type(input, "{Backspace}");

    expect(onValueChange).toHaveBeenLastCalledWith("+1876555123");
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
