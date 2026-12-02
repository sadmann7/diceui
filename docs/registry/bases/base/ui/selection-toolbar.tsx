"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useRefWithInit } from "@base-ui/utils/useRefWithInit";
import { useValueAsRef } from "@base-ui/utils/useValueAsRef";
import {
  autoUpdate,
  flip,
  hide,
  limitShift,
  type Middleware,
  offset,
  type Placement,
  shift,
  size,
  useFloating,
} from "@floating-ui/react-dom";
import { cn } from "cn";
import * as React from "react";
import * as ReactDOM from "react-dom";

import { Button } from "@/registry/bases/base/ui/button";
import { useDirection } from "@/registry/bases/base/ui/direction";

const ROOT_NAME = "SelectionToolbar";
const ITEM_NAME = "SelectionToolbarItem";

const SIDE_OPTIONS = ["top", "right", "bottom", "left"] as const;
const ALIGN_OPTIONS = ["start", "center", "end"] as const;

type Side = (typeof SIDE_OPTIONS)[number];
type Align = (typeof ALIGN_OPTIONS)[number];
type Boundary = Element | null;
type Direction = "ltr" | "rtl";
type FocusIntent = "first" | "last" | "prev" | "next";

const MAP_KEY_TO_FOCUS_INTENT: Record<string, FocusIntent> = {
  ArrowLeft: "prev",
  ArrowRight: "next",
  Home: "first",
  End: "last",
};

interface DivProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {}

function getSideAndAlignFromPlacement(placement: Placement) {
  const [side, align = "center"] = placement.split("-");
  return [side as Side, align as Align] as const;
}

function isNotNull<T>(value: T | null): value is T {
  return value !== null;
}

function getDirectionAwareKey(key: string, dir?: Direction) {
  if (dir !== "rtl") return key;
  return key === "ArrowLeft"
    ? "ArrowRight"
    : key === "ArrowRight"
      ? "ArrowLeft"
      : key;
}

function getFocusIntent(
  event: React.KeyboardEvent<ItemElement>,
  dir?: Direction,
) {
  const key = getDirectionAwareKey(event.key, dir);
  return MAP_KEY_TO_FOCUS_INTENT[key];
}

function wrapArray<T>(array: T[], startIndex: number) {
  return array.map<T>(
    (_, index) => array[(startIndex + index) % array.length] as T,
  );
}

function focusFirst(
  candidates: React.RefObject<ItemElement | null>[],
  preventScroll = false,
) {
  const firstElement = candidates.find((ref) => ref.current)?.current;
  const ownerDocument = firstElement?.ownerDocument ?? document;
  const previouslyFocusedElement = ownerDocument.activeElement;
  for (const candidateRef of candidates) {
    const candidate = candidateRef.current;
    if (!candidate) continue;
    if (candidate === previouslyFocusedElement) return;
    candidate.focus({ preventScroll });
    if (ownerDocument.activeElement !== previouslyFocusedElement) return;
  }
}

interface FocusItemData {
  id: string;
  ref: React.RefObject<ItemElement | null>;
  disabled: boolean;
}

interface FocusStore {
  subscribe: (callback: () => void) => () => void;
  getTabStopId: () => string | null;
  setTabStopId: (id: string | null) => void;
  registerItem: (item: FocusItemData) => void;
  unregisterItem: (id: string) => void;
  getItems: () => FocusItemData[];
}

function createFocusStore(): FocusStore {
  const listeners = new Set<() => void>();
  const items = new Map<string, FocusItemData>();
  let tabStopId: string | null = null;

  function notify() {
    for (const listener of listeners) {
      listener();
    }
  }

  function getItems() {
    return Array.from(items.values())
      .filter((item) => item.ref.current !== null)
      .sort((a, b) => {
        const elementA = a.ref.current;
        const elementB = b.ref.current;
        if (!elementA || !elementB) return 0;
        const position = elementA.compareDocumentPosition(elementB);
        if (position & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
        if (position & Node.DOCUMENT_POSITION_PRECEDING) return 1;
        return 0;
      });
  }

  function syncTabStop() {
    const enabledItems = getItems().filter((item) => !item.disabled);
    const isCurrentValid = enabledItems.some((item) => item.id === tabStopId);
    const nextTabStopId = isCurrentValid
      ? tabStopId
      : (enabledItems[0]?.id ?? null);

    if (nextTabStopId !== tabStopId) {
      tabStopId = nextTabStopId;
      notify();
    }
  }

  return {
    subscribe: (callback) => {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    getTabStopId: () => tabStopId,
    setTabStopId: (id) => {
      if (tabStopId === id) return;
      tabStopId = id;
      notify();
    },
    registerItem: (item) => {
      items.set(item.id, item);
      syncTabStop();
    },
    unregisterItem: (id) => {
      items.delete(id);
      syncTabStop();
    },
    getItems,
  };
}

interface FocusContextValue {
  dir: Direction;
  loop: boolean;
  focusStore: FocusStore;
}

const FocusContext = React.createContext<FocusContextValue | null>(null);

function useFocusContext(consumerName: string) {
  const context = React.useContext(FocusContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface SelectionRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface StoreState {
  open: boolean;
  selectedText: string;
  selectionRect: SelectionRect | null;
}

interface Store {
  subscribe: (callback: () => void) => () => void;
  getState: () => StoreState;
  setState: <K extends keyof StoreState>(key: K, value: StoreState[K]) => void;
  notify: () => void;
  batch: (fn: () => void) => void;
}

const StoreContext = React.createContext<Store | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function useStore<T>(
  selector: (state: StoreState) => T,
  ogStore?: Store | null,
): T {
  const contextStore = React.useContext(StoreContext);

  const store = ogStore ?? contextStore;

  if (!store) {
    throw new Error(`\`useStore\` must be used within \`${ROOT_NAME}\``);
  }

  const getSnapshot = React.useCallback(
    () => selector(store.getState()),
    [store, selector],
  );

  return React.useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
}

interface SelectionToolbarProps
  extends Omit<DivProps, "open">, useRender.ComponentProps<"div"> {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelectionChange?: (text: string) => void;
  container?: HTMLElement | React.RefObject<HTMLElement | null> | null;
  portalContainer?: Element | DocumentFragment | null;
  dir?: Direction;
  loop?: boolean;
  side?: Side;
  sideOffset?: number;
  align?: Align;
  alignOffset?: number;
  avoidCollisions?: boolean;
  collisionBoundary?: Boundary | Boundary[];
  collisionPadding?: number | Partial<Record<Side, number>>;
  sticky?: "partial" | "always";
  hideWhenDetached?: boolean;
  updatePositionStrategy?: "optimized" | "always";
}

function SelectionToolbar(props: SelectionToolbarProps) {
  const {
    open: openProp,
    onOpenChange,
    onSelectionChange,
    container: containerProp,
    portalContainer: portalContainerProp,
    dir: dirProp,
    loop = true,
    side = "top",
    sideOffset = 8,
    align = "center",
    alignOffset = 0,
    avoidCollisions = true,
    collisionBoundary = [],
    collisionPadding: collisionPaddingProp = 0,
    sticky = "partial",
    hideWhenDetached = false,
    updatePositionStrategy = "optimized",
    className,
    style,
    render,
    ...rootProps
  } = props;

  const contextDir = useDirection();
  const dir = dirProp ?? contextDir;
  const [focusStore] = React.useState(createFocusStore);

  const focusContextValue = React.useMemo<FocusContextValue>(
    () => ({
      dir,
      loop,
      focusStore,
    }),
    [dir, loop, focusStore],
  );

  const listenersRef = useRefWithInit(() => new Set<() => void>());
  const stateRef = useRefWithInit<StoreState>(() => ({
    open: openProp ?? false,
    selectedText: "",
    selectionRect: null,
  }));

  const propsRef = useValueAsRef({
    open: openProp,
    onOpenChange,
    onSelectionChange,
  });

  const getContainer = React.useCallback((): HTMLElement | null => {
    if (containerProp === undefined || containerProp === null) return null;
    if (typeof containerProp === "object" && "current" in containerProp) {
      return containerProp.current;
    }
    return containerProp;
  }, [containerProp]);

  const isBatchingRef = React.useRef(false);

  const store = React.useMemo<Store>(() => {
    function notify() {
      for (const cb of listenersRef.current) {
        cb();
      }
    }

    return {
      subscribe: (callback) => {
        listenersRef.current.add(callback);
        return () => listenersRef.current.delete(callback);
      },
      getState: () => stateRef.current,
      setState: (key, value) => {
        if (Object.is(stateRef.current[key], value)) return;

        if (key === "open" && typeof value === "boolean") {
          propsRef.current.onOpenChange?.(value);
          if (propsRef.current.open === undefined) {
            stateRef.current.open = value;
          }
        } else if (key === "selectedText" && typeof value === "string") {
          stateRef.current.selectedText = value;
          propsRef.current.onSelectionChange?.(value);
        } else {
          stateRef.current[key] = value;
        }

        if (!isBatchingRef.current) {
          notify();
        }
      },
      notify,
      batch: (fn: () => void) => {
        if (isBatchingRef.current) {
          fn();
          return;
        }
        isBatchingRef.current = true;
        try {
          fn();
        } finally {
          isBatchingRef.current = false;
          notify();
        }
      },
    };
  }, [listenersRef, stateRef, propsRef]);

  useIsoLayoutEffect(() => {
    if (openProp !== undefined && stateRef.current.open !== openProp) {
      stateRef.current.open = openProp;
      store.notify();
    }
  }, [openProp, stateRef, store]);

  const open = useStore((state) => state.open, store);
  const selectionRect = useStore((state) => state.selectionRect, store);

  const rafRef = React.useRef<number | null>(null);

  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const virtualElement = React.useMemo(() => {
    if (!selectionRect) return null;

    return {
      getBoundingClientRect: () => ({
        x: selectionRect.left,
        y: selectionRect.top,
        width: selectionRect.width,
        height: selectionRect.height,
        top: selectionRect.top,
        left: selectionRect.left,
        right: selectionRect.left + selectionRect.width,
        bottom: selectionRect.top + selectionRect.height,
      }),
    };
  }, [selectionRect]);

  const transformOrigin = React.useMemo<Middleware>(
    () => ({
      name: "transformOrigin",
      fn(data) {
        const { placement, rects } = data;
        const [placedSide, placedAlign] =
          getSideAndAlignFromPlacement(placement);
        const noArrowAlign = { start: "0%", center: "50%", end: "100%" }[
          placedAlign
        ];

        let x = "";
        let y = "";

        if (placedSide === "bottom") {
          x = noArrowAlign;
          y = "0px";
        } else if (placedSide === "top") {
          x = noArrowAlign;
          y = `${rects.floating.height}px`;
        } else if (placedSide === "right") {
          x = "0px";
          y = noArrowAlign;
        } else if (placedSide === "left") {
          x = `${rects.floating.width}px`;
          y = noArrowAlign;
        }
        return { data: { x, y } };
      },
    }),
    [],
  );

  const desiredPlacement = React.useMemo(
    () => (side + (align !== "center" ? `-${align}` : "")) as Placement,
    [side, align],
  );

  const collisionPadding = React.useMemo(
    () =>
      typeof collisionPaddingProp === "number"
        ? collisionPaddingProp
        : { top: 0, right: 0, bottom: 0, left: 0, ...collisionPaddingProp },
    [collisionPaddingProp],
  );

  const boundary = React.useMemo(
    () =>
      Array.isArray(collisionBoundary)
        ? collisionBoundary
        : [collisionBoundary],
    [collisionBoundary],
  );

  const hasExplicitBoundaries = boundary.length > 0;

  const detectOverflowOptions = React.useMemo(
    () => ({
      padding: collisionPadding,
      boundary: boundary.filter(isNotNull),
      altBoundary: hasExplicitBoundaries,
    }),
    [collisionPadding, boundary, hasExplicitBoundaries],
  );

  const sizeMiddleware = React.useMemo(
    () =>
      size({
        ...detectOverflowOptions,
        apply: ({ elements, rects, availableWidth, availableHeight }) => {
          const { width: anchorWidth, height: anchorHeight } = rects.reference;
          const contentStyle = elements.floating.style;
          contentStyle.setProperty(
            "--selection-toolbar-available-width",
            `${availableWidth}px`,
          );
          contentStyle.setProperty(
            "--selection-toolbar-available-height",
            `${availableHeight}px`,
          );
          contentStyle.setProperty(
            "--selection-toolbar-anchor-width",
            `${anchorWidth}px`,
          );
          contentStyle.setProperty(
            "--selection-toolbar-anchor-height",
            `${anchorHeight}px`,
          );
        },
      }),
    [detectOverflowOptions],
  );

  const middleware = React.useMemo<(Middleware | false | undefined)[]>(
    () => [
      offset({ mainAxis: sideOffset, alignmentAxis: alignOffset }),
      avoidCollisions &&
        shift({
          mainAxis: true,
          crossAxis: false,
          limiter: sticky === "partial" ? limitShift() : undefined,
          ...detectOverflowOptions,
        }),
      avoidCollisions && flip({ ...detectOverflowOptions }),
      sizeMiddleware,
      transformOrigin,
      hideWhenDetached &&
        hide({ strategy: "referenceHidden", ...detectOverflowOptions }),
    ],
    [
      sideOffset,
      alignOffset,
      avoidCollisions,
      sticky,
      detectOverflowOptions,
      sizeMiddleware,
      transformOrigin,
      hideWhenDetached,
    ],
  );

  const {
    refs: { setFloating },
    elements,
    floatingStyles,
    isPositioned,
    middlewareData,
  } = useFloating({
    open: open && !!virtualElement,
    placement: desiredPlacement,
    strategy: "fixed",
    middleware,
    whileElementsMounted: (reference, floating, update) => {
      return autoUpdate(reference, floating, update, {
        animationFrame: updatePositionStrategy === "always",
      });
    },
    elements: {
      reference: virtualElement,
    },
  });

  const returnFocusRef = React.useRef<HTMLElement | null>(null);

  const restoreFocus = React.useCallback(() => {
    const returnFocus = returnFocusRef.current;
    returnFocusRef.current = null;

    const floating = elements.floating;
    if (!floating?.contains(floating.ownerDocument.activeElement)) return;

    const target =
      returnFocus?.isConnected && !floating.contains(returnFocus)
        ? returnFocus
        : getContainer();
    target?.focus({ preventScroll: true });
  }, [elements.floating, getContainer]);

  useIsoLayoutEffect(() => {
    if (openProp === false) restoreFocus();
  }, [openProp, restoreFocus]);

  const closeToolbar = React.useCallback(
    ({ shouldRestoreFocus = true }: { shouldRestoreFocus?: boolean } = {}) => {
      const state = store.getState();
      if (state.open || state.selectedText || state.selectionRect) {
        if (shouldRestoreFocus) {
          restoreFocus();
        } else {
          returnFocusRef.current = null;
        }
        store.batch(() => {
          store.setState("open", false);
          store.setState("selectedText", "");
          store.setState("selectionRect", null);
        });
      }
    },
    [store, restoreFocus],
  );

  const updateSelection = React.useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      closeToolbar();
      return;
    }

    const text = selection.toString().trim();
    if (!text) {
      closeToolbar();
      return;
    }

    if (containerProp !== undefined) {
      const resolvedContainer = getContainer();
      if (!resolvedContainer) return;

      const range = selection.getRangeAt(0);
      const commonAncestor = range.commonAncestorContainer;
      const element =
        commonAncestor.nodeType === Node.ELEMENT_NODE
          ? (commonAncestor as Element)
          : commonAncestor.parentElement;

      if (!element || !resolvedContainer.contains(element)) {
        closeToolbar();
        return;
      }
    }

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    const state = store.getState();
    const hasChanges =
      state.selectedText !== text ||
      !state.selectionRect ||
      state.selectionRect.top !== rect.top ||
      state.selectionRect.left !== rect.left ||
      state.selectionRect.width !== rect.width ||
      state.selectionRect.height !== rect.height ||
      !state.open;

    if (hasChanges) {
      store.batch(() => {
        store.setState("selectedText", text);
        store.setState("selectionRect", {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        });
        store.setState("open", true);
      });
    }
  }, [containerProp, getContainer, store, closeToolbar]);

  const scheduleUpdate = React.useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      if (store.getState().open) {
        updateSelection();
      }
      rafRef.current = null;
    });
  }, [store, updateSelection]);

  React.useEffect(() => {
    const container = getContainer() ?? document;

    function onMouseUp() {
      requestAnimationFrame(() => {
        updateSelection();
      });
    }

    function onSelectionChange() {
      const selection = window.getSelection();
      if (!selection?.toString().trim()) {
        closeToolbar();
      }
    }

    container.addEventListener("mouseup", onMouseUp);
    document.addEventListener("selectionchange", onSelectionChange);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      container.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("selectionchange", onSelectionChange);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [getContainer, updateSelection, closeToolbar, scheduleUpdate]);

  const clearSelection = React.useCallback(
    (options?: { shouldRestoreFocus?: boolean }) => {
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
      }
      closeToolbar(options);
    },
    [closeToolbar],
  );

  React.useEffect(() => {
    if (!open) return;

    function onMouseDown(event: MouseEvent) {
      const target = event.target as Node;
      if (elements.floating && !elements.floating.contains(target)) {
        clearSelection({ shouldRestoreFocus: false });
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        clearSelection();
      }
    }

    function onFocusIn(event: FocusEvent) {
      const floating = elements.floating;
      if (!floating?.contains(event.target as Node)) return;

      if (returnFocusRef.current?.isConnected) return;

      const relatedTarget = event.relatedTarget;
      if (
        relatedTarget instanceof HTMLElement &&
        !floating.contains(relatedTarget)
      ) {
        returnFocusRef.current = relatedTarget;
      }
    }

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);

    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [open, elements.floating, clearSelection]);

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        role: "toolbar",
        "aria-label": "Text formatting toolbar",
        "aria-orientation": "horizontal",
        dir,
        className: cn(
          "cn-selection-toolbar",
          isPositioned &&
            "animate-in duration-200 fade-in-0 zoom-in-95 [animation-timing-function:cubic-bezier(0.16,1,0.3,1)]",
          className,
        ),
        style: {
          transformOrigin: middlewareData.transformOrigin
            ? `${middlewareData.transformOrigin.x} ${middlewareData.transformOrigin.y}`
            : undefined,
          animation: !isPositioned ? "none" : undefined,
          ...style,
        },
      },
      rootProps,
    ),
    render,
    state: {
      slot: "selection-toolbar",
      state: open ? "open" : "closed",
    },
  });

  const portalContainer =
    portalContainerProp ?? (mounted ? globalThis.document?.body : null);

  if (!portalContainer || !open) return null;

  return (
    <StoreContext.Provider value={store}>
      <FocusContext.Provider value={focusContextValue}>
        {ReactDOM.createPortal(
          <div
            ref={setFloating}
            style={{
              ...floatingStyles,
              transform: isPositioned
                ? floatingStyles.transform
                : "translate(0, -200%)",
              minWidth: "max-content",
              ...(middlewareData.hide?.referenceHidden && {
                visibility: "hidden",
                pointerEvents: "none",
              }),
            }}
            data-state={isPositioned ? "positioned" : "measuring"}
          >
            {element}
          </div>,
          portalContainer,
        )}
      </FocusContext.Provider>
    </StoreContext.Provider>
  );
}

interface SelectionToolbarItemProps extends Omit<
  React.ComponentProps<typeof Button>,
  "onSelect" | "onClick" | "onPointerDown" | "onPointerUp"
> {
  onSelect?: (text: string, event: Event) => void;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onPointerDown?: (event: React.PointerEvent<HTMLButtonElement>) => void;
  onPointerUp?: (event: React.PointerEvent<HTMLButtonElement>) => void;
}

function SelectionToolbarItem(props: SelectionToolbarItemProps) {
  const {
    onSelect: onSelectProp,
    onClick: onClickProp,
    onPointerDown: onPointerDownProp,
    onPointerUp: onPointerUpProp,
    onFocus: onFocusProp,
    onKeyDown: onKeyDownProp,
    disabled,
    className,
    ref,
    ...itemProps
  } = props;

  const store = useStoreContext(ITEM_NAME);
  const { dir, loop, focusStore } = useFocusContext(ITEM_NAME);

  const propsRef = useValueAsRef({
    onSelect: onSelectProp,
    onClick: onClickProp,
    onPointerDown: onPointerDownProp,
    onPointerUp: onPointerUpProp,
    onFocus: onFocusProp,
    onKeyDown: onKeyDownProp,
  });

  const itemId = React.useId();
  const itemRef = React.useRef<ItemElement>(null);
  const composedRef = useMergedRefs(ref, itemRef);
  const pointerTypeRef = React.useRef<React.PointerEvent["pointerType"] | null>(
    null,
  );
  const handledByPointerUpRef = React.useRef(false);

  const isTabStop = React.useSyncExternalStore(
    focusStore.subscribe,
    () => focusStore.getTabStopId() === itemId,
    () => false,
  );

  useIsoLayoutEffect(() => {
    focusStore.registerItem({
      id: itemId,
      ref: itemRef,
      disabled: Boolean(disabled),
    });

    return () => {
      focusStore.unregisterItem(itemId);
    };
  }, [focusStore, itemId, disabled]);

  const onSelect = React.useCallback(() => {
    const item = itemRef.current;
    if (!item) return;

    const text = store.getState().selectedText;

    const selectEvent = new CustomEvent("selectiontoolbar.select", {
      bubbles: true,
      cancelable: true,
      detail: { text },
    });

    item.addEventListener(
      "selectiontoolbar.select",
      (event) => propsRef.current.onSelect?.(text, event),
      {
        once: true,
      },
    );

    item.dispatchEvent(selectEvent);
  }, [propsRef, store]);

  const onPointerDown = React.useCallback(
    (event: React.PointerEvent<ItemElement>) => {
      pointerTypeRef.current = event.pointerType;
      handledByPointerUpRef.current = false;
      propsRef.current.onPointerDown?.(event);

      if (event.pointerType === "mouse") {
        event.preventDefault();
      }
    },
    [propsRef],
  );

  const onClick = React.useCallback(
    (event: React.MouseEvent<ItemElement>) => {
      propsRef.current.onClick?.(event);
      if (event.defaultPrevented) return;

      if (handledByPointerUpRef.current) {
        handledByPointerUpRef.current = false;
        return;
      }

      onSelect();
    },
    [propsRef, onSelect],
  );

  const onPointerUp = React.useCallback(
    (event: React.PointerEvent<ItemElement>) => {
      propsRef.current.onPointerUp?.(event);
      if (pointerTypeRef.current === "mouse") {
        handledByPointerUpRef.current = true;
        if (!event.defaultPrevented && !disabled) {
          onSelect();
        }
      }
    },
    [propsRef, disabled, onSelect],
  );

  const onFocus: SelectionToolbarItemProps["onFocus"] = React.useCallback(
    (event) => {
      propsRef.current.onFocus?.(event);
      if (event.defaultPrevented) return;

      if (!disabled) {
        focusStore.setTabStopId(itemId);
      }
    },
    [propsRef, focusStore, itemId, disabled],
  );

  const onKeyDown: SelectionToolbarItemProps["onKeyDown"] = React.useCallback(
    (event) => {
      handledByPointerUpRef.current = false;
      propsRef.current.onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (event.target !== event.currentTarget) return;

      const focusIntent = getFocusIntent(event, dir);
      if (focusIntent === undefined) return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
        return;
      }

      event.preventDefault();

      let candidateItems = focusStore.getItems();

      if (focusIntent === "last") {
        candidateItems.reverse();
      } else if (focusIntent === "prev" || focusIntent === "next") {
        if (focusIntent === "prev") {
          candidateItems.reverse();
        }
        const currentIndex = candidateItems.findIndex(
          (item) => item.ref.current === event.currentTarget,
        );
        candidateItems = loop
          ? wrapArray(candidateItems, currentIndex + 1)
          : candidateItems.slice(currentIndex + 1);
      }

      const candidateRefs = candidateItems
        .filter((item) => !item.disabled)
        .map((item) => item.ref);

      focusFirst(candidateRefs, true);
    },
    [propsRef, dir, loop, focusStore],
  );

  return (
    <Button
      type="button"
      data-slot="selection-toolbar-item"
      variant="ghost"
      size="icon"
      disabled={disabled}
      tabIndex={isTabStop && !disabled ? 0 : -1}
      {...itemProps}
      className={cn("cn-selection-toolbar-item", className)}
      ref={composedRef}
      onPointerDown={onPointerDown}
      onClick={onClick}
      onPointerUp={onPointerUp}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
    />
  );
}

type ItemElement = React.ComponentRef<typeof SelectionToolbarItem>;

function SelectionToolbarSeparator(props: DivProps) {
  const { className, render, ...separatorProps } = props;

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        role: "separator",
        "aria-orientation": "vertical",
        "aria-hidden": "true",
        className: cn("cn-selection-toolbar-separator", className),
      },
      separatorProps,
    ),
    render,
    state: {
      slot: "selection-toolbar-separator",
    },
  });
}

export {
  SelectionToolbar,
  SelectionToolbarItem,
  type SelectionToolbarProps,
  SelectionToolbarSeparator,
  useStore as useSelectionToolbar,
};
