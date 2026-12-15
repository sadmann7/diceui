import "@testing-library/jest-dom/vitest";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import * as BaseMasonry from "@/registry/bases/base/ui/masonry";
import * as RadixMasonry from "@/registry/bases/radix/ui/masonry";
import * as UiSdkMasonry from "@/registry/bases/ui-sdk/ui/masonry";

interface MockResizeObserverInstance {
  callback: ResizeObserverCallback;
  observed: Set<Element>;
  disconnected: boolean;
}

describe.each([
  ["radix", RadixMasonry],
  ["base", BaseMasonry],
  ["ui-sdk", UiSdkMasonry],
])("Masonry (%s) item resize", (_, { Masonry, MasonryItem }) => {
  const originalResizeObserver = globalThis.ResizeObserver;
  const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
  const originalCancelAnimationFrame = globalThis.cancelAnimationFrame;
  const originalOffsetHeight = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "offsetHeight",
  );
  const originalOffsetWidth = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "offsetWidth",
  );
  const originalClientHeight = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "clientHeight",
  );
  const originalClientWidth = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "clientWidth",
  );

  let observers: MockResizeObserverInstance[] = [];
  let heights = new WeakMap<Element, number>();
  let rafQueue = new Map<number, FrameRequestCallback>();
  let nextRafId = 1;
  let rafCallCount = 0;

  function flushAnimationFrame(timestamp = performance.now() + 1000) {
    const callbacks = Array.from(rafQueue.entries());
    rafQueue.clear();
    for (const [, cb] of callbacks) {
      cb(timestamp);
    }
  }

  function triggerResize(target: Element) {
    for (const observer of observers) {
      if (!observer.disconnected && observer.observed.has(target)) {
        observer.callback(
          [{ target } as ResizeObserverEntry],
          {} as ResizeObserver,
        );
      }
    }
  }

  beforeEach(() => {
    observers = [];
    heights = new WeakMap<Element, number>();
    rafQueue = new Map<number, FrameRequestCallback>();
    nextRafId = 1;
    rafCallCount = 0;

    globalThis.ResizeObserver = class MockResizeObserver {
      private instance: MockResizeObserverInstance;

      constructor(callback: ResizeObserverCallback) {
        this.instance = {
          callback,
          observed: new Set(),
          disconnected: false,
        };
        observers.push(this.instance);
      }

      observe(target: Element) {
        this.instance.observed.add(target);
      }

      unobserve(target: Element) {
        this.instance.observed.delete(target);
      }

      disconnect() {
        this.instance.disconnected = true;
        this.instance.observed.clear();
      }
    };

    globalThis.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      rafCallCount += 1;
      const id = nextRafId++;
      rafQueue.set(id, cb);
      return id;
    });

    globalThis.cancelAnimationFrame = vi.fn((id: number) => {
      rafQueue.delete(id);
    });

    Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
      configurable: true,
      get() {
        return heights.get(this) ?? 100;
      },
    });

    Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
      configurable: true,
      get() {
        return 300;
      },
    });

    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return 800;
      },
    });

    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get() {
        return 300;
      },
    });
  });

  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver;
    globalThis.requestAnimationFrame = originalRequestAnimationFrame;
    globalThis.cancelAnimationFrame = originalCancelAnimationFrame;

    if (originalOffsetHeight) {
      Object.defineProperty(
        HTMLElement.prototype,
        "offsetHeight",
        originalOffsetHeight,
      );
    } else {
      delete (HTMLElement.prototype as { offsetHeight?: number }).offsetHeight;
    }

    if (originalOffsetWidth) {
      Object.defineProperty(
        HTMLElement.prototype,
        "offsetWidth",
        originalOffsetWidth,
      );
    } else {
      delete (HTMLElement.prototype as { offsetWidth?: number }).offsetWidth;
    }

    if (originalClientHeight) {
      Object.defineProperty(
        HTMLElement.prototype,
        "clientHeight",
        originalClientHeight,
      );
    } else {
      delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }

    if (originalClientWidth) {
      Object.defineProperty(
        HTMLElement.prototype,
        "clientWidth",
        originalClientWidth,
      );
    } else {
      delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
    }
  });

  test("reflows items and container height when an item resizes", () => {
    const { container } = render(
      <Masonry columnCount={1} gap={10} defaultWidth={300} defaultHeight={800}>
        <MasonryItem data-testid="item-0">Item 0</MasonryItem>
        <MasonryItem data-testid="item-1">Item 1</MasonryItem>
      </Masonry>,
    );

    act(() => {
      flushAnimationFrame();
    });

    const item0 = container.querySelector(
      '[data-testid="item-0"]',
    ) as HTMLElement;
    const item1 = container.querySelector(
      '[data-testid="item-1"]',
    ) as HTMLElement;
    const viewport = item0.parentElement as HTMLElement;

    expect(item0.style.top).toBe("0px");
    expect(item1.style.top).toBe("110px");
    expect(viewport.style.height).toBe("220px");

    heights.set(item0, 200);

    act(() => {
      triggerResize(item0);
      flushAnimationFrame();
      flushAnimationFrame();
    });

    expect(item0.style.top).toBe("0px");
    expect(item1.style.top).toBe("210px");
    expect(viewport.style.height).toBe("320px");
  });

  test("coalesces repeated resizes of the same item into one animation frame", () => {
    const { container } = render(
      <Masonry columnCount={1} gap={0} defaultWidth={300} defaultHeight={800}>
        <MasonryItem data-testid="item-0">Item 0</MasonryItem>
        <MasonryItem data-testid="item-1">Item 1</MasonryItem>
      </Masonry>,
    );

    act(() => {
      flushAnimationFrame();
    });

    const item0 = container.querySelector(
      '[data-testid="item-0"]',
    ) as HTMLElement;
    const item1 = container.querySelector(
      '[data-testid="item-1"]',
    ) as HTMLElement;

    rafCallCount = 0;
    heights.set(item0, 150);
    triggerResize(item0);
    heights.set(item0, 250);
    triggerResize(item0);

    expect(rafCallCount).toBe(1);

    act(() => {
      flushAnimationFrame();
      flushAnimationFrame();
    });

    expect(item1.style.top).toBe("250px");
  });

  test("cancels pending item resize frames on unmount", () => {
    const { container, unmount } = render(
      <Masonry columnCount={1} gap={0} defaultWidth={300} defaultHeight={800}>
        <MasonryItem data-testid="item-0">Item 0</MasonryItem>
        <MasonryItem data-testid="item-1">Item 1</MasonryItem>
      </Masonry>,
    );

    act(() => {
      flushAnimationFrame();
    });

    const item0 = container.querySelector(
      '[data-testid="item-0"]',
    ) as HTMLElement;

    heights.set(item0, 200);
    triggerResize(item0);

    expect(rafQueue.size).toBeGreaterThan(0);

    unmount();

    expect(rafQueue.size).toBe(0);
  });

  test("cancels pending batched update frames on unmount", () => {
    const { container, unmount } = render(
      <Masonry columnCount={1} gap={0} defaultWidth={300} defaultHeight={800}>
        <MasonryItem data-testid="item-0">Item 0</MasonryItem>
        <MasonryItem data-testid="item-1">Item 1</MasonryItem>
      </Masonry>,
    );

    act(() => {
      flushAnimationFrame();
    });

    const item0 = container.querySelector(
      '[data-testid="item-0"]',
    ) as HTMLElement;

    heights.set(item0, 200);
    triggerResize(item0);

    act(() => {
      flushAnimationFrame();
    });

    expect(rafQueue.size).toBeGreaterThan(0);

    unmount();

    expect(rafQueue.size).toBe(0);
  });
});
