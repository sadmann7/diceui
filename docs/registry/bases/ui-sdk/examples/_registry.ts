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
    name: "compare-slider-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/compare-slider"],
    files: [
      {
        path: "examples/compare-slider-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "compare-slider-controlled-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/compare-slider"],
    files: [
      {
        path: "examples/compare-slider-controlled-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "compare-slider-customization-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/compare-slider"],
    files: [
      {
        path: "examples/compare-slider-customization-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "compare-slider-vertical-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/compare-slider"],
    files: [
      {
        path: "examples/compare-slider-vertical-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "circular-progress-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/circular-progress"],
    files: [
      {
        path: "examples/circular-progress-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "circular-progress-interactive-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/circular-progress"],
    files: [
      {
        path: "examples/circular-progress-interactive-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "circular-progress-colors-demo",
    type: "registry:example",
    dependencies: ["motion"],
    registryDependencies: ["@diceui/circular-progress"],
    files: [
      {
        path: "examples/circular-progress-colors-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "fps-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/fps"],
    files: [
      {
        path: "examples/fps-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "fps-strategy-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/fps"],
    files: [
      {
        path: "examples/fps-strategy-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "gauge-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/gauge"],
    files: [
      {
        path: "examples/gauge-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "gauge-sizes-demo",
    type: "registry:example",
    dependencies: ["motion"],
    registryDependencies: ["@diceui/gauge"],
    files: [
      {
        path: "examples/gauge-sizes-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "gauge-colors-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/gauge"],
    files: [
      {
        path: "examples/gauge-colors-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "gauge-variants-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/gauge"],
    files: [
      {
        path: "examples/gauge-variants-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "stack-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/stack"],
    files: [
      {
        path: "examples/stack-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "stack-no-expand-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/stack"],
    files: [
      {
        path: "examples/stack-no-expand-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "stack-side-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/stack"],
    files: [
      {
        path: "examples/stack-side-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "qr-code-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/qr-code"],
    files: [
      {
        path: "examples/qr-code-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "qr-code-customization-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/qr-code"],
    files: [
      {
        path: "examples/qr-code-customization-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "qr-code-overlay-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/qr-code"],
    files: [
      {
        path: "examples/qr-code-overlay-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "qr-code-formats-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/qr-code"],
    files: [
      {
        path: "examples/qr-code-formats-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "marquee-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/marquee"],
    files: [
      {
        path: "examples/marquee-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "marquee-logo-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/marquee"],
    files: [
      {
        path: "examples/marquee-logo-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "marquee-vertical-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/marquee"],
    files: [
      {
        path: "examples/marquee-vertical-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "marquee-rtl-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/marquee"],
    files: [
      {
        path: "examples/marquee-rtl-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "masonry-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/masonry", "skeleton"],
    files: [
      {
        path: "examples/masonry-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "masonry-linear-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/masonry", "skeleton"],
    files: [
      {
        path: "examples/masonry-linear-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "masonry-ssr-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/masonry", "skeleton"],
    files: [
      {
        path: "examples/masonry-ssr-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "timeline-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/timeline"],
    files: [
      {
        path: "examples/timeline-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "timeline-horizontal-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/timeline"],
    files: [
      {
        path: "examples/timeline-horizontal-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "timeline-alternate-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/timeline"],
    files: [
      {
        path: "examples/timeline-alternate-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "timeline-horizontal-alternate-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/timeline"],
    files: [
      {
        path: "examples/timeline-horizontal-alternate-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "timeline-custom-dot-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/timeline"],
    files: [
      {
        path: "examples/timeline-custom-dot-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "timeline-rtl-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/timeline"],
    files: [
      {
        path: "examples/timeline-rtl-demo.tsx",
        type: "registry:example",
      },
    ],
  },
];
