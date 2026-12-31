"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";

interface ItemDimension {
  itemId: number;
  size: number;
}

type Side = "top" | "bottom";

function getDataState(isExpanded: boolean) {
  return isExpanded ? "expanded" : "collapsed";
}

interface StackContextValue {
  side: Side;
  childrenCount: number;
  itemCount: number;
  expandedItemCount: number;
  gap: number;
  scale: number;
  offset: number;
  expandOnHover: boolean;
  isExpanded: boolean;
  isInteracting: boolean;
  dimensions: ItemDimension[];
  setDimensions: React.Dispatch<React.SetStateAction<ItemDimension[]>>;
}

const StackContext = React.createContext<StackContextValue | null>(null);

function useStackContext(consumerName: string) {
  const context = React.useContext(StackContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`Stack\``);
  }
  return context;
}

interface StackProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {
  side?: Side;
  itemCount?: number;
  expandedItemCount?: number;
  gap?: number;
  scale?: number;
  offset?: number;
  expandOnHover?: boolean;
}

function Stack({
  side = "bottom",
  itemCount = 3,
  expandedItemCount,
  gap = 8,
  scale = 0.05,
  offset = 10,
  className,
  children,
  style,
  onMouseEnter: onMouseEnterProp,
  onMouseLeave: onMouseLeaveProp,
  onMouseMove: onMouseMoveProp,
  onPointerDown: onPointerDownProp,
  onPointerUp: onPointerUpProp,
  expandOnHover = false,
  render,
  ...props
}: StackProps) {
  const [isHoverExpanded, setIsHoverExpanded] = React.useState(false);
  const [touchedStack, setTouchedStack] = React.useState<HTMLElement | null>(
    null,
  );
  const isExpanded = isHoverExpanded || touchedStack !== null;
  const [isInteracting, setIsInteracting] = React.useState(false);
  const [dimensions, setDimensions] = React.useState<ItemDimension[]>([]);
  const [isHovered, setIsHovered] = React.useState(false);

  React.useEffect(() => {
    if (!isInteracting) return;

    function onRelease() {
      setIsInteracting(false);
      if (!isHovered) setIsHoverExpanded(false);
    }

    document.addEventListener("pointerup", onRelease);
    document.addEventListener("pointercancel", onRelease);

    return () => {
      document.removeEventListener("pointerup", onRelease);
      document.removeEventListener("pointercancel", onRelease);
    };
  }, [isInteracting, isHovered]);

  React.useEffect(() => {
    if (!touchedStack) return;

    function onPressOutside(event: PointerEvent) {
      if (touchedStack?.contains(event.target as Node)) return;

      setTouchedStack(null);
      setIsHovered(false);
      setIsHoverExpanded(false);
    }

    function onPointerLeave(event: PointerEvent) {
      if (event.pointerType === "mouse") setTouchedStack(null);
    }

    document.addEventListener("pointerdown", onPressOutside);
    touchedStack.addEventListener("pointerleave", onPointerLeave);

    return () => {
      document.removeEventListener("pointerdown", onPressOutside);
      touchedStack.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [touchedStack]);

  const childrenArray = React.useMemo(
    () => React.Children.toArray(children).filter(React.isValidElement),
    [children],
  );
  const childrenCount = childrenArray.length;

  const effectiveExpandedItemCount = expandedItemCount ?? childrenCount;

  const onMouseEnter = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      onMouseEnterProp?.(event);
      if (event.defaultPrevented) return;

      setIsHovered(true);
      if (expandOnHover) {
        setIsHoverExpanded(true);
      }
    },
    [expandOnHover, onMouseEnterProp],
  );

  const onMouseMove = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      onMouseMoveProp?.(event);
      if (event.defaultPrevented) return;

      setIsHovered(true);
      if (expandOnHover) {
        setIsHoverExpanded(true);
      }
    },
    [expandOnHover, onMouseMoveProp],
  );

  const onMouseLeave = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      onMouseLeaveProp?.(event);
      if (event.defaultPrevented) return;

      setIsHovered(false);
      if (expandOnHover && !isInteracting) {
        setIsHoverExpanded(false);
      }
    },
    [expandOnHover, isInteracting, onMouseLeaveProp],
  );

  const onPointerDown = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerDownProp?.(event);
      if (event.defaultPrevented) return;

      setIsInteracting(true);
    },
    [onPointerDownProp],
  );

  const onPointerUp = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerUpProp?.(event);
      if (event.defaultPrevented) return;

      setIsInteracting(false);
      if (
        expandOnHover &&
        event.pointerType === "touch" &&
        event.currentTarget.contains(event.target as Node)
      ) {
        setTouchedStack(event.currentTarget);
      }
    },
    [expandOnHover, onPointerUpProp],
  );

  const contextValue = React.useMemo<StackContextValue>(
    () => ({
      side,
      childrenCount,
      itemCount,
      expandedItemCount: effectiveExpandedItemCount,
      gap,
      scale,
      offset,
      expandOnHover,
      isExpanded,
      isInteracting,
      dimensions,
      setDimensions,
    }),
    [
      side,
      childrenCount,
      itemCount,
      effectiveExpandedItemCount,
      gap,
      scale,
      offset,
      expandOnHover,
      isExpanded,
      isInteracting,
      dimensions,
    ],
  );

  return (
    <StackContext.Provider value={contextValue}>
      {useRender({
        defaultTagName: "div",
        props: mergeProps<"div">(
          {
            onMouseEnter,
            onMouseMove,
            onMouseLeave,
            onPointerDown,
            onPointerUp,
            className: cn("cn-stack", className),
            style: {
              "--gap": `${gap}px`,
              "--offset": `${offset}px`,
              "--scale": scale,
              ...style,
            } as React.CSSProperties,
            children: childrenArray.map((child, index) => (
              <StackItemWrapper key={index} index={index}>
                {child}
              </StackItemWrapper>
            )),
          },
          props,
        ),
        render,
        state: {
          slot: "stack",
          state: getDataState(isExpanded),
        },
      })}
    </StackContext.Provider>
  );
}

const stackItemWrapperVariants = cva("cn-stack-item-wrapper", {
  variants: {
    side: {
      top: [
        "top-0 left-0 origin-top",
        "translate-y-[calc(var(--translate)*-1)] scale-[var(--item-scale)]",
        "after:absolute after:top-full after:left-0 after:w-full after:content-['']",
      ],
      bottom: [
        "bottom-0 left-0 origin-bottom",
        "translate-y-[var(--translate)] scale-[var(--item-scale)]",
        "after:absolute after:bottom-full after:left-0 after:w-full after:content-['']",
      ],
    },
    isExpanded: {
      true: "cn-stack-item-wrapper-is-expanded-true",
      false: "",
    },
    isVisible: {
      true: "",
      false: "cn-stack-item-wrapper-is-visible-false",
    },
  },
});

type StackItemWrapperElement = React.ComponentRef<typeof StackItemWrapper>;

interface StackItemWrapperProps extends React.ComponentProps<"div"> {
  index: number;
}

function StackItemWrapper({
  children,
  className,
  index,
  style,
  ...props
}: StackItemWrapperProps) {
  const {
    side,
    childrenCount,
    itemCount,
    expandedItemCount,
    gap,
    scale,
    offset,
    isExpanded,
    dimensions,
    setDimensions,
  } = useStackContext("StackItemWrapper");

  const itemRef = React.useRef<StackItemWrapperElement>(null);

  const isFront = index === 0;
  const isVisible = isExpanded ? index < expandedItemCount : index < itemCount;

  React.useEffect(() => {
    const itemNode = itemRef.current;
    if (itemNode) {
      const rect = itemNode.getBoundingClientRect();
      const measuredHeight = rect.height;
      const currentScale = 1 - index * scale;
      const naturalHeight = measuredHeight / currentScale;

      setDimensions((d) => {
        const existing = d.find((item) => item.itemId === index);
        if (!existing) {
          return [...d, { itemId: index, size: naturalHeight }];
        }
        return d;
      });
    }
  }, [index, scale, setDimensions]);

  const itemsSizeBefore = React.useMemo(() => {
    return dimensions.reduce((prev, curr) => {
      if (curr.itemId >= index) return prev;
      return prev + curr.size;
    }, 0);
  }, [dimensions, index]);

  const itemScale = isExpanded ? 1 : 1 - index * scale;
  const translateValue = isExpanded
    ? index * gap + itemsSizeBefore
    : index * offset;
  const zIndex = childrenCount - index;

  const opacity = !isVisible ? 0 : isExpanded ? 1 : 1 - index * 0.15;

  if (!React.isValidElement(children)) {
    return children;
  }

  return (
    <div
      ref={itemRef}
      data-slot="stack-item-wrapper"
      data-index={index}
      data-front={isFront}
      data-visible={isVisible}
      data-expanded={isExpanded}
      className={cn(
        stackItemWrapperVariants({ side, isExpanded, isVisible, className }),
      )}
      style={
        {
          "--translate": `${translateValue}px`,
          "--item-scale": itemScale,
          zIndex,
          opacity,
          ...style,
        } as React.CSSProperties
      }
      {...props}
    >
      {children}
    </div>
  );
}

interface StackItemProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {}

function StackItem({ render, className, ...props }: StackItemProps) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn("cn-stack-item", className),
      },
      props,
    ),
    render,
    state: {
      slot: "stack-item",
    },
  });
}

export { Stack, StackItem, type StackProps };
