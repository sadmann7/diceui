import "@testing-library/jest-dom/vitest";
import { fireEvent, render } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import * as BaseStack from "@/registry/bases/base/ui/stack";
import * as RadixStack from "@/registry/bases/radix/ui/stack";
import * as UiSdkStack from "@/registry/bases/ui-sdk/ui/stack";

describe.each([
  ["radix", RadixStack],
  ["base", BaseStack],
  ["ui-sdk", UiSdkStack],
])("Stack (%s) hover", (_, { Stack, StackItem }) => {
  function renderStack() {
    render(
      <Stack expandOnHover>
        <StackItem>One</StackItem>
        <StackItem>Two</StackItem>
      </Stack>,
    );
    const stack = document.querySelector("[data-slot=stack]");
    if (!stack) throw new Error("Stack not rendered");
    return stack;
  }

  test("collapses when the pointer leaves", () => {
    const stack = renderStack();

    fireEvent.mouseEnter(stack);
    expect(stack).toHaveAttribute("data-state", "expanded");

    fireEvent.mouseLeave(stack);
    expect(stack).toHaveAttribute("data-state", "collapsed");
  });

  test("stays expanded while an item is dragged out of it", () => {
    const stack = renderStack();

    fireEvent.mouseEnter(stack);
    fireEvent.pointerDown(stack);
    fireEvent.mouseLeave(stack);

    expect(stack).toHaveAttribute("data-state", "expanded");
  });

  test.each(["pointerUp", "pointerCancel"] as const)(
    "collapses on %s outside it after a drag out",
    (release) => {
      const stack = renderStack();

      fireEvent.mouseEnter(stack);
      fireEvent.pointerDown(stack);
      fireEvent.mouseLeave(stack);
      fireEvent[release](document.body);

      expect(stack).toHaveAttribute("data-state", "collapsed");
    },
  );

  test("collapses on the next leave after a drag that ended outside it", () => {
    const stack = renderStack();

    fireEvent.mouseEnter(stack);
    fireEvent.pointerDown(stack);
    fireEvent.mouseLeave(stack);
    fireEvent.pointerUp(document.body);
    fireEvent.mouseEnter(stack);
    fireEvent.mouseLeave(stack);

    expect(stack).toHaveAttribute("data-state", "collapsed");
  });

  test("stays expanded when the pointer is released inside it", () => {
    const stack = renderStack();

    fireEvent.mouseMove(stack);
    fireEvent.pointerDown(stack);
    fireEvent.pointerUp(stack);

    expect(stack).toHaveAttribute("data-state", "expanded");
  });
});
