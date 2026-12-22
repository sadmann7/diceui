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

const EDITABLE_SELECTOR =
  "textarea, select, input:not([type=button], [type=checkbox], [type=color], [type=file], [type=image], [type=radio], [type=range], [type=reset], [type=submit])";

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

const SHIFTED_SYMBOLS: Record<string, string> = {
  "`": "~",
  "\\": "|",
  "[": "{",
  "]": "}",
  ",": "<",
  "=": "plus",
  "-": "_",
  ".": ">",
  "'": '"',
  ";": ":",
  "/": "?",
};

// Where French, German and similar layouts type a symbol with Shift that a US
// layout types without it.
const SHIFT_POSITIONS = new Set([
  "/ Period",
  ". Comma",
  "; Comma",
  "' Backslash",
]);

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

/** Whether a text field uses a key press, which leaves presses with Control or Command and the F keys to shortcuts. */
export function getIsTyping(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || /^F\d+$/.test(event.key)) return false;
  const target = event.composedPath()[0] ?? event.target;
  return (
    target instanceof Element &&
    (target.matches(EDITABLE_SELECTOR) ||
      (target instanceof HTMLElement && target.isContentEditable))
  );
}

/** The shortcut a key press makes, such as `mod+shift+z`, or `null` when it can't be one. */
export function getShortcutFromEvent(
  event: ShortcutKeyboardEvent,
  isApple = getIsApple(),
) {
  if (!getCanBeShortcut(event, isApple)) return null;
  const key = getEventKey(event, isApple);
  return key && joinShortcut(event, key, isApple);
}

/** Whether a key press matches a shortcut, or one of several separated by spaces. */
export function matchesShortcut(
  event: ShortcutKeyboardEvent,
  shortcut: string,
  isApple = getIsApple(),
) {
  if (!getCanBeShortcut(event, isApple)) return false;

  const combinations = normalizeShortcut(shortcut, isApple).split(" ");
  const keys = [
    getEventKey(event, isApple),
    ...getDigitRowKeys(event),
    ...(isApple ? getCommandShiftKeys(event) : []),
  ];
  return keys.some(
    (key) => key && combinations.includes(joinShortcut(event, key, isApple)),
  );
}

/** Writes a shortcut the way `getShortcutFromEvent` does, so two can be compared as strings. */
export function normalizeShortcut(shortcut: string, isApple = getIsApple()) {
  const platformMod = isApple ? "meta" : "ctrl";

  return parseShortcut(shortcut)
    .map((combination) => {
      const keys = combination.map((key) =>
        key === platformMod ? "mod" : key,
      );
      const writtenKey = keys.find((item) => !MODIFIERS.includes(item));
      const key =
        writtenKey && keys.includes("shift")
          ? (SHIFTED_SYMBOLS[writtenKey] ?? writtenKey)
          : writtenKey;
      const modifiers = MODIFIERS.filter(
        (modifier) =>
          keys.includes(modifier) &&
          !(modifier === "shift" && key && getIsShiftImplied(key)),
      );
      return [...modifiers, ...(key ? [key] : [])].join("+");
    })
    .join(" ");
}

function getCanBeShortcut(event: ShortcutKeyboardEvent, isApple: boolean) {
  // Autofill sends key presses without a key.
  if (typeof event.key !== "string" || getIsModifierPress(event)) return false;
  // Firefox on a Mac reports Option as AltGraph.
  return isApple || !event.getModifierState?.("AltGraph");
}

function joinShortcut(
  event: ShortcutKeyboardEvent,
  key: string,
  isApple: boolean,
) {
  const modifiers = [
    (isApple ? event.metaKey : event.ctrlKey) && "mod",
    isApple && event.ctrlKey && "ctrl",
    !isApple && event.metaKey && "meta",
    event.altKey && "alt",
    event.shiftKey && !getIsShiftImplied(key) && "shift",
  ].filter((modifier) => typeof modifier === "string");

  return [...modifiers, key].join("+");
}

function getEventKey(event: ShortcutKeyboardEvent, isApple: boolean) {
  const { key, code, altKey, shiftKey } = event;
  if (key === " " || (code === "Space" && key.length === 1)) return "space";
  if (key === "+") return "plus";

  const position =
    /^(?:Key|Digit)([A-Z\d])$/.exec(code)?.[1]?.toLowerCase() ??
    PUNCTUATION_CODES[code] ??
    null;

  if (shiftKey && code.startsWith("Digit") && !/\d/.test(key)) return position;

  const isOptionSymbol =
    isApple && altKey && position !== null && /^[^a-z\d]$/i.test(key);
  if (/^[\x21-\x7e]$/.test(key) && !isOptionSymbol) {
    const [commandShiftKey] = isApple ? getCommandShiftKeys(event) : [];
    return commandShiftKey ?? key.toLowerCase();
  }
  // Option types another character on a Mac, and other scripts have no Latin letter.
  if (key.length === 1 || (key === "Dead" && altKey)) {
    return (shiftKey && position && SHIFTED_SYMBOLS[position]) || position;
  }
  if (/^(?:Dead|Process|Unidentified)$/.test(key)) return null;
  return /^[A-Z][A-Za-z\d]+$/.test(key) ? key.toLowerCase() : null;
}

// Browsers on a Mac can leave Shift out of the character while Command is held.
// Only a symbol in its US position is sure to be unshifted, so the others have
// both readings, likeliest first.
function getCommandShiftKeys(event: ShortcutKeyboardEvent) {
  const { key, code, metaKey, altKey, shiftKey } = event;
  const shifted = SHIFTED_SYMBOLS[key];
  if (!metaKey || !shiftKey || altKey || !shifted) return [];
  if (code.startsWith("Numpad") || code.startsWith("Digit")) return [];
  if (PUNCTUATION_CODES[code] === key) return [shifted];
  return SHIFT_POSITIONS.has(`${key} ${code}`)
    ? [key, shifted]
    : [shifted, key];
}

// Layouts disagree on whether the number row types digits or symbols first.
function getDigitRowKeys({ key, code }: ShortcutKeyboardEvent) {
  const digit = /^Digit(\d)$/.exec(code)?.[1];
  if (!digit || !/^[^\d\s]$/.test(key)) return [];
  return [digit, key === "+" ? "plus" : key];
}

// A symbol such as `?` already needs Shift on some layouts and not on others.
function getIsShiftImplied(key: string) {
  return key === "plus" || (key.length === 1 && !/[a-z\d]/.test(key));
}

function capitalize(key: string) {
  return key.charAt(0).toUpperCase() + key.slice(1);
}
