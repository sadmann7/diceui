import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import * as BasePhoneInput from "@/registry/bases/base/ui/phone-input";
import * as RadixPhoneInput from "@/registry/bases/radix/ui/phone-input";
import * as UiSdkPhoneInput from "@/registry/bases/ui-sdk/ui/phone-input";

Element.prototype.scrollIntoView ??= vi.fn();
Element.prototype.getAnimations ??= () => [];
HTMLElement.prototype.showPopover ??= function () {};
HTMLElement.prototype.hidePopover ??= function () {};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe.each([
  ["radix", RadixPhoneInput],
  ["base", BasePhoneInput],
  ["ui-sdk", UiSdkPhoneInput],
])(
  "PhoneInput (%s) country search",
  (_, { PhoneInput, PhoneInputCountrySelect, PhoneInputField }) => {
    async function search(query: string) {
      render(
        <PhoneInput defaultCountry="US">
          <PhoneInputCountrySelect />
          <PhoneInputField />
        </PhoneInput>,
      );

      const trigger = document.querySelector(
        '[data-slot="phone-input-country-select"]',
      );
      if (!(trigger instanceof HTMLElement)) {
        throw new Error("Country select not rendered");
      }
      await act(async () => {
        fireEvent.click(trigger);
      });

      const input = await screen.findByPlaceholderText("Search country...");
      await act(async () => {
        fireEvent.change(input, { target: { value: query } });
        await new Promise((resolve) => setTimeout(resolve, 50));
      });

      return screen
        .getAllByRole("option", { hidden: true })
        .map((option) => option.textContent ?? "");
    }

    test("ranks an exact country code first", async () => {
      const options = await search("gb");

      expect(options[0]).toContain("United Kingdom");
    });

    test("ranks countries with a matching dial code first", async () => {
      const options = await search("+44");

      expect(
        options.slice(0, 4).some((option) => option.includes("United Kingdom")),
      ).toBe(true);
      expect(options[0]).toContain("+44");
    });
  },
);
