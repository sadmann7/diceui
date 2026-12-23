"use client";

import { EMPTY_ARRAY } from "@base-ui/utils/empty";
import { ReactStore, useStore } from "@base-ui/utils/store";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { cn } from "cn";
import { ToggleGroup } from "radix-ui";
import * as React from "react";

import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/registry/bases/radix/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/registry/bases/radix/ui/input-group";
import {
  ShortcutRecorder,
  type ShortcutRecorderProps,
  ShortcutRecorderTrigger,
} from "@/registry/bases/radix/ui/shortcut-recorder";
import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const ALL_GROUPS = "all";
const GROUP_SLOT = "shortcuts-dialog-group";
const GROUP_HEADING_SLOT = "shortcuts-dialog-group-heading";
const HINT_SLOT = "shortcuts-dialog-hint";

const QUERY_ALIASES: Record<string, string> = {
  alt: "option",
  cmd: "command",
  ctrl: "control",
  return: "enter",
};

const MODIFIER_WORDS = new Set(
  "alt cmd command control ctrl meta option shift ⌃ ⌘ ⌥ ⇧".split(" "),
);

interface ShortcutsDialogEntry {
  element: HTMLElement;
  groupId: string | null;
  groupValue: string | undefined;
  keywords: string;
  isMatch: boolean;
}

interface ShortcutsDialogState {
  query: string;
  group: string;
  total: number;
  matchIds: ReadonlySet<string>;
  matchGroupIds: ReadonlySet<string | null>;
  message: React.ReactNode;
}

function getSearchText({
  element,
  groupValue = "",
  keywords,
}: ShortcutsDialogEntry) {
  const heading = element
    .closest(`[data-slot="${GROUP_SLOT}"]`)
    ?.querySelector(`[data-slot="${GROUP_HEADING_SLOT}"]`);
  const texts = [heading?.textContent ?? groupValue, keywords];

  const walker = element.ownerDocument.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
  );
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement?.closest(`[data-slot="${HINT_SLOT}"]`)) continue;
    texts.push(node.nodeValue ?? "");
  }
  return texts.join(" ").toLowerCase().split(/\s+/);
}

function getIsMatch(entry: ShortcutsDialogEntry, query: string, group: string) {
  if (group !== ALL_GROUPS && entry.groupValue !== group) return false;

  const words = query
    .toLowerCase()
    .split(/\s+|(?<=\w)\+/)
    .filter(Boolean);
  if (words.length === 0) return true;

  const hasModifier = words.some((word) => MODIFIER_WORDS.has(word));

  const texts = getSearchText(entry);
  const getHasWord = (word: string) =>
    // A single letter is usually a key, and always one next to a modifier.
    texts.some((text) => {
      if (word.length > 1) return text.includes(word);
      return hasModifier ? text === word : text.startsWith(word);
    });

  return words.every((word) => {
    const alias = QUERY_ALIASES[word];
    return getHasWord(word) || (alias !== undefined && getHasWord(alias));
  });
}

const shortcutsDialogSelectors = {
  query: (state: ShortcutsDialogState) => state.query,
  group: (state: ShortcutsDialogState) => state.group,
  total: (state: ShortcutsDialogState) => state.total,
  count: (state: ShortcutsDialogState) => state.matchIds.size,
  message: (state: ShortcutsDialogState) => state.message,
  isEmpty: (state: ShortcutsDialogState) =>
    state.total > 0 && state.matchIds.size === 0,
  isItemVisible: (state: ShortcutsDialogState, id: string) =>
    state.matchIds.has(id),
  isGroupVisible: (state: ShortcutsDialogState, id: string) =>
    state.matchGroupIds.has(id),
};

type ShortcutsDialogStore = ReturnType<typeof createShortcutsDialogStore>;

function createShortcutsDialogStore() {
  const store = new ReactStore<
    ShortcutsDialogState,
    Record<string, never>,
    typeof shortcutsDialogSelectors
  >(
    {
      query: "",
      group: ALL_GROUPS,
      total: 0,
      matchIds: new Set(),
      matchGroupIds: new Set(),
      message: null,
    },
    {},
    shortcutsDialogSelectors,
  );
  const entries = new Map<string, ShortcutsDialogEntry>();

  function updateMatches() {
    const matches = [...entries].filter(([, entry]) => entry.isMatch);
    store.update({
      total: entries.size,
      matchIds: new Set(matches.map(([id]) => id)),
      matchGroupIds: new Set(matches.map(([, entry]) => entry.groupId)),
    });
  }

  function filter(query: string, group: string) {
    for (const entry of entries.values()) {
      entry.isMatch = getIsMatch(entry, query, group);
    }
    store.update({ query, group });
    updateMatches();
  }

  function getIsShown(entry: ShortcutsDialogEntry) {
    const { element } = entry;
    // Hiding the row that has focus would drop the focus.
    return (
      element.contains(element.ownerDocument.activeElement) ||
      getIsMatch(entry, store.state.query, store.state.group)
    );
  }

  function refresh() {
    let isChanged = false;
    for (const entry of entries.values()) {
      const isMatch = getIsShown(entry);
      if (isMatch !== entry.isMatch) isChanged = true;
      entry.isMatch = isMatch;
    }
    if (isChanged) updateMatches();
  }

  function register(id: string, entry: Omit<ShortcutsDialogEntry, "isMatch">) {
    const nextEntry = { ...entry, isMatch: false };
    nextEntry.isMatch = getIsShown(nextEntry);
    entries.set(id, nextEntry);
    updateMatches();
    return () => {
      entries.delete(id);
      updateMatches();
    };
  }

  return Object.assign(store, { filter, refresh, register });
}

const ShortcutsDialogContext = React.createContext<{
  store: ShortcutsDialogStore;
  inputRef: React.RefObject<HTMLInputElement | null>;
} | null>(null);

function useShortcutsDialog(name: string) {
  const context = React.useContext(ShortcutsDialogContext);
  if (!context) {
    throw new Error(
      `\`${name}\` must be used within \`ShortcutsDialogContent\`.`,
    );
  }
  return context;
}

const ShortcutsDialogGroupContext = React.createContext<{
  id: string;
  value: string | undefined;
} | null>(null);

const ShortcutsDialogItemContext = React.createContext<string | null>(null);

function ShortcutsDialog(props: React.ComponentProps<typeof Dialog>) {
  return <Dialog {...props} />;
}

function ShortcutsDialogTrigger(
  props: React.ComponentProps<typeof DialogTrigger>,
) {
  return <DialogTrigger {...props} />;
}

function ShortcutsDialogContent({
  className,
  children,
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogContent>) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  return (
    <DialogContent
      // Radix warns when a dialog has no description, unless this is unset.
      aria-describedby={undefined}
      onOpenAutoFocus={(event) => {
        onOpenAutoFocus?.(event);
        if (event.defaultPrevented || !inputRef.current) return;
        event.preventDefault();
        inputRef.current.focus();
      }}
      className={cn(
        "cn-shortcuts-dialog-content *:data-[slot=dialog-close]:top-0 *:data-[slot=dialog-close]:right-3 *:data-[slot=dialog-close]:bottom-[calc(100%-3.5rem)] *:data-[slot=dialog-close]:my-auto",
        className,
      )}
      {...props}
    >
      <ShortcutsDialogProvider inputRef={inputRef}>
        {children}
      </ShortcutsDialogProvider>
    </DialogContent>
  );
}

// The dialog unmounts this when it closes, so each opening starts unfiltered.
function ShortcutsDialogProvider({
  inputRef,
  children,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  children?: React.ReactNode;
}) {
  const [store] = React.useState(createShortcutsDialogStore);
  const context = React.useMemo(() => ({ store, inputRef }), [store, inputRef]);

  return (
    <ShortcutsDialogContext.Provider value={context}>
      {children}
    </ShortcutsDialogContext.Provider>
  );
}

function ShortcutsDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="shortcuts-dialog-header"
      className={cn("cn-shortcuts-dialog-header", className)}
      {...props}
    />
  );
}

function ShortcutsDialogTitle(props: React.ComponentProps<typeof DialogTitle>) {
  return <DialogTitle {...props} />;
}

function ShortcutsDialogToolbar({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="shortcuts-dialog-toolbar"
      className={cn("cn-shortcuts-dialog-toolbar", className)}
      {...props}
    />
  );
}

function ShortcutsDialogInput({
  ref,
  className,
  children,
  placeholder = "Search shortcuts",
  "aria-label": ariaLabel = placeholder,
  onChange,
  ...props
}: Omit<
  React.ComponentProps<typeof InputGroupInput>,
  "value" | "defaultValue" | "children"
> & { children?: React.ReactNode }) {
  const { store, inputRef } = useShortcutsDialog("ShortcutsDialogInput");
  const [query, setQuery] = React.useState(store.state.query);
  const composedRef = useMergedRefs(ref, inputRef);

  return (
    <InputGroup data-slot="shortcuts-dialog-input-wrapper">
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
        className={cn("cn-shortcuts-dialog-input", className)}
        {...props}
        ref={composedRef}
        value={query}
        onChange={(event) => {
          onChange?.(event);
          setQuery(event.target.value);
          store.filter(event.target.value, store.state.group);
        }}
      />
      {children && (
        <InputGroupAddon align="inline-end">{children}</InputGroupAddon>
      )}
    </InputGroup>
  );
}

interface ShortcutsDialogCountProps extends Omit<
  React.ComponentProps<typeof InputGroupText>,
  "children"
> {
  children?: (count: number, total: number) => React.ReactNode;
}

function ShortcutsDialogCount({
  className,
  children,
  ...props
}: ShortcutsDialogCountProps) {
  const { store } = useShortcutsDialog("ShortcutsDialogCount");
  const count = useStore(store, shortcutsDialogSelectors.count);
  const total = useStore(store, shortcutsDialogSelectors.total);

  return (
    <InputGroupText
      data-slot="shortcuts-dialog-count"
      aria-live="polite"
      aria-atomic="true"
      className={cn("cn-shortcuts-dialog-count", className)}
      {...props}
    >
      {children?.(count, total) ??
        (count === total ? `${total} shortcuts` : `${count} of ${total}`)}
    </InputGroupText>
  );
}

function ShortcutsDialogFilter({
  className,
  "aria-label": ariaLabel = "Show",
  ...props
}: Omit<
  React.ComponentProps<typeof ToggleGroup.Root>,
  "type" | "value" | "defaultValue" | "onValueChange"
>) {
  const { store } = useShortcutsDialog("ShortcutsDialogFilter");
  const group = useStore(store, shortcutsDialogSelectors.group);

  return (
    <ToggleGroup.Root
      // The items of a "single" group are radios, which can't be pressed again.
      type="multiple"
      data-slot="shortcuts-dialog-filter"
      aria-label={ariaLabel}
      className={cn("cn-shortcuts-dialog-filter", className)}
      {...props}
      value={[group]}
      onValueChange={(nextGroups) => {
        const nextGroup = nextGroups.find((item) => item !== group);
        if (nextGroup) store.filter(store.state.query, nextGroup);
      }}
    />
  );
}

function ShortcutsDialogFilterItem({
  value = ALL_GROUPS,
  className,
  ...props
}: Omit<React.ComponentProps<typeof ToggleGroup.Item>, "value"> & {
  value?: string;
}) {
  return (
    <ToggleGroup.Item
      data-slot="shortcuts-dialog-filter-item"
      value={value}
      className={cn("cn-shortcuts-dialog-filter-item", className)}
      {...props}
    />
  );
}

function ShortcutsDialogList({
  ref,
  className,
  "aria-label": ariaLabel = "Shortcuts",
  ...props
}: React.ComponentProps<"div">) {
  const { store } = useShortcutsDialog("ShortcutsDialogList");
  const query = useStore(store, shortcutsDialogSelectors.query);
  const group = useStore(store, shortcutsDialogSelectors.group);
  const listRef = React.useRef<HTMLDivElement>(null);
  const composedRef = useMergedRefs(ref, listRef);

  useIsoLayoutEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [query, group]);

  // A row's text can change without the row rendering again.
  useIsoLayoutEffect(() => {
    if (!listRef.current) return;
    const observer = new MutationObserver(store.refresh);
    observer.observe(listRef.current, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    return () => observer.disconnect();
  }, [store]);

  return (
    <div
      role="region"
      tabIndex={0}
      aria-label={ariaLabel}
      data-slot="shortcuts-dialog-list"
      // The border is the focus ring, which the sticky headings would cover.
      className={cn("cn-shortcuts-dialog-list px-2.25 pb-2.25", className)}
      {...props}
      ref={composedRef}
    />
  );
}

interface ShortcutsDialogEmptyProps extends Omit<
  React.ComponentProps<"p">,
  "children"
> {
  children?: React.ReactNode | ((query: string) => React.ReactNode);
}

function ShortcutsDialogEmpty({
  className,
  children = "No shortcuts found.",
  ...props
}: ShortcutsDialogEmptyProps) {
  const { store } = useShortcutsDialog("ShortcutsDialogEmpty");
  const isEmpty = useStore(store, shortcutsDialogSelectors.isEmpty);
  const query = useStore(store, shortcutsDialogSelectors.query);
  if (!isEmpty) return null;

  return (
    <p
      data-slot="shortcuts-dialog-empty"
      className={cn("cn-shortcuts-dialog-empty", className)}
      {...props}
    >
      {typeof children === "function" ? children(query.trim()) : children}
    </p>
  );
}

interface ShortcutsDialogGroupProps extends React.ComponentProps<"section"> {
  heading?: React.ReactNode;
  value?: string;
}

function ShortcutsDialogGroup({
  heading,
  value,
  className,
  children,
  ...props
}: ShortcutsDialogGroupProps) {
  const { store } = useShortcutsDialog("ShortcutsDialogGroup");
  const id = React.useId();
  const headingId = `${id}-heading`;
  const isVisible = useStore(
    store,
    shortcutsDialogSelectors.isGroupVisible,
    id,
  );
  const context = React.useMemo(() => ({ id, value }), [id, value]);

  return (
    <ShortcutsDialogGroupContext.Provider value={context}>
      <section
        data-slot={GROUP_SLOT}
        aria-labelledby={heading ? headingId : undefined}
        hidden={!isVisible}
        className={cn(
          "cn-shortcuts-dialog-group",
          !heading && "nth-[1_of_section:not([hidden])]:pt-2.25",
          className,
        )}
        {...props}
      >
        {heading && (
          <h3
            id={headingId}
            data-slot={GROUP_HEADING_SLOT}
            className="cn-shortcuts-dialog-group-heading px-2"
          >
            {heading}
          </h3>
        )}
        <dl>{children}</dl>
      </section>
    </ShortcutsDialogGroupContext.Provider>
  );
}

interface ShortcutsDialogItemProps extends React.ComponentProps<"div"> {
  keywords?: string[];
}

function ShortcutsDialogItem({
  keywords = EMPTY_ARRAY,
  ref,
  className,
  ...props
}: ShortcutsDialogItemProps) {
  const { store } = useShortcutsDialog("ShortcutsDialogItem");
  const group = React.useContext(ShortcutsDialogGroupContext);
  const id = React.useId();
  const itemRef = React.useRef<HTMLDivElement>(null);
  const composedRef = useMergedRefs(ref, itemRef);
  const isVisible = useStore(store, shortcutsDialogSelectors.isItemVisible, id);
  const groupId = group?.id ?? null;
  const groupValue = group?.value;
  const keywordsText = keywords.join(" ");

  useIsoLayoutEffect(() => {
    if (!itemRef.current) return;
    return store.register(id, {
      element: itemRef.current,
      groupId,
      groupValue,
      keywords: keywordsText,
    });
  }, [store, id, groupId, groupValue, keywordsText]);

  return (
    <ShortcutsDialogItemContext.Provider value={`${id}-label`}>
      <div
        data-slot="shortcuts-dialog-item"
        hidden={!isVisible}
        className={cn(
          "group/shortcuts-dialog-item cn-shortcuts-dialog-item px-2",
          className,
        )}
        {...props}
        ref={composedRef}
      />
    </ShortcutsDialogItemContext.Provider>
  );
}

function ShortcutsDialogItemLabel({
  className,
  ...props
}: Omit<React.ComponentProps<"dt">, "id">) {
  const labelId = React.useContext(ShortcutsDialogItemContext);

  return (
    <dt
      data-slot="shortcuts-dialog-item-label"
      className={cn("cn-shortcuts-dialog-item-label", className)}
      {...props}
      id={labelId ?? undefined}
    />
  );
}

function ShortcutsDialogItemKeys({
  className,
  ...props
}: React.ComponentProps<"dd">) {
  return (
    <dd
      data-slot="shortcuts-dialog-item-keys"
      className={cn("cn-shortcuts-dialog-item-keys", className)}
      {...props}
    />
  );
}

interface ShortcutsDialogRecorderProps extends ShortcutRecorderProps {
  hint?: React.ReactNode;
}

function ShortcutsDialogRecorder({
  hint = "Change",
  className,
  children,
  onMessageChange,
  ...props
}: ShortcutsDialogRecorderProps) {
  const { store } = useShortcutsDialog("ShortcutsDialogRecorder");
  const labelId = React.useContext(ShortcutsDialogItemContext);
  const hintId = React.useId();

  return (
    <ShortcutRecorder
      className={cn("cn-shortcuts-dialog-recorder", className)}
      onMessageChange={(message) => {
        onMessageChange?.(message);
        store.set("message", message);
      }}
      {...props}
    >
      <span
        id={hintId}
        aria-hidden="true"
        data-slot={HINT_SLOT}
        className="cn-shortcuts-dialog-hint"
      >
        {hint}
      </span>
      {children ?? (
        <ShortcutRecorderTrigger
          variant="ghost"
          aria-labelledby={labelId ?? undefined}
          aria-describedby={hintId}
        />
      )}
    </ShortcutRecorder>
  );
}

function ShortcutsDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="shortcuts-dialog-footer"
      className={cn("cn-shortcuts-dialog-footer", className)}
      {...props}
    />
  );
}

function ShortcutsDialogStatus({
  className,
  children,
  ...props
}: React.ComponentProps<"p">) {
  const { store } = useShortcutsDialog("ShortcutsDialogStatus");
  const message = useStore(store, shortcutsDialogSelectors.message);

  return (
    <p
      role="status"
      data-slot="shortcuts-dialog-status"
      className={cn("cn-shortcuts-dialog-status", className)}
      {...props}
    >
      {/* The key swaps the content in one step, so it's announced once. */}
      <span key={message == null ? "status" : "message"}>
        {message ?? children}
      </span>
    </p>
  );
}

export {
  ShortcutsDialog,
  ShortcutsDialogContent,
  ShortcutsDialogCount,
  ShortcutsDialogEmpty,
  ShortcutsDialogFilter,
  ShortcutsDialogFilterItem,
  ShortcutsDialogFooter,
  ShortcutsDialogGroup,
  ShortcutsDialogHeader,
  ShortcutsDialogInput,
  ShortcutsDialogItem,
  ShortcutsDialogItemKeys,
  ShortcutsDialogItemLabel,
  ShortcutsDialogList,
  ShortcutsDialogRecorder,
  ShortcutsDialogStatus,
  ShortcutsDialogTitle,
  ShortcutsDialogToolbar,
  ShortcutsDialogTrigger,
};
