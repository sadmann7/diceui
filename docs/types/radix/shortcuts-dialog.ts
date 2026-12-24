import type { CompositionProps, EmptyProps } from "@/types";

export interface ShortcutsDialogProps {
  /**
   * The controlled open state of the dialog.
   */
  open?: boolean;

  /**
   * The open state of the dialog when initially rendered.
   * @default false
   */
  defaultOpen?: boolean;

  /**
   * Event handler called when the open state changes.
   */
  onOpenChange?: (open: boolean) => void;

  /**
   * The trigger and the content of the dialog.
   */
  children?: React.ReactNode;
}

export interface ShortcutsDialogTriggerProps
  extends EmptyProps<"button">, CompositionProps {}

export interface ShortcutsDialogContentProps extends EmptyProps<"div"> {
  /**
   * Whether to show the close button in the corner.
   * @default true
   */
  showCloseButton?: boolean;
}

export interface ShortcutsDialogHeaderProps extends EmptyProps<"div"> {}

export interface ShortcutsDialogTitleProps extends EmptyProps<"h2"> {}

export interface ShortcutsDialogToolbarProps extends EmptyProps<"div"> {}

export interface ShortcutsDialogInputProps extends EmptyProps<"input"> {
  /**
   * The placeholder, which also names the input unless you set `aria-label`.
   * @default "Search shortcuts"
   */
  placeholder?: string;

  /**
   * Content shown at the end of the input, such as `ShortcutsDialogCount`.
   */
  children?: React.ReactNode;
}

export interface ShortcutsDialogCountProps extends EmptyProps<"span"> {
  /**
   * A function that returns the text shown while searching, from how many shortcuts match and how many there are.
   *
   * ```tsx
   * <ShortcutsDialogCount>
   *   {(count, total) => `${count} / ${total}`}
   * </ShortcutsDialogCount>
   * ```
   */
  children?: (count: number, total: number) => React.ReactNode;
}

export interface ShortcutsDialogFilterProps extends EmptyProps<"div"> {
  /**
   * The name of the group of filters for screen readers.
   * @default "Show"
   */
  "aria-label"?: string;
}

export interface ShortcutsDialogFilterItemProps extends EmptyProps<"button"> {
  /**
   * The `value` of the group to show. Leave it out for the item that shows every group.
   */
  value?: string;
}

export interface ShortcutsDialogListProps extends EmptyProps<"div"> {
  /**
   * The name of the scrollable list for screen readers.
   * @default "Shortcuts"
   */
  "aria-label"?: string;
}

export interface ShortcutsDialogEmptyProps extends EmptyProps<"p"> {
  /**
   * The message, or a function that receives the search and returns it.
   * @default "No shortcuts found."
   */
  children?: React.ReactNode | ((query: string) => React.ReactNode);
}

export interface ShortcutsDialogGroupProps extends EmptyProps<"section"> {
  /**
   * The heading above the group's shortcuts, which the search matches too. Leave it out for a flat list.
   */
  heading?: React.ReactNode;

  /**
   * The value a `ShortcutsDialogFilterItem` shows this group with.
   */
  value?: string;
}

export interface ShortcutsDialogItemProps extends EmptyProps<"div"> {
  /**
   * Extra words the search matches, besides the text in the row.
   */
  keywords?: string[];
}

export interface ShortcutsDialogItemLabelProps extends EmptyProps<"dt"> {}

export interface ShortcutsDialogItemKeysProps extends EmptyProps<"dd"> {}

export interface ShortcutRecorderLabels {
  /**
   * The message shown when recording starts.
   * @default "Press the new keys, Esc to cancel, or Delete for none."
   */
  prompt: React.ReactNode;

  /**
   * The message shown for a key that can't be part of a shortcut.
   * @default "That key can't be a shortcut."
   */
  unsupported: React.ReactNode;
}

export interface ShortcutRecorderProps extends EmptyProps<"div"> {
  /**
   * The controlled shortcut, such as `mod+shift+z`. An empty string means no keys.
   */
  value?: string;

  /**
   * The shortcut when initially rendered. Use when you don't need to control it.
   * @default ""
   */
  defaultValue?: string;

  /**
   * Event handler called with the recorded shortcut, or an empty string when it's cleared.
   */
  onValueChange?: (value: string) => void;

  /**
   * Checks a shortcut before it's saved. Return a message to refuse it, and recording goes on. It's also called with an empty string when the keys are cleared.
   *
   * ```tsx
   * validate={(value) => value === "mod+k" && "Command menu already uses that."}
   * ```
   */
  validate?: (value: string) => React.ReactNode;

  /**
   * Event handler called when recording starts or stops.
   */
  onRecordingChange?: (recording: boolean) => void;

  /**
   * Event handler called when the message changes, to show it somewhere other than `ShortcutRecorderMessage`.
   */
  onMessageChange?: (message: React.ReactNode) => void;

  /**
   * The built-in messages, to reword or translate them.
   */
  labels?: Partial<ShortcutRecorderLabels>;

  /**
   * Whether the keys can't be changed.
   * @default false
   */
  disabled?: boolean;
}

export interface ShortcutRecorderTriggerProps extends EmptyProps<"button"> {
  /**
   * The visual style of the button.
   * @default "outline"
   */
  variant?: "outline" | "ghost";

  /**
   * The id of the element that names the action. The current keys are read after it.
   */
  "aria-labelledby"?: string;
}

export interface ShortcutRecorderValueProps extends EmptyProps<"span"> {
  /**
   * The text shown when there are no keys.
   * @default "None"
   */
  placeholder?: React.ReactNode;

  /**
   * The text shown while recording.
   * @default "Press the new keys"
   */
  recordingPlaceholder?: React.ReactNode;
}

export interface ShortcutRecorderClearProps extends EmptyProps<"button"> {
  /**
   * The name of the button for screen readers.
   * @default "Clear shortcut"
   */
  "aria-label"?: string;
}

export interface ShortcutRecorderMessageProps extends EmptyProps<"p"> {
  /**
   * The text shown when the recorder has no message.
   */
  children?: React.ReactNode;
}

export interface ShortcutsDialogRecorderProps extends ShortcutRecorderProps {
  /**
   * The hint shown beside the keys while the row is hovered or focused. Screen readers read it as the button's description.
   * @default "Change"
   */
  hint?: React.ReactNode;
}

export interface ShortcutsDialogFooterProps extends EmptyProps<"div"> {}

export interface ShortcutsDialogStatusProps extends EmptyProps<"p"> {
  /**
   * The text shown while no recorder has a message.
   */
  children?: React.ReactNode;
}

export interface KbdShortcutProps extends EmptyProps<"kbd"> {
  /**
   * The keys, joined with `+`. Separate alternatives with a space, as in `mod+shift+z mod+y`.
   */
  keys?: string;

  /**
   * The content between alternatives.
   * @default "or"
   */
  separator?: React.ReactNode;

  /**
   * Content after the keys, such as the `click` in Shift click.
   */
  children?: React.ReactNode;
}
