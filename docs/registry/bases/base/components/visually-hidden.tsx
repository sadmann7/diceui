"use client";

import type * as React from "react";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { visuallyHidden } from "@base-ui/utils/visuallyHidden";

interface VisuallyHiddenProps
  extends React.ComponentProps<"span">, useRender.ComponentProps<"span"> {}

function VisuallyHidden({ style, render, ...props }: VisuallyHiddenProps) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        style: {
          ...visuallyHidden,
          ...style,
        },
      },
      props,
    ),
    render,
    state: {
      slot: "visually-hidden",
    },
  });
}

export { VisuallyHidden };
