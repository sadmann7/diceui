import type * as React from "react";

import Link from "next/link";

import type { RegistryBase } from "@/registry/registry";

import { cn } from "@/lib/utils";

const bases: { label: string; value: RegistryBase }[] = [
  { label: "Base UI", value: "base" },
  { label: "Radix UI", value: "radix" },
  { label: "UI SDK", value: "ui-sdk" },
];

interface BaseSwitcherProps extends React.ComponentProps<"div"> {
  base: RegistryBase;
  availableBases: RegistryBase[];
  pathname: string;
}

export function BaseSwitcher({
  base,
  availableBases,
  pathname,
  className,
  ...props
}: BaseSwitcherProps) {
  return (
    <div
      role="tablist"
      className={cn("inline-flex h-9 items-center gap-6", className)}
      {...props}
    >
      {bases.map((baseItem) => {
        const href = pathname.replace(
          `/${base}/`,
          `/${baseItem.value}/`,
        );
        const isActive = base === baseItem.value;
        const isAvailable = availableBases.includes(baseItem.value);
        const tabClassName = cn(
          "inline-flex items-center justify-center gap-1.5 border-b-2 pb-1.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-hidden",
          "not-aria-selected:border-transparent not-aria-selected:text-muted-foreground not-aria-selected:hover:text-foreground aria-selected:border-foreground aria-selected:text-foreground",
        );

        if (!isAvailable) {
          return (
            <span
              key={baseItem.value}
              role="tab"
              aria-selected={false}
              aria-disabled
              title={`Not available on ${baseItem.label} yet`}
              className={cn(
                tabClassName,
                "cursor-not-allowed opacity-50 not-aria-selected:hover:text-muted-foreground",
              )}
            >
              {baseItem.label}
              <span className="rounded-sm bg-muted px-1 text-[0.625rem] leading-4 font-medium">
                Soon
              </span>
            </span>
          );
        }

        return (
          <Link
            key={baseItem.value}
            href={href}
            role="tab"
            aria-selected={isActive}
            className={tabClassName}
          >
            {baseItem.label}
          </Link>
        );
      })}
    </div>
  );
}
