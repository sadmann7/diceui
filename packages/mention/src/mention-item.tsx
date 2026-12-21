import {
  composeEventHandlers,
  composeRefs,
  createContext,
  DATA_ITEM_ATTR,
  Primitive,
  useId,
  useIsomorphicLayoutEffect,
  useItemSelector,
  useItemVisibility,
} from "@diceui/shared";
import * as React from "react";

import { type ItemData, useMentionListContext } from "./mention-root";

const ITEM_NAME = "MentionItem";

type ItemElement = React.ElementRef<typeof Primitive.div>;

interface MentionItemContext extends ItemData {}

const [MentionItemProvider, useMentionItemContext] =
  createContext<MentionItemContext>(ITEM_NAME);

interface MentionItemProps extends React.ComponentPropsWithoutRef<
  typeof Primitive.div
> {
  /** The value of the item, which can't be an empty string. */
  value: string;

  /** The text the item puts in the input, `value` by default. */
  label?: string;

  /** Whether the item is disabled. */
  disabled?: boolean;
}

const MentionItem = React.forwardRef<ItemElement, MentionItemProps>(
  (props, forwardedRef) => {
    const { value, label: labelProp, disabled = false, ...itemProps } = props;
    const context = useMentionListContext(ITEM_NAME);
    const [itemNode, setItemNode] = React.useState<ItemElement | null>(null);
    const composedRef = composeRefs(forwardedRef, (node) => setItemNode(node));
    const id = useId();

    const label = labelProp ?? value;
    const isDisabled = disabled || context.disabled;
    const isSelected = useItemSelector(
      context.selectionStore,
      (getIsItemSelected) => getIsItemSelected(value),
    );
    const isHighlighted = useItemSelector(
      context.highlightStore,
      (ref) => ref?.current?.id === id,
    );
    const isVisible = useItemVisibility(context.visibilityStore, value);

    useIsomorphicLayoutEffect(() => {
      if (value === "") {
        throw new Error(`\`${ITEM_NAME}\` value cannot be an empty string`);
      }

      return context.onItemRegister({
        ref: { current: itemNode },
        value,
        label,
        disabled: isDisabled,
      });
    }, [label, value, isDisabled, itemNode, context.onItemRegister]);

    if (!isVisible) return null;

    return (
      <MentionItemProvider label={label} value={value} disabled={isDisabled}>
        <Primitive.div
          role="option"
          id={id}
          aria-selected={isSelected}
          {...{ [DATA_ITEM_ATTR]: "" }}
          data-selected={isSelected ? "" : undefined}
          data-highlighted={isHighlighted ? "" : undefined}
          data-disabled={isDisabled ? "" : undefined}
          {...itemProps}
          ref={composedRef}
          onClick={composeEventHandlers(itemProps.onClick, () => {
            if (isDisabled) return;
            const inputElement = context.inputRef.current;
            if (!inputElement) return;

            context.onMentionAdd(value);
            inputElement.focus();
          })}
          onPointerDown={composeEventHandlers(
            itemProps.onPointerDown,
            (event) => {
              if (isDisabled) return;

              // Prevents implicit pointer capture.
              const target = event.target;
              if (!(target instanceof HTMLElement)) return;
              if (target.hasPointerCapture(event.pointerId)) {
                target.releasePointerCapture(event.pointerId);
              }

              if (event.button === 0 && !event.ctrlKey) {
                // Keeps the item from stealing focus from the input, for mouse and touch.
                event.preventDefault();
              }
            },
          )}
          onPointerMove={composeEventHandlers(itemProps.onPointerMove, () => {
            if (isDisabled || !itemNode) return;
            context.onHighlightedItemChange({
              ref: { current: itemNode },
              label,
              value,
              disabled: isDisabled,
            });
          })}
        />
      </MentionItemProvider>
    );
  },
);

MentionItem.displayName = ITEM_NAME;

const Item = MentionItem;

export type { ItemElement, MentionItemProps };
export { Item, MentionItem, useMentionItemContext };
