import type { Direction, RenderProps } from "@/types";

export interface EditableProps extends RenderProps {
  /**
   * The unique identifier for the editable component.
   * @default React.useId()
   */

  id?: string;

  /**
   * The default value for uncontrolled usage.
   * @default ""
   */
  defaultValue?: string;

  /**
   * The controlled value of the editable component.
   */
  value?: string;

  /**
   * Event handler called when the value changes.
   */
  onValueChange?: (value: string) => void;

  /**
   * The default editing state.
   * @default false
   */
  defaultEditing?: boolean;

  /**
   * The controlled editing state.
   */
  editing?: boolean;

  /**
   * Event handler called when the editing state changes.
   */
  onEditingChange?: (editing: boolean) => void;

  /**
   * Event handler called when the `Enter` key is pressed.
   *
   * Can be used to prevent editing the input on `Enter` key press.
   */
  onEnterKeyDown?: (event: KeyboardEvent) => void;

  /**
   * Event handler called when the `Escape` key is pressed.
   *
   * Can be used to prevent resetting the input value on `Escape` key press.
   */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;

  /**
   * Event handler called when editing is cancelled.
   */
  onCancel?: () => void;

  /**
   * Event handler called when editing begins.
   */
  onEdit?: () => void;

  /**
   * Event handler called when a changed value is submitted.
   */
  onSubmit?: (value: string) => void;

  /**
   * The reading direction of the editable component.
   * @default "ltr"
   */
  dir?: Direction;

  /**
   * The maximum number of characters the input accepts.
   */
  maxLength?: number;

  /**
   * The name of the editable for form submission.
   */
  name?: string;

  /**
   * Placeholder text shown when value is empty.
   */
  placeholder?: string;

  /**
   * The trigger mode for entering edit mode.
   *
   * - `click`: Clicking the editable component will enter edit mode.
   * - `dblclick`: Double-clicking the editable component will enter edit mode.
   * - `focus`: Focusing the editable component will enter edit mode.
   *
   * @default "click"
   */
  triggerMode?: "click" | "dblclick" | "focus";

  /**
   * Whether the input should automatically resize based on content.
   * @default false
   */
  autosize?: boolean;

  /**
   * Whether the editable component is disabled.
   * @default false
   */
  disabled?: boolean;

  /**
   * Whether the editable component is read-only.
   * @default false
   */
  readOnly?: boolean;

  /**
   * Whether the editable component is required.
   * @default false
   */
  required?: boolean;

  /**
   * Whether the editable component is in an invalid state.
   * @default false
   */
  invalid?: boolean;
}

export interface EditableLabelProps extends RenderProps {}

export interface EditableAreaProps extends RenderProps {}

export interface EditablePreviewProps extends RenderProps {}

export interface EditableInputProps extends RenderProps {}

export interface EditableTriggerProps extends RenderProps {
  /**
   * Whether to force mount the trigger.
   * @default false
   */
  forceMount?: boolean;
}

export interface EditableToolbarProps extends RenderProps {
  /**
   * The orientation of the toolbar.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical";
}

export interface EditableSubmitProps extends RenderProps {}

export interface EditableCancelProps extends RenderProps {}
