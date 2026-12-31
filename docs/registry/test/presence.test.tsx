import "@testing-library/jest-dom/vitest";
import { act, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, test } from "vitest";

import { Presence as BasePresence } from "@/registry/bases/base/components/presence";
import { Presence as RadixPresence } from "@/registry/bases/radix/components/presence";

interface ExitAnimation {
  finished: Promise<void>;
  effect: { getComputedTiming: () => { endTime: number } };
  finish: () => void;
  cancel: () => void;
}

function createExitAnimation(endTime = 200): ExitAnimation {
  let finish = () => {};
  let cancel = () => {};
  const finished = new Promise<void>((resolve, reject) => {
    finish = resolve;
    cancel = () => reject(new DOMException("Canceled", "AbortError"));
  });
  return {
    finished,
    effect: { getComputedTiming: () => ({ endTime }) },
    finish,
    cancel,
  };
}

function mockAnimations(animations: ExitAnimation[]) {
  Object.defineProperty(HTMLElement.prototype, "getAnimations", {
    configurable: true,
    value: () => animations,
  });
}

function flush() {
  return act(async () => {});
}

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "getAnimations");
});

describe.each([
  ["radix", RadixPresence],
  ["base", BasePresence],
])("Presence (%s)", (_, Presence) => {
  test("removes content that has no exit animation", async () => {
    const { rerender } = render(
      <Presence present>
        <div>Content</div>
      </Presence>,
    );
    expect(screen.getByText("Content")).toBeInTheDocument();

    rerender(
      <Presence present={false}>
        <div>Content</div>
      </Presence>,
    );
    await flush();

    expect(screen.queryByText("Content")).not.toBeInTheDocument();
  });

  test("renders nothing until it is present", () => {
    const { rerender } = render(
      <Presence present={false}>
        <div>Content</div>
      </Presence>,
    );
    expect(screen.queryByText("Content")).not.toBeInTheDocument();

    rerender(
      <Presence present>
        <div>Content</div>
      </Presence>,
    );

    expect(screen.getByText("Content")).toBeInTheDocument();
  });
});

describe("Presence (base) exit animations", () => {
  function getPresence(present: boolean, ref?: React.Ref<HTMLDivElement>) {
    return (
      <BasePresence present={present}>
        {({ present: isPresent }) => (
          <div ref={ref} data-present={isPresent}>
            Content
          </div>
        )}
      </BasePresence>
    );
  }

  test("keeps content mounted until its exit animation finishes", async () => {
    const animation = createExitAnimation();
    mockAnimations([animation]);
    const { rerender } = render(getPresence(true));

    rerender(getPresence(false));
    await flush();

    expect(screen.getByText("Content")).toHaveAttribute(
      "data-present",
      "false",
    );

    animation.finish();
    await flush();

    expect(screen.queryByText("Content")).not.toBeInTheDocument();
  });

  test("removes content when its exit animation is canceled", async () => {
    const animation = createExitAnimation();
    mockAnimations([animation]);
    const { rerender } = render(getPresence(true));

    rerender(getPresence(false));
    animation.cancel();
    await flush();

    expect(screen.queryByText("Content")).not.toBeInTheDocument();
  });

  test("keeps content that becomes present again before the exit finishes", async () => {
    const animation = createExitAnimation();
    mockAnimations([animation]);
    const { rerender } = render(getPresence(true));

    rerender(getPresence(false));
    rerender(getPresence(true));
    animation.finish();
    await flush();

    expect(screen.getByText("Content")).toHaveAttribute("data-present", "true");
  });

  test("doesn't wait for an animation that never ends", async () => {
    mockAnimations([createExitAnimation(Infinity)]);
    const { rerender } = render(getPresence(true));

    rerender(getPresence(false));
    await flush();

    expect(screen.queryByText("Content")).not.toBeInTheDocument();
  });

  test("keeps the ref of its child", () => {
    const ref = React.createRef<HTMLDivElement>();

    render(getPresence(true, ref));

    expect(ref.current).toBe(screen.getByText("Content"));
  });
});
