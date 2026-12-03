"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { NOOP } from "@base-ui/utils/empty";
import { useIsHydrated } from "@base-ui/utils/hydration";
import { ownerDocument } from "@base-ui/utils/owner";
import { activeElement, contains } from "@base-ui/utils/shadowDom";
import { ReactStore, useStore } from "@base-ui/utils/store";
import { useAnimationFrame } from "@base-ui/utils/useAnimationFrame";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { type Timeout, useTimeout } from "@base-ui/utils/useTimeout";
import { useValueAsRef } from "@base-ui/utils/useValueAsRef";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";

import { Button } from "@/registry/bases/base/ui/button";

const ROOT_NAME = "SpeedDial";
const TRIGGER_NAME = "SpeedDialTrigger";
const CONTENT_NAME = "SpeedDialContent";
const ITEM_NAME = "SpeedDialItem";
const ACTION_NAME = "SpeedDialAction";
const LABEL_NAME = "SpeedDialLabel";

const ACTION_SELECT = "speedDial.actionSelect";
const INTERACT_OUTSIDE = "speedDial.interactOutside";
const EVENT_OPTIONS = { bubbles: true, cancelable: true };

const DEFAULT_GAP = 8;
const DEFAULT_OFFSET = 8;
const DEFAULT_ITEM_DELAY = 50;
const DEFAULT_HOVER_CLOSE_DELAY = 100;
const DEFAULT_ANIMATION_DURATION = 200;

type Side = "top" | "right" | "bottom" | "left";
type ActivationMode = "click" | "hover";

interface DivProps
  extends
    Omit<React.ComponentProps<"div">, "children">,
    useRender.ComponentProps<"div"> {}

type RootElement = HTMLDivElement;
type ContentElement = HTMLDivElement;
type TriggerElement = HTMLButtonElement;
type ActionElement = HTMLButtonElement;

interface InteractOutsideEvent extends CustomEvent {
  detail: {
    originalEvent: PointerEvent;
  };
}

function getDataState(open: boolean): string {
  return open ? "open" : "closed";
}

function getTransformOrigin(side: Side): string {
  switch (side) {
    case "top":
      return "bottom center";
    case "bottom":
      return "top center";
    case "left":
      return "right center";
    case "right":
      return "left center";
  }
}

interface SpeedDialState {
  open: boolean;
}

interface SpeedDialStoreContext {
  isOpenControlled: boolean;
  onOpenChange: (open: boolean) => void;
}

const selectors = {
  open: (state: SpeedDialState) => state.open,
};

type SpeedDialStore = ReturnType<typeof createSpeedDialStore>;

function createSpeedDialStore(state: SpeedDialState) {
  const store = new ReactStore<
    SpeedDialState,
    SpeedDialStoreContext,
    typeof selectors
  >(state, { isOpenControlled: false, onOpenChange: NOOP }, selectors);

  function setContext(context: Partial<SpeedDialStoreContext>) {
    Object.assign(store.context, context);
  }

  function setOpen(open: boolean) {
    if (store.state.open === open) return;
    store.context.onOpenChange(open);
    if (!store.context.isOpenControlled) store.set("open", open);
  }

  return Object.assign(store, { setContext, setOpen });
}

const StoreContext = React.createContext<SpeedDialStore | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface NodeData {
  id: string;
  ref: React.RefObject<HTMLElement | null>;
  disabled: boolean;
}

interface SpeedDialContextValue {
  onNodeRegister: (node: NodeData) => void;
  onNodeUnregister: (id: string) => void;
  getNodes: () => NodeData[];
  contentId: string;
  rootRef: React.RefObject<RootElement | null>;
  triggerRef: React.RefObject<TriggerElement | null>;
  isPointerInsideReactTreeRef: React.RefObject<boolean>;
  hoverCloseTimeout: Timeout;
  side: Side;
  activationMode: ActivationMode;
  delay: number;
  disabled: boolean;
}

const SpeedDialContext = React.createContext<SpeedDialContextValue | null>(
  null,
);

function useSpeedDialContext(consumerName: string) {
  const context = React.useContext(SpeedDialContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface SpeedDialProps extends DivProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: Side;
  activationMode?: ActivationMode;
  delay?: number;
  disabled?: boolean;
}

function SpeedDial(props: SpeedDialProps) {
  const {
    open: openProp,
    defaultOpen,
    onOpenChange,
    onPointerDownCapture: onPointerDownCaptureProp,
    side = "top",
    activationMode = "click",
    delay = 250,
    render,
    disabled = false,
    className,
    ref,
    ...rootProps
  } = props;

  const contentId = React.useId();

  const rootRef = React.useRef<RootElement | null>(null);
  const composedRefs = useMergedRefs(ref, rootRef);

  const triggerRef = React.useRef<TriggerElement | null>(null);

  const nodesRef = React.useRef<Map<string, NodeData>>(new Map());
  const isPointerInsideReactTreeRef = React.useRef(false);
  const hoverCloseTimeout = useTimeout();

  const [store] = React.useState(() =>
    createSpeedDialStore({ open: openProp ?? defaultOpen ?? false }),
  );

  const isOpenControlled = openProp !== undefined;

  useIsoLayoutEffect(() => {
    store.setContext({
      isOpenControlled,
      onOpenChange: onOpenChange ?? NOOP,
    });
  });

  useIsoLayoutEffect(() => {
    if (openProp === undefined) return;
    store.set("open", openProp);
  }, [store, openProp]);

  const propsRef = useValueAsRef({
    onPointerDownCapture: onPointerDownCaptureProp,
  });

  const getNodes = React.useCallback(() => {
    return Array.from(nodesRef.current.values())
      .filter((node) => node.ref.current)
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

  const onNodeRegister = React.useCallback((node: NodeData) => {
    nodesRef.current.set(node.id, node);
  }, []);

  const onNodeUnregister = React.useCallback((id: string) => {
    nodesRef.current.delete(id);
  }, []);

  const open = useStore(store, selectors.open);

  const onPointerDownCapture = React.useCallback(
    (event: React.PointerEvent<RootElement>) => {
      propsRef.current?.onPointerDownCapture?.(event);
      if (event.defaultPrevented) return;

      const target = event.target as HTMLElement;
      const nodes = getNodes();
      const isInteractiveElement = nodes.some((node) =>
        contains(node.ref.current, target),
      );

      isPointerInsideReactTreeRef.current = isInteractiveElement;
    },
    [propsRef, getNodes],
  );

  const contextValue = React.useMemo<SpeedDialContextValue>(
    () => ({
      getNodes,
      onNodeRegister,
      onNodeUnregister,
      contentId,
      rootRef,
      triggerRef,
      isPointerInsideReactTreeRef,
      hoverCloseTimeout,
      side,
      activationMode,
      delay,
      disabled,
    }),
    [
      getNodes,
      onNodeRegister,
      onNodeUnregister,
      contentId,
      hoverCloseTimeout,
      side,
      activationMode,
      delay,
      disabled,
    ],
  );

  const element = useRender({
    defaultTagName: "div",
    ref: composedRefs,
    props: {
      ...mergeProps<"div">(
        {
          className: cn("cn-speed-dial", className),
        },
        rootProps,
      ),
      onPointerDownCapture,
    },
    render,
    state: {
      slot: "speed-dial",
      state: getDataState(open),
      disabled,
    },
  });

  return (
    <StoreContext.Provider value={store}>
      <SpeedDialContext.Provider value={contextValue}>
        {element}
      </SpeedDialContext.Provider>
    </StoreContext.Provider>
  );
}

interface SpeedDialTriggerProps extends Omit<
  React.ComponentProps<typeof Button>,
  "onClick" | "onMouseEnter" | "onMouseLeave"
> {
  onClick?: (event: React.MouseEvent<TriggerElement>) => void;
  onMouseEnter?: (event: React.MouseEvent<TriggerElement>) => void;
  onMouseLeave?: (event: React.MouseEvent<TriggerElement>) => void;
}

function SpeedDialTrigger(props: SpeedDialTriggerProps) {
  const {
    onClick: onClickProp,
    onMouseEnter: onMouseEnterProp,
    onMouseLeave: onMouseLeaveProp,
    className,
    disabled: disabledProp,
    id,
    ref,
    ...triggerProps
  } = props;

  const store = useStoreContext(TRIGGER_NAME);

  const {
    onNodeRegister,
    onNodeUnregister,
    contentId,
    hoverCloseTimeout,
    triggerRef,
    activationMode,
    delay,
    disabled,
  } = useSpeedDialContext(TRIGGER_NAME);

  const open = useStore(store, selectors.open);
  const isDisabled = disabledProp || disabled;

  const instanceId = React.useId();
  const triggerId = id ?? instanceId;

  const composedRef = useMergedRefs(ref, triggerRef);
  const hoverOpenTimeout = useTimeout();

  useIsoLayoutEffect(() => {
    onNodeRegister({
      id: triggerId,
      ref: triggerRef,
      disabled: isDisabled,
    });

    return () => {
      onNodeUnregister(triggerId);
    };
  }, [onNodeRegister, onNodeUnregister, triggerId, triggerRef, isDisabled]);

  const onClick = React.useCallback(
    (event: React.MouseEvent<TriggerElement>) => {
      onClickProp?.(event);
      if (event.defaultPrevented) return;

      hoverOpenTimeout.clear();
      hoverCloseTimeout.clear();

      store.setOpen(!open);
    },
    [onClickProp, store, open, hoverOpenTimeout, hoverCloseTimeout],
  );

  const onMouseEnter = React.useCallback(
    (event: React.MouseEvent<TriggerElement>) => {
      onMouseEnterProp?.(event);
      if (event.defaultPrevented || activationMode !== "hover" || isDisabled)
        return;

      hoverCloseTimeout.clear();
      hoverOpenTimeout.start(delay, () => {
        store.setOpen(true);
      });
    },
    [
      onMouseEnterProp,
      activationMode,
      isDisabled,
      store,
      delay,
      hoverOpenTimeout,
      hoverCloseTimeout,
    ],
  );

  const onMouseLeave = React.useCallback(
    (event: React.MouseEvent<TriggerElement>) => {
      onMouseLeaveProp?.(event);
      if (event.defaultPrevented || activationMode !== "hover" || isDisabled)
        return;

      hoverOpenTimeout.clear();
      hoverCloseTimeout.start(DEFAULT_HOVER_CLOSE_DELAY, () => {
        store.setOpen(false);
      });
    },
    [
      onMouseLeaveProp,
      activationMode,
      isDisabled,
      store,
      hoverOpenTimeout,
      hoverCloseTimeout,
    ],
  );

  return (
    <Button
      type="button"
      role="button"
      id={triggerId}
      aria-controls={contentId}
      aria-expanded={open}
      aria-haspopup="menu"
      data-slot="speed-dial-trigger"
      data-state={getDataState(open)}
      disabled={isDisabled}
      size="icon"
      {...triggerProps}
      ref={composedRef}
      className={cn("cn-speed-dial-trigger", className)}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    />
  );
}

interface SpeedDialItemImplContextValue {
  delay: number;
  open: boolean;
}

const SpeedDialItemImplContext =
  React.createContext<SpeedDialItemImplContextValue | null>(null);

function useSpeedDialItemImplContext() {
  return React.useContext(SpeedDialItemImplContext);
}

interface SpeedDialItemImplProps {
  delay: number;
  open: boolean;
  children: React.ReactNode;
}

const SpeedDialItemImpl = React.memo(function SpeedDialItemImpl({
  delay,
  open,
  children,
}: SpeedDialItemImplProps) {
  const contextValue = React.useMemo<SpeedDialItemImplContextValue>(
    () => ({ delay, open }),
    [delay, open],
  );

  return (
    <SpeedDialItemImplContext.Provider value={contextValue}>
      {children}
    </SpeedDialItemImplContext.Provider>
  );
});

const speedDialContentVariants = cva("cn-speed-dial-content", {
  variants: {
    side: {
      top: "cn-speed-dial-content-side-top",
      bottom: "cn-speed-dial-content-side-bottom",
      left: "cn-speed-dial-content-side-left",
      right: "cn-speed-dial-content-side-right",
    },
  },
  defaultVariants: {
    side: "top",
  },
});

interface SpeedDialContentProps
  extends DivProps, VariantProps<typeof speedDialContentVariants> {
  offset?: number;
  gap?: number;
  forceMount?: boolean;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onInteractOutside?: (event: InteractOutsideEvent) => void;
}

function SpeedDialContent(props: SpeedDialContentProps) {
  const {
    offset = DEFAULT_OFFSET,
    gap = DEFAULT_GAP,
    forceMount = false,
    onEscapeKeyDown,
    onInteractOutside,
    onMouseEnter: onMouseEnterProp,
    onMouseLeave: onMouseLeaveProp,
    render,
    className,
    children,
    style,
    ref,
    ...contentProps
  } = props;

  const store = useStoreContext(CONTENT_NAME);
  const open = useStore(store, selectors.open);

  const {
    contentId,
    side,
    getNodes,
    rootRef,
    triggerRef,
    isPointerInsideReactTreeRef,
    hoverCloseTimeout,
    activationMode,
  } = useSpeedDialContext(CONTENT_NAME);

  const contentRef = React.useRef<ContentElement | null>(null);
  const composedRef = useMergedRefs(ref, contentRef);

  const propsRef = useValueAsRef({
    onMouseEnter: onMouseEnterProp,
    onMouseLeave: onMouseLeaveProp,
    onEscapeKeyDown,
    onInteractOutside,
  });

  const orientation =
    side === "top" || side === "bottom" ? "vertical" : "horizontal";

  const transformOrigin = React.useMemo(() => getTransformOrigin(side), [side]);

  const mounted = useIsHydrated();

  const [renderState, setRenderState] = React.useState({
    shouldRender: open,
    animating: false,
  });
  const [prevOpen, setPrevOpen] = React.useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    setRenderState((prev) =>
      open ? { ...prev, shouldRender: true } : { ...prev, animating: false },
    );
  }
  const [position, setPosition] = React.useState<React.CSSProperties>({});

  const openFrame = useAnimationFrame();
  const unmountTimeout = useTimeout();

  React.useEffect(() => {
    if (open) {
      unmountTimeout.clear();
      openFrame.request(() => {
        setRenderState((prev) => ({ ...prev, animating: true }));
      });
      return openFrame.cancel;
    }

    if (forceMount) return;

    const childCount = React.Children.count(children);
    const longestDelay = (childCount - 1) * DEFAULT_ITEM_DELAY;
    unmountTimeout.start(longestDelay + DEFAULT_ANIMATION_DURATION, () => {
      setRenderState((prev) => ({ ...prev, shouldRender: false }));
    });
    return unmountTimeout.clear;
  }, [open, forceMount, children, openFrame, unmountTimeout]);

  const updatePosition = React.useCallback(() => {
    if (!triggerRef.current || !open) return;

    const newPosition: React.CSSProperties = {};

    switch (side) {
      case "top":
        newPosition.bottom = `calc(100% + ${offset}px)`;
        newPosition.right = "0";
        break;
      case "bottom":
        newPosition.top = `calc(100% + ${offset}px)`;
        newPosition.right = "0";
        break;
      case "left":
        newPosition.right = `calc(100% + ${offset}px)`;
        newPosition.top = "0";
        break;
      case "right":
        newPosition.left = `calc(100% + ${offset}px)`;
        newPosition.top = "0";
        break;
    }

    setPosition((prev) => {
      const hasChanged = Object.keys(newPosition).some((key) => {
        const k = key as keyof typeof newPosition;
        return prev[k] !== newPosition[k];
      });
      return hasChanged ? newPosition : prev;
    });
  }, [triggerRef, open, side, offset]);

  useIsoLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  React.useEffect(() => {
    if (!open) return;

    const doc = ownerDocument(contentRef.current);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        propsRef.current?.onEscapeKeyDown?.(event);
        if (event.defaultPrevented) return;

        store.setOpen(false);
      }

      if (event.key === "Tab") {
        const focusableElements = getNodes()
          .filter((node) => !node.disabled)
          .map((node) => node.ref.current);

        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        const focusedElement = activeElement(doc);

        if (event.shiftKey) {
          if (focusedElement === firstElement) {
            store.setOpen(false);
          }
        } else {
          if (focusedElement === lastElement) {
            store.setOpen(false);
          }
        }
      }
    };

    doc.addEventListener("keydown", onKeyDown);
    return () => doc.removeEventListener("keydown", onKeyDown);
  }, [open, propsRef, store, getNodes]);

  const onClickRef = React.useRef<() => void>(NOOP);
  const pointerDownTimeout = useTimeout();

  React.useEffect(() => {
    if (!open) return;

    const doc = ownerDocument(contentRef.current);

    isPointerInsideReactTreeRef.current = false;

    const onPointerDown = (event: PointerEvent) => {
      if (event.target && !isPointerInsideReactTreeRef.current) {
        const target = event.target as HTMLElement;
        const isOutside = !contains(rootRef.current, target);

        function onDismiss() {
          if (isOutside) {
            const interactEvent = new CustomEvent(INTERACT_OUTSIDE, {
              ...EVENT_OPTIONS,
              detail: { originalEvent: event },
            }) as InteractOutsideEvent;

            propsRef.current?.onInteractOutside?.(interactEvent);
            if (interactEvent.defaultPrevented) return;
          }

          store.setOpen(false);
        }

        if (event.pointerType === "touch") {
          doc.removeEventListener("click", onClickRef.current);
          onClickRef.current = onDismiss;
          doc.addEventListener("click", onClickRef.current, {
            once: true,
          });
        } else {
          onDismiss();
        }
      } else {
        doc.removeEventListener("click", onClickRef.current);
      }
      isPointerInsideReactTreeRef.current = false;
    };

    pointerDownTimeout.start(0, () => {
      doc.addEventListener("pointerdown", onPointerDown);
    });

    return () => {
      pointerDownTimeout.clear();
      doc.removeEventListener("pointerdown", onPointerDown);
      doc.removeEventListener("click", onClickRef.current);
    };
  }, [
    open,
    rootRef,
    isPointerInsideReactTreeRef,
    propsRef,
    store,
    pointerDownTimeout,
  ]);

  const onMouseEnter = React.useCallback(
    (event: React.MouseEvent<ContentElement>) => {
      propsRef.current?.onMouseEnter?.(event);
      if (event.defaultPrevented || activationMode !== "hover") return;

      hoverCloseTimeout.clear();
    },
    [propsRef, hoverCloseTimeout, activationMode],
  );

  const onMouseLeave = React.useCallback(
    (event: React.MouseEvent<ContentElement>) => {
      propsRef.current?.onMouseLeave?.(event);
      if (event.defaultPrevented || activationMode !== "hover") return;

      hoverCloseTimeout.start(DEFAULT_HOVER_CLOSE_DELAY, () => {
        store.setOpen(false);
      });
    },
    [propsRef, hoverCloseTimeout, store, activationMode],
  );

  const contentStyle = React.useMemo<React.CSSProperties>(
    () => ({
      "--speed-dial-gap": `${gap}px`,
      "--speed-dial-offset": `${offset}px`,
      "--speed-dial-transform-origin": transformOrigin,
      ...position,
      ...style,
    }),
    [gap, offset, transformOrigin, position, style],
  );

  const processedChildren = React.useMemo(() => {
    const totalChildren = React.Children.count(children);
    return React.Children.map(children, (child, index) => {
      if (!React.isValidElement(child)) return child;

      const delay = renderState.animating
        ? index * DEFAULT_ITEM_DELAY
        : (totalChildren - index - 1) * DEFAULT_ITEM_DELAY;

      return (
        <SpeedDialItemImpl
          key={child.key ?? index}
          delay={delay}
          open={renderState.animating}
        >
          {child}
        </SpeedDialItemImpl>
      );
    });
  }, [children, renderState.animating]);

  const element = useRender({
    defaultTagName: "div",
    ref: composedRef,
    props: {
      ...mergeProps<"div">(
        {
          id: contentId,
          role: "menu",
          "aria-orientation": orientation,
          className: cn(speedDialContentVariants({ side, className })),
          style: contentStyle,
          children: processedChildren,
        },
        contentProps,
      ),
      onMouseEnter,
      onMouseLeave,
    },
    render,
    state: {
      slot: "speed-dial-content",
      state: getDataState(renderState.animating),
      orientation,
      side,
    },
  });

  const shouldMount = forceMount || renderState.shouldRender;

  if (!mounted || !shouldMount) return null;

  return element;
}

const speedDialItemVariants = cva("cn-speed-dial-item", {
  variants: {
    side: {
      top: "cn-speed-dial-item-side-top",
      bottom: "cn-speed-dial-item-side-bottom",
      left: "cn-speed-dial-item-side-left",
      right: "cn-speed-dial-item-side-right",
    },
  },
  compoundVariants: [
    {
      side: "top",
      className: "data-[state=closed]:translate-y-2",
    },
    {
      side: "bottom",
      className: "data-[state=closed]:-translate-y-2",
    },
    {
      side: "left",
      className: "data-[state=closed]:translate-x-2",
    },
    {
      side: "right",
      className: "data-[state=closed]:-translate-x-2",
    },
  ],
  defaultVariants: {
    side: "top",
  },
});

interface SpeedDialItemContextValue {
  actionId: string;
  labelId: string;
}

const SpeedDialItemContext =
  React.createContext<SpeedDialItemContextValue | null>(null);

function useSpeedDialItemContext(consumerName: string) {
  const context = React.useContext(SpeedDialItemContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ITEM_NAME}\``);
  }
  return context;
}

function SpeedDialItem(props: DivProps) {
  const { render, className, style, children, ...itemProps } = props;

  const { side } = useSpeedDialContext(ITEM_NAME);
  const itemImplContext = useSpeedDialItemImplContext();
  const delay = itemImplContext?.delay ?? 0;
  const open = itemImplContext?.open ?? false;

  const actionId = React.useId();
  const labelId = React.useId();

  const contextValue = React.useMemo<SpeedDialItemContextValue>(
    () => ({ actionId, labelId }),
    [actionId, labelId],
  );

  const itemStyle = React.useMemo<React.CSSProperties>(
    () => ({
      "--speed-dial-animation-duration": `${DEFAULT_ANIMATION_DURATION}ms`,
      "--speed-dial-delay": `${delay}ms`,
      ...style,
    }),
    [delay, style],
  );

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        role: "none",
        className: cn(speedDialItemVariants({ side, className })),
        style: itemStyle,
        children,
      },
      itemProps,
    ),
    render,
    state: {
      slot: "speed-dial-item",
      state: getDataState(open),
      side,
    },
  });

  return (
    <SpeedDialItemContext.Provider value={contextValue}>
      {element}
    </SpeedDialItemContext.Provider>
  );
}

interface SpeedDialActionProps extends Omit<
  React.ComponentProps<typeof Button>,
  "onSelect" | "onClick"
> {
  onSelect?: (event: Event) => void;
  onClick?: (event: React.MouseEvent<ActionElement>) => void;
}

function SpeedDialAction(props: SpeedDialActionProps) {
  const {
    onSelect,
    onClick: onClickProp,
    className,
    disabled,
    id,
    ref,
    ...actionProps
  } = props;

  const propsRef = useValueAsRef({
    onClick: onClickProp,
    onSelect,
  });

  const store = useStoreContext(ACTION_NAME);

  const { onNodeRegister, onNodeUnregister } = useSpeedDialContext(ACTION_NAME);
  const { actionId: itemActionId, labelId } =
    useSpeedDialItemContext(ACTION_NAME);

  const actionId = id ?? itemActionId;

  const actionRef = React.useRef<ActionElement | null>(null);
  const composedRefs = useMergedRefs(ref, actionRef);

  useIsoLayoutEffect(() => {
    onNodeRegister({
      id: actionId,
      ref: actionRef,
      disabled: !!disabled,
    });

    return () => {
      onNodeUnregister(actionId);
    };
  }, [onNodeRegister, onNodeUnregister, actionId, disabled]);

  const onClick = React.useCallback(
    (event: React.MouseEvent<ActionElement>) => {
      propsRef.current?.onClick?.(event);
      if (event.defaultPrevented) return;

      const action = actionRef.current;
      if (!action) return;

      const actionSelectEvent = new CustomEvent(ACTION_SELECT, EVENT_OPTIONS);

      action.addEventListener(
        ACTION_SELECT,
        (event) => propsRef.current?.onSelect?.(event),
        {
          once: true,
        },
      );

      action.dispatchEvent(actionSelectEvent);
      if (actionSelectEvent.defaultPrevented) return;

      store.setOpen(false);
    },
    [propsRef, store],
  );

  return (
    <Button
      type="button"
      role="menuitem"
      id={actionId}
      aria-labelledby={labelId}
      data-slot="speed-dial-action"
      variant="outline"
      size="icon"
      disabled={disabled}
      ref={composedRefs}
      {...actionProps}
      className={cn("cn-speed-dial-action", className)}
      onClick={onClick}
    />
  );
}

function SpeedDialLabel({ render, className, ...props }: DivProps) {
  const { labelId } = useSpeedDialItemContext(LABEL_NAME);

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        id: labelId,
        className: cn("cn-speed-dial-label", className),
      },
      props,
    ),
    render,
    state: {
      slot: "speed-dial-label",
    },
  });
}

export {
  SpeedDial,
  SpeedDialAction,
  SpeedDialContent,
  SpeedDialItem,
  SpeedDialLabel,
  type SpeedDialProps,
  SpeedDialTrigger,
};
