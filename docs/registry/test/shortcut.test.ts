import { matchesShortcut as matchesUiSdkShortcut } from "@ui-sdk/core";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

import {
  getIsTyping,
  getKeyCap,
  getKeyName,
  getShortcutFromEvent,
  matchesShortcut,
  normalizeShortcut,
  parseShortcut,
} from "@/registry/bases/base/lib/shortcut";

function press(init: KeyboardEventInit) {
  return new KeyboardEvent("keydown", init);
}

const presses: [KeyboardEventInit, string][] = [
  [{ key: "k", code: "KeyK", ctrlKey: true }, "mod+k"],
  [{ key: "Z", code: "KeyZ", ctrlKey: true, shiftKey: true }, "mod+shift+z"],
  [{ key: "!", code: "Digit1", ctrlKey: true, shiftKey: true }, "mod+shift+1"],
  [{ key: "?", code: "Slash", shiftKey: true }, "?"],
  [{ key: "/", code: "Slash", ctrlKey: true }, "mod+/"],
  [{ key: " ", code: "Space", shiftKey: true }, "shift+space"],
  [{ key: "ArrowUp", code: "ArrowUp", altKey: true }, "alt+arrowup"],
  [{ key: "F10", code: "F10", shiftKey: true }, "shift+f10"],
  [{ key: "k", code: "KeyK", metaKey: true }, "meta+k"],
  [{ key: "å", code: "KeyA", altKey: true }, "alt+a"],
];

test("every base ships the same helpers", () => {
  const [base, radix, uiSdk] = ["base", "radix", "ui-sdk"].map((name) =>
    readFileSync(
      path.join(import.meta.dirname, `../bases/${name}/lib/shortcut.ts`),
      "utf8",
    ),
  );
  expect(radix).toBe(base);
  expect(uiSdk).toBe(base);
});

describe("getShortcutFromEvent", () => {
  test.each(presses)("%o is %s", (init, shortcut) => {
    const event = press(init);
    expect(getShortcutFromEvent(event, false)).toBe(shortcut);
    expect(matchesShortcut(event, shortcut, false)).toBe(true);
  });

  test.each(presses)("%o matches in UI SDK too", (init, shortcut) => {
    expect(matchesUiSdkShortcut(press(init), shortcut)).toBe(true);
  });

  test("uses Command as mod on Apple devices", () => {
    const command = press({ key: "k", code: "KeyK", metaKey: true });
    const control = press({ key: "k", code: "KeyK", ctrlKey: true });
    expect(getShortcutFromEvent(command, true)).toBe("mod+k");
    expect(getShortcutFromEvent(control, true)).toBe("ctrl+k");
  });

  test("reads the key's position when Option or another script changes it", () => {
    const option = press({ key: "Dead", code: "KeyE", altKey: true });
    const cyrillic = press({ key: "я", code: "KeyZ", ctrlKey: true });
    expect(getShortcutFromEvent(option, true)).toBe("alt+e");
    expect(getShortcutFromEvent(cyrillic, false)).toBe("mod+z");
  });

  test.each([
    { key: "Shift", code: "ShiftLeft", shiftKey: true },
    { key: "Dead", code: "BracketLeft" },
    { key: "Process", code: "KeyA" },
    { key: "é", code: "IntlBackslash" },
    {
      key: "@",
      code: "KeyQ",
      ctrlKey: true,
      altKey: true,
      modifierAltGraph: true,
    },
  ])("%o can't be a shortcut", (init) => {
    expect(getShortcutFromEvent(press(init), false)).toBeNull();
  });
});

describe("other keyboards", () => {
  test("reads Option in Firefox on a Mac, which reports it as AltGraph", () => {
    const option = { key: "˚", code: "KeyK", altKey: true };
    const event = press({ ...option, modifierAltGraph: true });
    expect(getShortcutFromEvent(event, true)).toBe("alt+k");
    expect(getShortcutFromEvent(event, false)).toBeNull();
  });

  test("reads Option and Space on a Mac", () => {
    const event = press({ key: "\u00a0", code: "Space", altKey: true });
    expect(getShortcutFromEvent(event, true)).toBe("alt+space");
  });

  test("keeps Shift apart when a symbol comes from the key's position", () => {
    const bracket = { key: "х", code: "BracketLeft", ctrlKey: true };
    const shifted = press({ ...bracket, key: "Х", shiftKey: true });
    expect(getShortcutFromEvent(press(bracket), false)).toBe("mod+[");
    expect(getShortcutFromEvent(shifted, false)).toBe("mod+{");
    expect(matchesShortcut(shifted, "mod+[", false)).toBe(false);
    expect(matchesShortcut(shifted, "mod+shift+[", false)).toBe(true);
  });

  test("matches the number row by symbol and by digit", () => {
    const row = { ctrlKey: true, code: "Digit7" };
    const german = press({ ...row, key: "/", shiftKey: true });
    const french = press({ ...row, key: "è" });
    expect(getShortcutFromEvent(german, false)).toBe("mod+shift+7");
    expect(matchesShortcut(german, "mod+shift+7", false)).toBe(true);
    expect(matchesShortcut(german, "mod+/", false)).toBe(true);
    expect(matchesShortcut(german, "mod+7", false)).toBe(false);
    expect(matchesShortcut(french, "mod+7", false)).toBe(true);
  });

  test.each([
    ["/", "Slash", "mod+?", "mod+shift+/", "mod+/"],
    ["[", "BracketLeft", "mod+{", "mod+shift+[", "mod+["],
    ["=", "Equal", "mod+plus", "mod+shift+=", "mod+="],
    ["p", "KeyP", "mod+shift+p", "mod+shift+p", "mod+p"],
    ["1", "Digit1", "mod+shift+1", "mod+shift+1", "mod+1"],
  ])(
    "keeps Shift when Command hides it from %s",
    (key, code, recorded, written, unshifted) => {
      const command = press({ key, code, metaKey: true });
      const shifted = press({ key, code, metaKey: true, shiftKey: true });
      expect(getShortcutFromEvent(shifted, true)).toBe(recorded);
      expect(matchesShortcut(shifted, written, true)).toBe(true);
      expect(matchesShortcut(shifted, recorded, true)).toBe(true);
      expect(matchesShortcut(shifted, unshifted, true)).toBe(false);
      expect(matchesShortcut(command, unshifted, true)).toBe(true);
      expect(matchesShortcut(command, written, true)).toBe(false);
    },
  );

  test("reads a shifted symbol pressed with Command", () => {
    const event = press({
      key: "?",
      code: "Slash",
      metaKey: true,
      shiftKey: true,
    });
    expect(getShortcutFromEvent(event, true)).toBe("mod+?");
    expect(matchesShortcut(event, "mod+shift+/", true)).toBe(true);
  });

  test.each([
    ["/", "Period", "mod+?", "mod+/"],
    [".", "Comma", "mod+>", "mod+."],
    [";", "Comma", "mod+:", "mod+;"],
    ["'", "Backslash", 'mod+"', "mod+'"],
    ["-", "Slash", "mod+_", "mod+_"],
    ["/", "BracketLeft", "mod+?", "mod+?"],
  ])(
    "matches both readings of %s when another layout types it from %s",
    (key, code, shifted, recorded) => {
      const event = press({ key, code, metaKey: true, shiftKey: true });
      expect(matchesShortcut(event, `mod+${key}`, true)).toBe(true);
      expect(matchesShortcut(event, shifted, true)).toBe(true);
      expect(getShortcutFromEvent(event, true)).toBe(recorded);
    },
  );

  test("reads a shifted symbol pressed with Command and Control", () => {
    const init = { key: "/", metaKey: true, ctrlKey: true, shiftKey: true };
    const french = press({ ...init, code: "Period" });
    const us = press({ ...init, code: "Slash" });
    expect(getShortcutFromEvent(french, true)).toBe("mod+ctrl+/");
    expect(matchesShortcut(french, "mod+ctrl+/", true)).toBe(true);
    expect(getShortcutFromEvent(us, true)).toBe("mod+ctrl+?");
    expect(matchesShortcut(us, "mod+ctrl+/", true)).toBe(false);
  });

  test("keeps a number pad symbol pressed with Command and Shift", () => {
    const event = press({
      key: "/",
      code: "NumpadDivide",
      metaKey: true,
      shiftKey: true,
    });
    expect(getShortcutFromEvent(event, true)).toBe("mod+/");
  });

  test.each([
    [{ key: "@", code: "KeyL" }, "alt+l"],
    [{ key: "~", code: "KeyN" }, "alt+n"],
    [{ key: "[", code: "Digit5" }, "alt+5"],
    [{ key: "\\", code: "Digit7", shiftKey: true }, "alt+shift+7"],
    [{ key: "@", code: "KeyL", metaKey: true }, "mod+alt+l"],
  ])("reads Option when it types a symbol, %o", (init, shortcut) => {
    const event = press({ ...init, altKey: true });
    expect(getShortcutFromEvent(event, true)).toBe(shortcut);
    expect(matchesShortcut(event, shortcut, true)).toBe(true);
  });

  test("ignores a key press without a key", () => {
    const event = { ...press({}), key: undefined } as unknown as KeyboardEvent;
    expect(matchesShortcut(event, "k", false)).toBe(false);
  });
});

describe("getIsTyping", () => {
  function getIsTypingIn(element: HTMLElement, init: KeyboardEventInit) {
    let isTyping: boolean | undefined;
    function onKeyDown(event: KeyboardEvent) {
      isTyping = getIsTyping(event);
    }
    document.body.append(element);
    document.addEventListener("keydown", onKeyDown, { once: true });
    element.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, composed: true, ...init }),
    );
    element.remove();
    return isTyping;
  }

  function createInput(type: string) {
    return Object.assign(document.createElement("input"), { type });
  }

  test("is true for the presses a text field uses", () => {
    const editor = document.createElement("div");
    Object.defineProperty(editor, "isContentEditable", { value: true });
    const fields = [
      createInput("text"),
      createInput("search"),
      document.createElement("textarea"),
      document.createElement("select"),
      editor,
    ];
    for (const field of fields) {
      expect(getIsTypingIn(field, { key: "k" })).toBe(true);
      expect(getIsTypingIn(field, { key: "@", altKey: true })).toBe(true);
      expect(getIsTypingIn(field, { key: "Enter" })).toBe(true);
      expect(getIsTypingIn(field, { key: "k", ctrlKey: true })).toBe(false);
      expect(getIsTypingIn(field, { key: "k", metaKey: true })).toBe(false);
      expect(getIsTypingIn(field, { key: "F2" })).toBe(false);
    }
  });

  test("is false outside a text field", () => {
    const others = [
      document.createElement("div"),
      document.createElement("button"),
      createInput("checkbox"),
      createInput("range"),
    ];
    for (const other of others) {
      expect(getIsTypingIn(other, { key: "k" })).toBeFalsy();
    }
  });

  test("finds a text field in a shadow root", () => {
    const host = document.createElement("div");
    const input = createInput("text");
    host.attachShadow({ mode: "open" }).append(input);
    document.body.append(host);
    let isTyping: boolean | undefined;
    document.addEventListener(
      "keydown",
      (event) => {
        isTyping = getIsTyping(event);
      },
      { once: true },
    );
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "k", bubbles: true, composed: true }),
    );
    host.remove();
    expect(isTyping).toBe(true);
  });
});

describe("shortcut strings", () => {
  test("splits alternatives, aliases and the plus key", () => {
    expect(parseShortcut("Mod+Shift+Z mod+y")).toEqual([
      ["mod", "shift", "z"],
      ["mod", "y"],
    ]);
    expect(parseShortcut("cmd+esc opt+up")).toEqual([
      ["meta", "escape"],
      ["alt", "arrowup"],
    ]);
    expect(parseShortcut("mod++ + mod+plus")).toEqual([
      ["mod", "plus"],
      ["plus"],
      ["mod", "plus"],
    ]);
    expect(parseShortcut(" ")).toEqual([]);
  });

  test("normalizes modifier order, the platform's own modifier and implied Shift", () => {
    expect(normalizeShortcut("shift+ctrl+k", false)).toBe("mod+shift+k");
    expect(normalizeShortcut("meta+k", true)).toBe("mod+k");
    expect(normalizeShortcut("meta+k", false)).toBe("meta+k");
    expect(normalizeShortcut("shift+? shift+1", false)).toBe("? shift+1");
    expect(normalizeShortcut("mod+shift+/ shift+=", false)).toBe("mod+? plus");
  });

  test("matches any of several alternatives", () => {
    const event = press({ key: "y", code: "KeyY", ctrlKey: true });
    expect(matchesShortcut(event, "mod+shift+z mod+y", false)).toBe(true);
    expect(matchesShortcut(event, "mod+shift+z", false)).toBe(false);
  });

  test("shows caps and says names for the platform", () => {
    const getCaps = (isApple: boolean) =>
      ["mod", "alt", "shift", "enter", "/"].map((key) =>
        getKeyCap(key, isApple),
      );
    const getNames = (isApple: boolean) =>
      ["mod", "alt", "shift", "enter", "/"].map((key) =>
        getKeyName(key, isApple),
      );
    expect(getCaps(true)).toEqual(["⌘", "⌥", "⇧", "↵", "/"]);
    expect(getCaps(false)).toEqual(["Ctrl", "Alt", "Shift", "Enter", "/"]);
    expect(getNames(true)).toEqual([
      "Command",
      "Option",
      "Shift",
      "Enter",
      "Slash",
    ]);
    expect(getNames(false)).toEqual([
      "Control",
      "Alt",
      "Shift",
      "Enter",
      "Slash",
    ]);
  });
});
