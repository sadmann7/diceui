import {
  createContext,
  DATA_ITEM_ATTR,
  type Direction,
  Primitive,
  useComposedRefs,
  useControllableState,
  useDirection,
  useFormControl,
  useId,
  useItemCollection,
  VisuallyHiddenInput,
} from "@diceui/shared";
import * as React from "react";

import type { TagsInputInput } from "./tags-input-input";

type InputValue = string;

const ROOT_NAME = "TagsInputRoot";

type CollectionElement = React.ElementRef<typeof Primitive.div>;
type InputElement = React.ElementRef<typeof TagsInputInput>;

interface TagsInputContextValue<T = InputValue> {
  value: T[];
  onValueChange: (value: T[]) => void;
  onItemAdd: (textValue: string, options?: { viaPaste?: boolean }) => boolean;
  onItemRemove: (index: number) => void;
  onItemUpdate: (index: number, newTextValue: string) => void;
  onInputKeydown: (event: React.KeyboardEvent) => void;
  highlightedIndex: number | null;
  setHighlightedIndex: (index: number | null) => void;
  editingIndex: number | null;
  setEditingIndex: (index: number | null) => void;
  displayValue: (value: T) => string;
  onItemLeave: () => void;
  inputRef: React.RefObject<InputElement | null>;
  addOnPaste: boolean;
  addOnTab: boolean;
  delimiter: string;
  disabled: boolean;
  editable: boolean;
  isInvalidInput: boolean;
  loop: boolean;
  readOnly: boolean;
  blurBehavior: "add" | "clear" | undefined;
  max: number;
  dir: Direction;
  id: string;
  inputId: string;
  labelId: string;
}

const [TagsInputProvider, useTagsInput] =
  createContext<TagsInputContextValue>(ROOT_NAME);

interface TagsInputRootProps<T = InputValue> extends Omit<
  React.ComponentPropsWithoutRef<typeof Primitive.div>,
  "value" | "defaultValue" | "onValueChange" | "onInvalid" | "children"
> {
  /** Controlled array of tag values. */
  value?: T[];

  /** Initial array of tag values when uncontrolled. */
  defaultValue?: T[];

  /** Callback function to handle changes in the tag values. */
  onValueChange?: (value: T[]) => void;

  /** Callback function to validate tags before they're added. */
  onValidate?: (value: T) => boolean;

  /** Callback function to handle invalid input. */
  onInvalid?: (value: T) => void;

  /** Function to convert a tag value to its display string representation. */
  displayValue?: (value: T) => string;

  /**
   * Enable adding tags by pasting text, which will be split by the delimiter.
   * @default false
   */
  addOnPaste?: boolean;

  /**
   * Enable adding tags when Tab key is pressed.
   * @default false
   */
  addOnTab?: boolean;

  /**
   * Disables the entire tags input.
   * @default false
   */
  disabled?: boolean;

  /**
   * Allow editing of existing tags.
   * @default false
   */
  editable?: boolean;

  /**
   * Enable wrapping focus from last to first tag and vice versa.
   * @default false
   */
  loop?: boolean;

  /** Whether blurring the input adds its value as a tag or clears it, unless the input's `onBlur` calls `preventDefault()`. */
  blurBehavior?: "add" | "clear";

  /**
   * Character used to split pasted text into multiple tags.
   * @default ","
   */
  delimiter?: string;

  /**
   * Maximum number of tags allowed.
   * @default Number.POSITIVE_INFINITY
   */
  max?: number;

  /**
   * Whether the field is required in a form context.
   * @default false
   */
  required?: boolean;

  /**
   * Whether the tags input is read-only.
   * @default false
   */
  readOnly?: boolean;

  /** The content of the tags input, or a function that receives the current value. */
  children?:
    | React.ReactNode
    | ((context: { value: InputValue[] }) => React.ReactNode);

  /**
   * The reading direction of the tags input.
   * @default "ltr"
   */
  dir?: Direction;

  /** Name of the form field when used in a form. */
  name?: string;

  /** Unique identifier for the tags input. */
  id?: string;
}

const TagsInputRoot = React.forwardRef<CollectionElement, TagsInputRootProps>(
  (props, ref) => {
    const {
      value: valueProp,
      defaultValue,
      onValueChange,
      onValidate,
      onInvalid,
      displayValue = (value: InputValue) => value,
      addOnPaste = false,
      addOnTab = false,
      disabled = false,
      editable = false,
      loop = false,
      blurBehavior,
      delimiter = ",",
      max = Number.POSITIVE_INFINITY,
      readOnly = false,
      required = false,
      name,
      children,
      dir: dirProp,
      id: idProp,
      onClick: onClickProp,
      onMouseDown: onMouseDownProp,
      onBlur: onBlurProp,
      ...rootProps
    } = props;

    const [value = [], setValue] = useControllableState({
      prop: valueProp,
      defaultProp: defaultValue,
      onChange: onValueChange,
    });
    const [highlightedIndex, setHighlightedIndex] = React.useState<
      number | null
    >(null);
    const [editingIndex, setEditingIndex] = React.useState<number | null>(null);
    const [isInvalidInput, setIsInvalidInput] = React.useState(false);
    const collectionRef = React.useRef<CollectionElement>(null);
    const inputRef = React.useRef<InputElement>(null);

    const id = useId(idProp);
    const inputId = useId();
    const labelId = useId();

    const dir = useDirection(dirProp);
    const { getItems, getEnabledItems } = useItemCollection<CollectionElement>({
      ref: collectionRef,
    });
    const { isFormControl, trigger, onTriggerChange } =
      useFormControl<CollectionElement>();
    const composedRef = useComposedRefs(ref, collectionRef, (node) =>
      onTriggerChange(node),
    );

    const onItemAdd = React.useCallback(
      (textValue: string, options?: { viaPaste?: boolean }) => {
        if (disabled || readOnly) return false;

        if (addOnPaste && options?.viaPaste) {
          const splitValues = textValue
            .split(delimiter)
            .map((v) => v.trim())
            .filter(Boolean);

          const newValues = [
            ...new Set(splitValues.filter((v) => !value.includes(v))),
          ];

          const validValues = newValues.filter(
            (v) => !onValidate || onValidate(v),
          );

          if (value.length + validValues.length > max && max > 0) {
            onInvalid?.(textValue);
            return false;
          }

          for (const v of splitValues) {
            if (value.includes(v)) {
              onInvalid?.(v);
            }
          }

          if (validValues.length === 0) return false;

          setValue([...value, ...validValues]);
          return true;
        }

        const trimmedValue = textValue.trim();

        if (!trimmedValue) return true;

        if (value.length >= max && max > 0) {
          onInvalid?.(textValue);
          return false;
        }

        if (onValidate && !onValidate(trimmedValue)) {
          setIsInvalidInput(true);
          onInvalid?.(trimmedValue);
          return false;
        }

        const exists = value.some((v) => {
          const valueToCompare = v;
          return valueToCompare === trimmedValue;
        });

        if (exists) {
          setIsInvalidInput(true);
          onInvalid?.(trimmedValue);
          return true;
        }

        const newValue = trimmedValue;
        const newValues = [...value, newValue];
        setValue(newValues);
        setHighlightedIndex(null);
        setEditingIndex(null);
        setIsInvalidInput(false);
        return true;
      },
      [
        value,
        max,
        addOnPaste,
        delimiter,
        setValue,
        onInvalid,
        onValidate,
        disabled,
        readOnly,
      ],
    );

    const onItemUpdate = React.useCallback(
      (index: number, newTextValue: string) => {
        if (disabled || readOnly) return;

        if (index !== -1) {
          const trimmedValue = newTextValue.trim();

          const exists = value.some((v, i) => {
            if (i === index) return false;
            const valueToCompare = v;
            return valueToCompare === trimmedValue;
          });

          if (exists) {
            setIsInvalidInput(true);
            onInvalid?.(trimmedValue);
            return;
          }

          if (trimmedValue && onValidate && !onValidate(trimmedValue)) {
            setIsInvalidInput(true);
            onInvalid?.(trimmedValue);
            return;
          }

          const newValues = [...value];
          if (trimmedValue) newValues[index] = trimmedValue;
          else newValues.splice(index, 1);

          setValue(newValues);
          setHighlightedIndex(trimmedValue ? index : null);
          setEditingIndex(null);
          setIsInvalidInput(false);

          requestAnimationFrame(() => inputRef.current?.focus());
        }
      },
      [value, setValue, onInvalid, onValidate, disabled, readOnly],
    );

    const onItemRemove = React.useCallback(
      (index: number) => {
        if (disabled || readOnly) return;

        if (index !== -1) {
          const newValues = [...value];
          newValues.splice(index, 1);
          setValue(newValues);
          setHighlightedIndex(null);
          setEditingIndex(null);
          inputRef.current?.focus();
        }
      },
      [value, setValue, disabled, readOnly],
    );

    const onItemLeave = React.useCallback(() => {
      setHighlightedIndex(null);
      setEditingIndex(null);
      inputRef.current?.focus();
    }, []);

    const onInputKeydown = React.useCallback(
      (event: React.KeyboardEvent) => {
        const target = event.target;
        if (!(target instanceof HTMLInputElement)) return;

        const isArrowLeft =
          (event.key === "ArrowLeft" && dir === "ltr") ||
          (event.key === "ArrowRight" && dir === "rtl");
        const isArrowRight =
          (event.key === "ArrowRight" && dir === "ltr") ||
          (event.key === "ArrowLeft" && dir === "rtl");

        if (target.value && target.selectionStart !== 0) {
          setHighlightedIndex(null);
          setEditingIndex(null);
          return;
        }

        function findNextEnabledIndex(
          currentIndex: number | null,
          direction: "next" | "prev",
        ): number | null {
          const collectionElement = collectionRef.current;
          if (!collectionElement) return null;

          const items = getItems();
          const enabledIndices = getEnabledItems().map((item) =>
            items.indexOf(item),
          );

          if (enabledIndices.length === 0) return null;

          if (currentIndex === null) {
            return direction === "prev"
              ? (enabledIndices[enabledIndices.length - 1] ?? null)
              : (enabledIndices[0] ?? null);
          }

          const currentEnabledIndex = enabledIndices.indexOf(currentIndex);
          if (direction === "next") {
            return currentEnabledIndex >= enabledIndices.length - 1
              ? loop
                ? (enabledIndices[0] ?? null)
                : null
              : (enabledIndices[currentEnabledIndex + 1] ?? null);
          }

          return currentEnabledIndex <= 0
            ? loop
              ? (enabledIndices[enabledIndices.length - 1] ?? null)
              : null
            : (enabledIndices[currentEnabledIndex - 1] ?? null);
        }

        switch (event.key) {
          case "Delete":
          case "Backspace": {
            if (target.selectionStart !== 0 || target.selectionEnd !== 0) break;

            if (highlightedIndex !== null) {
              const newIndex = findNextEnabledIndex(highlightedIndex, "prev");
              onItemRemove(highlightedIndex);
              if (newIndex !== null && newIndex !== highlightedIndex) {
                setHighlightedIndex(
                  newIndex > highlightedIndex ? newIndex - 1 : newIndex,
                );
              }
              event.preventDefault();
            } else if (event.key === "Backspace" && value.length > 0) {
              const lastIndex = findNextEnabledIndex(null, "prev");
              setHighlightedIndex(lastIndex);
              event.preventDefault();
            }
            break;
          }
          case "Enter": {
            if (highlightedIndex !== null && editable && !disabled) {
              setEditingIndex(highlightedIndex);
              event.preventDefault();
              return;
            }
            break;
          }
          case "ArrowLeft":
          case "ArrowRight": {
            if (
              target.selectionStart === 0 &&
              isArrowLeft &&
              highlightedIndex === null &&
              value.length > 0
            ) {
              const lastIndex = findNextEnabledIndex(null, "prev");
              setHighlightedIndex(lastIndex);
              event.preventDefault();
            } else if (highlightedIndex !== null) {
              const nextIndex = findNextEnabledIndex(
                highlightedIndex,
                isArrowLeft ? "prev" : "next",
              );
              if (nextIndex !== null) {
                setHighlightedIndex(nextIndex);
                event.preventDefault();
              } else if (isArrowRight) {
                setHighlightedIndex(null);
                requestAnimationFrame(() => target.setSelectionRange(0, 0));
              }
            }
            break;
          }
          case "Home": {
            if (highlightedIndex !== null) {
              const firstIndex = findNextEnabledIndex(null, "next");
              setHighlightedIndex(firstIndex);
              event.preventDefault();
            }
            break;
          }
          case "End": {
            if (highlightedIndex !== null) {
              const lastIndex = findNextEnabledIndex(null, "prev");
              setHighlightedIndex(lastIndex);
              event.preventDefault();
            }
            break;
          }
          case "Escape": {
            if (highlightedIndex !== null) setHighlightedIndex(null);
            if (editingIndex !== null) setEditingIndex(null);
            requestAnimationFrame(() => target.setSelectionRange(0, 0));
            break;
          }
        }
      },
      [
        dir,
        editingIndex,
        highlightedIndex,
        value,
        onItemRemove,
        getItems,
        getEnabledItems,
        editable,
        disabled,
        loop,
      ],
    );

    const getIsClickedInEmptyRoot = React.useCallback((target: Element) => {
      return (
        collectionRef.current?.contains(target) &&
        !target.hasAttribute(DATA_ITEM_ATTR) &&
        target.tagName !== "INPUT"
      );
    }, []);

    const onClick = React.useCallback(
      (event: React.MouseEvent<CollectionElement>) => {
        onClickProp?.(event);
        if (event.defaultPrevented) return;

        const target = event.target;
        if (!(target instanceof Element)) return;

        if (
          getIsClickedInEmptyRoot(target) &&
          document.activeElement !== inputRef.current
        ) {
          event.currentTarget.focus();
          inputRef.current?.focus();
        }
      },
      [onClickProp, getIsClickedInEmptyRoot],
    );

    const onMouseDown = React.useCallback(
      (event: React.MouseEvent<CollectionElement>) => {
        onMouseDownProp?.(event);
        if (event.defaultPrevented) return;

        const target = event.target;
        if (!(target instanceof Element)) return;

        if (
          getIsClickedInEmptyRoot(target) ||
          (target.hasAttribute(DATA_ITEM_ATTR) &&
            target.getAttribute("draggable") !== "true" &&
            document.activeElement === inputRef.current)
        ) {
          // Keeps the root from stealing focus from the input.
          event.preventDefault();
        }
      },
      [onMouseDownProp, getIsClickedInEmptyRoot],
    );

    const onBlur = React.useCallback(
      (event: React.FocusEvent<CollectionElement>) => {
        onBlurProp?.(event);
        if (event.defaultPrevented) return;

        if (
          event.relatedTarget !== inputRef.current &&
          !collectionRef.current?.contains(event.relatedTarget)
        ) {
          requestAnimationFrame(() => setHighlightedIndex(null));
        }
      },
      [onBlurProp],
    );

    return (
      <TagsInputProvider
        value={value}
        onValueChange={setValue}
        onItemAdd={onItemAdd}
        onItemRemove={onItemRemove}
        onItemUpdate={onItemUpdate}
        onInputKeydown={onInputKeydown}
        highlightedIndex={highlightedIndex}
        setHighlightedIndex={setHighlightedIndex}
        editingIndex={editingIndex}
        setEditingIndex={setEditingIndex}
        displayValue={displayValue}
        onItemLeave={onItemLeave}
        inputRef={inputRef}
        isInvalidInput={isInvalidInput}
        addOnPaste={addOnPaste}
        addOnTab={addOnTab}
        disabled={disabled}
        editable={editable}
        loop={loop}
        readOnly={readOnly}
        blurBehavior={blurBehavior}
        delimiter={delimiter}
        max={max}
        dir={dir}
        id={id}
        inputId={inputId}
        labelId={labelId}
      >
        <Primitive.div
          id={id}
          data-disabled={disabled ? "" : undefined}
          data-invalid={isInvalidInput ? "" : undefined}
          data-readonly={readOnly ? "" : undefined}
          dir={dir}
          {...rootProps}
          ref={composedRef}
          onClick={onClick}
          onMouseDown={onMouseDown}
          onBlur={onBlur}
        >
          {typeof children === "function" ? children({ value }) : children}
          {isFormControl && name && (
            <VisuallyHiddenInput
              type="hidden"
              control={trigger}
              name={name}
              value={value}
              disabled={disabled}
              required={required}
            />
          )}
        </Primitive.div>
      </TagsInputProvider>
    );
  },
);

TagsInputRoot.displayName = ROOT_NAME;

const Root = TagsInputRoot;

export type { InputValue, TagsInputRootProps };
export { Root, TagsInputRoot, useTagsInput };
