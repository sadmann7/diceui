# @diceui/shared

## 1.1.0

### Minor Changes

- 1efd98a: Add item store selectors so typing and navigating in a combobox only re-render options whose visibility, selection, or highlight changes.
- be76a6b: Keep every keystroke in the combobox input and apply arrow key navigation before the next key, even within one animation frame.
  
  Allow lists to control when the highlighted option scrolls into view so opening a combobox keeps the page in place.

### Patch Changes

- cae9fd5: Default `avoidCollisions` to `true` in `useAnchorPositioner`, matching its docs, so popovers flip and shift to stay in view unless they opt out.
- 1c2cbb8: Submit each checked item's `value` with the form instead of `on`.
- acaecfb: Keep the list open when `onPointerDownOutside` calls `event.preventDefault()`, and honor `preventDefault()` in `useDismiss`'s `onFocusOutside` and `onInteractOutside`.
- 1c2cbb8: Include the form value in the server-rendered HTML, and stop firing an `input` event on mount.
- 200e5fe: Scale popovers from the edge next to their trigger in every placement and in right-to-left layouts, and put `Combobox.Arrow` on that edge pointing at the trigger.
- adc18c6: Unlock page scroll and restore its position when two overlays that locked it close in the order they opened.
- 0534b23: Lock page scroll in Safari while a modal Combobox or Mention is open, unless the page is pinch-zoomed.

## 1.0.1

### Patch Changes

- bea95b8: Stop reading and writing refs during render, so the components pass the React Compiler lint rules without changing behavior.

## 1.0.0

### Major Changes

- dcb5f57: Publish ESM only. CommonJS `require()` builds are no longer included.

## 0.12.1

### Patch Changes

- 9632d6c: Switch package builds from tsup to tsdown so published ESM/CJS files and type declarations stay in sync. Require React 18+ and emit the automatic JSX runtime.

## 0.12.0

### Minor Changes

- a13ae2e: Add better forwardRef

## 0.11.0

### Minor Changes

- d38e0e1: Improve React 19 compatibility for `composeRefs` utility with better ref handling

## 0.10.0

### Minor Changes

- 90d0462: Better `useFilter` gap matching for special characters

## 0.9.0

### Minor Changes

- 91c8b92: Bump version

## 0.8.0

### Minor Changes

- 732b7ce: Bump slot

## 0.7.0

### Minor Changes

- ba62131: Enhanced `useCollection` hook for better items registration

## 0.6.0

### Minor Changes

- 2bbc35f: Update slot and primitive

## 0.5.0

### Minor Changes

- 6074f6a: Add primitive, slot, portal, and tests

## 0.4.0

### Minor Changes

- 175b0d1: Minor fixes

## 0.3.0

### Minor Changes

- b19c602: Better Escape keydown for useDismiss

## 0.2.1

### Patch Changes

- 6217fa2: Update dismissing behavior for useDismiss on touch divices

## 0.2.0

### Minor Changes

- 6ab450b: minor fixes

## 0.1.0

### Minor Changes

- e60ff2d: bug fixes
