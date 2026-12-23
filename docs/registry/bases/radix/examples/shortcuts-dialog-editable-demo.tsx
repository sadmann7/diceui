"use client";

import * as React from "react";

import { Button } from "@/registry/bases/radix/ui/button";
import { KbdShortcut } from "@/registry/bases/radix/ui/kbd-shortcut";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/bases/radix/ui/select";
import {
  ShortcutsDialog,
  ShortcutsDialogContent,
  ShortcutsDialogCount,
  ShortcutsDialogEmpty,
  ShortcutsDialogFilter,
  ShortcutsDialogFilterItem,
  ShortcutsDialogFooter,
  ShortcutsDialogGroup,
  ShortcutsDialogHeader,
  ShortcutsDialogInput,
  ShortcutsDialogItem,
  ShortcutsDialogItemKeys,
  ShortcutsDialogItemLabel,
  ShortcutsDialogList,
  ShortcutsDialogRecorder,
  ShortcutsDialogStatus,
  ShortcutsDialogTitle,
  ShortcutsDialogToolbar,
  ShortcutsDialogTrigger,
} from "@/registry/bases/radix/ui/shortcuts-dialog";

const groups = [
  {
    value: "general",
    label: "General",
    actions: {
      undo: "Undo",
      redo: "Redo",
      save: "Save",
      search: "Search files",
    },
  },
  {
    value: "layout",
    label: "Layout",
    actions: {
      sidebar: "Toggle the sidebar",
      terminal: "Toggle the terminal",
      split: "Split the editor",
    },
  },
];

const labels: Record<string, string> = Object.assign(
  {},
  ...groups.map((group) => group.actions),
);

const presets = {
  Default: {
    undo: "mod+z",
    redo: "mod+shift+z",
    save: "mod+s",
    search: "mod+p",
    sidebar: "mod+b",
    terminal: "mod+`",
    split: "mod+\\",
  },
  Compact: {
    undo: "u",
    redo: "shift+u",
    save: "mod+s",
    search: "/",
    sidebar: "b",
    terminal: "t",
    split: "",
  },
};

type Preset = keyof typeof presets;

const reservedKeys = ["mod+n", "mod+t", "mod+w", "mod+q"];

export default function ShortcutsDialogEditableDemo() {
  const [preset, setPreset] = React.useState<Preset>("Default");
  const [keys, setKeys] = React.useState<Record<string, string>>(
    presets.Default,
  );
  const [status, setStatus] = React.useState<React.ReactNode>(null);

  function onPresetChange(nextPreset: Preset) {
    setPreset(nextPreset);
    setKeys(presets[nextPreset]);
    setStatus(`Using the ${nextPreset.toLowerCase()} keys.`);
  }

  function onKeysChange(action: string, value: string) {
    const taken = Object.keys(keys).find(
      (other) => other !== action && value !== "" && keys[other] === value,
    );
    setKeys({ ...keys, ...(taken && { [taken]: "" }), [action]: value });
    setStatus(
      value === "" ? (
        `${labels[action]} has no keys.`
      ) : (
        <>
          {labels[action]} is now <KbdShortcut keys={value} />
          {taken && `, taken from ${labels[taken]}`}.
        </>
      ),
    );
  }

  return (
    <ShortcutsDialog
      onOpenChange={(open) => {
        if (open) setStatus(null);
      }}
    >
      <ShortcutsDialogTrigger asChild>
        <Button variant="outline">Customize shortcuts</Button>
      </ShortcutsDialogTrigger>
      <ShortcutsDialogContent>
        <ShortcutsDialogHeader>
          <ShortcutsDialogTitle>Keyboard shortcuts</ShortcutsDialogTitle>
          <Select
            value={preset}
            onValueChange={(value) => onPresetChange(value as Preset)}
          >
            <SelectTrigger size="sm" aria-label="Keys">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.keys(presets).map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
          </ShortcutsDialogFilter>
        </ShortcutsDialogToolbar>
        <ShortcutsDialogList>
          <ShortcutsDialogEmpty />
          {groups.map((group) => (
            <ShortcutsDialogGroup
              key={group.value}
              value={group.value}
              heading={group.label}
            >
              {Object.entries(group.actions).map(([action, label]) => (
                <ShortcutsDialogItem key={action}>
                  <ShortcutsDialogItemLabel>{label}</ShortcutsDialogItemLabel>
                  <ShortcutsDialogItemKeys>
                    <ShortcutsDialogRecorder
                      value={keys[action]}
                      onValueChange={(value) => onKeysChange(action, value)}
                      validate={(value) =>
                        reservedKeys.includes(value) &&
                        "The browser keeps those keys for itself."
                      }
                    />
                  </ShortcutsDialogItemKeys>
                </ShortcutsDialogItem>
              ))}
            </ShortcutsDialogGroup>
          ))}
        </ShortcutsDialogList>
        <ShortcutsDialogFooter>
          <ShortcutsDialogStatus>
            {status ?? "Select a shortcut's keys to change them."}
          </ShortcutsDialogStatus>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setKeys(presets[preset]);
              setStatus("All keys are reset.");
            }}
          >
            Reset all keys
          </Button>
        </ShortcutsDialogFooter>
      </ShortcutsDialogContent>
    </ShortcutsDialog>
  );
}
