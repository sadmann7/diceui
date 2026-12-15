import type { Registry } from "shadcn/schema";

export const ui: Registry["items"] = [
  {
    "name": "checkbox-group",
    "type": "registry:ui",
    "dependencies": [
      "@diceui/checkbox-group"
    ],
    "files": [
      {
        "path": "ui/checkbox-group.tsx",
        "type": "registry:ui"
      }
    ]
  },
  {
    "name": "color-swatch",
    "type": "registry:ui",
    "files": [
      {
        "path": "ui/color-swatch.tsx",
        "type": "registry:ui"
      }
    ],
    "dependencies": [
      "@ui-sdk/core",
      "@ui-sdk/react"
    ]
  },
  {
    "name": "combobox",
    "type": "registry:ui",
    "dependencies": [
      "@diceui/combobox"
    ],
    "files": [
      {
        "path": "ui/combobox.tsx",
        "type": "registry:ui"
      }
    ]
  },
  {
    "name": "faceted",
    "type": "registry:ui",
    "files": [
      {
        "path": "ui/faceted.tsx",
        "type": "registry:ui"
      }
    ],
    "registryDependencies": [
      "command",
      "popover"
    ],
    "dependencies": [
      "@ui-sdk/core",
      "@ui-sdk/react",
      "@base-ui/utils",
      "cmdk"
    ]
  },
  {
    "name": "listbox",
    "type": "registry:ui",
    "dependencies": [
      "@diceui/listbox"
    ],
    "files": [
      {
        "path": "ui/listbox.tsx",
        "type": "registry:ui"
      }
    ]
  },
  {
    "name": "mention",
    "type": "registry:ui",
    "dependencies": [
      "@diceui/mention"
    ],
    "files": [
      {
        "path": "ui/mention.tsx",
        "type": "registry:ui"
      }
    ]
  },
  {
    "name": "relative-time-card",
    "type": "registry:ui",
    "files": [
      {
        "path": "ui/relative-time-card.tsx",
        "type": "registry:ui"
      }
    ],
    "registryDependencies": [
      "hover-card"
    ],
    "dependencies": [
      "@base-ui/utils@0.5.0"
    ]
  },
  {
    "name": "responsive-dialog",
    "type": "registry:ui",
    "files": [
      {
        "path": "ui/responsive-dialog.tsx",
        "type": "registry:ui"
      }
    ],
    "registryDependencies": [
      "dialog",
      "drawer"
    ],
    "dependencies": [
      "@base-ui/utils"
    ]
  },
  {
    "name": "sortable",
    "type": "registry:ui",
    "files": [
      {
        "path": "ui/sortable.tsx",
        "type": "registry:ui"
      }
    ],
    "dependencies": [
      "@ui-sdk/core",
      "@ui-sdk/react",
      "@base-ui/utils",
      "@dnd-kit/core",
      "@dnd-kit/modifiers",
      "@dnd-kit/sortable",
      "@dnd-kit/utilities"
    ]
  },
  {
    "name": "stat",
    "type": "registry:ui",
    "files": [
      {
        "path": "ui/stat.tsx",
        "type": "registry:ui"
      }
    ],
    "registryDependencies": [
      "separator"
    ]
  },
  {
    "name": "status",
    "type": "registry:ui",
    "files": [
      {
        "path": "ui/status.tsx",
        "type": "registry:ui"
      }
    ],
    "dependencies": [
      "@ui-sdk/core",
      "@ui-sdk/react"
    ]
  },
  {
    "name": "swap",
    "type": "registry:ui",
    "files": [
      {
        "path": "ui/swap.tsx",
        "type": "registry:ui"
      }
    ],
    "dependencies": [
      "@ui-sdk/core",
      "@ui-sdk/react",
      "@base-ui/utils"
    ]
  },
  {
    "name": "tags-input",
    "type": "registry:ui",
    "dependencies": [
      "@diceui/tags-input"
    ],
    "files": [
      {
        "path": "ui/tags-input.tsx",
        "type": "registry:ui"
      }
    ]
  }
];
