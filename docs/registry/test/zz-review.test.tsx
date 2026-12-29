import "@testing-library/jest-dom/vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";

import * as T from "@/registry/bases/radix/ui/time-picker";
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as never;
const G = () => (
  <T.TimePickerInputGroup>
    <T.TimePickerInput segment="hour" aria-label="Hour" />
    <T.TimePickerInput segment="minute" aria-label="Minute" />
  </T.TimePickerInputGroup>
);
const seg = () =>
  ["Hour", "Minute"].map(
    (n) => (screen.getByLabelText(n) as HTMLInputElement).value,
  );
test("A auto-advance outside act, like a browser", async () => {
  const g = globalThis as any;
  const prev = g.IS_REACT_ACT_ENVIRONMENT;
  g.IS_REACT_ACT_ENVIRONMENT = false;
  const onValueChange = vi.fn();
  const el = document.createElement("form");
  document.body.append(el);
  const root = createRoot(el);
  root.render(
    <T.TimePicker locale="en-GB" name="time" onValueChange={onValueChange}>
      <G />
    </T.TimePicker>,
  );
  await new Promise((r) => setTimeout(r, 50));
  const h = screen.getByLabelText("Hour") as HTMLInputElement;
  h.focus();
  await new Promise((r) => setTimeout(r, 20));
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )!.set!.call(h, "9");
  h.dispatchEvent(new Event("input", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 50));
  console.log(
    "A",
    seg(),
    onValueChange.mock.calls,
    new FormData(el).get("time"),
    document.activeElement?.getAttribute("aria-label"),
  );
  root.unmount();
  el.remove();
  g.IS_REACT_ACT_ENVIRONMENT = prev;
});
test("B app clear with half-filled", async () => {
  const user = userEvent.setup();
  function C() {
    const [v, s] = React.useState("09:30");
    return (
      <>
        <T.TimePicker locale="en-GB" value={v} onValueChange={s}>
          <G />
        </T.TimePicker>
        <button onClick={() => s("")}>clear</button>
      </>
    );
  }
  render(<C />);
  await user.click(screen.getByLabelText("Minute"));
  await user.keyboard("{Backspace}");
  await user.click(screen.getByText("clear"));
  await act(async () => {});
  console.log("B", seg());
  expect(seg()).toEqual(["--", "--"]);
});
test("C late parent", async () => {
  const user = userEvent.setup();
  function C() {
    const [v, s] = React.useState("09:30");
    return (
      <>
        <T.TimePicker
          locale="en-GB"
          value={v}
          onValueChange={(n) => setTimeout(() => act(() => s(n)), 80)}
        >
          <G />
        </T.TimePicker>
        <button>out</button>
      </>
    );
  }
  render(<C />);
  await user.click(screen.getByLabelText("Minute"));
  await user.keyboard("{Backspace}");
  await user.click(screen.getByText("out"));
  await new Promise((r) => setTimeout(r, 200));
  console.log("C", seg());
  expect(seg()).toEqual(["09", "--"]);
});
test("D default partial submits", () => {
  const { container } = render(
    <form>
      <T.TimePicker locale="en-GB" name="time" defaultValue="09:--">
        <G />
      </T.TimePicker>
    </form>,
  );
  console.log("D", new FormData(container.querySelector("form")!).get("time"));
});
