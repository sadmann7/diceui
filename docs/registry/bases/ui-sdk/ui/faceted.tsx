"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxSeparator,
  ComboboxStatus,
  ComboboxTrigger,
} from "@ui-sdk/react/combobox";
import { cn } from "cn";
import * as React from "react";

import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

type FacetedSelectedValue<Multiple extends boolean> = Multiple extends true
  ? string[]
  : string;

interface FacetedOption {
  label: string;
  value: string;
}

type FacetedItemSelect = (value: string) => void;

interface FacetedContextValue {
  values: string[];
  labels: Map<string, string>;
  multiple: boolean;
  trigger: HTMLButtonElement | null;
  setTrigger: (trigger: HTMLButtonElement | null) => void;
  itemSelects: Map<string, FacetedItemSelect>;
  announcement: string;
  inputLabel: string | undefined;
  setInputLabel: (label: string | undefined) => void;
  onItemPress: (value: string) => void;
  onContentKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
}

const CLEAR_VALUE = "\u0000faceted-clear";

const FacetedContext = React.createContext<FacetedContextValue | null>(null);

function useFacetedContext(name: string) {
  const context = React.useContext(FacetedContext);
  if (!context) {
    throw new Error(`\`${name}\` must be used within \`Faceted\`.`);
  }
  return context;
}

function getSelectedValues(value: string | string[] | null | undefined) {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}

function renderSlot(slot: string) {
  return (props: React.ComponentProps<"div">) => (
    <div {...props} data-slot={slot} />
  );
}

interface FacetedProps<Multiple extends boolean = false> {
  value?: FacetedSelectedValue<Multiple>;
  defaultValue?: FacetedSelectedValue<Multiple>;
  onValueChange?: (value: FacetedSelectedValue<Multiple> | undefined) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  items?: FacetedOption[];
  multiple?: Multiple;
  query?: string;
  onQueryChange?: (query: string) => void;
  filter?: false;
  children?: React.ReactNode;
}

function Faceted<Multiple extends boolean = false>({
  value,
  defaultValue,
  onValueChange,
  open,
  defaultOpen,
  onOpenChange,
  items,
  multiple = false as Multiple,
  query: queryProp,
  onQueryChange,
  filter,
  children,
}: FacetedProps<Multiple>) {
  const [hasControlledValue, setHasControlledValue] = React.useState(
    value !== undefined,
  );
  if (value !== undefined && !hasControlledValue) setHasControlledValue(true);
  const isValueControlled = hasControlledValue || value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = React.useState<
    string | string[] | undefined
  >(defaultValue);
  const [uncontrolledQuery, setUncontrolledQuery] = React.useState("");
  const query = queryProp ?? uncontrolledQuery;

  function setQuery(nextQuery: string) {
    onQueryChange?.(nextQuery);
    if (queryProp === undefined) setUncontrolledQuery(nextQuery);
  }
  const [trigger, setTrigger] = React.useState<HTMLButtonElement | null>(null);
  const [itemSelects] = React.useState(
    () => new Map<string, FacetedItemSelect>(),
  );
  const [announcement, setAnnouncement] = React.useState("");
  const [inputLabel, setInputLabel] = React.useState<string>();
  const highlightedRef = React.useRef<string | null>(null);

  const values = getSelectedValues(
    isValueControlled ? value : uncontrolledValue,
  );
  const labels = new Map(items?.map((item) => [item.value, item.label]));

  function commitValues(nextValues: string[]) {
    const next = multiple ? nextValues : nextValues[0];
    onValueChange?.(next as FacetedSelectedValue<Multiple> | undefined);
    if (!isValueControlled) setUncontrolledValue(next);
  }

  function onComboboxValueChange(next: string | string[] | null) {
    const nextValues = getSelectedValues(next);
    if (nextValues.includes(CLEAR_VALUE)) {
      itemSelects.get(CLEAR_VALUE)?.(CLEAR_VALUE);
      commitValues([]);
      return;
    }

    const [changed, ...rest] = [
      ...nextValues.filter((item) => !values.includes(item)),
      ...values.filter((item) => !nextValues.includes(item)),
    ];
    const itemSelect =
      changed !== undefined && rest.length === 0
        ? itemSelects.get(changed)
        : undefined;

    if (changed !== undefined && itemSelect) {
      itemSelect(changed);
      return;
    }
    commitValues(nextValues);
    if (multiple && changed !== undefined && rest.length === 0) {
      setAnnouncement(
        `${labels.get(changed) ?? changed} ${nextValues.includes(changed) ? "selected" : "not selected"}`,
      );
    }
  }

  function onItemPress(itemValue: string) {
    if (!multiple && values[0] === itemValue) commitValues([]);
  }

  function onContentKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" || highlightedRef.current === null) return;
    onItemPress(highlightedRef.current);
  }

  const comboboxProps = {
    itemToLabel: (item: string) => labels.get(item) ?? item,
    query,
    onQueryChange: setQuery,
    filter,
    autoHighlight: "always" as const,
    onHighlight: (highlighted: string | null) => {
      highlightedRef.current = highlighted;
    },
    open,
    defaultOpen,
    onOpenChange: (nextOpen: boolean) => {
      if (nextOpen) setQuery("");
      setAnnouncement("");
      onOpenChange?.(nextOpen);
    },
    onOpenChangeComplete: (nextOpen: boolean) => {
      if (!nextOpen) trigger?.focus();
    },
  };

  return (
    <FacetedContext
      value={{
        values,
        labels,
        multiple,
        trigger,
        setTrigger,
        itemSelects,
        announcement,
        inputLabel,
        setInputLabel,
        onItemPress,
        onContentKeyDown,
      }}
    >
      {multiple ? (
        <Combobox
          multiple
          value={values}
          onValueChange={onComboboxValueChange}
          {...comboboxProps}
        >
          {children}
        </Combobox>
      ) : (
        <Combobox
          value={values[0] ?? null}
          onValueChange={onComboboxValueChange}
          {...comboboxProps}
        >
          {children}
        </Combobox>
      )}
    </FacetedContext>
  );
}

function FacetedTrigger({
  className,
  onPointerDown,
  ...props
}: React.ComponentProps<typeof ComboboxTrigger>) {
  const { setTrigger } = useFacetedContext("FacetedTrigger");

  return (
    <ComboboxTrigger
      ref={setTrigger}
      className={cn("cn-faceted-trigger", className)}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.pointerType === "touch"
        ) {
          return;
        }
        event.currentTarget.focus({ preventScroll: true });
      }}
      {...props}
    />
  );
}

interface FacetedValueProps {
  placeholder?: React.ReactNode;
  children?: React.ReactNode | ((selected: FacetedOption[]) => React.ReactNode);
}

function FacetedValue({
  placeholder = "Select options...",
  children,
}: FacetedValueProps) {
  const { values, labels, multiple } = useFacetedContext("FacetedValue");
  const selectedItems = values.map((value) => ({
    value,
    label: labels.get(value) ?? value,
  }));

  if (typeof children === "function") return children(selectedItems);
  if (children != null) return children;

  const selected = multiple && values.length > 2 ? [] : selectedItems;
  const [item] = selected;

  return (
    <span
      data-slot="faceted-value"
      className={cn(
        "cn-faceted-value",
        values.length === 0 && "text-muted-foreground",
      )}
    >
      {multiple && values.length > 0 ? (
        <FacetedBadgeList className="min-w-0 flex-nowrap">
          {values.length > 2 ? (
            <FacetedBadge>
              <bdi>{values.length} selected</bdi>
            </FacetedBadge>
          ) : (
            selected.map((selectedItem) => (
              <FacetedBadge key={selectedItem.value}>
                <bdi className="cn-faceted-value-2">{selectedItem.label}</bdi>
              </FacetedBadge>
            ))
          )}
        </FacetedBadgeList>
      ) : (
        <bdi className="cn-faceted-value-3">
          {item ? item.label : placeholder}
        </bdi>
      )}
      <IconPlaceholder
        lucide="ChevronDown"
        tabler="IconChevronDown"
        hugeicons="ArrowDown01Icon"
        phosphor="CaretDownIcon"
        remixicon="RiArrowDownSLine"
        className="cn-faceted-value-4"
      />
    </span>
  );
}

function FacetedBadgeList({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="faceted-badge-list"
      className={cn("cn-faceted-badge-list", className)}
      {...props}
    />
  );
}

function FacetedBadge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="faceted-badge"
      className={cn("cn-faceted-badge", className)}
      {...props}
    />
  );
}

function FacetedContent({
  className,
  align = "start",
  sideOffset = 4,
  onKeyDown,
  children,
  "aria-label": ariaLabel,
  ...props
}: Omit<React.ComponentProps<typeof ComboboxContent>, "children"> & {
  children?: React.ReactNode;
}) {
  const { trigger, announcement, inputLabel, onContentKeyDown } =
    useFacetedContext("FacetedContent");

  return (
    <ComboboxContent
      anchor={trigger}
      align={align}
      sideOffset={sideOffset}
      render={(contentProps) => (
        <div
          {...contentProps}
          role="dialog"
          aria-label={ariaLabel ?? inputLabel}
          data-slot="faceted-content"
        />
      )}
      className={cn(
        "cn-popover-content cn-faceted-content cn-menu-target cn-menu-translucent gap-0 overflow-hidden p-0.5 outline-hidden [--list-height:var(--available-height)] data-starting-style:opacity-0 data-closed:fill-mode-forwards",
        className,
      )}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        onContentKeyDown(event);
      }}
      {...props}
    >
      {children}
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </ComboboxContent>
  );
}

interface FacetedInputProps extends React.ComponentProps<typeof ComboboxInput> {
  variant?: "default" | "line";
}

function FacetedInput({
  variant = "default",
  className,
  ...props
}: FacetedInputProps) {
  const { setInputLabel } = useFacetedContext("FacetedInput");
  const label = props["aria-label"] ?? props.placeholder;

  React.useLayoutEffect(() => {
    setInputLabel(label);
    return () => setInputLabel(undefined);
  }, [setInputLabel, label]);

  const input = (
    <ComboboxInput
      autoFocus
      aria-label={label}
      render={(inputProps) => (
        <input {...inputProps} data-slot="faceted-input" />
      )}
      className={cn("cn-faceted-input-2 min-w-0", className)}
      {...props}
    />
  );

  if (variant === "line") {
    return (
      <div
        data-slot="faceted-input-wrapper"
        data-variant="line"
        className="cn-faceted-input-wrapper"
      >
        <IconPlaceholder
          lucide="SearchIcon"
          tabler="IconSearch"
          hugeicons="Search01Icon"
          phosphor="MagnifyingGlassIcon"
          remixicon="RiSearchLine"
          className="cn-faceted-input"
        />
        {input}
      </div>
    );
  }

  return (
    <div data-slot="faceted-input-wrapper" className="cn-command-input-wrapper">
      <div className="cn-command-input-group flex size-full min-w-0 items-center gap-1.5 border ps-2">
        <IconPlaceholder
          lucide="SearchIcon"
          tabler="IconSearch"
          hugeicons="Search01Icon"
          phosphor="MagnifyingGlassIcon"
          remixicon="RiSearchLine"
          className="cn-command-input-icon"
        />
        {input}
      </div>
    </div>
  );
}

function FacetedList({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxList>) {
  return (
    <ComboboxList
      render={renderSlot("faceted-list")}
      className={cn(
        "cn-command-list max-h-[min(--spacing(72),var(--list-height))] overflow-x-hidden overflow-y-auto outline-none",
        className,
      )}
      {...props}
    />
  );
}

function FacetedEmpty({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxEmpty>) {
  return (
    <ComboboxEmpty
      render={renderSlot("faceted-empty")}
      className={cn("cn-command-empty not-data-empty:py-0", className)}
      {...props}
    />
  );
}

function FacetedLoading({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxStatus>) {
  return (
    <ComboboxStatus
      render={renderSlot("faceted-loading")}
      className={cn("cn-faceted-loading", className)}
      {...props}
    />
  );
}

function FacetedGroup({
  heading,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof ComboboxGroup>, "children"> & {
  heading?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <ComboboxGroup
      render={renderSlot("faceted-group")}
      className={cn("cn-command-group", className)}
      {...props}
    >
      {heading && (
        <ComboboxGroupLabel cmdk-group-heading="">{heading}</ComboboxGroupLabel>
      )}
      {children}
    </ComboboxGroup>
  );
}

interface FacetedItemProps extends Omit<
  React.ComponentProps<typeof ComboboxItem<string>>,
  "value" | "onSelect"
> {
  value: string;
  onSelect?: (value: string) => void;
}

function FacetedItem({
  value,
  label,
  keywords,
  onSelect,
  onClick,
  className,
  ...props
}: FacetedItemProps) {
  const { labels, itemSelects, onItemPress } = useFacetedContext("FacetedItem");

  React.useLayoutEffect(() => {
    if (!onSelect) return;
    itemSelects.set(value, onSelect);
    return () => {
      itemSelects.delete(value);
    };
  }, [itemSelects, value, onSelect]);

  return (
    <ComboboxItem
      value={value}
      label={label ?? labels.get(value)}
      keywords={[value, ...(keywords ?? [])]}
      render={renderSlot("faceted-item")}
      className={cn(
        "cn-faceted-command-item cn-command-item-ui-sdk group/faceted-item data-disabled:pointer-events-none data-disabled:opacity-50",
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        onItemPress(value);
      }}
      {...props}
    />
  );
}

function FacetedItemIndicator({
  className,
  children,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="faceted-item-indicator"
      className={cn("cn-faceted-item-indicator", className)}
      {...props}
    >
      {children != null && (
        <span className="cn-faceted-item-indicator-2 group-data-[selected]/faceted-item:invisible">
          <span className="sr-only">, </span>
          {children}
        </span>
      )}
      <IconPlaceholder
        lucide="Check"
        tabler="IconCheck"
        hugeicons="Tick02Icon"
        phosphor="CheckIcon"
        remixicon="RiCheckLine"
        className="cn-faceted-item-indicator-3 group-data-[selected]/faceted-item:visible"
      />
    </span>
  );
}

function FacetedClear({
  className,
  children = "Clear",
  onSelect,
  ...props
}: Omit<FacetedItemProps, "value">) {
  const { values, itemSelects } = useFacetedContext("FacetedClear");

  React.useLayoutEffect(() => {
    if (!onSelect) return;
    itemSelects.set(CLEAR_VALUE, onSelect);
    return () => {
      itemSelects.delete(CLEAR_VALUE);
    };
  }, [itemSelects, onSelect]);

  if (values.length === 0) return null;

  return (
    <>
      <FacetedSeparator />
      <FacetedGroup>
        <ComboboxItem
          value={CLEAR_VALUE}
          label={typeof children === "string" ? children : "Clear"}
          render={renderSlot("faceted-clear")}
          className={cn(
            "cn-faceted-command-item cn-command-item-ui-sdk cn-faceted-clear group/faceted-item data-disabled:pointer-events-none data-disabled:opacity-50",
            className,
          )}
          {...props}
        >
          {children}
        </ComboboxItem>
      </FacetedGroup>
    </>
  );
}

function FacetedSeparator({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxSeparator>) {
  return (
    <ComboboxSeparator
      aria-hidden="true"
      render={renderSlot("faceted-separator")}
      className={cn("cn-command-separator cn-faceted-separator", className)}
      {...props}
    />
  );
}

export {
  Faceted,
  FacetedBadge,
  FacetedBadgeList,
  FacetedClear,
  FacetedContent,
  FacetedEmpty,
  FacetedGroup,
  FacetedInput,
  FacetedItem,
  FacetedItemIndicator,
  FacetedList,
  FacetedLoading,
  FacetedSeparator,
  FacetedTrigger,
  FacetedValue,
};
