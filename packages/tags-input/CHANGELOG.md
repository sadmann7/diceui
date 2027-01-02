# @diceui/tags-input

## 1.0.3

### Patch Changes

- 1c2cbb8: Include the form value in the server-rendered HTML, and stop firing an `input` event on mount.
- 43ed21f: Remove a tag when it's edited to blank and confirmed with Enter, instead of saving an empty tag.
- a8da7ea: Keep a tag highlighted after the first tag is deleted with `loop`.
- a8da7ea: Clear the highlight when a disabled tag is tapped, so Backspace no longer deletes the tag highlighted before it.
- a8da7ea: Keep focus in the input when a tag's padding or an SVG icon inside it is pressed.
- 5fc5503: Keep a tag's value when it is edited and saved with a custom `displayValue`, and keep the tags when the clear button is pressed in a read-only field. With a disabled tag in the list, the arrow keys, Home, End and Backspace now act on the right tags, and clicking a disabled tag no longer highlights it for deletion.
- e72448c: Count only the new tags from a paste against `max`, so pasting a tag that already exists no longer rejects the rest.
- a8da7ea: Stop a read-only field from opening the tag editor on double-click.
- a8da7ea: Stop highlighting the next tag after one is deleted by touch, so Backspace no longer deletes it too.
- 442ff79: Ignore input that is only whitespace instead of adding an empty tag.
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

## 0.7.3

### Patch Changes

- 9632d6c: Switch package builds from tsup to tsdown so published ESM/CJS files and type declarations stay in sync. Require React 18+ and emit the automatic JSX runtime.
- Updated dependencies [9632d6c]
  - @diceui/shared@0.12.1

## 0.7.2

### Patch Changes

- Updated dependencies [a13ae2e]
  - @diceui/shared@0.12.0

## 0.7.1

### Patch Changes

- Updated dependencies [d38e0e1]
  - @diceui/shared@0.11.0

## 0.7.0

### Minor Changes

- 90d0462: Bump peer-deps

### Patch Changes

- Updated dependencies [90d0462]
  - @diceui/shared@0.10.0

## 0.6.0

### Patch Changes

- Updated dependencies [91c8b92]
  - @diceui/shared@0.9.0

## 0.5.0

### Minor Changes

- 732b7ce: Bump slot

### Patch Changes

- Updated dependencies [732b7ce]
  - @diceui/shared@0.8.0

## 0.4.0

### Minor Changes

- ca07b5d: Update keywords

## 0.3.0

### Minor Changes

- ba62131: Added readOnly mode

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

- 175b0d1: Renamed TagsInput subcomponents for better clarity and consistency:
  - Renamed `Text` component to `ItemText`
  - Renamed `Delete` component to `ItemDelete`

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
