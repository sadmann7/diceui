---
"@diceui/listbox": patch
---

Keep the selection in step with the value: a controlled change the parent refuses no longer shows as selected, and `onValueChange` reports every selected value after several default values and an empty value when the default item is clicked again.
