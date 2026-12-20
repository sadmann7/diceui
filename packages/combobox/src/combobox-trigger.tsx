import { composeEventHandlers, Primitive } from "@diceui/shared";
import * as React from "react";

import { useComboboxContext } from "./combobox-root";

const TRIGGER_NAME = "ComboboxTrigger";

interface ComboboxTriggerProps extends React.ComponentPropsWithoutRef<
  typeof Primitive.button
> {}

const ComboboxTrigger = React.forwardRef<
  HTMLButtonElement,
  ComboboxTriggerProps
>((props, forwardedRef) => {
  const { disabled, ...triggerProps } = props;

  const context = useComboboxContext(TRIGGER_NAME);

  const isDisabled = disabled || context.disabled;

  return (
    <Primitive.button
      type="button"
      aria-haspopup="listbox"
      aria-expanded={context.open}
      aria-controls={context.open ? context.listId : undefined}
      data-state={context.open ? "open" : "closed"}
      data-disabled={isDisabled ? "" : undefined}
      dir={context.dir}
      disabled={isDisabled}
      tabIndex={isDisabled ? undefined : -1}
      {...triggerProps}
      ref={forwardedRef}
      onClick={composeEventHandlers(triggerProps.onClick, async () => {
        const newOpenState = !context.open;
        context.onOpenChange(newOpenState);

        await new Promise((resolve) => requestAnimationFrame(resolve));

        const input = context.inputRef.current;
        if (input) {
          input.focus();
          const length = input.value.length;
          input.setSelectionRange(length, length);
        }

        if (!newOpenState) return;

        if (context.value.length > 0) {
          context.onHighlightMove("selected");
          return;
        }

        if (context.autoHighlight && !context.open) {
          context.onHighlightMove("first");
        }
      })}
      onPointerDown={composeEventHandlers(
        triggerProps.onPointerDown,
        (event) => {
          if (context.disabled) return;

          // Prevents implicit pointer capture.
          const target = event.target;
          if (!(target instanceof Element)) return;
          if (target.hasPointerCapture(event.pointerId)) {
            target.releasePointerCapture(event.pointerId);
          }

          // Clicks on the input keep their default so its text stays selectable, while
          // clicks elsewhere can't steal focus.
          if (
            event.button === 0 &&
            !event.ctrlKey &&
            event.pointerType === "mouse" &&
            !(event.target instanceof HTMLInputElement)
          ) {
            event.preventDefault();
          }
        },
      )}
    />
  );
});

ComboboxTrigger.displayName = TRIGGER_NAME;

const Trigger = ComboboxTrigger;

export type { ComboboxTriggerProps };
export { ComboboxTrigger, Trigger };
