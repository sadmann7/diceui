import type { Registry } from "shadcn/schema";

export const examples: Registry["items"] = [
  {
    name: "data-grid-demo",
    type: "registry:example",
    dependencies: ["@tanstack/react-table", "@faker-js/faker"],
    registryDependencies: [
      "@diceui/data-grid",
      "@diceui/data-grid-keyboard-shortcuts",
    ],
    files: [
      {
        path: "examples/data-grid-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "data-table-demo",
    type: "registry:example",
    dependencies: ["@tanstack/react-table"],
    registryDependencies: [
      "@diceui/data-table",
      "@diceui/data-table-select-column",
      "badge",
      "button",
      "dropdown-menu",
    ],
    files: [
      {
        path: "examples/data-table-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "color-swatch-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/color-swatch"],
    files: [
      {
        path: "examples/color-swatch-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "color-swatch-sizes-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/color-swatch"],
    files: [
      {
        path: "examples/color-swatch-sizes-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "color-swatch-transparency-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/color-swatch"],
    files: [
      {
        path: "examples/color-swatch-transparency-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "sortable-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/sortable"],
    files: [
      {
        path: "examples/sortable-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "sortable-placeholder-overlay-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/sortable"],
    files: [
      {
        path: "examples/sortable-placeholder-overlay-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "sortable-handle-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/sortable", "table"],
    files: [
      {
        path: "examples/sortable-handle-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "sortable-primitive-values-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/sortable"],
    files: [
      {
        path: "examples/sortable-primitive-values-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "stat-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/stat", "dropdown-menu"],
    files: [
      {
        path: "examples/stat-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "stat-variants-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/stat"],
    files: [
      {
        path: "examples/stat-variants-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "stat-layout-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/stat"],
    files: [
      {
        path: "examples/stat-layout-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "status-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/status"],
    files: [
      {
        path: "examples/status-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "status-variants-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/status"],
    files: [
      {
        path: "examples/status-variants-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "status-text-only-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/status"],
    files: [
      {
        path: "examples/status-text-only-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "status-list-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/status"],
    files: [
      {
        path: "examples/status-list-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "swap-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/swap"],
    files: [
      {
        path: "examples/swap-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "swap-animations-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/swap"],
    files: [
      {
        path: "examples/swap-animations-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "relative-time-card-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/relative-time-card"],
    files: [
      {
        path: "examples/relative-time-card-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "relative-time-card-basic-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/relative-time-card"],
    files: [
      {
        path: "examples/relative-time-card-basic-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "relative-time-card-variants-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/relative-time-card"],
    files: [
      {
        path: "examples/relative-time-card-variants-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "relative-time-card-timezones-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/relative-time-card"],
    files: [
      {
        path: "examples/relative-time-card-timezones-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "responsive-dialog-demo",
    type: "registry:example",
    registryDependencies: [
      "button",
      "input",
      "label",
      "@diceui/responsive-dialog",
    ],
    files: [
      {
        path: "examples/responsive-dialog-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "responsive-dialog-confirm-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/responsive-dialog"],
    files: [
      {
        path: "examples/responsive-dialog-confirm-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "mention-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/mention", "textarea"],
    files: [
      {
        path: "examples/mention-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "mention-custom-filter-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/mention", "textarea"],
    files: [
      {
        path: "examples/mention-custom-filter-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "mention-controlled-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/mention", "textarea"],
    files: [
      {
        path: "examples/mention-controlled-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "mention-custom-trigger-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/mention", "textarea"],
    files: [
      {
        path: "examples/mention-custom-trigger-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "mention-multiple-triggers-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/mention", "textarea"],
    files: [
      {
        path: "examples/mention-multiple-triggers-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "tags-input-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/tags-input"],
    files: [
      {
        path: "examples/tags-input-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "tags-input-editable-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/tags-input"],
    files: [
      {
        path: "examples/tags-input-editable-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "tags-input-sortable-demo",
    type: "registry:example",
    dependencies: ["@dnd-kit/core"],
    registryDependencies: ["@diceui/sortable", "@diceui/tags-input"],
    files: [
      {
        path: "examples/tags-input-sortable-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "tags-input-validation-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["@diceui/tags-input"],
    files: [
      {
        path: "examples/tags-input-validation-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "faceted-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/faceted"],
    files: [
      {
        path: "examples/faceted-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "faceted-multiple-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/faceted"],
    files: [
      {
        path: "examples/faceted-multiple-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "faceted-groups-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/faceted"],
    files: [
      {
        path: "examples/faceted-groups-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "faceted-async-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/faceted"],
    files: [
      {
        path: "examples/faceted-async-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "faceted-controlled-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/faceted"],
    files: [
      {
        path: "examples/faceted-controlled-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "color-picker-controlled-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/color-picker", "button"],
    files: [
      {
        path: "examples/color-picker-controlled-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "color-picker-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/color-picker"],
    files: [
      {
        path: "examples/color-picker-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "color-picker-form-demo",
    type: "registry:example",
    dependencies: ["@hookform/resolvers", "react-hook-form", "zod", "sonner"],
    registryDependencies: ["@diceui/color-picker", "button", "@diceui/form"],
    files: [
      {
        path: "examples/color-picker-form-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "color-picker-inline-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/color-picker"],
    files: [
      {
        path: "examples/color-picker-inline-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "phone-input-custom-countries-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/phone-input"],
    files: [
      {
        path: "examples/phone-input-custom-countries-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "phone-input-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/phone-input"],
    files: [
      {
        path: "examples/phone-input-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "phone-input-form-demo",
    type: "registry:example",
    dependencies: ["@hookform/resolvers", "react-hook-form", "zod", "sonner"],
    registryDependencies: ["@diceui/phone-input", "button", "@diceui/form"],
    files: [
      {
        path: "examples/phone-input-form-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "query-builder-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/query-builder", "button-group"],
    files: [
      {
        path: "examples/query-builder-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "query-builder-filter-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/query-builder", "button-group", "table"],
    files: [
      {
        path: "examples/query-builder-filter-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "query-builder-sortable-demo",
    type: "registry:example",
    dependencies: ["@dnd-kit/core", "@dnd-kit/sortable"],
    registryDependencies: [
      "@diceui/query-builder",
      "button-group",
      "@diceui/sortable",
      "button",
    ],
    files: [
      {
        path: "examples/query-builder-sortable-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "query-builder-sql-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/query-builder", "button-group", "select"],
    files: [
      {
        path: "examples/query-builder-sql-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "time-picker-controlled-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/time-picker"],
    files: [
      {
        path: "examples/time-picker-controlled-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "time-picker-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/time-picker"],
    files: [
      {
        path: "examples/time-picker-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "time-picker-form-demo",
    type: "registry:example",
    dependencies: ["@hookform/resolvers", "react-hook-form", "sonner", "zod"],
    registryDependencies: ["button", "@diceui/form", "@diceui/time-picker"],
    files: [
      {
        path: "examples/time-picker-form-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "time-picker-input-group-click-action-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/time-picker"],
    files: [
      {
        path: "examples/time-picker-input-group-click-action-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "time-picker-open-on-focus-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/time-picker"],
    files: [
      {
        path: "examples/time-picker-open-on-focus-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "time-picker-placeholder-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/time-picker"],
    files: [
      {
        path: "examples/time-picker-placeholder-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "time-picker-seconds-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/time-picker"],
    files: [
      {
        path: "examples/time-picker-seconds-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "time-picker-step-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/time-picker"],
    files: [
      {
        path: "examples/time-picker-step-demo.tsx",
        type: "registry:example",
      },
    ],
  },
];
