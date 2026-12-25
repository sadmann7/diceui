"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { clamp } from "@base-ui/utils/clamp";
import { NOOP } from "@base-ui/utils/empty";
import { ReactStore, useStore } from "@base-ui/utils/store";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { cn } from "cn";
import * as React from "react";

import { VisuallyHiddenInput } from "@/registry/bases/base/components/visually-hidden-input";
import { useDirection } from "@/registry/bases/base/ui/direction";

const ROOT_NAME = "AngleSlider";
const TRACK_NAME = "AngleSliderTrack";
const RANGE_NAME = "AngleSliderRange";
const THUMB_NAME = "AngleSliderThumb";
const VALUE_NAME = "AngleSliderValue";

const PAGE_KEYS = ["PageUp", "PageDown"];
const ARROW_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

type Direction = "ltr" | "rtl";

type RootElement = HTMLDivElement;
type ThumbElement = HTMLDivElement;

function getNextSortedValues(
  prevValues: number[] = [],
  nextValue: number,
  atIndex: number,
) {
  const nextValues = [...prevValues];
  nextValues[atIndex] = nextValue;
  return nextValues.sort((a, b) => a - b);
}

function getStepsBetweenValues(values: number[]) {
  return values.slice(0, -1).map((value, index) => {
    const nextValue = values[index + 1];
    return nextValue !== undefined ? nextValue - value : 0;
  });
}

function hasMinStepsBetweenValues(
  values: number[],
  minStepsBetweenValues: number,
) {
  if (minStepsBetweenValues > 0) {
    const stepsBetweenValues = getStepsBetweenValues(values);
    const actualMinStepsBetweenValues =
      stepsBetweenValues.length > 0 ? Math.min(...stepsBetweenValues) : 0;
    return actualMinStepsBetweenValues >= minStepsBetweenValues;
  }
  return true;
}

function getDecimalCount(value: number) {
  return (String(value).split(".")[1] ?? "").length;
}

function roundValue(value: number, decimalCount: number) {
  const rounder = 10 ** decimalCount;
  return Math.round(value * rounder) / rounder;
}

function getClosestValueIndex(values: number[], nextValue: number) {
  if (values.length === 1) return 0;
  const distances = values.map((value) => Math.abs(value - nextValue));
  const closestDistance = Math.min(...distances);
  return distances.indexOf(closestDistance);
}

interface ThumbData {
  id: string;
  element: ThumbElement;
  index: number;
  value: number;
}

interface AngleSliderState {
  values: number[];
  thumbs: Map<number, ThumbData>;
  valueIndexToChange: number;
  min: number;
  max: number;
  step: number;
  size: number;
  thickness: number;
  startAngle: number;
  endAngle: number;
  minStepsBetweenThumbs: number;
  disabled: boolean;
  inverted: boolean;
}

interface AngleSliderStoreContext {
  isValueControlled: boolean;
  onValueChange: (value: number[]) => void;
  onValueCommit: (value: number[]) => void;
}

function getValueFromPointer(
  state: AngleSliderState,
  clientX: number,
  clientY: number,
  rect: DOMRect,
) {
  const { min, max, inverted, startAngle, endAngle } = state;
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const deltaX = clientX - centerX;
  const deltaY = clientY - centerY;
  let angle = (Math.atan2(deltaY, deltaX) * 180) / Math.PI;

  if (angle < 0) angle += 360;

  angle = (angle - startAngle + 360) % 360;

  const totalAngle = (endAngle - startAngle + 360) % 360 || 360;

  let percent = angle / totalAngle;
  if (inverted) percent = 1 - percent;

  return min + percent * (max - min);
}

function getAngleFromValue(state: AngleSliderState, value: number) {
  const { min, max, inverted, startAngle, endAngle } = state;
  let percent = (value - min) / (max - min);
  if (inverted) percent = 1 - percent;

  const totalAngle = (endAngle - startAngle + 360) % 360 || 360;
  const angle = startAngle + percent * totalAngle;

  return angle;
}

function getPositionFromAngle(angle: number, size: number) {
  const radians = (angle * Math.PI) / 180;

  return {
    x: size * Math.cos(radians),
    y: size * Math.sin(radians),
  };
}

const selectors = {
  values: (state: AngleSliderState) => state.values,
  min: (state: AngleSliderState) => state.min,
  max: (state: AngleSliderState) => state.max,
  step: (state: AngleSliderState) => state.step,
  size: (state: AngleSliderState) => state.size,
  thickness: (state: AngleSliderState) => state.thickness,
  startAngle: (state: AngleSliderState) => state.startAngle,
  endAngle: (state: AngleSliderState) => state.endAngle,
  disabled: (state: AngleSliderState) => state.disabled,
  inverted: (state: AngleSliderState) => state.inverted,
  angle: (state: AngleSliderState, value: number | undefined) =>
    value === undefined ? undefined : getAngleFromValue(state, value),
};

type AngleSliderStore = ReturnType<typeof createAngleSliderStore>;

function createAngleSliderStore(state: AngleSliderState) {
  const store = new ReactStore<
    AngleSliderState,
    AngleSliderStoreContext,
    typeof selectors
  >(
    state,
    { isValueControlled: false, onValueChange: NOOP, onValueCommit: NOOP },
    selectors,
  );

  const initialValues = state.values;

  function setContext(context: Partial<AngleSliderStoreContext>) {
    Object.assign(store.context, context);
  }

  function addThumb(index: number, thumbData: ThumbData) {
    store.set("thumbs", new Map(store.state.thumbs).set(index, thumbData));
  }

  function removeThumb(index: number) {
    const thumbs = new Map(store.state.thumbs);
    thumbs.delete(index);
    store.set("thumbs", thumbs);
  }

  function updateValue(
    value: number,
    atIndex: number,
    { commit = false }: { commit?: boolean } = {},
  ) {
    const { min, max, step, minStepsBetweenThumbs, values } = store.state;
    const decimalCount = getDecimalCount(step);
    const snapToStep = roundValue(
      Math.round((value - min) / step) * step + min,
      decimalCount,
    );
    const nextValue = clamp(snapToStep, min, max);

    const nextValues = getNextSortedValues(values, nextValue, atIndex);

    if (!hasMinStepsBetweenValues(nextValues, minStepsBetweenThumbs * step)) {
      return;
    }

    store.set("valueIndexToChange", nextValues.indexOf(nextValue));
    if (String(nextValues) === String(values)) return;

    store.context.onValueChange(nextValues);
    if (commit) store.context.onValueCommit(nextValues);
    if (!store.context.isValueControlled) store.set("values", nextValues);
  }

  function resetValues() {
    if (String(initialValues) === String(store.state.values)) return;

    store.context.onValueChange(initialValues);
    if (!store.context.isValueControlled) store.set("values", initialValues);
  }

  return Object.assign(store, {
    setContext,
    addThumb,
    removeThumb,
    updateValue,
    resetValues,
  });
}

const StoreContext = React.createContext<AngleSliderStore | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function useAngleSlider<T>(selector: (state: AngleSliderState) => T): T {
  const store = useStoreContext("useAngleSlider");
  return useStore(store, selector);
}

interface SliderContextValue {
  dir: Direction;
  name?: string;
  form?: string;
}

const SliderContext = React.createContext<SliderContextValue | null>(null);

function useSliderContext(consumerName: string) {
  const context = React.useContext(SliderContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface AngleSliderProps extends Omit<
  React.ComponentProps<"div"> & useRender.ComponentProps<"div">,
  "defaultValue"
> {
  value?: number[];
  defaultValue?: number[];
  onValueChange?: (value: number[]) => void;
  onValueCommit?: (value: number[]) => void;
  min?: number;
  max?: number;
  step?: number;
  minStepsBetweenThumbs?: number;
  size?: number;
  thickness?: number;
  startAngle?: number;
  endAngle?: number;
  dir?: Direction;
  form?: string;
  name?: string;
  disabled?: boolean;
  inverted?: boolean;
}

function AngleSlider({
  value,
  defaultValue = [0],
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  minStepsBetweenThumbs = 0,
  size = 60,
  thickness = 8,
  startAngle = -90,
  endAngle = 270,
  dir: dirProp,
  form,
  name,
  disabled = false,
  inverted = false,
  className,
  render,
  ref,
  onPointerMove: onPointerMoveProp,
  onPointerUp: onPointerUpProp,
  onPointerDown: onPointerDownProp,
  onKeyDown: onKeyDownProp,
  ...props
}: AngleSliderProps) {
  const [store] = React.useState(() =>
    createAngleSliderStore({
      values: value ?? defaultValue,
      thumbs: new Map(),
      valueIndexToChange: 0,
      min,
      max,
      step,
      minStepsBetweenThumbs,
      disabled,
      inverted,
      size,
      thickness,
      startAngle,
      endAngle,
    }),
  );

  const isValueControlled = value !== undefined;

  useIsoLayoutEffect(() => {
    store.setContext({
      isValueControlled,
      onValueChange: onValueChange ?? NOOP,
      onValueCommit: onValueCommit ?? NOOP,
    });
  });

  useIsoLayoutEffect(() => {
    if (value === undefined) return;
    store.set("values", value);
  }, [store, value]);

  useIsoLayoutEffect(() => {
    store.update({
      min,
      max,
      step,
      minStepsBetweenThumbs,
      size,
      thickness,
      startAngle,
      endAngle,
      disabled,
      inverted,
    });
  }, [
    store,
    min,
    max,
    step,
    minStepsBetweenThumbs,
    size,
    thickness,
    startAngle,
    endAngle,
    disabled,
    inverted,
  ]);

  const contextDir = useDirection();
  const dir = dirProp ?? contextDir;

  const [sliderElement, setSliderElement] = React.useState<RootElement | null>(
    null,
  );
  const composedRef = useMergedRefs(ref, setSliderElement);
  const valuesBeforeSlideStartRef = React.useRef(value ?? defaultValue);

  const contextValue = React.useMemo<SliderContextValue>(
    () => ({
      dir,
      name,
      form,
    }),
    [dir, name, form],
  );

  const onSliderStart = React.useCallback(
    (pointerValue: number) => {
      if (disabled) return;

      const values = store.state.values;
      const closestIndex = getClosestValueIndex(values, pointerValue);
      store.set("valueIndexToChange", closestIndex);
      store.updateValue(pointerValue, closestIndex);
    },
    [store, disabled],
  );

  const onSliderMove = React.useCallback(
    (pointerValue: number) => {
      if (disabled) return;

      const valueIndexToChange = store.state.valueIndexToChange;
      store.updateValue(pointerValue, valueIndexToChange);
    },
    [store, disabled],
  );

  const onSliderEnd = React.useCallback(() => {
    if (disabled) return;

    const { valueIndexToChange, values } = store.state;
    const prevValue = valuesBeforeSlideStartRef.current[valueIndexToChange];
    const nextValue = values[valueIndexToChange];
    const hasChanged = nextValue !== prevValue;

    if (hasChanged) {
      store.context.onValueCommit(values);
    }
  }, [store, disabled]);

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<RootElement>) => {
      onKeyDownProp?.(event);
      if (event.defaultPrevented || disabled) return;

      const { valueIndexToChange, min, max, step, values } = store.state;
      const currentValue = values[valueIndexToChange] ?? min;

      if (event.key === "Home") {
        event.preventDefault();
        store.updateValue(min, 0, { commit: true });
      } else if (event.key === "End") {
        event.preventDefault();
        store.updateValue(max, values.length - 1, { commit: true });
      } else if (PAGE_KEYS.concat(ARROW_KEYS).includes(event.key)) {
        event.preventDefault();

        const isPageKey = PAGE_KEYS.includes(event.key);
        const isSkipKey =
          isPageKey || (event.shiftKey && ARROW_KEYS.includes(event.key));
        const multiplier = isSkipKey ? 10 : 1;

        let direction = 0;
        const isDecreaseKey = ["ArrowLeft", "ArrowUp", "PageUp"].includes(
          event.key,
        );
        direction = isDecreaseKey ? -1 : 1;
        if (inverted) direction *= -1;

        const stepInDirection = step * multiplier * direction;
        store.updateValue(currentValue + stepInDirection, valueIndexToChange, {
          commit: true,
        });
      }
    },
    [store, onKeyDownProp, disabled, inverted],
  );

  const onPointerDown = React.useCallback(
    (event: React.PointerEvent<RootElement>) => {
      onPointerDownProp?.(event);
      if (event.defaultPrevented || disabled) return;

      const target = event.target as HTMLElement;
      target.setPointerCapture(event.pointerId);
      event.preventDefault();

      if (!disabled) {
        valuesBeforeSlideStartRef.current = store.state.values;

        const thumbs = Array.from(store.state.thumbs.values());
        const clickedThumb = thumbs.find((thumb) =>
          thumb.element.contains(target),
        );

        if (clickedThumb) {
          clickedThumb.element.focus();
          store.set("valueIndexToChange", clickedThumb.index);
        } else if (sliderElement) {
          const rect = sliderElement.getBoundingClientRect();
          const pointerValue = getValueFromPointer(
            store.state,
            event.clientX,
            event.clientY,
            rect,
          );
          onSliderStart(pointerValue);
        }
      }
    },
    [store, onPointerDownProp, disabled, sliderElement, onSliderStart],
  );

  const onPointerMove = React.useCallback(
    (event: React.PointerEvent<RootElement>) => {
      onPointerMoveProp?.(event);
      if (event.defaultPrevented || disabled) return;

      const target = event.target as HTMLElement;
      if (target.hasPointerCapture(event.pointerId) && sliderElement) {
        const rect = sliderElement.getBoundingClientRect();
        const pointerValue = getValueFromPointer(
          store.state,
          event.clientX,
          event.clientY,
          rect,
        );
        onSliderMove(pointerValue);
      }
    },
    [store, onPointerMoveProp, disabled, sliderElement, onSliderMove],
  );

  const onPointerUp = React.useCallback(
    (event: React.PointerEvent<RootElement>) => {
      onPointerUpProp?.(event);
      if (event.defaultPrevented) return;

      const target = event.target as RootElement;
      if (target.hasPointerCapture(event.pointerId)) {
        target.releasePointerCapture(event.pointerId);
        onSliderEnd();
      }
    },
    [onPointerUpProp, onSliderEnd],
  );

  const element = useRender({
    defaultTagName: "div",
    props: {
      ...mergeProps<"div">(
        {
          dir,
          className: cn("cn-angle-slider", disabled && "opacity-50", className),
          style: {
            width: `${size * 2 + 40}px`,
            height: `${size * 2 + 40}px`,
          },
          ref: composedRef,
        },
        props,
      ),
      onKeyDown,
      onPointerDown,
      onPointerMove,
      onPointerUp,
    },
    render,
    state: {
      slot: "angle-slider",
      disabled: disabled,
    },
  });

  return (
    <StoreContext.Provider value={store}>
      <SliderContext.Provider value={contextValue}>
        {element}
      </SliderContext.Provider>
    </StoreContext.Provider>
  );
}

function AngleSliderTrack({
  className,
  children,
  ...props
}: React.ComponentProps<"svg">) {
  const store = useStoreContext(TRACK_NAME);
  const disabled = useStore(store, selectors.disabled);
  const size = useStore(store, selectors.size);
  const thickness = useStore(store, selectors.thickness);
  const startAngle = useStore(store, selectors.startAngle);
  const endAngle = useStore(store, selectors.endAngle);

  const center = size + 20;
  const trackRadius = size;

  const totalAngle = (endAngle - startAngle + 360) % 360 || 360;
  const isFullCircle = totalAngle >= 359;

  const startRadians = (startAngle * Math.PI) / 180;
  const endRadians = (endAngle * Math.PI) / 180;

  const startX = center + trackRadius * Math.cos(startRadians);
  const startY = center + trackRadius * Math.sin(startRadians);
  const endX = center + trackRadius * Math.cos(endRadians);
  const endY = center + trackRadius * Math.sin(endRadians);

  const largeArcFlag = totalAngle > 180 ? 1 : 0;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      data-disabled={disabled ? "" : undefined}
      data-slot="angle-slider-track"
      width={center * 2}
      height={center * 2}
      {...props}
      className={cn("cn-angle-slider-track", className)}
    >
      {isFullCircle ? (
        <circle
          data-slot="angle-slider-track-rail"
          cx={center}
          cy={center}
          r={trackRadius}
          fill="none"
          stroke="currentColor"
          strokeWidth={thickness}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="cn-angle-slider-track-rail"
        />
      ) : (
        <path
          data-slot="angle-slider-track-rail"
          d={`M ${startX} ${startY} A ${trackRadius} ${trackRadius} 0 ${largeArcFlag} 1 ${endX} ${endY}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={thickness}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="cn-angle-slider-track-rail-2"
        />
      )}
      {children}
    </svg>
  );
}

function AngleSliderRange({
  className,
  ...props
}: React.ComponentProps<"path">) {
  const store = useStoreContext(RANGE_NAME);
  const values = useStore(store, selectors.values);
  const min = useStore(store, selectors.min);
  const max = useStore(store, selectors.max);
  const disabled = useStore(store, selectors.disabled);
  const inverted = useStore(store, selectors.inverted);
  const size = useStore(store, selectors.size);
  const thickness = useStore(store, selectors.thickness);
  const startAngle = useStore(store, selectors.startAngle);
  const endAngle = useStore(store, selectors.endAngle);

  const center = size + 20;
  const trackRadius = size;

  const sortedValues = [...values].sort((a, b) => a - b);

  const rangeStart = values.length <= 1 ? min : (sortedValues[0] ?? min);
  const rangeEnd =
    values.length <= 1
      ? (sortedValues[0] ?? min)
      : (sortedValues[sortedValues.length - 1] ?? max);

  if (rangeStart === rangeEnd || max <= min) return null;

  const valueStartPercent = clamp((rangeStart - min) / (max - min), 0, 1);
  const valueEndPercent = clamp((rangeEnd - min) / (max - min), 0, 1);

  if (valueStartPercent === valueEndPercent) return null;

  const rangeStartPercent = inverted ? 1 - valueEndPercent : valueStartPercent;
  const rangeEndPercent = inverted ? 1 - valueStartPercent : valueEndPercent;

  const totalAngle = (endAngle - startAngle + 360) % 360 || 360;
  const rangeStartAngle = startAngle + rangeStartPercent * totalAngle;
  const rangeEndAngle = startAngle + rangeEndPercent * totalAngle;
  const rangeAngle = rangeEndAngle - rangeStartAngle;

  const rangeStartRadians = (rangeStartAngle * Math.PI) / 180;
  const startX = center + trackRadius * Math.cos(rangeStartRadians);
  const startY = center + trackRadius * Math.sin(rangeStartRadians);

  const isFullCircle = rangeAngle >= 360 - 1e-4;

  let pathData: string;
  if (isFullCircle) {
    // An SVG arc whose endpoints coincide is omitted, so draw two semicircles.
    const midX = 2 * center - startX;
    const midY = 2 * center - startY;
    pathData = `M ${startX} ${startY} A ${trackRadius} ${trackRadius} 0 1 1 ${midX} ${midY} A ${trackRadius} ${trackRadius} 0 1 1 ${startX} ${startY} Z`;
  } else {
    const rangeEndRadians = (rangeEndAngle * Math.PI) / 180;
    const endX = center + trackRadius * Math.cos(rangeEndRadians);
    const endY = center + trackRadius * Math.sin(rangeEndRadians);
    const largeArcFlag = rangeAngle > 180 ? 1 : 0;
    pathData = `M ${startX} ${startY} A ${trackRadius} ${trackRadius} 0 ${largeArcFlag} 1 ${endX} ${endY}`;
  }

  return (
    <path
      data-disabled={disabled ? "" : undefined}
      data-slot="angle-slider-range"
      d={pathData}
      fill="none"
      stroke="currentColor"
      strokeWidth={thickness}
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
      {...props}
      className={cn("cn-angle-slider-range", className)}
    />
  );
}

interface AngleSliderThumbProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {
  index?: number;
}

function AngleSliderThumb({
  index: indexProp,
  onFocus: onFocusProp,
  className,
  render,
  ref,
  ...props
}: AngleSliderThumbProps) {
  const context = useSliderContext(THUMB_NAME);
  const store = useStoreContext(THUMB_NAME);
  const values = useStore(store, selectors.values);
  const min = useStore(store, selectors.min);
  const max = useStore(store, selectors.max);
  const disabled = useStore(store, selectors.disabled);
  const size = useStore(store, selectors.size);

  const thumbId = React.useId();
  const [thumbElement, setThumbElement] = React.useState<ThumbElement | null>(
    null,
  );
  const composedRef = useMergedRefs(ref, setThumbElement);

  const isFormControl = thumbElement
    ? context.form || !!thumbElement.closest("form")
    : true;

  const index = indexProp ?? 0;
  const value = values[index];
  const angle = useStore(store, selectors.angle, value);

  React.useEffect(() => {
    if (thumbElement && value !== undefined) {
      store.addThumb(index, {
        id: thumbId,
        element: thumbElement,
        index,
        value,
      });

      return () => {
        store.removeThumb(index);
      };
    }
  }, [thumbElement, thumbId, index, value, store]);

  const thumbStyle = React.useMemo<React.CSSProperties>(() => {
    if (value === undefined) return {};

    const position = getPositionFromAngle(angle ?? 0, size);
    const center = size + 20;

    return {
      position: "absolute",
      left: `${center + position.x}px`,
      top: `${center + position.y}px`,
      transform: "translate(-50%, -50%)",
    };
  }, [value, angle, size]);

  const onFocus = React.useCallback(
    (event: React.FocusEvent<ThumbElement>) => {
      onFocusProp?.(event);
      if (event.defaultPrevented) return;

      store.set("valueIndexToChange", index);
    },
    [onFocusProp, store, index],
  );

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        id: thumbId,
        role: "slider",
        "aria-valuemin": min,
        "aria-valuenow": value,
        "aria-valuemax": max,
        "aria-orientation": "vertical" as const,
        tabIndex: disabled ? undefined : 0,
        className: cn("cn-angle-slider-thumb", className),
        onFocus,
        ref: composedRef,
      },
      props,
    ),
    render,
    state: {
      slot: "angle-slider-thumb",
      disabled: disabled,
    },
  });

  if (value === undefined) return null;

  return (
    <span style={thumbStyle}>
      {element}
      {isFormControl && value !== undefined && (
        <VisuallyHiddenInput
          key={index}
          control={thumbElement}
          name={
            context.name
              ? context.name + (values.length > 1 ? "[]" : "")
              : undefined
          }
          form={context.form}
          value={value.toString()}
          type="number"
          step="any"
          disabled={disabled}
          // Every thumb hears the reset, so only the first restores the values.
          onReset={index === 0 ? store.resetValues : undefined}
        />
      )}
    </span>
  );
}

interface AngleSliderValueProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {
  unit?: string;
  formatValue?: (value: number | number[]) => string;
}

function AngleSliderValue({
  unit = "°",
  formatValue,
  className,
  style,
  render,
  children,
  ...props
}: AngleSliderValueProps) {
  const store = useStoreContext(VALUE_NAME);
  const values = useStore(store, selectors.values);
  const size = useStore(store, selectors.size);
  const disabled = useStore(store, selectors.disabled);

  const center = size + 20;

  const displayValue = React.useMemo(() => {
    if (formatValue) {
      return formatValue(values.length === 1 ? (values[0] ?? 0) : values);
    }

    if (values.length === 1) {
      return `${values[0] ?? 0}${unit}`;
    }

    const sortedValues = [...values].sort((a, b) => a - b);
    return `${sortedValues[0]}${unit} - ${sortedValues[sortedValues.length - 1]}${unit}`;
  }, [values, formatValue, unit]);

  const valueStyle = React.useMemo<React.CSSProperties>(
    () => ({
      position: "absolute",
      left: `${center}px`,
      top: `${center}px`,
      transform: "translate(-50%, -50%)",
    }),
    [center],
  );

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn("cn-angle-slider-value", className),
        style: {
          ...valueStyle,
          ...style,
        },
        children: children ?? displayValue,
      },
      props,
    ),
    render,
    state: {
      slot: "angle-slider-value",
      disabled: disabled,
    },
  });
}

export {
  AngleSlider,
  type AngleSliderProps,
  AngleSliderRange,
  AngleSliderThumb,
  AngleSliderTrack,
  AngleSliderValue,
  useAngleSlider,
};
