"use client";

import * as React from "react";

import { matchesShortcut } from "@/registry/bases/ui-sdk/lib/shortcut";
import { Button } from "@/registry/bases/ui-sdk/ui/button";
import { Kbd } from "@/registry/bases/ui-sdk/ui/kbd";
import { KbdShortcut } from "@/registry/bases/ui-sdk/ui/kbd-shortcut";
import {
  ShortcutsDialog,
  ShortcutsDialogContent,
  ShortcutsDialogCount,
  ShortcutsDialogEmpty,
  ShortcutsDialogFilter,
  ShortcutsDialogFilterItem,
  ShortcutsDialogGroup,
  ShortcutsDialogHeader,
  ShortcutsDialogInput,
  ShortcutsDialogItem,
  ShortcutsDialogItemKeys,
  ShortcutsDialogItemLabel,
  ShortcutsDialogList,
  ShortcutsDialogTitle,
  ShortcutsDialogToolbar,
  ShortcutsDialogTrigger,
} from "@/registry/bases/ui-sdk/ui/shortcuts-dialog";

const OPEN_SHORTCUT = "mod+/";

const groups = [
  {
    value: "general",
    label: "General",
    items: [
      { label: "Undo", keys: "mod+z" },
      { label: "Redo", keys: "mod+shift+z mod+y" },
      { label: "Save", keys: "mod+s" },
      { label: "Find", keys: "mod+f" },
      { label: "Show keyboard shortcuts", keys: OPEN_SHORTCUT },
    ],
  },
  {
    value: "view",
    label: "View",
    items: [
      { label: "Zoom in", keys: "mod+plus" },
      { label: "Zoom out", keys: "mod+-" },
      { label: "Zoom to fit", keys: "shift+1" },
      { label: "Show the grid", keys: "mod+'" },
      { label: "Go full screen", keys: "f11" },
    ],
  },
  {
    value: "text",
    label: "Text",
    items: [
      { label: "Bold", keys: "mod+b" },
      { label: "Italic", keys: "mod+i" },
      { label: "Add a link", keys: "mod+k" },
      { label: "Move the line up", keys: "alt+up" },
      { label: "Move the line down", keys: "alt+down" },
    ],
  },
];

export default function ShortcutsDialogDemo() {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!matchesShortcut(event, OPEN_SHORTCUT)) return;
      event.preventDefault();
      if (!event.repeat) setOpen((prevOpen) => !prevOpen);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <ShortcutsDialog open={open} onOpenChange={setOpen}>
      <ShortcutsDialogTrigger
        render={
          <Button variant="outline">
            Keyboard shortcuts
            <KbdShortcut keys={OPEN_SHORTCUT} />
          </Button>
        }
      />
      <ShortcutsDialogContent>
        <ShortcutsDialogHeader>
          <ShortcutsDialogTitle>Keyboard shortcuts</ShortcutsDialogTitle>
        </ShortcutsDialogHeader>
        <ShortcutsDialogToolbar>
          <ShortcutsDialogInput>
            <ShortcutsDialogCount />
          </ShortcutsDialogInput>
          <ShortcutsDialogFilter>
            <ShortcutsDialogFilterItem>All</ShortcutsDialogFilterItem>
            {groups.map((group) => (
              <ShortcutsDialogFilterItem key={group.value} value={group.value}>
                {group.label}
              </ShortcutsDialogFilterItem>
            ))}
            <ShortcutsDialogFilterItem value="canvas">
              Canvas
            </ShortcutsDialogFilterItem>
          </ShortcutsDialogFilter>
        </ShortcutsDialogToolbar>
        <ShortcutsDialogList>
          <ShortcutsDialogEmpty>
            {(query) => `No shortcuts match “${query}”.`}
          </ShortcutsDialogEmpty>
          {groups.map((group) => (
            <ShortcutsDialogGroup
              key={group.value}
              value={group.value}
              heading={group.label}
            >
              {group.items.map((item) => (
                <ShortcutsDialogItem key={item.label}>
                  <ShortcutsDialogItemLabel>
                    {item.label}
                  </ShortcutsDialogItemLabel>
                  <ShortcutsDialogItemKeys>
                    <KbdShortcut keys={item.keys} />
                  </ShortcutsDialogItemKeys>
                </ShortcutsDialogItem>
              ))}
            </ShortcutsDialogGroup>
          ))}
          <ShortcutsDialogGroup value="canvas" heading="Canvas">
            <ShortcutsDialogItem>
              <ShortcutsDialogItemLabel>
                Add to the selection
              </ShortcutsDialogItemLabel>
              <ShortcutsDialogItemKeys>
                <KbdShortcut keys="shift">click</KbdShortcut>
              </ShortcutsDialogItemKeys>
            </ShortcutsDialogItem>
            <ShortcutsDialogItem>
              <ShortcutsDialogItemLabel>
                Pan the canvas
              </ShortcutsDialogItemLabel>
              <ShortcutsDialogItemKeys>
                <KbdShortcut keys="space">drag or middle-drag</KbdShortcut>
              </ShortcutsDialogItemKeys>
            </ShortcutsDialogItem>
            <ShortcutsDialogItem keywords={["number", "digit"]}>
              <ShortcutsDialogItemLabel>
                Select a saved group
              </ShortcutsDialogItemLabel>
              <ShortcutsDialogItemKeys>
                <Kbd>1</Kbd> to <Kbd>9</Kbd>
              </ShortcutsDialogItemKeys>
            </ShortcutsDialogItem>
          </ShortcutsDialogGroup>
        </ShortcutsDialogList>
      </ShortcutsDialogContent>
    </ShortcutsDialog>
  );
}
