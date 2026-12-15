import type * as React from "react";

import { cva, type VariantProps } from "class-variance-authority";
import {
  mergeProps,
  type RenderProp,
  renderElement,
} from "@ui-sdk/react/primitive";
import { cn } from "cn";

const statusVariants = cva("cn-status", {
  variants: {
    variant: {
      default: "cn-status-variant-default",
      success: "cn-status-variant-success",
      error: "cn-status-variant-error",
      warning: "cn-status-variant-warning",
      info: "cn-status-variant-info",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

interface StatusProps
  extends
    VariantProps<typeof statusVariants>,
    React.ComponentProps<"div"> {
  render?: RenderProp;
}

function Status({
  className,
  variant = "default",
  render,
  ...props
}: StatusProps) {
  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "status",
        "data-variant": variant,
        className: cn(statusVariants({ variant }), className),
      },
      props,
    ),
    render,
  );
}

function StatusIndicator({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="status-indicator"
      {...props}
      className={cn("cn-status-indicator", className)}
    />
  );
}

function StatusLabel({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="status-label"
      {...props}
      className={cn("cn-status-label", className)}
    />
  );
}

export { Status, StatusIndicator, StatusLabel, statusVariants };
