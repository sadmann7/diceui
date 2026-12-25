import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";

import * as Mention from "../src/index";

class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

global.ResizeObserver = ResizeObserver;

Element.prototype.scrollIntoView = vi.fn();

const LIST_WIDTH = 150;

afterEach(() => {
  vi.restoreAllMocks();
});

test.each([
  ["ltr", "0px"],
  ["rtl", `-${LIST_WIDTH}px`],
] as const)("opens the list toward the end of %s text", async (dir, left) => {
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
    function (this: HTMLElement) {
      return this.getAttribute("role") === "listbox" ? LIST_WIDTH : 0;
    },
  );

  render(
    <Mention.Root dir={dir}>
      <Mention.Input placeholder="Type @ to mention..." />
      <Mention.Content avoidCollisions={false}>
        <Mention.Item value="kickflip">Kickflip</Mention.Item>
      </Mention.Content>
    </Mention.Root>,
  );

  await userEvent.type(screen.getByRole("combobox"), "@");
  const list = await screen.findByRole("listbox");

  expect(list).toHaveAttribute("data-align", "start");
  await waitFor(() => expect(list).toHaveStyle({ left }));
});
