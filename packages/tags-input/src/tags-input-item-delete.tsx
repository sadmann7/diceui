import { composeEventHandlers, Primitive } from "@diceui/shared";
import * as React from "react";

import { useTagsInputItem } from "./tags-input-item";
import { useTagsInput } from "./tags-input-root";

const ITEM_DELETE_NAME = "TagsInputItemDelete";

interface TagsInputItemDeleteProps extends React.ComponentPropsWithoutRef<
  typeof Primitive.button
> {}

const TagsInputItemDelete = React.forwardRef<
  HTMLButtonElement,
  TagsInputItemDeleteProps
>((props, ref) => {
  const context = useTagsInput(ITEM_DELETE_NAME);
  const itemContext = useTagsInputItem(ITEM_DELETE_NAME);
  const disabled = itemContext.disabled || context.disabled;

  if (itemContext.isEditing) return null;

  return (
    <Primitive.button
      type="button"
      tabIndex={disabled ? undefined : -1}
      aria-labelledby={itemContext.textId}
      aria-controls={itemContext.id}
      aria-current={itemContext.isHighlighted}
      data-state={itemContext.isHighlighted ? "active" : "inactive"}
      data-disabled={disabled ? "" : undefined}
      {...props}
      ref={ref}
      onClick={composeEventHandlers(props.onClick, (event) => {
        if (disabled || context.readOnly) return;
        // Keeps the tag's click handler from highlighting the next tag.
        event.preventDefault();
        const index = context.value.indexOf(itemContext.value);
        context.onItemRemove(index);
      })}
    />
  );
});

TagsInputItemDelete.displayName = ITEM_DELETE_NAME;

const ItemDelete = TagsInputItemDelete;

export type { TagsInputItemDeleteProps };
export { ItemDelete, TagsInputItemDelete };
