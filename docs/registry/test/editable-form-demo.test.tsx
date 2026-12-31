import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import BaseEditableFormDemo from "@/registry/bases/base/examples/editable-form-demo";
import RadixEditableFormDemo from "@/registry/bases/radix/examples/editable-form-demo";
import UiSdkEditableFormDemo from "@/registry/bases/ui-sdk/examples/editable-form-demo";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

async function rename(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByText("Rodney Mullen"));
  const input = screen.getByRole("textbox");
  await user.clear(input);
  await user.type(input, `${name}{Enter}`);
}

describe.each([
  ["radix", RadixEditableFormDemo],
  ["base", BaseEditableFormDemo],
  ["ui-sdk", UiSdkEditableFormDemo],
])("editable form demo (%s)", (_, EditableFormDemo) => {
  beforeEach(() => {
    vi.spyOn(toast, "success").mockImplementation(() => "");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("shows the default values again after a reset", async () => {
    const user = userEvent.setup();
    render(<EditableFormDemo />);

    await rename(user, "Tony Hawk");
    expect(screen.getByText("Tony Hawk")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset" }));

    expect(screen.getByText("Rodney Mullen")).toBeInTheDocument();
    expect(screen.queryByText("Tony Hawk")).not.toBeInTheDocument();
  });

  test("marks the field invalid after a failed submit", async () => {
    const user = userEvent.setup();
    render(<EditableFormDemo />);

    await rename(user, "A");
    await user.click(screen.getByRole("button", { name: "Update" }));
    await screen.findByText("Name must be at least 2 characters");

    await user.click(screen.getByText("A"));
    expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
  });

  test("submits the values it shows after a reset", async () => {
    const user = userEvent.setup();
    render(<EditableFormDemo />);

    await rename(user, "Tony Hawk");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    await user.click(screen.getByRole("button", { name: "Update" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledOnce());
    const message = vi.mocked(toast.success).mock.lastCall?.[0];
    const { container } = render(<>{message as ReactNode}</>);
    const submitted: { name: string } = JSON.parse(container.textContent);

    expect(screen.getAllByText(submitted.name)).toHaveLength(1);
  });
});
