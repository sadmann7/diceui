import "@testing-library/jest-dom/vitest";
import { act, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import BaseGaugeColorsDemo from "@/registry/bases/base/examples/gauge-colors-demo";
import RadixGaugeColorsDemo from "@/registry/bases/radix/examples/gauge-colors-demo";
import UiSdkGaugeColorsDemo from "@/registry/bases/ui-sdk/examples/gauge-colors-demo";

describe.each([
  ["radix", RadixGaugeColorsDemo],
  ["base", BaseGaugeColorsDemo],
  ["ui-sdk", UiSdkGaugeColorsDemo],
])("gauge colors demo (%s)", (_, GaugeColorsDemo) => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("stops rendering once every gauge reaches its value", () => {
    const onRender = vi.fn();
    render(
      <React.Profiler id="gauge-colors-demo" onRender={onRender}>
        <GaugeColorsDemo />
      </React.Profiler>,
    );

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(
      screen
        .getAllByRole("meter")
        .map((gauge) => gauge.getAttribute("aria-valuenow")),
    ).toEqual(["45", "68", "92", "28"]);

    onRender.mockClear();
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onRender).not.toHaveBeenCalled();
  });
});
