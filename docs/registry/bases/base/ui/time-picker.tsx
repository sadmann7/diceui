"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { useRender } from "@base-ui/react/use-render";
import { clamp } from "@base-ui/utils/clamp";
import { NOOP } from "@base-ui/utils/empty";
import { contains, getTarget } from "@base-ui/utils/shadowDom";
import { ReactStore, useStore } from "@base-ui/utils/store";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { cn } from "cn";
import * as React from "react";

import { VisuallyHiddenInput } from "@/registry/bases/base/components/visually-hidden-input";
import { Popover, PopoverTrigger } from "@/registry/bases/base/ui/popover";
import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const ROOT_NAME = "TimePicker";
const LABEL_NAME = "TimePickerLabel";
const INPUT_GROUP_NAME = "TimePickerInputGroup";
const INPUT_NAME = "TimePickerInput";
const TRIGGER_NAME = "TimePickerTrigger";
const CONTENT_NAME = "TimePickerContent";
const COLUMN_NAME = "TimePickerColumn";
const COLUMN_ITEM_NAME = "TimePickerColumnItem";
const HOUR_NAME = "TimePickerHour";
const MINUTE_NAME = "TimePickerMinute";
const SECOND_NAME = "TimePickerSecond";
const PERIOD_NAME = "TimePickerPeriod";
const CLEAR_NAME = "TimePickerClear";

const DEFAULT_STEP = 1;
const DEFAULT_SEGMENT_PLACEHOLDER = "--";
const DEFAULT_LOCALE = undefined;
const SEGMENTS: Segment[] = ["hour", "minute", "second", "period"];
const PERIODS = ["AM", "PM"] as const;

type Segment = "hour" | "minute" | "second" | "period";
type SegmentFormat = "numeric" | "2-digit";
type Period = (typeof PERIODS)[number];

interface DivProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {}

interface ButtonProps
  extends React.ComponentProps<"button">, useRender.ComponentProps<"button"> {}

type InputGroupElement = HTMLDivElement;
type InputElement = HTMLInputElement;
type TriggerElement = HTMLButtonElement;
type ColumnElement = HTMLDivElement;
type ColumnItemElement = HTMLButtonElement;

interface TimeValue {
  hour?: number;
  minute?: number;
  second?: number;
  period?: Period;
}

interface ItemData {
  value: number | string;
  ref: React.RefObject<ColumnItemElement | null>;
  selected: boolean;
}

interface ColumnData {
  id: string;
  ref: React.RefObject<ColumnElement | null>;
  getSelectedItemRef: () => React.RefObject<ColumnItemElement | null> | null;
  getItems: () => ItemData[];
}

function focusFirst(
  candidates: React.RefObject<ColumnItemElement | null>[],
  preventScroll = false,
) {
  const PREVIOUSLY_FOCUSED_ELEMENT = document.activeElement;
  for (const candidateRef of candidates) {
    const candidate = candidateRef.current;
    if (!candidate) continue;
    if (candidate === PREVIOUSLY_FOCUSED_ELEMENT) return;
    candidate.focus({ preventScroll });
    if (document.activeElement !== PREVIOUSLY_FOCUSED_ELEMENT) return;
  }
}

function getTabbableAfter(element: HTMLElement | null) {
  if (!element) return null;
  const candidates = element.ownerDocument.querySelectorAll<HTMLElement>(
    "a[href], button, input, select, textarea, [tabindex]",
  );
  for (const candidate of candidates) {
    if (
      candidate.tabIndex >= 0 &&
      !candidate.matches(":disabled, [data-base-ui-focus-guard]") &&
      !candidate.closest('[aria-hidden="true"]') &&
      !element.contains(candidate) &&
      element.compareDocumentPosition(candidate) &
        Node.DOCUMENT_POSITION_FOLLOWING &&
      !candidate.closest('[data-slot="time-picker-content"]') &&
      candidate.checkVisibility?.() !== false
    ) {
      return candidate;
    }
  }
  return null;
}

function getFocusDestination(event: Event) {
  if (event.type === "focusin") return event.target;
  if (event.type === "focusout") return (event as FocusEvent).relatedTarget;
  return null;
}

function sortNodes<T extends { ref: React.RefObject<Element | null> }>(
  items: T[],
): T[] {
  return items.sort((a, b) => {
    const elementA = a.ref.current;
    const elementB = b.ref.current;
    if (!elementA || !elementB) return 0;
    const position = elementA.compareDocumentPosition(elementB);
    if (position & Node.DOCUMENT_POSITION_FOLLOWING) {
      return -1;
    }
    if (position & Node.DOCUMENT_POSITION_PRECEDING) {
      return 1;
    }
    return 0;
  });
}

function getIs12Hour(locale?: string): boolean {
  const testDate = new Date(2000, 0, 1, 13, 0, 0);
  const formatted = new Intl.DateTimeFormat(locale, {
    hour: "numeric",
  }).format(testDate);

  return /am|pm/i.test(formatted) || !formatted.includes("13");
}

function parseTimeString(timeString: string | undefined): TimeValue | null {
  if (!timeString) return null;

  const parts = timeString.split(":");
  if (parts.length < 2) return null;

  const result: TimeValue = {};

  if (parts[0] && parts[0] !== DEFAULT_SEGMENT_PLACEHOLDER) {
    const hour = Number.parseInt(parts[0], 10);
    if (!Number.isNaN(hour) && hour >= 0 && hour <= 23) {
      result.hour = hour;
    }
  }

  if (parts[1] && parts[1] !== DEFAULT_SEGMENT_PLACEHOLDER) {
    const minute = Number.parseInt(parts[1], 10);
    if (!Number.isNaN(minute) && minute >= 0 && minute <= 59) {
      result.minute = minute;
    }
  }

  if (parts[2] && parts[2] !== DEFAULT_SEGMENT_PLACEHOLDER) {
    const second = Number.parseInt(parts[2], 10);
    if (!Number.isNaN(second) && second >= 0 && second <= 59) {
      result.second = second;
    }
  }
  if (
    result.hour === undefined &&
    result.minute === undefined &&
    result.second === undefined
  ) {
    return null;
  }

  return result;
}

function formatTimeValue(value: TimeValue, showSeconds: boolean): string {
  const hourStr =
    value.hour !== undefined
      ? value.hour.toString().padStart(2, "0")
      : DEFAULT_SEGMENT_PLACEHOLDER;
  const minuteStr =
    value.minute !== undefined
      ? value.minute.toString().padStart(2, "0")
      : DEFAULT_SEGMENT_PLACEHOLDER;
  const secondStr =
    value.second !== undefined
      ? value.second.toString().padStart(2, "0")
      : DEFAULT_SEGMENT_PLACEHOLDER;

  if (showSeconds) {
    return `${hourStr}:${minuteStr}:${secondStr}`;
  }
  return `${hourStr}:${minuteStr}`;
}

function getPlaceholderWidth(placeholder: string): string {
  const wideCount = placeholder.match(/[mw]/gi)?.length ?? 0;
  if (!wideCount) return `${placeholder.length}ch`;
  return `calc(${placeholder.length - wideCount}ch + ${wideCount * 0.9}em)`;
}

function to12Hour(hour24: number): { hour: number; period: Period } {
  const period: Period = hour24 >= 12 ? "PM" : "AM";
  const hour = hour24 % 12 || 12;
  return { hour, period };
}

function to24Hour(hour12: number, period: Period): number {
  if (hour12 === 12) {
    return period === "PM" ? 12 : 0;
  }
  return period === "PM" ? hour12 + 12 : hour12;
}

interface StoreState {
  value: string;
  partialValue: string;
  open: boolean;
  openedViaFocus: boolean;
  resetCount: number;
}

interface TimePickerStoreContext {
  isValueControlled: boolean;
  isOpenControlled: boolean;
  readOnly: boolean;
  onValueChange: (value: string) => void;
  onOpenChange: (open: boolean) => void;
}

const selectors = {
  value: (state: StoreState) => state.value,
  hasPartialValue: (state: StoreState) => state.partialValue !== "",
  shownValue: (state: StoreState) => state.value || state.partialValue,
  open: (state: StoreState) => state.open,
  resetCount: (state: StoreState) => state.resetCount,
};

type TimePickerStore = ReturnType<typeof createTimePickerStore>;

function createTimePickerStore(state: StoreState) {
  const store = new ReactStore<
    StoreState,
    TimePickerStoreContext,
    typeof selectors
  >(
    state,
    {
      isValueControlled: false,
      isOpenControlled: false,
      readOnly: false,
      onValueChange: NOOP,
      onOpenChange: NOOP,
    },
    selectors,
  );

  const initialValue = state.value;

  function setContext(context: Partial<TimePickerStoreContext>) {
    Object.assign(store.context, context);
  }

  function setValue(value: string) {
    if (store.context.readOnly) return;
    const isPartial = value.includes(DEFAULT_SEGMENT_PLACEHOLDER);
    if (isPartial || value === "") store.set("partialValue", value);
    const nextValue = isPartial ? "" : value;
    if (store.state.value === nextValue) return;
    store.context.onValueChange(nextValue);
    if (!store.context.isValueControlled) store.set("value", nextValue);
  }

  function resetValue() {
    store.update({ partialValue: "", resetCount: store.state.resetCount + 1 });
    if (store.state.value === initialValue) return;
    store.context.onValueChange(initialValue);
    if (!store.context.isValueControlled) store.set("value", initialValue);
  }

  function setOpen(open: boolean, openedViaFocus = false) {
    if (store.state.open === open) return;
    store.context.onOpenChange(open);
    if (store.context.isOpenControlled) {
      store.set("openedViaFocus", open && openedViaFocus);
    } else {
      store.update({ open, openedViaFocus: open && openedViaFocus });
    }
  }

  return Object.assign(store, { setContext, setValue, resetValue, setOpen });
}

const StoreContext = React.createContext<TimePickerStore | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function useTimePicker<T>(
  selector: (state: StoreState) => T,
  ogStore?: TimePickerStore | null,
): T {
  const contextStore = React.useContext(StoreContext);

  const store = ogStore ?? contextStore;

  if (!store) {
    throw new Error(`\`useTimePicker\` must be used within \`${ROOT_NAME}\``);
  }

  return useStore(store, selector);
}

type SegmentPlaceholder =
  | string
  | {
      hour?: string;
      minute?: string;
      second?: string;
      period?: string;
    };

interface TimePickerContextValue {
  id: string;
  inputGroupId: string;
  labelId: string;
  triggerId: string;
  inputGroupRef: React.RefObject<InputGroupElement | null>;
  triggerRef: React.RefObject<TriggerElement | null>;
  openOnFocus: boolean;
  inputGroupClickAction: "focus" | "open";
  onInputGroupChange: (inputGroup: InputGroupElement | null) => void;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  invalid: boolean;
  showSeconds: boolean;
  is12Hour: boolean;
  minuteStep: number;
  secondStep: number;
  hourStep: number;
  segmentPlaceholder: {
    hour: string;
    minute: string;
    second: string;
    period: string;
  };
  min?: string;
  max?: string;
}

const TimePickerContext = React.createContext<TimePickerContextValue | null>(
  null,
);

function useTimePickerContext(consumerName: string) {
  const context = React.useContext(TimePickerContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface TimePickerProps extends DivProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  openOnFocus?: boolean;
  inputGroupClickAction?: "focus" | "open";
  min?: string;
  max?: string;
  hourStep?: number;
  minuteStep?: number;
  secondStep?: number;
  segmentPlaceholder?: SegmentPlaceholder;
  locale?: string;
  name?: string;
  disabled?: boolean;
  invalid?: boolean;
  readOnly?: boolean;
  required?: boolean;
  showSeconds?: boolean;
}

function TimePicker({
  value: valueProp,
  defaultValue,
  onValueChange,
  open,
  defaultOpen,
  onOpenChange,
  openOnFocus = false,
  inputGroupClickAction = "focus",
  min,
  max,
  hourStep = DEFAULT_STEP,
  minuteStep = DEFAULT_STEP,
  secondStep = DEFAULT_STEP,
  segmentPlaceholder = DEFAULT_SEGMENT_PLACEHOLDER,
  locale = DEFAULT_LOCALE,
  name,
  render,
  disabled = false,
  invalid = false,
  readOnly = false,
  required = false,
  showSeconds = false,
  className,
  children,
  id,
  ...props
}: TimePickerProps) {
  const instanceId = React.useId();
  const rootId = id ?? instanceId;
  const inputGroupId = React.useId();
  const labelId = React.useId();
  const triggerId = React.useId();

  const inputGroupRef = React.useRef<InputGroupElement>(null);
  const triggerRef = React.useRef<TriggerElement>(null);

  const [inputGroup, setInputGroup] = React.useState<InputGroupElement | null>(
    null,
  );
  const isFormControl = inputGroup ? !!inputGroup.closest("form") : true;

  const [store] = React.useState(() =>
    createTimePickerStore({
      value: valueProp ?? defaultValue ?? "",
      partialValue: "",
      open: open ?? defaultOpen ?? false,
      openedViaFocus: false,
      resetCount: 0,
    }),
  );

  const hasPartialValue = useStore(store, selectors.hasPartialValue);
  const isValueControlled = valueProp !== undefined;
  const isOpenControlled = open !== undefined;

  useIsoLayoutEffect(() => {
    store.setContext({
      isValueControlled,
      isOpenControlled,
      readOnly,
      onValueChange: onValueChange ?? NOOP,
      onOpenChange: onOpenChange ?? NOOP,
    });
  });

  useIsoLayoutEffect(() => {
    if (valueProp === undefined) return;
    store.set("value", valueProp);
    if (valueProp) store.set("partialValue", "");
  }, [store, valueProp]);

  React.useEffect(() => {
    if (!inputGroup || !hasPartialValue) return;

    function onInteract(event: Event) {
      const target = event.target as Element;
      if (
        inputGroup?.contains(target) ||
        (event.type === "focusin" && target.contains(inputGroup)) ||
        target.closest?.(
          "[data-slot=time-picker-content], [data-slot=time-picker-label]",
        )
      ) {
        return;
      }
      store.set("partialValue", "");
    }

    const { ownerDocument } = inputGroup;
    ownerDocument.addEventListener("focusin", onInteract);
    ownerDocument.addEventListener("click", onInteract, true);
    return () => {
      ownerDocument.removeEventListener("focusin", onInteract);
      ownerDocument.removeEventListener("click", onInteract, true);
    };
  }, [store, inputGroup, hasPartialValue]);

  useIsoLayoutEffect(() => {
    if (open === undefined) return;
    store.set("open", open);
  }, [store, open]);

  useIsoLayoutEffect(() => {
    if (open === false) store.set("openedViaFocus", false);
  }, [store, open]);

  const value = useStore(store, selectors.value);
  const storeOpen = useStore(store, selectors.open);

  const onPopoverOpenChange = React.useCallback(
    (
      newOpen: boolean,
      eventDetails: PopoverPrimitive.Root.ChangeEventDetails,
    ) => {
      if (
        !newOpen &&
        openOnFocus &&
        (eventDetails.reason === "outside-press" ||
          eventDetails.reason === "focus-out") &&
        eventDetails.event &&
        contains(
          inputGroupRef.current,
          (eventDetails.reason === "focus-out"
            ? getFocusDestination(eventDetails.event)
            : getTarget(eventDetails.event)) as Element | null,
        )
      ) {
        eventDetails.cancel();
        return;
      }

      store.setOpen(newOpen);
    },
    [store, openOnFocus],
  );

  const is12Hour = React.useMemo(() => getIs12Hour(locale), [locale]);

  const normalizedPlaceholder = React.useMemo(() => {
    if (typeof segmentPlaceholder === "string") {
      return {
        hour: segmentPlaceholder,
        minute: segmentPlaceholder,
        second: segmentPlaceholder,
        period: segmentPlaceholder,
      };
    }
    return {
      hour: segmentPlaceholder.hour ?? DEFAULT_SEGMENT_PLACEHOLDER,
      minute: segmentPlaceholder.minute ?? DEFAULT_SEGMENT_PLACEHOLDER,
      second: segmentPlaceholder.second ?? DEFAULT_SEGMENT_PLACEHOLDER,
      period: segmentPlaceholder.period ?? DEFAULT_SEGMENT_PLACEHOLDER,
    };
  }, [segmentPlaceholder]);

  const rootContext = React.useMemo<TimePickerContextValue>(
    () => ({
      id: rootId,
      inputGroupId,
      labelId,
      triggerId,
      inputGroupRef,
      triggerRef,
      openOnFocus,
      inputGroupClickAction,
      onInputGroupChange: setInputGroup,
      disabled,
      readOnly,
      required,
      invalid,
      showSeconds,
      is12Hour,
      minuteStep,
      secondStep,
      hourStep,
      segmentPlaceholder: normalizedPlaceholder,
      min,
      max,
    }),
    [
      rootId,
      inputGroupId,
      labelId,
      triggerId,
      openOnFocus,
      inputGroupClickAction,
      disabled,
      readOnly,
      required,
      invalid,
      showSeconds,
      is12Hour,
      minuteStep,
      secondStep,
      hourStep,
      normalizedPlaceholder,
      min,
      max,
    ],
  );

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        id: rootId,
        className: cn("cn-time-picker", className),
        children,
      },
      props,
    ),
    render,
    state: {
      slot: "time-picker",
      disabled: disabled,
      invalid: invalid,
    },
  });

  return (
    <>
      <StoreContext.Provider value={store}>
        <TimePickerContext.Provider value={rootContext}>
          <Popover open={storeOpen} onOpenChange={onPopoverOpenChange}>
            {element}
          </Popover>
        </TimePickerContext.Provider>
      </StoreContext.Provider>
      {isFormControl && (
        <VisuallyHiddenInput
          type="hidden"
          control={inputGroup}
          name={name}
          value={value}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          onReset={store.resetValue}
        />
      )}
    </>
  );
}

interface TimePickerLabelProps
  extends React.ComponentProps<"label">, useRender.ComponentProps<"label"> {}

function TimePickerLabel({
  render,
  className,
  onClick: onClickProp,
  ...props
}: TimePickerLabelProps) {
  const { labelId, inputGroupRef } = useTimePickerContext(LABEL_NAME);

  const onClick = React.useCallback(
    (event: React.MouseEvent<HTMLLabelElement>) => {
      onClickProp?.(event);
      if (event.defaultPrevented) return;

      inputGroupRef.current?.querySelector("input")?.focus();
    },
    [onClickProp, inputGroupRef],
  );

  return useRender({
    defaultTagName: "label",
    props: {
      ...mergeProps<"label">(
        { className: cn("cn-time-picker-label", className) },
        props,
      ),
      id: labelId,
      onClick,
    },
    render,
    state: {
      slot: "time-picker-label",
    },
  });
}

interface TimePickerInputGroupContextValue {
  onInputRegister: (
    segment: Segment,
    ref: React.RefObject<InputElement | null>,
  ) => void;
  onInputUnregister: (segment: Segment) => void;
  getNextInput: (
    currentSegment: Segment,
  ) => React.RefObject<InputElement | null> | null;
}

const TimePickerInputGroupContext =
  React.createContext<TimePickerInputGroupContextValue | null>(null);

function useTimePickerInputGroupContext(consumerName: string) {
  const context = React.useContext(TimePickerInputGroupContext);
  if (!context) {
    throw new Error(
      `\`${consumerName}\` must be used within \`${INPUT_GROUP_NAME}\``,
    );
  }
  return context;
}

function TimePickerInputGroup({
  onPointerDown: onPointerDownProp,
  onClick: onClickProp,
  render,
  className,
  style,
  ref,
  ...props
}: DivProps) {
  const {
    inputGroupId,
    labelId,
    onInputGroupChange,
    disabled,
    readOnly,
    invalid,
    segmentPlaceholder,
    inputGroupRef,
    triggerRef,
    inputGroupClickAction,
  } = useTimePickerContext(INPUT_GROUP_NAME);

  const store = useStoreContext(INPUT_GROUP_NAME);

  const composedRef = useMergedRefs(ref, inputGroupRef, onInputGroupChange);

  const inputRefsMap = React.useRef<
    Map<Segment, React.RefObject<InputElement | null>>
  >(new Map());

  const onInputRegister = React.useCallback(
    (segment: Segment, ref: React.RefObject<InputElement | null>) => {
      inputRefsMap.current.set(segment, ref);
    },
    [],
  );

  const onInputUnregister = React.useCallback((segment: Segment) => {
    inputRefsMap.current.delete(segment);
  }, []);

  const getNextInput = React.useCallback(
    (currentSegment: Segment): React.RefObject<InputElement | null> | null => {
      const segmentOrder: Segment[] = ["hour", "minute", "second", "period"];
      const currentIndex = segmentOrder.indexOf(currentSegment);

      if (currentIndex === -1 || currentIndex === segmentOrder.length - 1) {
        return null;
      }

      for (let i = currentIndex + 1; i < segmentOrder.length; i++) {
        const nextSegment = segmentOrder[i];
        if (nextSegment) {
          const nextRef = inputRefsMap.current.get(nextSegment);
          if (nextRef?.current) {
            return nextRef;
          }
        }
      }

      return null;
    },
    [],
  );

  const onPointerDown = React.useCallback(
    (event: React.PointerEvent<InputGroupElement>) => {
      onPointerDownProp?.(event);
      if (disabled || readOnly || event.defaultPrevented) return;

      const target = event.target as HTMLElement;

      if (target.tagName === "INPUT" || target.closest("input")) {
        return;
      }

      if (triggerRef.current?.contains(target)) {
        return;
      }

      event.preventDefault();
    },
    [onPointerDownProp, disabled, readOnly, triggerRef],
  );

  const onClick = React.useCallback(
    (event: React.MouseEvent<InputGroupElement>) => {
      onClickProp?.(event);
      if (disabled || readOnly || event.defaultPrevented) return;

      const target = event.target as HTMLElement;

      if (target.tagName === "INPUT" || target.closest("input")) {
        return;
      }

      if (triggerRef.current?.contains(target)) {
        return;
      }

      if (inputGroupClickAction === "open") {
        store.setOpen(true);
      } else {
        const activeElement = document.activeElement;
        const isInputAlreadyFocused =
          activeElement &&
          activeElement.tagName === "INPUT" &&
          inputGroupRef.current?.contains(activeElement);

        if (!isInputAlreadyFocused) {
          for (const segment of SEGMENTS) {
            const inputRef = inputRefsMap.current.get(segment);
            if (inputRef?.current) {
              inputRef.current.focus();
              inputRef.current.select();
              break;
            }
          }
        }
      }
    },
    [
      onClickProp,
      disabled,
      readOnly,
      inputGroupClickAction,
      store,
      triggerRef,
      inputGroupRef,
    ],
  );

  const inputGroupContextValue =
    React.useMemo<TimePickerInputGroupContextValue>(
      () => ({
        onInputRegister,
        onInputUnregister,
        getNextInput,
      }),
      [onInputRegister, onInputUnregister, getNextInput],
    );

  const element = useRender({
    defaultTagName: "div",
    ref: composedRef,
    props: {
      ...mergeProps<"div">(
        {
          role: "group",
          id: inputGroupId,
          "aria-labelledby": labelId,
          className: cn(
            "cn-time-picker-input-group",
            invalid && "border-destructive ring-destructive/20",
            disabled && "cursor-not-allowed opacity-50",
            className,
          ),
          style: {
            "--time-picker-hour-input-width": getPlaceholderWidth(
              segmentPlaceholder.hour,
            ),
            "--time-picker-minute-input-width": getPlaceholderWidth(
              segmentPlaceholder.minute,
            ),
            "--time-picker-second-input-width": getPlaceholderWidth(
              segmentPlaceholder.second,
            ),
            "--time-picker-period-input-width": `${Math.max(segmentPlaceholder.period.length, 2) + 0.5}ch`,
            ...style,
          } as React.CSSProperties,
        },
        props,
      ),
      onPointerDown,
      onClick,
    },
    render,
    state: {
      slot: "time-picker-input-group",
      disabled: disabled,
      invalid: invalid,
    },
  });

  return (
    <TimePickerInputGroupContext.Provider value={inputGroupContextValue}>
      {element}
    </TimePickerInputGroupContext.Provider>
  );
}

interface TimePickerInputProps extends Omit<
  React.ComponentProps<"input">,
  "type" | "value"
> {
  segment: Segment;
}

function TimePickerInput({
  segment,
  onBlur: onBlurProp,
  onChange: onChangeProp,
  onClick: onClickProp,
  onFocus: onFocusProp,
  onKeyDown: onKeyDownProp,
  disabled: disabledProp,
  readOnly: readOnlyProp,
  className,
  style,
  ref,
  ...props
}: TimePickerInputProps) {
  const {
    is12Hour,
    showSeconds,
    disabled,
    readOnly,
    segmentPlaceholder,
    openOnFocus,
    triggerRef,
  } = useTimePickerContext(INPUT_NAME);
  const store = useStoreContext(INPUT_NAME);
  const inputGroupContext = useTimePickerInputGroupContext(INPUT_NAME);

  const isDisabled = disabledProp || disabled;
  const isReadOnly = readOnlyProp || readOnly;

  const value = useStore(store, selectors.shownValue);
  const timeValue = parseTimeString(value);

  const inputRef = React.useRef<HTMLInputElement>(null);
  const composedRef = useMergedRefs(ref, inputRef);

  useIsoLayoutEffect(() => {
    if (segment) {
      inputGroupContext.onInputRegister(segment, inputRef);
      return () => inputGroupContext.onInputUnregister(segment);
    }
  }, [inputGroupContext, segment]);

  const getSegmentValue = React.useCallback(() => {
    if (!timeValue) {
      if (!segment) return "";
      return segmentPlaceholder[segment];
    }
    switch (segment) {
      case "hour": {
        if (timeValue.hour === undefined) return segmentPlaceholder.hour;
        if (is12Hour) {
          return to12Hour(timeValue.hour).hour.toString().padStart(2, "0");
        }
        return timeValue.hour.toString().padStart(2, "0");
      }
      case "minute":
        if (timeValue.minute === undefined) return segmentPlaceholder.minute;
        return timeValue.minute.toString().padStart(2, "0");
      case "second":
        if (timeValue.second === undefined) return segmentPlaceholder.second;
        return timeValue.second.toString().padStart(2, "0");
      case "period": {
        if (!timeValue || timeValue.hour === undefined)
          return segmentPlaceholder.period;
        return to12Hour(timeValue.hour).period;
      }
      default:
        return "";
    }
  }, [timeValue, segment, is12Hour, segmentPlaceholder]);

  const segmentValue = getSegmentValue();
  const [editValue, setEditValue] = React.useState(segmentValue);
  const [isEditing, setIsEditing] = React.useState(false);
  const [pendingDigit, setPendingDigit] = React.useState<string | null>(null);
  const [previousSegmentValue, setPreviousSegmentValue] =
    React.useState(segmentValue);

  if (previousSegmentValue !== segmentValue) {
    setPreviousSegmentValue(segmentValue);
    if (pendingDigit === null) setEditValue(segmentValue);
  }

  const resetCount = useStore(store, selectors.resetCount);
  const [previousResetCount, setPreviousResetCount] =
    React.useState(resetCount);

  if (previousResetCount !== resetCount) {
    setPreviousResetCount(resetCount);
    setEditValue(segmentValue);
    setPendingDigit(null);
  }

  if (!isEditing && (editValue !== segmentValue || pendingDigit !== null)) {
    setEditValue(segmentValue);
    setPendingDigit(null);
  }

  useIsoLayoutEffect(() => {
    if (document.activeElement === inputRef.current) inputRef.current?.select();
  }, [segmentValue, resetCount]);

  const updateTimeValue = React.useCallback(
    (newSegmentValue: string | undefined, shouldCreateIfEmpty = false) => {
      const placeholder = segment
        ? segmentPlaceholder[segment]
        : DEFAULT_SEGMENT_PLACEHOLDER;
      if (!newSegmentValue || newSegmentValue === placeholder) return;
      if (!timeValue && (!shouldCreateIfEmpty || segment === "period")) return;

      const currentTime = timeValue ?? {};
      const newTime = { ...currentTime };

      switch (segment) {
        case "hour": {
          const displayHour = Number.parseInt(newSegmentValue, 10);
          if (!Number.isNaN(displayHour)) {
            if (is12Hour) {
              const clampedHour = clamp(displayHour, 1, 12);
              let currentPeriod: Period;
              if (timeValue?.period !== undefined) {
                currentPeriod = timeValue.period;
              } else if (timeValue?.hour !== undefined) {
                currentPeriod = to12Hour(timeValue.hour).period;
              } else {
                const now = new Date();
                currentPeriod = to12Hour(now.getHours()).period;
              }
              const hour24 = to24Hour(clampedHour, currentPeriod);
              newTime.hour = hour24;
              if (timeValue?.period !== undefined) {
                newTime.period = timeValue.period;
              }
            } else {
              newTime.hour = clamp(displayHour, 0, 23);
            }
          }
          break;
        }
        case "minute": {
          const minute = Number.parseInt(newSegmentValue, 10);
          if (!Number.isNaN(minute)) {
            newTime.minute = clamp(minute, 0, 59);
          }
          break;
        }
        case "second": {
          const second = Number.parseInt(newSegmentValue, 10);
          if (!Number.isNaN(second)) {
            newTime.second = clamp(second, 0, 59);
          }
          break;
        }
        case "period": {
          if (newSegmentValue === "AM" || newSegmentValue === "PM") {
            newTime.period = newSegmentValue;
            if (timeValue && timeValue.hour !== undefined) {
              const currentDisplay = to12Hour(timeValue.hour);
              newTime.hour = to24Hour(currentDisplay.hour, newSegmentValue);
            }
          }
          break;
        }
      }

      const newValue = formatTimeValue(newTime, showSeconds);
      store.setValue(newValue);
      return newValue;
    },
    [timeValue, segment, is12Hour, showSeconds, store, segmentPlaceholder],
  );

  const onBlur = React.useCallback(
    (event: React.FocusEvent<InputElement>) => {
      onBlurProp?.(event);
      if (event.defaultPrevented) return;

      setIsEditing(false);
      if (!store.state.open) store.set("openedViaFocus", false);

      const placeholder = segment
        ? segmentPlaceholder[segment]
        : DEFAULT_SEGMENT_PLACEHOLDER;
      if (
        store.state.resetCount === resetCount &&
        editValue &&
        editValue !== placeholder &&
        editValue.length > 0
      ) {
        let valueToUpdate = editValue;

        if (segment !== "period") {
          if (editValue.length === 2) {
            valueToUpdate = editValue;
          } else if (editValue.length === 1) {
            const numValue = Number.parseInt(editValue, 10);
            if (!Number.isNaN(numValue)) {
              valueToUpdate = numValue.toString().padStart(2, "0");
            }
          }
        }

        const nextValue =
          segment === "period"
            ? undefined
            : updateTimeValue(valueToUpdate, true);

        queueMicrotask(() => {
          const currentTimeValue = parseTimeString(
            nextValue ?? selectors.shownValue(store.state),
          );
          if (currentTimeValue) {
            const now = new Date();
            const newTime = { ...currentTimeValue };
            let needsUpdate = false;

            if (newTime.hour === undefined) {
              newTime.hour = now.getHours();
              needsUpdate = true;
            }

            if (newTime.minute === undefined) {
              newTime.minute = now.getMinutes();
              needsUpdate = true;
            }

            if (showSeconds && newTime.second === undefined) {
              newTime.second = now.getSeconds();
              needsUpdate = true;
            }

            if (needsUpdate) {
              const newValue = formatTimeValue(newTime, showSeconds);
              store.setValue(newValue);
            }
          }
        });
      }

      setEditValue(getSegmentValue());
      setPendingDigit(null);
    },
    [
      onBlurProp,
      editValue,
      updateTimeValue,
      getSegmentValue,
      segment,
      segmentPlaceholder,
      showSeconds,
      store,
      resetCount,
    ],
  );

  const onChange = React.useCallback(
    (event: React.ChangeEvent<InputElement>) => {
      onChangeProp?.(event);
      if (event.defaultPrevented) return;

      let newValue = event.target.value;

      const placeholder = segment
        ? segmentPlaceholder[segment]
        : DEFAULT_SEGMENT_PLACEHOLDER;
      if (
        editValue === placeholder &&
        newValue !== placeholder &&
        newValue.startsWith(placeholder)
      ) {
        newValue = newValue.slice(placeholder.length);
      }

      if (segment === "period") {
        const firstChar = newValue.charAt(0).toUpperCase();
        let newPeriod: Period | null = null;

        if (firstChar === "A" || firstChar === "1") {
          newPeriod = "AM";
        } else if (firstChar === "P" || firstChar === "2") {
          newPeriod = "PM";
        }

        if (newPeriod) {
          setEditValue(newPeriod);
          updateTimeValue(newPeriod, true);
        }
        queueMicrotask(() => {
          inputRef.current?.select();
        });
        return;
      }

      if (segment === "hour" || segment === "minute" || segment === "second") {
        newValue = newValue.replace(/\D/g, "");

        if (event.target.value && !newValue) {
          queueMicrotask(() => {
            inputRef.current?.select();
          });
          return;
        }
      }

      if (newValue.length > 2) {
        newValue = newValue.slice(0, 2);
      }
      if (segment === "hour" || segment === "minute" || segment === "second") {
        const numValue = Number.parseInt(newValue, 10);

        if (!Number.isNaN(numValue) && newValue.length > 0) {
          if (pendingDigit !== null && newValue.length === 1) {
            const twoDigitValue = pendingDigit + newValue;
            const combinedNum = Number.parseInt(twoDigitValue, 10);

            if (!Number.isNaN(combinedNum)) {
              const paddedValue = combinedNum.toString().padStart(2, "0");
              setEditValue(paddedValue);
              updateTimeValue(paddedValue, true);
              setPendingDigit(null);

              queueMicrotask(() => {
                inputRef.current?.select();
                if (segment) {
                  const nextInputRef = inputGroupContext.getNextInput(segment);
                  if (nextInputRef?.current) {
                    nextInputRef.current.focus();
                    nextInputRef.current.select();
                  }
                }
              });
              return;
            }
          }

          const maxFirstDigit = segment === "hour" ? (is12Hour ? 1 : 2) : 5;

          const firstDigit = Number.parseInt(newValue[0] ?? "0", 10);
          const shouldAutoAdvance = firstDigit > maxFirstDigit;

          if (newValue.length === 1) {
            if (shouldAutoAdvance) {
              const paddedValue = numValue.toString().padStart(2, "0");
              setEditValue(paddedValue);
              updateTimeValue(paddedValue, true);
              setPendingDigit(null);

              queueMicrotask(() => {
                inputRef.current?.select();
                if (segment) {
                  const nextInputRef = inputGroupContext.getNextInput(segment);
                  if (nextInputRef?.current) {
                    nextInputRef.current.focus();
                    nextInputRef.current.select();
                  }
                }
              });
            } else {
              const paddedValue = numValue.toString().padStart(2, "0");
              setEditValue(paddedValue);
              setPendingDigit(newValue);
              queueMicrotask(() => {
                inputRef.current?.select();
              });
            }
          } else if (newValue.length === 2) {
            const paddedValue = numValue.toString().padStart(2, "0");
            setEditValue(paddedValue);
            updateTimeValue(paddedValue, true);
            setPendingDigit(null);

            queueMicrotask(() => {
              inputRef.current?.select();
              if (segment) {
                const nextInputRef = inputGroupContext.getNextInput(segment);
                if (nextInputRef?.current) {
                  nextInputRef.current.focus();
                  nextInputRef.current.select();
                }
              }
            });
          }
        } else if (newValue.length === 0) {
          setEditValue("");
          setPendingDigit(null);
        }
      }
    },
    [
      segment,
      updateTimeValue,
      onChangeProp,
      editValue,
      is12Hour,
      inputGroupContext,
      pendingDigit,
      segmentPlaceholder,
    ],
  );

  const onClick = React.useCallback(
    (event: React.MouseEvent<InputElement>) => {
      onClickProp?.(event);
      if (event.defaultPrevented) return;

      event.currentTarget.select();
    },
    [onClickProp],
  );

  const onFocus = React.useCallback(
    (event: React.FocusEvent<InputElement>) => {
      onFocusProp?.(event);
      if (event.defaultPrevented) return;

      setIsEditing(true);
      setPendingDigit(null);

      if (openOnFocus) store.setOpen(true, true);

      queueMicrotask(() => event.target.select());
    },
    [onFocusProp, openOnFocus, store],
  );

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<InputElement>) => {
      onKeyDownProp?.(event);
      if (event.defaultPrevented) return;

      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();

        const goToPrevious = event.key === "ArrowLeft";
        const inputGroup = inputRef.current?.closest(
          '[data-slot="time-picker-input-group"]',
        );

        if (inputGroup && inputRef.current) {
          const allInputs = Array.from(
            inputGroup.querySelectorAll('input[type="text"]'),
          ) as HTMLInputElement[];
          const currentIdx = allInputs.indexOf(inputRef.current);

          if (currentIdx !== -1) {
            const targetIdx = goToPrevious
              ? Math.max(0, currentIdx - 1)
              : Math.min(allInputs.length - 1, currentIdx + 1);

            const targetInput = allInputs[targetIdx];
            if (targetInput && targetInput !== inputRef.current) {
              targetInput.focus();
              targetInput.select();
            }
          }
        }
        return;
      }

      if (
        isReadOnly &&
        event.key !== "Tab" &&
        event.key !== "Enter" &&
        event.key !== "Escape"
      ) {
        return;
      }

      if (event.key === "Backspace" || event.key === "Delete") {
        const input = inputRef.current;
        if (
          input &&
          input.selectionStart === 0 &&
          input.selectionEnd === input.value.length
        ) {
          event.preventDefault();
          const placeholder = segment
            ? segmentPlaceholder[segment]
            : DEFAULT_SEGMENT_PLACEHOLDER;
          setEditValue(placeholder);
          setPendingDigit(null);

          if (timeValue) {
            const newTime = { ...timeValue };
            switch (segment) {
              case "hour":
                delete newTime.hour;
                break;
              case "minute":
                delete newTime.minute;
                break;
              case "second":
                delete newTime.second;
                break;
              case "period":
                delete newTime.period;
                break;
            }

            if (
              newTime.hour !== undefined ||
              newTime.minute !== undefined ||
              newTime.second !== undefined ||
              newTime.period !== undefined
            ) {
              const newValue = formatTimeValue(newTime, showSeconds);
              store.setValue(newValue);
            } else {
              store.setValue("");
            }
          } else {
            store.setValue("");
          }

          queueMicrotask(() => {
            inputRef.current?.select();
          });
          return;
        }
      }

      if (event.key === "Escape") {
        event.preventDefault();
        setEditValue(getSegmentValue());
        const trigger = store.state.open ? triggerRef.current : null;
        store.setOpen(false);
        trigger?.focus();
        if (document.activeElement === inputRef.current) {
          inputRef.current?.blur();
        }
        return;
      }

      if (event.key === "Tab") {
        const placeholder = segment
          ? segmentPlaceholder[segment]
          : DEFAULT_SEGMENT_PLACEHOLDER;
        if (
          segment !== "period" &&
          editValue &&
          editValue.length > 0 &&
          editValue !== placeholder
        ) {
          if (editValue.length === 2) {
            updateTimeValue(editValue, true);
          } else if (editValue.length === 1) {
            const numValue = Number.parseInt(editValue, 10);
            if (!Number.isNaN(numValue)) {
              const paddedValue = numValue.toString().padStart(2, "0");
              updateTimeValue(paddedValue, true);
            }
          }
        }

        const trigger = triggerRef.current;
        const input = inputRef.current;
        const inputGroup = input?.closest(
          '[data-slot="time-picker-input-group"]',
        );
        if (
          !event.shiftKey &&
          store.state.open &&
          trigger &&
          !trigger.disabled &&
          input &&
          inputGroup?.contains(trigger) &&
          input.compareDocumentPosition(trigger) &
            Node.DOCUMENT_POSITION_FOLLOWING &&
          Array.from(inputGroup.querySelectorAll('input[type="text"]')).at(
            -1,
          ) === input
        ) {
          // Base UI's guard before an open trigger sends a forward Tab back here.
          event.preventDefault();
          trigger.focus();
        }
        return;
      }

      if (segment === "period") {
        const key = event.key.toLowerCase();
        if (key === "a" || key === "p" || key === "1" || key === "2") {
          event.preventDefault();
          let newPeriod: Period;
          if (key === "a" || key === "1") {
            newPeriod = "AM";
          } else {
            newPeriod = "PM";
          }
          setEditValue(newPeriod);
          updateTimeValue(newPeriod, true);
          queueMicrotask(() => {
            inputRef.current?.select();
          });
        } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
          event.preventDefault();
          const newPeriod = segmentValue === "PM" ? "AM" : "PM";
          setEditValue(newPeriod);
          updateTimeValue(newPeriod, true);
          queueMicrotask(() => {
            inputRef.current?.select();
          });
        }
        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        const placeholder = segment
          ? segmentPlaceholder[segment]
          : DEFAULT_SEGMENT_PLACEHOLDER;
        if (editValue && editValue.length > 0 && editValue !== placeholder) {
          if (editValue.length === 2) {
            updateTimeValue(editValue, true);
          } else if (editValue.length === 1) {
            const numValue = Number.parseInt(editValue, 10);
            if (!Number.isNaN(numValue)) {
              const paddedValue = numValue.toString().padStart(2, "0");
              updateTimeValue(paddedValue, true);
            }
          }
        }
        queueMicrotask(() => {
          inputRef.current?.select();
        });
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        const placeholder = segment
          ? segmentPlaceholder[segment]
          : DEFAULT_SEGMENT_PLACEHOLDER;
        if (editValue === placeholder || editValue === "") {
          const defaultValue = segment === "hour" ? (is12Hour ? 12 : 0) : 0;
          const formattedValue = defaultValue.toString().padStart(2, "0");
          setEditValue(formattedValue);
          updateTimeValue(formattedValue, true);
          queueMicrotask(() => {
            inputRef.current?.select();
          });
          return;
        }
        const currentValue = Number.parseInt(editValue, 10);
        if (!Number.isNaN(currentValue)) {
          let newValue: number;
          switch (segment) {
            case "hour":
              if (is12Hour) {
                newValue = currentValue === 12 ? 1 : currentValue + 1;
              } else {
                newValue = currentValue === 23 ? 0 : currentValue + 1;
              }
              break;
            case "minute":
            case "second":
              newValue = currentValue === 59 ? 0 : currentValue + 1;
              break;
            default:
              return;
          }
          const formattedValue = newValue.toString().padStart(2, "0");
          setEditValue(formattedValue);
          updateTimeValue(formattedValue, true);
          queueMicrotask(() => {
            inputRef.current?.select();
          });
        }
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        const placeholder = segment
          ? segmentPlaceholder[segment]
          : DEFAULT_SEGMENT_PLACEHOLDER;
        if (editValue === placeholder || editValue === "") {
          const defaultValue = segment === "hour" ? (is12Hour ? 12 : 23) : 59;
          const formattedValue = defaultValue.toString().padStart(2, "0");
          setEditValue(formattedValue);
          updateTimeValue(formattedValue, true);
          queueMicrotask(() => {
            inputRef.current?.select();
          });
          return;
        }
        const currentValue = Number.parseInt(editValue, 10);
        if (!Number.isNaN(currentValue)) {
          let newValue: number;
          switch (segment) {
            case "hour":
              if (is12Hour) {
                newValue = currentValue === 1 ? 12 : currentValue - 1;
              } else {
                newValue = currentValue === 0 ? 23 : currentValue - 1;
              }
              break;
            case "minute":
            case "second":
              newValue = currentValue === 0 ? 59 : currentValue - 1;
              break;
            default:
              return;
          }
          const formattedValue = newValue.toString().padStart(2, "0");
          setEditValue(formattedValue);
          updateTimeValue(formattedValue, true);
          queueMicrotask(() => {
            inputRef.current?.select();
          });
        }
      }
    },
    [
      onKeyDownProp,
      isReadOnly,
      editValue,
      segmentValue,
      segment,
      is12Hour,
      getSegmentValue,
      updateTimeValue,
      showSeconds,
      timeValue,
      store,
      segmentPlaceholder,
      triggerRef,
    ],
  );

  const displayValue =
    isEditing && segment !== "period" ? editValue : segmentValue;

  const segmentWidth = segment
    ? `var(--time-picker-${segment}-input-width)`
    : "2ch";

  return (
    <input
      type="text"
      inputMode={segment === "period" ? "text" : "numeric"}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      translate="no"
      {...props}
      disabled={isDisabled}
      readOnly={isReadOnly}
      className={cn("cn-time-picker-input", className)}
      style={{ width: segmentWidth, ...style }}
      ref={composedRef}
      value={displayValue}
      onBlur={onBlur}
      onChange={onChange}
      onClick={onClick}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
    />
  );
}

function TimePickerTrigger({
  className,
  children,
  disabled: disabledProp,
  ref,
  ...props
}: ButtonProps) {
  const { triggerId, disabled, triggerRef } =
    useTimePickerContext(TRIGGER_NAME);

  const isDisabled = disabledProp || disabled;

  const composedRef = useMergedRefs(ref, triggerRef);

  return (
    <PopoverTrigger
      type="button"
      id={triggerId}
      aria-label={children ? undefined : "Open time picker"}
      data-slot="time-picker-trigger"
      disabled={isDisabled}
      ref={composedRef}
      {...props}
      className={cn("cn-time-picker-trigger", className)}
    >
      {children ?? (
        <IconPlaceholder
          lucide="Clock"
          tabler="IconClock"
          hugeicons="Clock01Icon"
          phosphor="ClockIcon"
          remixicon="RiTimeLine"
        />
      )}
    </PopoverTrigger>
  );
}

interface TimePickerGroupContextValue {
  getColumns: () => ColumnData[];
  onColumnRegister: (column: ColumnData) => void;
  onColumnUnregister: (id: string) => void;
}

const TimePickerGroupContext =
  React.createContext<TimePickerGroupContextValue | null>(null);

function useTimePickerGroupContext(consumerName: string) {
  const context = React.useContext(TimePickerGroupContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface TimePickerContentProps
  extends
    PopoverPrimitive.Popup.Props,
    Pick<
      PopoverPrimitive.Positioner.Props,
      "align" | "alignOffset" | "side" | "sideOffset"
    > {}

function TimePickerContent({
  side = "bottom",
  align = "start",
  sideOffset = 6,
  alignOffset = 0,
  className,
  initialFocus: initialFocusProp,
  ...props
}: TimePickerContentProps) {
  const store = useStoreContext(CONTENT_NAME);
  const { inputGroupRef, triggerRef } = useTimePickerContext(CONTENT_NAME);
  const columnsRef = React.useRef<Map<string, Omit<ColumnData, "id">>>(
    new Map(),
  );

  const onColumnRegister = React.useCallback((column: ColumnData) => {
    columnsRef.current.set(column.id, column);
  }, []);

  const onColumnUnregister = React.useCallback((id: string) => {
    columnsRef.current.delete(id);
  }, []);

  const getColumns = React.useCallback(() => {
    const columns = Array.from(columnsRef.current.entries())
      .map(([id, { ref, getSelectedItemRef, getItems }]) => ({
        id,
        ref,
        getSelectedItemRef,
        getItems,
      }))
      .filter((c) => c.ref.current !== null);
    return sortNodes(columns);
  }, []);

  const groupContextValue = React.useMemo<TimePickerGroupContextValue>(
    () => ({
      getColumns,
      onColumnRegister,
      onColumnUnregister,
    }),
    [getColumns, onColumnRegister, onColumnUnregister],
  );

  const onInitialFocus = React.useCallback(
    (openType: "mouse" | "touch" | "pen" | "keyboard" | "") => {
      if (typeof initialFocusProp === "function") {
        const resolved = initialFocusProp(openType);
        if (resolved !== undefined) return resolved;
      }

      const { openedViaFocus } = store.state;

      if (openedViaFocus) {
        store.set("openedViaFocus", false);
        return false;
      }

      const columns = getColumns();
      const firstColumn = columns[0];

      if (!firstColumn) return false;

      const items = firstColumn.getItems();
      const selectedItem = items.find((item) => item.selected);

      const candidateRefs = selectedItem
        ? [selectedItem.ref, ...items.map((item) => item.ref)]
        : items.map((item) => item.ref);

      focusFirst(candidateRefs, false);
      return false;
    },
    [getColumns, initialFocusProp, store],
  );

  const resolvedInitialFocus =
    typeof initialFocusProp === "boolean" ||
    (initialFocusProp !== undefined && typeof initialFocusProp !== "function")
      ? initialFocusProp
      : onInitialFocus;

  return (
    <TimePickerGroupContext.Provider value={groupContextValue}>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner
          anchor={inputGroupRef}
          align={align}
          alignOffset={alignOffset}
          side={side}
          sideOffset={sideOffset}
          className="cn-time-picker-content"
        >
          <PopoverPrimitive.Popup
            data-slot="time-picker-content"
            initialFocus={resolvedInitialFocus}
            finalFocus={(closeType) =>
              closeType === "keyboard" ? (triggerRef.current ?? true) : false
            }
            {...props}
            className={cn(
              "cn-time-picker-content-2 cn-menu-target cn-menu-translucent",
              className,
            )}
          />
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </TimePickerGroupContext.Provider>
  );
}

interface TimePickerColumnContextValue {
  getItems: () => ItemData[];
  onItemRegister: (
    value: number | string,
    ref: React.RefObject<ColumnItemElement | null>,
    selected: boolean,
  ) => void;
  onItemUnregister: (value: number | string) => void;
}

const TimePickerColumnContext =
  React.createContext<TimePickerColumnContextValue | null>(null);

function useTimePickerColumnContext(consumerName: string) {
  const context = React.useContext(TimePickerColumnContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within a column`);
  }
  return context;
}

interface TimePickerColumnProps extends DivProps {}

function TimePickerColumn({
  render,
  children,
  className,
  ref,
  ...props
}: TimePickerColumnProps) {
  const columnId = React.useId();
  const columnRef = React.useRef<ColumnElement | null>(null);
  const composedRef = useMergedRefs(ref, columnRef);

  const itemsRef = React.useRef<
    Map<
      number | string,
      {
        ref: React.RefObject<ColumnItemElement | null>;
        selected: boolean;
      }
    >
  >(new Map());

  const groupContext = useTimePickerGroupContext(COLUMN_NAME);

  const onItemRegister = React.useCallback(
    (
      value: number | string,
      ref: React.RefObject<HTMLButtonElement | null>,
      selected: boolean,
    ) => {
      itemsRef.current.set(value, { ref, selected });
    },
    [],
  );

  const onItemUnregister = React.useCallback((value: number | string) => {
    itemsRef.current.delete(value);
  }, []);

  const getItems = React.useCallback(() => {
    const items = Array.from(itemsRef.current.entries())
      .map(([value, { ref, selected }]) => ({
        value,
        ref,
        selected,
      }))
      .filter((item) => item.ref.current);
    return sortNodes(items);
  }, []);

  const getSelectedItemRef = React.useCallback(() => {
    const items = getItems();
    return items.find((item) => item.selected)?.ref ?? null;
  }, [getItems]);

  useIsoLayoutEffect(() => {
    groupContext.onColumnRegister({
      id: columnId,
      ref: columnRef,
      getSelectedItemRef,
      getItems,
    });
    return () => groupContext.onColumnUnregister(columnId);
  }, [groupContext, columnId, getSelectedItemRef, getItems]);

  const columnContextValue = React.useMemo<TimePickerColumnContextValue>(
    () => ({
      getItems,
      onItemRegister,
      onItemUnregister,
    }),
    [getItems, onItemRegister, onItemUnregister],
  );

  const element = useRender({
    defaultTagName: "div",
    ref: composedRef,
    props: mergeProps<"div">(
      {
        className: cn("cn-time-picker-column", className),
        children,
      },
      props,
    ),
    render,
    state: {
      slot: "time-picker-column",
    },
  });

  return (
    <TimePickerColumnContext.Provider value={columnContextValue}>
      {element}
    </TimePickerColumnContext.Provider>
  );
}

interface TimePickerColumnItemProps extends ButtonProps {
  value: number | string;
  selected?: boolean;
  format?: SegmentFormat;
}

function TimePickerColumnItem({
  value,
  selected = false,
  format = "numeric",
  className,
  ref,
  onClick: onClickProp,
  onKeyDown: onKeyDownProp,
  ...props
}: TimePickerColumnItemProps) {
  const itemRef = React.useRef<ColumnItemElement | null>(null);
  const composedRef = useMergedRefs(ref, itemRef);
  const columnContext = useTimePickerColumnContext(COLUMN_ITEM_NAME);
  const groupContext = useTimePickerGroupContext(COLUMN_ITEM_NAME);
  const { inputGroupRef, triggerRef } = useTimePickerContext(COLUMN_ITEM_NAME);
  const store = useStoreContext(COLUMN_ITEM_NAME);

  useIsoLayoutEffect(() => {
    columnContext.onItemRegister(value, itemRef, selected);
    return () => columnContext.onItemUnregister(value);
  }, [columnContext, value, selected]);

  useIsoLayoutEffect(() => {
    if (selected && itemRef.current) {
      itemRef.current.scrollIntoView({ block: "nearest" });
    }
  }, [selected]);

  const onClick = React.useCallback(
    (event: React.MouseEvent<ColumnItemElement>) => {
      onClickProp?.(event);
      if (event.defaultPrevented) return;

      itemRef.current?.focus();
    },
    [onClickProp],
  );

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<ColumnItemElement>) => {
      onKeyDownProp?.(event);
      if (event.defaultPrevented) return;

      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        const items = columnContext.getItems().sort((a, b) => {
          if (typeof a.value === "number" && typeof b.value === "number") {
            return a.value - b.value;
          }
          return 0;
        });
        const currentIndex = items.findIndex((item) => item.value === value);

        let nextIndex: number;
        if (event.key === "ArrowUp") {
          nextIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
        } else {
          nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
        }

        const nextItem = items[nextIndex];
        nextItem?.ref.current?.focus();
        nextItem?.ref.current?.click();
      } else if (
        (event.key === "Tab" ||
          event.key === "ArrowLeft" ||
          event.key === "ArrowRight") &&
        groupContext
      ) {
        if (event.key === "Tab") {
          const columns = groupContext.getColumns();
          const columnIndex = columns.findIndex(
            (c) => c.ref.current?.contains(itemRef.current) ?? false,
          );
          const isLeaving =
            columnIndex !== -1 &&
            (event.shiftKey
              ? columnIndex === 0
              : columnIndex === columns.length - 1);
          if (isLeaving) {
            event.preventDefault();
            // The popup renders at the end of the body, so the browser's Tab would leave the page.
            const target = event.shiftKey
              ? triggerRef.current
              : getTabbableAfter(inputGroupRef.current);
            target?.focus();
            if (!event.shiftKey) store.setOpen(false);
            return;
          }
        }

        event.preventDefault();

        queueMicrotask(() => {
          const columns = groupContext.getColumns();

          if (columns.length === 0) return;

          const currentColumnIndex = columns.findIndex(
            (c) => c.ref.current?.contains(itemRef.current) ?? false,
          );

          if (currentColumnIndex === -1) return;

          const goToPrevious =
            event.key === "ArrowLeft" ||
            (event.key === "Tab" && event.shiftKey);

          const nextColumnIndex = goToPrevious
            ? currentColumnIndex > 0
              ? currentColumnIndex - 1
              : columns.length - 1
            : currentColumnIndex < columns.length - 1
              ? currentColumnIndex + 1
              : 0;

          const nextColumn = columns[nextColumnIndex];
          if (nextColumn?.ref.current) {
            const items = nextColumn.getItems();
            const selectedItem = items.find((item) => item.selected);

            const candidateRefs = selectedItem
              ? [selectedItem.ref, ...items.map((item) => item.ref)]
              : items.map((item) => item.ref);

            focusFirst(candidateRefs, false);
          }
        });
      }
    },
    [
      onKeyDownProp,
      columnContext,
      groupContext,
      value,
      inputGroupRef,
      triggerRef,
      store,
    ],
  );

  const formattedValue =
    typeof value === "number" && format === "2-digit"
      ? value.toString().padStart(2, "0")
      : value.toString();

  return (
    <button
      type="button"
      {...props}
      ref={composedRef}
      data-selected={selected ? "" : undefined}
      className={cn("cn-time-picker-column-item", className)}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      {formattedValue}
    </button>
  );
}

interface TimePickerHourProps extends DivProps {
  format?: SegmentFormat;
}

function TimePickerHour({
  render,
  format = "numeric",
  className,
  ...props
}: TimePickerHourProps) {
  const { is12Hour, hourStep, showSeconds } = useTimePickerContext(HOUR_NAME);
  const store = useStoreContext(HOUR_NAME);

  const value = useStore(store, selectors.shownValue);
  const timeValue = parseTimeString(value);

  const hours = Array.from(
    {
      length: is12Hour ? Math.ceil(12 / hourStep) : Math.ceil(24 / hourStep),
    },
    (_, i) => {
      if (is12Hour) {
        const hour = (i * hourStep) % 12;
        return hour === 0 ? 12 : hour;
      }
      return i * hourStep;
    },
  );

  const onHourSelect = React.useCallback(
    (displayHour: number) => {
      const now = new Date();
      const currentTime = timeValue ?? {};

      let hour24 = displayHour;
      if (is12Hour) {
        let currentPeriod: Period;
        if (timeValue?.period !== undefined) {
          currentPeriod = timeValue.period;
        } else if (timeValue?.hour !== undefined) {
          currentPeriod = to12Hour(timeValue.hour).period;
        } else {
          currentPeriod = to12Hour(now.getHours()).period;
        }
        hour24 = to24Hour(displayHour, currentPeriod);
      }

      const newTime = { ...currentTime, hour: hour24 };
      if (timeValue && timeValue.period !== undefined) {
        newTime.period = timeValue.period;
      }

      if (newTime.minute === undefined) {
        newTime.minute = now.getMinutes();
      }

      if (showSeconds && newTime.second === undefined) {
        newTime.second = now.getSeconds();
      }

      const newValue = formatTimeValue(newTime, showSeconds);
      store.setValue(newValue);
    },
    [timeValue, showSeconds, is12Hour, store],
  );

  const [now] = React.useState(() => new Date());
  const referenceHour = timeValue?.hour ?? now.getHours();
  const displayHour = is12Hour ? to12Hour(referenceHour).hour : referenceHour;

  const hoursContent = hours.map((hour) => (
    <TimePickerColumnItem
      key={hour}
      value={hour}
      selected={displayHour === hour}
      format={format}
      onClick={() => onHourSelect(hour)}
    />
  ));

  return (
    <TimePickerColumn
      render={render}
      data-slot="time-picker-hour"
      {...props}
      className={cn("cn-time-picker-hour-2", className)}
    >
      {hoursContent}
    </TimePickerColumn>
  );
}

interface TimePickerMinuteProps extends DivProps {
  format?: SegmentFormat;
}

function TimePickerMinute({
  render,
  format = "2-digit",
  className,
  ...props
}: TimePickerMinuteProps) {
  const { minuteStep, showSeconds } = useTimePickerContext(MINUTE_NAME);
  const store = useStoreContext(MINUTE_NAME);

  const value = useStore(store, selectors.shownValue);
  const timeValue = parseTimeString(value);

  const minutes = Array.from(
    { length: Math.ceil(60 / minuteStep) },
    (_, i) => i * minuteStep,
  );

  const onMinuteSelect = React.useCallback(
    (minute: number) => {
      const now = new Date();
      const currentTime = timeValue ?? {};
      const newTime = { ...currentTime, minute };

      if (newTime.hour === undefined) {
        newTime.hour = now.getHours();
      }

      if (showSeconds && newTime.second === undefined) {
        newTime.second = now.getSeconds();
      }

      const newValue = formatTimeValue(newTime, showSeconds);
      store.setValue(newValue);
    },
    [timeValue, showSeconds, store],
  );

  const [now] = React.useState(() => new Date());
  const referenceMinute = timeValue?.minute ?? now.getMinutes();

  const minutesContent = minutes.map((minute) => (
    <TimePickerColumnItem
      key={minute}
      value={minute}
      selected={referenceMinute === minute}
      format={format}
      onClick={() => onMinuteSelect(minute)}
    />
  ));

  return (
    <TimePickerColumn
      render={render}
      data-slot="time-picker-minute"
      {...props}
      className={cn("cn-time-picker-minute-2", className)}
    >
      {minutesContent}
    </TimePickerColumn>
  );
}

interface TimePickerSecondProps extends DivProps {
  format?: SegmentFormat;
}

function TimePickerSecond({
  render,
  format = "2-digit",
  className,
  ...props
}: TimePickerSecondProps) {
  const { secondStep } = useTimePickerContext(SECOND_NAME);
  const store = useStoreContext(SECOND_NAME);

  const value = useStore(store, selectors.shownValue);
  const timeValue = parseTimeString(value);

  const seconds = Array.from(
    { length: Math.ceil(60 / secondStep) },
    (_, i) => i * secondStep,
  );

  const onSecondSelect = React.useCallback(
    (second: number) => {
      const now = new Date();
      const currentTime = timeValue ?? {};
      const newTime = { ...currentTime, second };

      if (newTime.hour === undefined) {
        newTime.hour = now.getHours();
      }

      if (newTime.minute === undefined) {
        newTime.minute = now.getMinutes();
      }

      const newValue = formatTimeValue(newTime, true);
      store.setValue(newValue);
    },
    [timeValue, store],
  );

  const [now] = React.useState(() => new Date());
  const referenceSecond = timeValue?.second ?? now.getSeconds();

  const secondsContent = seconds.map((second) => (
    <TimePickerColumnItem
      key={second}
      value={second}
      selected={referenceSecond === second}
      format={format}
      onClick={() => onSecondSelect(second)}
    />
  ));

  return (
    <TimePickerColumn
      render={render}
      data-slot="time-picker-second"
      {...props}
      className={cn("cn-time-picker-second-2", className)}
    >
      {secondsContent}
    </TimePickerColumn>
  );
}

function TimePickerPeriod({ render, className, ...props }: DivProps) {
  const { is12Hour, showSeconds } = useTimePickerContext(PERIOD_NAME);
  const store = useStoreContext(PERIOD_NAME);

  const value = useStore(store, selectors.shownValue);
  const timeValue = parseTimeString(value);

  const onPeriodToggle = React.useCallback(
    (period: Period) => {
      const now = new Date();
      const currentTime = timeValue ?? {};

      const currentHour =
        currentTime.hour !== undefined ? currentTime.hour : now.getHours();
      const currentDisplay = to12Hour(currentHour);
      const new24Hour = to24Hour(currentDisplay.hour, period);

      const newTime = { ...currentTime, hour: new24Hour };

      if (newTime.minute === undefined) {
        newTime.minute = now.getMinutes();
      }

      if (showSeconds && newTime.second === undefined) {
        newTime.second = now.getSeconds();
      }

      const newValue = formatTimeValue(newTime, showSeconds);
      store.setValue(newValue);
    },
    [timeValue, showSeconds, store],
  );

  const [now] = React.useState(() => new Date());
  const referenceHour = timeValue?.hour ?? now.getHours();
  const currentPeriod = to12Hour(referenceHour).period;

  const periodsContent = PERIODS.map((period) => (
    <TimePickerColumnItem
      key={period}
      value={period}
      selected={currentPeriod === period}
      onClick={() => onPeriodToggle(period)}
    />
  ));

  if (!is12Hour) return null;

  return (
    <TimePickerColumn
      render={render}
      data-slot="time-picker-period"
      {...props}
      className={cn("cn-time-picker-period-2", className)}
    >
      {periodsContent}
    </TimePickerColumn>
  );
}

interface TimePickerSeparatorProps
  extends React.ComponentProps<"span">, useRender.ComponentProps<"span"> {}

function TimePickerSeparator({
  render,
  children,
  ...props
}: TimePickerSeparatorProps) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        "aria-hidden": "true",
        children: children ?? ":",
      },
      props,
    ),
    render,
    state: {
      slot: "time-picker-separator",
    },
  });
}

function TimePickerClear({
  render,
  className,
  children,
  disabled: disabledProp,
  onClick: onClickProp,
  ...props
}: ButtonProps) {
  const { disabled, readOnly } = useTimePickerContext(CLEAR_NAME);
  const store = useStoreContext(CLEAR_NAME);

  const isDisabled = disabledProp || disabled;

  const onClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      onClickProp?.(event);
      if (event.defaultPrevented) return;

      event.preventDefault();
      if (disabled || readOnly) return;
      store.setValue("");
    },
    [onClickProp, disabled, readOnly, store],
  );

  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        type: "button",
        disabled: isDisabled,
        className: cn("cn-time-picker-clear", className),
        onClick,
        children: children ?? "Clear",
      },
      props,
    ),
    render,
    state: {
      slot: "time-picker-clear",
    },
  });
}

export {
  TimePicker,
  TimePickerClear,
  TimePickerContent,
  TimePickerHour,
  TimePickerInput,
  TimePickerInputGroup,
  TimePickerLabel,
  TimePickerMinute,
  TimePickerPeriod,
  type TimePickerProps,
  TimePickerSecond,
  TimePickerSeparator,
  TimePickerTrigger,
  useTimePicker,
};
