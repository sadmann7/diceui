import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import {
  Marquee,
  MarqueeContent,
  MarqueeItem,
} from "@/registry/bases/ui-sdk/ui/marquee";
import { Timeline, TimelineItem } from "@/registry/bases/ui-sdk/ui/timeline";

function renderMarquee(dir?: "ltr" | "rtl") {
  return render(
    <div dir="rtl">
      <Marquee dir={dir}>
        <MarqueeContent>
          <MarqueeItem>Item</MarqueeItem>
        </MarqueeContent>
      </Marquee>
    </div>,
  );
}

function renderTimeline(dir?: "ltr" | "rtl") {
  return render(
    <div dir="rtl">
      <Timeline dir={dir}>
        <TimelineItem>Item</TimelineItem>
      </Timeline>
    </div>,
  );
}

describe("UI SDK direction", () => {
  test("marquee follows the page direction without a dir prop", () => {
    const { container } = renderMarquee();

    expect(screen.getByRole("marquee")).not.toHaveAttribute("dir");
    expect(container.querySelector("[data-slot=marquee-content]")).toHaveClass(
      "animate-marquee-left-rtl",
    );
  });

  test("marquee dir prop overrides the page direction", () => {
    const { container } = renderMarquee("ltr");

    expect(screen.getByRole("marquee")).toHaveAttribute("dir", "ltr");
    expect(
      container.querySelector("[data-slot=marquee-content]"),
    ).not.toHaveClass("animate-marquee-left-rtl");
  });

  test("timeline items follow the page direction without a dir prop", () => {
    renderTimeline();

    expect(screen.getByRole("list")).not.toHaveAttribute("dir");
    expect(screen.getByRole("listitem")).toHaveAttribute("dir", "rtl");
  });

  test("timeline dir prop overrides the page direction", () => {
    renderTimeline("ltr");

    expect(screen.getByRole("list")).toHaveAttribute("dir", "ltr");
    expect(screen.getByRole("listitem")).toHaveAttribute("dir", "ltr");
  });
});
