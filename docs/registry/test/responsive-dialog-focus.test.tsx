import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "@/registry/bases/radix/ui/responsive-dialog";

const DESKTOP_WIDTH = window.innerWidth;

beforeEach(() => {
  window.innerWidth = 390;
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

afterEach(() => {
  window.innerWidth = DESKTOP_WIDTH;
});

function TestDialog({
  onOpenAutoFocus,
}: {
  onOpenAutoFocus?: (event: Event) => void;
}) {
  return (
    <ResponsiveDialog>
      <ResponsiveDialogTrigger>Open</ResponsiveDialogTrigger>
      <ResponsiveDialogContent onOpenAutoFocus={onOpenAutoFocus}>
        <ResponsiveDialogTitle>Title</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>Description</ResponsiveDialogDescription>
        <input aria-label="Name" />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

test("moves focus into the drawer and back to the trigger on close", async () => {
  const user = userEvent.setup();
  render(<TestDialog />);

  const trigger = screen.getByRole("button", { name: "Open" });
  await user.click(trigger);
  await waitFor(() => expect(screen.getByRole("dialog")).toHaveFocus());

  await user.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveFocus());
});

test("lets the app choose what the drawer focuses", async () => {
  const user = userEvent.setup();
  render(
    <TestDialog
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        screen.getByLabelText("Name").focus();
      }}
    />,
  );

  await user.click(screen.getByRole("button", { name: "Open" }));
  await waitFor(() => expect(screen.getByLabelText("Name")).toHaveFocus());
});
