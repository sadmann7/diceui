import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { createPortal } from "react-dom";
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

  function tap(target: Element) {
    fireEvent.pointerDown(target, { pointerType: "touch" });
    fireEvent.pointerUp(target, { pointerType: "touch" });
    fireEvent.mouseEnter(target);
    fireEvent.mouseLeave(target);
  }

  test("opens on a tap and closes on a tap outside it", () => {
    const stack = renderStack();

    tap(stack);
    expect(stack).toHaveAttribute("data-state", "expanded");

    tap(stack);
    expect(stack).toHaveAttribute("data-state", "expanded");

    fireEvent.pointerDown(document.body, { pointerType: "touch" });
    expect(stack).toHaveAttribute("data-state", "collapsed");
  });

  test("collapses when a mouse leaves it after a tap", () => {
    const stack = renderStack();

    tap(stack);
    fireEvent.mouseEnter(stack);
    fireEvent.pointerLeave(stack, { pointerType: "mouse" });
    fireEvent.mouseLeave(stack);

    expect(stack).toHaveAttribute("data-state", "collapsed");
  });

  test("closes on a tap outside it after a tap in a portal from an item", () => {
    render(
      <Stack expandOnHover>
        <StackItem>
          One
          {createPortal(
            <button type="button">Menu item</button>,
            document.body,
          )}
        </StackItem>
      </Stack>,
    );
    const menuItem = screen.getByRole("button", { name: "Menu item" });

    fireEvent.pointerDown(menuItem, { pointerType: "touch" });
    fireEvent.pointerUp(menuItem, { pointerType: "touch" });
    fireEvent.mouseMove(menuItem);
    fireEvent.pointerDown(document.body, { pointerType: "touch" });

    expect(document.querySelector("[data-slot=stack]")).toHaveAttribute(
      "data-state",
      "collapsed",
    );
  });

  test("stays collapsed when a touch turns into a scroll", () => {
    const stack = renderStack();

    fireEvent.pointerDown(stack, { pointerType: "touch" });
    fireEvent.pointerCancel(stack, { pointerType: "touch" });

    expect(stack).toHaveAttribute("data-state", "collapsed");
  });

  test("stays collapsed on a tap without expandOnHover", () => {
    render(
      <Stack>
        <StackItem>One</StackItem>
      </Stack>,
    );
    const stack = document.querySelector("[data-slot=stack]");
    if (!stack) throw new Error("Stack not rendered");

    tap(stack);

    expect(stack).toHaveAttribute("data-state", "collapsed");
  });
});
