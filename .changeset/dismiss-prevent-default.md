---
"@diceui/shared": patch
"@diceui/combobox": patch
"@diceui/mention": patch
---

Keep the list open when `onPointerDownOutside` calls `event.preventDefault()`, and honor `preventDefault()` in `useDismiss`'s `onFocusOutside` and `onInteractOutside`.
