"use client";

import { ReactStore, useStore } from "@base-ui/utils/store";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import {
  mergeProps,
  renderElement,
  type RenderProp,
} from "@ui-sdk/react/primitive";
import { cva } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";

type Direction = "ltr" | "rtl";
type Orientation = "horizontal" | "vertical";
type Variant = "default" | "alternate";
type Status = "completed" | "active" | "pending";

type ItemElement = HTMLDivElement;

const ROOT_NAME = "Timeline";
const ITEM_NAME = "TimelineItem";
const DOT_NAME = "TimelineDot";
const CONNECTOR_NAME = "TimelineConnector";
const CONTENT_NAME = "TimelineContent";

function getItemStatus(itemIndex: number, activeIndex?: number): Status {
  if (activeIndex === undefined) return "pending";
  if (itemIndex < activeIndex) return "completed";
  if (itemIndex === activeIndex) return "active";
  return "pending";
}

function getSortedEntries(
  entries: [string, React.RefObject<ItemElement | null>][],
) {
  return entries.sort((a, b) => {
    const elementA = a[1].current;
    const elementB = b[1].current;
    if (!elementA || !elementB) return 0;
    const position = elementA.compareDocumentPosition(elementB);
    if (position & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (position & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  });
}

interface StoreState {
  items: Map<string, React.RefObject<ItemElement | null>>;
}

function getItemIndex(state: StoreState, id: string) {
  const sortedEntries = getSortedEntries(Array.from(state.items.entries()));
  return sortedEntries.findIndex(([key]) => key === id);
}

const selectors = {
  itemIndex: getItemIndex,
  nextItemStatus: (
    state: StoreState,
    id: string,
    activeIndex: number | undefined,
  ): Status | undefined => {
    const currentIndex = getItemIndex(state, id);
    if (currentIndex === -1 || currentIndex === state.items.size - 1) {
      return undefined;
    }

    return getItemStatus(currentIndex + 1, activeIndex);
  },
};

type Store = ReturnType<typeof createStore>;

function createStore() {
  const store = new ReactStore<StoreState, object, typeof selectors>(
    { items: new Map() },
    {},
    selectors,
  );
  const renderOrder = new Map<string, number>();

  function getRenderIndex(id: string) {
    const index = renderOrder.get(id) ?? renderOrder.size;
    renderOrder.set(id, index);
    return index;
  }

  function registerItem(id: string, ref: React.RefObject<ItemElement | null>) {
    const items = new Map(store.state.items);
    items.set(id, ref);
    store.set("items", items);
  }

  function unregisterItem(id: string) {
    const items = new Map(store.state.items);
    items.delete(id);
    store.set("items", items);
    renderOrder.delete(id);
  }

  return Object.assign(store, { getRenderIndex, registerItem, unregisterItem });
}

const StoreContext = React.createContext<Store | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface TimelineContextValue {
  dir: Direction | undefined;
  orientation: Orientation;
  variant: Variant;
  activeIndex?: number;
}

const TimelineContext = React.createContext<TimelineContextValue | null>(null);

function useTimelineContext(consumerName: string) {
  const context = React.useContext(TimelineContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

const timelineVariants = cva("cn-timeline", {
  variants: {
    orientation: {
      vertical: "cn-timeline-orientation-vertical",
      horizontal: "cn-timeline-orientation-horizontal",
    },
    variant: {
      default: "",
      alternate: "",
    },
  },
  compoundVariants: [
    {
      orientation: "vertical",
      variant: "default",
      class: "gap-6",
    },
    {
      orientation: "horizontal",
      variant: "default",
      class: "gap-8",
    },
    {
      orientation: "vertical",
      variant: "alternate",
      class: "relative w-full gap-3",
    },
    {
      orientation: "horizontal",
      variant: "alternate",
      class: "items-center gap-4",
    },
  ],
  defaultVariants: {
    orientation: "vertical",
    variant: "default",
  },
});

interface TimelineProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
  dir?: Direction;
  orientation?: Orientation;
  variant?: Variant;
  activeIndex?: number;
}

function Timeline({
  orientation = "vertical",
  variant = "default",
  dir,
  activeIndex,
  render,
  className,
  ...props
}: TimelineProps) {
  const [store] = React.useState(createStore);

  const contextValue = React.useMemo<TimelineContextValue>(
    () => ({
      dir,
      orientation,
      variant,
      activeIndex,
    }),
    [dir, orientation, variant, activeIndex],
  );

  const element = renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "timeline",
        "data-orientation": orientation,
        "data-variant": variant,
        role: "list",
        "aria-orientation": orientation,
        dir,
        className: cn(timelineVariants({ orientation, variant, className })),
      },
      props,
    ),
    render,
    { slot: "timeline", orientation, variant },
  );

  return (
    <StoreContext.Provider value={store}>
      <TimelineContext.Provider value={contextValue}>
        {element}
      </TimelineContext.Provider>
    </StoreContext.Provider>
  );
}

interface TimelineItemContextValue {
  id: string;
  index: number;
  isRegistered: boolean;
  status: Status;
  isAlternateRight: boolean;
}

const TimelineItemContext =
  React.createContext<TimelineItemContextValue | null>(null);

function useTimelineItemContext(consumerName: string) {
  const context = React.useContext(TimelineItemContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ITEM_NAME}\``);
  }
  return context;
}

const timelineItemVariants = cva("cn-timeline-item", {
  variants: {
    orientation: {
      vertical: "",
      horizontal: "",
    },
    variant: {
      default: "",
      alternate: "",
    },
    isAlternateRight: {
      true: "",
      false: "",
    },
  },
  compoundVariants: [
    {
      orientation: "vertical",
      variant: "default",
      class: "gap-3 pb-8 last:pb-0",
    },
    {
      orientation: "horizontal",
      variant: "default",
      class: "flex-col gap-3",
    },
    {
      orientation: "vertical",
      variant: "alternate",
      isAlternateRight: false,
      class: "w-1/2 gap-3 pr-6 pb-12 last:pb-0",
    },
    {
      orientation: "vertical",
      variant: "alternate",
      isAlternateRight: true,
      class: "ml-auto w-1/2 flex-row-reverse gap-3 pb-12 pl-6 last:pb-0",
    },
    {
      orientation: "horizontal",
      variant: "alternate",
      class: "grid min-w-0 grid-rows-[1fr_auto_1fr] gap-3",
    },
  ],
  defaultVariants: {
    orientation: "vertical",
    variant: "default",
    isAlternateRight: false,
  },
});

interface TimelineItemProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
}

function TimelineItem({
  render,
  className,
  id,
  ref,
  ...props
}: TimelineItemProps) {
  const { dir, orientation, variant, activeIndex } =
    useTimelineContext(ITEM_NAME);
  const store = useStoreContext(ITEM_NAME);

  const instanceId = React.useId();
  const itemId = id ?? instanceId;
  const itemRef = React.useRef<ItemElement | null>(null);
  const composedRef = useMergedRefs(ref, itemRef);

  const registeredIndex = useStore(store, selectors.itemIndex, itemId);
  const itemIndex =
    registeredIndex === -1 ? store.getRenderIndex(itemId) : registeredIndex;
  const isRegistered = registeredIndex !== -1;

  const status = React.useMemo<Status>(() => {
    return getItemStatus(itemIndex, activeIndex);
  }, [activeIndex, itemIndex]);

  useIsoLayoutEffect(() => {
    store.registerItem(itemId, itemRef);
    return () => {
      store.unregisterItem(itemId);
    };
  }, [itemId, store]);

  const isAlternateRight = variant === "alternate" && itemIndex % 2 === 1;

  const itemContextValue = React.useMemo<TimelineItemContextValue>(
    () => ({
      id: itemId,
      index: itemIndex,
      isRegistered,
      status,
      isAlternateRight,
    }),
    [itemId, itemIndex, isRegistered, status, isAlternateRight],
  );

  const element = renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "timeline-item",
        "data-status": status,
        "data-orientation": orientation,
        "data-alternate-right": isAlternateRight ? "" : undefined,
        role: "listitem",
        "aria-current": status === "active" ? "step" : undefined,
        id: itemId,
        dir,
        ref: composedRef,
        className: cn(
          timelineItemVariants({
            orientation,
            variant,
            isAlternateRight,
            className,
          }),
        ),
      },
      props,
    ),
    render,
    {
      slot: "timeline-item",
      status,
      orientation,
      "alternate-right": isAlternateRight,
    },
  );

  return (
    <TimelineItemContext.Provider value={itemContextValue}>
      {element}
    </TimelineItemContext.Provider>
  );
}

const timelineContentVariants = cva("cn-timeline-content", {
  variants: {
    orientation: {
      vertical: "",
      horizontal: "",
    },
    variant: {
      default: "",
      alternate: "",
    },
    isAlternateRight: {
      true: "",
      false: "",
    },
  },
  compoundVariants: [
    {
      variant: "alternate",
      orientation: "vertical",
      isAlternateRight: false,
      class: "text-right",
    },
    {
      variant: "alternate",
      orientation: "horizontal",
      isAlternateRight: false,
      class: "row-start-3 pt-2",
    },
    {
      variant: "alternate",
      orientation: "horizontal",
      isAlternateRight: true,
      class: "row-start-1 pb-2",
    },
  ],
  defaultVariants: {
    orientation: "vertical",
    variant: "default",
    isAlternateRight: false,
  },
});

interface TimelineContentProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
}

function TimelineContent({
  render,
  className,
  ...props
}: TimelineContentProps) {
  const { variant, orientation } = useTimelineContext(CONTENT_NAME);
  const { status, isAlternateRight } = useTimelineItemContext(CONTENT_NAME);

  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "timeline-content",
        "data-status": status,
        className: cn(
          timelineContentVariants({
            orientation,
            variant,
            isAlternateRight,
            className,
          }),
        ),
      },
      props,
    ),
    render,
    { slot: "timeline-content", status },
  );
}

const timelineDotVariants = cva("cn-timeline-dot", {
  variants: {
    status: {
      completed: "cn-timeline-dot-status-completed",
      active: "cn-timeline-dot-status-active",
      pending: "cn-timeline-dot-status-pending",
    },
    orientation: {
      vertical: "",
      horizontal: "",
    },
    variant: {
      default: "",
      alternate: "",
    },
    isAlternateRight: {
      true: "",
      false: "",
    },
  },
  compoundVariants: [
    {
      variant: "alternate",
      orientation: "vertical",
      isAlternateRight: false,
      class:
        "absolute -right-[calc(var(--timeline-dot-size)/2-var(--timeline-connector-thickness)/2)] bg-background",
    },
    {
      variant: "alternate",
      orientation: "vertical",
      isAlternateRight: true,
      class:
        "absolute -left-[calc(var(--timeline-dot-size)/2-var(--timeline-connector-thickness)/2)] bg-background",
    },
    {
      variant: "alternate",
      orientation: "horizontal",
      class: "row-start-2 bg-background",
    },
    {
      variant: "alternate",
      status: "completed",
      class: "bg-background",
    },
    {
      variant: "alternate",
      status: "active",
      class: "bg-background",
    },
  ],
  defaultVariants: {
    status: "pending",
    orientation: "vertical",
    variant: "default",
    isAlternateRight: false,
  },
});

interface TimelineDotProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
}

function TimelineDot({ render, className, ...props }: TimelineDotProps) {
  const { orientation, variant } = useTimelineContext(DOT_NAME);
  const { status, isAlternateRight } = useTimelineItemContext(DOT_NAME);

  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "timeline-dot",
        "data-status": status,
        "data-orientation": orientation,
        className: cn(
          timelineDotVariants({
            status,
            orientation,
            variant,
            isAlternateRight,
            className,
          }),
        ),
      },
      props,
    ),
    render,
    { slot: "timeline-dot", status, orientation },
  );
}

const timelineConnectorVariants = cva("cn-timeline-connector", {
  variants: {
    isCompleted: {
      true: "cn-timeline-connector-is-completed-true",
      false: "cn-timeline-connector-is-completed-false",
    },
    orientation: {
      vertical: "",
      horizontal: "",
    },
    variant: {
      default: "",
      alternate: "",
    },
    isAlternateRight: {
      true: "",
      false: "",
    },
  },
  compoundVariants: [
    {
      orientation: "vertical",
      variant: "default",
      class:
        "start-[calc(var(--timeline-dot-size)/2-var(--timeline-connector-thickness)/2)] top-3 h-[calc(100%+0.5rem)] w-[var(--timeline-connector-thickness)]",
    },
    {
      orientation: "horizontal",
      variant: "default",
      class:
        "start-3 top-[calc(var(--timeline-dot-size)/2-var(--timeline-connector-thickness)/2)] h-[var(--timeline-connector-thickness)] w-[calc(100%+0.5rem)]",
    },
    {
      orientation: "vertical",
      variant: "alternate",
      isAlternateRight: false,
      class:
        "top-2 -right-[calc(var(--timeline-connector-thickness)/2)] h-full w-[var(--timeline-connector-thickness)]",
    },
    {
      orientation: "vertical",
      variant: "alternate",
      isAlternateRight: true,
      class:
        "top-2 -left-[calc(var(--timeline-connector-thickness)/2)] h-full w-[var(--timeline-connector-thickness)]",
    },
    {
      orientation: "horizontal",
      variant: "alternate",
      class:
        "top-[calc(var(--timeline-dot-size)/2-var(--timeline-connector-thickness)/2)] left-3 row-start-2 h-[var(--timeline-connector-thickness)] w-[calc(100%+0.5rem)]",
    },
  ],
  defaultVariants: {
    isCompleted: false,
    orientation: "vertical",
    variant: "default",
    isAlternateRight: false,
  },
});

interface TimelineConnectorProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
  forceMount?: boolean;
}

function TimelineConnector({
  render,
  forceMount,
  className,
  ...props
}: TimelineConnectorProps) {
  const { orientation, variant, activeIndex } =
    useTimelineContext(CONNECTOR_NAME);
  const { id, index, isRegistered, status, isAlternateRight } =
    useTimelineItemContext(CONNECTOR_NAME);

  const store = useStoreContext(CONNECTOR_NAME);
  const registeredNextStatus = useStore(
    store,
    selectors.nextItemStatus,
    id,
    activeIndex,
  );
  const nextItemStatus = isRegistered
    ? registeredNextStatus
    : getItemStatus(index + 1, activeIndex);

  const isLastItem = nextItemStatus === undefined;
  const isConnectorCompleted =
    nextItemStatus === "completed" || nextItemStatus === "active";

  const element = renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "timeline-connector",
        "data-completed": isConnectorCompleted ? "" : undefined,
        "data-status": status,
        "data-orientation": orientation,
        "aria-hidden": "true",
        className: cn(
          timelineConnectorVariants({
            isCompleted: isConnectorCompleted,
            orientation,
            variant,
            isAlternateRight,
            className,
          }),
          !isRegistered &&
            !forceMount &&
            "in-[[data-slot=timeline-item]:last-child]:hidden",
        ),
      },
      props,
    ),
    render,
    {
      slot: "timeline-connector",
      completed: isConnectorCompleted,
      status,
      orientation,
    },
  );

  if (!forceMount && isLastItem) return null;

  return element;
}

interface TimelineHeaderProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
}

function TimelineHeader({ render, className, ...props }: TimelineHeaderProps) {
  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "timeline-header",
        className: cn("cn-timeline-header", className),
      },
      props,
    ),
    render,
    { slot: "timeline-header" },
  );
}

interface TimelineTitleProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
}

function TimelineTitle({ render, className, ...props }: TimelineTitleProps) {
  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "timeline-title",
        className: cn("cn-timeline-title cn-font-heading", className),
      },
      props,
    ),
    render,
    { slot: "timeline-title" },
  );
}

interface TimelineDescriptionProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
}

function TimelineDescription({
  render,
  className,
  ...props
}: TimelineDescriptionProps) {
  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "timeline-description",
        className: cn("cn-timeline-description", className),
      },
      props,
    ),
    render,
    { slot: "timeline-description" },
  );
}

interface TimelineTimeProps extends React.ComponentProps<"time"> {
  render?: RenderProp;
}

function TimelineTime({ render, className, ...props }: TimelineTimeProps) {
  return renderElement(
    "time",
    mergeProps(
      {
        "data-slot": "timeline-time",
        className: cn("cn-timeline-time", className),
      },
      props,
    ),
    render,
    { slot: "timeline-time" },
  );
}

export {
  Timeline,
  TimelineConnector,
  TimelineContent,
  TimelineDescription,
  TimelineDot,
  TimelineHeader,
  TimelineItem,
  type TimelineProps,
  TimelineTime,
  TimelineTitle,
};
