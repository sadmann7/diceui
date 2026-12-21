export type ShortcutKeyboardEvent = Pick<
  KeyboardEvent,
  "key" | "code" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey"
> &
  Partial<Pick<KeyboardEvent, "getModifierState">>;

const MODIFIERS = ["mod", "ctrl", "meta", "alt", "shift"];
const MODIFIER_EVENT_KEYS = new Set([
  "Alt",
  "AltGraph",
  "CapsLock",
  "Control",
  "Fn",
  "Meta",
  "Shift",
]);

const KEY_ALIASES: Record<string, string> = {
  cmd: "meta",
  command: "meta",
  control: "ctrl",
  del: "delete",
  down: "arrowdown",
  esc: "escape",
  left: "arrowleft",
  opt: "alt",
  option: "alt",
  return: "enter",
  right: "arrowright",
  up: "arrowup",
  "+": "plus",
};

const PUNCTUATION_CODES: Record<string, string> = {
  Backquote: "`",
  Backslash: "\\",
  BracketLeft: "[",
  BracketRight: "]",
  Comma: ",",
  Equal: "=",
  Minus: "-",
  Period: ".",
  Quote: "'",
  Semicolon: ";",
  Slash: "/",
};

const KEY_CAPS: Record<string, string> = {
  mod: "Ctrl",
  ctrl: "Ctrl",
  meta: "Meta",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
  arrowup: "↑",
  escape: "Esc",
  pagedown: "PgDn",
  pageup: "PgUp",
  plus: "+",
};

const APPLE_KEY_CAPS: Record<string, string> = {
  mod: "⌘",
  meta: "⌘",
  ctrl: "⌃",
  alt: "⌥",
  shift: "⇧",
  backspace: "⌫",
  delete: "⌦",
  enter: "↵",
  tab: "⇥",
};

const KEY_NAMES: Record<string, string> = {
  mod: "Control",
  ctrl: "Control",
  arrowdown: "Down Arrow",
  arrowleft: "Left Arrow",
  arrowright: "Right Arrow",
  arrowup: "Up Arrow",
  pagedown: "Page Down",
  pageup: "Page Up",
  "`": "Backtick",
  "~": "Tilde",
  "!": "Exclamation Mark",
  "@": "At Sign",
  "#": "Number Sign",
  $: "Dollar Sign",
  "%": "Percent",
  "^": "Caret",
  "&": "Ampersand",
  "*": "Asterisk",
  "(": "Left Parenthesis",
  ")": "Right Parenthesis",
  "-": "Minus",
  _: "Underscore",
  "=": "Equals",
  "[": "Left Bracket",
  "]": "Right Bracket",
  "{": "Left Brace",
  "}": "Right Brace",
  "\\": "Backslash",
  "|": "Vertical Bar",
  ";": "Semicolon",
  ":": "Colon",
  "'": "Apostrophe",
  '"': "Quotation Mark",
  ",": "Comma",
  "<": "Less Than",
  ".": "Period",
  ">": "Greater Than",
  "/": "Slash",
  "?": "Question Mark",
};

const APPLE_KEY_NAMES: Record<string, string> = {
  mod: "Command",
  meta: "Command",
  alt: "Option",
};

/** Whether the page is running on macOS, iOS or iPadOS, where `mod` is Command. */
export function getIsApple() {
  return (
    typeof navigator !== "undefined" &&
    /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent)
  );
}

/** Splits a shortcut into its combinations, each a list of lowercase keys. */
export function parseShortcut(shortcut: string) {
  return shortcut
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((combination) =>
      combination
        .replace(/(^|\+)\+$/, "$1plus")
        .split("+")
        .filter(Boolean)
        .map((key) => KEY_ALIASES[key] ?? key),
    );
}

/** The text printed on a key's cap. */
export function getKeyCap(key: string, isApple = getIsApple()) {
  return (
    (isApple ? APPLE_KEY_CAPS[key] : undefined) ??
    KEY_CAPS[key] ??
    capitalize(key)
  );
}

/** The name a screen reader says for a key. */
export function getKeyName(key: string, isApple = getIsApple()) {
  return (
    (isApple ? APPLE_KEY_NAMES[key] : undefined) ??
    KEY_NAMES[key] ??
    capitalize(key)
  );
}

/** Whether a key press is only a modifier, so a shortcut isn't finished yet. */
export function getIsModifierPress(event: Pick<KeyboardEvent, "key">) {
  return MODIFIER_EVENT_KEYS.has(event.key);
}

/** The shortcut a key press makes, such as `mod+shift+z`, or `null` when it can't be one. */
export function getShortcutFromEvent(
  event: ShortcutKeyboardEvent,
  isApple = getIsApple(),
) {
  if (getIsModifierPress(event) || event.getModifierState?.("AltGraph")) {
    return null;
  }

  const key = getEventKey(event);
  if (!key) return null;

  const modifiers = [
    (isApple ? event.metaKey : event.ctrlKey) && "mod",
    isApple && event.ctrlKey && "ctrl",
    !isApple && event.metaKey && "meta",
    event.altKey && "alt",
    event.shiftKey && !getIsShiftImplied(key) && "shift",
  ].filter((modifier) => typeof modifier === "string");

  return [...modifiers, key].join("+");
}

/** Whether a key press matches a shortcut, or one of several separated by spaces. */
export function matchesShortcut(
  event: ShortcutKeyboardEvent,
  shortcut: string,
  isApple = getIsApple(),
) {
  const pressed = getShortcutFromEvent(event, isApple);
  if (!pressed) return false;
  return normalizeShortcut(shortcut, isApple).split(" ").includes(pressed);
}

/** Writes a shortcut the way `getShortcutFromEvent` does, so two can be compared as strings. */
export function normalizeShortcut(shortcut: string, isApple = getIsApple()) {
  const platformMod = isApple ? "meta" : "ctrl";

  return parseShortcut(shortcut)
    .map((combination) => {
      const keys = combination.map((key) =>
        key === platformMod ? "mod" : key,
      );
      const key = keys.find((item) => !MODIFIERS.includes(item));
      const modifiers = MODIFIERS.filter(
        (modifier) =>
          keys.includes(modifier) &&
          !(modifier === "shift" && key && getIsShiftImplied(key)),
      );
      return [...modifiers, ...(key ? [key] : [])].join("+");
    })
    .join(" ");
}

function getEventKey({ key, code, altKey, shiftKey }: ShortcutKeyboardEvent) {
  if (key === " ") return "space";
  if (key === "+") return "plus";

  const position =
    /^(?:Key|Digit)([A-Z\d])$/.exec(code)?.[1]?.toLowerCase() ??
    PUNCTUATION_CODES[code];

  if (shiftKey && code.startsWith("Digit") && !/\d/.test(key)) {
    return position ?? null;
  }
  if (/^[\x21-\x7e]$/.test(key)) return key.toLowerCase();
  // Option types another character on a Mac, and other scripts have no Latin letter.
  if (key.length === 1 || (key === "Dead" && altKey)) return position ?? null;
  if (/^(?:Dead|Process|Unidentified)$/.test(key)) return null;
  return /^[A-Z][A-Za-z\d]+$/.test(key) ? key.toLowerCase() : null;
}

// A symbol such as `?` already needs Shift on some layouts and not on others.
function getIsShiftImplied(key: string) {
  return key === "plus" || (key.length === 1 && !/[a-z\d]/.test(key));
}

function capitalize(key: string) {
  return key.charAt(0).toUpperCase() + key.slice(1);
}
