# @diceui/mention

## 1.1.0

### Minor Changes

- 13456ec: Delete and edit mentions as a whole: forward Delete at a mention removes the mention, Backspace or Delete over part of a mention removes the whole mention, typing over or inside a mention drops it, cutting a mention removes it and keeps later highlighters aligned, and pasting text before a mention keeps later highlighters aligned.
- 0c7cbf7: Support several triggers: `trigger` also accepts an array, `Mention.Content` accepts a function that returns the items for the active trigger, and `onMentionsChange` reports each mention with its trigger and position. Highlighted mentions have a `data-trigger` attribute.

### Patch Changes

- acaecfb: Keep the list open when `onPointerDownOutside` calls `event.preventDefault()`, and honor `preventDefault()` in `useDismiss`'s `onFocusOutside` and `onInteractOutside`.
- 1c2cbb8: Include the form value in the server-rendered HTML, and stop firing an `input` event on mount.
- 3af0d8a: Show `inputValue` changes made by the parent in `Mention.Input`, and drop mentions whose text the parent removes.
- c27661c: Stop re-rendering the mention on every pointer move over the option that is already highlighted.
- 32d29ec: Only re-render mention options when their visibility, selection, or highlight changes while typing and navigating.
- 0c7cbf7: Give `Mention.Content` the id that `aria-controls` on `Mention.Input` points to.
- acaecfb: Keep the mention list open when it is pressed outside its items.
- af945c0: Reopen the mention list after backspacing from a search without matches to one with matches, and keep creating mentions from pasted text afterwards.
- acaecfb: Open the list toward the end of the text in right-to-left inputs, leave Ctrl or Cmd with Home or End to the input while the list is open, and delete a whole mention on a phone keyboard's backspace.
- 490feb3: Open `Mention.Content` under the trigger when text before it wraps onto more lines.
- acaecfb: Keep focus in the input when an SVG icon inside an option or the combobox anchor is pressed.
- 200e5fe: Scale popovers from the edge next to their trigger in every placement and in right-to-left layouts, and put `Combobox.Arrow` on that edge pointing at the trigger.
- 0534b23: Lock page scroll in Safari while a modal Combobox or Mention is open, unless the page is pinch-zoomed.
- 6d7bb11: Keep mention highlighters aligned with mention text when backspacing between mentions, deleting a selection, or adding a mention before another one.
- Updated dependencies [cae9fd5]
- Updated dependencies [1c2cbb8]
- Updated dependencies [1efd98a]
- Updated dependencies [be76a6b]
- Updated dependencies [acaecfb]
- Updated dependencies [1c2cbb8]
- Updated dependencies [200e5fe]
- Updated dependencies [adc18c6]
- Updated dependencies [0534b23]
  - @diceui/shared@1.1.0

## 1.0.2

### Patch Changes

- bea95b8: Stop reading and writing refs during render, so the components pass the React Compiler lint rules without changing behavior.
- Updated dependencies [bea95b8]
  - @diceui/shared@1.0.1

## 1.0.1

### Patch Changes

- cac659e: Read context fields directly in event handler dependency lists, so the components pass `react-hooks/exhaustive-deps` without changing behavior.

## 1.0.0

### Major Changes

- dcb5f57: Publish ESM only. CommonJS `require()` builds are no longer included.

### Patch Changes

- Updated dependencies [dcb5f57]
  - @diceui/shared@1.0.0

## 0.8.1

### Patch Changes

- 9632d6c: Switch package builds from tsup to tsdown so published ESM/CJS files and type declarations stay in sync. Require React 18+ and emit the automatic JSX runtime.
- Updated dependencies [9632d6c]
  - @diceui/shared@0.12.1

## 0.8.0

### Minor Changes

- abe3df2: Allow mention trigger in middle of text

## 0.7.3

### Patch Changes

- a3914b7: # Update combobox and mention components

  - Fix combobox filtering and selection behavior (#148)
  - Improve mention removal logic with proper position shifting (#147)

## 0.7.2

### Patch Changes

- Fix unused variable and improve code quality

  - Remove unused `newTextLengthDelta` variable in mention component
  - Clean up code in mention root component

## 0.7.1

### Patch Changes

- Updated dependencies [a13ae2e]
  - @diceui/shared@0.12.0

## 0.7.0

### Minor Changes

- d38e0e1: Add exit animation support for `Mention.Content` when it unmounts from the DOM

### Patch Changes

- Updated dependencies [d38e0e1]
  - @diceui/shared@0.11.0

## 0.6.0

### Minor Changes

- 90d0462: Bump `@floating-ui/react`

### Patch Changes

- Updated dependencies [90d0462]
  - @diceui/shared@0.10.0

## 0.5.0

### Patch Changes

- Updated dependencies [91c8b92]
  - @diceui/shared@0.9.0

## 0.4.0

### Minor Changes

- 732b7ce: Bump slot

### Patch Changes

- Updated dependencies [732b7ce]
  - @diceui/shared@0.8.0

## 0.3.0

### Minor Changes

- 7ab8505: Fixed `Mention.Item` selection on touch devices

## 0.2.0

### Minor Changes

- ca07b5d: Update keywords

## 0.1.0

### Minor Changes

- ba62131: Improved mention states and keyboard interactions

### Patch Changes

- Updated dependencies [ba62131]
  - @diceui/shared@0.7.0

## 0.0.3

### Patch Changes

- Updated dependencies [2bbc35f]
  - @diceui/shared@0.6.0

## 0.0.2

### Patch Changes

- Updated dependencies [6074f6a]
  - @diceui/shared@0.5.0
