"use client";

import { ownerDocument } from "@base-ui/utils/owner";
import { useControlled } from "@base-ui/utils/useControlled";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useStableCallback } from "@base-ui/utils/useStableCallback";
import { useTimeout } from "@base-ui/utils/useTimeout";
import {
  elementScroll,
  measureElement,
  useVirtualizer,
  type VirtualItem,
  type Virtualizer,
} from "@tanstack/react-virtual";
import { cn } from "cn";
import * as React from "react";

import { Button } from "@/registry/bases/ui-sdk/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/registry/bases/ui-sdk/ui/input-group";
import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const LINE_HEIGHT = 20;
const OVERSCAN = 8;
const SCROLL_END_DELAY = 200;
const SCROLL_UP_KEYS = ["ArrowUp", "PageUp", "Home"];

const numberFormat = new Intl.NumberFormat("en-US");

function getPlural(count: number, one: string, other: string) {
  return `${numberFormat.format(count)} ${count === 1 ? one : other}`;
}

function getFilterSource(filter: string) {
  return filter.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
}

/** Returns the index of the first number that is at least `target`. */
function getLowerBound(numbers: readonly number[], target: number) {
  let low = 0;
  let high = numbers.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if ((numbers[middle] ?? 0) < target) low = middle + 1;
    else high = middle;
  }
  return low;
}

// Whether to scroll by as much as a line's height changed. The virtualizer's own
// rule compares positions from before the last lines were measured, and also
// scrolls a log that follows its end or just became shorter.
function getIsHeightCompensated(
  { index, key }: VirtualItem,
  _delta: number,
  instance: Virtualizer<HTMLDivElement, Element>,
) {
  const { options, scrollOffset, scrollDirection } = instance;
  if (options.anchorTo !== "end" || scrollOffset === null) return false;
  if (scrollOffset >= instance.getTotalSize()) return false;

  const line = instance.measurementsCache[index];
  if (!line) return false;
  return instance.itemSizeCache.has(key)
    ? line.end <= scrollOffset && scrollDirection !== "backward"
    : line.start < scrollOffset;
}

interface LineSource {
  lines: readonly unknown[];
  firstLineNumber: number;
  filter: string;
  lineTextKey?: string | number;
}

function createLineMatcher() {
  let previous: LineSource = { lines: [], firstLineNumber: 1, filter: "" };
  let previousMatches: readonly number[] = [];

  // Only lines that changed since the last call are searched again.
  function getUnchangedEnd(source: LineSource) {
    const { lines, firstLineNumber } = source;
    const offset = firstLineNumber - previous.firstLineNumber;
    const isSameSearch =
      source.filter === previous.filter &&
      source.lineTextKey === previous.lineTextKey;
    if (!isSameSearch || offset < 0) return firstLineNumber;

    let index = 0;
    while (
      index < lines.length &&
      index + offset < previous.lines.length &&
      lines[index] === previous.lines[index + offset]
    ) {
      index++;
    }
    return firstLineNumber + index;
  }

  return function getMatches(
    source: LineSource,
    getLineText: (line: unknown) => string,
  ) {
    const { lines, firstLineNumber, filter } = source;
    const pattern = new RegExp(getFilterSource(filter), "iu");
    const end = firstLineNumber + lines.length;
    const unchangedEnd = getUnchangedEnd(source);
    const matches = previousMatches.slice(
      getLowerBound(previousMatches, firstLineNumber),
      getLowerBound(previousMatches, unchangedEnd),
    );
    for (let number = unchangedEnd; number < end; number++) {
      if (pattern.test(getLineText(lines[number - firstLineNumber]))) {
        matches.push(number);
      }
    }
    previous = source;
    previousMatches = matches;
    return matches;
  };
}

interface TailViewContextValue {
  lines: readonly unknown[];
  firstLineNumber: number;
  matches: readonly number[] | null;
  getLineText: (line: unknown) => string;
  filter: string;
  onFilterChange: (filter: string) => void;
  isFollowing: boolean;
  onFollowChange: (isFollowing: boolean) => void;
  newCount: number;
  viewportRef: React.RefObject<HTMLDivElement | null>;
}

const TailViewContext = React.createContext<TailViewContextValue | null>(null);

function useTailView(name: string) {
  const context = React.useContext(TailViewContext);
  if (!context) {
    throw new Error(`\`${name}\` must be used within \`TailView\`.`);
  }
  return context;
}

const TailViewLineNumberContext = React.createContext<number | null>(null);

interface TailViewProps<TLine> extends React.ComponentProps<"div"> {
  lines: readonly TLine[];
  firstLineNumber?: number;
  getLineText?: (line: TLine) => string;
  lineTextKey?: string | number;
  filter?: string;
  defaultFilter?: string;
  onFilterChange?: (filter: string) => void;
  follow?: boolean;
  defaultFollow?: boolean;
  onFollowChange?: (follow: boolean) => void;
}

function TailView<TLine>({
  lines,
  firstLineNumber = 1,
  getLineText = String,
  lineTextKey,
  filter: filterProp,
  defaultFilter = "",
  onFilterChange: onFilterChangeProp,
  follow: followProp,
  defaultFollow = true,
  onFollowChange: onFollowChangeProp,
  className,
  ...props
}: TailViewProps<TLine>) {
  const [filter, setFilter] = useControlled({
    controlled: filterProp,
    default: defaultFilter,
    name: "TailView",
    state: "filter",
  });
  const [isFollowing, setIsFollowing] = useControlled({
    controlled: followProp,
    default: defaultFollow,
    name: "TailView",
    state: "follow",
  });
  const viewportRef = React.useRef<HTMLDivElement>(null);

  const end = firstLineNumber + lines.length;
  const [seenEnd, setSeenEnd] = React.useState(end);
  if (seenEnd !== end && (isFollowing || end < seenEnd)) setSeenEnd(end);

  const [getMatches] = React.useState(createLineMatcher);
  const getText = getLineText as (line: unknown) => string;
  const matches = React.useMemo(
    () =>
      filter === ""
        ? null
        : getMatches({ lines, firstLineNumber, filter, lineTextKey }, getText),
    [getMatches, lines, firstLineNumber, filter, lineTextKey, getText],
  );
  const newCount = matches
    ? matches.length - getLowerBound(matches, seenEnd)
    : Math.max(0, end - seenEnd);

  const onFilterChange = useStableCallback((nextFilter: string) => {
    setFilter(nextFilter);
    onFilterChangeProp?.(nextFilter);
  });
  const onFollowChange = useStableCallback((nextIsFollowing: boolean) => {
    if (nextIsFollowing === isFollowing) return;
    setIsFollowing(nextIsFollowing);
    onFollowChangeProp?.(nextIsFollowing);
  });

  const context = React.useMemo<TailViewContextValue>(
    () => ({
      lines,
      firstLineNumber,
      matches,
      getLineText: getText,
      filter,
      onFilterChange,
      isFollowing,
      onFollowChange,
      newCount,
      viewportRef,
    }),
    [
      lines,
      firstLineNumber,
      matches,
      getText,
      filter,
      onFilterChange,
      isFollowing,
      onFollowChange,
      newCount,
    ],
  );

  return (
    <TailViewContext.Provider value={context}>
      <div
        data-slot="tail-view"
        data-following={isFollowing ? "" : undefined}
        className={cn("cn-tail-view", className)}
        {...props}
      />
    </TailViewContext.Provider>
  );
}

function TailViewToolbar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="tail-view-toolbar"
      className={cn("cn-tail-view-toolbar", className)}
      {...props}
    />
  );
}

function TailViewFilter({
  className,
  children,
  placeholder = "Filter lines",
  "aria-label": ariaLabel = placeholder,
  onChange,
  ...props
}: Omit<
  React.ComponentProps<typeof InputGroupInput>,
  "value" | "defaultValue" | "children"
> & { children?: React.ReactNode }) {
  const { filter, onFilterChange } = useTailView("TailViewFilter");

  return (
    <InputGroup
      data-slot="tail-view-filter"
      className={cn("cn-tail-view-filter", className)}
    >
      <InputGroupAddon>
        <IconPlaceholder
          lucide="SearchIcon"
          tabler="IconSearch"
          hugeicons="Search01Icon"
          phosphor="MagnifyingGlassIcon"
          remixicon="RiSearchLine"
          aria-hidden="true"
        />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        aria-label={ariaLabel}
        {...props}
        value={filter}
        onChange={(event) => {
          onChange?.(event);
          onFilterChange(event.target.value);
        }}
      />
      {children && (
        <InputGroupAddon align="inline-end">{children}</InputGroupAddon>
      )}
    </InputGroup>
  );
}

interface TailViewStatusState {
  count: number;
  total: number;
  filter: string;
  isFollowing: boolean;
}

function getStatusText({ count, filter, isFollowing }: TailViewStatusState) {
  const countText =
    filter === ""
      ? getPlural(count, "line", "lines")
      : getPlural(count, "match", "matches");
  return `${countText} · ${isFollowing ? "following" : "paused"}`;
}

interface TailViewStatusProps extends Omit<
  React.ComponentProps<"div">,
  "children"
> {
  children?: (state: TailViewStatusState) => React.ReactNode;
}

function TailViewStatus({
  className,
  children = getStatusText,
  ...props
}: TailViewStatusProps) {
  const { lines, matches, filter, isFollowing } = useTailView("TailViewStatus");
  const state: TailViewStatusState = {
    count: matches?.length ?? lines.length,
    total: lines.length,
    filter,
    isFollowing,
  };

  // The count changes with every line, so it's announced only with a new filter
  // or when following pauses or resumes.
  const [announced, setAnnounced] = React.useState(state);
  if (announced.filter !== filter || announced.isFollowing !== isFollowing) {
    setAnnounced(state);
  }

  return (
    <div
      data-slot="tail-view-status"
      className={cn("cn-tail-view-status", className)}
      {...props}
    >
      {children(state)}
      <span role="status" className="sr-only">
        {filter !== "" && children(announced)}
      </span>
    </div>
  );
}

function TailViewContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="tail-view-content"
      className={cn("cn-tail-view-content relative", className)}
      {...props}
    />
  );
}

interface TailViewLinesProps<TLine> extends Omit<
  React.ComponentProps<"div">,
  "children"
> {
  wrap?: boolean;
  children?: (line: TLine, lineNumber: number) => React.ReactNode;
}

function TailViewLines<TLine = string>({
  ref,
  wrap = false,
  children,
  className,
  onScroll,
  onWheel,
  onKeyDown,
  onPointerDown,
  ...props
}: TailViewLinesProps<TLine>) {
  const {
    lines: currentLines,
    firstLineNumber: currentFirstLineNumber,
    matches: currentMatches,
    filter,
    getLineText,
    isFollowing,
    onFollowChange,
    viewportRef,
  } = useTailView("TailViewLines");
  const composedRef = useMergedRefs(ref, viewportRef);
  // Moves made here are recorded too, so their scroll events show no change and
  // aren't taken for the person's.
  const scrollTopRef = React.useRef(0);
  const [isPressed, setIsPressed] = React.useState(false);
  const [isScrolling, setIsScrolling] = React.useState(false);
  const scrollEndTimeout = useTimeout();

  // Moving the lines would cut a scroll or a text selection short, so new and
  // dropped lines wait until it ends.
  const isHeld = isPressed || (isScrolling && !isFollowing);
  const current = {
    lines: currentLines,
    firstLineNumber: currentFirstLineNumber,
    matches: currentMatches,
    filter,
  };
  const [held, setHeld] = React.useState<typeof current | null>(null);
  const isHeldCurrent = isHeld && held?.filter === filter;
  if (isHeld ? !isHeldCurrent : held) setHeld(isHeld ? current : null);
  const { lines, firstLineNumber, matches } = isHeldCurrent ? held : current;

  const count = matches?.length ?? lines.length;
  const getLineNumber = React.useCallback(
    (index: number) => matches?.[index] ?? firstLineNumber + index,
    [matches, firstLineNumber],
  );
  const virtualizer = useVirtualizer({
    count,
    getScrollElement: () => viewportRef.current,
    estimateSize: () => LINE_HEIGHT,
    getItemKey: getLineNumber,
    overscan: OVERSCAN,
    measureElement: (element, entry, instance) => {
      const size = measureElement(element, entry, instance);
      if (size > 0 || viewportRef.current?.offsetWidth) return size;
      // A hidden log measures every line as 0, which would move your place.
      const key = getLineNumber(instance.indexFromElement(element));
      return instance.itemSizeCache.get(key) ?? LINE_HEIGHT;
    },
    // Keeps the line being read in place when older lines are dropped.
    anchorTo: isFollowing ? "start" : "end",
    // A paused log stays put even at its end.
    scrollEndThreshold: -1,
    scrollToFn: (offset, options, instance) => {
      elementScroll(offset, options, instance);
      scrollTopRef.current = viewportRef.current?.scrollTop ?? 0;
    },
  });
  useIsoLayoutEffect(() => {
    virtualizer.shouldAdjustScrollPositionOnItemSizeChange =
      getIsHeightCompensated;
  }, [virtualizer]);
  const virtualLines = virtualizer.getVirtualItems();
  const totalSize = virtualizer.getTotalSize();
  const viewportHeight = virtualizer.scrollRect?.height;
  const lastLineNumber = getLineNumber(count - 1);

  useIsoLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !isFollowing || isPressed) return;
    viewport.scrollTop = viewport.scrollHeight;
    scrollTopRef.current = viewport.scrollTop;
  }, [
    viewportRef,
    isFollowing,
    isPressed,
    count,
    lastLineNumber,
    totalSize,
    viewportHeight,
  ]);

  const topLineNumberRef = React.useRef(firstLineNumber);
  const hiddenOffsetRef = React.useRef<number | null>(null);
  useIsoLayoutEffect(() => {
    const { range } = virtualizer;
    const scrollOffset = virtualizer.scrollOffset ?? 0;
    // A hidden log can't be scrolled, so its place is set when it's shown.
    if (!range) {
      hiddenOffsetRef.current = scrollOffset;
      return;
    }

    const isTopLineDropped = topLineNumberRef.current < firstLineNumber;
    const hiddenOffset = hiddenOffsetRef.current;
    topLineNumberRef.current = isTopLineDropped
      ? firstLineNumber
      : getLineNumber(range.startIndex);
    hiddenOffsetRef.current = null;
    if (isFollowing) return;

    if (isTopLineDropped) {
      virtualizer.scrollToOffset(0);
    } else if (hiddenOffset !== null) {
      virtualizer.scrollToOffset(hiddenOffset);
    }
  });

  function onScrollActivity() {
    setIsScrolling(true);
    scrollEndTimeout.start(SCROLL_END_DELAY, () => setIsScrolling(false));
  }

  // A new line could scroll back to the end before the scroll event.
  function onScrollUpStart() {
    if (viewportRef.current?.scrollTop) onFollowChange(false);
  }

  return (
    <div
      role="log"
      aria-live="off"
      aria-label="Log"
      tabIndex={0}
      dir="ltr"
      data-slot="tail-view-lines"
      data-wrap={wrap ? "" : undefined}
      className={cn(
        "cn-tail-view-lines group/tail-view-lines overflow-auto overscroll-contain [overflow-anchor:none]",
        className,
      )}
      {...props}
      ref={composedRef}
      onScroll={(event) => {
        onScroll?.(event);
        onScrollActivity();
        const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
        const change = scrollTop - scrollTopRef.current;
        scrollTopRef.current = scrollTop;

        const distance = scrollHeight - clientHeight - scrollTop;
        if (change > 0 && distance <= LINE_HEIGHT && !isPressed) {
          onFollowChange(true);
        }
        // A shorter log also moves up, but stays at its end.
        if (change < 0 && distance > 1) onFollowChange(false);
      }}
      onWheel={(event) => {
        onWheel?.(event);
        onScrollActivity();
        // With Shift the log scrolls sideways, and with Control the page zooms.
        const isScrollUp =
          event.deltaY < 0 && !event.shiftKey && !event.ctrlKey;
        if (isScrollUp) onScrollUpStart();
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        onScrollActivity();
        if (event.target !== event.currentTarget) return;

        const isPageUp = event.key === " " && event.shiftKey;
        if (isPageUp || SCROLL_UP_KEYS.includes(event.key)) onScrollUpStart();
        // With Shift, these keys extend the selection instead.
        if (event.shiftKey || event.altKey) return;

        // Wrapped lines grow as they're measured, so the browser stops short.
        if (event.key === "End") onFollowChange(true);
        if (event.key === "Home") {
          event.preventDefault();
          virtualizer.scrollToOffset(0);
        }
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        // A press on the scrollbar targets the log itself.
        if (event.button !== 0 || event.target === event.currentTarget) return;

        setIsPressed(true);
        const document = ownerDocument(event.currentTarget);
        const controller = new AbortController();
        const { signal } = controller;
        document.addEventListener(
          "selectionchange",
          () => {
            if (!document.getSelection()?.isCollapsed) onFollowChange(false);
          },
          { signal },
        );
        function onRelease() {
          controller.abort();
          setIsPressed(false);
        }
        for (const type of ["pointerup", "pointercancel", "contextmenu"]) {
          document.addEventListener(type, onRelease, { signal });
        }
      }}
    >
      <div className="relative" style={{ height: totalSize }}>
        <div
          className={cn(
            "absolute top-0 left-0 min-w-full",
            wrap ? "w-full" : "w-max",
          )}
          style={{ transform: `translateY(${virtualLines[0]?.start ?? 0}px)` }}
        >
          {virtualLines.map(({ index, key }) => {
            const lineNumber = getLineNumber(index);
            const line = lines[lineNumber - firstLineNumber] as TLine;
            return (
              <TailViewLineNumberContext.Provider key={key} value={lineNumber}>
                <div data-index={index} ref={virtualizer.measureElement}>
                  {children ? (
                    children(line, lineNumber)
                  ) : (
                    <TailViewLine>
                      <TailViewLineText>{getLineText(line)}</TailViewLineText>
                    </TailViewLine>
                  )}
                </div>
              </TailViewLineNumberContext.Provider>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function TailViewLine({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="tail-view-line"
      className={cn("cn-tail-view-line flex", className)}
      {...props}
    />
  );
}

function TailViewLineNumber({
  className,
  ...props
}: React.ComponentProps<"span">) {
  const lineNumber = React.useContext(TailViewLineNumberContext);

  return (
    <span
      aria-hidden="true"
      data-slot="tail-view-line-number"
      className={cn(
        "cn-tail-view-line-number shrink-0 text-end tabular-nums select-none",
        className,
      )}
      {...props}
    >
      {lineNumber}
    </span>
  );
}

function TailViewLineText({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & { children: string }) {
  const { filter } = useTailView("TailViewLineText");
  const parts =
    filter === ""
      ? [children]
      : children.split(new RegExp(`(${getFilterSource(filter)})`, "giu"));

  return (
    <span
      data-slot="tail-view-line-text"
      className={cn(
        "whitespace-pre group-data-wrap/tail-view-lines:min-w-0 group-data-wrap/tail-view-lines:wrap-anywhere group-data-wrap/tail-view-lines:whitespace-pre-wrap",
        className,
      )}
      {...props}
    >
      {parts.map((part, index) =>
        index % 2 === 0 ? (
          part
        ) : (
          <mark
            key={index}
            data-slot="tail-view-match"
            className="cn-tail-view-match"
          >
            {part}
          </mark>
        ),
      )}
    </span>
  );
}

interface TailViewEmptyProps extends Omit<
  React.ComponentProps<"div">,
  "children"
> {
  children?: React.ReactNode | ((filter: string) => React.ReactNode);
}

function TailViewEmpty({
  className,
  children = (filter) =>
    filter === "" ? "No lines yet." : `No lines match “${filter}”.`,
  ...props
}: TailViewEmptyProps) {
  const { lines, matches, filter } = useTailView("TailViewEmpty");
  if ((matches ?? lines).length > 0) return null;

  return (
    <div
      data-slot="tail-view-empty"
      className={cn(
        "cn-tail-view-empty pointer-events-none absolute inset-0 flex items-center justify-center",
        className,
      )}
      {...props}
    >
      {typeof children === "function" ? children(filter) : children}
    </div>
  );
}

interface TailViewJumpProps extends Omit<
  React.ComponentProps<typeof Button>,
  "children"
> {
  children?: React.ReactNode | ((newCount: number) => React.ReactNode);
}

function TailViewJump({
  className,
  children = (newCount) =>
    newCount === 0
      ? "Jump to latest"
      : getPlural(newCount, "new line", "new lines"),
  onClick,
  ...props
}: TailViewJumpProps) {
  const { isFollowing, onFollowChange, newCount, viewportRef } =
    useTailView("TailViewJump");
  if (isFollowing) return null;

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      data-slot="tail-view-jump"
      className={cn(
        "cn-tail-view-jump absolute bottom-3 left-1/2 -translate-x-1/2 tabular-nums",
        className,
      )}
      {...props}
      onClick={(event, details) => {
        onClick?.(event, details);
        if (event.defaultPrevented) return;
        onFollowChange(true);
        viewportRef.current?.focus({ preventScroll: true });
      }}
    >
      <IconPlaceholder
        lucide="ArrowDownIcon"
        tabler="IconArrowDown"
        hugeicons="ArrowDown01Icon"
        phosphor="ArrowDownIcon"
        remixicon="RiArrowDownLine"
        data-icon="inline-start"
        aria-hidden="true"
      />
      {typeof children === "function" ? children(newCount) : children}
    </Button>
  );
}

interface TailViewAnnouncerProps<TLine> extends Omit<
  React.ComponentProps<"div">,
  "children"
> {
  getMessage: (newLines: readonly TLine[]) => string | null | undefined;
  interval?: number;
}

function TailViewAnnouncer<TLine = string>({
  getMessage,
  interval = 1000,
  className,
  ...props
}: TailViewAnnouncerProps<TLine>) {
  const { lines, firstLineNumber } = useTailView("TailViewAnnouncer");
  const end = firstLineNumber + lines.length;
  const announcedEndRef = React.useRef(end);
  const [announcement, setAnnouncement] = React.useState({ id: 0, text: "" });

  const announce = useStableCallback(() => {
    if (announcedEndRef.current === end) return;
    const isRestarted = end < announcedEndRef.current;
    const start = isRestarted
      ? 0
      : Math.max(0, announcedEndRef.current - firstLineNumber);
    announcedEndRef.current = end;

    const text = getMessage(lines.slice(start) as TLine[]);
    if (text) setAnnouncement(({ id }) => ({ id: id + 1, text }));
  });

  React.useEffect(() => {
    const timer = setInterval(announce, interval);
    return () => clearInterval(timer);
  }, [announce, interval]);

  return (
    <div
      role="status"
      data-slot="tail-view-announcer"
      className={cn("sr-only", className)}
      {...props}
    >
      {/* The key makes a repeated message a change, so it's announced again. */}
      <span key={announcement.id}>{announcement.text}</span>
    </div>
  );
}

export {
  TailView,
  TailViewAnnouncer,
  TailViewContent,
  TailViewEmpty,
  TailViewFilter,
  TailViewJump,
  TailViewLine,
  TailViewLineNumber,
  TailViewLines,
  TailViewLineText,
  type TailViewProps,
  TailViewStatus,
  TailViewToolbar,
};
