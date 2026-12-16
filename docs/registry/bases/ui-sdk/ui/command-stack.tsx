"use client";

import { EMPTY_ARRAY, NOOP } from "@base-ui/utils/empty";
import { ReactStore, useStore } from "@base-ui/utils/store";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import * as CommandPrimitive from "@ui-sdk/react/command";
import { cn } from "cn";
import * as React from "react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/registry/bases/ui-sdk/ui/command";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
} from "@/registry/bases/ui-sdk/ui/input-group";
import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const DEFAULT_ROOT_PAGE = "root";
const DEFAULT_INPUT_LABEL = "Search";

type CommandStackValue = Record<string, string[]>;
type CommandStackSelectionMode = "single" | "multiple";

const EMPTY_VALUE: CommandStackValue = {};

interface CommandStackPageData {
  label?: React.ReactNode;
  placeholder?: string;
}

type CommandProps = React.ComponentProps<typeof CommandPrimitive.Command>;
type CommandQueryChangeDetails = Parameters<
  NonNullable<CommandProps["onQueryChange"]>
>[1];
type CommandPagesChangeDetails = Parameters<
  NonNullable<CommandProps["onPagesChange"]>
>[1];

type CommandStackFilter = (
  value: string,
  search: string,
  keywords?: string[],
) => number;
type CommandListItem = Parameters<
  Extract<CommandProps["filter"], (...args: never[]) => unknown>
>[0];

type CommandStackEmptyProps = React.ComponentProps<typeof CommandEmpty>;
type CommandStackLoadingProps = Omit<
  React.ComponentProps<typeof CommandPrimitive.CommandStatus>,
  "children"
> & {
  children?: React.ReactNode;
};

interface CommandStackState {
  pages: string[];
  value: CommandStackValue;
  pageData: Map<string, CommandStackPageData>;
  loading: CommandStackLoadingProps[];
  empty: CommandStackEmptyProps | null;
  label: string | undefined;
}

interface CommandStackContext {
  isPagesControlled: boolean;
  isValueControlled: boolean;
  onPagesChange: (pages: string[]) => void;
  onValueChange: (value: CommandStackValue) => void;
  setSearch: (search: string) => void;
}

function renderSlot(tag: "div" | "span" | "input" | "button", slot: string) {
  return (props: Record<string, unknown>) =>
    React.createElement(tag, { ...props, "data-slot": slot });
}

const renderRoot = renderSlot("div", "command-stack");
const renderInput = renderSlot("input", "command-stack-input");
const renderBack = renderSlot("button", "command-stack-back");
const renderList = renderSlot("div", "command-stack-list");
const renderEmpty = renderSlot("div", "command-stack-empty");
const renderLoading = renderSlot("div", "command-stack-loading");
const renderGroup = renderSlot("div", "command-stack-group");
const renderItem = renderSlot("div", "command-stack-item");
const renderShortcut = renderSlot("span", "command-stack-shortcut");
const renderSeparator = renderSlot("div", "command-stack-separator");

function toListFilter(filter: CommandStackFilter | undefined) {
  if (!filter) return undefined;
  return (item: CommandListItem, search: string) => {
    const [value, ...keywords] = item.keywords ?? [];
    // Items with an explicit value carry it as their first keyword.
    return value === item.value
      ? filter(value, search, keywords)
      : filter(item.label, search, item.keywords);
  };
}

function getActivePage(pages: string[]) {
  return pages[pages.length - 1] ?? DEFAULT_ROOT_PAGE;
}

const commandStackSelectors = {
  pages: (state: CommandStackState) => state.pages,
  activePage: (state: CommandStackState) => getActivePage(state.pages),
  value: (state: CommandStackState) => state.value,
  pageData: (state: CommandStackState) => state.pageData,
  label: (state: CommandStackState) => state.label,
  empty: (state: CommandStackState) => state.empty,
  loading: (state: CommandStackState) => state.loading.at(-1),
  isNested: (state: CommandStackState) => state.pages.length > 1,
  isLoading: (state: CommandStackState) => state.loading.length > 0,
  isPageActive: (state: CommandStackState, page: string) =>
    getActivePage(state.pages) === page,
  isItemChecked: (state: CommandStackState, page: string, itemValue: string) =>
    (state.value[page] ?? EMPTY_ARRAY).includes(itemValue),
  pagePlaceholder: (state: CommandStackState) =>
    state.pageData.get(getActivePage(state.pages))?.placeholder,
  announcement: (state: CommandStackState) =>
    state.pages.length > 1
      ? (state.pageData.get(getActivePage(state.pages))?.label ??
        getActivePage(state.pages))
      : null,
};

type CommandStackStore = ReturnType<typeof createCommandStackStore>;

function createCommandStackStore(state: CommandStackState) {
  const store = new ReactStore<
    CommandStackState,
    CommandStackContext,
    typeof commandStackSelectors
  >(
    state,
    {
      isPagesControlled: false,
      isValueControlled: false,
      onPagesChange: NOOP,
      onValueChange: NOOP,
      setSearch: NOOP,
    },
    commandStackSelectors,
  );

  function setContext(context: Partial<CommandStackContext>) {
    Object.assign(store.context, context);
  }

  function setPages(pages: string[]) {
    if (pages.length === 0) return;
    store.context.setSearch("");
    store.context.onPagesChange(pages);
    if (!store.context.isPagesControlled) store.set("pages", pages);
  }

  function pushPage(page: string) {
    const { pages } = store.state;
    if (page === getActivePage(pages)) return;
    setPages([...pages, page]);
  }

  function popPage() {
    const { pages } = store.state;
    if (pages.length <= 1) return;
    setPages(pages.slice(0, -1));
  }

  function setValue(value: CommandStackValue) {
    store.context.onValueChange(value);
    if (!store.context.isValueControlled) store.set("value", value);
  }

  function selectItem(
    page: string,
    itemValue: string,
    selectionMode: CommandStackSelectionMode,
  ) {
    const { value } = store.state;
    const selected = value[page] ?? EMPTY_ARRAY;
    const isSelected = selected.includes(itemValue);
    let nextSelected: string[];
    if (selectionMode === "multiple") {
      nextSelected = isSelected
        ? selected.filter((item) => item !== itemValue)
        : [...selected, itemValue];
    } else {
      nextSelected = isSelected ? [] : [itemValue];
    }
    setValue({ ...value, [page]: nextSelected });
  }

  function registerPage(page: string, data: CommandStackPageData) {
    store.set("pageData", new Map(store.state.pageData).set(page, data));
    return () => {
      const pageData = new Map(store.state.pageData);
      pageData.delete(page);
      store.set("pageData", pageData);
    };
  }

  function registerEmpty(props: CommandStackEmptyProps) {
    store.set("empty", props);
    return () => {
      if (store.state.empty === props) store.set("empty", null);
    };
  }

  function registerLoading(props: CommandStackLoadingProps) {
    store.set("loading", [...store.state.loading, props]);
    return () =>
      store.set(
        "loading",
        store.state.loading.filter((item) => item !== props),
      );
  }

  return Object.assign(store, {
    setContext,
    setPages,
    pushPage,
    popPage,
    setValue,
    selectItem,
    registerPage,
    registerEmpty,
    registerLoading,
  });
}

const CommandStackStoreContext = React.createContext<CommandStackStore | null>(
  null,
);

function useCommandStackStore(consumerName: string) {
  const store = React.useContext(CommandStackStoreContext);
  if (!store) {
    throw new Error(`\`${consumerName}\` must be used within \`CommandStack\``);
  }
  return store;
}

const CommandStackSearchContext = React.createContext("");

const CommandStackLabelContext = React.createContext<string | undefined>(
  undefined,
);

interface CommandStackPageContextValue {
  value: string;
  selectionMode?: CommandStackSelectionMode;
}

const CommandStackPageContext =
  React.createContext<CommandStackPageContextValue | null>(null);

function useCommandStack() {
  const store = useCommandStackStore("useCommandStack");
  const pages = useStore(store, commandStackSelectors.pages);
  const value = useStore(store, commandStackSelectors.value);
  const search = React.useContext(CommandStackSearchContext);

  return {
    pages,
    activePage: getActivePage(pages),
    search,
    value,
    pushPage: store.pushPage,
    popPage: store.popPage,
    setPages: store.setPages,
    setValue: store.setValue,
  };
}

interface CommandStackProps extends Omit<
  React.ComponentProps<typeof Command>,
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "query"
  | "defaultQuery"
  | "onQueryChange"
  | "pages"
  | "defaultPages"
  | "onPagesChange"
  | "items"
  | "emptyItems"
  | "status"
  | "controller"
  | "filter"
  | "children"
> {
  children?: React.ReactNode;
  value?: CommandStackValue;
  defaultValue?: CommandStackValue;
  onValueChange?: (value: CommandStackValue) => void;
  pages?: string[];
  defaultPages?: string[];
  onPagesChange?: (pages: string[]) => void;
  search?: string;
  defaultSearch?: string;
  onSearchChange?: (search: string) => void;
  label?: string;
  shouldFilter?: boolean;
  filter?: CommandStackFilter;
}

function CommandStack({
  pages,
  defaultPages,
  onPagesChange,
  search: searchProp,
  defaultSearch = "",
  onSearchChange,
  value: valueProp,
  defaultValue = EMPTY_VALUE,
  onValueChange,
  label,
  shouldFilter = true,
  filter,
  loop = false,
  className,
  children,
  ...props
}: CommandStackProps) {
  const [internalSearch, setInternalSearch] = React.useState(defaultSearch);
  const search = searchProp ?? internalSearch;

  const [store] = React.useState(() =>
    createCommandStackStore({
      pages: pages ?? defaultPages ?? [DEFAULT_ROOT_PAGE],
      value: valueProp ?? defaultValue,
      pageData: new Map(),
      loading: [],
      empty: null,
      label: undefined,
    }),
  );

  const isPagesControlled = pages !== undefined;
  const isValueControlled = valueProp !== undefined;

  function setSearch(nextSearch: string) {
    if (Object.is(nextSearch, search)) return;
    onSearchChange?.(nextSearch);
    if (searchProp === undefined) setInternalSearch(nextSearch);
  }

  useIsoLayoutEffect(() => {
    store.setContext({
      isPagesControlled,
      isValueControlled,
      onPagesChange: onPagesChange ?? NOOP,
      onValueChange: onValueChange ?? NOOP,
      setSearch,
    });
  });

  useIsoLayoutEffect(() => {
    if (pages === undefined) return;
    store.set("pages", pages);
  }, [store, pages]);

  useIsoLayoutEffect(() => {
    if (valueProp === undefined) return;
    store.set("value", valueProp);
  }, [store, valueProp]);

  const isLoading = useStore(store, commandStackSelectors.isLoading);
  const stackPages = useStore(store, commandStackSelectors.pages);
  const nestedPages = React.useMemo(() => stackPages.slice(1), [stackPages]);
  const announcement = useStore(store, commandStackSelectors.announcement);

  function onQueryChange(
    nextSearch: string,
    details: CommandQueryChangeDetails,
  ) {
    if (details.reason === "back") return;
    setSearch(nextSearch);
  }

  function onNestedPagesChange(
    nextPages: string[],
    details: CommandPagesChangeDetails,
  ) {
    if (details.reason === "escape-key") {
      details.cancel();
      return;
    }
    store.setPages([store.state.pages[0] ?? DEFAULT_ROOT_PAGE, ...nextPages]);
  }

  return (
    <CommandStackStoreContext.Provider value={store}>
      <CommandStackSearchContext.Provider value={search}>
        <CommandStackLabelContext.Provider value={label}>
          <Command
            render={renderRoot}
            className={cn("cn-command-stack", className)}
            query={search}
            onQueryChange={onQueryChange}
            pages={nestedPages}
            onPagesChange={onNestedPagesChange}
            status={isLoading ? "loading" : undefined}
            filter={shouldFilter ? toListFilter(filter) : false}
            loop={loop}
            {...props}
          >
            {children}
            <span aria-live="polite" className="cn-command-stack-2">
              {announcement}
            </span>
          </Command>
        </CommandStackLabelContext.Provider>
      </CommandStackSearchContext.Provider>
    </CommandStackStoreContext.Provider>
  );
}

function CommandStackBreadcrumb({
  className,
  ...props
}: React.ComponentProps<"nav">) {
  const store = useCommandStackStore("CommandStackBreadcrumb");
  const pages = useStore(store, commandStackSelectors.pages);
  const pageData = useStore(store, commandStackSelectors.pageData);

  return (
    <nav
      aria-label="Breadcrumb"
      data-slot="command-stack-breadcrumb"
      className={cn("cn-command-stack-breadcrumb", className)}
      {...props}
    >
      <ol className="cn-command-stack-breadcrumb-2">
        {pages.map((page, index) => {
          const isCurrent = index === pages.length - 1;

          return (
            <li
              key={`${page}-${index}`}
              data-slot="command-stack-breadcrumb-item"
              aria-current={isCurrent ? "page" : undefined}
              className="cn-command-stack-breadcrumb-item"
            >
              {pageData.get(page)?.label ?? page}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

interface CommandStackInputProps extends Omit<
  React.ComponentProps<typeof CommandPrimitive.CommandInput>,
  "value" | "defaultValue"
> {
  variant?: "default" | "line";
  onValueChange?: (search: string) => void;
}

function CommandStackInput({
  variant = "default",
  placeholder,
  onValueChange,
  onChange,
  className,
  ...props
}: CommandStackInputProps) {
  const store = useCommandStackStore("CommandStackInput");
  const rootLabel = React.useContext(CommandStackLabelContext);
  const isNested = useStore(store, commandStackSelectors.isNested);
  const pagePlaceholder = useStore(
    store,
    commandStackSelectors.pagePlaceholder,
  );
  const label =
    props["aria-label"] ??
    rootLabel ??
    pagePlaceholder ??
    placeholder ??
    DEFAULT_INPUT_LABEL;

  useIsoLayoutEffect(() => {
    store.set("label", label);
    return () => store.set("label", undefined);
  }, [store, label]);

  const inputProps: React.ComponentProps<typeof CommandPrimitive.CommandInput> =
    {
      placeholder: pagePlaceholder ?? placeholder,
      onChange: (event) => {
        onChange?.(event);
        onValueChange?.(event.currentTarget.value);
      },
    };

  if (variant === "line") {
    return (
      <div
        data-slot="command-stack-input-wrapper"
        data-variant="line"
        className="cn-command-stack-input-wrapper"
      >
        {isNested ? (
          <CommandStackBack className="cn-command-stack-input" />
        ) : (
          <IconPlaceholder
            lucide="SearchIcon"
            tabler="IconSearch"
            hugeicons="Search01Icon"
            phosphor="MagnifyingGlassIcon"
            remixicon="RiSearchLine"
            className="cn-command-stack-input-2"
          />
        )}
        <CommandPrimitive.CommandInput
          render={renderInput}
          {...inputProps}
          className={cn("cn-command-stack-input-3", className)}
          {...props}
          aria-label={label}
        />
      </div>
    );
  }

  return (
    <div
      data-slot="command-stack-input-wrapper"
      data-variant="default"
      className="cn-command-input-wrapper"
    >
      <InputGroup className="cn-command-input-group">
        <CommandPrimitive.CommandInput
          render={renderInput}
          {...inputProps}
          className={cn(
            "cn-command-input outline-hidden disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
          {...props}
          aria-label={label}
        />
        <InputGroupAddon>
          {isNested ? (
            <InputGroupButton
              size="icon-xs"
              aria-label="Back"
              render={renderBack}
              className="cn-command-stack-back"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => store.popPage()}
            >
              <IconPlaceholder
                lucide="ChevronLeftIcon"
                tabler="IconChevronLeft"
                hugeicons="ArrowLeft01Icon"
                phosphor="CaretLeftIcon"
                remixicon="RiArrowLeftSLine"
                className="cn-rtl-flip"
              />
            </InputGroupButton>
          ) : (
            <IconPlaceholder
              lucide="SearchIcon"
              tabler="IconSearch"
              hugeicons="Search01Icon"
              phosphor="MagnifyingGlassIcon"
              remixicon="RiSearchLine"
              className="cn-command-input-icon"
            />
          )}
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}

function CommandStackBack({ className }: { className?: string }) {
  const store = useCommandStackStore("CommandStackBack");

  return (
    <button
      type="button"
      aria-label="Back"
      data-slot="command-stack-back"
      className={cn("cn-command-stack-back-2", className)}
      onPointerDown={(event) => event.preventDefault()}
      onClick={() => store.popPage()}
    >
      <IconPlaceholder
        lucide="ChevronLeftIcon"
        tabler="IconChevronLeft"
        hugeicons="ArrowLeft01Icon"
        phosphor="CaretLeftIcon"
        remixicon="RiArrowLeftSLine"
        className="cn-command-stack-back-3 cn-rtl-flip"
      />
    </button>
  );
}

interface CommandStackListProps extends React.ComponentProps<
  typeof CommandList
> {
  label?: string;
}

function CommandStackList({
  label,
  className,
  ref,
  ...props
}: CommandStackListProps) {
  const store = useCommandStackStore("CommandStackList");
  const activePage = useStore(store, commandStackSelectors.activePage);
  const empty = useStore(store, commandStackSelectors.empty);
  const inputLabel = useStore(store, commandStackSelectors.label);
  const loading = useStore(store, commandStackSelectors.loading);
  const listRef = React.useRef<HTMLDivElement>(null);
  const composedRef = useMergedRefs(ref, listRef);

  useIsoLayoutEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [activePage]);

  return (
    <>
      {loading ? (
        <CommandPrimitive.CommandStatus
          render={renderLoading}
          {...loading}
          className={cn("cn-command-stack-loading", loading.className)}
        >
          <div>{loading.children}</div>
        </CommandPrimitive.CommandStatus>
      ) : (
        empty && <CommandEmpty render={renderEmpty} {...empty} />
      )}
      <CommandList
        ref={composedRef}
        render={renderList}
        aria-label={label ?? inputLabel}
        className={cn(
          "cn-command-stack-list cn-command-stack-list-ui-sdk",
          className,
        )}
        {...props}
      />
    </>
  );
}

function CommandStackEmpty(props: CommandStackEmptyProps) {
  const store = useCommandStackStore("CommandStackEmpty");

  useIsoLayoutEffect(() => store.registerEmpty(props));

  return null;
}

function CommandStackLoading(props: CommandStackLoadingProps) {
  const store = useCommandStackStore("CommandStackLoading");

  useIsoLayoutEffect(() => store.registerLoading(props));

  return null;
}

interface CommandStackPageProps {
  value: string;
  label?: React.ReactNode;
  placeholder?: string;
  selectionMode?: CommandStackSelectionMode;
  children?: React.ReactNode;
}

function CommandStackPage({
  value,
  label,
  placeholder,
  selectionMode,
  children,
}: CommandStackPageProps) {
  const store = useCommandStackStore("CommandStackPage");
  const isActive = useStore(store, commandStackSelectors.isPageActive, value);

  React.useEffect(() => {
    if (label === undefined && placeholder === undefined) return;
    return store.registerPage(value, { label, placeholder });
  }, [store, value, label, placeholder]);

  const pageContextValue = React.useMemo<CommandStackPageContextValue>(
    () => ({ value, selectionMode }),
    [value, selectionMode],
  );

  if (!isActive) return null;

  return (
    <CommandStackPageContext.Provider value={pageContextValue}>
      {children}
    </CommandStackPageContext.Provider>
  );
}

function CommandStackGroup(props: React.ComponentProps<typeof CommandGroup>) {
  return <CommandGroup render={renderGroup} {...props} />;
}

interface CommandStackItemProps extends Omit<
  React.ComponentProps<typeof CommandItem>,
  "onSelect"
> {
  page?: string;
  onSelect?: (value: string) => void;
}

function CommandStackItem({
  page,
  value,
  keywords,
  onSelect,
  className,
  children,
  ref,
  ...props
}: CommandStackItemProps) {
  const store = useCommandStackStore("CommandStackItem");
  const itemRef = React.useRef<HTMLDivElement>(null);
  const composedRef = useMergedRefs(ref, itemRef);
  const pageContext = React.useContext(CommandStackPageContext);
  const selectionMode = page ? undefined : pageContext?.selectionMode;
  const isItemChecked = useStore(
    store,
    commandStackSelectors.isItemChecked,
    pageContext?.value ?? "",
    value ?? "",
  );
  const checked =
    selectionMode && pageContext && value !== undefined
      ? isItemChecked
      : undefined;

  return (
    <CommandItem
      ref={composedRef}
      render={renderItem}
      data-checked={checked}
      className={cn(
        "cn-command-stack-item",
        checked === undefined && "[&>svg:last-child]:hidden",
        className,
      )}
      value={value}
      keywords={value === undefined ? keywords : [value, ...(keywords ?? [])]}
      onSelect={() => {
        onSelect?.(value ?? itemRef.current?.textContent?.trim() ?? "");
        if (page) {
          store.pushPage(page);
          return;
        }
        if (selectionMode && pageContext && value !== undefined) {
          store.selectItem(pageContext.value, value, selectionMode);
        }
      }}
      {...props}
    >
      {children}
      {checked && (
        <span role="img" aria-label=", checked" className="sr-only" />
      )}
      {page && (
        <IconPlaceholder
          lucide="ChevronRightIcon"
          tabler="IconChevronRight"
          hugeicons="ArrowRight01Icon"
          phosphor="CaretRightIcon"
          remixicon="RiArrowRightSLine"
          data-slot="command-stack-item-indicator"
          className="cn-command-stack-item-indicator cn-rtl-flip"
        />
      )}
    </CommandItem>
  );
}

function CommandStackShortcut(
  props: React.ComponentProps<typeof CommandShortcut>,
) {
  return <CommandShortcut render={renderShortcut} {...props} />;
}

function CommandStackSeparator(
  props: React.ComponentProps<typeof CommandSeparator>,
) {
  return <CommandSeparator render={renderSeparator} {...props} />;
}

export {
  CommandStack,
  CommandStackBreadcrumb,
  CommandStackEmpty,
  CommandStackGroup,
  CommandStackInput,
  CommandStackItem,
  CommandStackList,
  CommandStackLoading,
  CommandStackPage,
  CommandStackSeparator,
  CommandStackShortcut,
  useCommandStack,
  type CommandStackSelectionMode,
  type CommandStackValue,
};
