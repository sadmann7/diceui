import type { Registry } from "shadcn/schema";

export const examples: Registry["items"] = [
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
    name: "angle-slider-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/angle-slider"],
    files: [
      {
        path: "examples/angle-slider-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "angle-slider-controlled-demo",
    type: "registry:example",
    dependencies: ["motion"],
    registryDependencies: ["@diceui/angle-slider", "button"],
    files: [
      {
        path: "examples/angle-slider-controlled-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "angle-slider-range-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/angle-slider"],
    files: [
      {
        path: "examples/angle-slider-range-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "angle-slider-themes-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/angle-slider"],
    files: [
      {
        path: "examples/angle-slider-themes-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "angle-slider-form-demo",
    type: "registry:example",
    dependencies: ["@hookform/resolvers", "react-hook-form", "zod", "sonner"],
    registryDependencies: ["@diceui/angle-slider", "button", "@diceui/form"],
    files: [
      {
        path: "examples/angle-slider-form-demo.tsx",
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
    name: "cropper-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/cropper"],
    files: [
      {
        path: "examples/cropper-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "cropper-controlled-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/cropper", "button", "label", "slider"],
    files: [
      {
        path: "examples/cropper-controlled-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "cropper-file-upload-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: [
      "@diceui/cropper",
      "button",
      "dialog",
      "label",
      "slider",
      "@diceui/file-upload",
    ],
    files: [
      {
        path: "examples/cropper-file-upload-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "cropper-shapes-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/cropper", "label", "select", "switch"],
    files: [
      {
        path: "examples/cropper-shapes-demo.tsx",
        type: "registry:example",
      },
    ],
  },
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
    name: "data-table-url-state-demo",
    type: "registry:example",
    dependencies: ["@tanstack/react-table"],
    registryDependencies: [
      "@diceui/data-table",
      "@diceui/data-table-url-state",
      "badge",
    ],
    files: [
      {
        path: "examples/data-table-url-state-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "data-table-async-demo",
    type: "registry:example",
    dependencies: ["@tanstack/react-table"],
    registryDependencies: ["@diceui/data-table", "badge", "button"],
    files: [
      {
        path: "examples/data-table-async-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "cropper-video-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/cropper", "button"],
    files: [
      {
        path: "examples/cropper-video-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "file-upload-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["button", "@diceui/file-upload"],
    files: [
      {
        path: "examples/file-upload-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "file-upload-chat-input-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["button", "@diceui/file-upload", "textarea"],
    files: [
      {
        path: "examples/file-upload-chat-input-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "file-upload-circular-progress-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["button", "@diceui/file-upload"],
    files: [
      {
        path: "examples/file-upload-circular-progress-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "file-upload-direct-upload-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["button", "@diceui/file-upload"],
    files: [
      {
        path: "examples/file-upload-direct-upload-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "file-upload-fill-progress-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["button", "@diceui/file-upload"],
    files: [
      {
        path: "examples/file-upload-fill-progress-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "file-upload-form-demo",
    type: "registry:example",
    dependencies: ["zod", "@hookform/resolvers", "react-hook-form", "sonner"],
    registryDependencies: ["button", "@diceui/file-upload", "@diceui/form"],
    files: [
      {
        path: "examples/file-upload-form-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "file-upload-uploadthing-demo",
    type: "registry:example",
    dependencies: ["uploadthing", "@uploadthing/react", "sonner"],
    registryDependencies: ["button", "@diceui/file-upload"],
    files: [
      {
        path: "examples/file-upload-uploadthing-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "file-upload-validation-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["button", "@diceui/file-upload"],
    files: [
      {
        path: "examples/file-upload-validation-demo.tsx",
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
    name: "checkbox-group-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/checkbox-group"],
    files: [
      {
        path: "examples/checkbox-group-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "checkbox-group-animated-demo",
    type: "registry:example",
    dependencies: ["@diceui/checkbox-group"],
    files: [
      {
        path: "examples/checkbox-group-animated-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "checkbox-group-horizontal-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/checkbox-group"],
    files: [
      {
        path: "examples/checkbox-group-horizontal-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "checkbox-group-multi-selection-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/checkbox-group"],
    files: [
      {
        path: "examples/checkbox-group-multi-selection-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "checkbox-group-validation-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/checkbox-group"],
    files: [
      {
        path: "examples/checkbox-group-validation-demo.tsx",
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
    name: "combobox-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/combobox"],
    files: [
      {
        path: "examples/combobox-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "combobox-custom-filter-demo",
    type: "registry:example",
    dependencies: ["match-sorter"],
    registryDependencies: ["@diceui/combobox"],
    files: [
      {
        path: "examples/combobox-custom-filter-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "combobox-debounced-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/combobox"],
    files: [
      {
        path: "examples/combobox-debounced-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "combobox-groups-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/combobox"],
    files: [
      {
        path: "examples/combobox-groups-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "combobox-multiple-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/combobox"],
    files: [
      {
        path: "examples/combobox-multiple-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "combobox-tags-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/combobox", "@diceui/tags-input"],
    files: [
      {
        path: "examples/combobox-tags-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "combobox-virtualized-demo",
    type: "registry:example",
    dependencies: ["@tanstack/react-virtual"],
    registryDependencies: ["@diceui/combobox"],
    files: [
      {
        path: "examples/combobox-virtualized-demo.tsx",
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
    name: "editable-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/editable", "button"],
    files: [
      {
        path: "examples/editable-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "editable-double-click-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/editable", "button"],
    files: [
      {
        path: "examples/editable-double-click-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "editable-autosize-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/editable", "button"],
    files: [
      {
        path: "examples/editable-autosize-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "editable-todo-list-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/editable", "checkbox", "button"],
    files: [
      {
        path: "examples/editable-todo-list-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "editable-form-demo",
    type: "registry:example",
    dependencies: ["react-hook-form", "@hookform/resolvers", "zod", "sonner"],
    registryDependencies: ["@diceui/editable", "@diceui/form", "button"],
    files: [
      {
        path: "examples/editable-form-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "editable-dialog-demo",
    type: "registry:example",
    registryDependencies: ["button", "dialog", "@diceui/editable"],
    files: [
      {
        path: "examples/editable-dialog-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "editor-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/editor"],
    files: [
      {
        path: "examples/editor-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "editor-minimal-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/editor"],
    files: [
      {
        path: "examples/editor-minimal-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "editor-markdown-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/editor"],
    files: [
      {
        path: "examples/editor-markdown-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "editor-character-count-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/editor"],
    files: [
      {
        path: "examples/editor-character-count-demo.tsx",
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
    name: "hitbox-demo",
    type: "registry:example",
    registryDependencies: ["checkbox", "@diceui/hitbox"],
    files: [
      {
        path: "examples/hitbox-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "hitbox-debug-demo",
    type: "registry:example",
    registryDependencies: ["checkbox", "@diceui/hitbox"],
    files: [
      {
        path: "examples/hitbox-debug-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "hitbox-positions-demo",
    type: "registry:example",
    registryDependencies: ["checkbox", "@diceui/hitbox"],
    files: [
      {
        path: "examples/hitbox-positions-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "hitbox-radii-demo",
    type: "registry:example",
    registryDependencies: ["checkbox", "@diceui/hitbox"],
    files: [
      {
        path: "examples/hitbox-radii-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "hitbox-sizes-demo",
    type: "registry:example",
    registryDependencies: ["checkbox", "@diceui/hitbox"],
    files: [
      {
        path: "examples/hitbox-sizes-demo.tsx",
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
    name: "key-value-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/key-value"],
    files: [
      {
        path: "examples/key-value-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "key-value-paste-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/key-value"],
    files: [
      {
        path: "examples/key-value-paste-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "listbox-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/listbox"],
    files: [
      {
        path: "examples/listbox-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "listbox-grid-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/listbox"],
    files: [
      {
        path: "examples/listbox-grid-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "listbox-group-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/listbox"],
    files: [
      {
        path: "examples/listbox-group-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "listbox-horizontal-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/listbox"],
    files: [
      {
        path: "examples/listbox-horizontal-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "key-value-validation-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/key-value"],
    files: [
      {
        path: "examples/key-value-validation-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "key-value-form-demo",
    type: "registry:example",
    dependencies: ["react-hook-form", "zod", "@hookform/resolvers", "sonner"],
    registryDependencies: [
      "@diceui/key-value",
      "button",
      "@diceui/form",
      "input",
    ],
    files: [
      {
        path: "examples/key-value-form-demo.tsx",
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
    name: "segmented-input-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/segmented-input"],
    files: [
      {
        path: "examples/segmented-input-demo.tsx",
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
    name: "segmented-input-form-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["button", "@diceui/segmented-input"],
    files: [
      {
        path: "examples/segmented-input-form-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "segmented-input-rgb-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/segmented-input"],
    files: [
      {
        path: "examples/segmented-input-rgb-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "segmented-input-vertical-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/segmented-input"],
    files: [
      {
        path: "examples/segmented-input-vertical-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "skip-nav-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/skip-nav"],
    files: [
      {
        path: "examples/skip-nav-demo.tsx",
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
    name: "pending-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/pending", "button"],
    files: [
      {
        path: "examples/pending-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "pending-wrapper-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/pending", "button"],
    files: [
      {
        path: "examples/pending-wrapper-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "pending-form-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/pending", "button", "input", "label"],
    files: [
      {
        path: "examples/pending-form-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "pending-link-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/pending"],
    files: [
      {
        path: "examples/pending-link-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "pending-switch-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/pending", "switch", "label"],
    files: [
      {
        path: "examples/pending-switch-demo.tsx",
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
    name: "query-builder-command-filter-demo",
    type: "registry:example",
    registryDependencies: [
      "@diceui/query-builder",
      "button",
      "button-group",
      "@diceui/command-stack",
      "popover",
    ],
    files: [
      {
        path: "examples/query-builder-command-filter-demo.tsx",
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
    name: "rating-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/rating"],
    files: [
      {
        path: "examples/rating-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "rating-themes-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/rating"],
    files: [
      {
        path: "examples/rating-themes-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "rating-controlled-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/rating", "button"],
    files: [
      {
        path: "examples/rating-controlled-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "rating-form-demo",
    type: "registry:example",
    dependencies: ["react-hook-form", "zod", "sonner", "@hookform/resolvers"],
    registryDependencies: ["@diceui/rating", "button", "@diceui/form"],
    files: [
      {
        path: "examples/rating-form-demo.tsx",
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
    name: "mask-input-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/mask-input", "label"],
    files: [
      {
        path: "examples/mask-input-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "mask-input-custom-pattern-demo",
    type: "registry:example",
    registryDependencies: ["label", "@diceui/mask-input"],
    files: [
      {
        path: "examples/mask-input-custom-pattern-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "mask-input-validation-modes-demo",
    type: "registry:example",
    registryDependencies: ["badge", "label", "@diceui/mask-input", "button"],
    files: [
      {
        path: "examples/mask-input-validation-modes-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "mask-input-card-information-demo",
    type: "registry:example",
    dependencies: ["sonner"],
    registryDependencies: ["card", "label", "@diceui/mask-input", "button"],
    files: [
      {
        path: "examples/mask-input-card-information-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "mask-input-form-demo",
    type: "registry:example",
    dependencies: ["react-hook-form", "zod", "@hookform/resolvers", "sonner"],
    registryDependencies: ["button", "@diceui/form", "@diceui/mask-input"],
    files: [
      {
        path: "examples/mask-input-form-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "media-player-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/media-player"],
    files: [
      {
        path: "examples/media-player-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "media-player-audio-track-demo",
    type: "registry:example",
    dependencies: ["@videojs/react"],
    registryDependencies: ["@diceui/media-player"],
    files: [
      {
        path: "examples/media-player-audio-track-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "media-player-custom-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/media-player"],
    files: [
      {
        path: "examples/media-player-custom-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "media-player-drm-demo",
    type: "registry:example",
    dependencies: ["@videojs/react", "@videojs/shaka-video"],
    registryDependencies: ["@diceui/media-player"],
    files: [
      {
        path: "examples/media-player-drm-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "media-player-audio-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/media-player"],
    files: [
      {
        path: "examples/media-player-audio-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "media-player-error-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/media-player"],
    files: [
      {
        path: "examples/media-player-error-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "media-player-hls-demo",
    type: "registry:example",
    dependencies: ["@videojs/react", "@videojs/hlsjs-video"],
    registryDependencies: ["@diceui/media-player"],
    files: [
      {
        path: "examples/media-player-hls-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "media-player-playlist-demo",
    type: "registry:example",
    dependencies: ["@videojs/react"],
    registryDependencies: ["button", "@diceui/media-player", "scroll-area"],
    files: [
      {
        path: "examples/media-player-playlist-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "media-player-remote-playback-demo",
    type: "registry:example",
    dependencies: ["@videojs/react", "@videojs/google-cast"],
    registryDependencies: ["@diceui/media-player"],
    files: [
      {
        path: "examples/media-player-remote-playback-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "media-player-settings-demo",
    type: "registry:example",
    dependencies: ["@videojs/react", "@videojs/hlsjs-video"],
    registryDependencies: ["@diceui/media-player"],
    files: [
      {
        path: "examples/media-player-settings-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "media-player-storage-demo",
    type: "registry:example",
    dependencies: ["@videojs/react", "@videojs/mux-video"],
    registryDependencies: ["@diceui/media-player"],
    files: [
      {
        path: "examples/media-player-storage-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "media-player-vimeo-demo",
    type: "registry:example",
    dependencies: ["@videojs/react", "@videojs/vimeo-video"],
    registryDependencies: ["@diceui/media-player"],
    files: [
      {
        path: "examples/media-player-vimeo-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "media-player-youtube-demo",
    type: "registry:example",
    dependencies: ["@videojs/react", "@videojs/youtube-video"],
    registryDependencies: ["@diceui/media-player"],
    files: [
      {
        path: "examples/media-player-youtube-demo.tsx",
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
    name: "presentation-demo",
    type: "registry:example",
    dependencies: ["@diceui/pptx"],
    registryDependencies: ["@diceui/presentation", "input"],
    files: [
      {
        path: "examples/presentation-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "presentation-editing-demo",
    type: "registry:example",
    dependencies: [
      "@diceui/pptx",
      "@dnd-kit/core",
      "@dnd-kit/modifiers",
      "@dnd-kit/sortable",
      "@dnd-kit/utilities",
      "sonner",
    ],
    registryDependencies: [
      "@diceui/presentation",
      "@diceui/presentation-zoom-select",
      "button",
      "dropdown-menu",
      "input",
      "separator",
      "tooltip",
    ],
    files: [
      {
        path: "examples/presentation-editing-demo.tsx",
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
    name: "tail-view-demo",
    type: "registry:example",
    files: [
      {
        path: "examples/tail-view-demo.tsx",
        type: "registry:example",
      },
    ],
    registryDependencies: ["@diceui/tail-view"],
  },
  {
    name: "tail-view-large-demo",
    type: "registry:example",
    files: [
      {
        path: "examples/tail-view-large-demo.tsx",
        type: "registry:example",
      },
    ],
    registryDependencies: ["button", "@diceui/tail-view"],
  },
  {
    name: "tail-view-wrap-demo",
    type: "registry:example",
    files: [
      {
        path: "examples/tail-view-wrap-demo.tsx",
        type: "registry:example",
      },
    ],
    registryDependencies: ["@diceui/tail-view"],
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
    name: "command-stack-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/command-stack"],
    files: [
      {
        path: "examples/command-stack-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "command-stack-dialog-demo",
    type: "registry:example",
    registryDependencies: ["button", "command", "@diceui/command-stack"],
    files: [
      {
        path: "examples/command-stack-dialog-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "command-stack-popover-demo",
    type: "registry:example",
    registryDependencies: ["button", "@diceui/command-stack", "popover"],
    files: [
      {
        path: "examples/command-stack-popover-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "command-stack-async-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/command-stack"],
    files: [
      {
        path: "examples/command-stack-async-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "command-stack-workspace-demo",
    type: "registry:example",
    registryDependencies: ["@diceui/command-stack"],
    files: [
      {
        path: "examples/command-stack-workspace-demo.tsx",
        type: "registry:example",
      },
    ],
  },
  {
    name: "kbd-shortcut-demo",
    type: "registry:example",
    files: [
      {
        path: "examples/kbd-shortcut-demo.tsx",
        type: "registry:example",
      },
    ],
    registryDependencies: ["@diceui/kbd-shortcut"],
  },
  {
    name: "shortcut-recorder-demo",
    type: "registry:example",
    files: [
      {
        path: "examples/shortcut-recorder-demo.tsx",
        type: "registry:example",
      },
    ],
    registryDependencies: ["label", "@diceui/shortcut-recorder"],
  },
  {
    name: "shortcuts-dialog-demo",
    type: "registry:example",
    files: [
      {
        path: "examples/shortcuts-dialog-demo.tsx",
        type: "registry:example",
      },
    ],
    registryDependencies: ["button", "kbd", "@diceui/shortcuts-dialog"],
  },
  {
    name: "shortcuts-dialog-flat-demo",
    type: "registry:example",
    files: [
      {
        path: "examples/shortcuts-dialog-flat-demo.tsx",
        type: "registry:example",
      },
    ],
    registryDependencies: ["button", "@diceui/shortcuts-dialog"],
  },
  {
    name: "shortcuts-dialog-editable-demo",
    type: "registry:example",
    files: [
      {
        path: "examples/shortcuts-dialog-editable-demo.tsx",
        type: "registry:example",
      },
    ],
    registryDependencies: ["button", "select", "@diceui/shortcuts-dialog"],
  },
];
