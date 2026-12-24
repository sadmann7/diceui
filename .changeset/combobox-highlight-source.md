---
"@diceui/combobox": patch
---

Keep the highlighted option up to date: call its `onSelect` when it's highlighted with the pointer and picked with Enter, pick its latest value, drop the highlight when it becomes disabled, and point the input to it again when filtering brings it back.
