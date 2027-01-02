"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { useControlled } from "@base-ui/utils/useControlled";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useStableCallback } from "@base-ui/utils/useStableCallback";
import { useTimeout } from "@base-ui/utils/useTimeout";
import { useValueAsRef } from "@base-ui/utils/useValueAsRef";
import { cn } from "cn";
import * as React from "react";

import { VisuallyHiddenInput } from "@/registry/bases/base/components/visually-hidden-input";
import { useDirection } from "@/registry/bases/base/ui/direction";

const ROOT_NAME = "Editable";
const LABEL_NAME = "EditableLabel";
const AREA_NAME = "EditableArea";
const PREVIEW_NAME = "EditablePreview";
const INPUT_NAME = "EditableInput";
const TRIGGER_NAME = "EditableTrigger";
const TOOLBAR_NAME = "EditableToolbar";
const CANCEL_NAME = "EditableCancel";
const SUBMIT_NAME = "EditableSubmit";

type Direction = "ltr" | "rtl";

type RootElement = HTMLDivElement;
type PreviewElement = HTMLDivElement;
type SubmitElement = HTMLButtonElement;
type InputElement = HTMLInputElement;

function isEditableControl(
  root: RootElement | null,
  target: EventTarget | null,
) {
  return (
    target instanceof HTMLElement &&
    Boolean(root?.contains(target)) &&
    Boolean(
      target.closest(`[data-slot="editable-input"]`) ||
      target.closest(`[data-slot="editable-trigger"]`) ||
      target.closest(`[data-slot="editable-cancel"]`) ||
      target.closest(`[data-slot="editable-submit"]`),
    )
  );
}

function createSyntheticKeyboardEvent(
  target: InputElement,
  nativeEvent: KeyboardEvent,
): React.KeyboardEvent<InputElement> {
  let propagationStopped = false;

  return {
    nativeEvent,
    currentTarget: target,
    target,
    bubbles: nativeEvent.bubbles,
    cancelable: nativeEvent.cancelable,
    get defaultPrevented() {
      return nativeEvent.defaultPrevented;
    },
    eventPhase: nativeEvent.eventPhase,
    isTrusted: nativeEvent.isTrusted,
    preventDefault() {
      nativeEvent.preventDefault();
    },
    isDefaultPrevented() {
      return nativeEvent.defaultPrevented;
    },
    stopPropagation() {
      propagationStopped = true;
      nativeEvent.stopPropagation();
    },
    isPropagationStopped() {
      return propagationStopped;
    },
    persist() {},
    timeStamp: nativeEvent.timeStamp,
    type: nativeEvent.type,
    detail: nativeEvent.detail,
    view: (nativeEvent.view ??
      target.ownerDocument.defaultView ??
      window) as unknown as React.AbstractView,
    altKey: nativeEvent.altKey,
    charCode: nativeEvent.charCode,
    ctrlKey: nativeEvent.ctrlKey,
    code: nativeEvent.code,
    getModifierState: (key) => nativeEvent.getModifierState(key),
    key: nativeEvent.key,
    keyCode: nativeEvent.keyCode,
    locale: "",
    location: nativeEvent.location,
    metaKey: nativeEvent.metaKey,
    repeat: nativeEvent.repeat,
    shiftKey: nativeEvent.shiftKey,
    which: nativeEvent.which,
  };
}

interface StoreState {
  value: string;
  editing: boolean;
}

interface StoreContextValue {
  state: StoreState;
  setValue: (value: string) => void;
  setEditing: (editing: boolean) => void;
}

const StoreContext = React.createContext<StoreContextValue | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function useEditable<T>(selector: (state: StoreState) => T): T {
  return selector(useStoreContext("useEditable").state);
}

interface EditableContextValue {
  rootId: string;
  inputId: string;
  labelId: string;
  rootRef: React.RefObject<RootElement | null>;
  previewRef: React.RefObject<PreviewElement | null>;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  skipNextFocusTriggerRef: React.RefObject<boolean>;
  defaultValue: string;
  onCancel: (options?: { restoreFocus?: boolean }) => void;
  onEdit: () => void;
  onSubmit: (value: string, options?: { restoreFocus?: boolean }) => void;
  onEnterKeyDown?: (event: KeyboardEvent) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  dir?: Direction;
  maxLength?: number;
  placeholder?: string;
  triggerMode: "click" | "dblclick" | "focus";
  autosize: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
}

const EditableContext = React.createContext<EditableContextValue | null>(null);

function useEditableContext(consumerName: string) {
  const context = React.useContext(EditableContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface EditableProps extends Omit<
  React.ComponentProps<"div"> & useRender.ComponentProps<"div">,
  "onSubmit"
> {
  id?: string;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  defaultEditing?: boolean;
  editing?: boolean;
  onEditingChange?: (editing: boolean) => void;
  onCancel?: () => void;
  onEdit?: () => void;
  onSubmit?: (value: string) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onEnterKeyDown?: (event: KeyboardEvent) => void;
  dir?: Direction;
  maxLength?: number;
  name?: string;
  placeholder?: string;
  triggerMode?: EditableContextValue["triggerMode"];
  autosize?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
}

function Editable({
  value: valueProp,
  defaultValue = "",
  defaultEditing,
  editing: editingProp,
  onValueChange,
  onEditingChange,
  onCancel: onCancelProp,
  onEdit: onEditProp,
  onSubmit: onSubmitProp,
  onEscapeKeyDown,
  onEnterKeyDown,
  dir: dirProp,
  maxLength,
  name,
  placeholder,
  triggerMode = "click",
  render,
  autosize = false,
  disabled,
  required,
  readOnly,
  invalid,
  className,
  id,
  ref,
  ...props
}: EditableProps) {
  const instanceId = React.useId();
  const rootId = id ?? instanceId;

  const inputId = React.useId();
  const labelId = React.useId();

  const contextDir = useDirection();
  const dir = dirProp ?? contextDir;

  const [initialValue] = React.useState(valueProp ?? defaultValue);
  const previousValueRef = React.useRef(valueProp ?? defaultValue);
  const rootRef = React.useRef<RootElement>(null);
  const previewRef = React.useRef<PreviewElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const restoreFocusRef = React.useRef(false);
  const skipNextFocusTriggerRef = React.useRef(false);
  const clearRestoreFocusTimeout = useTimeout();

  const [formTrigger, setFormTrigger] = React.useState<RootElement | null>(
    null,
  );
  const composedRef = useMergedRefs(ref, rootRef, (node) =>
    setFormTrigger(node),
  );
  const isFormControl = formTrigger ? !!formTrigger.closest("form") : true;

  const [value, setValueState] = useControlled({
    controlled: valueProp,
    default: defaultValue,
    name: ROOT_NAME,
    state: "value",
  });
  const [editing, setEditingState] = useControlled({
    controlled: editingProp,
    default: defaultEditing ?? false,
    name: ROOT_NAME,
    state: "editing",
  });

  const propsRef = useValueAsRef({
    onCancel: onCancelProp,
    onEdit: onEditProp,
    onSubmit: onSubmitProp,
  });

  const setValue = useStableCallback((nextValue: string) => {
    if (nextValue === value) return;
    onValueChange?.(nextValue);
    setValueState(nextValue);
  });

  const setEditing = useStableCallback((nextEditing: boolean) => {
    if (nextEditing === editing) return;
    if (nextEditing) previousValueRef.current = value;
    onEditingChange?.(nextEditing);
    setEditingState(nextEditing);
  });

  const storeContextValue = React.useMemo<StoreContextValue>(
    () => ({ state: { value, editing }, setValue, setEditing }),
    [value, editing, setValue, setEditing],
  );

  const scheduleRestoreFocus = React.useCallback(
    (shouldRestore: boolean) => {
      restoreFocusRef.current = shouldRestore;
      if (shouldRestore) {
        clearRestoreFocusTimeout.start(0, () => {
          restoreFocusRef.current = false;
        });
      } else {
        clearRestoreFocusTimeout.clear();
      }
    },
    [clearRestoreFocusTimeout],
  );

  const onCancel = React.useCallback(
    (options?: { restoreFocus?: boolean }) => {
      scheduleRestoreFocus(Boolean(options?.restoreFocus));
      setValue(previousValueRef.current);
      setEditing(false);
      propsRef.current.onCancel?.();
    },
    [scheduleRestoreFocus, setValue, setEditing, propsRef],
  );

  const onEdit = React.useCallback(() => {
    setEditing(true);
    propsRef.current.onEdit?.();
  }, [setEditing, propsRef]);

  const onSubmit = React.useCallback(
    (newValue: string, options?: { restoreFocus?: boolean }) => {
      scheduleRestoreFocus(Boolean(options?.restoreFocus));
      setValue(newValue);
      setEditing(false);
      if (newValue === previousValueRef.current) return;
      propsRef.current.onSubmit?.(newValue);
    },
    [scheduleRestoreFocus, setValue, setEditing, propsRef],
  );

  useIsoLayoutEffect(() => {
    if (editing) {
      restoreFocusRef.current = false;
      clearRestoreFocusTimeout.clear();
      return;
    }
    if (!restoreFocusRef.current) return;
    restoreFocusRef.current = false;
    clearRestoreFocusTimeout.clear();

    const target = previewRef.current ?? triggerRef.current;
    if (!target) return;

    skipNextFocusTriggerRef.current = true;
    target.focus();
    skipNextFocusTriggerRef.current = false;
  }, [editing, clearRestoreFocusTimeout]);

  const contextValue = React.useMemo<EditableContextValue>(
    () => ({
      rootId,
      inputId,
      labelId,
      rootRef,
      previewRef,
      triggerRef,
      skipNextFocusTriggerRef,
      defaultValue,
      onSubmit,
      onEdit,
      onCancel,
      onEscapeKeyDown,
      onEnterKeyDown,
      dir,
      maxLength,
      placeholder,
      triggerMode,
      autosize,
      disabled,
      readOnly,
      required,
      invalid,
    }),
    [
      rootId,
      inputId,
      labelId,
      defaultValue,
      onSubmit,
      onCancel,
      onEdit,
      onEscapeKeyDown,
      onEnterKeyDown,
      dir,
      maxLength,
      placeholder,
      triggerMode,
      autosize,
      disabled,
      required,
      readOnly,
      invalid,
    ],
  );

  const element = useRender({
    defaultTagName: "div",
    ref: composedRef,
    props: mergeProps<"div">(
      {
        id,
        className: cn("cn-editable", className),
      },
      props,
    ),
    render,
    state: {
      slot: "editable",
    },
  });

  return (
    <StoreContext.Provider value={storeContextValue}>
      <EditableContext.Provider value={contextValue}>
        {element}
        {isFormControl && (
          <VisuallyHiddenInput
            type="hidden"
            control={formTrigger}
            name={name}
            value={value}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            onReset={() => {
              previousValueRef.current = initialValue;
              setValue(initialValue);
            }}
          />
        )}
      </EditableContext.Provider>
    </StoreContext.Provider>
  );
}

interface EditableLabelProps
  extends React.ComponentProps<"label">, useRender.ComponentProps<"label"> {}

function EditableLabel({
  className,
  children,
  render,
  ref,
  ...props
}: EditableLabelProps) {
  const context = useEditableContext(LABEL_NAME);

  return useRender({
    defaultTagName: "label",
    ref,
    props: mergeProps<"label">(
      {
        id: context.labelId,
        htmlFor: context.inputId,
        className: cn("cn-editable-label", className),
        children,
      },
      props,
    ),
    render,
    state: {
      slot: "editable-label",
      disabled: context.disabled,
      invalid: context.invalid,
      required: context.required,
    },
  });
}

interface EditableAreaProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {}

function EditableArea({ className, render, ref, ...props }: EditableAreaProps) {
  const context = useEditableContext(AREA_NAME);
  const editing = useEditable((state) => state.editing);

  return useRender({
    defaultTagName: "div",
    ref,
    props: mergeProps<"div">(
      {
        role: "group",
        dir: context.dir,
        className: cn("cn-editable-area", className),
      },
      props,
    ),
    render,
    state: {
      slot: "editable-area",
      disabled: context.disabled,
      editing: editing,
    },
  });
}

interface EditablePreviewProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {}

function EditablePreview({
  onClick: onClickProp,
  onDoubleClick: onDoubleClickProp,
  onFocus: onFocusProp,
  onKeyDown: onKeyDownProp,
  className,
  children,
  render,
  ref,
  ...props
}: EditablePreviewProps) {
  const context = useEditableContext(PREVIEW_NAME);
  const value = useEditable((state) => state.value);
  const editing = useEditable((state) => state.editing);
  const composedRef = useMergedRefs(ref, context.previewRef);

  const propsRef = useValueAsRef({
    onClick: onClickProp,
    onDoubleClick: onDoubleClickProp,
    onFocus: onFocusProp,
    onKeyDown: onKeyDownProp,
  });

  const onTrigger = React.useCallback(() => {
    if (context.disabled || context.readOnly) return;
    context.onEdit();
  }, [context]);

  const onClick = React.useCallback(
    (event: React.MouseEvent<PreviewElement>) => {
      propsRef.current.onClick?.(event);
      if (event.defaultPrevented || context.triggerMode !== "click") return;

      onTrigger();
    },
    [propsRef, onTrigger, context.triggerMode],
  );

  const onDoubleClick = React.useCallback(
    (event: React.MouseEvent<PreviewElement>) => {
      propsRef.current.onDoubleClick?.(event);
      if (event.defaultPrevented || context.triggerMode !== "dblclick") return;

      onTrigger();
    },
    [propsRef, onTrigger, context.triggerMode],
  );

  const onFocus = React.useCallback(
    (event: React.FocusEvent<PreviewElement>) => {
      propsRef.current.onFocus?.(event);
      if (
        event.defaultPrevented ||
        context.skipNextFocusTriggerRef.current ||
        context.triggerMode !== "focus"
      ) {
        return;
      }

      onTrigger();
    },
    [propsRef, onTrigger, context.skipNextFocusTriggerRef, context.triggerMode],
  );

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<PreviewElement>) => {
      propsRef.current.onKeyDown?.(event);
      if (event.defaultPrevented) return;

      if (event.key === "Enter") {
        const nativeEvent = event.nativeEvent;
        if (context.onEnterKeyDown) {
          context.onEnterKeyDown(nativeEvent);
          if (nativeEvent.defaultPrevented) return;
        }
        onTrigger();
      }
    },
    [propsRef, onTrigger, context],
  );

  const element = useRender({
    defaultTagName: "div",
    ref: composedRef,
    props: {
      ...mergeProps<"div">(
        {
          role: "button",
          tabIndex: context.disabled || context.readOnly ? undefined : 0,
          className: cn("cn-editable-preview", className),
          children: children ?? (value || context.placeholder),
        },
        props,
      ),
      onClick,
      onDoubleClick,
      onFocus,
      onKeyDown,
    },
    render,
    state: {
      slot: "editable-preview",
      disabled: context.disabled,
      readonly: context.readOnly,
      empty: !value,
    },
  });

  if (editing || context.readOnly) return null;

  return element;
}

interface EditableInputProps
  extends React.ComponentProps<"input">, useRender.ComponentProps<"input"> {
  maxLength?: number;
}

function EditableInput({
  onBlur: onBlurProp,
  onChange: onChangeProp,
  onKeyDown: onKeyDownProp,
  className,
  disabled,
  readOnly,
  required,
  maxLength,
  render,
  ref,
  ...props
}: EditableInputProps) {
  const context = useEditableContext(INPUT_NAME);
  const store = useStoreContext(INPUT_NAME);
  const value = useEditable((state) => state.value);
  const editing = useEditable((state) => state.editing);
  const inputRef = React.useRef<InputElement>(null);
  const composedRef = useMergedRefs(ref, inputRef);

  const propsRef = useValueAsRef({
    onBlur: onBlurProp,
    onChange: onChangeProp,
    onKeyDown: onKeyDownProp,
  });

  const isDisabled = disabled || context.disabled;
  const isReadOnly = readOnly || context.readOnly;
  const isRequired = required || context.required;

  const onAutosize = React.useCallback(
    (target: HTMLInputElement | HTMLTextAreaElement) => {
      if (!context.autosize) return;

      if (target instanceof HTMLTextAreaElement) {
        target.style.height = "0";
        target.style.height = `${target.scrollHeight}px`;
      } else {
        target.style.width = "0";
        target.style.width = `${target.scrollWidth + 4}px`;
      }
    },
    [context.autosize],
  );

  const onBlur = React.useCallback(
    (event: React.FocusEvent<InputElement>) => {
      if (isDisabled || isReadOnly) return;

      propsRef.current.onBlur?.(event);
      if (event.defaultPrevented) return;

      if (!isEditableControl(context.rootRef.current, event.relatedTarget)) {
        context.onSubmit(value);
      }
    },
    [value, context, propsRef, isDisabled, isReadOnly],
  );

  const onChange = React.useCallback(
    (event: React.ChangeEvent<InputElement>) => {
      if (isDisabled || isReadOnly) return;

      propsRef.current.onChange?.(event);
      if (event.defaultPrevented) return;

      store.setValue(event.target.value);
      onAutosize(event.target);
    },
    [store, propsRef, onAutosize, isDisabled, isReadOnly],
  );

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<InputElement>) => {
      if (isDisabled || isReadOnly) return;

      propsRef.current.onKeyDown?.(event);
      if (event.defaultPrevented) return;

      if (event.key === "Enter") {
        context.onSubmit(value, { restoreFocus: true });
      }
    },
    [value, context, propsRef, isDisabled, isReadOnly],
  );

  // Capture Escape on window so outer dialogs do not dismiss before edit mode cancels.
  React.useEffect(() => {
    if (!editing || isDisabled || isReadOnly) return;
    const input = inputRef.current;
    if (!input) return;
    const ownerWindow = input.ownerDocument.defaultView ?? window;

    function onWindowKeyDown(event: KeyboardEvent) {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        event.isComposing
      ) {
        return;
      }

      const target = event.target;
      const isInputTarget = target === inputRef.current;
      if (
        !isInputTarget &&
        !(target instanceof Node && context.rootRef.current?.contains(target))
      ) {
        return;
      }

      if (isInputTarget && inputRef.current && propsRef.current.onKeyDown) {
        propsRef.current.onKeyDown(
          createSyntheticKeyboardEvent(inputRef.current, event),
        );
        if (event.defaultPrevented) {
          event.stopPropagation();
          return;
        }
      }

      if (context.onEscapeKeyDown) {
        context.onEscapeKeyDown(event);
        if (event.defaultPrevented) {
          event.stopPropagation();
          return;
        }
      }

      event.preventDefault();
      event.stopPropagation();
      context.onCancel({ restoreFocus: true });
    }

    ownerWindow.addEventListener("keydown", onWindowKeyDown, { capture: true });
    return () => {
      ownerWindow.removeEventListener("keydown", onWindowKeyDown, {
        capture: true,
      });
    };
  }, [editing, isDisabled, isReadOnly, context, propsRef]);

  useIsoLayoutEffect(() => {
    if (!editing || isDisabled || isReadOnly || !inputRef.current) return;

    inputRef.current.focus();
    inputRef.current.select();
    onAutosize(inputRef.current);
  }, [editing, onAutosize, isDisabled, isReadOnly]);

  const element = useRender({
    defaultTagName: "input",
    ref: composedRef,
    props: {
      ...mergeProps<"input">(
        {
          id: context.inputId,
          "aria-labelledby": context.labelId,
          "aria-required": isRequired,
          "aria-invalid": context.invalid,
          dir: context.dir,
          disabled: isDisabled,
          readOnly: isReadOnly,
          required: isRequired,
          maxLength: maxLength ?? context.maxLength,
          placeholder: context.placeholder,
          value: value,
          className: cn(
            "cn-editable-input",
            context.autosize ? "w-auto" : "w-full",
            className,
          ),
        },
        props,
      ),
      onBlur,
      onChange,
      onKeyDown,
    },
    render,
    state: {
      slot: "editable-input",
    },
  });

  if (!editing && !isReadOnly) return null;

  return element;
}

interface EditableTriggerProps
  extends React.ComponentProps<"button">, useRender.ComponentProps<"button"> {
  forceMount?: boolean;
}

function EditableTrigger({
  forceMount = false,
  render,
  ref,
  ...props
}: EditableTriggerProps) {
  const context = useEditableContext(TRIGGER_NAME);
  const editing = useEditable((state) => state.editing);
  const composedRef = useMergedRefs(ref, context.triggerRef);

  const onTrigger = React.useCallback(() => {
    if (context.disabled || context.readOnly) return;
    context.onEdit();
  }, [context]);

  const element = useRender({
    defaultTagName: "button",
    ref: composedRef,
    props: mergeProps<"button">(
      {
        type: "button",
        "aria-controls": context.rootId,
        "aria-disabled": context.disabled || context.readOnly,
        onClick: context.triggerMode === "click" ? onTrigger : undefined,
        onDoubleClick:
          context.triggerMode === "dblclick" ? onTrigger : undefined,
      },
      props,
    ),
    render,
    state: {
      slot: "editable-trigger",
      disabled: context.disabled,
      readonly: context.readOnly,
    },
  });

  if (!forceMount && (editing || context.readOnly)) return null;

  return element;
}

interface EditableToolbarProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {
  orientation?: "horizontal" | "vertical";
}

function EditableToolbar({
  className,
  orientation = "horizontal",
  render,
  ref,
  ...props
}: EditableToolbarProps) {
  const context = useEditableContext(TOOLBAR_NAME);

  return useRender({
    defaultTagName: "div",
    ref,
    props: mergeProps<"div">(
      {
        role: "toolbar",
        "aria-controls": context.rootId,
        "aria-orientation": orientation,
        dir: context.dir,
        className: cn(
          "cn-editable-toolbar",
          orientation === "vertical" && "flex-col",
          className,
        ),
      },
      props,
    ),
    render,
    state: {
      slot: "editable-toolbar",
    },
  });
}

interface EditableCancelProps
  extends React.ComponentProps<"button">, useRender.ComponentProps<"button"> {}

function EditableCancel({
  onBlur: onBlurProp,
  onClick: onClickProp,
  onMouseDown: onMouseDownProp,
  render,
  ref,
  ...props
}: EditableCancelProps) {
  const context = useEditableContext(CANCEL_NAME);
  const value = useEditable((state) => state.value);
  const editing = useEditable((state) => state.editing);

  const propsRef = useValueAsRef({
    onBlur: onBlurProp,
    onClick: onClickProp,
    onMouseDown: onMouseDownProp,
  });

  const onBlur = React.useCallback(
    (event: React.FocusEvent<HTMLButtonElement>) => {
      if (context.disabled || context.readOnly) return;

      propsRef.current.onBlur?.(event);
      if (event.defaultPrevented) return;

      if (!isEditableControl(context.rootRef.current, event.relatedTarget)) {
        context.onSubmit(value);
      }
    },
    [propsRef, context, value],
  );

  const onMouseDown = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      propsRef.current.onMouseDown?.(event);
      if (event.defaultPrevented) return;

      event.preventDefault();
    },
    [propsRef],
  );

  const onClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (context.disabled || context.readOnly) return;

      propsRef.current.onClick?.(event);
      if (event.defaultPrevented) return;

      context.onCancel({ restoreFocus: true });
    },
    [propsRef, context],
  );

  const element = useRender({
    defaultTagName: "button",
    ref,
    props: {
      ...mergeProps<"button">(
        {
          type: "button",
          "aria-controls": context.rootId,
        },
        props,
      ),
      onBlur,
      onClick,
      onMouseDown,
    },
    render,
    state: {
      slot: "editable-cancel",
    },
  });

  if (!editing && !context.readOnly) return null;

  return element;
}

interface EditableSubmitProps
  extends React.ComponentProps<"button">, useRender.ComponentProps<"button"> {}

function EditableSubmit({
  onBlur: onBlurProp,
  onClick: onClickProp,
  onMouseDown: onMouseDownProp,
  render,
  ref,
  ...props
}: EditableSubmitProps) {
  const context = useEditableContext(SUBMIT_NAME);
  const value = useEditable((state) => state.value);
  const editing = useEditable((state) => state.editing);

  const propsRef = useValueAsRef({
    onBlur: onBlurProp,
    onClick: onClickProp,
    onMouseDown: onMouseDownProp,
  });

  const onBlur = React.useCallback(
    (event: React.FocusEvent<SubmitElement>) => {
      if (context.disabled || context.readOnly) return;

      propsRef.current.onBlur?.(event);
      if (event.defaultPrevented) return;

      if (!isEditableControl(context.rootRef.current, event.relatedTarget)) {
        context.onSubmit(value);
      }
    },
    [propsRef, context, value],
  );

  const onMouseDown = React.useCallback(
    (event: React.MouseEvent<SubmitElement>) => {
      propsRef.current.onMouseDown?.(event);
      if (event.defaultPrevented) return;

      event.preventDefault();
    },
    [propsRef],
  );

  const onClick = React.useCallback(
    (event: React.MouseEvent<SubmitElement>) => {
      if (context.disabled || context.readOnly) return;

      propsRef.current.onClick?.(event);
      if (event.defaultPrevented) return;

      context.onSubmit(value, { restoreFocus: true });
    },
    [propsRef, context, value],
  );

  const element = useRender({
    defaultTagName: "button",
    ref,
    props: {
      ...mergeProps<"button">(
        {
          type: "button",
          "aria-controls": context.rootId,
        },
        props,
      ),
      onBlur,
      onClick,
      onMouseDown,
    },
    render,
    state: {
      slot: "editable-submit",
    },
  });

  if (!editing && !context.readOnly) return null;

  return element;
}

export {
  Editable,
  EditableArea,
  EditableCancel,
  EditableInput,
  EditableLabel,
  EditablePreview,
  type EditableProps,
  EditableSubmit,
  EditableToolbar,
  EditableTrigger,
  useEditable,
};
