import type { RenderProp } from "@ui-sdk/react/primitive";
import type * as React from "react";

import type {
  HoverCard,
  HoverCardContent,
} from "@/registry/bases/ui-sdk/ui/hover-card";

export interface RelativeTimeCardProps
  extends
    Pick<
      React.ComponentProps<typeof HoverCard>,
      "open" | "defaultOpen" | "onOpenChange"
    >,
    Pick<
      React.ComponentProps<typeof HoverCardContent>,
      "align" | "side" | "alignOffset" | "sideOffset"
    > {
  /**
   * The date to display.
   *
   * ```tsx
   * <RelativeTimeCard date={new Date()} />
   * <RelativeTimeCard date="2024-03-20T10:30:00Z" />
   * ```
   */
  date: Date | string | number;

  /**
   * List of timezones to display in the hover card.
   *
   * ```tsx
   * <RelativeTimeCard date={new Date()} timezones={["UTC", "America/New_York", "Europe/London"]} />
   * ```
   *
   * @default ["UTC"]
   */
  timezones?: string[];

  /**
   * Interval in milliseconds to update the relative time display.
   * @default 1000
   */
  updateInterval?: number;

  /**
   * The visual style of the trigger element.
   * @default "default"
   */
  variant?: "default" | "muted" | "ghost";

  /**
   * How long to wait in milliseconds before the hover card opens.
   *
   * @default 500
   */
  delay?: number;

  /**
   * How long to wait in milliseconds before closing the hover card.
   *
   * @default 300
   */
  closeDelay?: number;

  /**
   * Allows you to replace the trigger's HTML element with a different tag,
   * or compose it with another component.
   *
   * Accepts a `ReactElement` or a function that returns the element to render.
   *
   * ```tsx
   * <RelativeTimeCard render={<Button variant="outline" />} />
   * ```
   */
  render?: RenderProp;

  /**
   * Additional CSS classes for the trigger element.
   */
  className?: string;

  /**
   * Custom content for the trigger. Defaults to a formatted date/time string.
   */
  children?: React.ReactNode;
}
