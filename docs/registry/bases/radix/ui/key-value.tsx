"use client";

import { useControlled } from "@base-ui/utils/useControlled";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useStableCallback } from "@base-ui/utils/useStableCallback";
import { useValueAsRef } from "@base-ui/utils/useValueAsRef";
import { cn } from "cn";
import { Slot as SlotPrimitive } from "radix-ui";
import * as React from "react";

import { VisuallyHiddenInput } from "@/registry/bases/radix/components/visually-hidden-input";
import { Button } from "@/registry/bases/radix/ui/button";
import { Input } from "@/registry/bases/radix/ui/input";
import { Textarea } from "@/registry/bases/radix/ui/textarea";
import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const ROOT_NAME = "KeyValue";
const LIST_NAME = "KeyValueList";
const ITEM_NAME = "KeyValueItem";
const KEY_INPUT_NAME = "KeyValueKeyInput";
const VALUE_INPUT_NAME = "KeyValueValueInput";
const REMOVE_NAME = "KeyValueRemove";
const ADD_NAME = "KeyValueAdd";
const ERROR_NAME = "KeyValueError";

type Orientation = "horizontal" | "vertical";
type Field = "key" | "value";

interface DivProps extends React.ComponentProps<"div"> {
  asChild?: boolean;
}

type RootElement = HTMLDivElement;
type KeyInputElement = HTMLInputElement;
type RemoveElement = HTMLButtonElement;
type AddElement = HTMLButtonElement;

function getErrorId(rootId: string, itemId: string, field: Field) {
  return `${rootId}-${itemId}-${field}-error`;
}

function removeQuotes(string: string, shouldStrip: boolean): string {
  if (!shouldStrip) return string;

  const trimmed = string.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

interface ItemData {
  id: string;
  key: string;
  value: string;
}

interface KeyValueState {
  value: ItemData[];
  focusedId: string | null;
  errors: Record<string, { key?: string; value?: string }>;
}

interface StoreContextValue {
  state: KeyValueState;
  setValue: (value: ItemData[]) => void;
  setFocusedId: (focusedId: string | null) => void;
  setErrors: (errors: KeyValueState["errors"]) => void;
}

const StoreContext = React.createContext<StoreContextValue | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function useKeyValueStore<T>(selector: (state: KeyValueState) => T): T {
  return selector(useStoreContext("useKeyValueStore").state);
}

interface KeyValueContextValue {
  onPaste?: (event: ClipboardEvent, items: ItemData[]) => void;
  onAdd?: (value: ItemData) => void;
  onRemove?: (value: ItemData) => void;
  onKeyValidate?: (key: string, value: ItemData[]) => string | undefined;
  onValueValidate?: (
    value: string,
    key: string,
    items: ItemData[],
  ) => string | undefined;
  rootId: string;
  maxItems?: number;
  minItems: number;
  keyPlaceholder: string;
  valuePlaceholder: string;
  allowDuplicateKeys: boolean;
  enablePaste: boolean;
  trim: boolean;
  stripQuotes: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
}

function normalizeItems(items: ItemData[], shouldTrim: boolean): ItemData[] {
  if (!shouldTrim) return items;
  return items.map((item) => ({
    ...item,
    key: item.key.trim(),
    value: item.value.trim(),
  }));
}

function getItemErrors(
  itemId: string,
  items: ItemData[],
  context: Pick<
    KeyValueContextValue,
    "allowDuplicateKeys" | "onKeyValidate" | "onValueValidate" | "trim"
  >,
): { key?: string; value?: string } {
  const normalizedItems = normalizeItems(items, context.trim);
  const item = normalizedItems.find((entry) => entry.id === itemId);
  if (!item) return {};

  const errors: { key?: string; value?: string } = {};

  if (context.onKeyValidate) {
    const keyError = context.onKeyValidate(item.key, normalizedItems);
    if (keyError) errors.key = keyError;
  }

  if (!context.allowDuplicateKeys) {
    const duplicateKey = normalizedItems.find(
      (entry) =>
        entry.id !== item.id && entry.key === item.key && item.key !== "",
    );
    if (duplicateKey) {
      errors.key = "Duplicate key";
    }
  }

  if (context.onValueValidate) {
    const valueError = context.onValueValidate(
      item.value,
      item.key,
      normalizedItems,
    );
    if (valueError) errors.value = valueError;
  }

  return errors;
}

function updateItemErrors(
  itemId: string,
  items: ItemData[],
  currentErrors: KeyValueState["errors"],
  context: Pick<
    KeyValueContextValue,
    "allowDuplicateKeys" | "onKeyValidate" | "onValueValidate" | "trim"
  >,
  setErrors: StoreContextValue["setErrors"],
) {
  const nextErrors: KeyValueState["errors"] = {};

  for (const item of items) {
    if (item.id !== itemId && !currentErrors[item.id]) continue;

    const errors = getItemErrors(item.id, items, context);
    if (Object.keys(errors).length > 0) nextErrors[item.id] = errors;
  }

  setErrors(nextErrors);
}

const KeyValueContext = React.createContext<KeyValueContextValue | null>(null);

function useKeyValueContext(consumerName: string) {
  const context = React.useContext(KeyValueContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface KeyValueProps extends Omit<DivProps, "onPaste" | "defaultValue"> {
  id?: string;
  defaultValue?: ItemData[];
  value?: ItemData[];
  onValueChange?: (value: ItemData[]) => void;
  maxItems?: number;
  minItems?: number;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
  name?: string;
  allowDuplicateKeys?: boolean;
  enablePaste?: boolean;
  trim?: boolean;
  stripQuotes?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  onPaste?: (event: ClipboardEvent, items: ItemData[]) => void;
  onAdd?: (value: ItemData) => void;
  onRemove?: (value: ItemData) => void;
  onKeyValidate?: (key: string, value: ItemData[]) => string | undefined;
  onValueValidate?: (
    value: string,
    key: string,
    items: ItemData[],
  ) => string | undefined;
}

function KeyValue({
  value: valueProp,
  defaultValue,
  onValueChange,
  onPaste,
  onAdd,
  onRemove,
  onKeyValidate,
  onValueValidate,
  maxItems,
  minItems = 0,
  keyPlaceholder = "Key",
  valuePlaceholder = "Value",
  allowDuplicateKeys = false,
  asChild,
  enablePaste = true,
  trim = true,
  stripQuotes = true,
  disabled = false,
  readOnly = false,
  required = false,
  className,
  id,
  name,
  ref,
  ...props
}: KeyValueProps) {
  const instanceId = React.useId();
  const rootId = id ?? instanceId;

  const [formTrigger, setFormTrigger] = React.useState<RootElement | null>(
    null,
  );
  const composedRef = useMergedRefs(ref, (node) => setFormTrigger(node));
  const isFormControl = formTrigger ? !!formTrigger.closest("form") : true;

  const [initialValue] = React.useState(
    () =>
      valueProp ??
      defaultValue ?? [{ id: crypto.randomUUID(), key: "", value: "" }],
  );
  const [value, setValueState] = useControlled({
    controlled: valueProp,
    default: initialValue,
    name: ROOT_NAME,
    state: "value",
  });
  const [focusedId, setFocusedId] = React.useState<string | null>(null);
  const [errors, setErrors] = React.useState<KeyValueState["errors"]>({});

  const setValue = useStableCallback((nextValue: ItemData[]) => {
    if (Object.is(nextValue, value)) return;
    onValueChange?.(nextValue);
    setValueState(nextValue);
  });

  const storeContextValue = React.useMemo<StoreContextValue>(
    () => ({
      state: { value, focusedId, errors },
      setValue,
      setFocusedId,
      setErrors,
    }),
    [value, focusedId, errors, setValue],
  );

  const isInvalid = Object.keys(errors).length > 0;
  const hiddenValue = React.useMemo(
    () => normalizeItems(value, trim),
    [trim, value],
  );

  const contextValue = React.useMemo<KeyValueContextValue>(
    () => ({
      onPaste,
      onAdd,
      onRemove,
      onKeyValidate,
      onValueValidate,
      rootId,
      maxItems,
      minItems,
      keyPlaceholder,
      valuePlaceholder,
      allowDuplicateKeys,
      enablePaste,
      trim,
      stripQuotes,
      disabled,
      readOnly,
      required,
    }),
    [
      onPaste,
      onAdd,
      onRemove,
      onKeyValidate,
      onValueValidate,
      rootId,
      disabled,
      readOnly,
      required,
      maxItems,
      minItems,
      keyPlaceholder,
      valuePlaceholder,
      allowDuplicateKeys,
      enablePaste,
      trim,
      stripQuotes,
    ],
  );

  const RootPrimitive = asChild ? SlotPrimitive.Slot : "div";

  function onFormReset() {
    setValue(initialValue);
    setErrors({});
  }

  return (
    <StoreContext.Provider value={storeContextValue}>
      <KeyValueContext.Provider value={contextValue}>
        <RootPrimitive
          id={id}
          data-slot="key-value"
          data-disabled={disabled ? "" : undefined}
          data-invalid={isInvalid ? "" : undefined}
          data-readonly={readOnly ? "" : undefined}
          {...props}
          ref={composedRef}
          className={cn("cn-key-value", className)}
        />
        {isFormControl && (
          <VisuallyHiddenInput
            type="hidden"
            control={formTrigger}
            name={name}
            value={hiddenValue}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            onReset={onFormReset}
          />
        )}
      </KeyValueContext.Provider>
    </StoreContext.Provider>
  );
}

interface KeyValueListProps extends DivProps {
  orientation?: Orientation;
}

function KeyValueList({
  orientation = "vertical",
  asChild,
  className,
  ...props
}: KeyValueListProps) {
  const value = useKeyValueStore((state) => state.value);

  const ListPrimitive = asChild ? SlotPrimitive.Slot : "div";

  return (
    <ListPrimitive
      role="list"
      aria-orientation={orientation}
      data-slot="key-value-list"
      data-orientation={orientation}
      {...props}
      className={cn(
        "cn-key-value-list",
        orientation === "vertical" ? "flex-col gap-2" : "flex-row gap-2",
        className,
      )}
    >
      {value.map((item) => {
        const children = React.Children.toArray(props.children);

        return (
          <KeyValueItemContext.Provider key={item.id} value={item}>
            {children}
          </KeyValueItemContext.Provider>
        );
      })}
    </ListPrimitive>
  );
}

const KeyValueItemContext = React.createContext<ItemData | null>(null);

function useKeyValueItemContext(consumerName: string) {
  const context = React.useContext(KeyValueItemContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${LIST_NAME}\``);
  }
  return context;
}

interface KeyValueItemProps extends React.ComponentProps<"div"> {
  asChild?: boolean;
}

function KeyValueItem({ asChild, className, ...props }: KeyValueItemProps) {
  const itemData = useKeyValueItemContext(ITEM_NAME);

  const focusedId = useKeyValueStore((state) => state.focusedId);

  const ItemPrimitive = asChild ? SlotPrimitive.Slot : "div";

  return (
    <ItemPrimitive
      role="listitem"
      data-slot="key-value-item"
      data-highlighted={focusedId === itemData.id ? "" : undefined}
      {...props}
      className={cn("cn-key-value-item", className)}
    />
  );
}

interface KeyValueKeyInputProps extends React.ComponentProps<"input"> {
  asChild?: boolean;
}

function KeyValueKeyInput({
  onBlur: onBlurProp,
  onChange: onChangeProp,
  onPaste: onPasteProp,
  asChild,
  disabled,
  readOnly,
  required,
  ...props
}: KeyValueKeyInputProps) {
  const context = useKeyValueContext(KEY_INPUT_NAME);
  const itemData = useKeyValueItemContext(KEY_INPUT_NAME);
  const store = useStoreContext(KEY_INPUT_NAME);
  const errors = useKeyValueStore((state) => state.errors);

  const propsRef = useValueAsRef({
    onBlur: onBlurProp,
    onChange: onChangeProp,
    onPaste: onPasteProp,
  });

  const isDisabled = disabled || context.disabled;
  const isReadOnly = readOnly || context.readOnly;
  const isRequired = required || context.required;
  const isInvalid = errors[itemData.id]?.key !== undefined;

  const onChange = React.useCallback(
    (event: React.ChangeEvent<KeyInputElement>) => {
      const state = store.state;
      const newValue = state.value.map((item) => {
        if (item.id !== itemData.id) return item;
        return { ...item, key: event.target.value };
      });

      store.setValue(newValue);
      updateItemErrors(
        itemData.id,
        newValue,
        state.errors,
        context,
        store.setErrors,
      );

      propsRef.current.onChange?.(event);
    },
    [store, itemData.id, context, propsRef],
  );

  const onBlur = React.useCallback(
    (event: React.FocusEvent<KeyInputElement>) => {
      if (context.trim && !isReadOnly && !isDisabled) {
        const state = store.state;
        const currentItem = state.value.find((item) => item.id === itemData.id);
        if (currentItem) {
          const trimmedKey = currentItem.key.trim();
          if (trimmedKey !== currentItem.key) {
            const newValue = state.value.map((item) =>
              item.id === itemData.id ? { ...item, key: trimmedKey } : item,
            );
            store.setValue(newValue);
            updateItemErrors(
              itemData.id,
              newValue,
              state.errors,
              context,
              store.setErrors,
            );
          }
        }
      }

      propsRef.current.onBlur?.(event);
    },
    [context, isDisabled, isReadOnly, itemData.id, propsRef, store],
  );

  const onPaste = React.useCallback(
    (event: React.ClipboardEvent<KeyInputElement>) => {
      if (!context.enablePaste) return;

      propsRef.current.onPaste?.(event);
      if (event.defaultPrevented || isReadOnly) return;

      const content = event.clipboardData.getData("text");
      const lines = content.split(/\r?\n/).filter((line) => line.trim());

      if (lines.length > 1) {
        event.preventDefault();

        const parsed: ItemData[] = [];

        for (const line of lines) {
          let key = "";
          let value = "";

          if (line.includes("=")) {
            const parts = line.split("=");
            key = parts[0]?.trim() ?? "";
            value = removeQuotes(
              parts.slice(1).join("=").trim(),
              context.stripQuotes,
            );
          } else if (line.includes(":")) {
            const parts = line.split(":");
            key = parts[0]?.trim() ?? "";
            value = removeQuotes(
              parts.slice(1).join(":").trim(),
              context.stripQuotes,
            );
          } else if (/\s{2,}|\t/.test(line)) {
            const parts = line.split(/\s{2,}|\t/);
            key = parts[0]?.trim() ?? "";
            value = removeQuotes(
              parts.slice(1).join(" ").trim(),
              context.stripQuotes,
            );
          }

          if (key) {
            parsed.push({ id: crypto.randomUUID(), key, value });
          }
        }

        if (parsed.length > 0) {
          const state = store.state;
          const currentIndex = state.value.findIndex(
            (item) => item.id === itemData.id,
          );

          let newValue: ItemData[];
          if (itemData.key === "" && itemData.value === "") {
            newValue = [
              ...state.value.slice(0, currentIndex),
              ...parsed,
              ...state.value.slice(currentIndex + 1),
            ];
          } else {
            newValue = [
              ...state.value.slice(0, currentIndex + 1),
              ...parsed,
              ...state.value.slice(currentIndex + 1),
            ];
          }

          if (context.maxItems !== undefined) {
            newValue = newValue.slice(0, context.maxItems);
          }

          store.setValue(newValue);

          if (context.onPaste) {
            context.onPaste(event.nativeEvent, parsed);
          }
        }
      }
    },
    [context, isReadOnly, store, itemData, propsRef],
  );

  const KeyInputPrimitive = asChild ? SlotPrimitive.Slot : Input;

  return (
    <KeyInputPrimitive
      aria-invalid={isInvalid}
      aria-describedby={
        isInvalid ? getErrorId(context.rootId, itemData.id, "key") : undefined
      }
      data-slot="key-value-key-input"
      autoCapitalize="off"
      autoComplete="off"
      autoCorrect="off"
      spellCheck="false"
      disabled={isDisabled}
      readOnly={isReadOnly}
      required={isRequired}
      placeholder={context.keyPlaceholder}
      {...props}
      value={itemData.key}
      onBlur={onBlur}
      onChange={onChange}
      onPaste={onPaste}
    />
  );
}

interface KeyValueValueInputProps extends Omit<
  React.ComponentProps<"textarea">,
  "rows"
> {
  maxRows?: number;
  asChild?: boolean;
}

function KeyValueValueInput({
  onBlur: onBlurProp,
  onChange: onChangeProp,
  asChild,
  disabled,
  readOnly,
  required,
  className,
  maxRows,
  style,
  ...props
}: KeyValueValueInputProps) {
  const context = useKeyValueContext(VALUE_INPUT_NAME);
  const itemData = useKeyValueItemContext(VALUE_INPUT_NAME);
  const store = useStoreContext(VALUE_INPUT_NAME);
  const errors = useKeyValueStore((state) => state.errors);

  const propsRef = useValueAsRef({
    onBlur: onBlurProp,
    onChange: onChangeProp,
  });

  const isDisabled = disabled || context.disabled;
  const isReadOnly = readOnly || context.readOnly;
  const isRequired = required || context.required;
  const isInvalid = errors[itemData.id]?.value !== undefined;
  const maxHeight = maxRows
    ? `calc(${maxRows} * 1lh + 2 * var(--key-value-py, var(--spacing, 0.25rem)) + 2px)`
    : undefined;

  const onChange = React.useCallback(
    (event: React.ChangeEvent<HTMLTextAreaElement>) => {
      propsRef.current.onChange?.(event);

      const state = store.state;
      const newValue = state.value.map((item) => {
        if (item.id !== itemData.id) return item;
        return { ...item, value: event.target.value };
      });

      store.setValue(newValue);
      updateItemErrors(
        itemData.id,
        newValue,
        state.errors,
        context,
        store.setErrors,
      );
    },
    [store, itemData.id, context, propsRef],
  );

  const onBlur = React.useCallback(
    (event: React.FocusEvent<HTMLTextAreaElement>) => {
      if (context.trim && !isReadOnly && !isDisabled) {
        const state = store.state;
        const currentItem = state.value.find((item) => item.id === itemData.id);
        if (currentItem) {
          const trimmedValue = currentItem.value.trim();
          if (trimmedValue !== currentItem.value) {
            const newValue = state.value.map((item) =>
              item.id === itemData.id ? { ...item, value: trimmedValue } : item,
            );
            store.setValue(newValue);
            updateItemErrors(
              itemData.id,
              newValue,
              state.errors,
              context,
              store.setErrors,
            );
          }
        }
      }

      propsRef.current.onBlur?.(event);
    },
    [context, isDisabled, isReadOnly, itemData.id, propsRef, store],
  );

  const ValueInputPrimitive = asChild ? SlotPrimitive.Slot : Textarea;

  return (
    <ValueInputPrimitive
      aria-invalid={isInvalid}
      aria-describedby={
        isInvalid ? getErrorId(context.rootId, itemData.id, "value") : undefined
      }
      data-slot="key-value-value-input"
      autoCapitalize="off"
      autoComplete="off"
      autoCorrect="off"
      spellCheck="false"
      disabled={isDisabled}
      readOnly={isReadOnly}
      required={isRequired}
      rows={1}
      placeholder={context.valuePlaceholder}
      {...props}
      className={cn(
        "cn-key-value-value-input",
        maxRows && "overflow-y-auto",
        className,
      )}
      style={{
        ...style,
        ...(maxHeight && { maxHeight }),
      }}
      value={itemData.value}
      onBlur={onBlur}
      onChange={onChange}
    />
  );
}

interface KeyValueRemoveProps extends React.ComponentProps<typeof Button> {}

function KeyValueRemove({
  onClick: onClickProp,
  disabled,
  children,
  ...props
}: KeyValueRemoveProps) {
  const context = useKeyValueContext(REMOVE_NAME);
  const itemData = useKeyValueItemContext(REMOVE_NAME);
  const store = useStoreContext(REMOVE_NAME);

  const propsRef = useValueAsRef({
    onClick: onClickProp,
  });
  const value = useKeyValueStore((state) => state.value);
  const isDisabled =
    disabled ||
    context.disabled ||
    context.readOnly ||
    value.length <= context.minItems;

  const onClick = React.useCallback(
    (event: React.MouseEvent<RemoveElement>) => {
      propsRef.current.onClick?.(event);
      if (isDisabled) return;

      const state = store.state;
      if (state.value.length <= context.minItems) return;

      const itemToRemove = state.value.find((item) => item.id === itemData.id);
      if (!itemToRemove) return;

      const newValue = state.value.filter((item) => item.id !== itemData.id);

      store.setValue(newValue);
      updateItemErrors(
        itemData.id,
        newValue,
        state.errors,
        context,
        store.setErrors,
      );

      context.onRemove?.(itemToRemove);
    },
    [store, context, itemData.id, isDisabled, propsRef],
  );

  return (
    <Button
      type="button"
      aria-label={children ? undefined : "Remove"}
      data-slot="key-value-remove"
      variant="outline"
      size="icon"
      disabled={isDisabled}
      {...props}
      onClick={onClick}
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

function KeyValueAdd({
  onClick: onClickProp,
  disabled,
  children,
  ...props
}: React.ComponentProps<typeof Button>) {
  const context = useKeyValueContext(ADD_NAME);
  const store = useStoreContext(ADD_NAME);

  const propsRef = useValueAsRef({
    onClick: onClickProp,
  });
  const value = useKeyValueStore((state) => state.value);
  const isDisabled =
    disabled ||
    context.disabled ||
    context.readOnly ||
    (context.maxItems !== undefined && value.length >= context.maxItems);

  const onClick = React.useCallback(
    (event: React.MouseEvent<AddElement>) => {
      propsRef.current.onClick?.(event);
      if (isDisabled) return;

      const state = store.state;
      if (
        context.maxItems !== undefined &&
        state.value.length >= context.maxItems
      ) {
        return;
      }

      const newItem: ItemData = {
        id: crypto.randomUUID(),
        key: "",
        value: "",
      };

      const newValue = [...state.value, newItem];
      store.setValue(newValue);
      store.setFocusedId(newItem.id);

      context.onAdd?.(newItem);
    },
    [store, context, isDisabled, propsRef],
  );

  return (
    <Button
      type="button"
      data-slot="key-value-add"
      variant="outline"
      disabled={isDisabled}
      {...props}
      onClick={onClick}
    >
      {children ?? (
        <>
          <IconPlaceholder
            lucide="PlusIcon"
            tabler="IconPlus"
            hugeicons="PlusSignIcon"
            phosphor="PlusIcon"
            remixicon="RiAddLine"
          />
          Add
        </>
      )}
    </Button>
  );
}

interface KeyValueErrorProps extends DivProps {
  field: Field;
}

function KeyValueError({
  field,
  asChild,
  className,
  ...props
}: KeyValueErrorProps) {
  const context = useKeyValueContext(ERROR_NAME);
  const itemData = useKeyValueItemContext(ERROR_NAME);

  const errors = useKeyValueStore((state) => state.errors);
  const error = errors[itemData.id]?.[field];

  if (!error) return null;

  const ErrorPrimitive = asChild ? SlotPrimitive.Slot : "span";

  return (
    <ErrorPrimitive
      id={getErrorId(context.rootId, itemData.id, field)}
      role="alert"
      {...props}
      className={cn("cn-key-value-error", className)}
    >
      {error}
    </ErrorPrimitive>
  );
}

export {
  type ItemData as KeyValueItemData,
  KeyValue,
  KeyValueAdd,
  KeyValueError,
  KeyValueItem,
  KeyValueKeyInput,
  KeyValueList,
  type KeyValueProps,
  KeyValueRemove,
  KeyValueValueInput,
  useKeyValueStore,
};
