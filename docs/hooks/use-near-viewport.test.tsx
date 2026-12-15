import { act, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, expect, test, vi } from "vitest";

import { useNearViewport } from "@/hooks/use-near-viewport";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubIntersectionObserver() {
  let observerCallback: IntersectionObserverCallback | undefined;

  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        observerCallback = callback;
      }
      observe() {}
      disconnect() {}
    },
  );

  return (...states: boolean[]) => {
    act(() => {
      observerCallback?.(
        states.map(
          (isIntersecting) => ({ isIntersecting }) as IntersectionObserverEntry,
        ),
        {} as IntersectionObserver,
      );
    });
  };
}

function Preview() {
  const ref = React.useRef<HTMLDivElement>(null);
  const isNearViewport = useNearViewport(ref);

  return <div ref={ref}>{isNearViewport ? "loaded" : "pending"}</div>;
}

test("stays pending until the element nears the viewport", () => {
  const deliver = stubIntersectionObserver();
  render(<Preview />);

  deliver(false);

  expect(screen.getByText("pending")).toBeInTheDocument();
});

test("loads when the element nears the viewport", () => {
  const deliver = stubIntersectionObserver();
  render(<Preview />);

  deliver(true);

  expect(screen.getByText("loaded")).toBeInTheDocument();
});

test("loads when a batch starts with a stale entry", () => {
  const deliver = stubIntersectionObserver();
  render(<Preview />);

  deliver(false, true);

  expect(screen.getByText("loaded")).toBeInTheDocument();
});
