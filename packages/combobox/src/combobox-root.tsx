import {
  type CollectionItem,
  createContext,
  type Direction,
  type FilterStore,
  forwardRef,
  type HighlightingDirection,
  type ItemStore,
  type ItemVisibility,
  Primitive,
  setFilterSearch,
  useAnchor,
  useCallbackRef,
  useCollection,
  useComposedRefs,
  useControllableState,
  useDirection,
  useFilterStore,
  useFormControl,
  useId,
  useItemStore,
  useListHighlighting,
  VisuallyHiddenInput,
  type WithDisplayName,
  type WithForwardedRef,
} from "@diceui/shared";
import * as React from "react";

import type { AnchorElement } from "./combobox-anchor";
import type { ContentElement } from "./combobox-content";
import type { InputElement } from "./combobox-input";
import type { ItemElement } from "./combobox-item";

function getDataState(open: boolean) {
  return open ? "open" : "closed";
}

const ROOT_NAME = "ComboboxRoot";
const EMPTY_VALUES: string[] = [];

type Value<Multiple extends boolean = false> = Multiple extends true
  ? string[]
  : string;

interface ItemData {
  label: string;
  value: string;
  disabled?: boolean;
  onSelect?: (value: string) => void;
}

type RootElement = React.ElementRef<typeof Primitive.div>;

interface ComboboxContextValue<Multiple extends boolean = false> {
  value: Value<Multiple>;
  onValueChange: (value: Value<Multiple>) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inputValue: string;
  onInputValueChange: (value: string) => void;
  selectedText: string;
  isResolvingDefault: boolean;
  onSelectedTextChange: (value: string) => void;
  filterStore: FilterStore;
  onFilter?: (options: string[], term: string) => string[];
  onItemsFilter: () => void;
  highlightedItem: CollectionItem<ItemElement, ItemData> | null;
  onHighlightedItemChange: (
    item: CollectionItem<ItemElement, ItemData> | null,
  ) => void;
  highlightedBadgeIndex: number;
  onHighlightedBadgeIndexChange: (index: number) => void;
  onItemRemove: (value: string) => void;
  onHighlightMove: (direction: HighlightingDirection) => void;
  getIsListEmpty: (manual?: boolean) => boolean;
  subscribeToItems: (listener: () => void) => () => void;
  getHasItems: () => boolean;
  hasAnchor: boolean;
  onHasAnchorChange: (value: boolean) => void;
  hasBadgeList: boolean;
  onHasBadgeListChange: (value: boolean) => void;
  autoHighlight: boolean;
  disabled: boolean;
  loop: boolean;
  manualFiltering: boolean;
  modal: boolean;
  multiple: Multiple;
  openOnFocus: boolean;
  preserveInputOnBlur: boolean;
  readOnly: boolean;
  dir: Direction;
  collectionRef: React.RefObject<ItemElement | null>;
  listRef: React.RefObject<ContentElement | null>;
  inputRef: React.RefObject<InputElement | null>;
  anchorRef: React.RefObject<AnchorElement | null>;
  inputId: string;
  labelId: string;
  listId: string;
}

const [ComboboxProvider, useComboboxContext] =
  createContext<ComboboxContextValue<boolean>>(ROOT_NAME);

interface ComboboxListContextValue extends Pick<
  ComboboxContextValue<boolean>,
  | "disabled"
  | "filterStore"
  | "inputRef"
  | "isResolvingDefault"
  | "multiple"
  | "onHighlightedItemChange"
  | "onInputValueChange"
  | "onOpenChange"
  | "onSelectedTextChange"
  | "onValueChange"
  | "readOnly"
> {
  valueStore: ItemStore<string | string[]>;
  highlightStore: ItemStore<React.RefObject<ItemElement | null> | undefined>;
  visibilityStore: ItemVisibility;
  onItemRegister: (
    item: CollectionItem<ItemElement, ItemData>,
    groupId?: string,
  ) => () => void;
}

const [ComboboxListProvider, useComboboxListContext] =
  createContext<ComboboxListContextValue>(ROOT_NAME);

interface ComboboxRootProps<Multiple extends boolean = false> extends Omit<
  React.ComponentPropsWithoutRef<typeof Primitive.div>,
  "value" | "defaultValue" | "onValueChange"
> {
  /** The current value of the combobox, an array when `multiple` is true. */
  value?: Value<Multiple>;

  /** The default value of the combobox, an array when `multiple` is true. */
  defaultValue?: Value<Multiple>;

  /** Event handler called when the value changes, with an array when `multiple` is true. */
  onValueChange?: (value: Value<Multiple>) => void;

  /** Whether the combobox is open. */
  open?: boolean;
  /**
   * Whether the combobox is open by default.
   * @default false
   */
  defaultOpen?: boolean;

  /** Event handler called when the open state of the combobox changes. */
  onOpenChange?: (open: boolean) => void;

  /** The current input value of the combobox. */
  inputValue?: string;

  /** Event handler called when the input value changes. */
  onInputValueChange?: (value: string) => void;

  /** A custom filter that returns the matching options in place of the default filtering. */
  onFilter?: (options: string[], inputValue: string) => string[];

  /**
   * The reading direction of the combobox.
   * @default "ltr"
   */
  dir?: Direction;

  /**
   * Whether to automatically highlight the first visible item when filtering.
   * @default false
   */
  autoHighlight?: boolean;

  /** Whether the combobox is disabled. */
  disabled?: boolean;

  /**
   * Whether the combobox uses exact instead of fuzzy matching, ignored with `manualFiltering` or `onFilter`.
   * @default false
   */
  exactMatch?: boolean;

  /**
   * Whether the combobox should filter items externally.
   * @default false
   */
  manualFiltering?: boolean;

  /**
   * Whether the combobox loops through items.
   * @default false
   */
  loop?: boolean;

  /**
   * Whether the combobox is modal.
   * @default false
   */
  modal?: boolean;

  /**
   * Whether the combobox allows multiple values.
   * @default false
   */
  multiple?: Multiple;

  /**
   * Whether the combobox opens on input focus.
   * @default false
   */
  openOnFocus?: boolean;

  /**
   * Whether to preserve the input value when the input is blurred and no item is selected.
   * @default false
   */
  preserveInputOnBlur?: boolean;

  /**
   * Whether the combobox is read-only.
   * @default false
   */
  readOnly?: boolean;

  /**
   * Whether the combobox is required in a form context.
   * @default false
   */
  required?: boolean;

  /** The name of the combobox for form submission. */
  name?: string;
}

function ComboboxRootImpl<Multiple extends boolean = false>(
  props: ComboboxRootProps<Multiple>,
  forwardedRef: React.ForwardedRef<RootElement>,
) {
  const {
    value: valueProp,
    defaultValue,
    onValueChange: onValueChangeProp,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    inputValue: inputValueProp,
    onInputValueChange,
    onFilter,
    autoHighlight = false,
    disabled = false,
    exactMatch = false,
    manualFiltering = false,
    loop = false,
    modal = false,
    multiple = false,
    openOnFocus = false,
    preserveInputOnBlur = false,
    readOnly = false,
    required = false,
    dir: dirProp,
    name,
    children,
    ...rootProps
  } = props;

  const inputRef = React.useRef<InputElement | null>(null);
  const listRef = React.useRef<ContentElement | null>(null);

  const inputId = useId();
  const labelId = useId();
  const listId = useId();

  const dir = useDirection(dirProp);
  const {
    collectionRef,
    getItems,
    itemMap,
    groupMap,
    onItemRegister: registerItem,
  } = useCollection<ItemElement, ItemData>({
    grouped: true,
  });
  const [itemListeners] = React.useState(() => new Set<() => void>());
  const subscribeToItems = React.useCallback(
    (listener: () => void) => {
      itemListeners.add(listener);
      return () => itemListeners.delete(listener);
    },
    [itemListeners],
  );
  const onItemRegister = React.useCallback<
    ComboboxListContextValue["onItemRegister"]
  >(
    (item, groupId) => {
      const unregister = registerItem(item, groupId);
      if (itemMap.size === 1) {
        for (const listener of itemListeners) listener();
      }
      return () => {
        unregister();
        if (itemMap.size === 0) {
          for (const listener of itemListeners) listener();
        }
      };
    },
    [registerItem, itemMap, itemListeners],
  );

  const { anchorRef, hasAnchor, onHasAnchorChange } =
    useAnchor<AnchorElement>();
  const { isFormControl, trigger, onTriggerChange } =
    useFormControl<RootElement>();
  const composedRef = useComposedRefs(forwardedRef, collectionRef, (node) =>
    onTriggerChange(node),
  );

  const [itemText, setSelectedText] = React.useState(() =>
    !multiple && valueProp === undefined && defaultValue ? undefined : "",
  );
  const [highlightedItem, setHighlightedItem] = React.useState<CollectionItem<
    ItemElement,
    ItemData
  > | null>(null);
  const onHighlightedItemChange = React.useCallback(
    (item: CollectionItem<ItemElement, ItemData> | null) => {
      setHighlightedItem((prevItem) => {
        if (!prevItem || !item) return item;
        const isSameItem =
          prevItem.ref === item.ref &&
          prevItem.value === item.value &&
          prevItem.label === item.label &&
          prevItem.disabled === item.disabled &&
          prevItem.onSelect === item.onSelect;
        if (!isSameItem) return item;
        const itemId = item.ref.current?.id;
        const inputPointsAtItem =
          !!itemId &&
          inputRef.current?.getAttribute("aria-activedescendant") === itemId;
        if (inputPointsAtItem) return prevItem;
        return prevItem === item ? { ...item } : item;
      });
    },
    [],
  );
  const [highlightedBadgeIndex, setHighlightedBadgeIndex] = React.useState(-1);
  const [hasBadgeList, setHasBadgeList] = React.useState(false);

  const [open = false, setOpen] = useControllableState({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: (newOpen) => {
      if (!newOpen) {
        setFilterSearch(filterStore, "");
      }
      onOpenChange?.(newOpen);
      if (multiple) {
        setHighlightedBadgeIndex(-1);
      }
    },
  });
  const [value = multiple ? EMPTY_VALUES : "", setValue] = useControllableState(
    {
      prop: valueProp,
      defaultProp: defaultValue,
      onChange: onValueChangeProp,
    },
  );
  const isResolvingDefault = itemText === undefined && !!value;
  const selectedText = itemText ?? String(value);
  const [inputValue = selectedText, setInputValue] = useControllableState({
    defaultProp: itemText,
    prop: inputValueProp,
    onChange: (payload) => {
      if (disabled || readOnly) return;
      onInputValueChange?.(payload);
      if (autoHighlight && open) {
        onHighlightMove("first");
      }
    },
  });

  const {
    filterStore,
    onItemsFilter,
    getIsItemVisible,
    getIsListEmpty,
    visibilityStore,
  } = useFilterStore({
    itemMap,
    groupMap,
    isInputControlled: inputValueProp !== undefined,
    onFilter,
    exactMatch,
    manualFiltering,
  });

  const onValueChange = React.useCallback(
    (newValue: string | string[]) => {
      if (disabled || readOnly) return;

      if (multiple) {
        const currentValue = Array.isArray(value) ? value : [];
        const typedNewValue = typeof newValue === "string" ? newValue : "";
        if (!typedNewValue) return;
        const newValues = currentValue.includes(typedNewValue)
          ? currentValue.filter((v) => v !== newValue)
          : [...currentValue, newValue];
        setValue(newValues as Value<Multiple>);
        return;
      }

      setValue(newValue as Value<Multiple>);
    },
    [multiple, setValue, value, disabled, readOnly],
  );

  const onItemRemove = React.useCallback(
    (currentValue: string) => {
      const newValues = Array.isArray(value)
        ? value.filter((v) => v !== currentValue)
        : [];
      setValue(newValues as Value<Multiple>);
    },
    [setValue, value],
  );

  const highlightStore = useItemStore(highlightedItem?.ref);
  const { onHighlightMove } = useListHighlighting({
    highlightedItem,
    onHighlightedItemChange,
    onItemScroll: (element) => {
      // A portaled list starts at the top of the document until Floating UI positions it.
      requestAnimationFrame(() => {
        if (highlightStore.getState()?.current === element) {
          element.scrollIntoView({ block: "nearest" });
        }
      });
    },
    getItems: React.useCallback(() => {
      return getItems().filter(
        (item) => !item.disabled && getIsItemVisible(item.value),
      );
    }, [getItems, getIsItemVisible]),
    getIsItemSelected: (item) => {
      const selectedValue = Array.isArray(value) ? value[0] : value;
      return item.value === selectedValue;
    },
    loop,
  });

  const onItemInputChange = useCallbackRef(setInputValue);
  const onItemOpenChange = useCallbackRef(setOpen);
  const onItemValueChange = useCallbackRef(onValueChange);
  const valueStore = useItemStore(value);

  return (
    <ComboboxProvider
      value={value}
      onValueChange={onValueChange}
      open={open}
      onOpenChange={setOpen}
      inputValue={inputValue}
      onInputValueChange={setInputValue}
      selectedText={selectedText}
      isResolvingDefault={isResolvingDefault}
      onSelectedTextChange={setSelectedText}
      filterStore={filterStore}
      onFilter={onFilter}
      onItemsFilter={onItemsFilter}
      highlightedItem={highlightedItem}
      onHighlightedItemChange={onHighlightedItemChange}
      highlightedBadgeIndex={highlightedBadgeIndex}
      onHighlightedBadgeIndexChange={setHighlightedBadgeIndex}
      subscribeToItems={subscribeToItems}
      getHasItems={() => itemMap.size > 0}
      onItemRemove={onItemRemove}
      onHighlightMove={onHighlightMove}
      getIsListEmpty={getIsListEmpty}
      hasAnchor={hasAnchor}
      onHasAnchorChange={onHasAnchorChange}
      hasBadgeList={hasBadgeList}
      onHasBadgeListChange={setHasBadgeList}
      autoHighlight={autoHighlight}
      disabled={disabled}
      loop={loop}
      manualFiltering={manualFiltering}
      modal={modal}
      multiple={multiple}
      openOnFocus={openOnFocus}
      preserveInputOnBlur={preserveInputOnBlur}
      readOnly={readOnly}
      collectionRef={collectionRef}
      listRef={listRef}
      inputRef={inputRef}
      anchorRef={anchorRef}
      dir={dir}
      inputId={inputId}
      labelId={labelId}
      listId={listId}
    >
      <ComboboxListProvider
        valueStore={valueStore}
        highlightStore={highlightStore}
        visibilityStore={visibilityStore}
        filterStore={filterStore}
        inputRef={inputRef}
        disabled={disabled}
        readOnly={readOnly}
        multiple={multiple}
        isResolvingDefault={isResolvingDefault}
        onItemRegister={manualFiltering ? onItemRegister : registerItem}
        onHighlightedItemChange={onHighlightedItemChange}
        onSelectedTextChange={setSelectedText}
        onInputValueChange={onItemInputChange}
        onOpenChange={onItemOpenChange}
        onValueChange={onItemValueChange}
      >
        <Primitive.div {...rootProps} ref={composedRef}>
          {children}
          {isFormControl && name && (
            <VisuallyHiddenInput
              type="hidden"
              control={trigger}
              name={name}
              value={value}
              disabled={disabled}
              readOnly={readOnly}
              required={required}
            />
          )}
        </Primitive.div>
      </ComboboxListProvider>
    </ComboboxProvider>
  );
}

interface ComboboxRootComponentProps extends WithDisplayName {
  <Multiple extends boolean = false>(
    props: ComboboxRootProps<Multiple> &
      WithForwardedRef<typeof ComboboxRootImpl>,
  ): React.JSX.Element;
}

const ComboboxRoot = forwardRef(ComboboxRootImpl) as ComboboxRootComponentProps;

ComboboxRoot.displayName = ROOT_NAME;

const Root = ComboboxRoot;

export type { ComboboxRootComponentProps, ComboboxRootProps };
export {
  ComboboxRoot,
  getDataState,
  Root,
  useComboboxContext,
  useComboboxListContext,
};
