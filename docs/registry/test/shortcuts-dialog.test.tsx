import { Store, useStore } from "@base-ui/utils/store";
import "@testing-library/jest-dom/vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";

import BaseDemo from "@/registry/bases/base/examples/shortcuts-dialog-demo";
import * as BaseKbd from "@/registry/bases/base/ui/kbd-shortcut";
import * as BaseRecorder from "@/registry/bases/base/ui/shortcut-recorder";
import * as BaseDialog from "@/registry/bases/base/ui/shortcuts-dialog";
import RadixDemo from "@/registry/bases/radix/examples/shortcuts-dialog-demo";
import * as RadixKbd from "@/registry/bases/radix/ui/kbd-shortcut";
import * as RadixRecorder from "@/registry/bases/radix/ui/shortcut-recorder";
import * as RadixDialog from "@/registry/bases/radix/ui/shortcuts-dialog";
import UiSdkDemo from "@/registry/bases/ui-sdk/examples/shortcuts-dialog-demo";
import * as UiSdkKbd from "@/registry/bases/ui-sdk/ui/kbd-shortcut";
import * as UiSdkRecorder from "@/registry/bases/ui-sdk/ui/shortcut-recorder";
import * as UiSdkDialog from "@/registry/bases/ui-sdk/ui/shortcuts-dialog";

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.getAnimations ??= () => [];
  HTMLElement.prototype.showPopover ??= function () {};
  HTMLElement.prototype.hidePopover ??= function () {};

  // jsdom can't open a popover, so its stylesheet keeps the UI SDK dialog hidden.
  const openPopoverStyle = document.createElement("style");
  openPopoverStyle.textContent =
    "[popover][data-open] { display: block !important; }";
  document.head.append(openPopoverStyle);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function pressKey(init: KeyboardEventInit) {
  const element = document.activeElement ?? document.body;
  return fireEvent.keyDown(element, init);
}

const ctrlK = { key: "k", code: "KeyK", ctrlKey: true };
const ctrlJ = { key: "j", code: "KeyJ", ctrlKey: true };
const escape = { key: "Escape", code: "Escape" };

const bases = [
  ["radix", RadixKbd, RadixRecorder, RadixDialog],
  ["base", BaseKbd, BaseRecorder, BaseDialog],
  ["ui-sdk", UiSdkKbd, UiSdkRecorder, UiSdkDialog],
] as const;

describe.each(bases)("KbdShortcut (%s)", (_, kbd) => {
  test("shows a cap per key and says their names", () => {
    const { container } = render(<kbd.KbdShortcut keys="mod+shift+/ mod+y" />);
    const caps = [...container.querySelectorAll('[data-slot="kbd"]')];
    expect(caps.map((cap) => cap.textContent)).toEqual([
      "Ctrl",
      "Shift",
      "/",
      "Ctrl",
      "Y",
    ]);
    expect(caps.every((cap) => cap.ariaHidden === "true")).toBe(true);
    expect(screen.getByText("Control Shift Slash")).toBeInTheDocument();
    expect(screen.getByText("Control Y")).toBeInTheDocument();
    expect(container).toHaveTextContent("or");
  });

  test("uses Apple symbols on Apple devices", () => {
    vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
    const { container } = render(<kbd.KbdShortcut keys="mod+shift+z" />);
    const caps = [...container.querySelectorAll('[data-slot="kbd"]')];
    expect(caps.map((cap) => cap.textContent)).toEqual(["⌘", "⇧", "Z"]);
    expect(screen.getByText("Command Shift Z")).toBeInTheDocument();
  });

  test("shows a gesture after the keys", () => {
    const { container } = render(
      <kbd.KbdShortcut keys="shift">click</kbd.KbdShortcut>,
    );
    expect(container).toHaveTextContent("ShiftShiftclick");
  });
});

describe.each(bases)("ShortcutRecorder (%s)", (_, _kbd, ui) => {
  function renderRecorder(
    props: Partial<BaseRecorder.ShortcutRecorderProps> = {},
  ) {
    render(
      <>
        <span id="label">Command menu</span>
        <ui.ShortcutRecorder defaultValue="mod+k" {...props}>
          <ui.ShortcutRecorderTrigger aria-labelledby="label" />
          <ui.ShortcutRecorderClear />
          <ui.ShortcutRecorderMessage>Idle</ui.ShortcutRecorderMessage>
        </ui.ShortcutRecorder>
      </>,
    );
    return screen.getByRole("button", { name: /^Command menu/ });
  }

  test("names the trigger with its label and keys", () => {
    expect(renderRecorder()).toHaveAccessibleName("Command menu Control K");
  });

  test("records the pressed keys and keeps focus", () => {
    const onValueChange = vi.fn();
    const onPageKeyDown = vi.fn();
    document.addEventListener("keydown", onPageKeyDown, true);
    const trigger = renderRecorder({ onValueChange });

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("data-recording");
    expect(screen.getByRole("status")).toHaveTextContent("Press the new keys");

    pressKey({ key: "Control", code: "ControlLeft", ctrlKey: true });
    expect(trigger).toHaveAttribute("data-recording");
    expect(pressKey(ctrlJ)).toBe(false);

    expect(onValueChange.mock.calls).toEqual([["mod+j"]]);
    expect(trigger).toHaveAccessibleName("Command menu Control J");
    expect(trigger).not.toHaveAttribute("data-recording");
    expect(trigger).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Idle");
    expect(onPageKeyDown).not.toHaveBeenCalled();
    document.removeEventListener("keydown", onPageKeyDown, true);
  });

  test("keeps recording when the keys are refused", () => {
    const onValueChange = vi.fn();
    const trigger = renderRecorder({
      defaultValue: "mod+s",
      onValueChange,
      validate: (value) => value === "mod+k" && "Already used by Search.",
    });

    fireEvent.click(trigger);
    pressKey(ctrlK);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Already used by Search.",
    );
    expect(trigger).toHaveAttribute("data-recording");
    expect(onValueChange).not.toHaveBeenCalled();

    pressKey(ctrlJ);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("mod+j");
  });

  test("says when a key can't be a shortcut", () => {
    fireEvent.click(renderRecorder());
    pressKey({ key: "Unidentified" });
    expect(screen.getByRole("status")).toHaveTextContent(
      "That key can't be a shortcut.",
    );
  });

  test.each([
    ["Escape", (_trigger: HTMLElement) => pressKey(escape)],
    ["Tab", (_trigger: HTMLElement) => pressKey({ key: "Tab", code: "Tab" })],
    ["blur", (trigger: HTMLElement) => act(() => trigger.blur())],
  ])("%s keeps the old keys", (_name, cancel) => {
    const onValueChange = vi.fn();
    const onRecordingChange = vi.fn();
    const trigger = renderRecorder({ onValueChange, onRecordingChange });
    fireEvent.click(trigger);
    cancel(trigger);
    expect(trigger).toHaveAccessibleName("Command menu Control K");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onRecordingChange.mock.calls).toEqual([[true], [false]]);
  });

  test("Delete and the clear button remove the keys", () => {
    const onValueChange = vi.fn();
    const trigger = renderRecorder({ onValueChange });
    fireEvent.click(trigger);
    pressKey({ key: "Delete", code: "Delete" });
    expect(onValueChange).toHaveBeenLastCalledWith("");
    expect(trigger).toHaveAccessibleName("Command menu None");

    fireEvent.click(trigger);
    pressKey(ctrlJ);
    fireEvent.click(screen.getByRole("button", { name: "Clear shortcut" }));
    expect(onValueChange).toHaveBeenLastCalledWith("");
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Clear shortcut" })).toBeNull();
  });

  test("ignores the repeats of the key that started it", () => {
    const onValueChange = vi.fn();
    fireEvent.click(renderRecorder({ onValueChange }));
    pressKey({ key: "Enter", code: "Enter", repeat: true });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("keeps the repeats of a recorded key from the page", () => {
    const onPageKeyDown = vi.fn();
    document.addEventListener("keydown", onPageKeyDown);
    fireEvent.click(renderRecorder());
    pressKey(ctrlJ);
    expect(pressKey({ ...ctrlJ, repeat: true })).toBe(false);
    expect(onPageKeyDown).not.toHaveBeenCalled();

    fireEvent.keyUp(document.body, ctrlJ);
    pressKey(ctrlJ);
    expect(onPageKeyDown).toHaveBeenCalledOnce();
    document.removeEventListener("keydown", onPageKeyDown);
  });

  test.each(["disabled", "unmounted"])(
    "ends the recording when it's %s",
    (change) => {
      const onRecordingChange = vi.fn();
      const onMessageChange = vi.fn();
      function Recorder({ disabled = false }) {
        return (
          <ui.ShortcutRecorder
            disabled={disabled}
            onRecordingChange={onRecordingChange}
            onMessageChange={onMessageChange}
          >
            <ui.ShortcutRecorderTrigger />
          </ui.ShortcutRecorder>
        );
      }
      const { rerender, unmount } = render(<Recorder />);
      fireEvent.click(screen.getByRole("button"));
      if (change === "disabled") rerender(<Recorder disabled />);
      else unmount();
      expect(onRecordingChange.mock.calls).toEqual([[true], [false]]);
      expect(onMessageChange).toHaveBeenLastCalledWith(null);
    },
  );

  test("ends the recording once when saving unmounts it", () => {
    const onRecordingChange = vi.fn();
    function Recorder() {
      const [isEditing, setIsEditing] = React.useState(true);
      if (!isEditing) return null;
      return (
        <ui.ShortcutRecorder
          onValueChange={() => setIsEditing(false)}
          onRecordingChange={onRecordingChange}
        >
          <ui.ShortcutRecorderTrigger />
        </ui.ShortcutRecorder>
      );
    }
    render(<Recorder />);
    fireEvent.click(screen.getByRole("button"));
    pressKey(ctrlJ);
    expect(screen.queryByRole("button")).toBeNull();
    expect(onRecordingChange.mock.calls).toEqual([[true], [false]]);
  });

  test("keeps a controlled value the parent rejects", () => {
    const trigger = renderRecorder({ value: "mod+k", defaultValue: undefined });
    fireEvent.click(trigger);
    pressKey(ctrlJ);
    expect(trigger).toHaveAccessibleName("Command menu Control K");
  });

  test("doesn't record while disabled", () => {
    const trigger = renderRecorder({ disabled: true });
    expect(trigger).toBeDisabled();
    fireEvent.click(trigger);
    expect(trigger).not.toHaveAttribute("data-recording");
  });
});

describe.each(bases)("ShortcutsDialog (%s)", (_, kbd, _recorder, ui) => {
  function Example() {
    const [keys, setKeys] = React.useState("mod+k");
    const [status, setStatus] = React.useState("");

    return (
      <ui.ShortcutsDialog>
        <ui.ShortcutsDialogTrigger>Open</ui.ShortcutsDialogTrigger>
        <ui.ShortcutsDialogContent>
          <ui.ShortcutsDialogTitle>Keyboard shortcuts</ui.ShortcutsDialogTitle>
          <ui.ShortcutsDialogInput>
            <ui.ShortcutsDialogCount />
          </ui.ShortcutsDialogInput>
          <ui.ShortcutsDialogFilter>
            <ui.ShortcutsDialogFilterItem>All</ui.ShortcutsDialogFilterItem>
            <ui.ShortcutsDialogFilterItem value="map">
              Map
            </ui.ShortcutsDialogFilterItem>
          </ui.ShortcutsDialogFilter>
          <ui.ShortcutsDialogList>
            <ui.ShortcutsDialogEmpty>
              {(query) => `Nothing for ${query}`}
            </ui.ShortcutsDialogEmpty>
            <ui.ShortcutsDialogGroup value="editor" heading="Editor">
              <ui.ShortcutsDialogItem>
                <ui.ShortcutsDialogItemLabel>Undo</ui.ShortcutsDialogItemLabel>
                <ui.ShortcutsDialogItemKeys>
                  <kbd.KbdShortcut keys="mod+z" />
                </ui.ShortcutsDialogItemKeys>
              </ui.ShortcutsDialogItem>
              <ui.ShortcutsDialogItem keywords={[keys]}>
                <ui.ShortcutsDialogItemLabel>
                  Resize
                </ui.ShortcutsDialogItemLabel>
                <ui.ShortcutsDialogItemKeys>
                  <ui.ShortcutsDialogRecorder
                    value={keys}
                    onValueChange={(value) => {
                      setKeys(value);
                      setStatus(`Saved ${value}`);
                    }}
                  />
                </ui.ShortcutsDialogItemKeys>
              </ui.ShortcutsDialogItem>
            </ui.ShortcutsDialogGroup>
            <ui.ShortcutsDialogGroup value="map" heading="Map">
              <ui.ShortcutsDialogItem keywords={["multiple"]}>
                <ui.ShortcutsDialogItemLabel>
                  Add to the selection
                </ui.ShortcutsDialogItemLabel>
                <ui.ShortcutsDialogItemKeys>
                  <kbd.KbdShortcut keys="shift">click</kbd.KbdShortcut>
                </ui.ShortcutsDialogItemKeys>
              </ui.ShortcutsDialogItem>
            </ui.ShortcutsDialogGroup>
          </ui.ShortcutsDialogList>
          <ui.ShortcutsDialogStatus>
            {status || "Idle"}
          </ui.ShortcutsDialogStatus>
        </ui.ShortcutsDialogContent>
      </ui.ShortcutsDialog>
    );
  }

  async function open() {
    render(<Example />);
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    return screen.findByRole("dialog", { name: "Keyboard shortcuts" });
  }

  function getShown(dialog: HTMLElement) {
    return within(dialog)
      .queryAllByRole("term")
      .map((term) => term.textContent);
  }

  function search(dialog: HTMLElement, value: string) {
    fireEvent.change(within(dialog).getByRole("searchbox"), {
      target: { value },
    });
    return getShown(dialog);
  }

  test("focuses the search and lists the shortcuts", async () => {
    const dialog = await open();
    await waitFor(() =>
      expect(within(dialog).getByRole("searchbox")).toHaveFocus(),
    );
    expect(getShown(dialog)).toEqual([
      "Undo",
      "Resize",
      "Add to the selection",
    ]);
  });

  test("searches actions, keys, headings and keywords", async () => {
    const dialog = await open();
    expect(search(dialog, "sele")).toEqual(["Add to the selection"]);
    expect(search(dialog, "ctrl")).toEqual(["Undo", "Resize"]);
    expect(search(dialog, "control z")).toEqual(["Undo"]);
    expect(search(dialog, "z")).toEqual(["Undo"]);
    expect(search(dialog, "ctrl+z")).toEqual(["Undo"]);
    expect(search(dialog, "ctrl r")).toEqual([]);
    expect(search(dialog, "shift click")).toEqual(["Add to the selection"]);
    expect(search(dialog, "map")).toEqual(["Add to the selection"]);
    expect(search(dialog, "multiple")).toEqual(["Add to the selection"]);
    expect(dialog).toHaveTextContent("1 of 3");
    expect(
      within(dialog).queryByRole("heading", { name: "Editor" }),
    ).toBeNull();
    expect(search(dialog, "change")).toEqual([]);
    expect(dialog).toHaveTextContent("Nothing for change");
  });

  test("counts the matches only while searching", async () => {
    const dialog = await open();
    const count = dialog.querySelector('[data-slot="shortcuts-dialog-count"]');
    expect(count).toHaveAttribute("aria-live", "polite");
    expect(count).toBeEmptyDOMElement();

    fireEvent.click(within(dialog).getByRole("button", { name: "Map" }));
    expect(count).toBeEmptyDOMElement();
    search(dialog, "selection");
    expect(count).toHaveTextContent(/^1 of 3$/);

    fireEvent.click(within(dialog).getByRole("button", { name: "All" }));
    search(dialog, "to");
    expect(count).toHaveTextContent(/^3 of 3$/);
    search(dialog, "  ");
    expect(count).toBeEmptyDOMElement();
    search(dialog, "");
    expect(count).toBeEmptyDOMElement();
    expect(count).toBeInTheDocument();
  });

  test("shows a custom count only while searching", async () => {
    const getCount = vi.fn(
      (count: number, total: number) => `${count} / ${total}`,
    );
    render(
      <ui.ShortcutsDialog defaultOpen>
        <ui.ShortcutsDialogContent>
          <ui.ShortcutsDialogTitle>Keyboard shortcuts</ui.ShortcutsDialogTitle>
          <ui.ShortcutsDialogInput>
            <ui.ShortcutsDialogCount>{getCount}</ui.ShortcutsDialogCount>
          </ui.ShortcutsDialogInput>
          <ui.ShortcutsDialogList>
            <ui.ShortcutsDialogItem>
              <ui.ShortcutsDialogItemLabel>Undo</ui.ShortcutsDialogItemLabel>
            </ui.ShortcutsDialogItem>
          </ui.ShortcutsDialogList>
        </ui.ShortcutsDialogContent>
      </ui.ShortcutsDialog>,
    );
    const dialog = await screen.findByRole("dialog");
    const count = dialog.querySelector('[data-slot="shortcuts-dialog-count"]');
    expect(count).toBeEmptyDOMElement();
    expect(getCount).not.toHaveBeenCalled();
    search(dialog, "redo");
    expect(count).toHaveTextContent(/^0 \/ 1$/);
    search(dialog, "");
    expect(count).toBeEmptyDOMElement();
  });

  test("shows one group at a time", async () => {
    const dialog = await open();
    const all = within(dialog).getByRole("button", { name: "All" });
    const map = within(dialog).getByRole("button", { name: "Map" });
    expect(all).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(map);
    expect(getShown(dialog)).toEqual(["Add to the selection"]);
    expect(map).toHaveAttribute("aria-pressed", "true");
    expect(all).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(map);
    expect(map).toHaveAttribute("aria-pressed", "true");
    expect(search(dialog, "undo")).toEqual([]);

    fireEvent.click(all);
    expect(getShown(dialog)).toEqual(["Undo"]);
  });

  test("filters and searches groups without headings", async () => {
    render(
      <ui.ShortcutsDialog defaultOpen>
        <ui.ShortcutsDialogContent>
          <ui.ShortcutsDialogTitle>Keyboard shortcuts</ui.ShortcutsDialogTitle>
          <ui.ShortcutsDialogInput />
          <ui.ShortcutsDialogFilter>
            <ui.ShortcutsDialogFilterItem>All</ui.ShortcutsDialogFilterItem>
            <ui.ShortcutsDialogFilterItem value="map">
              Map
            </ui.ShortcutsDialogFilterItem>
          </ui.ShortcutsDialogFilter>
          <ui.ShortcutsDialogList>
            <ui.ShortcutsDialogGroup value="editor">
              <ui.ShortcutsDialogItem>
                <ui.ShortcutsDialogItemLabel>Undo</ui.ShortcutsDialogItemLabel>
              </ui.ShortcutsDialogItem>
            </ui.ShortcutsDialogGroup>
            <ui.ShortcutsDialogGroup value="map" aria-label="Map">
              <ui.ShortcutsDialogItem>
                <ui.ShortcutsDialogItemLabel>Pan</ui.ShortcutsDialogItemLabel>
              </ui.ShortcutsDialogItem>
            </ui.ShortcutsDialogGroup>
            <ui.ShortcutsDialogGroup>
              <ui.ShortcutsDialogItem>
                <ui.ShortcutsDialogItemLabel>Quit</ui.ShortcutsDialogItemLabel>
              </ui.ShortcutsDialogItem>
            </ui.ShortcutsDialogGroup>
          </ui.ShortcutsDialogList>
        </ui.ShortcutsDialogContent>
      </ui.ShortcutsDialog>,
    );
    const dialog = await screen.findByRole("dialog");
    expect(getShown(dialog)).toEqual(["Undo", "Pan", "Quit"]);
    expect(within(dialog).queryByRole("heading", { level: 3 })).toBeNull();
    const map = within(dialog).getByRole("region", { name: "Map" });
    expect(getShown(map)).toEqual(["Pan"]);
    expect(search(dialog, "editor")).toEqual(["Undo"]);
    expect(search(dialog, "")).toHaveLength(3);
    fireEvent.click(within(dialog).getByRole("button", { name: "Map" }));
    expect(getShown(dialog)).toEqual(["Pan"]);
  });

  test("changes a row's keys in place", async () => {
    const dialog = await open();
    const button = within(dialog).getByRole("button", { name: /^Resize/ });
    expect(button).toHaveAccessibleName("Resize Control K");
    expect(button).toHaveAccessibleDescription("Change");
    const status = within(dialog)
      .getAllByRole("status")
      .find((element) => element.dataset.slot === "shortcuts-dialog-status");
    expect(status).toHaveTextContent("Idle");

    fireEvent.click(button);
    expect(status).toHaveTextContent("Press the new keys");
    pressKey(ctrlJ);
    expect(button).toHaveAccessibleName("Resize Control J");
    expect(status).toHaveTextContent("Saved mod+j");
    expect(search(dialog, "j")).toEqual(["Resize"]);
  });

  test("searches again when keys change from outside", async () => {
    const store = new Store({ keys: "mod+s" });
    function SaveKeys() {
      const keys = useStore(store, (state) => state.keys);
      return <kbd.KbdShortcut keys={keys} />;
    }

    render(
      <ui.ShortcutsDialog defaultOpen>
        <ui.ShortcutsDialogContent>
          <ui.ShortcutsDialogTitle>Keyboard shortcuts</ui.ShortcutsDialogTitle>
          <ui.ShortcutsDialogInput>
            <ui.ShortcutsDialogCount />
          </ui.ShortcutsDialogInput>
          <ui.ShortcutsDialogList>
            <ui.ShortcutsDialogEmpty>Nothing</ui.ShortcutsDialogEmpty>
            <ui.ShortcutsDialogGroup heading="Editor">
              <ui.ShortcutsDialogItem>
                <ui.ShortcutsDialogItemLabel>Keep</ui.ShortcutsDialogItemLabel>
                <ui.ShortcutsDialogItemKeys>
                  <SaveKeys />
                </ui.ShortcutsDialogItemKeys>
              </ui.ShortcutsDialogItem>
              <ui.ShortcutsDialogItem>
                <ui.ShortcutsDialogItemLabel>Undo</ui.ShortcutsDialogItemLabel>
                <ui.ShortcutsDialogItemKeys>
                  <kbd.KbdShortcut keys="mod+z" />
                </ui.ShortcutsDialogItemKeys>
              </ui.ShortcutsDialogItem>
            </ui.ShortcutsDialogGroup>
          </ui.ShortcutsDialogList>
        </ui.ShortcutsDialogContent>
      </ui.ShortcutsDialog>,
    );
    const dialog = await screen.findByRole("dialog");
    expect(search(dialog, "ctrl j")).toEqual([]);

    await act(async () => store.set("keys", "mod+j"));
    expect(getShown(dialog)).toEqual(["Keep"]);
    expect(dialog).toHaveTextContent("1 of 2");
    expect(dialog).not.toHaveTextContent("Nothing");

    await act(async () => store.set("keys", "mod+s"));
    expect(getShown(dialog)).toEqual([]);
    expect(dialog).toHaveTextContent("Nothing");
  });

  test("keeps the row being changed when it no longer matches", async () => {
    const dialog = await open();
    expect(search(dialog, "ctrl k")).toEqual(["Resize"]);
    const button = within(dialog).getByRole("button", { name: /^Resize/ });

    fireEvent.click(button);
    await act(async () => {
      pressKey(ctrlJ);
    });
    expect(getShown(dialog)).toEqual(["Resize"]);
    expect(button).toHaveFocus();
    expect(search(dialog, "ctrl k ")).toEqual([]);
  });

  test("Escape cancels a recording and leaves the dialog open", async () => {
    const dialog = await open();
    const button = within(dialog).getByRole("button", { name: /^Resize/ });
    fireEvent.click(button);
    pressKey(escape);
    expect(button).toHaveAccessibleName("Resize Control K");
    expect(dialog).toBeInTheDocument();

    pressKey(escape);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  test("starts unfiltered each time it opens", async () => {
    const dialog = await open();
    search(dialog, "undo");
    pressKey(escape);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    const reopened = await screen.findByRole("dialog");
    expect(within(reopened).getByRole("searchbox")).toHaveValue("");
    expect(getShown(reopened)).toHaveLength(3);
  });
});

describe.each([
  ["radix", RadixDemo],
  ["base", BaseDemo],
  ["ui-sdk", UiSdkDemo],
])("ShortcutsDialogDemo (%s)", (_, Demo) => {
  test("toggles once while its keys are held", async () => {
    render(<Demo />);
    const init = { key: "/", code: "Slash", ctrlKey: true };
    expect(pressKey(init)).toBe(false);
    await screen.findByRole("dialog");
    expect(pressKey({ ...init, repeat: true })).toBe(false);
    expect(
      screen.queryByRole("dialog")?.matches('[data-open], [data-state="open"]'),
    ).toBe(true);
  });
});
