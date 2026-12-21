"use client";

import { clamp } from "@base-ui/utils/clamp";
import { NOOP } from "@base-ui/utils/empty";
import { ReactStore, useStore } from "@base-ui/utils/store";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import {
  mergeProps,
  renderElement,
  type RenderProp,
} from "@ui-sdk/react/primitive";
import { cn } from "cn";
import * as React from "react";

import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const ROOT_NAME = "CompareSlider";
const BEFORE_NAME = "CompareSliderBefore";
const AFTER_NAME = "CompareSliderAfter";
const LABEL_NAME = "CompareSliderLabel";
const HANDLE_NAME = "CompareSliderHandle";

type Interaction = "hover" | "drag";
type Orientation = "horizontal" | "vertical";

const PAGE_KEYS = ["PageUp", "PageDown"];
const ARROW_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
const DECREMENT_KEYS: Record<Orientation, string[]> = {
  horizontal: ["ArrowLeft", "ArrowDown", "PageDown"],
  vertical: ["ArrowUp", "ArrowLeft", "PageUp"],
};
const CONTROL_SELECTOR = [
  "a[href]",
  "button",
  "input",
  "label",
  "select",
  "summary",
  "textarea",
  "[contenteditable]:not([contenteditable='false'])",
  "[role='button']",
  "[role='checkbox']",
  "[role='link']",
  "[role='menuitem']",
  "[role='switch']",
  "[role='tab']",
].join(",");

type RootElement = HTMLDivElement;

interface StoreState {
  value: number;
}

interface StoreContext {
  isValueControlled: boolean;
  onValueChange: (value: number) => void;
}

const selectors = {
  value: (state: StoreState) => state.value,
};

type Store = ReturnType<typeof createStore>;

function createStore(state: StoreState) {
  const store = new ReactStore<StoreState, StoreContext, typeof selectors>(
    state,
    { isValueControlled: false, onValueChange: NOOP },
    selectors,
  );

  function setContext(context: Partial<StoreContext>) {
    Object.assign(store.context, context);
  }

  function setValue(value: number) {
    if (Object.is(store.state.value, value)) return;
    store.context.onValueChange(value);
    if (!store.context.isValueControlled) store.set("value", value);
  }

  return Object.assign(store, { setContext, setValue });
}

const StoreContext = React.createContext<Store | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface CompareSliderState {
  slot: string;
  orientation: Orientation;
}

function snapToStep(value: number, step: number, direction?: 1 | -1) {
  if (!(step > 0)) return clamp(value, 0, 100);

  const count = value / step;
  const rounded =
    direction === 1
      ? Math.floor(count + 1e-9)
      : direction === -1
        ? Math.ceil(count - 1e-9)
        : Math.round(count);
  const decimals = String(step).split(".")[1]?.length ?? 0;
  const snapped = Number((rounded * step).toFixed(decimals));

  // 100 stays reachable when the step doesn't divide it.
  if (!direction && 100 - value < Math.abs(value - snapped)) return 100;

  return clamp(snapped, 0, 100);
}

function shouldIgnorePress(event: React.PointerEvent<RootElement>) {
  const root = event.currentTarget;
  const target = event.target;
  if (!(target instanceof Element) || !root.contains(target)) return true;

  const control = target.closest(CONTROL_SELECTOR);
  return control !== null && control !== root && root.contains(control);
}

interface CompareSliderContextValue {
  interaction: Interaction;
  orientation: Orientation;
}

const CompareSliderContext =
  React.createContext<CompareSliderContextValue | null>(null);

function useCompareSliderContext(consumerName: string) {
  const context = React.useContext(CompareSliderContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface CompareSliderProps extends React.ComponentProps<"div"> {
  render?: RenderProp<CompareSliderState>;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  step?: number;
  interaction?: Interaction;
  orientation?: Orientation;
}

function CompareSlider({
  value: valueProp,
  defaultValue = 50,
  onValueChange,
  step = 1,
  interaction = "drag",
  orientation = "horizontal",
  className,
  children,
  render,
  ref,
  onPointerMove: onPointerMoveProp,
  onPointerUp: onPointerUpProp,
  onPointerDown: onPointerDownProp,
  onPointerCancel: onPointerCancelProp,
  onDragStart: onDragStartProp,
  onKeyDown: onKeyDownProp,
  ...props
}: CompareSliderProps) {
  const [store] = React.useState(() =>
    createStore({ value: clamp(valueProp ?? defaultValue, 0, 100) }),
  );

  const isValueControlled = valueProp !== undefined;

  useIsoLayoutEffect(() => {
    store.setContext({
      isValueControlled,
      onValueChange: onValueChange ?? NOOP,
    });
  });

  useIsoLayoutEffect(() => {
    if (valueProp === undefined) return;
    store.set("value", clamp(valueProp, 0, 100));
  }, [store, valueProp]);

  const rootRef = React.useRef<RootElement | null>(null);
  const composedRef = useMergedRefs(ref, rootRef);
  const isDraggingRef = React.useRef(false);

  const value = useStore(store, selectors.value);

  const setValueFromPointer = React.useCallback(
    (event: React.PointerEvent<RootElement>) => {
      if (!rootRef.current) return;

      const rootRect = rootRef.current.getBoundingClientRect();
      const isVertical = orientation === "vertical";
      const position = isVertical
        ? event.clientY - rootRect.top
        : event.clientX - rootRect.left;
      const size = isVertical ? rootRect.height : rootRect.width;

      store.setValue(snapToStep((position / size) * 100, step));
    },
    [orientation, step, store],
  );

  const onPointerMove = React.useCallback(
    (event: React.PointerEvent<RootElement>) => {
      onPointerMoveProp?.(event);
      if (event.defaultPrevented) return;
      if (!isDraggingRef.current && interaction === "drag") return;

      setValueFromPointer(event);
    },
    [interaction, onPointerMoveProp, setValueFromPointer],
  );

  const onPointerDown = React.useCallback(
    (event: React.PointerEvent<RootElement>) => {
      onPointerDownProp?.(event);
      if (
        event.defaultPrevented ||
        interaction !== "drag" ||
        event.button !== 0 ||
        shouldIgnorePress(event)
      ) {
        return;
      }

      event.currentTarget.setPointerCapture(event.pointerId);
      isDraggingRef.current = true;
      setValueFromPointer(event);
    },
    [interaction, onPointerDownProp, setValueFromPointer],
  );

  const stopDragging = React.useCallback(
    (event: React.PointerEvent<RootElement>) => {
      if (!isDraggingRef.current) return;

      isDraggingRef.current = false;
      event.currentTarget.releasePointerCapture(event.pointerId);
    },
    [],
  );

  const onPointerUp = React.useCallback(
    (event: React.PointerEvent<RootElement>) => {
      onPointerUpProp?.(event);
      stopDragging(event);
    },
    [onPointerUpProp, stopDragging],
  );

  const onPointerCancel = React.useCallback(
    (event: React.PointerEvent<RootElement>) => {
      onPointerCancelProp?.(event);
      stopDragging(event);
    },
    [onPointerCancelProp, stopDragging],
  );

  const onDragStart = React.useCallback(
    (event: React.DragEvent<RootElement>) => {
      onDragStartProp?.(event);
      if (event.defaultPrevented || !isDraggingRef.current) return;

      // A native drag of an image inside the slider cancels the pointer.
      event.preventDefault();
    },
    [onDragStartProp],
  );

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<RootElement>) => {
      onKeyDownProp?.(event);
      if (event.defaultPrevented || event.target !== event.currentTarget) {
        return;
      }

      if (event.key === "Home") {
        event.preventDefault();
        store.setValue(0);
      } else if (event.key === "End") {
        event.preventDefault();
        store.setValue(100);
      } else if (PAGE_KEYS.concat(ARROW_KEYS).includes(event.key)) {
        event.preventDefault();

        const isSkipKey =
          PAGE_KEYS.includes(event.key) ||
          (event.shiftKey && ARROW_KEYS.includes(event.key));
        const direction: 1 | -1 = DECREMENT_KEYS[orientation].includes(
          event.key,
        )
          ? -1
          : 1;
        const keyStep = step > 0 ? step : 1;
        const delta = keyStep * (isSkipKey ? 10 : 1) * direction;

        store.setValue(snapToStep(store.state.value + delta, step, direction));
      }
    },
    [store, onKeyDownProp, orientation, step],
  );

  const contextValue = React.useMemo<CompareSliderContextValue>(
    () => ({
      interaction,
      orientation,
    }),
    [interaction, orientation],
  );

  const element = renderElement(
    "div",
    // oxlint-disable-next-line react/refs -- the handlers read refs only when events fire.
    {
      ...mergeProps(
        {
          "data-slot": "compare-slider",
          "data-orientation": orientation,
          role: "slider",
          "aria-orientation": orientation,
          "aria-valuemax": 100,
          "aria-valuemin": 0,
          "aria-valuenow": value,
          tabIndex: 0,
          className: cn(
            "cn-compare-slider",
            orientation === "horizontal" ? "w-full" : "h-full",
            className,
          ),
          ref: composedRef,
          children,
        },
        props,
      ),
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onDragStart,
      onKeyDown,
    },
    render,
    { slot: "compare-slider", orientation },
  );

  return (
    <StoreContext.Provider value={store}>
      <CompareSliderContext.Provider value={contextValue}>
        {element}
      </CompareSliderContext.Provider>
    </StoreContext.Provider>
  );
}

interface CompareSliderBeforeProps extends React.ComponentProps<"div"> {
  render?: RenderProp<CompareSliderState>;
  label?: string;
}

function CompareSliderBefore({
  className,
  children,
  style,
  label,
  render,
  ...props
}: CompareSliderBeforeProps) {
  const value = useStore(useStoreContext(BEFORE_NAME), selectors.value);
  const { orientation } = useCompareSliderContext(BEFORE_NAME);

  const labelId = React.useId();

  const isVertical = orientation === "vertical";
  const clipPath = isVertical
    ? `inset(${value}% 0 0 0)`
    : `inset(0 0 0 ${value}%)`;

  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "compare-slider-before",
        "data-orientation": orientation,
        role: "img",
        "aria-labelledby": label ? labelId : undefined,
        "aria-hidden": label ? undefined : "true",
        className: cn("cn-compare-slider-before", className),
        style: {
          clipPath,
          ...style,
        },
        children: (
          <>
            {children}
            {label && (
              <CompareSliderLabel id={labelId} side="before">
                {label}
              </CompareSliderLabel>
            )}
          </>
        ),
      },
      props,
    ),
    render,
    { slot: "compare-slider-before", orientation },
  );
}

interface CompareSliderAfterProps extends React.ComponentProps<"div"> {
  render?: RenderProp<CompareSliderState>;
  label?: string;
}

function CompareSliderAfter({
  className,
  children,
  style,
  label,
  render,
  ...props
}: CompareSliderAfterProps) {
  const value = useStore(useStoreContext(AFTER_NAME), selectors.value);
  const { orientation } = useCompareSliderContext(AFTER_NAME);

  const labelId = React.useId();

  const isVertical = orientation === "vertical";
  const clipPath = isVertical
    ? `inset(0 0 ${100 - value}% 0)`
    : `inset(0 ${100 - value}% 0 0)`;

  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "compare-slider-after",
        "data-orientation": orientation,
        role: "img",
        "aria-labelledby": label ? labelId : undefined,
        "aria-hidden": label ? undefined : "true",
        className: cn("cn-compare-slider-after", className),
        style: {
          clipPath,
          ...style,
        },
        children: (
          <>
            {children}
            {label && (
              <CompareSliderLabel id={labelId} side="after">
                {label}
              </CompareSliderLabel>
            )}
          </>
        ),
      },
      props,
    ),
    render,
    { slot: "compare-slider-after", orientation },
  );
}

interface CompareSliderHandleProps extends React.ComponentProps<"div"> {
  render?: RenderProp<CompareSliderState>;
}

function CompareSliderHandle({
  className,
  children,
  style,
  render,
  ...props
}: CompareSliderHandleProps) {
  const value = useStore(useStoreContext(HANDLE_NAME), selectors.value);
  const { interaction, orientation } = useCompareSliderContext(HANDLE_NAME);

  const isVertical = orientation === "vertical";

  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "compare-slider-handle",
        "data-orientation": orientation,
        role: "presentation",
        "aria-hidden": "true",
        className: cn(
          "cn-compare-slider-handle",
          isVertical
            ? "left-0 h-10 w-full -translate-y-1/2"
            : "top-0 h-full w-10 [translate:-50%_0]",
          interaction === "drag" && "cursor-grab active:cursor-grabbing",
          className,
        ),
        style: {
          [isVertical ? "top" : "left"]: `${value}%`,
          ...style,
        },
        children:
          children ??
          (() => (
            <>
              <div
                className={cn(
                  "cn-compare-slider-handle-2",
                  isVertical
                    ? "top-1/2 h-1 w-full -translate-y-1/2"
                    : "left-1/2 h-full w-1 -translate-x-1/2",
                )}
              />
              {interaction === "drag" && (
                <div className="cn-compare-slider-handle-3">
                  {isVertical ? (
                    <div className="cn-compare-slider-handle-4">
                      <IconPlaceholder
                        lucide="ChevronUpIcon"
                        tabler="IconChevronUp"
                        hugeicons="ArrowUp01Icon"
                        phosphor="CaretUpIcon"
                        remixicon="RiArrowUpSLine"
                      />
                      <IconPlaceholder
                        lucide="ChevronDownIcon"
                        tabler="IconChevronDown"
                        hugeicons="ArrowDown01Icon"
                        phosphor="CaretDownIcon"
                        remixicon="RiArrowDownSLine"
                      />
                    </div>
                  ) : (
                    <div className="cn-compare-slider-handle-5">
                      <IconPlaceholder
                        lucide="ChevronLeftIcon"
                        tabler="IconChevronLeft"
                        hugeicons="ArrowLeft01Icon"
                        phosphor="CaretLeftIcon"
                        remixicon="RiArrowLeftSLine"
                      />
                      <IconPlaceholder
                        lucide="ChevronRightIcon"
                        tabler="IconChevronRight"
                        hugeicons="ArrowRight01Icon"
                        phosphor="CaretRightIcon"
                        remixicon="RiArrowRightSLine"
                      />
                    </div>
                  )}
                </div>
              )}
            </>
          ))(),
      },
      props,
    ),
    render,
    { slot: "compare-slider-handle", orientation },
  );
}

interface CompareSliderLabelProps extends React.ComponentProps<"div"> {
  render?: RenderProp<{ slot: string }>;
  side?: "before" | "after";
}

function CompareSliderLabel({
  className,
  children,
  side,
  render,
  ...props
}: CompareSliderLabelProps) {
  const { orientation } = useCompareSliderContext(LABEL_NAME);
  const isVertical = orientation === "vertical";

  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "compare-slider-label",
        className: cn(
          "cn-compare-slider-label",
          isVertical
            ? side === "before"
              ? "top-2 left-2"
              : "bottom-2 left-2"
            : side === "before"
              ? "top-2 left-2"
              : "top-2 right-2",
          className,
        ),
        children,
      },
      props,
    ),
    render,
    { slot: "compare-slider-label" },
  );
}

export {
  CompareSlider,
  CompareSliderAfter,
  CompareSliderBefore,
  CompareSliderHandle,
  CompareSliderLabel,
  type CompareSliderProps,
};
