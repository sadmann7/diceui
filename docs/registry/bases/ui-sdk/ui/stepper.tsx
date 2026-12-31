"use client";

import { NOOP } from "@base-ui/utils/empty";
import { ownerDocument } from "@base-ui/utils/owner";
import { activeElement } from "@base-ui/utils/shadowDom";
import { ReactStore, useStore } from "@base-ui/utils/store";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useValueAsRef } from "@base-ui/utils/useValueAsRef";
import { isRTL } from "@ui-sdk/core";
import {
  mergeProps,
  renderElement,
  type RenderProp,
} from "@ui-sdk/react/primitive";
import { cn } from "cn";
import * as React from "react";

import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const ROOT_NAME = "Stepper";
const LIST_NAME = "StepperList";
const ITEM_NAME = "StepperItem";
const TRIGGER_NAME = "StepperTrigger";
const INDICATOR_NAME = "StepperIndicator";
const SEPARATOR_NAME = "StepperSeparator";
const TITLE_NAME = "StepperTitle";
const DESCRIPTION_NAME = "StepperDescription";
const CONTENT_NAME = "StepperContent";
const PREV_NAME = "StepperPrev";
const NEXT_NAME = "StepperNext";

const ENTRY_FOCUS = "stepperFocusGroup.onEntryFocus";
const EVENT_OPTIONS = { bubbles: false, cancelable: true };
const ARROW_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

type Direction = "ltr" | "rtl";
type Orientation = "horizontal" | "vertical";
type NavigationDirection = "next" | "prev";
type ActivationMode = "automatic" | "manual";
type DataState = "inactive" | "active" | "completed";

interface DivProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
}
interface ButtonProps extends React.ComponentProps<"button"> {
  render?: RenderProp;
}

type ListElement = HTMLDivElement;
type TriggerElement = HTMLButtonElement;

function getId(
  id: string,
  variant: "trigger" | "content" | "title" | "description",
  value: string,
) {
  return `${id}-${variant}-${value}`;
}

type FocusIntent = "first" | "last" | "prev" | "next";

const MAP_KEY_TO_FOCUS_INTENT: Record<string, FocusIntent> = {
  ArrowLeft: "prev",
  ArrowUp: "prev",
  ArrowRight: "next",
  ArrowDown: "next",
  PageUp: "first",
  Home: "first",
  PageDown: "last",
  End: "last",
};

function getDirectionAwareKey(key: string, element: Element) {
  if (!isRTL(element)) return key;
  return key === "ArrowLeft"
    ? "ArrowRight"
    : key === "ArrowRight"
      ? "ArrowLeft"
      : key;
}

function getFocusIntent(
  event: React.KeyboardEvent<TriggerElement>,
  orientation?: Orientation,
) {
  const key = getDirectionAwareKey(event.key, event.currentTarget);
  if (orientation === "horizontal" && ["ArrowUp", "ArrowDown"].includes(key))
    return undefined;
  if (orientation === "vertical" && ["ArrowLeft", "ArrowRight"].includes(key))
    return undefined;
  return MAP_KEY_TO_FOCUS_INTENT[key];
}

function focusFirst(
  candidates: React.RefObject<TriggerElement | null>[],
  preventScroll = false,
) {
  const doc = ownerDocument(candidates[0]?.current ?? null);
  const PREVIOUSLY_FOCUSED_ELEMENT = activeElement(doc);
  for (const candidateRef of candidates) {
    const candidate = candidateRef.current;
    if (!candidate) continue;
    if (candidate === PREVIOUSLY_FOCUSED_ELEMENT) return;
    candidate.focus({ preventScroll });
    if (activeElement(doc) !== PREVIOUSLY_FOCUSED_ELEMENT) return;
  }
}

function wrapArray<T>(array: T[], startIndex: number) {
  return array.map<T>(
    (_, index) => array[(startIndex + index) % array.length] as T,
  );
}

function getDataState(
  value: string | undefined,
  itemValue: string,
  stepState: StepState | undefined,
  steps: Map<string, StepState>,
  variant: "item" | "separator" = "item",
): DataState {
  const stepKeys = Array.from(steps.keys());
  const currentIndex = stepKeys.indexOf(itemValue);

  if (stepState?.completed) return "completed";

  if (value === itemValue) {
    return variant === "separator" ? "inactive" : "active";
  }

  if (value) {
    const activeIndex = stepKeys.indexOf(value);

    if (activeIndex > currentIndex) return "completed";
  }

  return "inactive";
}

interface StepState {
  value: string;
  completed: boolean;
  disabled: boolean;
}

interface StoreState {
  steps: Map<string, StepState>;
  value: string;
  hasValidate: boolean;
}

interface StepperState {
  steps: Map<string, StepState>;
  value: string;
}

interface StepperStoreContext {
  isValueControlled: boolean;
  onValueChange: (value: string) => void;
  onValueComplete: (value: string, completed: boolean) => void;
  onValueAdd: (value: string) => void;
  onValueRemove: (value: string) => void;
  onValidate?: (
    value: string,
    direction: NavigationDirection,
  ) => boolean | Promise<boolean>;
}

const selectors = {
  value: (state: StoreState) => state.value,
  steps: (state: StoreState) => state.steps,
  step: (state: StoreState, value: string) => state.steps.get(value),
};

const stepperStateCache = new WeakMap<StoreState, StepperState>();

function getStepperState(state: StoreState) {
  let stepperState = stepperStateCache.get(state);
  if (!stepperState) {
    stepperState = { steps: state.steps, value: state.value };
    stepperStateCache.set(state, stepperState);
  }
  return stepperState;
}

type StepperStore = ReturnType<typeof createStepperStore>;

function createStepperStore(state: StoreState) {
  const store = new ReactStore<
    StoreState,
    StepperStoreContext,
    typeof selectors
  >(
    state,
    {
      isValueControlled: false,
      onValueChange: NOOP,
      onValueComplete: NOOP,
      onValueAdd: NOOP,
      onValueRemove: NOOP,
    },
    selectors,
  );

  function setContext(context: Partial<StepperStoreContext>) {
    Object.assign(store.context, context);
  }

  function setValue(value: string) {
    if (Object.is(store.state.value, value)) return;
    store.context.onValueChange(value);
    if (!store.context.isValueControlled) store.set("value", value);
  }

  async function setValueWithValidation(
    value: string,
    direction: NavigationDirection,
  ) {
    if (!store.state.hasValidate) {
      setValue(value);
      return true;
    }

    try {
      const isValid = await store.context.onValidate?.(value, direction);
      if (isValid) setValue(value);
      return isValid;
    } catch {
      return false;
    }
  }

  function addStep(value: string, completed: boolean, disabled: boolean) {
    const steps = new Map(store.state.steps);
    steps.set(value, { value, completed, disabled });
    store.set("steps", steps);
    store.context.onValueAdd(value);
  }

  function removeStep(value: string) {
    const steps = new Map(store.state.steps);
    steps.delete(value);
    store.set("steps", steps);
    store.context.onValueRemove(value);
  }

  function setStep(value: string, completed: boolean, disabled: boolean) {
    const step = store.state.steps.get(value);
    if (!step) return;
    if (step.completed === completed && step.disabled === disabled) return;

    const steps = new Map(store.state.steps);
    steps.set(value, { ...step, completed, disabled });
    store.set("steps", steps);

    if (completed !== step.completed) {
      store.context.onValueComplete(value, completed);
    }
  }

  return Object.assign(store, {
    setContext,
    setValue,
    setValueWithValidation,
    addStep,
    removeStep,
    setStep,
  });
}

const StoreContext = React.createContext<StepperStore | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function useStepper<T>(selector: (state: StepperState) => T): T {
  const store = useStoreContext("useStepper");
  return useStore(store, (state: StoreState) =>
    selector(getStepperState(state)),
  );
}

interface ItemData {
  id: string;
  ref: React.RefObject<TriggerElement | null>;
  value: string;
  active: boolean;
  disabled: boolean;
}

interface StepperContextValue {
  rootId: string;
  dir?: Direction;
  orientation: Orientation;
  activationMode: ActivationMode;
  disabled: boolean;
  nonInteractive: boolean;
  loop: boolean;
}

const StepperContext = React.createContext<StepperContextValue | null>(null);

function useStepperContext(consumerName: string) {
  const context = React.useContext(StepperContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface StepperProps extends DivProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onValueComplete?: (value: string, completed: boolean) => void;
  onValueAdd?: (value: string) => void;
  onValueRemove?: (value: string) => void;
  onValidate?: (
    value: string,
    direction: NavigationDirection,
  ) => boolean | Promise<boolean>;
  activationMode?: ActivationMode;
  dir?: Direction;
  orientation?: Orientation;
  disabled?: boolean;
  loop?: boolean;
  nonInteractive?: boolean;
}

function Stepper({
  value,
  defaultValue,
  onValueChange,
  onValueComplete,
  onValueAdd,
  onValueRemove,
  onValidate,
  dir: dirProp,
  orientation = "horizontal",
  activationMode = "automatic",
  render,
  disabled = false,
  nonInteractive = false,
  loop = false,
  className,
  id,
  ...props
}: StepperProps) {
  const storeContext: StepperStoreContext = {
    isValueControlled: value !== undefined,
    onValueChange: onValueChange ?? NOOP,
    onValueComplete: onValueComplete ?? NOOP,
    onValueAdd: onValueAdd ?? NOOP,
    onValueRemove: onValueRemove ?? NOOP,
    onValidate,
  };

  const [store] = React.useState(() => {
    const store = createStepperStore({
      steps: new Map(),
      value: value ?? defaultValue ?? "",
      hasValidate: onValidate !== undefined,
    });
    store.setContext(storeContext);
    return store;
  });

  useIsoLayoutEffect(() => {
    store.setContext(storeContext);
  });

  useIsoLayoutEffect(() => {
    if (value === undefined) return;
    store.set("value", value);
  }, [store, value]);

  const hasValidate = onValidate !== undefined;

  useIsoLayoutEffect(() => {
    store.update({ hasValidate });
  }, [store, hasValidate]);

  const dir = dirProp;

  const instanceId = React.useId();
  const rootId = id ?? instanceId;

  const contextValue = React.useMemo<StepperContextValue>(
    () => ({
      rootId,
      dir,
      orientation,
      activationMode,
      disabled,
      nonInteractive,
      loop,
    }),
    [rootId, dir, orientation, activationMode, disabled, nonInteractive, loop],
  );

  const element = renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "stepper",
        "data-disabled": disabled ? "" : undefined,
        "data-orientation": orientation,
        id: rootId,
        dir,
        className: cn(
          "cn-stepper",
          orientation === "horizontal" ? "w-full flex-col" : "flex-row",
          className,
        ),
      },
      props,
    ),
    render,
  );

  return (
    <StoreContext.Provider value={store}>
      <StepperContext.Provider value={contextValue}>
        {element}
      </StepperContext.Provider>
    </StoreContext.Provider>
  );
}

interface FocusContextValue {
  tabStopId: string | null;
  onItemFocus: (tabStopId: string) => void;
  onItemShiftTab: () => void;
  onFocusableItemAdd: () => void;
  onFocusableItemRemove: () => void;
  onItemRegister: (item: ItemData) => void;
  onItemUnregister: (id: string) => void;
  getItems: () => ItemData[];
}

const FocusContext = React.createContext<FocusContextValue | null>(null);

function useFocusContext(consumerName: string) {
  const context = React.useContext(FocusContext);
  if (!context) {
    throw new Error(
      `\`${consumerName}\` must be used within \`FocusProvider\``,
    );
  }
  return context;
}

function StepperList({
  render,
  onBlur: onBlurProp,
  onFocus: onFocusProp,
  onMouseDown: onMouseDownProp,
  className,
  children,
  ref,
  ...props
}: DivProps) {
  const context = useStepperContext(LIST_NAME);
  const store = useStoreContext(LIST_NAME);
  const orientation = context.orientation;
  const currentValue = useStore(store, selectors.value);

  const propsRef = useValueAsRef({
    onBlur: onBlurProp,
    onFocus: onFocusProp,
    onMouseDown: onMouseDownProp,
  });

  const [tabStopId, setTabStopId] = React.useState<string | null>(null);
  const [isTabbingBackOut, setIsTabbingBackOut] = React.useState(false);
  const [focusableItemCount, setFocusableItemCount] = React.useState(0);
  const isClickFocusRef = React.useRef(false);
  const itemsRef = React.useRef<Map<string, ItemData>>(new Map());
  const listRef = React.useRef<ListElement>(null);
  const composedRef = useMergedRefs(ref, listRef);

  const onItemFocus = React.useCallback((tabStopId: string) => {
    setTabStopId(tabStopId);
  }, []);

  const onItemShiftTab = React.useCallback(() => {
    setIsTabbingBackOut(true);
  }, []);

  const onFocusableItemAdd = React.useCallback(() => {
    setFocusableItemCount((prevCount) => prevCount + 1);
  }, []);

  const onFocusableItemRemove = React.useCallback(() => {
    setFocusableItemCount((prevCount) => prevCount - 1);
  }, []);

  const onItemRegister = React.useCallback((item: ItemData) => {
    itemsRef.current.set(item.id, item);
  }, []);

  const onItemUnregister = React.useCallback((id: string) => {
    itemsRef.current.delete(id);
  }, []);

  const getItems = React.useCallback(() => {
    return Array.from(itemsRef.current.values())
      .filter((item) => item.ref.current)
      .sort((a, b) => {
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
  }, []);

  const onBlur = React.useCallback(
    (event: React.FocusEvent<ListElement>) => {
      propsRef.current.onBlur?.(event);
      if (event.defaultPrevented) return;

      setIsTabbingBackOut(false);
    },
    [propsRef],
  );

  const onFocus = React.useCallback(
    (event: React.FocusEvent<ListElement>) => {
      propsRef.current.onFocus?.(event);
      if (event.defaultPrevented) return;

      const isKeyboardFocus = !isClickFocusRef.current;
      if (
        event.target === event.currentTarget &&
        isKeyboardFocus &&
        !isTabbingBackOut
      ) {
        const entryFocusEvent = new CustomEvent(ENTRY_FOCUS, EVENT_OPTIONS);
        event.currentTarget.dispatchEvent(entryFocusEvent);

        if (!entryFocusEvent.defaultPrevented) {
          const items = Array.from(itemsRef.current.values()).filter(
            (item) => !item.disabled,
          );
          const selectedItem = currentValue
            ? items.find((item) => item.value === currentValue)
            : undefined;
          const activeItem = items.find((item) => item.active);
          const currentItem = items.find((item) => item.id === tabStopId);

          const candidateItems = [
            selectedItem,
            activeItem,
            currentItem,
            ...items,
          ].filter(Boolean) as ItemData[];
          const candidateRefs = candidateItems.map((item) => item.ref);
          focusFirst(candidateRefs, false);
        }
      }
      isClickFocusRef.current = false;
    },
    [propsRef, isTabbingBackOut, currentValue, tabStopId],
  );

  const onMouseDown = React.useCallback(
    (event: React.MouseEvent<ListElement>) => {
      propsRef.current.onMouseDown?.(event);

      if (event.defaultPrevented) return;

      isClickFocusRef.current = true;
    },
    [propsRef],
  );

  const focusContextValue = React.useMemo<FocusContextValue>(
    () => ({
      tabStopId,
      onItemFocus,
      onItemShiftTab,
      onFocusableItemAdd,
      onFocusableItemRemove,
      onItemRegister,
      onItemUnregister,
      getItems,
    }),
    [
      tabStopId,
      onItemFocus,
      onItemShiftTab,
      onFocusableItemAdd,
      onFocusableItemRemove,
      onItemRegister,
      onItemUnregister,
      getItems,
    ],
  );

  const element = renderElement(
    "div",
    // oxlint-disable-next-line react/refs -- renderElement attaches the ref without reading it.
    {
      ...mergeProps(
        {
          "data-slot": "stepper-list",
          "data-orientation": orientation,
          ref: composedRef,
          role: "tablist",
          "aria-orientation": orientation,
          dir: context.dir,
          tabIndex: isTabbingBackOut || focusableItemCount === 0 ? -1 : 0,
          className: cn(
            "cn-stepper-list",
            orientation === "horizontal"
              ? "flex-row items-center"
              : "flex-col items-start",
            className,
          ),
          children,
        },
        props,
      ),
      onBlur,
      onFocus,
      onMouseDown,
    },
    render,
  );

  return (
    <FocusContext.Provider value={focusContextValue}>
      {element}
    </FocusContext.Provider>
  );
}

interface StepperItemContextValue {
  value: string;
  stepState: StepState | undefined;
}

const StepperItemContext = React.createContext<StepperItemContextValue | null>(
  null,
);

function useStepperItemContext(consumerName: string) {
  const context = React.useContext(StepperItemContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ITEM_NAME}\``);
  }
  return context;
}

interface StepperItemProps extends DivProps {
  value: string;
  completed?: boolean;
  disabled?: boolean;
}

function StepperItem({
  value: itemValue,
  completed = false,
  disabled = false,
  render,
  className,
  children,
  ref,
  ...props
}: StepperItemProps) {
  const context = useStepperContext(ITEM_NAME);
  const store = useStoreContext(ITEM_NAME);
  const orientation = context.orientation;
  const value = useStore(store, selectors.value);

  const stepRef = useValueAsRef({ completed, disabled });

  useIsoLayoutEffect(() => {
    store.addStep(
      itemValue,
      stepRef.current.completed,
      stepRef.current.disabled,
    );

    return () => {
      store.removeStep(itemValue);
    };
  }, [itemValue, stepRef, store]);

  useIsoLayoutEffect(() => {
    store.setStep(itemValue, completed, disabled);
  }, [itemValue, completed, disabled, store]);

  const stepState = useStore(store, selectors.step, itemValue);
  const steps = useStore(store, selectors.steps);
  const dataState = getDataState(value, itemValue, stepState, steps);

  const itemContextValue = React.useMemo<StepperItemContextValue>(
    () => ({
      value: itemValue,
      stepState,
    }),
    [itemValue, stepState],
  );

  const element = renderElement(
    "div",
    mergeProps(
      // oxlint-disable-next-line react/refs -- renderElement attaches the ref without reading it.
      {
        "data-slot": "stepper-item",
        "data-disabled": stepState?.disabled ? "" : undefined,
        "data-orientation": orientation,
        "data-state": dataState,
        ref,
        dir: context.dir,
        className: cn(
          "cn-stepper-item",
          orientation === "horizontal" ? "flex-row" : "flex-col",
          className,
        ),
        children,
      },
      props,
    ),
    render,
  );

  return (
    <StepperItemContext.Provider value={itemContextValue}>
      {element}
    </StepperItemContext.Provider>
  );
}

function StepperTrigger({
  render,
  onClick: onClickProp,
  onFocus: onFocusProp,
  onKeyDown: onKeyDownProp,
  onMouseDown: onMouseDownProp,
  disabled,
  className,
  ref,
  ...props
}: ButtonProps) {
  const context = useStepperContext(TRIGGER_NAME);
  const itemContext = useStepperItemContext(TRIGGER_NAME);
  const itemValue = itemContext.value;

  const store = useStoreContext(TRIGGER_NAME);
  const focusContext = useFocusContext(TRIGGER_NAME);
  const value = useStore(store, selectors.value);
  const steps = useStore(store, selectors.steps);
  const stepState = useStore(store, selectors.step, itemValue);

  const propsRef = useValueAsRef({
    onClick: onClickProp,
    onFocus: onFocusProp,
    onKeyDown: onKeyDownProp,
    onMouseDown: onMouseDownProp,
  });

  const activationMode = context.activationMode;
  const orientation = context.orientation;
  const loop = context.loop;

  const stepIndex = Array.from(steps.keys()).indexOf(itemValue);

  const stepPosition = stepIndex + 1;
  const stepCount = steps.size;

  const triggerId = getId(context.rootId, "trigger", itemValue);
  const contentId = getId(context.rootId, "content", itemValue);
  const titleId = getId(context.rootId, "title", itemValue);
  const descriptionId = getId(context.rootId, "description", itemValue);

  const isDisabled = disabled || stepState?.disabled || context.disabled;
  const isActive = value === itemValue;
  const isTabStop = focusContext.tabStopId === triggerId;
  const dataState = getDataState(value, itemValue, stepState, steps);

  const triggerRef = React.useRef<TriggerElement>(null);
  const composedRef = useMergedRefs(ref, triggerRef);
  const isArrowKeyPressedRef = React.useRef(false);
  const isMouseClickRef = React.useRef(false);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (ARROW_KEYS.includes(event.key)) {
        isArrowKeyPressedRef.current = true;
      }
    }
    function onKeyUp() {
      isArrowKeyPressedRef.current = false;
    }
    const doc = ownerDocument(triggerRef.current);
    doc.addEventListener("keydown", onKeyDown);
    doc.addEventListener("keyup", onKeyUp);

    return () => {
      doc.removeEventListener("keydown", onKeyDown);
      doc.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useIsoLayoutEffect(() => {
    focusContext.onItemRegister({
      id: triggerId,
      ref: triggerRef,
      value: itemValue,
      active: isTabStop,
      disabled: isDisabled,
    });

    if (!isDisabled) {
      focusContext.onFocusableItemAdd();
    }

    return () => {
      focusContext.onItemUnregister(triggerId);
      if (!isDisabled) {
        focusContext.onFocusableItemRemove();
      }
    };
  }, [focusContext, triggerId, itemValue, isTabStop, isDisabled]);

  const onClick = React.useCallback(
    async (event: React.MouseEvent<TriggerElement>) => {
      propsRef.current.onClick?.(event);
      if (event.defaultPrevented) return;

      if (!isDisabled && !context.nonInteractive) {
        const currentStepIndex = Array.from(steps.keys()).indexOf(value ?? "");
        const targetStepIndex = Array.from(steps.keys()).indexOf(itemValue);
        const direction = targetStepIndex > currentStepIndex ? "next" : "prev";

        await store.setValueWithValidation(itemValue, direction);
      }
    },
    [
      isDisabled,
      context.nonInteractive,
      store,
      itemValue,
      value,
      steps,
      propsRef,
    ],
  );

  const onFocus = React.useCallback(
    async (event: React.FocusEvent<TriggerElement>) => {
      propsRef.current.onFocus?.(event);
      if (event.defaultPrevented) return;

      focusContext.onItemFocus(triggerId);

      const isKeyboardFocus = !isMouseClickRef.current;

      if (
        !isActive &&
        !isDisabled &&
        activationMode !== "manual" &&
        !context.nonInteractive &&
        isKeyboardFocus
      ) {
        const currentStepIndex = Array.from(steps.keys()).indexOf(value || "");
        const targetStepIndex = Array.from(steps.keys()).indexOf(itemValue);
        const direction = targetStepIndex > currentStepIndex ? "next" : "prev";

        await store.setValueWithValidation(itemValue, direction);
      }

      isMouseClickRef.current = false;
    },
    [
      focusContext,
      triggerId,
      activationMode,
      isActive,
      isDisabled,
      context.nonInteractive,
      store,
      itemValue,
      value,
      steps,
      propsRef,
    ],
  );

  const onKeyDown = React.useCallback(
    async (event: React.KeyboardEvent<TriggerElement>) => {
      propsRef.current.onKeyDown?.(event);
      if (event.defaultPrevented) return;

      if (event.key === "Enter" && context.nonInteractive) {
        event.preventDefault();
        return;
      }

      if (
        (event.key === "Enter" || event.key === " ") &&
        activationMode === "manual" &&
        !context.nonInteractive
      ) {
        event.preventDefault();
        if (!isDisabled && triggerRef.current) {
          triggerRef.current.click();
        }
        return;
      }

      if (event.key === "Tab" && event.shiftKey) {
        focusContext.onItemShiftTab();
        return;
      }

      if (event.target !== event.currentTarget) return;

      const focusIntent = getFocusIntent(event, orientation);

      if (focusIntent !== undefined) {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
          return;
        event.preventDefault();

        const items = focusContext.getItems().filter((item) => !item.disabled);
        let candidateRefs = items.map((item) => item.ref);

        if (focusIntent === "last") {
          candidateRefs.reverse();
        } else if (focusIntent === "prev" || focusIntent === "next") {
          if (focusIntent === "prev") candidateRefs.reverse();
          const currentIndex = candidateRefs.findIndex(
            (ref) => ref.current === event.currentTarget,
          );
          candidateRefs = loop
            ? wrapArray(candidateRefs, currentIndex + 1)
            : candidateRefs.slice(currentIndex + 1);
        }

        if (store.state.hasValidate && candidateRefs.length > 0) {
          const nextRef = candidateRefs[0];
          const nextElement = nextRef?.current;
          const nextItem = items.find(
            (item) => item.ref.current === nextElement,
          );

          if (nextItem && nextItem.value !== itemValue) {
            const currentStepIndex = Array.from(steps.keys()).indexOf(
              value || "",
            );
            const targetStepIndex = Array.from(steps.keys()).indexOf(
              nextItem.value,
            );
            const direction: NavigationDirection =
              targetStepIndex > currentStepIndex ? "next" : "prev";

            if (direction === "next") {
              const isValid = await store.setValueWithValidation(
                nextItem.value,
                direction,
              );
              if (!isValid) return;
            } else {
              store.setValue(nextItem.value);
            }

            queueMicrotask(() => nextElement?.focus());
            return;
          }
        }

        queueMicrotask(() => focusFirst(candidateRefs));
      }
    },
    [
      focusContext,
      context.nonInteractive,
      activationMode,
      orientation,
      loop,
      isDisabled,
      store,
      propsRef,
      itemValue,
      value,
      steps,
    ],
  );

  const onMouseDown = React.useCallback(
    (event: React.MouseEvent<TriggerElement>) => {
      propsRef.current.onMouseDown?.(event);
      if (event.defaultPrevented) return;

      isMouseClickRef.current = true;

      if (isDisabled) {
        event.preventDefault();
      } else {
        focusContext.onItemFocus(triggerId);
      }
    },
    [focusContext, triggerId, isDisabled, propsRef],
  );

  return renderElement(
    "button",
    // oxlint-disable-next-line react/refs -- renderElement attaches the ref without reading it.
    {
      ...mergeProps(
        {
          "data-slot": "stepper-trigger",
          "data-disabled": isDisabled ? "" : undefined,
          "data-state": dataState,
          ref: composedRef,
          id: triggerId,
          role: "tab",
          type: "button",
          "aria-controls": contentId,
          "aria-current": isActive ? "step" : undefined,
          "aria-describedby": `${titleId} ${descriptionId}`,
          "aria-posinset": stepPosition,
          "aria-selected": isActive,
          "aria-setsize": stepCount,
          disabled: isDisabled,
          tabIndex: isTabStop ? 0 : -1,
          className: cn("cn-stepper-trigger", className),
        },
        props,
      ),
      onClick,
      onFocus,
      onKeyDown,
      onMouseDown,
    },
    render,
  );
}

interface StepperIndicatorProps extends Omit<DivProps, "children"> {
  render?: RenderProp;
  children?: React.ReactNode | ((dataState: DataState) => React.ReactNode);
}

function StepperIndicator({
  className,
  children,
  render,
  ref,
  ...props
}: StepperIndicatorProps) {
  const context = useStepperContext(INDICATOR_NAME);
  const itemContext = useStepperItemContext(INDICATOR_NAME);
  const store = useStoreContext(INDICATOR_NAME);

  const value = useStore(store, selectors.value);
  const itemValue = itemContext.value;
  const stepState = useStore(store, selectors.step, itemValue);
  const steps = useStore(store, selectors.steps);

  const stepPosition = Array.from(steps.keys()).indexOf(itemValue) + 1;

  const dataState = getDataState(value, itemValue, stepState, steps);

  return renderElement(
    "div",
    mergeProps(
      // oxlint-disable-next-line react/refs -- renderElement attaches the ref without reading it.
      {
        "data-slot": "stepper-indicator",
        "data-state": dataState,
        ref,
        dir: context.dir,
        className: cn("cn-stepper-indicator", className),
        children:
          typeof children === "function" ? (
            children(dataState)
          ) : children ? (
            children
          ) : dataState === "completed" ? (
            <IconPlaceholder
              lucide="Check"
              tabler="IconCheck"
              hugeicons="Tick02Icon"
              phosphor="CheckIcon"
              remixicon="RiCheckLine"
              className="cn-stepper-indicator-2"
            />
          ) : (
            stepPosition
          ),
      },
      props,
    ),
    render,
  );
}

interface StepperSeparatorProps extends DivProps {
  forceMount?: boolean;
}

function StepperSeparator({
  className,
  render,
  forceMount = false,
  ref,
  ...props
}: StepperSeparatorProps) {
  const context = useStepperContext(SEPARATOR_NAME);
  const itemContext = useStepperItemContext(SEPARATOR_NAME);
  const store = useStoreContext(SEPARATOR_NAME);
  const value = useStore(store, selectors.value);
  const steps = useStore(store, selectors.steps);

  const orientation = context.orientation;

  const stepIndex = Array.from(steps.keys()).indexOf(itemContext.value);

  const isLastStep = stepIndex === steps.size - 1;

  const dataState = getDataState(
    value,
    itemContext.value,
    itemContext.stepState,
    steps,
    "separator",
  );

  const element = renderElement(
    "div",
    mergeProps(
      // oxlint-disable-next-line react/refs -- renderElement attaches the ref without reading it.
      {
        "data-slot": "stepper-separator",
        "data-orientation": orientation,
        "data-state": dataState,
        ref,
        role: "separator",
        "aria-hidden": "true",
        "aria-orientation": orientation,
        dir: context.dir,
        className: cn(
          "cn-stepper-separator",
          orientation === "horizontal" ? "h-px flex-1" : "h-10 w-px",
          className,
        ),
      },
      props,
    ),
    render,
  );

  if (isLastStep && !forceMount) return null;

  return element;
}

interface StepperTitleProps extends React.ComponentProps<"span"> {
  render?: RenderProp;
}

function StepperTitle({ className, render, ref, ...props }: StepperTitleProps) {
  const context = useStepperContext(TITLE_NAME);
  const itemContext = useStepperItemContext(TITLE_NAME);

  const titleId = getId(context.rootId, "title", itemContext.value);

  return renderElement(
    "span",
    mergeProps(
      // oxlint-disable-next-line react/refs -- renderElement attaches the ref without reading it.
      {
        "data-slot": "title",
        ref,
        id: titleId,
        dir: context.dir,
        className: cn("cn-stepper-title cn-font-heading", className),
      },
      props,
    ),
    render,
  );
}

interface StepperDescriptionProps extends React.ComponentProps<"span"> {
  render?: RenderProp;
}

function StepperDescription({
  className,
  render,
  ref,
  ...props
}: StepperDescriptionProps) {
  const context = useStepperContext(DESCRIPTION_NAME);
  const itemContext = useStepperItemContext(DESCRIPTION_NAME);

  const descriptionId = getId(context.rootId, "description", itemContext.value);

  return renderElement(
    "span",
    mergeProps(
      // oxlint-disable-next-line react/refs -- renderElement attaches the ref without reading it.
      {
        "data-slot": "description",
        ref,
        id: descriptionId,
        dir: context.dir,
        className: cn("cn-stepper-description", className),
      },
      props,
    ),
    render,
  );
}

interface StepperContentProps extends DivProps {
  value: string;
  forceMount?: boolean;
}

function StepperContent({
  value: valueProp,
  render,
  forceMount = false,
  ref,
  className,
  ...props
}: StepperContentProps) {
  const context = useStepperContext(CONTENT_NAME);
  const store = useStoreContext(CONTENT_NAME);
  const value = useStore(store, selectors.value);

  const contentId = getId(context.rootId, "content", valueProp);
  const triggerId = getId(context.rootId, "trigger", valueProp);

  const element = renderElement(
    "div",
    mergeProps(
      // oxlint-disable-next-line react/refs -- renderElement attaches the ref without reading it.
      {
        "data-slot": "stepper-content",
        ref,
        id: contentId,
        role: "tabpanel",
        "aria-labelledby": triggerId,
        dir: context.dir,
        className: cn("cn-stepper-content", className),
      },
      props,
    ),
    render,
  );

  if (valueProp !== value && !forceMount) return null;

  return element;
}

function StepperPrev({
  render,
  onClick: onClickProp,
  disabled,
  ...props
}: ButtonProps) {
  const store = useStoreContext(PREV_NAME);
  const value = useStore(store, selectors.value);
  const steps = useStore(store, selectors.steps);

  const propsRef = useValueAsRef({
    onClick: onClickProp,
  });

  const stepKeys = Array.from(steps.keys());
  const currentIndex = value ? stepKeys.indexOf(value) : -1;
  const isDisabled = disabled || currentIndex <= 0;

  const onClick = React.useCallback(
    async (event: React.MouseEvent<HTMLButtonElement>) => {
      propsRef.current.onClick?.(event);
      if (event.defaultPrevented || isDisabled) return;

      const prevIndex = Math.max(currentIndex - 1, 0);
      const prevStepValue = stepKeys[prevIndex];

      if (prevStepValue) {
        store.setValue(prevStepValue);
      }
    },
    [propsRef, isDisabled, currentIndex, stepKeys, store],
  );

  return renderElement(
    "button",
    // oxlint-disable-next-line react/refs -- renderElement attaches the ref without reading it.
    {
      ...mergeProps(
        { "data-slot": "stepper-prev", type: "button", disabled: isDisabled },
        props,
      ),
      onClick,
    },
    render,
  );
}

function StepperNext({
  render,
  onClick: onClickProp,
  disabled,
  ...props
}: ButtonProps) {
  const store = useStoreContext(NEXT_NAME);
  const value = useStore(store, selectors.value);
  const steps = useStore(store, selectors.steps);

  const propsRef = useValueAsRef({
    onClick: onClickProp,
  });

  const stepKeys = Array.from(steps.keys());
  const currentIndex = value ? stepKeys.indexOf(value) : -1;
  const isDisabled = disabled || currentIndex >= stepKeys.length - 1;

  const onClick = React.useCallback(
    async (event: React.MouseEvent<HTMLButtonElement>) => {
      propsRef.current.onClick?.(event);
      if (event.defaultPrevented || isDisabled) return;

      const nextIndex = Math.min(currentIndex + 1, stepKeys.length - 1);
      const nextStepValue = stepKeys[nextIndex];

      if (nextStepValue) {
        await store.setValueWithValidation(nextStepValue, "next");
      }
    },
    [propsRef, isDisabled, currentIndex, stepKeys, store],
  );

  return renderElement(
    "button",
    // oxlint-disable-next-line react/refs -- renderElement attaches the ref without reading it.
    {
      ...mergeProps(
        { "data-slot": "stepper-next", type: "button", disabled: isDisabled },
        props,
      ),
      onClick,
    },
    render,
  );
}

export {
  Stepper,
  StepperContent,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPrev,
  type StepperProps,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
  useStepper,
};
