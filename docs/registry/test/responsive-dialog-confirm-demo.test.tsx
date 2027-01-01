import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, expect, test, vi } from "vitest";

import BaseConfirmDemo from "@/registry/bases/base/examples/responsive-dialog-confirm-demo";
import RadixConfirmDemo from "@/registry/bases/radix/examples/responsive-dialog-confirm-demo";
import UiSdkConfirmDemo from "@/registry/bases/ui-sdk/examples/responsive-dialog-confirm-demo";

beforeAll(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  Element.prototype.getAnimations ??= () => [];

  // jsdom can't open a popover, so its stylesheet keeps the UI SDK dialog hidden.
  const openPopoverStyle = document.createElement("style");
  openPopoverStyle.textContent =
    "[popover][data-open] { display: block !important; }";
  document.head.append(openPopoverStyle);
});

test.each([
  ["radix", RadixConfirmDemo],
  ["base", BaseConfirmDemo],
  ["ui-sdk", UiSdkConfirmDemo],
])("keeps Delete focusable while it works (%s)", async (_, ConfirmDemo) => {
  const user = userEvent.setup();
  render(<ConfirmDemo />);

  await user.click(screen.getByRole("button", { name: "Delete Project" }));
  const deleteButton = await screen.findByRole("button", { name: "Delete" });
  await user.click(deleteButton);

  expect(deleteButton).toHaveAttribute("aria-disabled", "true");
  expect(deleteButton).toBeEnabled();
  expect(deleteButton).toHaveFocus();
});

test.each([
  ["radix", RadixConfirmDemo],
  ["base", BaseConfirmDemo],
  ["ui-sdk", UiSdkConfirmDemo],
])("closes once the project is deleted (%s)", async (_, ConfirmDemo) => {
  const user = userEvent.setup();
  render(<ConfirmDemo />);

  await user.click(screen.getByRole("button", { name: "Delete Project" }));
  await user.click(await screen.findByRole("button", { name: "Delete" }));

  await waitFor(
    () => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    { timeout: 2000 },
  );
});
