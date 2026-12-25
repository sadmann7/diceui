import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { RelativeTimeCard } from "@/registry/bases/radix/ui/relative-time-card";

const date = new Date("2026-01-01T12:00:00Z");

function renderInForm(trigger: React.ReactNode) {
  const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
  render(<form onSubmit={onSubmit}>{trigger}</form>);
  return { onSubmit };
}

describe("RelativeTimeCard", () => {
  it.each(["{Enter}", " "])(
    "doesn't submit the form around it when %j is pressed on the trigger",
    async (key) => {
      const user = userEvent.setup();
      const { onSubmit } = renderInForm(
        <RelativeTimeCard date={date}>Posted</RelativeTimeCard>,
      );

      await user.tab();
      expect(screen.getByRole("button", { name: "Posted" })).toHaveFocus();
      await user.keyboard(key);

      expect(onSubmit).not.toHaveBeenCalled();
    },
  );

  it("doesn't submit the form around it when the trigger is clicked", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderInForm(
      <RelativeTimeCard date={date}>Posted</RelativeTimeCard>,
    );

    await user.click(screen.getByRole("button", { name: "Posted" }));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("keeps a type passed to the trigger", async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderInForm(
      <RelativeTimeCard date={date} type="submit">
        Posted
      </RelativeTimeCard>,
    );

    await user.click(screen.getByRole("button", { name: "Posted" }));

    expect(onSubmit).toHaveBeenCalledOnce();
  });
});
