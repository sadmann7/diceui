import {
  createContext,
  DATA_ITEM_ATTR,
  dispatchDiscreteCustomEvent,
  Primitive,
  setFilterSearch,
  useComposedRefs,
  useId,
  useIsomorphicLayoutEffect,
  useItemSelector,
  useItemVisibility,
  useLabel,
} from "@diceui/shared";
import * as React from "react";

import type { ItemTextElement } from "./combobox-item-text";

import { useComboboxGroupContext } from "./combobox-group";
import { useComboboxListContext } from "./combobox-root";

const ITEM_NAME = "ComboboxItem";
const ITEM_SELECT_EVENT = `${ITEM_NAME}.Select.Event`;

interface ComboboxItemContextValue {
  value: string;
  isSelected: boolean;
  disabled?: boolean;
  textId: string;
  onItemLabelChange: (node: ItemTextElement | null) => void;
}

const [ComboboxItemProvider, useComboboxItemContext] =
  createContext<ComboboxItemContextValue>(ITEM_NAME);

type ItemElement = React.ElementRef<typeof Primitive.div>;

interface ComboboxItemProps extends Omit<
  React.ComponentPropsWithoutRef<typeof Primitive.div>,
  "onSelect"
> {
  /** The value of the item, which can't be an empty string. */
  value: string;

  /** The text the item puts in the input, `value` by default. */
  label?: string;

  /** Whether the item is disabled. */
  disabled?: boolean;

  /** Event handler called when the item is selected. */
  onSelect?: (value: string) => void;
}

const ComboboxItem = React.forwardRef<ItemElement, ComboboxItemProps>(
  (props, forwardedRef) => {
    const {
      value,
      label: labelProp,
      disabled,
      onSelect,
      onClick: onClickProp,
      onPointerDown: onPointerDownProp,
      onPointerUp: onPointerUpProp,
      onPointerMove: onPointerMoveProp,
      ...itemProps
    } = props;
    const context = useComboboxListContext(ITEM_NAME);
    const {
      filterStore,
      inputRef,
      multiple,
      onHighlightedItemChange,
      onInputValueChange,
      onOpenChange,
      onSelectedTextChange,
      onValueChange,
    } = context;
    const groupContext = useComboboxGroupContext(ITEM_NAME, true);
    const { label, onLabelChange } = useLabel<ItemTextElement>({
      defaultValue: labelProp,
    });
    const itemRef = React.useRef<ItemElement | null>(null);
    const isPointerDownRef = React.useRef(false);

    const id = useId();
    const textId = `${id}text`;

    const isSelected = useItemSelector(context.valueStore, (selected) =>
      Array.isArray(selected) ? selected.includes(value) : selected === value,
    );
    const isVisible = useItemVisibility(context.visibilityStore, value);
    const isDisabled = disabled || context.disabled || false;
    const isHighlighted = useItemSelector(
      context.highlightStore,
      (ref) => ref === itemRef && !isDisabled,
    );

    const onDefaultItem = React.useCallback(
      (node: ItemElement | null) => {
        if (!node) return;
        const text = node
          .querySelector(`[id="${textId}"]`)
          ?.textContent?.trim();
        onSelectedTextChange(labelProp ?? text ?? value, value);
      },
      [labelProp, onSelectedTextChange, textId, value],
    );
    const composedRef = useComposedRefs(
      forwardedRef,
      itemRef,
      context.resolvingValue === value ? onDefaultItem : null,
    );

    const onItemSelect = React.useCallback(() => {
      const itemElement = itemRef.current;
      if (!itemElement) return;

      if (onSelect) {
        const itemSelectEvent = new CustomEvent(ITEM_SELECT_EVENT, {
          bubbles: true,
        });

        itemElement.addEventListener(
          ITEM_SELECT_EVENT,
          () => onSelect?.(value),
          {
            once: true,
          },
        );
        dispatchDiscreteCustomEvent(itemElement, itemSelectEvent);
      }

      if (multiple) {
        onInputValueChange("");
      } else {
        const selectedLabel = label ?? itemElement.textContent ?? "";
        onInputValueChange(selectedLabel);
        onSelectedTextChange(selectedLabel, value, true);
        onHighlightedItemChange(null);
        onOpenChange(false);
      }

      setFilterSearch(filterStore, "");
      onValueChange(value);
      inputRef.current?.focus();
    }, [
      label,
      value,
      onSelect,
      multiple,
      onInputValueChange,
      onHighlightedItemChange,
      onOpenChange,
      onSelectedTextChange,
      onValueChange,
      inputRef,
      filterStore,
    ]);

    useIsomorphicLayoutEffect(() => {
      if (value === "") {
        throw new Error(`${ITEM_NAME} value cannot be an empty string`);
      }

      return context.onItemRegister(
        {
          ref: itemRef,
          label,
          value,
          disabled: isDisabled,
          onSelect,
        },
        groupContext?.id,
      );
    }, [
      label,
      value,
      isDisabled,
      onSelect,
      groupContext?.id,
      context.onItemRegister,
    ]);

    useIsomorphicLayoutEffect(() => {
      context.onItemsChange();
      return context.onItemsChange;
    }, [isVisible, isDisabled, context.onItemsChange]);

    const onClick = React.useCallback(
      (event: React.MouseEvent<ItemElement>) => {
        onClickProp?.(event);
        if (event.defaultPrevented) return;

        if (isDisabled || context.readOnly) return;
        event?.currentTarget.focus();
        onItemSelect();
      },
      [onClickProp, isDisabled, context.readOnly, onItemSelect],
    );

    const onPointerDown = React.useCallback(
      (event: React.PointerEvent<ItemElement>) => {
        onPointerDownProp?.(event);
        if (event.defaultPrevented) return;

        if (isDisabled) return;
        isPointerDownRef.current = true;

        const target = event.target;
        if (!(target instanceof Element)) return;
        if (target.hasPointerCapture(event.pointerId)) {
          target.releasePointerCapture(event.pointerId);
        }

        if (
          event.button === 0 &&
          !event.ctrlKey &&
          event.pointerType === "mouse"
        ) {
          event.preventDefault();
        }
      },
      [onPointerDownProp, isDisabled],
    );

    const onPointerUp = React.useCallback(
      (event: React.PointerEvent<ItemElement>) => {
        onPointerUpProp?.(event);
        if (event.defaultPrevented) return;

        if (!isPointerDownRef.current) event.currentTarget?.click();
        isPointerDownRef.current = false;
      },
      [onPointerUpProp],
    );

    const onPointerMove = React.useCallback(
      (event: React.PointerEvent<ItemElement>) => {
        onPointerMoveProp?.(event);
        if (event.defaultPrevented) return;

        if (isDisabled) return;

        onHighlightedItemChange({ ref: itemRef });
      },
      [onPointerMoveProp, isDisabled, onHighlightedItemChange],
    );

    if (!isVisible && context.resolvingValue !== value) return null;

    return (
      <ComboboxItemProvider
        value={value}
        isSelected={isSelected}
        disabled={disabled}
        textId={textId}
        onItemLabelChange={onLabelChange}
      >
        <Primitive.div
          role="option"
          id={id}
          aria-selected={isSelected}
          aria-disabled={isDisabled}
          aria-labelledby={textId}
          {...{ [DATA_ITEM_ATTR]: "" }}
          data-state={isSelected ? "checked" : "unchecked"}
          data-highlighted={isHighlighted ? "" : undefined}
          data-disabled={isDisabled ? "" : undefined}
          tabIndex={disabled ? undefined : -1}
          {...itemProps}
          ref={composedRef}
          onClick={onClick}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerMove={onPointerMove}
        />
      </ComboboxItemProvider>
    );
  },
);

ComboboxItem.displayName = ITEM_NAME;

const Item = ComboboxItem;

export type { ComboboxItemProps, ItemElement };
export { ComboboxItem, ITEM_SELECT_EVENT, Item, useComboboxItemContext };
