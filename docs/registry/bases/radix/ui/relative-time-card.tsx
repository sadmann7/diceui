"use client";

import { useIsHydrated } from "@base-ui/utils/hydration";
import { useInterval } from "@base-ui/utils/useInterval";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Slot as SlotPrimitive } from "radix-ui";
import * as React from "react";

import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/registry/bases/radix/ui/hover-card";

function pluralize(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function formatRelativeTime(date: Date, now: number): string {
  const diff = now - date.getTime();
  const isInFuture = diff < 0;
  const absDiff = Math.abs(diff);

  const seconds = Math.floor(absDiff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 5) return "just now";

  if (isInFuture) {
    if (seconds < 60) return `in ${pluralize(seconds, "second")}`;
    if (minutes < 60) return `in ${pluralize(minutes, "minute")}`;
    if (hours < 24) return `in ${pluralize(hours, "hour")}`;
    if (days < 7) return `in ${pluralize(days, "day")}`;
    return date.toLocaleDateString();
  }

  if (seconds < 60) return `${pluralize(seconds, "second")} ago`;
  if (minutes < 60)
    return `${pluralize(minutes, "minute")} ${pluralize(seconds % 60, "second")} ago`;
  if (hours < 24) return `${pluralize(hours, "hour")} ago`;
  if (days < 7) return `${pluralize(days, "day")} ago`;
  return date.toLocaleDateString();
}

interface TimezoneCardProps extends React.ComponentProps<"div"> {
  date: Date;
  timezone?: string;
}

function TimezoneCard({ date, timezone, ...props }: TimezoneCardProps) {
  const locale = React.useMemo(
    () => new Intl.DateTimeFormat().resolvedOptions().locale,
    [],
  );

  const timezoneName = React.useMemo(
    () =>
      timezone ??
      new Intl.DateTimeFormat(locale, { timeZoneName: "shortOffset" })
        .formatToParts(date)
        .find((part) => part.type === "timeZoneName")?.value,
    [date, timezone, locale],
  );

  const { formattedDate, formattedTime } = React.useMemo(
    () => ({
      formattedDate: new Intl.DateTimeFormat(locale, {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: timezone,
      }).format(date),
      formattedTime: new Intl.DateTimeFormat(locale, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
        timeZone: timezone,
      }).format(date),
    }),
    [date, timezone, locale],
  );

  return (
    <div
      role="region"
      aria-label={`Time in ${timezoneName}: ${formattedDate} ${formattedTime}`}
      {...props}
      className={cn("cn-relative-time-card-timezone-card", "flex-wrap")}
    >
      <span className="cn-relative-time-card-timezone-card-2">
        {timezoneName}
      </span>
      <div className={cn("cn-relative-time-card-timezone-card-3", "flex-wrap")}>
        <time dateTime={date.toISOString()}>{formattedDate}</time>
        <time
          className="cn-relative-time-card-timezone-card-4"
          dateTime={date.toISOString()}
        >
          {formattedTime}
        </time>
      </div>
    </div>
  );
}

const triggerVariants = cva("cn-relative-time-card-trigger", {
  variants: {
    variant: {
      default: "",
      muted: "cn-relative-time-card-trigger-variant-muted",
      ghost: "cn-relative-time-card-trigger-variant-ghost",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

interface RelativeTimeCardProps
  extends
    React.ComponentProps<"button">,
    React.ComponentProps<typeof HoverCard>,
    Pick<
      React.ComponentProps<typeof HoverCardContent>,
      | "align"
      | "side"
      | "alignOffset"
      | "sideOffset"
      | "avoidCollisions"
      | "collisionBoundary"
      | "collisionPadding"
      | "asChild"
    >,
    VariantProps<typeof triggerVariants> {
  date: Date | string | number;
  timezones?: string[];
  updateInterval?: number;
}

function RelativeTimeCard({
  date: dateProp,
  variant,
  timezones = ["UTC"],
  open,
  defaultOpen,
  onOpenChange,
  openDelay = 500,
  closeDelay = 300,
  align,
  side,
  alignOffset,
  sideOffset,
  avoidCollisions,
  collisionBoundary,
  collisionPadding = 8,
  updateInterval = 1000,
  asChild,
  children,
  className,
  ...props
}: RelativeTimeCardProps) {
  const date = React.useMemo(
    () => (dateProp instanceof Date ? dateProp : new Date(dateProp)),
    [dateProp],
  );

  const locale = React.useMemo(
    () => new Intl.DateTimeFormat().resolvedOptions().locale,
    [],
  );

  const mounted = useIsHydrated();
  const [now, setNow] = React.useState(() => Date.now());
  const interval = useInterval();

  React.useEffect(() => {
    interval.start(updateInterval, () => {
      setNow(Date.now());
    });

    return interval.clear;
  }, [updateInterval, interval]);

  const formattedTime = mounted
    ? formatRelativeTime(date, now)
    : date.toLocaleDateString();

  const TriggerPrimitive = asChild ? SlotPrimitive.Slot : "button";

  return (
    <HoverCard
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      openDelay={openDelay}
      closeDelay={closeDelay}
    >
      <HoverCardTrigger asChild>
        <TriggerPrimitive
          type="button"
          {...props}
          className={cn(triggerVariants({ variant, className }))}
        >
          {children ?? (
            <time dateTime={date.toISOString()} suppressHydrationWarning>
              {new Intl.DateTimeFormat(locale, {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }).format(date)}
            </time>
          )}
        </TriggerPrimitive>
      </HoverCardTrigger>
      <HoverCardContent
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        avoidCollisions={avoidCollisions}
        collisionBoundary={collisionBoundary}
        collisionPadding={collisionPadding}
        className={cn(
          "cn-relative-time-card",
          "max-w-[min(--spacing(105),var(--radix-hover-card-content-available-width))]",
        )}
      >
        <time dateTime={date.toISOString()} className="cn-relative-time-card-2">
          {formattedTime}
        </time>
        <div role="list" className="cn-relative-time-card-3">
          {timezones.map((timezone) => (
            <TimezoneCard
              key={timezone}
              role="listitem"
              date={date}
              timezone={timezone}
            />
          ))}
          <TimezoneCard role="listitem" date={date} />
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}

export { RelativeTimeCard };
