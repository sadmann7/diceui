import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as BaseDialog from "@/registry/bases/base/ui/dialog";
import * as BaseEditable from "@/registry/bases/base/ui/editable";
import * as RadixDialog from "@/registry/bases/radix/ui/dialog";
import {
  Editable,
  EditableArea,
  EditableCancel,
  EditableInput,
  EditableLabel,
  EditablePreview,
  EditableSubmit,
  EditableToolbar,
  EditableTrigger,
} from "@/registry/bases/radix/ui/editable";

class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

global.ResizeObserver = ResizeObserver;

global.requestAnimationFrame = (fn) => setTimeout(fn, 0);

Element.prototype.setPointerCapture = vi.fn();
Element.prototype.releasePointerCapture = vi.fn();
Element.prototype.hasPointerCapture = vi.fn();

Element.prototype.scrollIntoView = vi.fn();

describe("Editable", () => {
  function renderEditable(
    props: Partial<React.ComponentProps<typeof Editable>> = {},
  ) {
    return render(
      <Editable {...props}>
        <EditableLabel>Title</EditableLabel>
        <EditableArea>
          <EditablePreview />
          <EditableInput />
          <EditableToolbar>
            <EditableCancel data-testid="cancel">Cancel</EditableCancel>
            <EditableSubmit data-testid="submit">Save</EditableSubmit>
          </EditableToolbar>
        </EditableArea>
      </Editable>,
    );
  }

  test("renders without crashing", () => {
    renderEditable();
    expect(screen.getByText("Title")).toBeInTheDocument();
  });

  test("handles controlled state", async () => {
    const onValueChange = vi.fn();
    const onEditingChange = vi.fn();
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    const onEdit = vi.fn();

    renderEditable({
      defaultValue: "Initial Value",
      onValueChange,
      onEditingChange,
      onSubmit,
      onCancel,
      onEdit,
    });

    const preview = screen.getByRole("button");
    expect(preview).toHaveTextContent("Initial Value");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();

    await waitFor(() => {
      fireEvent.click(preview);
    });

    expect(onEdit).toHaveBeenCalled();
    expect(onEditingChange).toHaveBeenCalledWith(true);

    const input = screen.getByRole("textbox");
    expect(input).toBeInTheDocument();
    expect(input).toHaveValue("Initial Value");
    expect(preview).not.toBeInTheDocument();

    fireEvent.change(input, { target: { value: "New Value" } });
    expect(onValueChange).toHaveBeenCalledWith("New Value");

    const submitButton = screen.getByTestId("submit");
    fireEvent.click(submitButton);

    expect(onSubmit).toHaveBeenCalledWith("New Value");
    expect(onEditingChange).toHaveBeenCalledWith(false);

    await waitFor(() => {
      expect(screen.getByRole("button")).toBeInTheDocument();
      expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    });
  });

  test("handles cancellation", async () => {
    const onValueChange = vi.fn();
    const onCancel = vi.fn();

    renderEditable({
      defaultValue: "Initial Value",
      onValueChange,
      onCancel,
    });

    const preview = screen.getByRole("button");
    fireEvent.click(preview);

    const input = screen.getByRole("textbox");

    fireEvent.change(input, { target: { value: "Changed Value" } });
    expect(onValueChange).toHaveBeenCalledWith("Changed Value");

    const cancelButton = screen.getByTestId("cancel");
    fireEvent.click(cancelButton);

    expect(onCancel).toHaveBeenCalled();

    await waitFor(() => {
      const previewAfterCancel = screen.getByRole("button");
      expect(previewAfterCancel).toBeInTheDocument();
      expect(previewAfterCancel).toHaveTextContent("Initial Value");
      expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    });
  });

  test("handles keyboard navigation", async () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();

    renderEditable({
      defaultValue: "Initial Value",
      onSubmit,
      onCancel,
    });

    const preview = screen.getByRole("button");
    fireEvent.click(preview);

    const input = screen.getByRole("textbox");

    fireEvent.change(input, { target: { value: "New Value" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledWith("New Value");

    await waitFor(() => {
      const previewAfterSubmit = screen.getByRole("button");
      fireEvent.click(previewAfterSubmit);
    });

    const inputAfterReenter = screen.getByRole("textbox");

    fireEvent.keyDown(inputAfterReenter, { key: "Escape" });
    expect(onCancel).toHaveBeenCalled();
  });

  test("handles disabled state", async () => {
    const onEdit = vi.fn();

    renderEditable({
      defaultValue: "Disabled Value",
      disabled: true,
      onEdit,
    });

    const preview = screen.getByRole("button");
    expect(preview).toHaveAttribute("data-disabled", "");

    fireEvent.click(preview);

    expect(onEdit).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  test("handles read-only state", async () => {
    const onValueChange = vi.fn();

    renderEditable({
      defaultValue: "Read Only Value",
      readOnly: true,
      onValueChange,
    });

    expect(
      screen.queryByRole("button", { name: /Read Only Value/i }),
    ).not.toBeInTheDocument();

    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("readonly");

    fireEvent.change(input, { target: { value: "New Value" } });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("handles placeholder", async () => {
    renderEditable({
      placeholder: "Enter a title",
    });

    const preview = screen.getByRole("button");
    expect(preview).toHaveTextContent("Enter a title");
    expect(preview).toHaveAttribute("data-empty", "");
  });

  test("handles maxLength", async () => {
    renderEditable({
      maxLength: 10,
    });

    const preview = screen.getByRole("button");
    fireEvent.click(preview);

    // JSDOM doesn't apply maxLength, so only the render is checked.
    const input = screen.getByRole("textbox");
    expect(input).toBeInTheDocument();
  });

  test("handles autosize", async () => {
    renderEditable({
      defaultValue: "Autosize Text",
      autosize: true,
    });

    const preview = screen.getByRole("button");
    fireEvent.click(preview);

    const input = screen.getByRole("textbox");

    fireEvent.change(input, {
      target: { value: "Longer text to trigger autosize" },
    });

    expect(input).toHaveClass("w-auto");
  });

  test("handles different trigger modes", async () => {
    const onEdit = vi.fn();

    renderEditable({
      triggerMode: "dblclick",
      onEdit,
    });

    const preview = screen.getByRole("button");

    fireEvent.click(preview);
    expect(onEdit).not.toHaveBeenCalled();

    fireEvent.doubleClick(preview);
    expect(onEdit).toHaveBeenCalled();

    cleanup();
    onEdit.mockReset();

    renderEditable({
      triggerMode: "focus",
      onEdit,
    });

    const focusPreview = screen.getByRole("button");

    fireEvent.focus(focusPreview);
    expect(onEdit).toHaveBeenCalled();
  });

  test("handles external trigger", async () => {
    const onEdit = vi.fn();

    render(
      <Editable onEdit={onEdit}>
        <EditableLabel>Title</EditableLabel>
        <EditableArea>
          <EditablePreview />
          <EditableInput />
        </EditableArea>
        <EditableTrigger data-testid="external-trigger">Edit</EditableTrigger>
      </Editable>,
    );

    const externalTrigger = screen.getByTestId("external-trigger");
    fireEvent.click(externalTrigger);

    expect(onEdit).toHaveBeenCalled();
  });

  test("supports RTL direction", async () => {
    renderEditable({
      dir: "rtl",
    });

    const preview = screen.getByRole("button");
    fireEvent.click(preview);

    const area = screen.getByRole("group");
    const input = screen.getByRole("textbox");

    expect(area).toHaveAttribute("dir", "rtl");
    expect(input).toHaveAttribute("dir", "rtl");
  });

  test("handles form integration", async () => {
    const onSubmit = vi.fn();

    render(
      <form
        data-testid="test-form"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(e);
        }}
      >
        <Editable name="title" defaultValue="Form Value">
          <EditableLabel>Form Title</EditableLabel>
          <EditableArea>
            <EditablePreview />
            <EditableInput />
          </EditableArea>
        </Editable>
        <button type="submit" data-testid="form-submit">
          Submit Form
        </button>
      </form>,
    );

    const formSubmitButton = screen.getByTestId("form-submit");
    fireEvent.click(formSubmitButton);

    expect(onSubmit).toHaveBeenCalled();

    // The hidden input value isn't readable here, so only the submission is checked.
  });

  test("handles invalid state", async () => {
    renderEditable({
      invalid: true,
    });

    const label = screen.getByText("Title");
    expect(label).toHaveAttribute("data-invalid", "");

    const preview = screen.getByRole("button");
    fireEvent.click(preview);

    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  test("handles required state", async () => {
    renderEditable({
      required: true,
    });

    const label = screen.getByText("Title");
    expect(label).toHaveAttribute("data-required", "");

    const preview = screen.getByRole("button");
    fireEvent.click(preview);

    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("required");
  });

  test("handles blur submission", async () => {
    const onSubmit = vi.fn();

    renderEditable({
      defaultValue: "Initial Value",
      onSubmit,
    });

    const preview = screen.getByRole("button");
    fireEvent.click(preview);

    const input = screen.getByRole("textbox");

    fireEvent.change(input, { target: { value: "New Value" } });

    fireEvent.blur(input);

    expect(onSubmit).toHaveBeenCalledWith("New Value");
  });

  test("handles escape key down callback", async () => {
    const onEscapeKeyDown = vi.fn();
    const onCancel = vi.fn();

    renderEditable({
      onEscapeKeyDown,
      onCancel,
    });

    const preview = screen.getByRole("button");
    fireEvent.click(preview);

    const input = screen.getByRole("textbox");

    fireEvent.keyDown(input, { key: "Escape" });

    expect(onEscapeKeyDown).toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
  });
});

describe.each([
  {
    base: "radix",
    Editable: {
      Editable,
      EditableArea,
      EditableInput,
      EditablePreview,
      EditableSubmit,
      EditableToolbar,
    },
  },
  { base: "base", Editable: BaseEditable },
])("Editable ($base) submit", ({ Editable: Parts }) => {
  type ExitMethod = "blur" | "enter" | "submit";

  function renderEditable(
    props: Partial<React.ComponentProps<typeof Parts.Editable>> = {},
  ) {
    return render(
      <Parts.Editable defaultValue="Initial Value" {...props}>
        <Parts.EditableArea>
          <Parts.EditablePreview />
          <Parts.EditableInput />
          <Parts.EditableToolbar>
            <Parts.EditableSubmit data-testid="submit">
              Save
            </Parts.EditableSubmit>
          </Parts.EditableToolbar>
        </Parts.EditableArea>
      </Parts.Editable>,
    );
  }

  function exit(method: ExitMethod) {
    const input = screen.getByRole("textbox");
    if (method === "blur") fireEvent.blur(input);
    if (method === "enter") fireEvent.keyDown(input, { key: "Enter" });
    if (method === "submit") fireEvent.click(screen.getByTestId("submit"));
  }

  const methods: ExitMethod[] = ["blur", "enter", "submit"];

  test.each(methods)(
    "skips submit on %s when the value is unchanged",
    (method) => {
      const onSubmit = vi.fn();
      const onEditingChange = vi.fn();
      renderEditable({ onSubmit, onEditingChange });

      fireEvent.click(screen.getByRole("button"));
      exit(method);

      expect(onSubmit).not.toHaveBeenCalled();
      expect(onEditingChange).toHaveBeenLastCalledWith(false);
      expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
      expect(screen.getByRole("button")).toHaveTextContent("Initial Value");
    },
  );

  test.each(methods)("submits on %s when the value changed", (method) => {
    const onSubmit = vi.fn();
    renderEditable({ onSubmit });

    fireEvent.click(screen.getByRole("button"));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "New Value" },
    });
    exit(method);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith("New Value");
    expect(screen.getByRole("button")).toHaveTextContent("New Value");
  });

  test.each(methods)(
    "skips submit on %s after restoring the original value",
    (method) => {
      const onSubmit = vi.fn();
      renderEditable({ onSubmit });

      fireEvent.click(screen.getByRole("button"));
      const input = screen.getByRole("textbox");
      fireEvent.change(input, { target: { value: "Changed" } });
      fireEvent.change(input, { target: { value: "Initial Value" } });
      exit(method);

      expect(onSubmit).not.toHaveBeenCalled();
      expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    },
  );

  test("compares against the value when each edit starts", () => {
    const onSubmit = vi.fn();
    renderEditable({ onSubmit });

    fireEvent.click(screen.getByRole("button"));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "New Value" },
    });
    exit("enter");

    fireEvent.click(screen.getByRole("button"));
    exit("enter");

    fireEvent.click(screen.getByRole("button"));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Initial Value" },
    });
    exit("enter");

    expect(onSubmit.mock.calls).toEqual([["New Value"], ["Initial Value"]]);
  });

  function ControlledEditable({
    onSubmit,
    defaultEditing,
  }: {
    onSubmit: (value: string) => void;
    defaultEditing?: boolean;
  }) {
    const [value, setValue] = React.useState("Controlled Value");
    return (
      <Parts.Editable
        value={value}
        onValueChange={setValue}
        onSubmit={onSubmit}
        defaultEditing={defaultEditing}
      >
        <Parts.EditableArea>
          <Parts.EditablePreview />
          <Parts.EditableInput />
        </Parts.EditableArea>
      </Parts.Editable>
    );
  }

  test("skips submit for an unchanged controlled value", () => {
    const onSubmit = vi.fn();
    render(<ControlledEditable onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole("button"));
    exit("enter");
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button"));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Edited" },
    });
    exit("enter");
    expect(onSubmit).toHaveBeenCalledWith("Edited");
    expect(screen.getByRole("button")).toHaveTextContent("Edited");
  });

  test("skips submit for a controlled value that starts in edit mode", () => {
    const onSubmit = vi.fn();
    render(<ControlledEditable onSubmit={onSubmit} defaultEditing />);

    exit("blur");

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("button")).toHaveTextContent("Controlled Value");
  });
});

describe.each([
  {
    base: "radix" as const,
    Editable: {
      Editable,
      EditableArea,
      EditableInput,
      EditablePreview,
    },
  },
  { base: "base" as const, Editable: BaseEditable },
])("Editable ($base) preview children", ({ base, Editable: Parts }) => {
  test("renders custom children instead of the value or placeholder", () => {
    render(
      <Parts.Editable defaultValue="Initial Value" placeholder="Placeholder">
        <Parts.EditableArea>
          <Parts.EditablePreview>Custom Preview</Parts.EditablePreview>
          <Parts.EditableInput />
        </Parts.EditableArea>
      </Parts.Editable>,
    );

    const preview = screen.getByRole("button");
    expect(preview).toHaveTextContent("Custom Preview");

    fireEvent.click(preview);
    expect(screen.getByRole("textbox")).toHaveValue("Initial Value");
  });

  test("renders element children and enters edit mode on click", () => {
    render(
      <Parts.Editable defaultValue="Initial Value">
        <Parts.EditableArea>
          <Parts.EditablePreview>
            <span data-testid="custom-child">Formatted: Initial Value</span>
          </Parts.EditablePreview>
          <Parts.EditableInput />
        </Parts.EditableArea>
      </Parts.Editable>,
    );

    const child = screen.getByTestId("custom-child");
    expect(child).toHaveTextContent("Formatted: Initial Value");

    fireEvent.click(child);
    expect(screen.getByRole("textbox")).toHaveValue("Initial Value");
  });

  test("renders falsy non-nullish children", () => {
    const { rerender } = render(
      <Parts.Editable defaultValue="Initial Value" placeholder="Placeholder">
        <Parts.EditableArea>
          <Parts.EditablePreview>{0}</Parts.EditablePreview>
          <Parts.EditableInput />
        </Parts.EditableArea>
      </Parts.Editable>,
    );

    expect(screen.getByRole("button")).toHaveTextContent("0");

    rerender(
      <Parts.Editable defaultValue="Initial Value" placeholder="Placeholder">
        <Parts.EditableArea>
          <Parts.EditablePreview>{""}</Parts.EditablePreview>
          <Parts.EditableInput />
        </Parts.EditableArea>
      </Parts.Editable>,
    );

    expect(screen.getByRole("button").textContent).toBe("");

    rerender(
      <Parts.Editable defaultValue="Initial Value" placeholder="Placeholder">
        <Parts.EditableArea>
          <Parts.EditablePreview>{false}</Parts.EditablePreview>
          <Parts.EditableInput />
        </Parts.EditableArea>
      </Parts.Editable>,
    );

    expect(screen.getByRole("button").textContent).toBe("");
  });

  test("falls back to value or placeholder when children is nullish", () => {
    render(
      <Parts.Editable defaultValue="Initial Value" placeholder="Placeholder">
        <Parts.EditableArea>
          <Parts.EditablePreview>{undefined}</Parts.EditablePreview>
          <Parts.EditableInput />
        </Parts.EditableArea>
      </Parts.Editable>,
    );

    expect(screen.getByRole("button")).toHaveTextContent("Initial Value");

    cleanup();

    render(
      <Parts.Editable defaultValue="" placeholder="Placeholder">
        <Parts.EditableArea>
          <Parts.EditablePreview>{null}</Parts.EditablePreview>
          <Parts.EditableInput />
        </Parts.EditableArea>
      </Parts.Editable>,
    );

    expect(screen.getByRole("button")).toHaveTextContent("Placeholder");
  });

  test("composes the preview element with default and custom children", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      const { rerender } = render(
        <Parts.Editable defaultValue="Initial Value">
          <Parts.EditableArea>
            {base === "radix" ? (
              <EditablePreview asChild>
                <span data-testid="composed" />
              </EditablePreview>
            ) : (
              <BaseEditable.EditablePreview
                render={<span data-testid="composed" />}
              />
            )}
            <Parts.EditableInput />
          </Parts.EditableArea>
        </Parts.Editable>,
      );

      const defaultComposed = screen.getByTestId("composed");
      expect(defaultComposed.tagName).toBe("SPAN");
      expect(defaultComposed).toHaveAttribute("role", "button");
      expect(defaultComposed).toHaveTextContent("Initial Value");

      rerender(
        <Parts.Editable defaultValue="Initial Value">
          <Parts.EditableArea>
            {base === "radix" ? (
              <EditablePreview asChild>
                <span data-testid="composed">
                  <b>Bold</b>
                  <i>Italic</i>
                </span>
              </EditablePreview>
            ) : (
              <BaseEditable.EditablePreview
                render={
                  <span data-testid="composed">
                    <b>Bold</b>
                    <i>Italic</i>
                  </span>
                }
              />
            )}
            <Parts.EditableInput />
          </Parts.EditableArea>
        </Parts.Editable>,
      );

      const customComposed = screen.getByTestId("composed");
      expect(customComposed.tagName).toBe("SPAN");
      expect(customComposed).toHaveTextContent("BoldItalic");
      expect(errorSpy).not.toHaveBeenCalled();

      fireEvent.click(customComposed);
      expect(screen.getByRole("textbox")).toHaveValue("Initial Value");
    } finally {
      errorSpy.mockRestore();
    }
  });
});

describe.each([
  {
    base: "radix" as const,
    Editable: {
      Editable,
      EditableArea,
      EditableCancel,
      EditableInput,
      EditableLabel,
      EditablePreview,
      EditableSubmit,
      EditableToolbar,
      EditableTrigger,
    },
    Dialog: RadixDialog,
  },
  {
    base: "base" as const,
    Editable: BaseEditable,
    Dialog: BaseDialog,
  },
])("Editable ($base) in dialog", ({ Editable: Parts, Dialog: DialogParts }) => {
  afterEach(() => {
    cleanup();
  });

  function renderInDialog(
    props: Partial<React.ComponentProps<typeof Parts.Editable>> = {},
    dialogProps: {
      defaultOpen?: boolean;
      onOpenChange?: (open: boolean) => void;
    } = {},
  ) {
    return render(
      <DialogParts.Dialog
        defaultOpen={dialogProps.defaultOpen ?? true}
        onOpenChange={dialogProps.onOpenChange}
      >
        <DialogParts.DialogContent>
          <DialogParts.DialogHeader>
            <DialogParts.DialogTitle>Edit profile</DialogParts.DialogTitle>
            <DialogParts.DialogDescription>
              Update your profile name.
            </DialogParts.DialogDescription>
          </DialogParts.DialogHeader>
          <Parts.Editable defaultValue="Rodney Mullen" {...props}>
            <Parts.EditableLabel>Display name</Parts.EditableLabel>
            <Parts.EditableArea>
              <Parts.EditablePreview />
              <Parts.EditableInput />
            </Parts.EditableArea>
            <Parts.EditableTrigger data-testid="dialog-edit-trigger">
              Edit
            </Parts.EditableTrigger>
            <Parts.EditableToolbar>
              <Parts.EditableSubmit data-testid="dialog-save">
                Save
              </Parts.EditableSubmit>
              <Parts.EditableCancel data-testid="dialog-cancel">
                Cancel
              </Parts.EditableCancel>
            </Parts.EditableToolbar>
          </Parts.Editable>
          <button type="button" data-testid="dialog-other-button">
            Other action
          </button>
        </DialogParts.DialogContent>
      </DialogParts.Dialog>,
    );
  }

  test("enters edit mode, accepts typing, and submits with Enter inside a dialog", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    renderInDialog({ onSubmit });

    const preview = screen.getByRole("button", { name: "Rodney Mullen" });
    await user.click(preview);

    const input = screen.getByRole("textbox");
    expect(input).toHaveFocus();

    await user.clear(input);
    await user.type(input, "Tony Hawk");
    expect(input).toHaveValue("Tony Hawk");

    await user.keyboard("{Enter}");

    expect(onSubmit).toHaveBeenCalledWith("Tony Hawk");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    const updatedPreview = screen.getByRole("button", { name: "Tony Hawk" });
    expect(updatedPreview).toHaveFocus();
  });

  test("cancels editing on first Escape without closing the dialog, then closes dialog on second Escape", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    renderInDialog({ onCancel });

    const preview = screen.getByRole("button", { name: "Rodney Mullen" });
    await user.click(preview);

    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "Unsaved Name");
    expect(input).toHaveValue("Unsaved Name");

    await user.keyboard("{Escape}");

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    const revertedPreview = screen.getByRole("button", {
      name: "Rodney Mullen",
    });
    expect(revertedPreview).toHaveFocus();

    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  test("keeps editing and dialog open when onEscapeKeyDown calls preventDefault", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    renderInDialog({
      onCancel,
      onEscapeKeyDown: (event) => event.preventDefault(),
    });

    await user.click(screen.getByRole("button", { name: "Rodney Mullen" }));
    const input = screen.getByRole("textbox");
    await user.keyboard("{Escape}");

    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(input).toBeInTheDocument();
  });

  test("submits on clicking another control inside the dialog without stealing focus or closing the dialog", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    renderInDialog({ onSubmit });

    await user.click(screen.getByRole("button", { name: "Rodney Mullen" }));
    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "Daewon Song");

    const otherButton = screen.getByTestId("dialog-other-button");
    await user.click(otherButton);

    expect(onSubmit).toHaveBeenCalledWith("Daewon Song");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(otherButton).toHaveFocus();
  });

  test("supports Save and Cancel toolbar buttons inside a dialog", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onCancel = vi.fn();

    renderInDialog({ onSubmit, onCancel });

    await user.click(screen.getByTestId("dialog-edit-trigger"));
    const input = screen.getByRole("textbox");
    expect(input).toHaveFocus();

    await user.clear(input);
    await user.type(input, "Discarded");
    await user.click(screen.getByTestId("dialog-cancel"));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rodney Mullen" })).toHaveFocus();

    await user.click(screen.getByTestId("dialog-edit-trigger"));
    const secondInput = screen.getByRole("textbox");
    await user.clear(secondInput);
    await user.type(secondInput, "Saved Name");
    await user.click(screen.getByTestId("dialog-save"));

    expect(onSubmit).toHaveBeenCalledWith("Saved Name");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Saved Name" })).toHaveFocus();
  });

  test("calls EditableInput onKeyDown on Escape and respects preventDefault", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const onKeyDown = vi.fn((event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Escape") {
        event.preventDefault();
      }
    });

    render(
      <DialogParts.Dialog defaultOpen>
        <DialogParts.DialogContent>
          <DialogParts.DialogHeader>
            <DialogParts.DialogTitle>Edit profile</DialogParts.DialogTitle>
          </DialogParts.DialogHeader>
          <Parts.Editable defaultValue="Rodney Mullen" onCancel={onCancel}>
            <Parts.EditableLabel>Display name</Parts.EditableLabel>
            <Parts.EditableArea>
              <Parts.EditablePreview />
              <Parts.EditableInput onKeyDown={onKeyDown} />
            </Parts.EditableArea>
          </Parts.Editable>
        </DialogParts.DialogContent>
      </DialogParts.Dialog>,
    );

    await user.click(screen.getByRole("button", { name: "Rodney Mullen" }));
    const input = screen.getByRole("textbox");
    await user.keyboard("{Escape}");

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(input).toBeInTheDocument();
  });

  test("does not steal focus later when controlled editing rejects closing", async () => {
    const user = userEvent.setup();

    function ControlledDialog() {
      const [editing, setEditing] = React.useState(true);
      const rejectCloseRef = React.useRef(true);

      return (
        <DialogParts.Dialog defaultOpen>
          <DialogParts.DialogContent>
            <DialogParts.DialogHeader>
              <DialogParts.DialogTitle>Edit profile</DialogParts.DialogTitle>
            </DialogParts.DialogHeader>
            <Parts.Editable
              defaultValue="Rodney Mullen"
              editing={editing}
              onEditingChange={(next) => {
                if (!next && rejectCloseRef.current) return;
                setEditing(next);
              }}
            >
              <Parts.EditableLabel>Display name</Parts.EditableLabel>
              <Parts.EditableArea>
                <Parts.EditablePreview />
                <Parts.EditableInput />
              </Parts.EditableArea>
            </Parts.Editable>
            <button
              type="button"
              data-testid="force-close-edit"
              onClick={() => {
                rejectCloseRef.current = false;
                setEditing(false);
              }}
            >
              Force close edit
            </button>
          </DialogParts.DialogContent>
        </DialogParts.Dialog>
      );
    }

    render(<ControlledDialog />);

    const input = screen.getByRole("textbox");
    expect(input).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.getByRole("textbox")).toBeInTheDocument();

    await new Promise((resolve) => setTimeout(resolve, 20));

    const forceCloseButton = screen.getByTestId("force-close-edit");
    await user.click(forceCloseButton);

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(forceCloseButton).toHaveFocus();
  });
});
