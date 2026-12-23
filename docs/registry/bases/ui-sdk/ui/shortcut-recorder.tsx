"use client";

import { ownerWindow } from "@base-ui/utils/owner";
import { useControlled } from "@base-ui/utils/useControlled";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useStableCallback } from "@base-ui/utils/useStableCallback";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";

import {
  getIsModifierPress,
  getShortcutFromEvent,
} from "@/registry/bases/ui-sdk/lib/shortcut";
import { Button } from "@/registry/bases/ui-sdk/ui/button";
import { KbdShortcut } from "@/registry/bases/ui-sdk/ui/kbd-shortcut";
import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

interface ShortcutRecorderLabels {
  prompt: React.ReactNode;
  unsupported: React.ReactNode;
}

const DEFAULT_LABELS: ShortcutRecorderLabels = {
  prompt: "Press the new keys, Esc to cancel, or Delete for none.",
  unsupported: "That key can't be a shortcut.",
};

interface ShortcutRecorderContextValue {
  value: string;
  isRecording: boolean;
  isDisabled: boolean;
  message: React.ReactNode;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  start: () => void;
  cancel: () => void;
  record: (event: KeyboardEvent) => void;
  clear: () => void;
}

const ShortcutRecorderContext =
  React.createContext<ShortcutRecorderContextValue | null>(null);

function useShortcutRecorder(name: string) {
  const context = React.useContext(ShortcutRecorderContext);
  if (!context) {
    throw new Error(`\`${name}\` must be used within \`ShortcutRecorder\`.`);
  }
  return context;
}

interface ShortcutRecorderProps extends Omit<
  React.ComponentProps<"div">,
  "defaultValue"
> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  validate?: (value: string) => React.ReactNode;
  onMessageChange?: (message: React.ReactNode) => void;
  onRecordingChange?: (recording: boolean) => void;
  labels?: Partial<ShortcutRecorderLabels>;
  disabled?: boolean;
}

function ShortcutRecorder({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  validate,
  onMessageChange,
  onRecordingChange,
  labels: labelsProp,
  disabled = false,
  className,
  ...props
}: ShortcutRecorderProps) {
  const [value, setValue] = useControlled({
    controlled: valueProp,
    default: defaultValue,
    name: "ShortcutRecorder",
    state: "value",
  });
  const [isRecordingState, setIsRecording] = React.useState(false);
  // The parent can unmount or blur the recorder before the state updates.
  const isRecordingRef = React.useRef(false);
  const [message, setMessage] = React.useState<React.ReactNode>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const isRecording = isRecordingState && !disabled;

  function updateMessage(nextMessage: React.ReactNode) {
    setMessage(nextMessage);
    onMessageChange?.(nextMessage);
  }

  function start() {
    if (isRecordingRef.current || disabled) return;
    isRecordingRef.current = true;
    setIsRecording(true);
    onRecordingChange?.(true);
    updateMessage(labels.prompt);
  }

  function stop() {
    if (!isRecordingRef.current) return;
    isRecordingRef.current = false;
    setIsRecording(false);
    onRecordingChange?.(false);
  }

  const cancel = useStableCallback(() => {
    if (!isRecordingRef.current) return;
    stop();
    updateMessage(null);
  });

  useIsoLayoutEffect(() => {
    if (disabled) cancel();
  }, [disabled, cancel]);

  useIsoLayoutEffect(() => cancel, [cancel]);

  function commit(nextValue: string) {
    const problem = nextValue === value ? null : validate?.(nextValue);
    if (problem) {
      updateMessage(problem);
      return;
    }
    stop();
    updateMessage(null);
    if (nextValue === value) return;
    setValue(nextValue);
    onValueChange?.(nextValue);
  }

  function record(event: KeyboardEvent) {
    if (event.repeat || event.isComposing || getIsModifierPress(event)) return;

    const shortcut = getShortcutFromEvent(event);
    if (shortcut === "escape") {
      cancel();
      return;
    }
    if (shortcut === "backspace" || shortcut === "delete") {
      commit("");
      return;
    }
    if (!shortcut) {
      updateMessage(labels.unsupported);
      return;
    }
    commit(shortcut);
  }

  return (
    <ShortcutRecorderContext.Provider
      value={{
        value,
        isRecording,
        isDisabled: disabled,
        message,
        triggerRef,
        start,
        cancel,
        record,
        clear: () => commit(""),
      }}
    >
      <div
        data-slot="shortcut-recorder"
        data-recording={isRecording ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
        className={cn("cn-shortcut-recorder", className)}
        {...props}
      />
    </ShortcutRecorderContext.Provider>
  );
}

// The first press ends the recording, so without this the page would get the
// rest of a held key.
function blockRepeats({ code, currentTarget }: KeyboardEvent) {
  const controller = new AbortController();
  const options = { capture: true, signal: controller.signal };

  function onKeyDown(event: KeyboardEvent) {
    if (!event.repeat) {
      controller.abort();
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  function onKeyUp(event: KeyboardEvent) {
    if (event.code === code) controller.abort();
  }

  const view = currentTarget as Window;
  view.addEventListener("keydown", onKeyDown, options);
  view.addEventListener("keyup", onKeyUp, options);
  view.addEventListener("blur", () => controller.abort(), {
    signal: controller.signal,
  });
}

const shortcutRecorderTriggerVariants = cva("cn-shortcut-recorder-trigger", {
  variants: {
    variant: {
      outline: "cn-shortcut-recorder-trigger-variant-outline",
      ghost: "cn-shortcut-recorder-trigger-variant-ghost px-0.5",
    },
  },
  defaultVariants: {
    variant: "outline",
  },
});

function ShortcutRecorderTrigger({
  variant = "outline",
  id: idProp,
  ref,
  className,
  children,
  onClick,
  onBlur,
  onKeyUp,
  "aria-labelledby": ariaLabelledby,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof shortcutRecorderTriggerVariants>) {
  const { isRecording, isDisabled, triggerRef, start, cancel, record } =
    useShortcutRecorder("ShortcutRecorderTrigger");
  const composedRef = useMergedRefs(ref, triggerRef);
  const wasSpaceRecordedRef = React.useRef(false);
  const generatedId = React.useId();
  const id = idProp ?? generatedId;

  const onKeyDown = useStableCallback((event: KeyboardEvent) => {
    const trigger = triggerRef.current;
    if (!trigger || !event.composedPath().includes(trigger)) return;
    if (event.key === "Tab") {
      cancel();
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    wasSpaceRecordedRef.current = event.key === " ";
    if (!event.repeat) blockRepeats(event);
    record(event);
  });

  // Page shortcuts and dialogs listen on the document, so the keys are taken
  // on the window before they get there.
  useIsoLayoutEffect(() => {
    if (!isRecording) return;
    const view = ownerWindow(triggerRef.current);
    view.addEventListener("keydown", onKeyDown, { capture: true });
    return () =>
      view.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [isRecording, onKeyDown, triggerRef]);

  return (
    <button
      type="button"
      data-slot="shortcut-recorder-trigger"
      data-variant={variant}
      data-recording={isRecording ? "" : undefined}
      disabled={isDisabled}
      {...props}
      ref={composedRef}
      id={id}
      // The button's own id follows its label, so the keys are read too.
      aria-labelledby={ariaLabelledby ? `${ariaLabelledby} ${id}` : undefined}
      className={cn(shortcutRecorderTriggerVariants({ variant }), className)}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        // Safari doesn't focus a button when it's clicked.
        event.currentTarget.focus();
        start();
      }}
      onBlur={(event) => {
        onBlur?.(event);
        cancel();
      }}
      onKeyUp={(event) => {
        onKeyUp?.(event);
        if (event.key !== " " || !wasSpaceRecordedRef.current) return;
        // Firefox presses a button when Space is let go.
        event.preventDefault();
        wasSpaceRecordedRef.current = false;
      }}
    >
      {children ?? <ShortcutRecorderValue />}
    </button>
  );
}

interface ShortcutRecorderValueProps extends Omit<
  React.ComponentProps<"span">,
  "children"
> {
  placeholder?: React.ReactNode;
  recordingPlaceholder?: React.ReactNode;
}

function ShortcutRecorderValue({
  placeholder = "None",
  recordingPlaceholder = "Press the new keys",
  className,
  ...props
}: ShortcutRecorderValueProps) {
  const { value, isRecording } = useShortcutRecorder("ShortcutRecorderValue");
  const hasKeys = value !== "" && !isRecording;

  return (
    <span
      data-slot="shortcut-recorder-value"
      data-placeholder={hasKeys ? undefined : ""}
      className={cn("cn-shortcut-recorder-value", className)}
      {...props}
    >
      {hasKeys ? (
        <KbdShortcut keys={value} />
      ) : isRecording ? (
        recordingPlaceholder
      ) : (
        placeholder
      )}
    </span>
  );
}

function ShortcutRecorderClear({
  className,
  children,
  onClick,
  "aria-label": ariaLabel = "Clear shortcut",
  ...props
}: React.ComponentProps<typeof Button>) {
  const { value, isRecording, isDisabled, triggerRef, clear } =
    useShortcutRecorder("ShortcutRecorderClear");
  if (value === "" || isRecording) return null;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      data-slot="shortcut-recorder-clear"
      aria-label={ariaLabel}
      disabled={isDisabled}
      className={className}
      {...props}
      onClick={(event, details) => {
        onClick?.(event, details);
        if (event.defaultPrevented) return;
        clear();
        triggerRef.current?.focus();
      }}
    >
      {children ?? (
        <IconPlaceholder
          lucide="XIcon"
          tabler="IconX"
          hugeicons="Cancel01Icon"
          phosphor="XIcon"
          remixicon="RiCloseLine"
        />
      )}
    </Button>
  );
}

function ShortcutRecorderMessage({
  className,
  children,
  ...props
}: React.ComponentProps<"p">) {
  const { message } = useShortcutRecorder("ShortcutRecorderMessage");

  return (
    <p
      role="status"
      data-slot="shortcut-recorder-message"
      className={cn("cn-shortcut-recorder-message", className)}
      {...props}
    >
      {/* The key swaps the content in one step, so it's announced once. */}
      <span key={message == null ? "status" : "message"}>
        {message ?? children}
      </span>
    </p>
  );
}

export {
  ShortcutRecorder,
  ShortcutRecorderClear,
  ShortcutRecorderMessage,
  type ShortcutRecorderProps,
  ShortcutRecorderTrigger,
  ShortcutRecorderValue,
};
