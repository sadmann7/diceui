"use client";

import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useValueAsRef } from "@base-ui/utils/useValueAsRef";
import { visuallyHiddenInput } from "@base-ui/utils/visuallyHidden";
import * as React from "react";

type InputValue = string[] | string;

interface VisuallyHiddenInputProps<T = InputValue> extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "value" | "checked" | "onReset"
> {
  value?: T;
  checked?: boolean;
  control: HTMLElement | null;
  bubbles?: boolean;
  onReset?: () => void;
}

function VisuallyHiddenInput<T = InputValue>({
  control,
  value,
  checked,
  bubbles = true,
  type = "hidden",
  style,
  onReset,
  ...props
}: VisuallyHiddenInputProps<T>) {
  const isCheckInput = React.useMemo(
    () => type === "checkbox" || type === "radio" || type === "switch",
    [type],
  );
  const inputRef = React.useRef<HTMLInputElement>(null);

  const inputValue =
    typeof value === "object" && value !== null
      ? JSON.stringify(value)
      : String(value ?? (isCheckInput ? "on" : ""));
  const currentValue = isCheckInput ? checked : inputValue;
  const prevValueRef = React.useRef(currentValue);
  const onResetRef = useValueAsRef(onReset);

  const [measuredSize, setMeasuredSize] = React.useState<{
    control: HTMLElement;
    width: number;
    height: number;
  } | null>(null);

  const controlSize = React.useMemo<{
    width?: number;
    height?: number;
  }>(
    () =>
      control && measuredSize?.control === control
        ? { width: measuredSize.width, height: measuredSize.height }
        : {},
    [control, measuredSize],
  );

  useIsoLayoutEffect(() => {
    if (!control) return;

    if (typeof window === "undefined") return;

    const resizeObserver = new ResizeObserver((entries) => {
      if (!Array.isArray(entries) || !entries.length) return;

      const entry = entries[0];
      if (!entry) return;

      let width: number;
      let height: number;

      if ("borderBoxSize" in entry) {
        const borderSizeEntry = entry.borderBoxSize;
        const borderSize = Array.isArray(borderSizeEntry)
          ? borderSizeEntry[0]
          : borderSizeEntry;
        width = borderSize.inlineSize;
        height = borderSize.blockSize;
      } else {
        width = control.offsetWidth;
        height = control.offsetHeight;
      }

      setMeasuredSize({ control, width, height });
    });

    resizeObserver.observe(control, { box: "border-box" });
    return () => {
      resizeObserver.disconnect();
    };
  }, [control]);

  React.useEffect(() => {
    const prevValue = prevValueRef.current;
    prevValueRef.current = currentValue;

    const input = inputRef.current;
    if (!input) return;

    const inputProto = window.HTMLInputElement.prototype;
    const propertyKey = isCheckInput ? "checked" : "value";
    const eventType = isCheckInput ? "click" : "input";

    const descriptor = Object.getOwnPropertyDescriptor(inputProto, propertyKey);

    const setter = descriptor?.set;

    if (prevValue !== currentValue && setter) {
      const event = new Event(eventType, { bubbles });
      setter.call(input, currentValue);
      input.dispatchEvent(event);
    }
  }, [currentValue, bubbles, isCheckInput]);

  React.useEffect(() => {
    const root = inputRef.current?.getRootNode();
    if (!root) return;

    function onFormReset(event: Event) {
      if (event.defaultPrevented) return;
      if (event.target === inputRef.current?.form) onResetRef.current?.();
    }

    root.addEventListener("reset", onFormReset);
    return () => root.removeEventListener("reset", onFormReset);
  }, [onResetRef]);

  const composedStyle = React.useMemo<React.CSSProperties>(() => {
    return {
      ...style,
      ...(controlSize.width !== undefined && controlSize.height !== undefined
        ? controlSize
        : {}),
      ...visuallyHiddenInput,
    };
  }, [style, controlSize]);

  return (
    <input
      type={type}
      {...props}
      ref={inputRef}
      aria-hidden={isCheckInput}
      tabIndex={-1}
      defaultValue={inputValue}
      defaultChecked={isCheckInput ? checked : undefined}
      style={composedStyle}
    />
  );
}

export { VisuallyHiddenInput };
