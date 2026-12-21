"use client";

import { cn } from "cn";
import * as React from "react";

import {
  getIsApple,
  getKeyCap,
  getKeyName,
  parseShortcut,
} from "@/registry/bases/ui-sdk/lib/shortcut";
import { Kbd, KbdGroup } from "@/registry/bases/ui-sdk/ui/kbd";

function subscribeToNothing() {
  return () => {};
}

function useIsApple() {
  return React.useSyncExternalStore(
    subscribeToNothing,
    getIsApple,
    () => false,
  );
}

interface KbdShortcutProps extends React.ComponentProps<typeof KbdGroup> {
  keys?: string;
  separator?: React.ReactNode;
}

function KbdShortcut({
  keys = "",
  separator = "or",
  className,
  children,
  ...props
}: KbdShortcutProps) {
  const isApple = useIsApple();

  return (
    <KbdGroup
      data-slot="kbd-shortcut"
      className={cn("cn-kbd-shortcut", className)}
      {...props}
    >
      {parseShortcut(keys).map((combination, index) => (
        <React.Fragment key={combination.join("+")}>
          {index > 0 && separator}
          <span
            data-slot="kbd-shortcut-keys"
            dir="ltr"
            translate="no"
            className="cn-kbd-shortcut-keys"
          >
            {combination.map((key) => (
              <Kbd key={key} aria-hidden="true">
                {getKeyCap(key, isApple)}
              </Kbd>
            ))}
            <span className="sr-only">
              {combination.map((key) => getKeyName(key, isApple)).join(" ")}
            </span>
          </span>
        </React.Fragment>
      ))}
      {children}
    </KbdGroup>
  );
}

export { KbdShortcut, useIsApple };
