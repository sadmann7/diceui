"use client";

import type { Node as ProseMirrorNode } from "@tiptap/pm/model";

import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useValueAsRef } from "@base-ui/utils/useValueAsRef";
import {
  autoUpdate,
  flip,
  hide,
  offset,
  shift,
  useFloating,
} from "@floating-ui/react-dom";
import {
  type AnyExtension,
  type ChainedCommands,
  Extension,
  type JSONContent,
  posToDOMRect,
  type Range,
  type Editor as TiptapEditor,
} from "@tiptap/core";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import {
  NodeSelection,
  Plugin,
  PluginKey,
  TextSelection,
  type Transaction,
} from "@tiptap/pm/state";
import {
  EditorContent as EditorContentPrimitive,
  useEditor,
  useEditorState,
} from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import {
  mergeProps,
  renderElement,
  type RenderProp,
} from "@ui-sdk/react/primitive";
import { Toggle } from "@ui-sdk/react/toggle";
import {
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
} from "@ui-sdk/react/toolbar";
import {
  type TextEditorAdapter,
  TriggerMenu,
  TriggerMenuContent,
  type TriggerMenuDataItem,
  TriggerMenuEmpty,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  TriggerMenuStatus,
} from "@ui-sdk/react/trigger-menu";
import { cn } from "cn";
import * as React from "react";
import * as ReactDOM from "react-dom";

import { Button, buttonVariants } from "@/registry/bases/ui-sdk/ui/button";
import { Input } from "@/registry/bases/ui-sdk/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/bases/ui-sdk/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/bases/ui-sdk/ui/select";
import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const ROOT_NAME = "Editor";
const CONTENT_NAME = "EditorContent";
const TOOLBAR_NAME = "EditorToolbar";
const MARK_NAME = "EditorMark";
const BLOCK_NAME = "EditorBlock";
const BLOCK_SELECT_NAME = "EditorBlockSelect";
const LINK_NAME = "EditorLink";
const UNDO_NAME = "EditorUndo";
const REDO_NAME = "EditorRedo";
const BUBBLE_MENU_NAME = "EditorBubbleMenu";
const SLASH_MENU_NAME = "EditorSlashMenu";
const CHARACTER_COUNT_NAME = "EditorCharacterCount";

const MARKS = ["bold", "italic", "underline", "strike", "code"] as const;
const BLOCKS = [
  "paragraph",
  "heading1",
  "heading2",
  "heading3",
  "bulletList",
  "orderedList",
  "taskList",
  "blockquote",
  "codeBlock",
] as const;

type EditorMarkType = (typeof MARKS)[number];
type EditorBlockType = (typeof BLOCKS)[number];
interface EditorValueMap {
  html: string;
  markdown: string;
  json: JSONContent;
}

type EditorFormat = keyof EditorValueMap;
type EditorValue = EditorValueMap[EditorFormat];
type Side = "top" | "right" | "bottom" | "left";
type Align = "start" | "center" | "end";

interface DivProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
}

const DEFAULT_LABELS = {
  content: "Editor",
  toolbar: "Formatting",
  bold: "Bold",
  italic: "Italic",
  underline: "Underline",
  strike: "Strikethrough",
  code: "Code",
  paragraph: "Text",
  heading1: "Heading 1",
  heading2: "Heading 2",
  heading3: "Heading 3",
  bulletList: "Bullet list",
  orderedList: "Numbered list",
  taskList: "Task list",
  blockquote: "Quote",
  codeBlock: "Code block",
  horizontalRule: "Divider",
  blockType: "Block type",
  link: "Link",
  linkUrl: "URL",
  linkPlaceholder: "Paste a link",
  applyLink: "Apply link",
  removeLink: "Remove link",
  undo: "Undo",
  redo: "Redo",
  commands: "Commands",
  noResults: "No results",
};

type EditorLabels = typeof DEFAULT_LABELS;

const BLOCK_COMMANDS: Record<
  EditorBlockType,
  {
    isActive: (editor: TiptapEditor) => boolean;
    toggle: (chain: ChainedCommands) => ChainedCommands;
    set: (chain: ChainedCommands) => ChainedCommands;
  }
> = {
  paragraph: {
    isActive: (editor) => editor.isActive("paragraph"),
    toggle: (chain) => chain.clearNodes(),
    set: (chain) => chain.clearNodes(),
  },
  heading1: {
    isActive: (editor) => editor.isActive("heading", { level: 1 }),
    toggle: (chain) => chain.toggleHeading({ level: 1 }),
    set: (chain) => chain.clearNodes().setHeading({ level: 1 }),
  },
  heading2: {
    isActive: (editor) => editor.isActive("heading", { level: 2 }),
    toggle: (chain) => chain.toggleHeading({ level: 2 }),
    set: (chain) => chain.clearNodes().setHeading({ level: 2 }),
  },
  heading3: {
    isActive: (editor) => editor.isActive("heading", { level: 3 }),
    toggle: (chain) => chain.toggleHeading({ level: 3 }),
    set: (chain) => chain.clearNodes().setHeading({ level: 3 }),
  },
  bulletList: {
    isActive: (editor) => editor.isActive("bulletList"),
    toggle: (chain) => chain.toggleBulletList(),
    set: (chain) => chain.clearNodes().toggleBulletList(),
  },
  orderedList: {
    isActive: (editor) => editor.isActive("orderedList"),
    toggle: (chain) => chain.toggleOrderedList(),
    set: (chain) => chain.clearNodes().toggleOrderedList(),
  },
  taskList: {
    isActive: (editor) => editor.isActive("taskList"),
    toggle: (chain) => chain.toggleTaskList(),
    set: (chain) => chain.clearNodes().toggleTaskList(),
  },
  blockquote: {
    isActive: (editor) => editor.isActive("blockquote"),
    toggle: (chain) => chain.toggleBlockquote(),
    set: (chain) => chain.clearNodes().setBlockquote(),
  },
  codeBlock: {
    isActive: (editor) => editor.isActive("codeBlock"),
    toggle: (chain) => chain.toggleCodeBlock(),
    set: (chain) => chain.clearNodes().setCodeBlock(),
  },
};

const BLOCK_PRIORITY: EditorBlockType[] = [
  "codeBlock",
  "taskList",
  "orderedList",
  "bulletList",
  "blockquote",
  "heading1",
  "heading2",
  "heading3",
  "paragraph",
];

const BYPASS_LIMIT_META = "editorBypassLimit";

type LinkOpenResult = "opened" | "disabled" | "absent";

function trimPasteOverflow(transaction: Transaction, overflow: number) {
  const to = transaction.selection.$head.pos;
  const ranges: [number, number][] = [];
  transaction.doc.nodesBetween(0, to, (node, pos) => {
    if (node.isText) ranges.push([pos, Math.min(pos + node.nodeSize, to)]);
    else if (node.isLeaf) ranges.push([pos, pos + node.nodeSize]);
  });
  let from = to;
  let remaining = overflow;
  for (let i = ranges.length - 1; i >= 0 && remaining > 0; i--) {
    const [start, end] = ranges[i] ?? [to, to];
    const size = end - start;
    from = size >= remaining ? end - remaining : start;
    remaining -= Math.min(size, remaining);
  }
  transaction.deleteRange(from, to);
}

const LimitedCharacterCount = CharacterCount.extend({
  addProseMirrorPlugins() {
    const getSize = (node: ProseMirrorNode) =>
      this.storage.characters({ node });
    return (this.parent?.() ?? []).map(
      (plugin) =>
        new Plugin({
          ...plugin.spec,
          filterTransaction: (transaction, state) => {
            const limit = this.options.limit;
            if (
              transaction.getMeta(BYPASS_LIMIT_META) ||
              !transaction.docChanged ||
              !limit
            ) {
              return true;
            }
            const oldSize = getSize(state.doc);
            const newSize = getSize(transaction.doc);
            if (newSize <= limit) return true;
            if (oldSize > limit) return newSize <= oldSize;
            if (!transaction.getMeta("paste")) return false;
            trimPasteOverflow(transaction, newSize - limit);
            return getSize(transaction.doc) <= limit;
          },
        }),
    );
  },
});

function relaxEntities(markdown: string) {
  return markdown.replace(
    /&(amp|lt|gt);/g,
    (match, name: string, offset: number) => {
      const rest = markdown.slice(offset + match.length);
      if (name === "amp") return /^#?\w+;/.test(rest) ? match : "&";
      if (name === "lt") return /^[a-z/!?]/i.test(rest) ? match : "<";
      return markdown.slice(0, offset).trim() ? ">" : match;
    },
  );
}

interface MarkdownTextEncoder {
  encodeTextForMarkdown: (
    text: string,
    node: unknown,
    parentNode: unknown,
  ) => string;
}

const EditorMarkdown = Markdown.extend({
  onBeforeCreate(event) {
    this.parent?.(event);
    // Tiptap encodes every `<`, `>` and `&` outside code; only the ones Markdown would misread need it.
    const manager = this.storage.manager as unknown as MarkdownTextEncoder;
    const encode = manager.encodeTextForMarkdown.bind(manager);
    manager.encodeTextForMarkdown = (text, node, parentNode) => {
      const encoded = encode(text, node, parentNode);
      const isCode = encode("&", node, parentNode) === "&";
      return isCode ? encoded : relaxEntities(encoded);
    };
  },
});

function moveCaretPastLink({ tr }: { tr: Transaction }) {
  tr.setSelection(TextSelection.create(tr.doc, tr.selection.to));
  const link = tr.doc.type.schema.marks.link;
  if (link) tr.removeStoredMark(link);
  return true;
}

function getCurrentBlock(editor: TiptapEditor) {
  return BLOCK_PRIORITY.find((block) => BLOCK_COMMANDS[block].isActive(editor));
}

function getValue(editor: TiptapEditor, format: EditorFormat): EditorValue {
  if (format === "json") return editor.getJSON();
  if (format === "markdown") return editor.getMarkdown().replace(/\n+$/, "");
  return editor.isEmpty ? "" : editor.getHTML();
}

function getIsSameValue(a: EditorValue | undefined, b: EditorValue) {
  if (a === b) return true;
  if (typeof a === "object" && typeof b === "object") {
    return JSON.stringify(a) === JSON.stringify(b);
  }
  return false;
}

function normalizeHref(href: string) {
  if (/^[^\s/:@]+@[^\s/:@]+\.[^\s/:@]+$/.test(href)) return `mailto:${href}`;
  if (/^(localhost|[\w-]+(\.[\w-]+)+):\d/i.test(href)) return `https://${href}`;
  return /^([a-z][\w+.-]*:|[/#?])/i.test(href) ? href : `https://${href}`;
}

function EditorIcon({
  name,
  ...props
}: { name: EditorMarkType | EditorBlockType | "horizontalRule" } & Omit<
  React.ComponentProps<typeof IconPlaceholder>,
  "lucide"
>) {
  switch (name) {
    case "bold":
      return (
        <IconPlaceholder
          lucide="BoldIcon"
          tabler="IconBold"
          hugeicons="TextBoldIcon"
          phosphor="TextBIcon"
          remixicon="RiBold"
          {...props}
        />
      );
    case "italic":
      return (
        <IconPlaceholder
          lucide="ItalicIcon"
          tabler="IconItalic"
          hugeicons="TextItalicIcon"
          phosphor="TextItalicIcon"
          remixicon="RiItalic"
          {...props}
        />
      );
    case "underline":
      return (
        <IconPlaceholder
          lucide="UnderlineIcon"
          tabler="IconUnderline"
          hugeicons="TextUnderlineIcon"
          phosphor="TextUnderlineIcon"
          remixicon="RiUnderline"
          {...props}
        />
      );
    case "strike":
      return (
        <IconPlaceholder
          lucide="StrikethroughIcon"
          tabler="IconStrikethrough"
          hugeicons="TextStrikethroughIcon"
          phosphor="TextStrikethroughIcon"
          remixicon="RiStrikethrough"
          {...props}
        />
      );
    case "code":
      return (
        <IconPlaceholder
          lucide="CodeIcon"
          tabler="IconCode"
          hugeicons="SourceCodeIcon"
          phosphor="CodeIcon"
          remixicon="RiCodeLine"
          {...props}
        />
      );
    case "paragraph":
      return (
        <IconPlaceholder
          lucide="PilcrowIcon"
          tabler="IconPilcrow"
          hugeicons="ParagraphIcon"
          phosphor="ParagraphIcon"
          remixicon="RiParagraph"
          {...props}
        />
      );
    case "heading1":
      return (
        <IconPlaceholder
          lucide="Heading1Icon"
          tabler="IconH1"
          hugeicons="Heading01Icon"
          phosphor="TextHOneIcon"
          remixicon="RiH1"
          {...props}
        />
      );
    case "heading2":
      return (
        <IconPlaceholder
          lucide="Heading2Icon"
          tabler="IconH2"
          hugeicons="Heading02Icon"
          phosphor="TextHTwoIcon"
          remixicon="RiH2"
          {...props}
        />
      );
    case "heading3":
      return (
        <IconPlaceholder
          lucide="Heading3Icon"
          tabler="IconH3"
          hugeicons="Heading03Icon"
          phosphor="TextHThreeIcon"
          remixicon="RiH3"
          {...props}
        />
      );
    case "bulletList":
      return (
        <IconPlaceholder
          lucide="ListIcon"
          tabler="IconList"
          hugeicons="LeftToRightListBulletIcon"
          phosphor="ListBulletsIcon"
          remixicon="RiListUnordered"
          {...props}
        />
      );
    case "orderedList":
      return (
        <IconPlaceholder
          lucide="ListOrderedIcon"
          tabler="IconListNumbers"
          hugeicons="LeftToRightListNumberIcon"
          phosphor="ListNumbersIcon"
          remixicon="RiListOrdered"
          {...props}
        />
      );
    case "taskList":
      return (
        <IconPlaceholder
          lucide="ListTodoIcon"
          tabler="IconListCheck"
          hugeicons="CheckListIcon"
          phosphor="ListChecksIcon"
          remixicon="RiListCheck3"
          {...props}
        />
      );
    case "blockquote":
      return (
        <IconPlaceholder
          lucide="TextQuoteIcon"
          tabler="IconQuote"
          hugeicons="QuoteDownIcon"
          phosphor="QuotesIcon"
          remixicon="RiDoubleQuotesL"
          {...props}
        />
      );
    case "codeBlock":
      return (
        <IconPlaceholder
          lucide="SquareCodeIcon"
          tabler="IconSourceCode"
          hugeicons="CodeSquareIcon"
          phosphor="CodeBlockIcon"
          remixicon="RiCodeBoxLine"
          {...props}
        />
      );
    case "horizontalRule":
      return (
        <IconPlaceholder
          lucide="MinusIcon"
          tabler="IconSeparatorHorizontal"
          hugeicons="MinusSignIcon"
          phosphor="MinusIcon"
          remixicon="RiSeparator"
          {...props}
        />
      );
  }
}

interface EditorContextValue {
  editor: TiptapEditor | null;
  instance: TiptapEditor | null;
  labels: EditorLabels;
  editable: boolean;
  limit?: number;
  linkOpeners: Set<() => LinkOpenResult>;
}

const EditorContext = React.createContext<EditorContextValue | null>(null);

function useEditorContext(consumerName: string) {
  const context = React.useContext(EditorContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function useEditorInstance() {
  return useEditorContext("useEditorInstance").editor;
}

interface EditorProps<TFormat extends EditorFormat = "html"> extends Omit<
  DivProps,
  "defaultValue"
> {
  format?: TFormat;
  value?: EditorValueMap[TFormat];
  defaultValue?: EditorValueMap[TFormat];
  onValueChange?: (value: EditorValueMap[TFormat]) => void;
  extensions?: AnyExtension[];
  placeholder?: string;
  limit?: number;
  autoFocus?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  labels?: Partial<EditorLabels>;
}

function Editor<TFormat extends EditorFormat = "html">({
  format: formatProp,
  value: valueProp,
  defaultValue,
  onValueChange,
  extensions = [],
  placeholder,
  limit,
  autoFocus = false,
  disabled = false,
  readOnly = false,
  labels: labelsProp,
  render,
  className,
  ...props
}: EditorProps<TFormat>) {
  const format: EditorFormat = formatProp ?? "html";
  const editable = !disabled && !readOnly;
  const [initialValue] = React.useState(() => valueProp ?? defaultValue);
  const [isControlled] = React.useState(valueProp !== undefined);
  const [revision, setRevision] = React.useState(0);
  const valueRef = React.useRef<EditorValue | undefined>(initialValue);
  const linkOpeners = React.useMemo(() => new Set<() => LinkOpenResult>(), []);
  const [initialLimit] = React.useState(limit);
  const propsRef = useValueAsRef({
    format,
    onValueChange,
    placeholder,
    isControlled,
  });

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2, 3] },
          trailingNode: false,
          link: {
            openOnClick: false,
            autolink: true,
            defaultProtocol: "https",
          },
        }),
        TaskList,
        TaskItem.configure({ nested: true }),
        // oxlint-disable-next-line react/refs -- read when tiptap draws the placeholder, not during render
        Placeholder.configure({
          placeholder: () => propsRef.current.placeholder ?? "",
        }),
        LimitedCharacterCount.configure({ limit: initialLimit }),
        EditorMarkdown,
        Extension.create({
          name: "editorLinkShortcut",
          addProseMirrorPlugins() {
            return [
              new Plugin({
                props: {
                  handleKeyDown: (view, event) => {
                    if (
                      !view.editable ||
                      !(event.metaKey || event.ctrlKey) ||
                      event.shiftKey ||
                      event.altKey ||
                      event.key.toLowerCase() !== "k"
                    ) {
                      return false;
                    }
                    let hasLink = false;
                    for (const open of [...linkOpeners].reverse()) {
                      const result = open();
                      if (result === "absent") continue;
                      hasLink = true;
                      if (result === "opened") break;
                    }
                    if (hasLink) event.stopPropagation();
                    return hasLink;
                  },
                },
              }),
            ];
          },
        }),
        ...extensions,
      ],
      content: initialValue,
      contentType: format,
      editable,
      autofocus: autoFocus,
      immediatelyRender: false,
      editorProps: {
        attributes: {
          role: "textbox",
          "aria-multiline": "true",
        },
      },
      onUpdate: ({ editor }) => {
        const { format, onValueChange, isControlled } = propsRef.current;
        if (!onValueChange && !isControlled) return;
        const value = getValue(editor, format);
        valueRef.current = value;
        onValueChange?.(value as EditorValueMap[TFormat]);
        if (isControlled) setRevision((prev) => prev + 1);
      },
    },
    [],
  );

  React.useEffect(() => {
    if (!editor || !isControlled || valueProp === undefined) return;
    if (getIsSameValue(valueRef.current, valueProp)) return;
    valueRef.current = valueProp;
    const { from, to } = editor.state.selection;
    editor
      .chain()
      .setMeta(BYPASS_LIMIT_META, true)
      .setContent(valueProp, { emitUpdate: false, contentType: format })
      .setTextSelection({ from, to })
      .run();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- restores the controlled value after an update the parent didn't accept
  }, [editor, isControlled, valueProp, format, revision]);

  const [createdEditor, setCreatedEditor] = React.useState<TiptapEditor | null>(
    null,
  );
  React.useEffect(() => {
    if (!editor) return;
    const onCreate = () => setCreatedEditor(editor);
    editor.on("create", onCreate);
    return () => {
      editor.off("create", onCreate);
    };
  }, [editor]);
  const isCreated =
    !!editor && (createdEditor === editor || editor.isInitialized);

  React.useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.view.dispatch(editor.state.tr);
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- redraws the placeholder when it changes
  }, [editor, placeholder]);

  React.useEffect(() => {
    if (!editor || editor.isEditable === editable) return;
    editor.setEditable(editable, false);
  }, [editor, editable]);

  const labels = React.useMemo<EditorLabels>(
    () => ({
      ...DEFAULT_LABELS,
      ...Object.fromEntries(
        Object.entries(labelsProp ?? {}).filter(
          ([, label]) => label !== undefined,
        ),
      ),
    }),
    [labelsProp],
  );

  const contextValue = React.useMemo<EditorContextValue>(
    () => ({
      editor: isCreated ? editor : null,
      instance: editor,
      labels,
      editable,
      limit: initialLimit,
      linkOpeners,
    }),
    [editor, isCreated, labels, editable, initialLimit, linkOpeners],
  );

  return (
    <EditorContext.Provider value={contextValue}>
      {renderElement(
        "div",
        mergeProps(
          {
            "data-slot": "editor",
            "data-pending": isCreated ? undefined : "",
            "data-disabled": disabled ? "" : undefined,
            "data-readonly": readOnly ? "" : undefined,
            className: cn("cn-editor flex flex-col", className),
          },
          props,
        ),
        render,
      )}
    </EditorContext.Provider>
  );
}

function EditorContent({
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: React.ComponentProps<"div">) {
  const {
    editor: readyEditor,
    instance: editor,
    labels,
    editable,
  } = useEditorContext(CONTENT_NAME);

  useIsoLayoutEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom;
    const attributes: Record<string, string | undefined> = {
      "aria-label": ariaLabelledBy ? ariaLabel : (ariaLabel ?? labels.content),
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid":
        ariaInvalid === undefined || ariaInvalid === false
          ? undefined
          : String(ariaInvalid),
      "aria-readonly": editable ? undefined : "true",
    };
    for (const [name, value] of Object.entries(attributes)) {
      if (value === undefined) dom.removeAttribute(name);
      else dom.setAttribute(name, value);
    }
  }, [
    editor,
    editable,
    labels.content,
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    ariaInvalid,
  ]);

  return (
    <EditorContentPrimitive
      editor={editor}
      data-slot="editor-content"
      data-pending={readyEditor ? undefined : ""}
      {...props}
      className={cn("cn-editor-content cn-editor-prose", className)}
    />
  );
}

function renderWithSlot<State>(
  slot: string,
  render: RenderProp<State> | undefined,
  defaultRender: React.ReactElement<Record<string, unknown>>,
) {
  return (props: Record<string, unknown>, state: State) => {
    const slotProps = { ...props, "data-slot": slot };
    if (typeof render === "function") return render(slotProps, state);
    const element = render ?? defaultRender;
    return React.cloneElement(element, mergeProps(slotProps, element.props));
  };
}

function preventFocusSteal(event: React.MouseEvent) {
  if (!event.defaultPrevented) event.preventDefault();
}

interface EditorToolbarProps extends React.ComponentProps<typeof Toolbar> {
  orientation?: "horizontal" | "vertical";
}

function EditorToolbar({
  orientation = "horizontal",
  render,
  className,
  onKeyDown,
  ...props
}: EditorToolbarProps) {
  const { editor, labels } = useEditorContext(TOOLBAR_NAME);

  return (
    <Toolbar
      orientation={orientation}
      aria-label={labels.toolbar}
      data-orientation={orientation}
      {...props}
      render={renderWithSlot("editor-toolbar", render, <div />)}
      className={cn(
        "cn-editor-toolbar flex items-center data-[orientation=vertical]:flex-col",
        className,
      )}
      onKeyDown={(event: React.KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (
          event.key === "Escape" &&
          event.currentTarget.contains(event.target as Node)
        ) {
          event.preventDefault();
          editor?.commands.focus();
        }
      }}
    />
  );
}

function EditorToolbarSeparator({
  className,
  ...props
}: React.ComponentProps<typeof ToolbarSeparator>) {
  return (
    <ToolbarSeparator
      {...props}
      render={renderWithSlot("editor-toolbar-separator", undefined, <div />)}
      className={cn(
        "cn-editor-toolbar-separator shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
        className,
      )}
    />
  );
}

type ButtonVariantProps = Pick<
  React.ComponentProps<typeof Button>,
  "variant" | "size"
>;

type EditorButtonProps = React.ComponentProps<typeof ToolbarButton> &
  ButtonVariantProps & {
    pressed?: boolean;
  };

function EditorButton({
  pressed,
  variant = "ghost",
  size = "icon-sm",
  className,
  onMouseDown,
  render,
  ...props
}: EditorButtonProps) {
  return (
    <ToolbarButton
      aria-pressed={pressed}
      {...props}
      render={
        <Button
          type="button"
          variant={variant}
          size={size}
          render={render as React.ComponentProps<typeof Button>["render"]}
          className={cn(
            "cn-editor-button data-disabled:pointer-events-none data-disabled:opacity-50",
            className,
          )}
        />
      }
      onMouseDown={(event: React.MouseEvent<HTMLButtonElement>) => {
        onMouseDown?.(event);
        preventFocusSteal(event);
      }}
    />
  );
}

interface EditorToggleProps
  extends
    Omit<
      React.ComponentProps<typeof Toggle>,
      "pressed" | "defaultPressed" | "onPressedChange"
    >,
    ButtonVariantProps {}

function EditorToggle({
  pressed,
  variant = "ghost",
  size = "icon-sm",
  className,
  onMouseDown,
  command,
  ...props
}: EditorToggleProps & {
  pressed: boolean;
  command: () => void;
}) {
  return (
    <Toggle
      pressed={pressed}
      onPressedChange={(_next, details) => {
        details.cancel();
        command();
      }}
      {...props}
      className={cn(
        buttonVariants({ variant, size }),
        "cn-editor-button data-disabled:pointer-events-none data-disabled:opacity-50",
        className,
      )}
      onMouseDown={(event: React.MouseEvent<HTMLButtonElement>) => {
        onMouseDown?.(event);
        preventFocusSteal(event);
      }}
    />
  );
}

interface EditorMarkProps extends EditorToggleProps {
  mark: EditorMarkType;
}

function EditorMark({ mark, disabled, children, ...props }: EditorMarkProps) {
  const { editor, labels, editable } = useEditorContext(MARK_NAME);
  const state = useEditorState({
    editor,
    selector: () =>
      editor
        ? {
            active: editor.isActive(mark),
            can: editor.can().chain().toggleMark(mark).run(),
          }
        : null,
  });

  return (
    <EditorToggle
      aria-label={labels[mark]}
      pressed={state?.active ?? false}
      data-mark={mark}
      disabled={disabled || !editable || !state?.can}
      {...props}
      command={() => editor?.chain().focus().toggleMark(mark).run()}
    >
      {children ?? <EditorIcon name={mark} />}
    </EditorToggle>
  );
}

interface EditorBlockProps extends EditorToggleProps {
  block: EditorBlockType;
}

function EditorBlock({
  block,
  disabled,
  children,
  ...props
}: EditorBlockProps) {
  const { editor, labels, editable } = useEditorContext(BLOCK_NAME);
  const state = useEditorState({
    editor,
    selector: () =>
      editor
        ? {
            active: getCurrentBlock(editor) === block,
            can: BLOCK_COMMANDS[block].toggle(editor.can().chain()).run(),
          }
        : null,
  });

  return (
    <EditorToggle
      aria-label={labels[block]}
      pressed={state?.active ?? false}
      data-block={block}
      disabled={disabled || !editable || !state?.can}
      {...props}
      command={() => {
        if (editor) BLOCK_COMMANDS[block].toggle(editor.chain().focus()).run();
      }}
    >
      {children ?? <EditorIcon name={block} />}
    </EditorToggle>
  );
}

interface EditorBlockSelectProps extends Omit<
  React.ComponentProps<typeof SelectTrigger>,
  "disabled"
> {
  blocks?: EditorBlockType[];
  disabled?: boolean;
}

function EditorBlockSelect({
  blocks = [...BLOCKS],
  disabled,
  size = "sm",
  className,
  ...props
}: EditorBlockSelectProps) {
  const { editor, labels, editable } = useEditorContext(BLOCK_SELECT_NAME);
  const current = useEditorState({
    editor,
    selector: () => (editor ? getCurrentBlock(editor) : undefined),
  });
  const focusEditorOnCloseRef = React.useRef(false);

  return (
    <Select
      items={blocks.map((block) => ({ value: block, label: labels[block] }))}
      value={current && blocks.includes(current) ? current : null}
      onValueChange={(value) => {
        if (!editor || !value) return;
        focusEditorOnCloseRef.current = true;
        BLOCK_COMMANDS[value].set(editor.chain()).run();
      }}
      onOpenChange={(open, details) => {
        if (open) focusEditorOnCloseRef.current = false;
        else if (details.reason === "escape-key") {
          focusEditorOnCloseRef.current = true;
        }
      }}
      onOpenChangeComplete={(open) => {
        if (open || !focusEditorOnCloseRef.current) return;
        focusEditorOnCloseRef.current = false;
        editor?.view.focus();
      }}
      virtualFocus
      disabled={disabled || !editable || !editor}
    >
      <ToolbarButton
        render={
          <SelectTrigger
            size={size}
            aria-label={labels.blockType}
            {...props}
            render={renderWithSlot(
              "editor-block-select",
              props.render,
              <button type="button" />,
            )}
            className={cn("cn-editor-block-select", className)}
          />
        }
      >
        <SelectValue placeholder={labels.blockType} />
      </ToolbarButton>
      <SelectContent align="start" alignItemWithTrigger={false}>
        {blocks.map((block) => (
          <SelectItem key={block} value={block}>
            {labels[block]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

type EditorLinkProps = EditorButtonProps & {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

function EditorLink({
  open: openProp,
  onOpenChange,
  disabled,
  children,
  ...props
}: EditorLinkProps) {
  const { editor, labels, editable, linkOpeners } = useEditorContext(LINK_NAME);
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const open = openProp ?? uncontrolledOpen;
  const [url, setUrl] = React.useState("");
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const focusEditorOnCloseRef = React.useRef(false);
  const outsidePressRef = React.useRef(false);
  const [invalid, setInvalid] = React.useState(false);

  const state = useEditorState({
    editor,
    selector: () =>
      editor
        ? {
            active: editor.isActive("link"),
            can: editor.can().chain().setLink({ href: "#" }).run(),
          }
        : null,
  });
  const isDisabled = disabled || !editable || !state?.can;

  const [prevSync, setPrevSync] = React.useState<{
    open: boolean;
    editor: TiptapEditor | null;
  }>({ open: false, editor: null });
  if (open !== prevSync.open || editor !== prevSync.editor) {
    setPrevSync({ open, editor });
    if (open) {
      setUrl((editor?.getAttributes("link").href as string | undefined) ?? "");
      setInvalid(false);
    }
  }

  const onOpenChangeRef = useValueAsRef(onOpenChange);
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (next) {
        focusEditorOnCloseRef.current = false;
        outsidePressRef.current = false;
      }
      if (openProp === undefined) setUncontrolledOpen(next);
      onOpenChangeRef.current?.(next);
    },
    [openProp, onOpenChangeRef],
  );

  const isDisabledRef = useValueAsRef(isDisabled);
  React.useEffect(() => {
    const opener = (): LinkOpenResult => {
      if (!triggerRef.current?.isConnected) return "absent";
      if (isDisabledRef.current) return "disabled";
      setOpen(true);
      focusEditorOnCloseRef.current = true;
      return "opened";
    };
    linkOpeners.add(opener);
    return () => {
      linkOpeners.delete(opener);
    };
  }, [isDisabledRef, linkOpeners, setOpen]);

  const onApply = React.useCallback(
    (href: string) => {
      if (!editor) return;
      const trimmed = href.trim();
      const normalized = normalizeHref(trimmed);
      if (
        trimmed &&
        (/\s/.test(trimmed) || !editor.can().setLink({ href: normalized }))
      ) {
        setInvalid(true);
        return;
      }
      const chain = editor.chain().focus().extendMarkRange("link");
      if (!trimmed) {
        chain.unsetLink().run();
      } else if (editor.state.selection.empty && !editor.isActive("link")) {
        chain
          .insertContent({
            type: "text",
            text: trimmed,
            marks: [{ type: "link", attrs: { href: normalized } }],
          })
          .command(moveCaretPastLink)
          .run();
      } else {
        chain.setLink({ href: normalized }).command(moveCaretPastLink).run();
      }
      focusEditorOnCloseRef.current = true;
      setOpen(false);
    },
    [editor, setOpen],
  );

  return (
    <Popover
      open={open}
      onOpenChange={(next, details) => {
        outsidePressRef.current = !next && details.reason === "outside-press";
        if (!next && details.reason === "escape-key") {
          focusEditorOnCloseRef.current = true;
        }
        setOpen(next);
      }}
    >
      <PopoverTrigger
        disabled={isDisabled}
        focusableWhenDisabled
        render={
          <EditorButton
            ref={triggerRef}
            data-slot="editor-link"
            aria-label={labels.link}
            pressed={state?.active ?? false}
            disabled={isDisabled}
            {...props}
          >
            {children ?? (
              <IconPlaceholder
                lucide="LinkIcon"
                tabler="IconLink"
                hugeicons="Link01Icon"
                phosphor="LinkIcon"
                remixicon="RiLink"
              />
            )}
          </EditorButton>
        }
      />
      <PopoverContent
        align="start"
        data-slot="editor-link-content"
        className="cn-editor-link-content"
        collisionPadding={8}
        initialFocus={() => inputRef.current}
        finalFocus={() => {
          const focusEditor = focusEditorOnCloseRef.current;
          focusEditorOnCloseRef.current = false;
          const isOutsidePress = outsidePressRef.current;
          outsidePressRef.current = false;
          if (isOutsidePress) return null;
          return focusEditor ? editor?.view.dom : triggerRef.current;
        }}
      >
        <form
          className="cn-editor-link-form flex items-center"
          onSubmit={(event) => {
            event.preventDefault();
            onApply(url);
          }}
        >
          <Input
            ref={inputRef}
            aria-label={labels.linkUrl}
            inputMode="url"
            autoComplete="off"
            placeholder={labels.linkPlaceholder}
            value={url}
            aria-invalid={invalid || undefined}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
              setUrl(event.target.value);
              setInvalid(false);
            }}
            className="cn-editor-link-input"
          />
          <Button
            type="submit"
            variant="ghost"
            size="icon-sm"
            aria-label={labels.applyLink}
          >
            <IconPlaceholder
              lucide="CornerDownLeftIcon"
              tabler="IconCornerDownLeft"
              hugeicons="ArrowTurnBackwardIcon"
              phosphor="ArrowElbowDownLeftIcon"
              remixicon="RiCornerDownLeftLine"
            />
          </Button>
          {state?.active && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={labels.removeLink}
              onClick={() => onApply("")}
            >
              <IconPlaceholder
                lucide="UnlinkIcon"
                tabler="IconUnlink"
                hugeicons="Unlink01Icon"
                phosphor="LinkBreakIcon"
                remixicon="RiLinkUnlink"
              />
            </Button>
          )}
        </form>
      </PopoverContent>
    </Popover>
  );
}

function EditorUndo({
  disabled,
  children,
  onClick,
  ...props
}: EditorButtonProps) {
  const { editor, labels, editable } = useEditorContext(UNDO_NAME);
  const can = useEditorState({
    editor,
    selector: () => editor?.can().undo() ?? false,
  });

  return (
    <EditorButton
      aria-label={labels.undo}
      disabled={disabled || !editable || !can}
      data-slot="editor-undo"
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        editor?.chain().focus().undo().run();
      }}
    >
      {children ?? (
        <IconPlaceholder
          lucide="Undo2Icon"
          tabler="IconArrowBackUp"
          hugeicons="Undo02Icon"
          phosphor="ArrowUUpLeftIcon"
          remixicon="RiArrowGoBackLine"
          className="cn-rtl-flip"
        />
      )}
    </EditorButton>
  );
}

function EditorRedo({
  disabled,
  children,
  onClick,
  ...props
}: EditorButtonProps) {
  const { editor, labels, editable } = useEditorContext(REDO_NAME);
  const can = useEditorState({
    editor,
    selector: () => editor?.can().redo() ?? false,
  });

  return (
    <EditorButton
      aria-label={labels.redo}
      disabled={disabled || !editable || !can}
      data-slot="editor-redo"
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        editor?.chain().focus().redo().run();
      }}
    >
      {children ?? (
        <IconPlaceholder
          lucide="Redo2Icon"
          tabler="IconArrowForwardUp"
          hugeicons="Redo02Icon"
          phosphor="ArrowUUpRightIcon"
          remixicon="RiArrowGoForwardLine"
          className="cn-rtl-flip"
        />
      )}
    </EditorButton>
  );
}

interface FloatingOptions {
  side?: Side;
  sideOffset?: number;
  align?: Align;
  alignOffset?: number;
  avoidCollisions?: boolean;
  collisionPadding?: number;
  portalContainer?: Element | DocumentFragment | null;
}

function useEditorFloating(
  open: boolean,
  editor: TiptapEditor | null,
  getRect: () => DOMRect | null,
  boundary: Element | null,
  {
    side = "top",
    sideOffset = 8,
    align = "center",
    alignOffset = 0,
    avoidCollisions = true,
    collisionPadding = 8,
  }: FloatingOptions,
) {
  const reference = React.useMemo(
    () =>
      open && editor
        ? {
            getBoundingClientRect: () =>
              getRect() ?? new DOMRect(-9999, -9999, 0, 0),
            contextElement: editor.view.dom,
          }
        : null,
    [open, editor, getRect],
  );

  const {
    refs: { setFloating },
    placement,
    floatingStyles,
    isPositioned,
    middlewareData,
    update,
  } = useFloating({
    open: !!reference,
    placement: align === "center" ? side : `${side}-${align}`,
    strategy: "fixed",
    middleware: [
      offset({ mainAxis: sideOffset, alignmentAxis: alignOffset }),
      avoidCollisions &&
        flip({ padding: collisionPadding, boundary: boundary ?? undefined }),
      avoidCollisions &&
        shift({ padding: collisionPadding, boundary: boundary ?? undefined }),
      hide({ strategy: "referenceHidden", boundary: boundary ?? undefined }),
    ],
    whileElementsMounted: autoUpdate,
    elements: { reference },
  });

  const placedSide = placement.split("-")[0] as Side;
  const hidden = !isPositioned || middlewareData.hide?.referenceHidden;

  return {
    setFloating,
    update,
    side: placedSide,
    style: {
      ...floatingStyles,
      visibility: hidden ? "hidden" : undefined,
    } satisfies React.CSSProperties,
  };
}

interface EditorBubbleMenuProps
  extends
    Omit<React.ComponentProps<typeof Toolbar>, "orientation">,
    FloatingOptions {}

function EditorBubbleMenu({
  side,
  sideOffset,
  align,
  alignOffset,
  avoidCollisions,
  collisionPadding,
  portalContainer,
  render,
  className,
  onFocus,
  onBlur,
  onKeyDown,
  onMouseDown,
  ...props
}: EditorBubbleMenuProps) {
  const { editor, labels, editable } = useEditorContext(BUBBLE_MENU_NAME);
  const [hasFocus, setHasFocus] = React.useState(false);
  const state = useEditorState({
    editor,
    selector: () => {
      if (!editor) return null;
      const { selection, doc } = editor.state;
      const { from, to, empty } = selection;
      return {
        from,
        to,
        focused: editor.isFocused,
        visible:
          !empty &&
          !(selection instanceof NodeSelection) &&
          !editor.isActive("codeBlock") &&
          doc.textBetween(from, to, " ").trim().length > 0,
      };
    },
  });

  const open = editable && !!state?.visible && (state.focused || hasFocus);
  const contentElement = editor?.view.dom.parentElement ?? null;
  const getSelectionRect = React.useCallback(() => {
    if (!editor) return null;
    const { from, to, head } = editor.state.selection;
    const rect = posToDOMRect(editor.view, from, to);
    const headRect = posToDOMRect(editor.view, head, head);
    return rect.height > headRect.height * 1.5 ? headRect : rect;
  }, [editor]);
  const blurTimeoutRef = React.useRef<number | null>(null);

  if (!state?.visible && hasFocus) setHasFocus(false);

  React.useEffect(
    () => () => {
      if (blurTimeoutRef.current) window.clearTimeout(blurTimeoutRef.current);
    },
    [],
  );

  const {
    setFloating,
    update,
    side: placedSide,
    style,
  } = useEditorFloating(open, editor, getSelectionRect, contentElement, {
    side,
    sideOffset,
    align,
    alignOffset,
    avoidCollisions,
    collisionPadding,
  });

  React.useEffect(() => {
    if (open) update();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- the menu follows the selection as it moves
  }, [open, update, state?.from, state?.to]);

  if (!open || typeof document === "undefined") return null;

  return ReactDOM.createPortal(
    <div
      ref={setFloating}
      data-slot="editor-bubble-menu-positioner"
      style={style}
      className="z-50"
    >
      <Toolbar
        orientation="horizontal"
        aria-label={labels.toolbar}
        data-side={placedSide}
        data-state="open"
        {...props}
        render={renderWithSlot("editor-bubble-menu", render, <div />)}
        className={cn(
          "cn-editor-bubble-menu cn-menu-target cn-menu-translucent flex items-center",
          className,
        )}
        onMouseDown={(event: React.MouseEvent<HTMLDivElement>) => {
          onMouseDown?.(event);
          if (!(event.target instanceof HTMLInputElement)) {
            event.preventDefault();
          }
        }}
        onFocus={(event: React.FocusEvent<HTMLDivElement>) => {
          onFocus?.(event);
          if (blurTimeoutRef.current) {
            window.clearTimeout(blurTimeoutRef.current);
          }
          setHasFocus(true);
        }}
        onBlur={(event: React.FocusEvent<HTMLDivElement>) => {
          onBlur?.(event);
          blurTimeoutRef.current = window.setTimeout(() => setHasFocus(false));
        }}
        onKeyDown={(event: React.KeyboardEvent<HTMLDivElement>) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === "Escape") {
            event.preventDefault();
            editor?.commands.focus();
          }
        }}
      />
    </div>,
    portalContainer ?? document.body,
  );
}

interface EditorSlashMenuItemData {
  value: string;
  label: string;
  description?: string;
  keywords?: string[];
  icon?: React.ReactNode;
  onSelect: (props: { editor: TiptapEditor; range: Range }) => void;
}

function getDefaultSlashMenuItems(
  labels: EditorLabels,
): EditorSlashMenuItemData[] {
  return [
    ...BLOCKS.map((block) => ({
      value: block,
      label: labels[block],
      icon: <EditorIcon name={block} />,
      onSelect: ({ editor, range }: { editor: TiptapEditor; range: Range }) => {
        BLOCK_COMMANDS[block]
          .set(editor.chain().focus().deleteRange(range))
          .run();
      },
    })),
    {
      value: "horizontalRule",
      label: labels.horizontalRule,
      keywords: ["hr", "separator", "line"],
      icon: <EditorIcon name="horizontalRule" />,
      onSelect: ({ editor, range }) => {
        editor.chain().focus().deleteRange(range).setHorizontalRule().run();
      },
    },
  ];
}

const OBJECT_REPLACEMENT = "￼";

function toInserted(text: string, length: number) {
  // Offsets are document positions, so block boundaries count toward the inserted length.
  return text.length === length ? text : OBJECT_REPLACEMENT.repeat(length);
}

interface TextChange {
  range: { start: number; end: number };
  inserted: string;
}

function getDiffChange(transaction: Transaction): TextChange[] {
  const before = transaction.before;
  const after = transaction.doc;
  const start = before.content.findDiffStart(after.content);
  if (start === null) return [];
  const ends = before.content.findDiffEnd(after.content);
  if (!ends) return [];
  // An ambiguous diff can end before it starts; shift both ends past it as ProseMirror does.
  const overlap = Math.max(0, start - Math.min(ends.a, ends.b));
  const insertedEnd = ends.b + overlap;
  return [
    {
      range: { start, end: ends.a + overlap },
      inserted: toInserted(
        after.textBetween(start, insertedEnd, "", OBJECT_REPLACEMENT),
        insertedEnd - start,
      ),
    },
  ];
}

function getChangedText(transaction: Transaction): TextChange[] {
  // A synced value replaces the whole document, so only a diff shows what changed.
  if (transaction.getMeta(BYPASS_LIMIT_META)) {
    return getDiffChange(transaction);
  }
  return transaction.steps.flatMap((step, index) => {
    const doc = transaction.docs[index + 1] ?? transaction.doc;
    const changes: TextChange[] = [];
    // Later ranges go first, so each one's positions still hold when it applies.
    step.getMap().forEach((oldStart, oldEnd, newStart, newEnd) => {
      changes.unshift({
        range: { start: oldStart, end: oldEnd },
        inserted: toInserted(
          doc.textBetween(newStart, newEnd, "", OBJECT_REPLACEMENT),
          newEnd - newStart,
        ),
      });
    });
    return changes;
  });
}

function createEditorAdapter(editor: TiptapEditor): TextEditorAdapter {
  return {
    get element() {
      return editor.isDestroyed ? undefined : editor.view.dom;
    },
    textBefore: (length) => {
      const { $head } = editor.state.selection;
      if (!$head.parent.isTextblock || $head.parent.type.spec.code) {
        return null;
      }
      const start = $head.start();
      const from = Math.max(start, $head.pos - length);
      const text = editor.state.doc.textBetween(
        from,
        $head.pos,
        "\n",
        OBJECT_REPLACEMENT,
      );
      // The block's opening token reads as a line break, so a trigger at its start matches.
      if (from > start || text.length >= length) return { text, offset: from };
      return { text: `\n${text}`, offset: from - 1 };
    },
    selection: () => {
      if (editor.isDestroyed || !editor.view.hasFocus()) return null;
      const { from, to } = editor.state.selection;
      return { start: from, end: to };
    },
    rectAt: (offset) => {
      try {
        const rect = posToDOMRect(editor.view, offset, offset);
        return {
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height,
        };
      } catch {
        return null;
      }
    },
    replace: (range, content) => {
      editor
        .chain()
        .focus()
        .insertContentAt(
          { from: range.start, to: range.end },
          typeof content === "string" ? content : content.label,
        )
        .run();
    },
    subscribe: (listener) => {
      const onTransaction = ({ transaction }: { transaction: Transaction }) => {
        if (transaction.docChanged) {
          const changes = getChangedText(transaction);
          const user = !transaction.getMeta(BYPASS_LIMIT_META);
          for (const change of changes) {
            listener({ type: "input", ...change, user });
          }
          if (changes.length > 0) return;
        }
        if (transaction.selectionSet || transaction.docChanged) {
          listener({ type: "selection" });
        }
      };
      const onFocusChange = () => listener({ type: "selection" });
      const onCompositionStart = () => listener({ type: "compositionstart" });
      const onCompositionEnd = () => listener({ type: "compositionend" });
      const dom = editor.view.dom;
      editor.on("transaction", onTransaction);
      editor.on("focus", onFocusChange);
      editor.on("blur", onFocusChange);
      dom.addEventListener("compositionstart", onCompositionStart);
      dom.addEventListener("compositionend", onCompositionEnd);
      return () => {
        editor.off("transaction", onTransaction);
        editor.off("focus", onFocusChange);
        editor.off("blur", onFocusChange);
        dom.removeEventListener("compositionstart", onCompositionStart);
        dom.removeEventListener("compositionend", onCompositionEnd);
      };
    },
    composing: () => editor.view.composing,
  };
}

interface EditorSlashMenuProps
  extends
    Omit<DivProps, "children">,
    Omit<FloatingOptions, "side" | "avoidCollisions"> {
  items?:
    | EditorSlashMenuItemData[]
    | ((defaultItems: EditorSlashMenuItemData[]) => EditorSlashMenuItemData[]);
  char?: string;
  side?: "top" | "bottom";
  children?: (item: EditorSlashMenuItemData) => React.ReactNode;
}

function EditorSlashMenu({
  items: itemsProp,
  char = "/",
  side = "bottom",
  sideOffset = 4,
  align = "start",
  alignOffset,
  collisionPadding = 8,
  portalContainer,
  render,
  className,
  children,
  onMouseDown,
  ...props
}: EditorSlashMenuProps) {
  const { editor, labels } = useEditorContext(SLASH_MENU_NAME);
  const adapter = React.useMemo(
    () => (editor ? createEditorAdapter(editor) : undefined),
    [editor],
  );

  const items = React.useMemo(() => {
    const defaults = getDefaultSlashMenuItems(labels);
    if (!itemsProp) return defaults;
    return typeof itemsProp === "function" ? itemsProp(defaults) : itemsProp;
  }, [itemsProp, labels]);
  const itemsByValue = React.useMemo(
    () => new Map(items.map((item) => [item.value, item])),
    [items],
  );
  const openRef = React.useRef(false);
  const pluginId = React.useId();

  React.useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const key = new PluginKey(`editorSlashMenu${pluginId.replace(/\W/g, "")}`);
    // ProseMirror's Escape binding would prevent the key before the menu's dismissal sees it.
    const plugin = new Plugin({
      key,
      props: {
        handleDOMEvents: {
          keydown: (_view, event) => openRef.current && event.key === "Escape",
        },
      },
    });
    editor.registerPlugin(plugin, (plugin, plugins) => [plugin, ...plugins]);
    return () => {
      if (!editor.isDestroyed) editor.unregisterPlugin(key);
    };
  }, [editor, pluginId]);

  const triggers = React.useMemo(
    () => [
      {
        char,
        items: items.map((item) => ({
          value: item.value,
          label: item.label,
          keywords: [item.value, ...(item.keywords ?? [])],
        })),
      },
    ],
    [char, items],
  );

  return (
    <TriggerMenu
      editor={adapter}
      triggers={triggers}
      container={portalContainer}
      onOpenChange={(open) => {
        openRef.current = open;
      }}
      onSelect={(value, details) => {
        details.preventDefault();
        const item = itemsByValue.get(value);
        if (!editor || !item) return;
        item.onSelect({
          editor,
          range: { from: details.match.start, to: details.match.end },
        });
      }}
    >
      <TriggerMenuStatus className="sr-only" />
      <TriggerMenuContent
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        data-state="open"
        {...props}
        render={renderWithSlot("editor-slash-menu", render, <div />)}
        className={cn(
          "cn-editor-slash-menu cn-menu-target cn-menu-translucent z-50 flex flex-col overflow-y-auto",
          className,
        )}
        onMouseDown={(event: React.MouseEvent<HTMLDivElement>) => {
          onMouseDown?.(event);
          event.preventDefault();
        }}
      >
        <TriggerMenuEmpty
          render={renderWithSlot("editor-slash-menu-empty", undefined, <div />)}
          className="cn-editor-slash-menu-empty not-data-empty:hidden"
        >
          {labels.noResults}
        </TriggerMenuEmpty>
        <TriggerMenuList aria-label={labels.commands} className="flex flex-col">
          {(state) =>
            (state.items as TriggerMenuDataItem[]).map((data) => {
              const item = itemsByValue.get(data.value);
              if (!item) return null;
              return (
                <React.Fragment key={item.value}>
                  {children ? (
                    children(item)
                  ) : (
                    <EditorSlashMenuItem item={item} />
                  )}
                </React.Fragment>
              );
            })
          }
        </TriggerMenuList>
      </TriggerMenuContent>
    </TriggerMenu>
  );
}

interface EditorSlashMenuItemProps extends Omit<
  DivProps,
  "onSelect" | "children"
> {
  item: EditorSlashMenuItemData;
  children?: React.ReactNode;
}

function EditorSlashMenuItem({
  item,
  render,
  className,
  children,
  ...props
}: EditorSlashMenuItemProps) {
  return (
    <TriggerMenuItem
      value={item.value}
      label={item.label}
      keywords={[item.value, ...(item.keywords ?? [])]}
      {...props}
      render={renderWithSlot("editor-slash-menu-item", render, <div />)}
      className={cn(
        "cn-editor-slash-menu-item flex cursor-default items-center select-none",
        className,
      )}
    >
      {children ?? (
        <>
          {item.icon && (
            <TriggerMenuItemIcon
              render={renderWithSlot(
                "editor-slash-menu-item-icon",
                undefined,
                <span />,
              )}
              className="cn-editor-slash-menu-item-icon flex shrink-0 items-center justify-center"
            >
              {item.icon}
            </TriggerMenuItemIcon>
          )}
          <span className="flex min-w-0 flex-col">
            <span className="truncate">{item.label}</span>
            {item.description && (
              <span
                data-slot="editor-slash-menu-item-description"
                className="cn-editor-slash-menu-item-description truncate"
              >
                {item.description}
              </span>
            )}
          </span>
        </>
      )}
    </TriggerMenuItem>
  );
}

interface EditorCharacterCountProps extends Omit<DivProps, "children"> {
  mode?: "characters" | "words";
  children?: (count: {
    characters: number;
    words: number;
    limit?: number;
  }) => React.ReactNode;
}

function EditorCharacterCount({
  mode = "characters",
  render,
  className,
  children,
  ...props
}: EditorCharacterCountProps) {
  const { editor, limit } = useEditorContext(CHARACTER_COUNT_NAME);
  const count = useEditorState({
    editor,
    selector: () => ({
      characters: editor?.storage.characterCount.characters() ?? 0,
      words: editor?.storage.characterCount.words() ?? 0,
    }),
  }) ?? { characters: 0, words: 0 };
  const isLimit =
    mode === "characters" && limit !== undefined && count.characters >= limit;

  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "editor-character-count",
        "data-limit": isLimit ? "" : undefined,
        className: cn("cn-editor-character-count tabular-nums", className),
        children: children
          ? children({ ...count, limit })
          : mode === "words"
            ? count.words
            : limit !== undefined
              ? `${count.characters}/${limit}`
              : count.characters,
      },
      props,
    ),
    render,
  );
}

export {
  Editor,
  EditorContent,
  EditorToolbar,
  EditorToolbarSeparator,
  EditorMark,
  EditorBlock,
  EditorBlockSelect,
  EditorLink,
  EditorUndo,
  EditorRedo,
  EditorBubbleMenu,
  EditorSlashMenu,
  EditorSlashMenuItem,
  EditorCharacterCount,
  useEditorInstance,
  getDefaultSlashMenuItems,
  type EditorSlashMenuItemData,
};
