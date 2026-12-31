"use client";

import { useRender } from "@base-ui/react/use-render";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import * as React from "react";
import * as ReactDOM from "react-dom";

interface PresenceProps {
  children:
    | React.ReactElement
    | ((props: { present: boolean }) => React.ReactElement);
  present: boolean;
}

function Presence({ children, present }: PresenceProps) {
  const [isMounted, setIsMounted] = React.useState(present);
  const ref = React.useRef<HTMLElement>(null);

  if (present && !isMounted) setIsMounted(true);

  useIsoLayoutEffect(() => {
    if (present || !isMounted) return;

    let isCanceled = false;
    const animations = (ref.current?.getAnimations?.() ?? []).filter(
      (animation) => animation.effect?.getComputedTiming().endTime !== Infinity,
    );

    void Promise.allSettled(
      animations.map((animation) => animation.finished),
    ).then(() => {
      if (!isCanceled) ReactDOM.flushSync(() => setIsMounted(false));
    });

    return () => {
      isCanceled = true;
    };
  }, [present, isMounted]);

  const element = useRender({
    render: typeof children === "function" ? children({ present }) : children,
    ref,
    enabled: isMounted,
  });

  return isMounted ? element : null;
}

export { Presence };
