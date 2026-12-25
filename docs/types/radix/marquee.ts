import type { CompositionProps, Direction, EmptyProps } from "@/types";

type Side = "top" | "right" | "bottom" | "left";

export interface MarqueeProps extends EmptyProps<"div">, CompositionProps {
  /**
   * The direction of the marquee animation.
   * @default "left"
   */
  side?: Side;

  /**
   * The reading direction of the marquee.
   * @default "ltr"
   */
  dir?: Direction;

  /**
   * The speed of the animation in pixels per second.
   * @default 50
   */
  speed?: number;

  /**
   * The time in seconds to wait before the animation starts.
   * @default 0
   */
  delay?: number;

  /**
   * Number of animation iterations.
   * - `0` (default): Infinite loop
   * - `Infinity`: Infinite loop
   * - `> 0`: Loop the specified number of times then stop
   * @default 0
   */
  loopCount?: number;

  /**
   * The gap between marquee items. Accepts CSS length values or numbers (in pixels).
   *
   * ```tsx
   * // String values (CSS units)
   * <Marquee gap="20px" />
   * <Marquee gap="1.5rem" />
   * <Marquee gap="2em" />
   *
   * // Number values (in pixels)
   * <Marquee gap={16} />
   * ```
   *
   * @default "1rem"
   */
  gap?: string | number;

  /**
   * Whether to repeat the content until it fills the container's width or height.
   * @default false
   */
  autoFill?: boolean;

  /**
   * Whether to pause the animation on hover.
   * @default false
   */
  pauseOnHover?: boolean;

  /**
   * Whether the marquee can be paused with keyboard controls (Space key).
   * @default false
   */
  pauseOnKeyboard?: boolean;

  /**
   * Whether to reverse the animation direction.
   * @default false
   */
  reverse?: boolean;
}

export interface MarqueeContentProps
  extends EmptyProps<"div">, CompositionProps {}

export interface MarqueeItemProps extends EmptyProps<"div">, CompositionProps {}

export interface MarqueeEdgeProps extends EmptyProps<"div">, CompositionProps {
  /**
   * Which side to apply the edge gradient effect.
   *
   * ```tsx
   * <MarqueeEdge side="left" />
   * <MarqueeEdge side="right" />
   * ```
   */
  side: Side;

  /**
   * The size of the edge gradient effect.
   * - `sm`: 1/6 of container width/height
   * - `default`: 1/4 of container width/height
   * - `lg`: 1/3 of container width/height
   *
   * ```tsx
   * <MarqueeEdge side="left" size="sm" />
   * <MarqueeEdge side="right" size="lg" />
   * ```
   *
   * @default "default"
   */
  size?: "default" | "sm" | "lg";
}
