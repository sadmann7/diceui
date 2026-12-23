import { act, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import BaseDemo from "@/registry/bases/base/examples/tail-view-demo";
import * as BaseTailView from "@/registry/bases/base/ui/tail-view";
import RadixDemo from "@/registry/bases/radix/examples/tail-view-demo";
import * as RadixTailView from "@/registry/bases/radix/ui/tail-view";
import UiSdkDemo from "@/registry/bases/ui-sdk/examples/tail-view-demo";
import * as UiSdkTailView from "@/registry/bases/ui-sdk/ui/tail-view";

const LINE_HEIGHT = 20;
const VIEWPORT_HEIGHT = 200;

let isHidden = false;

function getIsViewport(element: HTMLElement) {
  return element.dataset.slot === "tail-view-lines";
}

beforeEach(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  isHidden = false;
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
    function (this: HTMLElement) {
      if (isHidden) return 0;
      return getIsViewport(this) ? VIEWPORT_HEIGHT : LINE_HEIGHT;
    },
  );
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(() =>
    isHidden ? 0 : 400,
  );
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(() =>
    isHidden ? 0 : VIEWPORT_HEIGHT,
  );
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(
    function (this: Element) {
      const content = this.firstElementChild as HTMLElement | null;
      return Math.max(
        VIEWPORT_HEIGHT,
        Number.parseFloat(content?.style.height ?? "0"),
      );
    },
  );
  // Scrolls like a browser: within bounds, with an event when it moves.
  const positions = new WeakMap<Element, number>();
  vi.spyOn(Element.prototype, "scrollTop", "get").mockImplementation(function (
    this: Element,
  ) {
    const position = positions.get(this) ?? 0;
    const max = this.scrollHeight - this.clientHeight;
    if (isHidden || position <= max) return position;
    positions.set(this, max);
    queueMicrotask(() => act(() => void fireEvent.scroll(this)));
    return max;
  });
  vi.spyOn(Element.prototype, "scrollTop", "set").mockImplementation(function (
    this: Element,
    value: number,
  ) {
    if (isHidden) return;
    const max = this.scrollHeight - this.clientHeight;
    const next = Math.min(Math.max(0, value), max);
    if (next === this.scrollTop) return;
    positions.set(this, next);
    queueMicrotask(() => act(() => void fireEvent.scroll(this)));
  });
  Element.prototype.scrollTo = function (options?: ScrollToOptions | number) {
    if (typeof options === "object") this.scrollTop = options.top ?? 0;
  };
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function getLines(count: number, start = 1) {
  return Array.from({ length: count }, (_, index) =>
    (start + index) % 10 === 0
      ? `error ${start + index}`
      : `line ${start + index}`,
  );
}

const observers = new Set<{ resize: () => void }>();

function stubResizeObserver() {
  observers.clear();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      private readonly targets = new Set<HTMLElement>();
      private readonly callback: ResizeObserverCallback;
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
        observers.add(this);
      }
      observe(target: HTMLElement) {
        this.targets.add(target);
      }
      unobserve(target: HTMLElement) {
        this.targets.delete(target);
      }
      disconnect() {
        this.targets.clear();
      }
      resize() {
        const entries = [...this.targets].map((target) => ({
          target,
          borderBoxSize: [{ blockSize: target.offsetHeight, inlineSize: 400 }],
        }));
        this.callback(
          entries as unknown as ResizeObserverEntry[],
          this as unknown as ResizeObserver,
        );
      }
    },
  );
}

async function notifyObservers() {
  await act(async () => {
    for (const observer of [...observers].reverse()) observer.resize();
  });
}

const bases = [
  ["radix", RadixTailView],
  ["base", BaseTailView],
  ["ui-sdk", UiSdkTailView],
] as unknown as [string, typeof BaseTailView][];

describe.each(bases)("TailView (%s)", (_, ui) => {
  function Example({
    getMessage = () => null,
    wrap,
    ...props
  }: Omit<BaseTailView.TailViewProps<string>, "children"> & {
    getMessage?: (lines: readonly string[]) => string | null;
    wrap?: boolean;
  }) {
    return (
      <ui.TailView {...props}>
        <ui.TailViewFilter />
        <ui.TailViewStatus data-testid="status" />
        <ui.TailViewContent>
          <ui.TailViewLines wrap={wrap}>
            {(line: string) => (
              <ui.TailViewLine>
                <ui.TailViewLineNumber />
                <ui.TailViewLineText>{line}</ui.TailViewLineText>
              </ui.TailViewLine>
            )}
          </ui.TailViewLines>
          <ui.TailViewEmpty />
          <ui.TailViewJump />
        </ui.TailViewContent>
        <ui.TailViewAnnouncer data-testid="announcer" getMessage={getMessage} />
      </ui.TailView>
    );
  }

  async function renderExample(props: React.ComponentProps<typeof Example>) {
    const view = render(<Example {...props} />);
    await act(async () => {});
    return {
      log: screen.getByRole("log"),
      update: async (nextProps: React.ComponentProps<typeof Example>) => {
        view.rerender(<Example {...nextProps} />);
        await act(async () => {});
      },
    };
  }

  async function scrollTo(log: HTMLElement, top: number) {
    await act(async () => {
      log.scrollTop = top;
    });
  }

  function getNumbers(log: HTMLElement) {
    return [...log.querySelectorAll('[data-slot="tail-view-line-number"]')].map(
      (element) => Number(element.textContent),
    );
  }

  function getDistanceFromEnd(log: HTMLElement) {
    return log.scrollHeight - log.clientHeight - log.scrollTop;
  }

  test("starts at the end with only the lines on screen", async () => {
    const { log } = await renderExample({ lines: getLines(100_000) });
    const numbers = getNumbers(log);
    expect(numbers.at(-1)).toBe(100_000);
    expect(numbers.length).toBeLessThan(40);
    expect(log).toHaveAttribute("aria-live", "off");
    expect(screen.getByTestId("status")).toHaveTextContent(
      "100,000 lines · following",
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  test("follows new lines until it's scrolled up", async () => {
    const onFollowChange = vi.fn();
    const { log, update } = await renderExample({
      lines: getLines(100),
      onFollowChange,
    });
    await update({ lines: getLines(120), onFollowChange });
    expect(getNumbers(log).at(-1)).toBe(120);
    expect(onFollowChange).not.toHaveBeenCalled();

    await scrollTo(log, 1000);
    expect(onFollowChange.mock.calls).toEqual([[false]]);
    expect(screen.getByRole("button")).toHaveTextContent("Jump to latest");

    await update({ lines: getLines(1320), onFollowChange });
    expect(log.scrollTop).toBe(1000);
    const jump = screen.getByRole("button", { name: "1,200 new lines" });

    fireEvent.click(jump);
    await act(async () => {});
    expect(getDistanceFromEnd(log)).toBe(0);
    expect(getNumbers(log).at(-1)).toBe(1320);
    expect(onFollowChange.mock.calls).toEqual([[false], [true]]);
    expect(log).toHaveFocus();
    expect(screen.queryByRole("button")).toBeNull();
  });

  test("resumes when it's scrolled back to the end", async () => {
    const { log, update } = await renderExample({ lines: getLines(100) });
    await scrollTo(log, 500);
    await scrollTo(log, log.scrollHeight);
    expect(screen.queryByRole("button")).toBeNull();
    await update({ lines: getLines(101) });
    expect(getNumbers(log).at(-1)).toBe(101);
  });

  test("pauses on the wheel before the page scrolls", async () => {
    const { log, update } = await renderExample({ lines: getLines(100) });
    fireEvent.wheel(log, { deltaY: 10 });
    expect(screen.queryByRole("button")).toBeNull();
    fireEvent.wheel(log, { deltaY: -10 });
    const { scrollTop } = log;
    await update({ lines: getLines(101) });
    expect(log.scrollTop).toBe(scrollTop);
    expect(
      screen.getByRole("button", { name: "1 new line" }),
    ).toBeInTheDocument();
  });

  test.each(["ArrowUp", "PageUp", "Home"])(
    "pauses on %s before the page scrolls",
    async (key) => {
      const { log, update } = await renderExample({ lines: getLines(100) });
      fireEvent.keyDown(log, { key: "ArrowDown" });
      expect(screen.queryByRole("button")).toBeNull();
      fireEvent.keyDown(log, { key });
      const { scrollTop } = log;
      await update({ lines: getLines(101) });
      expect(log.scrollTop).toBe(scrollTop);
      expect(
        screen.getByRole("button", { name: "1 new line" }),
      ).toBeInTheDocument();
    },
  );

  test("keeps following when Shift scrolls sideways", async () => {
    const { log } = await renderExample({ lines: getLines(100) });
    fireEvent.wheel(log, { deltaY: -10, shiftKey: true });
    expect(screen.queryByRole("button")).toBeNull();
  });

  describe("while hidden", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      stubResizeObserver();
    });

    async function setIsHidden(nextIsHidden: boolean) {
      isHidden = nextIsHidden;
      await notifyObservers();
      await act(async () => void vi.advanceTimersByTime(1000));
    }

    async function renderPaused() {
      const view = await renderExample({ lines: getLines(1000) });
      await scrollTo(view.log, 10_000);
      await act(async () => void vi.advanceTimersByTime(1000));
      return view;
    }

    test("keeps your place", async () => {
      const { log } = await renderPaused();
      await setIsHidden(true);
      await setIsHidden(false);
      expect(log.scrollTop).toBe(10_000);
    });

    test("keeps your place when old lines are dropped", async () => {
      const { log, update } = await renderPaused();
      await setIsHidden(true);
      await update({ lines: getLines(1000, 51), firstLineNumber: 51 });
      await setIsHidden(false);
      expect(log.scrollTop).toBe(9000);
    });

    test("goes to the oldest line left when yours is dropped", async () => {
      const { log, update } = await renderPaused();
      await setIsHidden(true);
      await update({ lines: getLines(1000, 601), firstLineNumber: 601 });
      await setIsHidden(false);
      expect(log.scrollTop).toBe(0);
    });
  });

  test("stays paused when the scroll event of a new line comes late", async () => {
    const onFollowChange = vi.fn();
    const { log } = await renderExample({
      lines: getLines(100),
      onFollowChange,
    });
    fireEvent.keyDown(log, { key: "PageUp" });
    fireEvent.scroll(log);
    expect(onFollowChange.mock.calls).toEqual([[false]]);
  });

  test("doesn't resume while a selection is dragged to the end", async () => {
    const { log } = await renderExample({ lines: getLines(100) });
    await scrollTo(log, 1500);
    fireEvent.pointerDown(screen.getByText("line 81"));
    await scrollTo(log, log.scrollHeight);
    fireEvent.pointerUp(document);
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  test("resumes on End before the page scrolls", async () => {
    const { log } = await renderExample({ lines: getLines(100) });
    await scrollTo(log, 500);
    fireEvent.keyDown(log, { key: "End" });
    await act(async () => {});
    expect(getDistanceFromEnd(log)).toBe(0);
    expect(screen.queryByRole("button")).toBeNull();
  });

  test("stays paused when Shift+End extends a selection", async () => {
    const { log } = await renderExample({ lines: getLines(100) });
    await scrollTo(log, 500);
    fireEvent.keyDown(log, { key: "End", shiftKey: true });
    await act(async () => {});
    expect(log.scrollTop).toBe(500);
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  test("goes to the first line on Home", async () => {
    const { log } = await renderExample({ lines: getLines(1000) });
    fireEvent.keyDown(log, { key: "Home" });
    await act(async () => {});
    expect(log.scrollTop).toBe(0);
    expect(getNumbers(log)[0]).toBe(1);
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  test("pauses while text is selected", async () => {
    const { log } = await renderExample({ lines: getLines(100) });
    fireEvent.pointerDown(screen.getByText("line 99"));
    document.getSelection()?.selectAllChildren(log);
    fireEvent(document, new Event("selectionchange"));
    expect(screen.getByRole("button")).toBeInTheDocument();
    document.getSelection()?.removeAllRanges();
  });

  test("holds still under a pressed pointer until it's released", async () => {
    const { log, update } = await renderExample({ lines: getLines(100) });
    const { scrollTop } = log;
    fireEvent.pointerDown(screen.getByText("line 99"));
    await update({ lines: getLines(105) });
    expect(log.scrollTop).toBe(scrollTop);

    fireEvent.pointerUp(document);
    await act(async () => {});
    expect(getDistanceFromEnd(log)).toBe(0);
    expect(screen.queryByRole("button")).toBeNull();
  });

  test("filters by text, highlights matches and keeps following", async () => {
    const { log, update } = await renderExample({ lines: getLines(1000) });
    const input = screen.getByRole("searchbox", { name: "Filter lines" });
    fireEvent.change(input, { target: { value: "ERROR" } });
    await act(async () => {});
    expect(getNumbers(log).at(-1)).toBe(1000);
    expect(getNumbers(log).every((number) => number % 10 === 0)).toBe(true);
    expect(log.querySelector("mark")).toHaveTextContent("error");
    const status = screen.getByTestId("status");
    expect(status).toHaveTextContent("100 matches · following");

    await update({ lines: getLines(1010) });
    expect(getNumbers(log).at(-1)).toBe(1010);
    expect(status).toHaveTextContent("101 matches · following");
    expect(status.querySelector('[role="status"]')).toHaveTextContent(
      "100 matches",
    );

    fireEvent.change(input, { target: { value: "(" } });
    expect(screen.getByText("No lines match “(”.")).toBeInTheDocument();
  });

  test("searches again when lines change, drop or restart", async () => {
    const { update } = await renderExample({
      lines: ["a", "error b", "c"],
      defaultFilter: "error",
    });
    const status = screen.getByTestId("status");
    expect(status).toHaveTextContent("1 match ·");
    await update({ lines: ["a", "error b", "c error", "error d"] });
    expect(status).toHaveTextContent("3 matches ·");
    await update({
      lines: ["c error", "error d", "e", "error f"],
      firstLineNumber: 3,
    });
    expect(status).toHaveTextContent("3 matches ·");
    await update({ lines: ["error a", "b"] });
    expect(status).toHaveTextContent("1 match ·");
  });

  test("searches again when lineTextKey says the text changed", async () => {
    const lines = getLines(20);
    const { update } = await renderExample({ lines, defaultFilter: "error" });
    const status = screen.getByTestId("status");
    expect(status).toHaveTextContent("2 matches ·");

    const getLineText = vi.fn((line: string) => `error ${line}`);
    await update({ lines, getLineText, lineTextKey: "prefixed" });
    expect(status).toHaveTextContent("20 matches ·");

    getLineText.mockClear();
    await update({
      lines: [...lines, "line 21"],
      getLineText: (line) => getLineText(line),
      lineTextKey: "prefixed",
    });
    expect(status).toHaveTextContent("21 matches ·");
    expect(getLineText.mock.calls).toEqual([["line 21"]]);
  });

  test("announces the current matches when it pauses", async () => {
    const { log, update } = await renderExample({
      lines: getLines(1000),
      defaultFilter: "error",
    });
    const announced = screen
      .getByTestId("status")
      .querySelector('[role="status"]');
    expect(announced).toHaveTextContent("100 matches · following");
    await update({ lines: getLines(1200) });
    expect(announced).toHaveTextContent("100 matches · following");

    await scrollTo(log, 500);
    expect(announced).toHaveTextContent("120 matches · paused");
    await update({ lines: getLines(1300) });
    expect(announced).toHaveTextContent("120 matches · paused");
  });

  test.each([
    ["", 601],
    ["error", 610],
  ])(
    "goes to the oldest line left when yours is dropped, filter %j",
    async (defaultFilter, firstNumber) => {
      vi.useFakeTimers();
      const { log, update } = await renderExample({
        lines: getLines(1000),
        defaultFilter,
      });
      await scrollTo(log, defaultFilter ? 1000 : 10_000);
      await act(async () => void vi.advanceTimersByTime(1000));
      await update({ lines: getLines(1000, 601), firstLineNumber: 601 });
      expect(log.scrollTop).toBe(0);
      expect(getNumbers(log)[0]).toBe(firstNumber);
      expect(screen.getByRole("button")).toBeInTheDocument();
    },
  );

  test("keeps your place when old lines are dropped", async () => {
    vi.useFakeTimers();
    const { log, update } = await renderExample({ lines: getLines(1000) });
    await scrollTo(log, 10_000);
    await act(async () => void vi.advanceTimersByTime(1000));
    await update({ lines: getLines(1000, 51), firstLineNumber: 51 });
    expect(log.scrollTop).toBe(9000);
    expect(
      screen.getByRole("button", { name: "50 new lines" }),
    ).toBeInTheDocument();
  });

  test("waits for a scroll to end before old lines are dropped", async () => {
    vi.useFakeTimers();
    const { log, update } = await renderExample({ lines: getLines(1000) });
    await scrollTo(log, 10_000);
    await update({ lines: getLines(1000, 51), firstLineNumber: 51 });
    expect(log.scrollTop).toBe(10_000);
    const [first] = getNumbers(log);

    await act(async () => void vi.advanceTimersByTime(1000));
    expect(log.scrollTop).toBe(9000);
    expect(getNumbers(log)[0]).toBe(first);
  });

  test("keeps following after a click while old lines are dropped", async () => {
    const onFollowChange = vi.fn();
    const { log, update } = await renderExample({ lines: getLines(1000) });
    fireEvent.pointerDown(screen.getByText("line 999"));
    await update({
      lines: getLines(1000, 51),
      firstLineNumber: 51,
      onFollowChange,
    });
    fireEvent.pointerUp(document);
    await act(async () => {});
    expect(getDistanceFromEnd(log)).toBe(0);
    expect(getNumbers(log).at(-1)).toBe(1050);
    expect(onFollowChange).not.toHaveBeenCalled();
  });

  test("stays paused when a filter makes the log shorter", async () => {
    const { log } = await renderExample({ lines: getLines(1000) });
    await scrollTo(log, 10_000);
    const input = screen.getByRole("searchbox", { name: "Filter lines" });
    fireEvent.change(input, { target: { value: "error 99" } });
    // A browser moves a log that became shorter back within its bounds.
    await scrollTo(log, 0);
    expect(getNumbers(log)).toEqual([990]);
    expect(
      screen.getByRole("button", { name: "Jump to latest" }),
    ).toBeInTheDocument();
  });

  test("follows while a full log drops old lines", async () => {
    const { log, update } = await renderExample({ lines: getLines(1000) });
    await update({ lines: getLines(1000, 51), firstLineNumber: 51 });
    expect(getDistanceFromEnd(log)).toBe(0);
    expect(getNumbers(log).at(-1)).toBe(1050);
  });

  describe("with wrapped lines", () => {
    let isNarrow = false;

    function getHeight(number: number) {
      const height = LINE_HEIGHT * (1 + (number % 4));
      return isNarrow ? height * 2 : height;
    }

    function getTopLine(log: HTMLElement) {
      const rows = log.querySelector<HTMLElement>('[style*="translateY"]');
      let start = Number.parseFloat(
        rows?.style.transform.replace("translateY(", "") ?? "",
      );
      for (const number of getNumbers(log)) {
        const end = start + getHeight(number);
        if (end > log.scrollTop) {
          return { number, offset: log.scrollTop - start };
        }
        start = end;
      }
      return null;
    }

    function getLineTop(log: HTMLElement, target: number) {
      const rows = log.querySelector<HTMLElement>('[style*="translateY"]');
      const start = Number.parseFloat(
        rows?.style.transform.replace("translateY(", "") ?? "",
      );
      return getNumbers(log)
        .filter((number) => number < target)
        .reduce(
          (top, number) => top + getHeight(number),
          start - log.scrollTop,
        );
    }

    async function settle() {
      // Each pass can bring lines on screen that aren't measured yet.
      for (let pass = 0; pass < 5; pass++) await notifyObservers();
      await act(async () => void vi.advanceTimersByTime(1000));
    }

    beforeEach(() => {
      isNarrow = false;
      vi.useFakeTimers();
      stubResizeObserver();
      vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
        function (this: HTMLElement) {
          if (getIsViewport(this)) return VIEWPORT_HEIGHT;
          const number = this.querySelector(
            '[data-slot="tail-view-line-number"]',
          );
          return number ? getHeight(Number(number.textContent)) : LINE_HEIGHT;
        },
      );
    });

    test("follows to the end of the last line", async () => {
      const { log, update } = await renderExample({
        lines: getLines(1000),
        wrap: true,
      });
      await settle();
      expect(getDistanceFromEnd(log)).toBe(0);
      expect(getNumbers(log).at(-1)).toBe(1000);

      await update({ lines: getLines(1007), wrap: true });
      await settle();
      expect(getDistanceFromEnd(log)).toBe(0);
      expect(getNumbers(log).at(-1)).toBe(1007);
      expect(screen.queryByRole("button")).toBeNull();
    });

    test("keeps your place when old lines are dropped", async () => {
      const { log, update } = await renderExample({
        lines: getLines(1000),
        wrap: true,
      });
      await scrollTo(log, 10_010);
      await settle();
      const top = getTopLine(log);
      expect(top?.number).toBeGreaterThan(51);

      await update({
        lines: getLines(1000, 51),
        firstLineNumber: 51,
        wrap: true,
      });
      await settle();
      expect(getTopLine(log)).toEqual(top);
    });

    test("stays put when it restarts while paused", async () => {
      const { log, update } = await renderExample({
        lines: getLines(1000),
        wrap: true,
      });
      await scrollTo(log, 10_010);
      await settle();
      await update({ lines: getLines(30), wrap: true });
      await settle();
      const top = getTopLine(log);
      expect(top?.number).toBeLessThan(31);

      for (let count = 31; count < 60; count++) {
        await update({ lines: getLines(count), wrap: true });
        await notifyObservers();
      }
      await settle();
      expect(getTopLine(log)).toEqual(top);
      expect(screen.getByRole("button")).toBeInTheDocument();
    });

    test("stays put when it's paused without a scroll", async () => {
      const { log, update } = await renderExample({
        lines: getLines(1000),
        wrap: true,
        follow: true,
      });
      await settle();
      for (let count = 1001; count <= 1007; count++) {
        await update({ lines: getLines(count), wrap: true, follow: true });
      }
      const lines = getLines(1007);
      await update({ lines, wrap: true, follow: false });
      const top = getTopLine(log);
      expect(top?.number).toBeGreaterThan(990);

      for (let count = 1008; count < 1030; count++) {
        await update({ lines: getLines(count), wrap: true, follow: false });
        await notifyObservers();
      }
      await settle();
      expect(getTopLine(log)).toEqual(top);
    });

    test.each([1510, 2030])(
      "keeps your place when the filter is cleared at %i",
      async (offset) => {
        const lines = getLines(1000);
        const { log, update } = await renderExample({
          lines,
          wrap: true,
          filter: "error",
        });
        await scrollTo(log, offset);
        await settle();
        const top = getTopLine(log);
        expect(top?.number).toBeGreaterThan(100);

        await update({ lines, wrap: true, filter: "" });
        await settle();
        expect(getTopLine(log)).toEqual(top);
      },
    );

    test("scrolls up evenly after its width changes", async () => {
      const { log } = await renderExample({
        lines: getLines(1000),
        wrap: true,
      });
      await scrollTo(log, 0);
      await settle();
      for (let top = 100; top <= 3000; top += 100) {
        await scrollTo(log, top);
        await notifyObservers();
      }
      await settle();
      isNarrow = true;
      await settle();

      for (let step = 0; step < 30; step++) {
        const number = getTopLine(log)?.number ?? 0;
        const top = getLineTop(log, number);
        await scrollTo(log, log.scrollTop - 60);
        await notifyObservers();
        expect(getLineTop(log, number)).toBe(top + 60);
      }
    });

    test("goes to the oldest line left when yours is dropped", async () => {
      const { log, update } = await renderExample({
        lines: getLines(1000),
        wrap: true,
      });
      await scrollTo(log, 5000);
      await settle();
      await update({
        lines: getLines(1000, 601),
        firstLineNumber: 601,
        wrap: true,
      });
      await settle();
      expect(getTopLine(log)).toEqual({ number: 601, offset: 0 });
      expect(screen.getByRole("button")).toBeInTheDocument();
    });
  });

  test("stays where the parent keeps it when controlled", async () => {
    const onFollowChange = vi.fn();
    const { log, update } = await renderExample({
      lines: getLines(100),
      follow: false,
      onFollowChange,
    });
    expect(log.scrollTop).toBe(0);
    fireEvent.click(screen.getByRole("button"));
    expect(onFollowChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(log.scrollTop).toBe(0);
    await update({ lines: getLines(100), follow: true, onFollowChange });
    expect(getDistanceFromEnd(log)).toBe(0);
  });

  test("announces only what getMessage returns, at most once a second", async () => {
    vi.useFakeTimers();
    const getMessage = vi.fn((lines: readonly string[]) => {
      const errors = lines.filter((line) => line.startsWith("error"));
      return errors.at(-1) ?? null;
    });
    const { update } = await renderExample({ lines: getLines(10), getMessage });
    const announcer = screen.getByTestId("announcer");
    act(() => void vi.advanceTimersByTime(3000));
    expect(getMessage).not.toHaveBeenCalled();

    await update({ lines: getLines(15), getMessage });
    await update({ lines: getLines(21), getMessage });
    act(() => void vi.advanceTimersByTime(1000));
    expect(getMessage.mock.calls).toEqual([[getLines(11, 11)]]);
    expect(announcer).toHaveTextContent("error 20");

    await update({ lines: getLines(25), getMessage });
    act(() => void vi.advanceTimersByTime(1000));
    expect(announcer).toHaveTextContent("error 20");
  });
});

describe.each([
  ["radix", RadixDemo],
  ["base", BaseDemo],
  ["ui-sdk", UiSdkDemo],
])("TailViewDemo (%s)", (_, Demo) => {
  test("highlights a match across the level and the message", async () => {
    render(<Demo />);
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "error POST" },
    });
    await act(async () => {});
    const marks = [...screen.getByRole("log").querySelectorAll("mark")];
    expect(marks.length).toBeGreaterThan(0);
    expect(marks.every((mark) => mark.textContent === "error POST")).toBe(true);
  });
});
