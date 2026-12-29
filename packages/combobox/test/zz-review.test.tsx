import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { expect, test } from "vitest";

import * as Combobox from "../src/index";
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as never;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
const all = [
  ["tre-flip", "Tre Flip"],
  ["kickflip", "Kickflip"],
] as const;
function Items({
  items = all,
}: {
  items?: readonly (readonly [string, string])[];
}) {
  return (
    <Combobox.Content>
      {items.map(([v, l]) => (
        <Combobox.Item key={v} value={v}>
          <Combobox.ItemText>{l}</Combobox.ItemText>
        </Combobox.Item>
      ))}
    </Combobox.Content>
  );
}
test("A typing invalidates selection via onInputValueChange", async () => {
  const user = userEvent.setup();
  function C() {
    const [value, setValue] = React.useState("tre-flip");
    return (
      <Combobox.Root
        value={value}
        onValueChange={setValue}
        onInputValueChange={() => setValue("")}
      >
        <Combobox.Input />
        <Items />
      </Combobox.Root>
    );
  }
  render(<C />);
  const input = screen.getByRole("combobox");
  expect(input).toHaveValue("Tre Flip");
  await user.click(input);
  await user.keyboard("{Backspace}");
  expect(input).toHaveValue("Tre Fli");
});
test("A2 same, parent only clears when text differs from label", async () => {
  const user = userEvent.setup();
  function C() {
    const [value, setValue] = React.useState("tre-flip");
    return (
      <Combobox.Root value={value} onValueChange={setValue}>
        <Combobox.Input onChange={() => setValue("")} />
        <Items />
      </Combobox.Root>
    );
  }
  render(<C />);
  const input = screen.getByRole("combobox");
  await user.click(input);
  await user.keyboard("{Backspace}");
  expect(input).toHaveValue("Tre Fli");
});
test("B options arrive after value", async () => {
  function C({ value, items }: any) {
    return (
      <Combobox.Root value={value}>
        <Combobox.Input />
        <Items items={items} />
      </Combobox.Root>
    );
  }
  const { rerender } = render(<C value="" items={[]} />);
  rerender(<C value="kickflip" items={[]} />);
  rerender(<C value="kickflip" items={all} />);
  expect(screen.getByRole("combobox")).toHaveValue("Kickflip");
});
test("C rejected pick", async () => {
  const user = userEvent.setup();
  render(
    <>
      <Combobox.Root value="tre-flip">
        <Combobox.Input />
        <Combobox.Trigger data-testid="t" />
        <Items />
      </Combobox.Root>
      <button>out</button>
    </>,
  );
  await user.click(screen.getByTestId("t"));
  await user.click(await screen.findByRole("option", { name: "Kickflip" }));
  await user.click(screen.getByText("out"));
  expect(screen.getByRole("combobox")).toHaveValue("Tre Flip");
});
