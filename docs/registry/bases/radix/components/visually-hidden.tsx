import type * as React from "react";

import { visuallyHidden } from "@base-ui/utils/visuallyHidden";
import { Slot as SlotPrimitive } from "radix-ui";

interface VisuallyHiddenProps extends React.ComponentProps<"div"> {
  asChild?: boolean;
}

function VisuallyHidden({ asChild, style, ...props }: VisuallyHiddenProps) {
  const Comp = asChild ? SlotPrimitive.Slot : "div";

  return (
    <Comp
      {...props}
      style={{
        ...visuallyHidden,
        ...style,
      }}
    />
  );
}

export { VisuallyHidden };
