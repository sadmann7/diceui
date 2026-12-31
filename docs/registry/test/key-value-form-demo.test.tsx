import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { beforeEach, describe, expect, test, vi } from "vitest";

import BaseDemo from "@/registry/bases/base/examples/key-value-form-demo";
import RadixDemo from "@/registry/bases/radix/examples/key-value-form-demo";
import UiSdkDemo from "@/registry/bases/ui-sdk/examples/key-value-form-demo";

vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

beforeEach(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  vi.mocked(toast.success).mockClear();
});

describe.each([
  ["radix", RadixDemo],
  ["base", BaseDemo],
  ["ui-sdk", UiSdkDemo],
])("KeyValue form demo (%s)", (_, Demo) => {
  async function submitKeys(...keys: string[]) {
    const user = userEvent.setup();
    render(<Demo />);
    await user.type(
      screen.getByPlaceholderText("my-awesome-project"),
      "project",
    );
    for (const [index, key] of keys.entries()) {
      if (index > 0)
        await user.click(screen.getByRole("button", { name: "Add" }));
      const input = screen.getAllByPlaceholderText("KEY")[index];
      if (input && key) await user.type(input, key);
    }
    await user.click(screen.getByRole("button", { name: "Submit" }));
  }

  test.each([
    ["an empty key", [""], "Key is required"],
    ["an invalid key", ["api key"], "Key must be uppercase with underscores"],
    ["a duplicate key", ["API_KEY", "API_KEY"], "Duplicate key"],
  ])("shows a message and does not submit %s", async (_name, keys, message) => {
    await submitKeys(...keys);

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
  });

  test("submits valid keys", async () => {
    await submitKeys("API_KEY", "DATABASE_URL");

    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledOnce());
  });
});
