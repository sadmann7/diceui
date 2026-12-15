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
    name: "kanban-demo",
    type: "registry:example",
    registryDependencies: ["badge", "button", "@diceui/kanban"],
    files: [
      {
        path: "examples/kanban-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "kanban-placeholder-overlay-demo",
    type: "registry:example",
    registryDependencies: ["badge", "button", "@diceui/kanban"],
    files: [
      {
        path: "examples/kanban-placeholder-overlay-demo.tsx",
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
    name: "action-bar-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/action-bar", "checkbox", "label"],
    files: [
      {
        path: "examples/action-bar-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "action-bar-position-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/action-bar", "label", "select", "switch"],
    files: [
      {
        path: "examples/action-bar-position-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "avatar-group-demo",
    type: "registry:example",
    registryDependencies: ["avatar", "@diceui/avatar-group"],
    files: [
      {
        path: "examples/avatar-group-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "avatar-group-truncation-demo",
    type: "registry:example",
    registryDependencies: ["avatar", "@diceui/avatar-group"],
    files: [
      {
        path: "examples/avatar-group-truncation-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "avatar-group-rtl-demo",
    type: "registry:example",
    registryDependencies: ["avatar", "@diceui/avatar-group"],
    files: [
      {
        path: "examples/avatar-group-rtl-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "avatar-group-icons-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/avatar-group"],
    files: [
      {
        path: "examples/avatar-group-icons-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "avatar-group-custom-overflow-demo",
    type: "registry:example",
    registryDependencies: ["avatar", "@diceui/avatar-group"],
    files: [
      {
        path: "examples/avatar-group-custom-overflow-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "badge-overflow-demo",
    type: "registry:example",
    registryDependencies: ["badge", "@diceui/badge-overflow"],
    files: [
      {
        path: "examples/badge-overflow-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "badge-overflow-multiline-demo",
    type: "registry:example",
    registryDependencies: ["badge", "@diceui/badge-overflow"],
    files: [
      {
        path: "examples/badge-overflow-multiline-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "badge-overflow-interactive-demo",
    type: "registry:example",
    registryDependencies: [
      "badge",
      "@diceui/badge-overflow",
      "button",
      "input",
    ],
    files: [
      {
        path: "examples/badge-overflow-interactive-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "banner-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/banner", "button"],
    files: [
      {
        path: "examples/banner-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "banner-stacked-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/banner", "button"],
    files: [
      {
        path: "examples/banner-stacked-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "scroller-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/scroller"],
    files: [
      {
        path: "examples/scroller-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "scroller-hidden-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/scroller"],
    files: [
      {
        path: "examples/scroller-hidden-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "scroller-horizontal-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/scroller"],
    files: [
      {
        path: "examples/scroller-horizontal-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "scroller-navigation-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/scroller"],
    files: [
      {
        path: "examples/scroller-navigation-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "scroll-spy-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/scroll-spy"],
    files: [
      {
        path: "examples/scroll-spy-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "scroll-spy-controlled-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/scroll-spy"],
    files: [
      {
        path: "examples/scroll-spy-controlled-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "scroll-spy-vertical-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/scroll-spy"],
    files: [
      {
        path: "examples/scroll-spy-vertical-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "stepper-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/stepper"],
    files: [
      {
        path: "examples/stepper-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "stepper-form-demo",
    type: "registry:example",
    dependencies: ["zod", "react-hook-form", "@hookform/resolvers", "sonner"],
    registryDependencies: [
      "@diceui/stepper",
      "button",
      "@diceui/form",
      "input",
      "textarea",
    ],
    files: [
      {
        path: "examples/stepper-form-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "stepper-validation-demo",
    type: "registry:example",
    dependencies: ["zod", "react-hook-form", "@hookform/resolvers", "sonner"],
    registryDependencies: [
      "@diceui/stepper",
      "button",
      "@diceui/form",
      "input",
      "textarea",
    ],
    files: [
      {
        path: "examples/stepper-validation-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "stepper-vertical-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/stepper"],
    files: [
      {
        path: "examples/stepper-vertical-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "selection-toolbar-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/selection-toolbar"],
    files: [
      {
        path: "examples/selection-toolbar-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "selection-toolbar-info-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/selection-toolbar"],
    files: [
      {
        path: "examples/selection-toolbar-info-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "speed-dial-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["@diceui/speed-dial"],
    files: [
      {
        path: "examples/speed-dial-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "speed-dial-controlled-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["button", "@diceui/speed-dial"],
    files: [
      {
        path: "examples/speed-dial-controlled-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "speed-dial-side-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["@diceui/speed-dial"],
    files: [
      {
        path: "examples/speed-dial-side-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "speed-dial-labels-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["@diceui/speed-dial"],
    files: [
      {
        path: "examples/speed-dial-labels-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "speed-dial-hover-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["@diceui/speed-dial"],
    files: [
      {
        path: "examples/speed-dial-hover-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "tour-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/tour"],
    files: [
      {
        path: "examples/tour-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "tour-controlled-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/tour"],
    files: [
      {
        path: "examples/tour-controlled-demo.tsx",
        type: "registry:example",
      },
    ],
  },
];
