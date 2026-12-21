import type { VirtualElement } from "@floating-ui/react";

import {
  type CollectionItem,
  composeRefs,
  createContext,
  type Direction,
  type HighlightingDirection,
  type ItemStore,
  type ItemVisibility,
  Primitive,
  setFilterSearch,
  useCallbackRef,
  useCollection,
  useControllableState,
  useDirection,
  useFilterStore,
  useFormControl,
  useId,
  useItemStore,
  useListHighlighting,
  VisuallyHiddenInput,
} from "@diceui/shared";
import * as React from "react";
import { flushSync } from "react-dom";

import type { ContentElement } from "./mention-content";
import type { InputElement } from "./mention-input";
import type { ItemElement } from "./mention-item";

import { syncMentionsForEdit } from "./mention-range";

function getDataState(open: boolean) {
  return open ? "open" : "closed";
}

const ROOT_NAME = "MentionRoot";
const EMPTY_VALUES: string[] = [];

type RootElement = React.ElementRef<typeof Primitive.div>;

interface ItemData {
  label: string;
  value: string;
  disabled: boolean;
}

interface Mention extends Omit<ItemData, "label" | "disabled"> {
  trigger: string;
  start: number;
  end: number;
}

interface MentionContextValue {
  value: string[];
  onValueChange: (value: string[]) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inputValue: string;
  onInputValueChange: (value: string) => void;
  virtualAnchor: VirtualElement | null;
  onVirtualAnchorChange: (element: VirtualElement | null) => void;
  triggers: readonly string[];
  trigger: string;
  onTriggerChange: (trigger: string) => void;
  getEnabledItems: () => CollectionItem<ItemElement, ItemData>[];
  filterStore: {
    search: string;
    itemCount: number;
    items: Map<string, number>;
  };
  onFilter?: (options: string[], term: string) => string[];
  onItemsFilter: () => void;
  onItemsProbe: () => boolean;
  isProbing: boolean;
  highlightedItem: CollectionItem<ItemElement, ItemData> | null;
  onHighlightedItemChange: (
    item: CollectionItem<ItemElement, ItemData> | null,
  ) => void;
  onHighlightMove: (direction: HighlightingDirection) => void;
  mentions: Mention[];
  onMentionsChange: (mentions: Mention[]) => void;
  onMentionAdd: (value: string) => void;
  isPasting: boolean;
  onIsPastingChange: (isPasting: boolean) => void;
  dir: Direction;
  disabled: boolean;
  exactMatch: boolean;
  loop: boolean;
  modal: boolean;
  readonly: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  listRef: React.RefObject<ContentElement | null>;
  inputId: string;
  labelId: string;
  listId: string;
}

const [MentionProvider, useMentionContext] =
  createContext<MentionContextValue>(ROOT_NAME);

interface MentionListContextValue extends Pick<
  MentionContextValue,
  "disabled" | "inputRef" | "onHighlightedItemChange" | "onMentionAdd"
> {
  onItemRegister: (item: CollectionItem<ItemElement, ItemData>) => () => void;
  selectionStore: ItemStore<(value: string) => boolean>;
  highlightStore: ItemStore<React.RefObject<ItemElement | null> | undefined>;
  visibilityStore: ItemVisibility;
}

const [MentionListProvider, useMentionListContext] =
  createContext<MentionListContextValue>(ROOT_NAME);

interface MentionRootProps extends Omit<
  React.ComponentPropsWithoutRef<typeof Primitive.div>,
  "value" | "defaultValue"
> {
  /** The currently selected value. */
  value?: string[];

  /** The default selected value. */
  defaultValue?: string[];

  /** Event handler called when a mention item is selected. */
  onValueChange?: (value: string[]) => void;

  /** Whether the mention menu is open. */
  open?: boolean;

  /** The default open state. */
  defaultOpen?: boolean;

  /** Event handler called when the open state changes. */
  onOpenChange?: (open: boolean) => void;

  inputValue?: string;

  /** Event handler called when the input value changes. */
  onInputValueChange?: (value: string) => void;

  /** Event handler called with the `value`, `trigger`, `start`, and `end` of each mention when mentions are added, removed, or moved. */
  onMentionsChange?: (mentions: Mention[]) => void;

  /**
   * The character that activates the mention menu when typed, or an array of them for different item types.
   * @default "@"
   */
  trigger?: string | readonly string[];

  /** The direction the mention should open. */
  dir?: Direction;

  /** Whether the mention is disabled. */
  disabled?: boolean;

  /** A custom filter that returns the matching options in place of the default filtering. */
  onFilter?: (options: string[], term: string) => string[];

  /**
   * Whether the mention uses exact instead of fuzzy matching, ignored with `onFilter`.
   * @default false
   */
  exactMatch?: boolean;

  /**
   * Whether the mention loops through items.
   * @default false
   */
  loop?: boolean;

  /**
   * Whether the mention is modal.
   * @default false
   */
  modal?: boolean;

  /**
   * Whether the mention is read-only.
   * @default false
   */
  readonly?: boolean;

  /**
   * Whether the mention is required in a form context.
   * @default false
   */
  required?: boolean;

  /** The name of the mention for form submission. */
  name?: string;
}

const MentionRoot = React.forwardRef<RootElement, MentionRootProps>(
  (props, forwardedRef) => {
    const {
      children,
      open: openProp,
      defaultOpen = false,
      onOpenChange: onOpenChangeProp,
      inputValue: inputValueProp,
      onInputValueChange,
      value: valueProp,
      defaultValue,
      onValueChange,
      onMentionsChange,
      onFilter,
      trigger: triggerProp = "@",
      dir: dirProp,
      disabled = false,
      exactMatch = false,
      loop = false,
      modal = false,
      readonly = false,
      required = false,
      name,
      ...rootProps
    } = props;

    const listRef = React.useRef<ContentElement | null>(null);
    const inputRef = React.useRef<InputElement | null>(null);

    const inputId = useId();
    const labelId = useId();
    const listId = useId();

    const { collectionRef, itemMap, getItems, onItemRegister } = useCollection<
      ItemElement,
      ItemData
    >();
    const {
      isFormControl,
      trigger: formTrigger,
      onTriggerChange: onFormTriggerChange,
    } = useFormControl<RootElement>();
    const composedRef = composeRefs(forwardedRef, collectionRef, (node) =>
      onFormTriggerChange(node),
    );

    const dir = useDirection(dirProp);
    const [open = false, setOpen] = useControllableState({
      prop: openProp,
      defaultProp: defaultOpen,
      onChange: onOpenChangeProp,
    });
    const [value = EMPTY_VALUES, setValue] = useControllableState({
      prop: valueProp,
      defaultProp: defaultValue,
      onChange: onValueChange,
    });
    const [inputValue = "", setInputValue] = useControllableState({
      prop: inputValueProp,
      defaultProp: "",
      onChange: onInputValueChange,
    });
    const triggers =
      typeof triggerProp === "string" ? [triggerProp] : triggerProp;
    const [activeTrigger, setActiveTrigger] = React.useState(triggers[0] ?? "");
    const trigger = triggers.includes(activeTrigger)
      ? activeTrigger
      : (triggers[0] ?? "");
    const [virtualAnchor, setVirtualAnchor] =
      React.useState<VirtualElement | null>(null);
    const [highlightedItem, setHighlightedItem] = React.useState<CollectionItem<
      ItemElement,
      ItemData
    > | null>(null);
    const [mentions = [], setMentions] = useControllableState<Mention[]>({
      defaultProp: [],
      onChange: onMentionsChange,
    });
    const [isPasting, setIsPasting] = React.useState(false);
    const [isProbing, setIsProbing] = React.useState(false);

    const { filterStore, onItemsFilter, getIsItemVisible, visibilityStore } =
      useFilterStore({
        itemMap,
        onFilter,
        exactMatch,
        onCallback: (itemCount) => {
          if (itemCount === 0) {
            setOpen(false);
            setHighlightedItem(null);
            setVirtualAnchor(null);
          }
        },
      });

    const onTriggerChange = React.useCallback((nextTrigger: string) => {
      // Filtering reads the registered items, so the new trigger's items have to mount first.
      flushSync(() => {
        setActiveTrigger(nextTrigger);
        setHighlightedItem(null);
      });
    }, []);

    const onItemsProbe = React.useCallback(() => {
      // Items only register while mounted, so a closed list mounts them hidden to filter.
      flushSync(() => setIsProbing(true));
      onItemsFilter();
      setIsProbing(false);
      return filterStore.itemCount > 0;
    }, [onItemsFilter, filterStore]);

    const getIsItemSelected = React.useCallback(
      (itemValue: string) => {
        if (!value.includes(itemValue)) return false;

        const itemMentions = mentions.filter(
          (mention) => mention.value === itemValue,
        );
        return (
          itemMentions.length === 0 ||
          itemMentions.some((mention) => mention.trigger === trigger)
        );
      },
      [value, mentions, trigger],
    );

    const getEnabledItems = React.useCallback(() => {
      return getItems().filter((item) => !item.disabled);
    }, [getItems]);

    const onOpenChange = React.useCallback(
      (nextOpen: boolean) => {
        if (nextOpen && filterStore.search && filterStore.itemCount === 0) {
          return;
        }
        setOpen(nextOpen);
        if (nextOpen) {
          requestAnimationFrame(() => {
            const firstItem = getEnabledItems().find((item) =>
              getIsItemVisible(item.value),
            );
            setHighlightedItem(firstItem ?? null);
          });
        } else {
          setHighlightedItem(null);
          setVirtualAnchor(null);
        }
      },
      [setOpen, getEnabledItems, getIsItemVisible, filterStore],
    );

    const { onHighlightMove } = useListHighlighting({
      highlightedItem,
      onHighlightedItemChange: setHighlightedItem,
      getItems: React.useCallback(() => {
        return getItems().filter(
          (item) => !item.disabled && getIsItemVisible(item.value),
        );
      }, [getItems, getIsItemVisible]),
      getIsItemSelected: (item) => getIsItemSelected(item.value),
      loop,
    });

    const onMentionAdd = React.useCallback(
      (payloadValue: string) => {
        const input = inputRef.current;
        if (!input) return;

        const insertionPoint = input.selectionStart ?? 0;
        const beforeCursor = input.value.slice(0, insertionPoint);
        const triggerIndex = beforeCursor.lastIndexOf(trigger);
        if (triggerIndex === -1) return;

        const mentionLabel =
          getEnabledItems().find((item) => item.value === payloadValue)
            ?.label ?? payloadValue;
        const mentionText = `${trigger}${mentionLabel}`;
        const beforeTrigger = beforeCursor.slice(0, triggerIndex);
        const afterSearchText = input.value.slice(insertionPoint);
        const newValue = `${beforeTrigger}${mentionText} ${afterSearchText}`;

        const delta = newValue.length - input.value.length;

        const newMention: Mention = {
          value: payloadValue,
          trigger,
          start: triggerIndex,
          end: triggerIndex + mentionText.length,
        };

        setMentions(
          (prev) =>
            syncMentionsForEdit(
              prev ?? [],
              triggerIndex,
              insertionPoint,
              delta,
              [newMention],
            ).mentions,
        );

        input.value = newValue;
        setInputValue(newValue);
        setValue((prev) => [...(prev ?? []), payloadValue]);

        const newCursorPosition = triggerIndex + mentionText.length + 1;
        input.setSelectionRange(newCursorPosition, newCursorPosition);

        setOpen(false);
        setHighlightedItem(null);
        setFilterSearch(filterStore, "");
      },
      [
        trigger,
        setMentions,
        setInputValue,
        setValue,
        setOpen,
        getEnabledItems,
        filterStore,
      ],
    );

    const selectionStore = useItemStore(getIsItemSelected);
    const highlightStore = useItemStore(highlightedItem?.ref);
    const onItemMentionAdd = useCallbackRef(onMentionAdd);

    return (
      <MentionProvider
        open={open}
        onOpenChange={onOpenChange}
        inputValue={inputValue}
        onInputValueChange={setInputValue}
        value={value}
        onValueChange={setValue}
        virtualAnchor={virtualAnchor}
        onVirtualAnchorChange={setVirtualAnchor}
        triggers={triggers}
        trigger={trigger}
        onTriggerChange={onTriggerChange}
        getEnabledItems={getEnabledItems}
        filterStore={filterStore}
        onFilter={onFilter}
        onItemsFilter={onItemsFilter}
        onItemsProbe={onItemsProbe}
        isProbing={isProbing}
        highlightedItem={highlightedItem}
        onHighlightedItemChange={setHighlightedItem}
        onHighlightMove={onHighlightMove}
        mentions={mentions}
        onMentionsChange={setMentions}
        onMentionAdd={onMentionAdd}
        isPasting={isPasting}
        onIsPastingChange={setIsPasting}
        dir={dir}
        disabled={disabled}
        exactMatch={exactMatch}
        loop={loop}
        modal={modal}
        readonly={readonly}
        inputRef={inputRef}
        listRef={listRef}
        inputId={inputId}
        labelId={labelId}
        listId={listId}
      >
        <MentionListProvider
          selectionStore={selectionStore}
          highlightStore={highlightStore}
          visibilityStore={visibilityStore}
          disabled={disabled}
          inputRef={inputRef}
          onItemRegister={onItemRegister}
          onHighlightedItemChange={setHighlightedItem}
          onMentionAdd={onItemMentionAdd}
        >
          <Primitive.div ref={composedRef} {...rootProps}>
            {children}
            {isFormControl && name && (
              <VisuallyHiddenInput
                type="hidden"
                control={formTrigger}
                name={name}
                value={value}
                disabled={disabled}
                readOnly={readonly}
                required={required}
              />
            )}
          </Primitive.div>
        </MentionListProvider>
      </MentionProvider>
    );
  },
);

MentionRoot.displayName = ROOT_NAME;

const Root = MentionRoot;

export type { ItemData, Mention, MentionRootProps };
export {
  getDataState,
  MentionRoot,
  Root,
  useMentionContext,
  useMentionListContext,
};
