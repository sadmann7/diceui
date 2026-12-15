"use client";

import { useControlled } from "@base-ui/utils/useControlled";
import {
  mergeProps,
  type RenderProp,
  renderElement,
} from "@ui-sdk/react/primitive";
import { cn } from "cn";
import * as React from "react";

type RootElement = HTMLDivElement;

const ON_NAME = "SwapOn";
const OFF_NAME = "SwapOff";

function getDataState(swapped: boolean) {
  return swapped ? "on" : "off";
}

const SwapContext = React.createContext<boolean | null>(null);

function useSwapContext(consumerName: string) {
  const context = React.useContext(SwapContext);
  if (context === null) {
    throw new Error(`\`${consumerName}\` must be used within \`Swap\``);
  }
  return context;
}

function useSwap<T>(selector: (state: { swapped: boolean }) => T): T {
  const swapped = useSwapContext("useSwap");
  return selector({ swapped });
}

interface SwapProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
  swapped?: boolean;
  defaultSwapped?: boolean;
  onSwappedChange?: (swapped: boolean) => void;
  activationMode?: "click" | "hover";
  animation?: "fade" | "rotate" | "flip" | "scale";
  disabled?: boolean;
}

function Swap({
  swapped: swappedProp,
  defaultSwapped,
  onSwappedChange,
  activationMode = "click",
  animation = "fade",
  disabled,
  render,
  className,
  onClick: onClickProp,
  onMouseEnter: onMouseEnterProp,
  onMouseLeave: onMouseLeaveProp,
  onKeyDown: onKeyDownProp,
  ...props
}: SwapProps) {
  const [swapped, setSwappedState] = useControlled({
    controlled: swappedProp,
    default: defaultSwapped ?? false,
    name: "Swap",
    state: "swapped",
  });

  const isClickMode = activationMode === "click";

  function setSwapped(nextSwapped: boolean) {
    if (nextSwapped === swapped) return;
    onSwappedChange?.(nextSwapped);
    setSwappedState(nextSwapped);
  }

  function onClick(event: React.MouseEvent<RootElement>) {
    onClickProp?.(event);
    if (event.defaultPrevented || !isClickMode || disabled) return;

    setSwapped(!swapped);
  }

  function onMouseEnter(event: React.MouseEvent<RootElement>) {
    onMouseEnterProp?.(event);
    if (event.defaultPrevented || activationMode !== "hover" || disabled)
      return;

    setSwapped(true);
  }

  function onMouseLeave(event: React.MouseEvent<RootElement>) {
    onMouseLeaveProp?.(event);
    if (event.defaultPrevented || activationMode !== "hover" || disabled)
      return;

    setSwapped(false);
  }

  function onKeyDown(event: React.KeyboardEvent<RootElement>) {
    onKeyDownProp?.(event);
    if (event.defaultPrevented || !isClickMode || disabled) return;

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSwapped(!swapped);
    }
  }

  const element = renderElement(
    "div",
    {
      ...mergeProps(
        {
          "data-slot": "swap",
          "data-animation": animation,
          "data-state": getDataState(swapped),
          "data-disabled": disabled ? "" : undefined,
          role: isClickMode ? "button" : undefined,
          "aria-pressed": isClickMode ? swapped : undefined,
          "aria-disabled": disabled,
          tabIndex: isClickMode && !disabled ? 0 : undefined,
          className: cn("cn-swap", className),
        },
        props,
      ),
      onClick,
      onMouseEnter,
      onMouseLeave,
      onKeyDown,
    },
    render,
  );

  return <SwapContext.Provider value={swapped}>{element}</SwapContext.Provider>;
}

interface SwapOnProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
}

function SwapOn({ render, className, ...props }: SwapOnProps) {
  const swapped = useSwapContext(ON_NAME);

  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "swap-on",
        "data-state": getDataState(swapped),
        className: cn("cn-swap-on", className),
      },
      props,
    ),
    render,
  );
}

interface SwapOffProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
}

function SwapOff({ render, className, ...props }: SwapOffProps) {
  const swapped = useSwapContext(OFF_NAME);

  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "swap-off",
        "data-state": getDataState(swapped),
        className: cn("cn-swap-off", className),
      },
      props,
    ),
    render,
  );
}

export { Swap, SwapOff, SwapOn, type SwapProps, useSwap };
