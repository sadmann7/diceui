# @diceui/combobox

## 2.0.3

### Patch Changes

- acaecfb: Show the selected item's label for a controlled single value before the combobox opens, and update it when the app changes the value.
- 28830b2: Track manual search results as they mount and let Enter select a highlighted result. An explicit `keepVisible` now controls the empty message during manual filtering.
- 4d56776: Show the default item's label before the combobox opens and keep it when the input loses focus.
- 3df5689: Keep the highlighted option up to date: call its `onSelect` when it's highlighted with the pointer and picked with Enter, pick its latest value, drop the highlight when it becomes disabled, and point the input to it again when filtering brings it back.
- 1768348: Stop re-rendering the combobox on every pointer move over the option that is already highlighted.
- 1efd98a: Add item store selectors so typing and navigating in a combobox only re-render options whose visibility, selection, or highlight changes.
- f98d03a: Show the selected item's label when its options load after the value is set.
- b7bb805: Give `Combobox.Content` the id that `aria-controls` on `Combobox.Input` and `Combobox.Trigger` point to, and omit `aria-controls` while the list is closed.
- 6a358f7: Keep portaled combobox options scrollable inside dialogs while respecting an explicit portal container.
- be76a6b: Keep every keystroke in the combobox input and apply arrow key navigation before the next key, even within one animation frame.
  
  Allow lists to control when the highlighted option scrolls into view so opening a combobox keeps the page in place.
- acaecfb: Keep the values of a read-only combobox when Backspace, Delete, Enter on a badge or a badge's delete button is used.
- acaecfb: Keep the list open when `onPointerDownOutside` calls `event.preventDefault()`, and honor `preventDefault()` in `useDismiss`'s `onFocusOutside` and `onInteractOutside`.
- 1c2cbb8: Include the form value in the server-rendered HTML, and stop firing an `input` event on mount.
- acaecfb: Keep focus in the input when an SVG icon inside an option or the combobox anchor is pressed.
- 200e5fe: Scale popovers from the edge next to their trigger in every placement and in right-to-left layouts, and put `Combobox.Arrow` on that edge pointing at the trigger.
- 0534b23: Lock page scroll in Safari while a modal Combobox or Mention is open, unless the page is pinch-zoomed.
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

## 2.0.2

### Patch Changes

- bea95b8: Stop reading and writing refs during render, so the components pass the React Compiler lint rules without changing behavior.
- Updated dependencies [bea95b8]
  - @diceui/shared@1.0.1

## 2.0.1

### Patch Changes

- cac659e: Read context fields directly in event handler dependency lists, so the components pass `react-hooks/exhaustive-deps` without changing behavior.

## 2.0.0

### Major Changes

- dcb5f57: Publish ESM only. CommonJS `require()` builds are no longer included.

### Patch Changes

- Updated dependencies [dcb5f57]
  - @diceui/shared@1.0.0

## 1.2.3

### Patch Changes

- 9632d6c: Switch package builds from tsup to tsdown so published ESM/CJS files and type declarations stay in sync. Require React 18+ and emit the automatic JSX runtime.
- Updated dependencies [9632d6c]
  - @diceui/shared@0.12.1

## 1.2.2

### Patch Changes

- a3914b7: # Update combobox and mention components

  - Fix combobox filtering and selection behavior (#148)
  - Improve mention removal logic with proper position shifting (#147)

## 1.2.1

### Patch Changes

- Fix unused variable and improve code quality

  - Remove unused `newTextLengthDelta` variable in mention component
  - Clean up code in mention root component

## 1.2.0

### Minor Changes

- 473a777: Prevent item selection on Enter when list is empty

## 1.1.0

### Minor Changes

- 555796c: Update `manualFiltering` TSDoc default value

## 1.0.0

### Major Changes

- 2444c4d: # Breaking Change: Renamed `ComboboxProgress` to `ComboboxLoading`

  ## What Changed

  - The component `ComboboxProgress` has been renamed to `ComboboxLoading` to better reflect its purpose and maintain consistency with other loading components in the library.

  ## Why This Change

  - The new name better describes the component's functionality as a loading indicator within the combobox
  - Aligns with common UI patterns where loading states are typically named "Loading" rather than "Progress"
  - Makes the API more intuitive and easier to understand for developers

  ## How to Update Your Code

  1. Replace all instances of `ComboboxProgress` with `ComboboxLoading` in your imports:

  ```tsx
  // Before
  import { ComboboxProgress } from "@diceui/combobox";

  // After
  import { ComboboxLoading } from "@diceui/combobox";
  ```

  2. Update all component usage in your JSX:

  ```tsx
  // Before
  <ComboboxProgress value={progress} />

  // After
  <ComboboxLoading value={progress} />
  ```

  Note: The component's props and functionality remain the same, only the name has changed.

## 0.10.0

### Minor Changes

- a13ae2e: Add better forwardRef

### Patch Changes

- Updated dependencies [a13ae2e]
  - @diceui/shared@0.12.0

## 0.9.0

### Minor Changes

- d38e0e1: Add exit animation support for `Combobox.Content` when it unmounts from the DOM

### Patch Changes

- Updated dependencies [d38e0e1]
  - @diceui/shared@0.11.0

## 0.8.0

### Minor Changes

- 90d0462: Bump `@floating-ui/react` and add `onSelect` custom event to `Combobox.Item`

### Patch Changes

- Updated dependencies [90d0462]
  - @diceui/shared@0.10.0

## 0.7.0

### Minor Changes

- 91c8b92: Better `Combobox.Item` highlighting management, and deletion with `Backspace` and `Delete` keys.
- 91c8b92: Add `autoHighlight` prop to `Combobox.Root` to auto highlight the matching item when the `Combobox.Content` is open.

### Patch Changes

- Updated dependencies [91c8b92]
  - @diceui/shared@0.9.0

## 0.6.0

### Minor Changes

- 732b7ce: Bump slot

### Patch Changes

- Updated dependencies [732b7ce]
  - @diceui/shared@0.8.0

## 0.5.0

### Minor Changes

- 7ab8505: Fixed text selection for `Combobox.Input` with pointer

## 0.4.0

### Minor Changes

- ca07b5d: Update keywords

## 0.3.0

### Minor Changes

- ba62131: Fixed event bubbling issues in `Combobox.Portal`

### Patch Changes

- Updated dependencies [ba62131]
  - @diceui/shared@0.7.0

## 0.2.0

### Minor Changes

- 2bbc35f: Update slot and primitive

### Patch Changes

- Updated dependencies [2bbc35f]
  - @diceui/shared@0.6.0

## 0.1.1

### Patch Changes

- Updated dependencies [6074f6a]
  - @diceui/shared@0.5.0

## 0.1.0

### Major Changes

- 175b0d1: Added `Badge` components for multiple selection
  - Added `BadgeList` component for displaying the list of selected items
  - Added `BadgeItem` component for displaying a selected item
  - Added `BadgeItemDelete` component for deleting a selected item

### Patch Changes

- Updated dependencies [175b0d1]
  - @diceui/shared@0.4.0

## 0.0.5

### Patch Changes

- Updated dependencies [b19c602]
  - @diceui/shared@0.3.0

## 0.0.4

### Patch Changes

- Updated dependencies [6217fa2]
  - @diceui/shared@0.2.1

## 0.0.3

### Patch Changes

- Updated dependencies [6ab450b]
  - @diceui/shared@0.2.0

## 0.0.2

### Patch Changes

- Updated dependencies [e60ff2d]
  - @diceui/shared@0.1.0
