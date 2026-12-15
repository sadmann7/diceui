import type { Registry } from "shadcn/schema";

export const ui: Registry["items"] = [
  {
    name: "action-bar",
    type: "registry:ui",
    files: [
      {
        path: "ui/action-bar.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["button"],
    dependencies: ["@ui-sdk/core", "@ui-sdk/react", "@base-ui/utils"],
  },
  {
    name: "avatar-group",
    type: "registry:ui",
    files: [
      {
        path: "ui/avatar-group.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@ui-sdk/react"],
  },
  {
    name: "badge-overflow",
    type: "registry:ui",
    files: [
      {
        path: "ui/badge-overflow.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@ui-sdk/react", "@base-ui/utils"],
  },
  {
    name: "banner",
    type: "registry:ui",
    files: [
      {
        path: "ui/banner.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["button"],
    dependencies: ["@ui-sdk/react", "@base-ui/utils"],
  },
  {
    name: "checkbox-group",
    type: "registry:ui",
    dependencies: ["@diceui/checkbox-group"],
    files: [
      {
        path: "ui/checkbox-group.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "color-swatch",
    type: "registry:ui",
    files: [
      {
        path: "ui/color-swatch.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@ui-sdk/react"],
  },
  {
    name: "combobox",
    type: "registry:ui",
    dependencies: ["@diceui/combobox"],
    files: [
      {
        path: "ui/combobox.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "faceted",
    type: "registry:ui",
    files: [
      {
        path: "ui/faceted.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@ui-sdk/react"],
  },
  {
    name: "listbox",
    type: "registry:ui",
    dependencies: ["@diceui/listbox"],
    files: [
      {
        path: "ui/listbox.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "mention",
    type: "registry:ui",
    dependencies: ["@diceui/mention"],
    files: [
      {
        path: "ui/mention.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "relative-time-card",
    type: "registry:ui",
    files: [
      {
        path: "ui/relative-time-card.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["hover-card"],
    dependencies: ["@base-ui/utils@0.5.0"],
  },
  {
    name: "responsive-dialog",
    type: "registry:ui",
    files: [
      {
        path: "ui/responsive-dialog.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["dialog", "drawer"],
    dependencies: ["@base-ui/utils"],
  },
  {
    name: "scroll-spy",
    type: "registry:ui",
    files: [
      {
        path: "ui/scroll-spy.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@ui-sdk/react", "@base-ui/utils"],
  },
  {
    name: "scroller",
    type: "registry:ui",
    files: [
      {
        path: "ui/scroller.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@ui-sdk/react", "@base-ui/utils"],
  },
  {
    name: "selection-toolbar",
    type: "registry:ui",
    files: [
      {
        path: "ui/selection-toolbar.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["button"],
    dependencies: [
      "@ui-sdk/core",
      "@ui-sdk/react",
      "@base-ui/utils",
      "@floating-ui/react-dom",
    ],
  },
  {
    name: "sortable",
    type: "registry:ui",
    files: [
      {
        path: "ui/sortable.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: [
      "@ui-sdk/core",
      "@ui-sdk/react",
      "@base-ui/utils",
      "@dnd-kit/core",
      "@dnd-kit/modifiers",
      "@dnd-kit/sortable",
      "@dnd-kit/utilities",
    ],
  },
  {
    name: "speed-dial",
    type: "registry:ui",
    files: [
      {
        path: "ui/speed-dial.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["button"],
    dependencies: ["@ui-sdk/react", "@base-ui/utils"],
  },
  {
    name: "stat",
    type: "registry:ui",
    files: [
      {
        path: "ui/stat.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["separator"],
  },
  {
    name: "status",
    type: "registry:ui",
    files: [
      {
        path: "ui/status.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@ui-sdk/react"],
  },
  {
    name: "stepper",
    type: "registry:ui",
    files: [
      {
        path: "ui/stepper.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@ui-sdk/core", "@ui-sdk/react", "@base-ui/utils"],
  },
  {
    name: "swap",
    type: "registry:ui",
    files: [
      {
        path: "ui/swap.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
  },
  {
    name: "tags-input",
    type: "registry:ui",
    dependencies: ["@diceui/tags-input"],
    files: [
      {
        path: "ui/tags-input.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "tour",
    type: "registry:ui",
    files: [
      {
        path: "ui/tour.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["button"],
    dependencies: ["@ui-sdk/react", "@base-ui/utils", "@floating-ui/react-dom"],
  },
  {
    name: "angle-slider",
    type: "registry:ui",
    files: [
      {
        path: "ui/angle-slider.tsx",
        type: "registry:ui",
      },
      {
        path: "ui/direction.tsx",
        type: "registry:ui",
      },
      {
        path: "components/visually-hidden-input.tsx",
        type: "registry:component",
      },
    ],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
  },
  {
    name: "cropper",
    type: "registry:ui",
    files: [
      {
        path: "ui/cropper.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
  },
  {
    name: "editable",
    type: "registry:ui",
    files: [
      {
        path: "ui/editable.tsx",
        type: "registry:ui",
      },
      {
        path: "ui/direction.tsx",
        type: "registry:ui",
      },
      {
        path: "components/visually-hidden-input.tsx",
        type: "registry:component",
      },
    ],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
  },
  {
    name: "file-upload",
    type: "registry:ui",
    files: [
      {
        path: "ui/file-upload.tsx",
        type: "registry:ui",
      },
      {
        path: "ui/direction.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
  },
  {
    name: "key-value",
    type: "registry:ui",
    files: [
      {
        path: "ui/key-value.tsx",
        type: "registry:ui",
      },
      {
        path: "components/visually-hidden-input.tsx",
        type: "registry:component",
      },
    ],
    registryDependencies: ["button", "input", "textarea"],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
  },
  {
    name: "mask-input",
    type: "registry:ui",
    files: [
      {
        path: "ui/mask-input.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@ui-sdk/react"],
  },
  {
    name: "rating",
    type: "registry:ui",
    files: [
      {
        path: "ui/rating.tsx",
        type: "registry:ui",
      },
      {
        path: "ui/direction.tsx",
        type: "registry:ui",
      },
      {
        path: "components/visually-hidden-input.tsx",
        type: "registry:component",
      },
    ],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
  },
  {
    name: "segmented-input",
    type: "registry:ui",
    files: [
      {
        path: "ui/segmented-input.tsx",
        type: "registry:ui",
      },
      {
        path: "ui/direction.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["input"],
    dependencies: ["@ui-sdk/react"],
  },
  {
    name: "color-picker",
    type: "registry:ui",
    files: [
      {
        path: "ui/color-picker.tsx",
        type: "registry:ui",
      },
      {
        path: "ui/direction.tsx",
        type: "registry:ui",
      },
      {
        path: "components/visually-hidden-input.tsx",
        type: "registry:component",
      },
    ],
    registryDependencies: ["button", "input", "popover", "select"],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
  },
  {
    name: "phone-input",
    type: "registry:ui",
    files: [
      {
        path: "ui/phone-input.tsx",
        type: "registry:ui",
      },
      {
        path: "components/visually-hidden-input.tsx",
        type: "registry:component",
      },
    ],
    registryDependencies: ["popover", "command", "input"],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
  },
  {
    name: "query-builder",
    type: "registry:ui",
    files: [
      {
        path: "ui/query-builder.tsx",
        type: "registry:ui",
      },
      {
        path: "lib/query-builder.ts",
        type: "registry:lib",
      },
    ],
    registryDependencies: ["button", "input", "select", "@diceui/faceted"],
    dependencies: ["@base-ui/utils@0.5.0", "@ui-sdk/react"],
  },
  {
    name: "time-picker",
    type: "registry:ui",
    files: [
      {
        path: "ui/time-picker.tsx",
        type: "registry:ui",
      },
      {
        path: "components/visually-hidden-input.tsx",
        type: "registry:component",
      },
    ],
    registryDependencies: ["popover"],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
    css: {
      "@utility scrollbar-none": {
        "scrollbar-width": "none",
        "&::-webkit-scrollbar": {
          display: "none",
        },
      },
    },
  },
];
