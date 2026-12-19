import {
  type Align,
  type AnchorPositionerProps,
  createContext,
  type PointerDownOutsideEvent,
  Presence,
  Primitive,
  type Side,
  useAnchorPositioner,
  useComposedRefs,
  useDismiss,
  useScrollLock,
  visuallyHidden,
} from "@diceui/shared";
import { FloatingFocusManager } from "@floating-ui/react";
import * as React from "react";

import { getDataState, useMentionContext } from "./mention-root";

const CONTENT_NAME = "MentionContent";

type ContentElement = React.ElementRef<typeof Primitive.div>;

interface MentionContentContextValue {
  side: Side;
  align: Align;
  onArrowChange: (arrow: HTMLElement | null) => void;
  arrowStyles: React.CSSProperties;
  arrowDisplaced: boolean;
  forceMount: boolean;
}

const [MentionContentProvider, useMentionContentContext] =
  createContext<MentionContentContextValue>(CONTENT_NAME);

interface MentionItemsProps {
  trigger: string;
  // A force-mounted list needs fresh options when it opens or probes for matches.
  isActive: boolean;
  children: (trigger: string) => React.ReactNode;
}

const MentionItems = React.memo(function MentionItems({
  trigger,
  children,
}: MentionItemsProps) {
  return children(trigger);
});

interface MentionContentProps
  extends
    AnchorPositionerProps,
    Omit<React.ComponentPropsWithoutRef<typeof Primitive.div>, "children"> {
  /** The items to show, or a function that returns them for the trigger that opened the menu. */
  children?: React.ReactNode | ((trigger: string) => React.ReactNode);

  /** Event handler called when the `Escape` key is pressed, which can prevent the popover from closing. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;

  /** Event handler called on a `pointerdown` outside the content, which can prevent the popover from closing. */
  onPointerDownOutside?: (event: PointerDownOutsideEvent) => void;
}

const MentionContent = React.forwardRef<ContentElement, MentionContentProps>(
  (props, forwardedRef) => {
    const {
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
      forceMount = false,
      hideWhenDetached = false,
      trackAnchor = true,
      onEscapeKeyDown,
      onPointerDownOutside,
      style,
      children,
      ...contentProps
    } = props;

    const context = useMentionContext(CONTENT_NAME);

    const rtlAwareAlign = React.useMemo(() => {
      if (context.dir !== "rtl") return align;
      return align === "start" ? "end" : align === "end" ? "start" : align;
    }, [align, context.dir]);

    const positionerContext = useAnchorPositioner({
      open: context.open,
      onOpenChange: context.onOpenChange,
      anchorRef: context.virtualAnchor,
      side,
      sideOffset,
      align: rtlAwareAlign,
      alignOffset,
      arrowPadding,
      collisionBoundary,
      collisionPadding,
      sticky,
      strategy,
      avoidCollisions,
      disableArrow: true,
      fitViewport,
      hideWhenDetached,
      trackAnchor,
    });

    const composedRef = useComposedRefs(forwardedRef, (node) =>
      positionerContext.refs.setFloating(node),
    );
    const composedStyle = React.useMemo<React.CSSProperties>(() => {
      return {
        ...style,
        ...positionerContext.floatingStyles,
        ...(!context.open && forceMount ? { visibility: "hidden" } : {}),
        // Hide content visually during pasting while keeping items registered.
        ...(context.isPasting ? visuallyHidden : {}),
      };
    }, [
      style,
      positionerContext.floatingStyles,
      forceMount,
      context.open,
      context.isPasting,
    ]);

    useDismiss({
      enabled: context.open,
      onDismiss: () => context.onOpenChange(false),
      refs: [context.listRef, context.inputRef],
      onFocusOutside: (event) => event.preventDefault(),
      onEscapeKeyDown,
      onPointerDownOutside,
      disableOutsidePointerEvents: context.open && context.modal,
      preventScrollDismiss: context.open,
    });

    useScrollLock({
      referenceElement: context.inputRef.current,
      enabled: context.open && context.modal,
    });

    const items =
      typeof children === "function" ? (
        <MentionItems
          trigger={context.trigger}
          isActive={context.open || context.isProbing}
        >
          {children}
        </MentionItems>
      ) : (
        children
      );

    return (
      <MentionContentProvider
        side={side}
        align={rtlAwareAlign}
        arrowStyles={positionerContext.arrowStyles}
        arrowDisplaced={positionerContext.arrowDisplaced}
        onArrowChange={positionerContext.onArrowChange}
        forceMount={forceMount}
      >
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
              ref={composedRef}
              id={context.listId}
              role="listbox"
              aria-orientation="vertical"
              data-state={getDataState(context.open)}
              dir={context.dir}
              {...positionerContext.getFloatingProps(contentProps)}
              style={composedStyle}
            >
              {items}
            </Primitive.div>
          </Presence>
        </FloatingFocusManager>
        {context.isProbing && !context.open && !forceMount && (
          <div aria-hidden="true" hidden>
            {items}
          </div>
        )}
      </MentionContentProvider>
    );
  },
);

MentionContent.displayName = CONTENT_NAME;

const Content = MentionContent;

export type { ContentElement, MentionContentProps };
export { Content, MentionContent, useMentionContentContext };
