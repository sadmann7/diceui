import { matchesShortcut as matchesUiSdkShortcut } from "@ui-sdk/core";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

import {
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
