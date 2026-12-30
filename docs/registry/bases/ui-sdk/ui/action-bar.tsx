"use client";

import { useStableCallback } from "@base-ui/utils/useStableCallback";
import {
  mergeProps,
  renderElement,
  type RenderProp,
} from "@ui-sdk/react/primitive";
import { Toolbar, ToolbarButton, ToolbarGroup } from "@ui-sdk/react/toolbar";
import { cn } from "cn";
import * as React from "react";
import * as ReactDOM from "react-dom";

import { Button } from "@/registry/bases/ui-sdk/ui/button";

const ROOT_NAME = "ActionBar";
const GROUP_NAME = "ActionBarGroup";
const ITEM_NAME = "ActionBarItem";
const CLOSE_NAME = "ActionBarClose";
const SEPARATOR_NAME = "ActionBarSeparator";
const ITEM_SELECT = "actionbar.itemSelect";

type Direction = "ltr" | "rtl";
type Orientation = "horizontal" | "vertical";

interface DivProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
}

interface ActionBarContextValue {
  onOpenChange?: (open: boolean) => void;
  dir?: Direction;
  orientation: Orientation;
}

const ActionBarContext = React.createContext<ActionBarContextValue | null>(
  null,
);

function useActionBarContext(consumerName: string) {
  const context = React.useContext(ActionBarContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface ActionBarProps extends DivProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  align?: "start" | "center" | "end";
  alignOffset?: number;
  side?: "top" | "bottom";
  sideOffset?: number;
  portalContainer?: Element | DocumentFragment | null;
  dir?: Direction;
  orientation?: Orientation;
  loop?: boolean;
}

function ActionBar({
  open = false,
  onOpenChange,
  onEscapeKeyDown,
  side = "bottom",
  alignOffset = 0,
  align = "center",
  sideOffset = 16,
  portalContainer: portalContainerProp,
  dir,
  orientation = "horizontal",
  loop = true,
  className,
  style,
  render,
  ...props
}: ActionBarProps) {
  const isHydrated = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const portalContainer =
    portalContainerProp ?? (isHydrated ? document.body : null);

  const onDocumentKeyDown = useStableCallback((event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    onEscapeKeyDown?.(event);
    if (!event.defaultPrevented) onOpenChange?.(false);
  });

  React.useEffect(() => {
    if (!open || !portalContainer) return;
    const doc = portalContainer.ownerDocument;
    doc.addEventListener("keydown", onDocumentKeyDown);
    return () => doc.removeEventListener("keydown", onDocumentKeyDown);
  }, [open, portalContainer, onDocumentKeyDown]);

  const contextValue = React.useMemo<ActionBarContextValue>(
    () => ({ onOpenChange, dir, orientation }),
    [onOpenChange, dir, orientation],
  );

  if (!portalContainer || !open) return null;

  return (
    <ActionBarContext.Provider value={contextValue}>
      {ReactDOM.createPortal(
        <Toolbar
          orientation={orientation}
          loop={loop}
          render={(toolbarProps) =>
            renderElement(
              "div",
              mergeProps(
                toolbarProps,
                {
                  "data-slot": "action-bar",
                  "data-side": side,
                  "data-align": align,
                  dir,
                  className: cn(
                    "cn-action-bar",
                    orientation === "horizontal"
                      ? "flex flex-row items-center gap-2 px-2 py-1.5"
                      : "flex flex-col items-start gap-2 px-1.5 py-2",
                    className,
                  ),
                  style: {
                    [side]: `${sideOffset}px`,
                    ...(align === "center" && {
                      left: "50%",
                      translate: "-50% 0",
                    }),
                    ...(align === "start" && { left: `${alignOffset}px` }),
                    ...(align === "end" && { right: `${alignOffset}px` }),
                    ...style,
                  },
                },
                props,
              ),
              render,
            )
          }
        />,
        portalContainer,
      )}
    </ActionBarContext.Provider>
  );
}

function ActionBarSelection({ className, render, ...props }: DivProps) {
  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "action-bar-selection",
        className: cn("cn-action-bar-selection", className),
      },
      props,
    ),
    render,
  );
}

function ActionBarGroup({ className, render, ...props }: DivProps) {
  const { dir, orientation } = useActionBarContext(GROUP_NAME);

  return (
    <ToolbarGroup
      render={(groupProps) =>
        renderElement(
          "div",
          mergeProps(
            groupProps,
            {
              "data-slot": "action-bar-group",
              dir,
              className: cn(
                "cn-action-bar-group",
                orientation === "horizontal"
                  ? "items-center"
                  : "w-full flex-col items-start",
                className,
              ),
            },
            props,
          ),
          render,
        )
      }
    />
  );
}

interface ActionBarItemProps extends Omit<
  React.ComponentProps<typeof Button>,
  "onSelect"
> {
  onSelect?: (event: Event) => void;
}

function ActionBarItem({
  onSelect,
  onClick: onClickProp,
  className,
  disabled,
  focusableWhenDisabled = false,
  ...props
}: ActionBarItemProps) {
  const { onOpenChange, orientation } = useActionBarContext(ITEM_NAME);

  const onClick: ActionBarItemProps["onClick"] = (event, details) => {
    onClickProp?.(event, details);
    if (event.defaultPrevented) return;

    const item = event.currentTarget;
    const selectEvent = new CustomEvent(ITEM_SELECT, {
      bubbles: true,
      cancelable: true,
    });
    if (onSelect) item.addEventListener(ITEM_SELECT, onSelect, { once: true });
    item.dispatchEvent(selectEvent);
    if (!selectEvent.defaultPrevented) onOpenChange?.(false);
  };

  return (
    <ToolbarButton
      disabled={disabled}
      focusableWhenDisabled={focusableWhenDisabled}
      render={
        <Button
          data-slot="action-bar-item"
          variant="secondary"
          size="sm"
          {...props}
          className={cn(orientation === "vertical" && "w-full", className)}
          onClick={onClick}
        />
      }
    />
  );
}

interface ActionBarCloseProps extends React.ComponentProps<"button"> {
  render?: RenderProp;
}

function ActionBarClose({ render, className, ...props }: ActionBarCloseProps) {
  const { onOpenChange } = useActionBarContext(CLOSE_NAME);

  return renderElement(
    "button",
    mergeProps(
      {
        "data-slot": "action-bar-close",
        type: "button",
        className: cn("cn-action-bar-close", className),
        onClick: () => onOpenChange?.(false),
      },
      props,
    ),
    render,
  );
}

interface ActionBarSeparatorProps extends DivProps {
  orientation?: Orientation;
}

function ActionBarSeparator({
  orientation: orientationProp,
  render,
  className,
  ...props
}: ActionBarSeparatorProps) {
  const context = useActionBarContext(SEPARATOR_NAME);
  const orientation = orientationProp ?? context.orientation;

  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "action-bar-separator",
        "data-orientation": orientation,
        role: "separator",
        "aria-orientation": orientation,
        "aria-hidden": "true",
        className: cn(
          "cn-action-bar-separator",
          orientation === "horizontal" ? "h-6 w-px" : "h-px w-full",
          className,
        ),
      },
      props,
    ),
    render,
  );
}

export {
  ActionBar,
  ActionBarClose,
  ActionBarGroup,
  ActionBarItem,
  type ActionBarProps,
  ActionBarSelection,
  ActionBarSeparator,
};
