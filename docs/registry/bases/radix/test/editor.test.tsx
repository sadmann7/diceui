import "@testing-library/jest-dom/vitest";
import type { Editor as TiptapEditor } from "@tiptap/core";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";

import * as BaseEditor from "@/registry/bases/base/ui/editor";
import * as RadixEditor from "@/registry/bases/radix/ui/editor";
import * as UiSdkEditor from "@/registry/bases/ui-sdk/ui/editor";

afterEach(cleanup);

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  const rect = () => new DOMRect(0, 0, 0, 0);
  Range.prototype.getBoundingClientRect ??= rect;
  Range.prototype.getClientRects ??= () => {
    const rects: DOMRect[] = [];
    return Object.assign(rects, { item: () => null });
  };
  document.elementFromPoint ??= () => null;
  Element.prototype.scrollIntoView ??= () => {};
});

function getTiptap() {
  const dom = screen.getByRole("textbox") as HTMLElement & {
    editor?: TiptapEditor;
  };
  if (!dom.editor) throw new Error("Editor isn't mounted");
  return dom.editor;
}

describe.each([
  ["base", BaseEditor],
  ["radix", RadixEditor],
  ["ui-sdk", UiSdkEditor],
])("Editor (%s)", (base, Editor) => {
  beforeAll(() => {
    if (base !== "ui-sdk") return;
    Element.prototype.getAnimations ??= () => [];
    HTMLElement.prototype.showPopover ??= function () {};
    HTMLElement.prototype.hidePopover ??= function () {};
  });

  function expectDisabled(element: HTMLElement) {
    if (base === "ui-sdk") {
      expect(element).toHaveAttribute("aria-disabled", "true");
    } else {
      expect(element).toBeDisabled();
    }
  }

  function expectEnabled(element: HTMLElement) {
    if (base === "ui-sdk") {
      expect(element).not.toHaveAttribute("aria-disabled", "true");
    } else {
      expect(element).toBeEnabled();
    }
  }

  test("names the editable area and renders the default value", async () => {
    render(
      <Editor.Editor defaultValue="<p>Hello <strong>world</strong></p>">
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    const textbox = await screen.findByRole("textbox", { name: "Editor" });
    expect(textbox).toHaveAttribute("aria-multiline", "true");
    await waitFor(() => expect(textbox).toHaveTextContent("Hello world"));
  });

  test("drops the pending state once mounted", async () => {
    const { container } = render(
      <Editor.Editor defaultValue="<p>Text</p>">
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    const root = container.querySelector("[data-slot=editor]");
    const content = container.querySelector("[data-slot=editor-content]");
    expect(root).toHaveAttribute("data-pending");
    expect(content).toHaveAttribute("data-pending");
    await waitFor(() => expect(root).not.toHaveAttribute("data-pending"));
    expect(content).not.toHaveAttribute("data-pending");
  });

  test("emits html, and an empty string once cleared", async () => {
    const onValueChange = vi.fn();
    render(
      <Editor.Editor onValueChange={onValueChange}>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    await screen.findByRole("textbox");
    act(() => {
      getTiptap().commands.insertContent("Hi");
    });
    expect(onValueChange).toHaveBeenLastCalledWith("<p>Hi</p>");

    act(() => {
      getTiptap().commands.clearContent(true);
    });
    expect(onValueChange).toHaveBeenLastCalledWith("");
  });

  test("doesn't change the content on focus", async () => {
    const onValueChange = vi.fn();
    render(
      <Editor.Editor
        defaultValue="<blockquote><p>Quote</p></blockquote>"
        onValueChange={onValueChange}
      >
        <Editor.EditorToolbar>
          <Editor.EditorUndo />
        </Editor.EditorToolbar>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    await screen.findByRole("textbox");
    await waitFor(() => expect(getTiptap().isInitialized).toBe(true));
    act(() => {
      getTiptap().commands.focus("end");
    });

    expect(getTiptap().getHTML()).toBe("<blockquote><p>Quote</p></blockquote>");
    expect(onValueChange).not.toHaveBeenCalled();
    expectDisabled(screen.getByRole("button", { name: "Undo" }));
  });

  test("reads and writes markdown", async () => {
    const onValueChange = vi.fn();
    render(
      <Editor.Editor
        format="markdown"
        defaultValue="## Title"
        onValueChange={onValueChange}
      >
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    await screen.findByRole("textbox");
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
        "Title",
      ),
    );
    act(() => {
      getTiptap().chain().focus("end").insertContent("!").run();
    });
    expect(onValueChange).toHaveBeenLastCalledWith("## Title!");
  });

  test("updates the content from a controlled value", async () => {
    function Controlled() {
      const [value, setValue] = React.useState("<p>One</p>");
      return (
        <>
          <button type="button" onClick={() => setValue("<p>Two</p>")}>
            Change
          </button>
          <Editor.Editor value={value} onValueChange={setValue}>
            <Editor.EditorContent />
          </Editor.Editor>
        </>
      );
    }
    render(<Controlled />);

    const textbox = await screen.findByRole("textbox");
    await waitFor(() => expect(textbox).toHaveTextContent("One"));
    fireEvent.click(screen.getByRole("button", { name: "Change" }));
    await waitFor(() => expect(textbox).toHaveTextContent("Two"));
  });

  test("keeps the controlled value when the parent rejects a change", async () => {
    const onValueChange = vi.fn();
    render(
      <Editor.Editor value="<p>Fixed</p>" onValueChange={onValueChange}>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    const textbox = await screen.findByRole("textbox");
    await waitFor(() => expect(textbox).toHaveTextContent("Fixed"));
    act(() => {
      getTiptap().chain().focus("end").insertContent(" text").run();
    });
    expect(onValueChange).toHaveBeenLastCalledWith("<p>Fixed text</p>");
    await waitFor(() => expect(textbox).toHaveTextContent(/^Fixed$/));
  });

  test("toggles a mark from the toolbar", async () => {
    const onValueChange = vi.fn();
    render(
      <Editor.Editor defaultValue="<p>Text</p>" onValueChange={onValueChange}>
        <Editor.EditorToolbar>
          <Editor.EditorMark mark="bold" />
          <Editor.EditorMark mark="italic" />
        </Editor.EditorToolbar>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    const bold = screen.getByRole("button", { name: "Bold" });
    await waitFor(() => expectEnabled(bold));
    expect(bold).toHaveAttribute("aria-pressed", "false");

    act(() => {
      getTiptap().commands.selectAll();
    });
    fireEvent.click(bold);

    await waitFor(() => expect(bold).toHaveAttribute("aria-pressed", "true"));
    expect(onValueChange).toHaveBeenLastCalledWith(
      "<p><strong>Text</strong></p>",
    );
  });

  test("moves between toolbar items with the arrow keys", async () => {
    render(
      <Editor.Editor defaultValue="<p>Text</p>">
        <Editor.EditorToolbar>
          <Editor.EditorMark mark="bold" />
          <Editor.EditorMark mark="italic" />
        </Editor.EditorToolbar>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    const bold = screen.getByRole("button", { name: "Bold" });
    const italic = screen.getByRole("button", { name: "Italic" });
    await waitFor(() => expectEnabled(italic));
    expect(bold).toHaveAttribute("tabindex", "0");
    expect(italic).toHaveAttribute("tabindex", "-1");

    act(() => bold.focus());
    fireEvent.keyDown(bold, { key: "ArrowRight" });

    expect(italic).toHaveFocus();
    expect(italic).toHaveAttribute("tabindex", "0");
    expect(bold).toHaveAttribute("tabindex", "-1");
  });

  test("disables the controls and the editable area", async () => {
    render(
      <Editor.Editor defaultValue="<p>Text</p>" disabled>
        <Editor.EditorToolbar>
          <Editor.EditorMark mark="bold" />
        </Editor.EditorToolbar>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    const textbox = await screen.findByRole("textbox");
    await waitFor(() =>
      expect(textbox).toHaveAttribute("contenteditable", "false"),
    );
    expect(textbox).toHaveAttribute("aria-readonly", "true");
    expectDisabled(screen.getByRole("button", { name: "Bold" }));
  });

  test("runs a slash command from the keyboard", async () => {
    render(
      <Editor.Editor>
        <Editor.EditorToolbar>
          <Editor.EditorMark mark="bold" />
        </Editor.EditorToolbar>
        <Editor.EditorContent />
        <Editor.EditorSlashMenu />
      </Editor.Editor>,
    );

    const textbox = await screen.findByRole("textbox");
    await waitFor(() =>
      expectEnabled(screen.getByRole("button", { name: "Bold" })),
    );
    act(() => {
      getTiptap().commands.focus();
    });
    await waitFor(() => expect(textbox).toHaveFocus());
    act(() => {
      getTiptap().commands.insertContent("/head");
    });

    const listbox = await screen.findByRole("listbox", { hidden: true });
    expect(listbox).toHaveAttribute("aria-label", "Commands");
    const getOption = (label: string) =>
      screen
        .getAllByRole("option", { hidden: true })
        .find((option) => option.textContent === label);
    expect(textbox).toHaveAttribute("aria-controls", listbox.id);
    expect(
      screen
        .getAllByRole("option", { hidden: true })
        .map((option) => option.textContent),
    ).toEqual(["Heading 1", "Heading 2", "Heading 3"]);
    expect(getOption("Heading 1")).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(textbox, { key: "ArrowDown" });
    expect(textbox).toHaveAttribute(
      "aria-activedescendant",
      getOption("Heading 2")?.id,
    );

    fireEvent.keyDown(textbox, { key: "Enter" });
    await waitFor(() =>
      expect(
        screen.queryByRole("listbox", { hidden: true }),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
    expect(textbox).not.toHaveTextContent("/head");
    expect(textbox).not.toHaveAttribute("aria-controls");
  });

  test("rejects links with a disallowed protocol", async () => {
    const onValueChange = vi.fn();
    render(
      <Editor.Editor format="markdown" onValueChange={onValueChange}>
        <Editor.EditorToolbar>
          <Editor.EditorLink />
        </Editor.EditorToolbar>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    const link = screen.getByRole("button", { name: "Link" });
    await waitFor(() => expectEnabled(link));
    fireEvent.click(link);
    const input = await screen.findByRole("textbox", {
      name: "URL",
      hidden: true,
    });
    fireEvent.change(input, { target: { value: "javascript:alert(1)" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(onValueChange).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "not a url" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(onValueChange).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "localhost:3000" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);

    expect(onValueChange).toHaveBeenLastCalledWith(
      "[localhost:3000](https://localhost:3000)",
    );

    act(() => {
      getTiptap().chain().clearContent().focus().run();
    });
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Editor" })).toHaveFocus(),
    );
    fireEvent.click(link);
    const nextInput = await screen.findByRole("textbox", {
      name: "URL",
      hidden: true,
    });
    fireEvent.change(nextInput, { target: { value: "tel:5551234" } });
    fireEvent.submit(nextInput.closest("form") as HTMLFormElement);

    expect(onValueChange).toHaveBeenLastCalledWith(
      "[tel:5551234](tel:5551234)",
    );
  });

  test("fills the link input when a parent opens the popover", async () => {
    function ControlledLink() {
      const [open, setOpen] = React.useState(false);
      return (
        <Editor.Editor defaultValue='<p><a href="https://a.com">site</a></p>'>
          <button type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          <Editor.EditorToolbar>
            <Editor.EditorLink open={open} onOpenChange={setOpen} />
          </Editor.EditorToolbar>
          <Editor.EditorContent />
        </Editor.Editor>
      );
    }
    render(<ControlledLink />);

    await screen.findByRole("textbox", { name: "Editor" });
    await waitFor(() => expect(getTiptap().isInitialized).toBe(true));
    act(() => {
      getTiptap().commands.setTextSelection(3);
    });
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    const input = await screen.findByRole("textbox", {
      name: "URL",
      hidden: true,
    });
    expect(input).toHaveValue("https://a.com");
  });

  test("keeps the caret when a controlled value is restored", async () => {
    render(
      <Editor.Editor value="<p>Hello world</p>" onValueChange={() => {}}>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    await screen.findByRole("textbox");
    await waitFor(() => expect(getTiptap().isInitialized).toBe(true));
    act(() => {
      getTiptap().chain().setTextSelection(3).insertContent("x").run();
    });
    await waitFor(() =>
      expect(screen.getByRole("textbox")).toHaveTextContent(/^Hello world$/),
    );
    expect(getTiptap().state.selection.from).toBe(4);
  });

  test("returns focus to the text after closing a link opened with the shortcut", async () => {
    render(
      <Editor.Editor defaultValue="<p>Text</p>">
        <Editor.EditorToolbar>
          <Editor.EditorLink />
        </Editor.EditorToolbar>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    const link = screen.getByRole("button", { name: "Link" });
    await waitFor(() => expectEnabled(link));
    const textbox = screen.getByRole("textbox", { name: "Editor" });
    act(() => {
      getTiptap().commands.focus("end");
    });
    fireEvent.keyDown(textbox, { key: "k", ctrlKey: true });
    const input = await screen.findByRole("textbox", {
      name: "URL",
      hidden: true,
    });
    fireEvent.keyDown(input, { key: "Escape" });
    await waitFor(() =>
      expect(
        screen.queryByRole("textbox", { name: "URL", hidden: true }),
      ).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(textbox).toHaveFocus());
  });

  test("keeps Ctrl+K in the editor where a link can't go", async () => {
    render(
      <Editor.Editor defaultValue="<pre><code>x</code></pre>">
        <Editor.EditorToolbar>
          <Editor.EditorLink />
        </Editor.EditorToolbar>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    const textbox = await screen.findByRole("textbox", { name: "Editor" });
    act(() => {
      getTiptap().commands.focus("end");
    });
    await waitFor(() =>
      expectDisabled(screen.getByRole("button", { name: "Link" })),
    );
    const onKeyDown = vi.fn();
    window.addEventListener("keydown", onKeyDown);
    fireEvent.keyDown(textbox, { key: "k", ctrlKey: true });
    window.removeEventListener("keydown", onKeyDown);

    expect(onKeyDown).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("textbox", { name: "URL", hidden: true }),
    ).not.toBeInTheDocument();
  });

  test("leaves Ctrl+K to the page without a link control", async () => {
    render(
      <Editor.Editor defaultValue="<p>Text</p>">
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    const textbox = await screen.findByRole("textbox", { name: "Editor" });
    const onKeyDown = vi.fn();
    window.addEventListener("keydown", onKeyDown);
    fireEvent.keyDown(textbox, { key: "k", ctrlKey: true });
    window.removeEventListener("keydown", onKeyDown);

    expect(onKeyDown).toHaveBeenCalled();
  });

  test("returns to the text on Escape from the toolbar", async () => {
    render(
      <Editor.Editor defaultValue="<p>Text</p>">
        <Editor.EditorToolbar>
          <Editor.EditorMark mark="bold" />
        </Editor.EditorToolbar>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    const textbox = await screen.findByRole("textbox", { name: "Editor" });
    const bold = screen.getByRole("button", { name: "Bold" });
    await waitFor(() => expectEnabled(bold));
    act(() => {
      bold.focus();
    });
    fireEvent.keyDown(bold, { key: "Escape" });

    await waitFor(() => expect(textbox).toHaveFocus());
  });

  test("returns to the text on Escape from the link popover", async () => {
    render(
      <Editor.Editor defaultValue="<p>Text</p>">
        <Editor.EditorToolbar>
          <Editor.EditorLink />
        </Editor.EditorToolbar>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    const textbox = await screen.findByRole("textbox", { name: "Editor" });
    const link = screen.getByRole("button", { name: "Link" });
    await waitFor(() => expectEnabled(link));
    fireEvent.click(link);
    const input = await screen.findByRole("textbox", {
      name: "URL",
      hidden: true,
    });
    fireEvent.keyDown(input, { key: "Escape" });

    await waitFor(() =>
      expect(
        screen.queryByRole("textbox", { name: "URL", hidden: true }),
      ).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(textbox).toHaveFocus());
  });

  test("shows a controlled value longer than the limit", async () => {
    function Controlled() {
      const [value, setValue] = React.useState("<p>abc</p>");
      return (
        <>
          <button type="button" onClick={() => setValue("<p>abcdefghijkl</p>")}>
            Reset
          </button>
          <Editor.Editor value={value} onValueChange={setValue} limit={5}>
            <Editor.EditorContent />
          </Editor.Editor>
        </>
      );
    }
    render(<Controlled />);

    const textbox = await screen.findByRole("textbox");
    await waitFor(() => expect(textbox).toHaveTextContent("abc"));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(textbox).toHaveTextContent("abcdefghijkl"));
    act(() => {
      getTiptap().chain().focus("end").insertContent("m").run();
    });
    expect(textbox).toHaveTextContent(/^abcdefghijkl$/);
  });

  test("keeps the limit it was created with", async () => {
    const { rerender } = render(
      <Editor.Editor defaultValue="<p>abc</p>" limit={3}>
        <Editor.EditorContent />
        <Editor.EditorCharacterCount />
      </Editor.Editor>,
    );

    await screen.findByRole("textbox");
    await waitFor(() => expect(screen.getByText("3/3")).toBeInTheDocument());

    rerender(
      <Editor.Editor defaultValue="<p>abc</p>" limit={10}>
        <Editor.EditorContent />
        <Editor.EditorCharacterCount />
      </Editor.Editor>,
    );
    act(() => {
      getTiptap().commands.insertContentAt(4, "d");
    });
    expect(getTiptap().getText()).toBe("abc");
    expect(screen.getByText("3/3")).toBeInTheDocument();
  });

  test("trims a rich paste to the limit", async () => {
    render(
      <Editor.Editor defaultValue="<p>ab</p>" limit={6}>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    await screen.findByRole("textbox");
    act(() => {
      getTiptap().commands.focus("end");
      getTiptap().view.pasteHTML(
        "<p>cdefgh</p><p>ijklmn</p>",
        new Event("paste") as ClipboardEvent,
      );
    });
    expect(getTiptap().getText()).toBe("abcdef");
  });

  test("moves the caret past a link once it's applied", async () => {
    const onValueChange = vi.fn();
    render(
      <Editor.Editor
        defaultValue="<p>See our docs</p>"
        onValueChange={onValueChange}
      >
        <Editor.EditorToolbar>
          <Editor.EditorLink />
        </Editor.EditorToolbar>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    const textbox = await screen.findByRole("textbox", { name: "Editor" });
    act(() => {
      getTiptap().chain().focus().setTextSelection({ from: 9, to: 13 }).run();
    });
    await waitFor(() => expect(textbox).toHaveFocus());
    const link = screen.getByRole("button", { name: "Link" });
    await waitFor(() => expectEnabled(link));
    fireEvent.click(link);
    const input = await screen.findByRole("textbox", {
      name: "URL",
      hidden: true,
    });
    fireEvent.change(input, { target: { value: "example.com" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);
    act(() => {
      getTiptap().commands.insertContent(" today");
    });

    expect(onValueChange).toHaveBeenLastCalledWith(
      expect.stringMatching(/>docs<\/a> today<\/p>$/),
    );
  });

  test("writes markdown without needless entities", async () => {
    const onValueChange = vi.fn();
    render(
      <Editor.Editor format="markdown" onValueChange={onValueChange}>
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    await screen.findByRole("textbox");
    const lines = ["a > b && c < d", "> not a quote <div> &amp;"];
    act(() => {
      getTiptap().commands.setContent([
        ...lines.map((text) => ({
          type: "paragraph",
          content: [{ type: "text", text }],
        })),
        {
          type: "paragraph",
          content: [
            { type: "text", text: "x &gt; y", marks: [{ type: "code" }] },
          ],
        },
      ]);
    });

    const markdown =
      "a > b && c < d\n\n&gt; not a quote &lt;div> &amp;amp;\n\n`x &gt; y`";
    expect(onValueChange).toHaveBeenLastCalledWith(markdown);
    act(() => {
      getTiptap().commands.setContent(markdown, { contentType: "markdown" });
    });
    expect(getTiptap().getText({ blockSeparator: "|" })).toBe(
      [...lines, "x &gt; y"].join("|"),
    );
  });

  test("doesn't serialize the content when nothing reads it", async () => {
    render(
      <Editor.Editor defaultValue="<p>abc</p>">
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    await screen.findByRole("textbox");
    const getHTML = vi.spyOn(getTiptap(), "getHTML");
    act(() => {
      getTiptap().chain().focus("end").insertContent("d").run();
    });
    expect(getTiptap().getText()).toBe("abcd");
    expect(getHTML).not.toHaveBeenCalled();
  });

  test("updates the placeholder", async () => {
    const { container, rerender } = render(
      <Editor.Editor placeholder="First">
        <Editor.EditorContent />
      </Editor.Editor>,
    );

    await screen.findByRole("textbox");
    await waitFor(() =>
      expect(container.querySelector("[data-placeholder]")).toHaveAttribute(
        "data-placeholder",
        "First",
      ),
    );

    rerender(
      <Editor.Editor placeholder="Second">
        <Editor.EditorContent />
      </Editor.Editor>,
    );
    await waitFor(() =>
      expect(container.querySelector("[data-placeholder]")).toHaveAttribute(
        "data-placeholder",
        "Second",
      ),
    );
  });

  test("shows the character count against the limit", async () => {
    render(
      <Editor.Editor defaultValue="<p>Hello</p>" limit={5}>
        <Editor.EditorContent />
        <Editor.EditorCharacterCount />
      </Editor.Editor>,
    );

    await screen.findByRole("textbox");
    await waitFor(() => expect(screen.getByText("5/5")).toBeInTheDocument());
    expect(screen.getByText("5/5")).toHaveAttribute("data-limit");
  });
});
