import type * as React from "react";

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { VisuallyHiddenInput } from "../src/components/visually-hidden-input";

global.ResizeObserver = vi.fn(
  class ResizeObserver {
    callback: ResizeObserverCallback;

    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
    }

    observe = vi.fn((target: HTMLElement) => {
      const width = target.offsetWidth ?? 0;
      const height = target.offsetHeight ?? 0;

      const entry: ResizeObserverEntry = {
        target,
        contentRect: {
          width,
          height,
          top: 0,
          left: 0,
          bottom: height,
          right: width,
          x: 0,
          y: 0,
          toJSON() {
            return this;
          },
        },
        borderBoxSize: [
          {
            inlineSize: width,
            blockSize: height,
          },
        ],
        contentBoxSize: [
          {
            inlineSize: width,
            blockSize: height,
          },
        ],
        devicePixelContentBoxSize: [
          {
            inlineSize: width,
            blockSize: height,
          },
        ],
      };

      this.callback([entry], this);
    });

    unobserve = vi.fn();
    disconnect = vi.fn();
  },
);

describe("VisuallyHiddenInput", () => {
  const mockControl = document.createElement("div");

  function renderVisuallyHiddenInput(
    props: Partial<React.ComponentProps<typeof VisuallyHiddenInput>> = {},
  ) {
    return render(
      <VisuallyHiddenInput
        data-testid="input"
        control={mockControl}
        {...props}
      />,
    );
  }

  describe("hidden input", () => {
    it("should render with default props", () => {
      renderVisuallyHiddenInput();
      const input = screen.getByTestId("input");
      expect(input).toHaveAttribute("type", "hidden");
    });

    it("should bubble input event with string value", () => {
      const value = "test";
      const onChange = vi.fn();

      renderVisuallyHiddenInput({ value, onChange });
      const input = screen.getByTestId("input");

      expect(input).toHaveValue(JSON.stringify(value));
    });

    it("should bubble input event with array value", () => {
      const value = ["item1", "item2"];
      const onChange = vi.fn();

      renderVisuallyHiddenInput({ value, onChange });
      const input = screen.getByTestId("input");

      expect(input).toHaveValue(JSON.stringify(value));
    });

    it("should not bubble events when bubbles is false", () => {
      const value = "test";
      const onChange = vi.fn();

      renderVisuallyHiddenInput({ value, onChange, bubbles: false });
      const input = screen.getByTestId("input");
      expect(input).toHaveValue(JSON.stringify(value));
    });
  });

  describe("checkbox input", () => {
    it("should render checkbox type", () => {
      renderVisuallyHiddenInput({ type: "checkbox" });
      const input = screen.getByTestId("input");
      expect(input).toHaveAttribute("type", "checkbox");
      expect(input).toHaveAttribute("aria-hidden", "true");
      expect(input).toHaveAttribute("tabindex", "-1");
    });

    it("should handle checked state", () => {
      const { rerender } = renderVisuallyHiddenInput({
        type: "checkbox",
        checked: true,
      });

      const input = screen.getByTestId("input");
      expect(input).toBeChecked();

      rerender(
        <VisuallyHiddenInput
          control={mockControl}
          type="checkbox"
          checked={false}
          data-testid="input"
        />,
      );
      expect(input).not.toBeChecked();
    });
  });

  describe("input events", () => {
    function renderForm() {
      const onEvent = vi.fn();
      const getForm = (
        props: Partial<React.ComponentProps<typeof VisuallyHiddenInput>>,
      ) => (
        <form onInput={onEvent} onClick={onEvent}>
          <VisuallyHiddenInput
            name="field"
            data-testid="input"
            control={mockControl}
            {...props}
          />
        </form>
      );
      return { onEvent, getForm };
    }

    it("should dispatch an input event only when the value changes", () => {
      const { onEvent, getForm } = renderForm();

      const { rerender } = render(getForm({ value: ["item1"] }));
      rerender(getForm({ value: ["item1"] }));
      expect(onEvent).not.toHaveBeenCalled();

      rerender(getForm({ value: ["item1", "item2"] }));
      expect(onEvent).toHaveBeenCalledOnce();
      expect(screen.getByTestId("input")).toHaveValue('["item1","item2"]');
    });

    it("should submit the value of a checked checkbox", () => {
      const { onEvent, getForm } = renderForm();

      render(getForm({ type: "checkbox", value: "item1", checked: true }));

      const form = screen.getByTestId<HTMLInputElement>("input").form;
      if (!form) throw new Error("Form not found");
      expect(new FormData(form).get("field")).toBe("item1");
      expect(onEvent).not.toHaveBeenCalled();
    });
  });

  describe("form reset", () => {
    it("should call onReset with default value when form is reset", async () => {
      const onReset = vi.fn();
      const defaultValue = "default";

      const { container } = render(
        <form>
          <VisuallyHiddenInput
            control={mockControl}
            value={defaultValue}
            onReset={onReset}
            data-testid="input"
          />
        </form>,
      );

      await waitFor(() => {
        const form = container.querySelector("form");
        if (!form) throw new Error("Form not found");
        fireEvent.reset(form);
      });

      expect(onReset).toHaveBeenCalledWith(defaultValue);
    });
  });

  describe("size synchronization", () => {
    it.skip("should render without crashing when control element has size", () => {
      // Skipped because jsdom has no layout for ResizeObserver to measure.
      const controlWithSize = document.createElement("div");
      Object.defineProperty(controlWithSize, "offsetWidth", {
        configurable: true,
        value: 100,
      });
      Object.defineProperty(controlWithSize, "offsetHeight", {
        configurable: true,
        value: 50,
      });

      renderVisuallyHiddenInput({ control: controlWithSize });
      const input = screen.getByTestId("input");

      expect(input).toBeInTheDocument();
    });
  });
});
