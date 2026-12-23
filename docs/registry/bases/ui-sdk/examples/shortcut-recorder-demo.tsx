"use client";

import * as React from "react";

import { Label } from "@/registry/bases/ui-sdk/ui/label";
import {
  ShortcutRecorder,
  ShortcutRecorderClear,
  ShortcutRecorderMessage,
  ShortcutRecorderTrigger,
} from "@/registry/bases/ui-sdk/ui/shortcut-recorder";

const usedKeys: Record<string, string> = {
  "mod+k": "Command menu",
  "mod+s": "Save",
};

export default function ShortcutRecorderDemo() {
  const [value, setValue] = React.useState("mod+shift+l");
  const id = React.useId();

  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      <Label id={`${id}-label`} htmlFor={`${id}-trigger`}>
        Lock the screen
      </Label>
      <ShortcutRecorder
        value={value}
        onValueChange={setValue}
        validate={(nextValue) =>
          usedKeys[nextValue] && `${usedKeys[nextValue]} already uses that.`
        }
      >
        <ShortcutRecorderTrigger
          id={`${id}-trigger`}
          aria-labelledby={`${id}-label`}
        />
        <ShortcutRecorderClear />
        <ShortcutRecorderMessage className="min-h-10">
          Select the keys to change them.
        </ShortcutRecorderMessage>
      </ShortcutRecorder>
    </div>
  );
}
