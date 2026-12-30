"use client";

import { NOOP } from "@base-ui/utils/empty";
import { useIsHydrated } from "@base-ui/utils/hydration";
import { ownerDocument } from "@base-ui/utils/owner";
import { activeElement, contains } from "@base-ui/utils/shadowDom";
import { ReactStore, useStore } from "@base-ui/utils/store";
import { useAnimationFrame } from "@base-ui/utils/useAnimationFrame";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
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
import { createRovingFocus, definePrimitive } from "@ui-sdk/core";
import {
  mergeProps,
  renderElement,
  type RenderProp,
  usePart,
  usePrimitive,
} from "@ui-sdk/react/primitive";
import { cn } from "cn";
import * as React from "react";
import * as ReactDOM from "react-dom";

import { Button } from "@/registry/bases/ui-sdk/ui/button";

const ROOT_NAME = "SelectionToolbar";
const ITEM_NAME = "SelectionToolbarItem";
const EMPTY_BOUNDARY: Boundary[] = [];

type Side = "top" | "right" | "bottom" | "left";
type Align = "start" | "center" | "end";
type Boundary = Element | null;
type Direction = "ltr" | "rtl";

interface DivProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
}

type ItemElement = HTMLButtonElement;

function getSideAndAlignFromPlacement(placement: Placement) {
  const [side, align = "center"] = placement.split("-");
  return [side as Side, align as Align] as const;
}

function isNotNull<T>(value: T | null): value is T {
  return value !== null;
}

function matchesShortcut(event: KeyboardEvent, shortcut: string) {
  const pressedKeys = [
    event.altKey && "alt",
    event.ctrlKey && "control",
    event.metaKey && "meta",
    event.shiftKey && "shift",
    event.key === " " ? "space" : event.key.toLowerCase(),
  ].filter(Boolean);
  const shortcutKeys = shortcut.toLowerCase().split("+");
  return (
    pressedKeys.length === shortcutKeys.length &&
    shortcutKeys.every((key) => pressedKeys.includes(key))
  );
}

const selectionToolbar = definePrimitive({
  name: "selection-toolbar",
  options: { loop: "boolean" },
  state: (_options: { loop: boolean }) => ({ tabStop: null as string | null }),
  api: (context) => ({
    roving: createRovingFocus(context, {
      slot: "item",
      key: "tabStop",
      orientation: () => "horizontal",
      loop: () => context.options().loop,
      disabled: (item) => !!item.props.disabled,
      focusable: ({ key, props }) =>
        (!props.disabled || !!props.focusableWhenDisabled) &&
        (context.element("item", key)?.checkVisibility?.() ?? true),
    }),
  }),
  slots: (slot) => ({
    root: slot({}),
    item: slot<{
      id?: string;
      disabled?: boolean;
      focusableWhenDisabled?: boolean;
    }>({
      props: {
        id: "id",
        disabled: "boolean",
        focusableWhenDisabled: "boolean",
      },
      attrs: (state, part) => ({
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      on: {
        keydown: (event, { el, api }) => {
          if (el && event.target === el && !event.shiftKey) {
            api.roving.keydown(event, el);
          }
        },
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
});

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

interface StoreContext {
  isOpenControlled: boolean;
  hasRequestedOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectionChange: (text: string) => void;
}

const selectors = {
  open: (state: StoreState) => state.open,
  selectionRect: (state: StoreState) => state.selectionRect,
};

type Store = ReturnType<typeof createStore>;

function createStore(state: StoreState) {
  const store = new ReactStore<StoreState, StoreContext, typeof selectors>(
    state,
    {
      isOpenControlled: false,
      hasRequestedOpen: false,
      onOpenChange: NOOP,
      onSelectionChange: NOOP,
    },
    selectors,
  );

  function setContext(context: Partial<StoreContext>) {
    Object.assign(store.context, context);
  }

  function openSelection(selectedText: string, selectionRect: SelectionRect) {
    const { state, context } = store;
    if (state.selectedText !== selectedText) {
      context.onSelectionChange(selectedText);
    }
    if (!state.open && !context.hasRequestedOpen) {
      context.onOpenChange(true);
      if (context.isOpenControlled) context.hasRequestedOpen = true;
    }
    store.update({ selectedText, selectionRect });
    if (!context.isOpenControlled) store.set("open", true);
  }

  function dismissToolbar() {
    const { state, context } = store;
    if (state.open) context.onOpenChange(false);
    context.hasRequestedOpen = false;
    if (!context.isOpenControlled) store.set("open", false);
  }

  function closeSelection() {
    dismissToolbar();
    if (store.state.selectedText) store.context.onSelectionChange("");
    store.update({ selectedText: "", selectionRect: null });
  }

  return Object.assign(store, {
    setContext,
    openSelection,
    closeSelection,
    dismissToolbar,
  });
}

const StoreContext = React.createContext<Store | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function useSelectionToolbar<T>(
  selector: (state: StoreState) => T,
  ogStore?: Store | null,
): T {
  const contextStore = React.useContext(StoreContext);

  const store = ogStore ?? contextStore;

  if (!store) {
    throw new Error(
      `\`useSelectionToolbar\` must be used within \`${ROOT_NAME}\``,
    );
  }

  return useStore(store, selector);
}

interface SelectionToolbarProps extends Omit<DivProps, "open"> {
  render?: RenderProp;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelectionChange?: (text: string) => void;
  container?: HTMLElement | React.RefObject<HTMLElement | null> | null;
  portalContainer?: Element | DocumentFragment | null;
  dir?: Direction;
  loop?: boolean;
  focusShortcut?: string | false;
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

function SelectionToolbar({
  open: openProp,
  onOpenChange,
  onSelectionChange,
  container: containerProp,
  portalContainer: portalContainerProp,
  dir,
  loop = true,
  focusShortcut = "Alt+F10",
  side = "top",
  sideOffset = 8,
  align = "center",
  alignOffset = 0,
  avoidCollisions = true,
  collisionBoundary = EMPTY_BOUNDARY,
  collisionPadding: collisionPaddingProp = 0,
  sticky = "partial",
  hideWhenDetached = false,
  updatePositionStrategy = "optimized",
  className,
  style,
  render,
  ...props
}: SelectionToolbarProps) {
  const toolbar = usePrimitive(selectionToolbar, { loop });
  const [store] = React.useState(() =>
    createStore({
      open: openProp ?? false,
      selectedText: "",
      selectionRect: null,
    }),
  );

  const isOpenControlled = openProp !== undefined;

  useIsoLayoutEffect(() => {
    store.setContext({
      isOpenControlled,
      onOpenChange: onOpenChange ?? NOOP,
      onSelectionChange: onSelectionChange ?? NOOP,
    });
  });

  useIsoLayoutEffect(() => {
    if (openProp === undefined) return;
    store.setContext({ hasRequestedOpen: false });
    store.set("open", openProp);
  }, [store, openProp]);

  const getContainer = React.useCallback((): HTMLElement | null => {
    if (containerProp === undefined || containerProp === null) return null;
    if (typeof containerProp === "object" && "current" in containerProp) {
      return containerProp.current;
    }
    return containerProp;
  }, [containerProp]);

  const open = useStore(store, selectors.open);
  const selectionRect = useStore(store, selectors.selectionRect);

  const updateFrame = useAnimationFrame();
  const selectionFrame = useAnimationFrame();

  const mounted = useIsHydrated();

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
  const didJumpRef = React.useRef(false);

  const restoreFocus = React.useCallback(() => {
    const returnFocus = returnFocusRef.current;
    returnFocusRef.current = null;
    didJumpRef.current = false;

    const floating = elements.floating;
    if (
      !floating ||
      !contains(floating, activeElement(ownerDocument(floating)))
    )
      return;

    const target =
      returnFocus?.isConnected && !contains(floating, returnFocus)
        ? returnFocus
        : getContainer();
    target?.focus({ preventScroll: true });
  }, [elements.floating, getContainer]);

  useIsoLayoutEffect(() => {
    if (openProp === false) restoreFocus();
  }, [openProp, restoreFocus]);

  const closeToolbar = React.useCallback(
    ({ shouldRestoreFocus = true }: { shouldRestoreFocus?: boolean } = {}) => {
      const { state } = store;
      if (state.open || state.selectedText || state.selectionRect) {
        if (shouldRestoreFocus) {
          restoreFocus();
        } else {
          returnFocusRef.current = null;
          didJumpRef.current = false;
        }
        store.closeSelection();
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

      if (!element || !contains(resolvedContainer, element)) {
        closeToolbar();
        return;
      }
    }

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    const { state } = store;
    const hasChanges =
      state.selectedText !== text ||
      !state.selectionRect ||
      state.selectionRect.top !== rect.top ||
      state.selectionRect.left !== rect.left ||
      state.selectionRect.width !== rect.width ||
      state.selectionRect.height !== rect.height ||
      !state.open;

    if (hasChanges) {
      store.openSelection(text, {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      });
    }
  }, [containerProp, getContainer, store, closeToolbar]);

  const scheduleUpdate = React.useCallback(() => {
    if (updateFrame.currentId !== null) return;
    updateFrame.request(() => {
      if (store.state.open) {
        updateSelection();
      }
    });
  }, [store, updateSelection, updateFrame]);

  React.useEffect(() => {
    const container = getContainer() ?? document;

    function onMouseUp() {
      selectionFrame.request(updateSelection);
    }

    function onSelectionKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing) return;

      const isSelecting =
        event.shiftKey &&
        (event.key.startsWith("Arrow") ||
          ["Home", "End", "PageUp", "PageDown"].includes(event.key));
      const isSelectAll =
        (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a";
      if (isSelecting || isSelectAll) selectionFrame.request(updateSelection);
    }

    function onSelectionChange() {
      const selection = window.getSelection();
      if (!selection?.toString().trim()) {
        closeToolbar();
      }
    }

    container.addEventListener("mouseup", onMouseUp);
    document.addEventListener("keydown", onSelectionKeyDown);
    document.addEventListener("selectionchange", onSelectionChange);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      container.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("keydown", onSelectionKeyDown);
      document.removeEventListener("selectionchange", onSelectionChange);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      updateFrame.cancel();
      selectionFrame.cancel();
    };
  }, [
    getContainer,
    updateSelection,
    closeToolbar,
    scheduleUpdate,
    updateFrame,
    selectionFrame,
  ]);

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
      const target = event.target as Element;
      if (elements.floating && !contains(elements.floating, target)) {
        clearSelection({ shouldRestoreFocus: false });
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (didJumpRef.current) {
          event.preventDefault();
          restoreFocus();
          store.dismissToolbar();
        } else {
          clearSelection();
        }
        return;
      }

      if (
        !focusShortcut ||
        event.defaultPrevented ||
        event.isComposing ||
        !matchesShortcut(event, focusShortcut) ||
        contains(elements.floating, event.target as Element)
      )
        return;

      const { tabStop } = toolbar.state;
      const items = toolbar.api.roving.items();
      const item = (items.find(({ key }) => key === tabStop) ?? items[0])?.el;
      if (!item) return;

      item.focus({ preventScroll: true, focusVisible: true });
      if (activeElement(ownerDocument(item)) === item) {
        didJumpRef.current = true;
        event.preventDefault();
      }
    }

    function onFocusIn(event: FocusEvent) {
      const floating = elements.floating;
      if (!floating || !contains(floating, event.target as Element)) {
        didJumpRef.current = false;
        returnFocusRef.current = null;
        return;
      }

      const relatedTarget = event.relatedTarget;
      if (
        relatedTarget instanceof HTMLElement &&
        !contains(floating, relatedTarget)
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
  }, [
    open,
    elements.floating,
    clearSelection,
    restoreFocus,
    store,
    focusShortcut,
    toolbar,
  ]);

  const element = usePart(
    toolbar,
    "root",
    {},
    {
      render: (partProps) =>
        renderElement(
          "div",
          mergeProps(
            partProps,
            {
              "data-slot": "selection-toolbar",
              "data-state": open ? "open" : "closed",
              role: "toolbar",
              "aria-label": "Text formatting toolbar",
              "aria-keyshortcuts": focusShortcut || undefined,
              "aria-orientation": "horizontal",
              dir,
              className: cn(
                "cn-selection-toolbar transition-none",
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
            props,
          ),
          render,
        ),
    },
  );

  const portalContainer =
    portalContainerProp ?? (mounted ? globalThis.document?.body : null);

  if (!portalContainer || !open) return null;

  const isMeasuring = Boolean(virtualElement) && !isPositioned;
  const isHidden = isMeasuring || Boolean(middlewareData.hide?.referenceHidden);

  return (
    <StoreContext.Provider value={store}>
      {ReactDOM.createPortal(
        <div
          ref={setFloating}
          style={{
            ...floatingStyles,
            transform: isPositioned
              ? floatingStyles.transform
              : "translate(0, -200%)",
            minWidth: "max-content",
            ...(isHidden && {
              visibility: "hidden",
              opacity: 0,
              pointerEvents: "none",
            }),
          }}
          data-state={isPositioned ? "positioned" : "measuring"}
        >
          {element}
        </div>,
        portalContainer,
      )}
    </StoreContext.Provider>
  );
}

interface SelectionToolbarItemProps extends Omit<
  React.ComponentProps<typeof Button>,
  "onSelect" | "onClick" | "onPointerDown" | "onPointerUp"
> {
  onSelect?: (text: string, event: Event) => void;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  onPointerDown?: (event: React.PointerEvent<HTMLButtonElement>) => void;
  onPointerUp?: (event: React.PointerEvent<HTMLButtonElement>) => void;
}

function SelectionToolbarItem({
  onSelect: onSelectProp,
  onClick: onClickProp,
  onPointerDown: onPointerDownProp,
  onPointerUp: onPointerUpProp,
  onKeyDown: onKeyDownProp,
  disabled,
  focusableWhenDisabled,
  className,
  ...props
}: SelectionToolbarItemProps) {
  const store = useStoreContext(ITEM_NAME);

  const propsRef = useValueAsRef({
    onSelect: onSelectProp,
    onClick: onClickProp,
    onPointerDown: onPointerDownProp,
    onPointerUp: onPointerUpProp,
    onKeyDown: onKeyDownProp,
  });

  const pointerTypeRef = React.useRef<React.PointerEvent["pointerType"] | null>(
    null,
  );
  const handledByPointerUpRef = React.useRef(false);

  const onSelect = React.useCallback(
    (item: HTMLElement) => {
      const text = store.state.selectedText;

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
    },
    [propsRef, store],
  );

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
    (event: React.MouseEvent<HTMLElement>) => {
      propsRef.current.onClick?.(event);
      if (event.defaultPrevented) return;

      if (handledByPointerUpRef.current) {
        handledByPointerUpRef.current = false;
        return;
      }

      onSelect(event.currentTarget);
    },
    [propsRef, onSelect],
  );

  const onPointerUp = React.useCallback(
    (event: React.PointerEvent<ItemElement>) => {
      propsRef.current.onPointerUp?.(event);
      if (pointerTypeRef.current === "mouse") {
        handledByPointerUpRef.current = true;
        if (!event.defaultPrevented && !disabled) {
          onSelect(event.currentTarget);
        }
      }
    },
    [propsRef, disabled, onSelect],
  );

  const onKeyDown: SelectionToolbarItemProps["onKeyDown"] = React.useCallback(
    (event) => {
      handledByPointerUpRef.current = false;
      propsRef.current.onKeyDown?.(event);
    },
    [propsRef],
  );

  return usePart(
    selectionToolbar,
    "item",
    { id: React.useId(), disabled, focusableWhenDisabled },
    {
      render: (
        <Button
          variant="ghost"
          size="icon"
          disabled={disabled}
          focusableWhenDisabled={focusableWhenDisabled}
          {...props}
          className={cn(
            "cn-selection-toolbar-item transition-[color,background-color,border-color,box-shadow,translate]",
            className,
          )}
          onPointerDown={onPointerDown}
          onClick={onClick}
          onPointerUp={onPointerUp}
          onKeyDown={onKeyDown}
        />
      ),
    },
    "button",
  );
}

function SelectionToolbarSeparator({ className, render, ...props }: DivProps) {
  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "selection-toolbar-separator",
        role: "separator",
        "aria-orientation": "vertical",
        "aria-hidden": "true",
        className: cn("cn-selection-toolbar-separator", className),
      },
      props,
    ),
    render,
  );
}

export {
  SelectionToolbar,
  SelectionToolbarItem,
  type SelectionToolbarProps,
  SelectionToolbarSeparator,
  useSelectionToolbar,
};
