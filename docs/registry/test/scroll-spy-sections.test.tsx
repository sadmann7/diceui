import "@testing-library/jest-dom/vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import * as React from "react";
import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import * as BaseScrollSpy from "@/registry/bases/base/ui/scroll-spy";
import * as RadixScrollSpy from "@/registry/bases/radix/ui/scroll-spy";
import * as UiSdkScrollSpy from "@/registry/bases/ui-sdk/ui/scroll-spy";

interface MockObserver {
  callback: IntersectionObserverCallback;
  observed: Set<Element>;
}

const observers: MockObserver[] = [];

function getObserver() {
  const observer = observers.at(-1);
  if (!observer) throw new Error("No observer created");
  return observer;
}

function intersect(target: Element) {
  const observer = getObserver();
  act(() => {
    observer.callback(
      [
        {
          isIntersecting: true,
          target,
          boundingClientRect: { top: 0 },
        } as IntersectionObserverEntry,
      ],
      observer as unknown as IntersectionObserver,
    );
  });
}

beforeAll(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observed = new Set<Element>();
      callback: IntersectionObserverCallback;

      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
        observers.push(this);
      }

      observe(element: Element) {
        this.observed.add(element);
      }

      unobserve(element: Element) {
        this.observed.delete(element);
      }

      disconnect() {
        this.observed.clear();
      }

      takeRecords() {
        return [];
      }
    },
  );
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  window.scrollTo = vi.fn();
});

beforeEach(() => {
  observers.length = 0;
});

describe.each([
  ["radix", RadixScrollSpy],
  ["base", BaseScrollSpy],
  ["ui-sdk", UiSdkScrollSpy],
])(
  "ScrollSpy (%s) sections",
  (_, { ScrollSpy, ScrollSpyLink, ScrollSpyNav, ScrollSpySection }) => {
    function getScrollSpy(sections: string[]) {
      return (
        <ScrollSpy defaultValue={sections[0]}>
          <ScrollSpyNav>
            {sections.map((section) => (
              <ScrollSpyLink key={section} value={section}>
                {section}
              </ScrollSpyLink>
            ))}
          </ScrollSpyNav>
          {sections.map((section) => (
            <ScrollSpySection key={section} value={section}>
              Section {section}
            </ScrollSpySection>
          ))}
        </ScrollSpy>
      );
    }

    test("scrolls a container to a section whose ID starts with a number", () => {
      const scrollTo = vi.fn();

      function ContainedScrollSpy() {
        const [container, setContainer] = React.useState<HTMLElement | null>(
          null,
        );

        return (
          <div
            ref={(element) => {
              if (element) element.scrollTo = scrollTo;
              setContainer(element);
            }}
          >
            <ScrollSpy defaultValue="intro" scrollContainer={container}>
              <ScrollSpyNav>
                <ScrollSpyLink value="intro">Intro</ScrollSpyLink>
                <ScrollSpyLink value="2024">2024</ScrollSpyLink>
              </ScrollSpyNav>
              <ScrollSpySection value="intro">Intro</ScrollSpySection>
              <ScrollSpySection value="2024">2024</ScrollSpySection>
            </ScrollSpy>
          </div>
        );
      }

      render(<ContainedScrollSpy />);

      fireEvent.click(screen.getByRole("link", { name: "2024" }));

      expect(scrollTo).toHaveBeenCalledOnce();
      expect(screen.getByRole("link", { name: "2024" })).toHaveAttribute(
        "data-state",
        "active",
      );
    });

    test("tracks a section added after the first render", async () => {
      const { rerender } = render(getScrollSpy(["one", "two"]));

      rerender(getScrollSpy(["one", "two", "three"]));

      const added = document.getElementById("three");
      if (!added) throw new Error("Section not rendered");
      expect(getObserver().observed).toContain(added);

      intersect(added);

      await waitFor(() =>
        expect(screen.getByRole("link", { name: "three" })).toHaveAttribute(
          "data-state",
          "active",
        ),
      );
    });

    test("tracks sections when the first one is added after the first render", () => {
      const { rerender } = render(getScrollSpy([]));

      rerender(getScrollSpy(["one"]));

      const added = document.getElementById("one");
      if (!added) throw new Error("Section not rendered");
      expect(getObserver().observed).toContain(added);
    });

    test("stops tracking a removed section", () => {
      const { rerender } = render(getScrollSpy(["one", "two"]));
      const removed = document.getElementById("two");
      if (!removed) throw new Error("Section not rendered");

      rerender(getScrollSpy(["one"]));

      expect(getObserver().observed).not.toContain(removed);
    });
  },
);
