import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";

import BaseDebouncedDemo from "@/registry/bases/base/examples/combobox-debounced-demo";
import RadixDebouncedDemo from "@/registry/bases/radix/examples/combobox-debounced-demo";
import UiSdkDebouncedDemo from "@/registry/bases/ui-sdk/examples/combobox-debounced-demo";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;

describe.each([
  ["radix", RadixDebouncedDemo],
  ["base", BaseDebouncedDemo],
  ["ui-sdk", UiSdkDebouncedDemo],
])("combobox debounced demo (%s)", (_, DebouncedDemo) => {
  test("lists every option again after one is picked", async () => {
    const user = userEvent.setup();
    render(<DebouncedDemo />);

    await user.type(screen.getByRole("combobox"), "heel");
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(1), {
      timeout: 2000,
    });
    await user.click(screen.getByRole("option", { name: "Heelflip" }));
    await user.click(screen.getByRole("button", { name: "Toggle options" }));

    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(8), {
      timeout: 2000,
    });
  });
});
