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
    name: "circular-progress",
    type: "registry:ui",
    files: [
      {
        path: "ui/circular-progress.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@ui-sdk/react"],
    cssVars: {
      theme: {
        "--animate-spin-around": "spin-around 0.8s linear infinite",
      },
    },
    css: {
      "@keyframes spin-around": {
        "0%": {
          transform: "rotate(-90deg)",
        },
        "100%": {
          transform: "rotate(270deg)",
        },
      },
    },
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
    name: "command-stack",
    type: "registry:ui",
    files: [
      {
        path: "ui/command-stack.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["command", "input-group"],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
  },
  {
    name: "compare-slider",
    type: "registry:ui",
    files: [
      {
        path: "ui/compare-slider.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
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
    name: "kanban",
    type: "registry:ui",
    files: [
      {
        path: "ui/kanban.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: [
      "@ui-sdk/core",
      "@ui-sdk/react",
      "@base-ui/utils",
      "@dnd-kit/core",
      "@dnd-kit/sortable",
      "@dnd-kit/utilities",
    ],
  },
  {
    name: "fps",
    type: "registry:ui",
    dependencies: ["@base-ui/utils@0.5.0"],
    files: [
      {
        path: "ui/fps.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "gauge",
    type: "registry:ui",
    files: [
      {
        path: "ui/gauge.tsx",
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
    name: "marquee",
    type: "registry:ui",
    files: [
      {
        path: "ui/marquee.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@base-ui/utils", "@ui-sdk/core", "@ui-sdk/react"],
    cssVars: {
      theme: {
        "--animate-marquee-left":
          "marquee-left var(--marquee-duration) linear var(--marquee-loop-count)",
        "--animate-marquee-right":
          "marquee-right var(--marquee-duration) linear var(--marquee-loop-count)",
        "--animate-marquee-left-rtl":
          "marquee-left-rtl var(--marquee-duration) linear var(--marquee-loop-count)",
        "--animate-marquee-right-rtl":
          "marquee-right-rtl var(--marquee-duration) linear var(--marquee-loop-count)",
        "--animate-marquee-up":
          "marquee-up var(--marquee-duration) linear var(--marquee-loop-count)",
        "--animate-marquee-down":
          "marquee-down var(--marquee-duration) linear var(--marquee-loop-count)",
      },
    },
    css: {
      "@keyframes marquee-left": {
        "0%": {
          transform: "translateX(0%)",
        },
        "100%": {
          transform: "translateX(calc(-100% - var(--marquee-gap)))",
        },
      },
      "@keyframes marquee-right": {
        "0%": {
          transform: "translateX(calc(-100% - var(--marquee-gap)))",
        },
        "100%": {
          transform: "translateX(0%)",
        },
      },
      "@keyframes marquee-up": {
        "0%": {
          transform: "translateY(0%)",
        },
        "100%": {
          transform: "translateY(calc(-100% - var(--marquee-gap)))",
        },
      },
      "@keyframes marquee-down": {
        "0%": {
          transform: "translateY(calc(-100% - var(--marquee-gap)))",
        },
        "100%": {
          transform: "translateY(0%)",
        },
      },
      "@keyframes marquee-left-rtl": {
        "0%": {
          transform: "translateX(0%)",
        },
        "100%": {
          transform: "translateX(calc(100% + var(--marquee-gap)))",
        },
      },
      "@keyframes marquee-right-rtl": {
        "0%": {
          transform: "translateX(calc(100% + var(--marquee-gap)))",
        },
        "100%": {
          transform: "translateX(0%)",
        },
      },
    },
  },
  {
    name: "masonry",
    type: "registry:ui",
    files: [
      {
        path: "ui/masonry.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
  },
  {
    name: "media-player",
    type: "registry:ui",
    files: [
      {
        path: "ui/media-player.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["button", "dropdown-menu", "direction"],
    dependencies: ["@base-ui/utils", "@ui-sdk/react", "@videojs/react"],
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
    name: "qr-code",
    type: "registry:ui",
    files: [
      {
        path: "ui/qr-code.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@base-ui/utils", "@ui-sdk/react", "qrcode"],
    devDependencies: ["@types/qrcode"],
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
    name: "shortcut-recorder",
    type: "registry:ui",
    files: [
      {
        path: "ui/shortcut-recorder.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["button", "@diceui/kbd-shortcut"],
    dependencies: ["@base-ui/utils@0.5.0"],
  },
  {
    name: "shortcuts-dialog",
    type: "registry:ui",
    files: [
      {
        path: "ui/shortcuts-dialog.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: [
      "dialog",
      "input-group",
      "@diceui/shortcut-recorder",
    ],
    dependencies: ["@ui-sdk/react", "@base-ui/utils@0.5.0"],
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
    name: "stack",
    type: "registry:ui",
    files: [
      {
        path: "ui/stack.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@ui-sdk/react"],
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
    name: "tail-view",
    type: "registry:ui",
    files: [
      {
        path: "ui/tail-view.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["button", "input-group"],
    dependencies: ["@base-ui/utils@0.5.0", "@tanstack/react-virtual"],
  },
  {
    name: "timeline",
    type: "registry:ui",
    files: [
      {
        path: "ui/timeline.tsx",
        type: "registry:ui",
      },
    ],
    dependencies: ["@base-ui/utils", "@ui-sdk/react"],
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
    name: "editor",
    type: "registry:ui",
    files: [
      {
        path: "ui/editor.tsx",
        type: "registry:ui",
      },
    ],
    registryDependencies: ["button", "input", "popover", "select"],
    dependencies: [
      "@base-ui/utils",
      "@floating-ui/react-dom",
      "@tiptap/core",
      "@tiptap/extension-list",
      "@tiptap/extensions",
      "@tiptap/markdown",
      "@tiptap/pm",
      "@tiptap/react",
      "@tiptap/starter-kit",
      "@ui-sdk/react",
    ],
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
    name: "kbd-shortcut",
    type: "registry:ui",
    files: [
      {
        path: "ui/kbd-shortcut.tsx",
        type: "registry:ui",
      },
      {
        path: "lib/shortcut.ts",
        type: "registry:lib",
      },
    ],
    registryDependencies: ["kbd"],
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
    name: "presentation",
    type: "registry:ui",
    dependencies: ["@diceui/pptx"],
    registryDependencies: ["button", "use-mobile"],
    files: [
      {
        path: "ui/presentation.tsx",
        type: "registry:ui",
      },
    ],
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
