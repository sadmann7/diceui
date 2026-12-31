import "@testing-library/jest-dom/vitest";
import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as BaseTimeline from "@/registry/bases/base/ui/timeline";
import * as RadixTimeline from "@/registry/bases/radix/ui/timeline";
import * as UiSdkTimeline from "@/registry/bases/ui-sdk/ui/timeline";

function getItems(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll('[data-slot="timeline-item"]'),
    (item) => ({
      status: item.getAttribute("data-status"),
      current: item.getAttribute("aria-current"),
      isAlternateRight: item.hasAttribute("data-alternate-right"),
    }),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe.each([
  ["radix", RadixTimeline],
  ["base", BaseTimeline],
  ["ui-sdk", UiSdkTimeline],
])(
  "Timeline (%s) server HTML",
  (_, { Timeline, TimelineConnector, TimelineDot, TimelineItem }) => {
    const timeline = (
      <Timeline activeIndex={1} variant="alternate">
        {["one", "two", "three"].map((item) => (
          <TimelineItem key={item}>
            <TimelineDot />
            <TimelineConnector />
          </TimelineItem>
        ))}
      </Timeline>
    );

    const expected = [
      { status: "completed", current: null, isAlternateRight: false },
      { status: "active", current: "step", isAlternateRight: true },
      { status: "pending", current: null, isAlternateRight: false },
    ];

    test("gives each item the status and side of its position", () => {
      const container = document.createElement("div");
      container.innerHTML = renderToString(timeline);

      expect(getItems(container)).toEqual(expected);
    });

    test("connects the items and hides the last connector", () => {
      const container = document.createElement("div");
      container.innerHTML = renderToString(timeline);

      const connectors = container.querySelectorAll(
        '[data-slot="timeline-connector"]',
      );
      expect(
        Array.from(connectors, (node) => node.hasAttribute("data-completed")),
      ).toEqual([true, false, false]);
      for (const connector of connectors) {
        expect(connector).toHaveClass(
          "in-[[data-slot=timeline-item]:last-child]:hidden",
        );
      }
    });

    test("hydrates without a mismatch", async () => {
      const onError = vi.spyOn(console, "error").mockImplementation(() => {});
      const onRecoverableError = vi.fn();
      const container = document.createElement("div");
      document.body.append(container);
      container.innerHTML = renderToString(timeline);

      const root = await act(() =>
        hydrateRoot(container, timeline, { onRecoverableError }),
      );

      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(onError).not.toHaveBeenCalled();
      expect(getItems(container)).toEqual(expected);
      expect(
        container.querySelectorAll('[data-slot="timeline-connector"]'),
      ).toHaveLength(2);

      act(() => root.unmount());
    });
  },
);
