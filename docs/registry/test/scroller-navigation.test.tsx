import "@testing-library/jest-dom/vitest";
import { virtual } from "@guidepup/virtual-screen-reader";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import * as BaseScroller from "@/registry/bases/base/ui/scroller";
import * as RadixScroller from "@/registry/bases/radix/ui/scroller";
import * as UiSdkScroller from "@/registry/bases/ui-sdk/ui/scroller";

const CLIENT_WIDTH = 100;
const SCROLL_WIDTH = 300;

function isScroller(element: HTMLElement) {
  return element.dataset.slot === "scroller";
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(
    function (this: HTMLElement) {
      return isScroller(this) ? CLIENT_WIDTH : 0;
    },
  );
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockImplementation(
    function (this: HTMLElement) {
      return isScroller(this) ? SCROLL_WIDTH : 0;
    },
  );
});

afterEach(async () => {
  await virtual.stop();
  vi.restoreAllMocks();
});

function getScroller() {
  const scroller = document.querySelector<HTMLElement>("[data-slot=scroller]");
  if (!scroller) throw new Error("Scroller not rendered");
  return scroller;
}

function scrollTo(scrollLeft: number) {
  const scroller = getScroller();
  scroller.scrollLeft = scrollLeft;
  fireEvent.scroll(scroller);
}

describe.each([
  ["radix", RadixScroller],
  ["base", BaseScroller],
  ["ui-sdk", UiSdkScroller],
])("Scroller (%s) navigation", (_, { Scroller }) => {
  function renderScroller(
    dir: "ltr" | "rtl",
    scrollTriggerMode?: "press" | "hover" | "click",
  ) {
    return render(
      <div dir={dir}>
        <Scroller
          orientation="horizontal"
          withNavigation
          scrollTriggerMode={scrollTriggerMode}
        >
          Content
        </Scroller>
      </div>,
    );
  }

  test("shows only the right button at the start of a left-to-right scroller", () => {
    renderScroller("ltr");

    expect(screen.getByRole("button", { name: "Scroll right" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Scroll left" }),
    ).not.toBeInTheDocument();
  });

  test.each([
    ["ltr", -20, "Scroll right", "Scroll left"],
    ["rtl", 20, "Scroll left", "Scroll right"],
  ] as const)(
    "keeps the start button hidden while a %s scroller overscrolls its start",
    (dir, scrollLeft, shown, hidden) => {
      renderScroller(dir);

      scrollTo(scrollLeft);

      expect(screen.getByRole("button", { name: shown })).toBeVisible();
      expect(
        screen.queryByRole("button", { name: hidden }),
      ).not.toBeInTheDocument();
    },
  );

  test("shows only the left button at the start of a right-to-left scroller", () => {
    renderScroller("rtl");

    expect(screen.getByRole("button", { name: "Scroll left" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Scroll right" }),
    ).not.toBeInTheDocument();
    expect(getScroller()).toHaveAttribute("data-left-scroll", "true");
    expect(getScroller()).not.toHaveAttribute("data-right-scroll");
  });

  test("shows both buttons in the middle of a right-to-left scroller", () => {
    renderScroller("rtl");

    scrollTo(-100);

    expect(screen.getByRole("button", { name: "Scroll left" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Scroll right" })).toBeVisible();
    expect(getScroller()).toHaveAttribute("data-left-right-scroll", "true");
  });

  test("shows only the right button at the end of a right-to-left scroller", () => {
    renderScroller("rtl");

    scrollTo(CLIENT_WIDTH - SCROLL_WIDTH);

    expect(screen.getByRole("button", { name: "Scroll right" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Scroll left" }),
    ).not.toBeInTheDocument();
    expect(getScroller()).toHaveAttribute("data-right-scroll", "true");
    expect(getScroller()).not.toHaveAttribute("data-left-scroll");
  });

  describe.each(["press", "hover", "click"] as const)("in %s mode", (mode) => {
    test.each(["{Enter}", " "])("scrolls when %j is pressed", async (key) => {
      const user = userEvent.setup();
      renderScroller("ltr", mode);

      await user.tab();
      expect(
        screen.getByRole("button", { name: "Scroll right" }),
      ).toHaveFocus();
      await user.keyboard(key);

      expect(getScroller().scrollLeft).toBe(40);
    });

    test("scrolls left from the keyboard in a right-to-left scroller", async () => {
      const user = userEvent.setup();
      renderScroller("rtl", mode);

      await user.tab();
      expect(screen.getByRole("button", { name: "Scroll left" })).toHaveFocus();
      await user.keyboard("{Enter}");

      expect(getScroller().scrollLeft).toBe(-40);
    });

    test("is announced as a button and scrolls from a screen reader", async () => {
      renderScroller("ltr", mode);

      await virtual.start({ container: document.body });
      await virtual.next();
      expect(await virtual.lastSpokenPhrase()).toBe("button, Scroll right");

      await virtual.press("Enter");

      expect(getScroller().scrollLeft).toBe(40);
    });
  });

  test.each([
    ["press", 40],
    ["hover", 0],
  ] as const)(
    "scrolls once at most when a pointer clicks quickly in %s mode",
    async (mode, scrollLeft) => {
      const user = userEvent.setup({ delay: null });
      renderScroller("ltr", mode);

      await user.click(screen.getByRole("button", { name: "Scroll right" }));

      expect(getScroller().scrollLeft).toBe(scrollLeft);
    },
  );

  test("doesn't add a step on release after a held press scrolled", () => {
    vi.useFakeTimers();
    renderScroller("ltr", "press");
    const button = screen.getByRole("button", { name: "Scroll right" });

    fireEvent.pointerDown(button);
    vi.advanceTimersByTime(80);
    fireEvent.pointerUp(button);
    fireEvent.click(button, { detail: 1 });
    vi.useRealTimers();

    expect(getScroller().scrollLeft).toBe(40);
  });

  test("moves focus to the scroller when the focused button disappears", async () => {
    const user = userEvent.setup();
    renderScroller("ltr");
    await user.tab();

    scrollTo(100);
    expect(screen.getByRole("button", { name: "Scroll right" })).toHaveFocus();

    scrollTo(SCROLL_WIDTH - CLIENT_WIDTH);
    expect(getScroller()).toHaveFocus();

    await user.tab();
    expect(getScroller()).not.toHaveAttribute("tabindex");
  });

  test("leaves focus alone when an unfocused button disappears", () => {
    renderScroller("ltr");

    scrollTo(SCROLL_WIDTH - CLIENT_WIDTH);

    expect(document.body).toHaveFocus();
  });
});
