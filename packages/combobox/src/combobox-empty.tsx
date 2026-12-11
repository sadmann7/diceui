import { Primitive } from "@diceui/shared";
import * as React from "react";

import { useComboboxContext } from "./combobox-root";

const EMPTY_NAME = "ComboboxEmpty";

interface ComboboxEmptyProps extends React.ComponentPropsWithoutRef<
  typeof Primitive.div
> {
  /**
   * Controls the empty state during manual filtering and forces it visible otherwise when true.
   */
  keepVisible?: boolean;
}

const ComboboxEmpty = React.forwardRef<HTMLDivElement, ComboboxEmptyProps>(
  (props, forwardedRef) => {
    const { keepVisible, ...emptyProps } = props;
    const context = useComboboxContext(EMPTY_NAME);

    const hasItems = React.useSyncExternalStore(
      context.subscribeToItems,
      context.getHasItems,
      context.getHasItems,
    );
    const isVisible = context.manualFiltering
      ? (keepVisible ?? (!hasItems && context.inputValue.trim() !== ""))
      : context.getIsListEmpty(keepVisible);

    if (!context.open || !isVisible) return null;

    return (
      <Primitive.div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-state="empty"
        {...emptyProps}
        ref={forwardedRef}
      />
    );
  },
);

ComboboxEmpty.displayName = EMPTY_NAME;

const Empty = ComboboxEmpty;

export type { ComboboxEmptyProps };
export { ComboboxEmpty, Empty };
