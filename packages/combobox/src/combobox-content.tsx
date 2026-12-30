import {
  type Align,
  type AnchorPositionerProps,
  composeEventHandlers,
  createContext,
  type PointerDownOutsideEvent,
  Presence,
  Primitive,
  type Side,
  useAnchorPositioner,
  useComposedRefs,
  useDismiss,
  useIsomorphicLayoutEffect,
  useScrollLock,
} from "@diceui/shared";
import { FloatingFocusManager } from "@floating-ui/react";
import * as React from "react";

import { getDataState, useComboboxContext } from "./combobox-root";

const CONTENT_NAME = "ComboboxContent";

type ContentElement = React.ElementRef<typeof Primitive.div>;

interface ComboboxContentContextValue {
  side: Side;
  align: Align;
  onArrowChange: (arrow: HTMLElement | null) => void;
  arrowStyles: React.CSSProperties;
  arrowDisplaced: boolean;
  forceMount: boolean;
}

const [ComboboxContentProvider, useComboboxContentContext] =
  createContext<ComboboxContentContextValue>(CONTENT_NAME);

interface ComboboxContentProps
  extends
    AnchorPositionerProps,
    React.ComponentPropsWithoutRef<typeof Primitive.div> {
  /** Event handler called when the `Escape` key is pressed, which can prevent the input value reset. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;

  /** Event handler called on a `pointerdown` outside the content, which can prevent the popover from closing. */
  onPointerDownOutside?: (event: PointerDownOutsideEvent) => void;
}

const ComboboxContent = React.forwardRef<ContentElement, ComboboxContentProps>(
  (props, forwardedRef) => {
    const {
      forceMount = false,
      side = "bottom",
      sideOffset = 4,
      align = "start",
      alignOffset = 0,
      arrowPadding = 0,
      collisionBoundary,
      collisionPadding,
      sticky = "partial",
      strategy = "absolute",
      avoidCollisions = true,
      fitViewport = false,
      hideWhenDetached = false,
      trackAnchor = true,
      onEscapeKeyDown,
      onPointerDownOutside,
      onWheel,
      onTouchMove,
      style,
      ...contentProps
    } = props;

    const context = useComboboxContext(CONTENT_NAME);

    function onListScroll(
      event:
        | React.WheelEvent<ContentElement>
        | React.TouchEvent<ContentElement>,
    ) {
      const list = event.currentTarget;
      if (list.scrollHeight <= list.clientHeight) return;

      const dialog = context.inputRef.current?.closest(
        'dialog, [role="dialog"], [role="alertdialog"]',
      );
      if (dialog && !dialog.contains(list)) {
        // Dialog scroll locks cancel wheel and touch events outside their DOM subtree at the document.
        event.nativeEvent.stopPropagation();
      }
    }

    const positionerContext = useAnchorPositioner({
      open: context.open,
      onOpenChange: context.onOpenChange,
      anchorRef: context.hasAnchor ? context.anchorRef : context.inputRef,
      side,
      sideOffset,
      align,
      alignOffset,
      arrowPadding,
      collisionBoundary,
      collisionPadding,
      sticky,
      strategy,
      avoidCollisions,
      fitViewport,
      hideWhenDetached,
      trackAnchor,
    });

    const composedRef = useComposedRefs(forwardedRef, context.listRef, (node) =>
      positionerContext.refs.setFloating(node),
    );

    const composedStyle = React.useMemo<React.CSSProperties>(() => {
      return {
        ...style,
        ...positionerContext.floatingStyles,
        ...(!context.open && forceMount ? { visibility: "hidden" } : {}),
      };
    }, [style, positionerContext.floatingStyles, context.open, forceMount]);

    useDismiss({
      enabled: context.open,
      onDismiss: () => context.onOpenChange(false),
      refs: [context.listRef, context.anchorRef],
      onEscapeKeyDown,
      onPointerDownOutside,
      disableOutsidePointerEvents: context.open && context.modal,
      preventScrollDismiss: context.open,
    });

    useScrollLock({
      referenceElement: context.inputRef.current,
      enabled: context.open && context.modal,
    });

    return (
      <ComboboxContentProvider
        side={positionerContext.side}
        align={positionerContext.align}
        onArrowChange={positionerContext.onArrowChange}
        arrowDisplaced={positionerContext.arrowDisplaced}
        arrowStyles={positionerContext.arrowStyles}
        forceMount={forceMount}
      >
        {context.isResolvingDefault && !context.open && !forceMount && (
          <ComboboxLabelResolver key={String(context.value)}>
            {contentProps.children}
          </ComboboxLabelResolver>
        )}
        <FloatingFocusManager
          context={positionerContext.context}
          modal={false}
          initialFocus={context.inputRef}
          returnFocus={false}
          disabled={!context.open}
          visuallyHiddenDismiss
        >
          <Presence present={forceMount || context.open}>
            <Primitive.div
              id={context.listId}
              data-state={getDataState(context.open)}
              role="listbox"
              dir={context.dir}
              {...positionerContext.getFloatingProps({
                ...contentProps,
                onWheel: composeEventHandlers(onWheel, onListScroll),
                onTouchMove: composeEventHandlers(onTouchMove, onListScroll),
              })}
              ref={composedRef}
              style={composedStyle}
            />
          </Presence>
        </FloatingFocusManager>
      </ComboboxContentProvider>
    );
  },
);

ComboboxContent.displayName = CONTENT_NAME;

function ComboboxLabelResolver({ children }: React.PropsWithChildren) {
  const [searchedChildren, setSearchedChildren] =
    React.useState<React.ReactNode>();

  useIsomorphicLayoutEffect(() => setSearchedChildren(children), [children]);

  return children === searchedChildren ? null : <div hidden>{children}</div>;
}

const Content = ComboboxContent;

export type { ComboboxContentProps, ContentElement };
export { ComboboxContent, Content, useComboboxContentContext };
