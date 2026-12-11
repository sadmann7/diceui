import { Primitive } from "@diceui/shared";
import * as React from "react";

import { useTagsInputItem } from "./tags-input-item";
import { useTagsInput } from "./tags-input-root";

const ITEM_TEXT_NAME = "TagsInputItemText";

interface TagsInputItemTextProps extends React.ComponentPropsWithoutRef<
  typeof Primitive.span
> {}

const TagsInputItemText = React.forwardRef<
  HTMLSpanElement,
  TagsInputItemTextProps
>((props, ref) => {
  const { children, ...itemTextProps } = props;
  const context = useTagsInput(ITEM_TEXT_NAME);
  const itemContext = useTagsInputItem(ITEM_TEXT_NAME);

  if (itemContext.isEditing && context.editable && !itemContext.disabled) {
    return <TagsInputEditableItemText />;
  }

  return (
    <Primitive.span id={itemContext.textId} {...itemTextProps} ref={ref}>
      {children ?? itemContext.displayValue}
    </Primitive.span>
  );
});

const ItemText = TagsInputItemText;

function TagsInputEditableItemText() {
  const context = useTagsInput(ITEM_TEXT_NAME);
  const {
    inputRef,
    onItemUpdate,
    setEditingIndex,
    setHighlightedIndex,
    value,
  } = context;
  const itemContext = useTagsInputItem(ITEM_TEXT_NAME);
  const [editValue, setEditValue] = React.useState(itemContext.displayValue);

  const onBlur = React.useCallback(() => {
    setEditValue(itemContext.displayValue);
    setEditingIndex(null);
  }, [setEditingIndex, itemContext.displayValue]);

  const onChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const target = event.target;
      target.style.width = "0";
      target.style.width = `${target.scrollWidth + 4}px`;
      setEditValue(event.target.value);
    },
    [],
  );

  const onFocus = React.useCallback(
    (event: React.FocusEvent<HTMLInputElement>) => {
      event.target.select();
      event.target.style.width = "0";
      event.target.style.width = `${event.target.scrollWidth + 4}px`;
    },
    [],
  );

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        const index = value.indexOf(itemContext.value);
        onItemUpdate(index, editValue);
      } else if (event.key === "Escape") {
        setEditValue(itemContext.displayValue);
        setEditingIndex(null);
        setHighlightedIndex(itemContext.index);
        inputRef.current?.focus();
      }
      event.stopPropagation();
    },
    [
      value,
      onItemUpdate,
      setEditingIndex,
      itemContext.displayValue,
      inputRef,
      editValue,
      itemContext.value,
      setHighlightedIndex,
      itemContext.index,
    ],
  );

  return (
    <Primitive.input
      type="text"
      autoCapitalize="off"
      autoComplete="off"
      autoCorrect="off"
      spellCheck="false"
      autoFocus
      aria-describedby={itemContext.textId}
      value={editValue}
      onChange={onChange}
      onKeyDown={onKeyDown}
      onMouseDown={(event) => event.stopPropagation()}
      onTouchStart={(event) => event.stopPropagation()}
      onFocus={onFocus}
      onBlur={onBlur}
      style={{
        outline: "none",
        background: "inherit",
        border: "none",
        font: "inherit",
        color: "inherit",
        padding: 0,
        minWidth: "1ch",
      }}
    />
  );
}

export type { TagsInputItemTextProps };
export { ItemText, TagsInputItemText };
