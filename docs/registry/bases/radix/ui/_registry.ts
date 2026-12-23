import type { Registry } from "shadcn/schema";

export const ui: Registry["items"] = [
  {
    name: "action-bar",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    registryDependencies: ["button"],
    files: [
      {
        path: "ui/action-bar.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "angle-slider",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    files: [
      {
        path: "ui/angle-slider.tsx",
        type: "registry:ui",
      },
      {
        path: "components/visually-hidden-input.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "avatar-group",
    type: "registry:ui",
    dependencies: ["radix-ui"],
    files: [
      {
        path: "ui/avatar-group.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "badge-overflow",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    files: [
      {
        path: "ui/badge-overflow.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "banner",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    registryDependencies: ["button"],
    files: [
      {
        path: "ui/banner.tsx",
        type: "registry:ui",
      },
    ],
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
    dependencies: ["radix-ui"],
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
    files: [
      {
        path: "ui/circular-progress.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "color-picker",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    registryDependencies: ["button", "input", "popover", "select"],
    files: [
      {
        path: "ui/color-picker.tsx",
        type: "registry:ui",
      },
      {
        path: "components/visually-hidden-input.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "color-swatch",
    type: "registry:ui",
    dependencies: ["radix-ui"],
    files: [
      {
        path: "ui/color-swatch.tsx",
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
    dependencies: ["cmdk", "@base-ui/utils@0.5.0"],
  },
  {
    name: "compare-slider",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    files: [
      {
        path: "ui/compare-slider.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "cropper",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    files: [
      {
        path: "ui/cropper.tsx",
        type: "registry:ui",
      },
    ],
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
    name: "editor",
    type: "registry:ui",
    dependencies: [
      "@floating-ui/react-dom",
      "@tiptap/core",
      "@tiptap/extension-list",
      "@tiptap/extensions",
      "@tiptap/markdown",
      "@tiptap/pm",
      "@tiptap/react",
      "@tiptap/starter-kit",
      "@tiptap/suggestion",
      "radix-ui",
      "@base-ui/utils@0.5.0",
    ],
    registryDependencies: ["button", "input", "popover", "select", "separator"],
    files: [
      {
        path: "ui/editor.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "editable",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    files: [
      {
        path: "ui/editable.tsx",
        type: "registry:ui",
      },
      {
        path: "components/visually-hidden-input.tsx",
        type: "registry:component",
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
    registryDependencies: ["command", "popover"],
    dependencies: ["cmdk", "radix-ui", "@base-ui/utils@0.5.0"],
  },
  {
    name: "file-upload",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    files: [
      {
        path: "ui/file-upload.tsx",
        type: "registry:ui",
      },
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
    dependencies: ["radix-ui"],
    files: [
      {
        path: "ui/gauge.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "kanban",
    type: "registry:ui",
    dependencies: [
      "@dnd-kit/core",
      "@dnd-kit/sortable",
      "@dnd-kit/utilities",
      "radix-ui",
      "@base-ui/utils@0.5.0",
    ],
    files: [
      {
        path: "ui/kanban.tsx",
        type: "registry:ui",
      },
    ],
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
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    registryDependencies: ["button", "input", "textarea"],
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
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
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
    files: [
      {
        path: "ui/marquee.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "mask-input",
    type: "registry:ui",
    dependencies: ["radix-ui"],
    files: [
      {
        path: "ui/mask-input.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "masonry",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    files: [
      {
        path: "ui/masonry.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "media-player",
    type: "registry:ui",
    docs: "The media player renders its menus inside itself so they stay visible in fullscreen. Add a `container` prop to DropdownMenuContent in your dropdown-menu and pass it to the portal: https://diceui.com/docs/components/radix/media-player#installation",
    dependencies: ["radix-ui", "@videojs/react", "@base-ui/utils@0.5.0"],
    registryDependencies: ["button", "dropdown-menu"],
    files: [
      {
        path: "ui/media-player.tsx",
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
    name: "phone-input",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    registryDependencies: ["command", "input", "popover"],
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
    name: "relative-time-card",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    registryDependencies: ["hover-card"],
    files: [
      {
        path: "ui/relative-time-card.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "responsive-dialog",
    type: "registry:ui",
    dependencies: ["@base-ui/utils@0.5.0"],
    registryDependencies: ["dialog", "drawer"],
    files: [
      {
        path: "ui/responsive-dialog.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "scroller",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    files: [
      {
        path: "ui/scroller.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "scroll-spy",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    files: [
      {
        path: "ui/scroll-spy.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "segmented-input",
    type: "registry:ui",
    dependencies: ["radix-ui"],
    registryDependencies: ["input"],
    files: [
      {
        path: "ui/segmented-input.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "selection-toolbar",
    type: "registry:ui",
    dependencies: [
      "@floating-ui/react-dom",
      "radix-ui",
      "@base-ui/utils@0.5.0",
    ],
    registryDependencies: ["button"],
    files: [
      {
        path: "ui/selection-toolbar.tsx",
        type: "registry:ui",
      },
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
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
  },
  {
    name: "sortable",
    type: "registry:ui",
    dependencies: [
      "@dnd-kit/core",
      "@dnd-kit/modifiers",
      "@dnd-kit/sortable",
      "@dnd-kit/utilities",
      "radix-ui",
      "@base-ui/utils@0.5.0",
    ],
    files: [
      {
        path: "ui/sortable.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "speed-dial",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    registryDependencies: ["button"],
    files: [
      {
        path: "ui/speed-dial.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "stack",
    type: "registry:ui",
    dependencies: ["radix-ui"],
    files: [
      {
        path: "ui/stack.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "stat",
    type: "registry:ui",
    registryDependencies: ["separator"],
    files: [
      {
        path: "ui/stat.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "status",
    type: "registry:ui",
    dependencies: ["radix-ui"],
    files: [
      {
        path: "ui/status.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "stepper",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    registryDependencies: ["button"],
    files: [
      {
        path: "ui/stepper.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "swap",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    files: [
      {
        path: "ui/swap.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "qr-code",
    type: "registry:ui",
    dependencies: ["radix-ui", "qrcode", "@base-ui/utils@0.5.0"],
    devDependencies: ["@types/qrcode"],
    files: [
      {
        path: "ui/qr-code.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "query-builder",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    registryDependencies: ["button", "input", "select", "@diceui/faceted"],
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
  },
  {
    name: "rating",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    files: [
      {
        path: "ui/rating.tsx",
        type: "registry:ui",
      },
      {
        path: "components/visually-hidden-input.tsx",
        type: "registry:component",
      },
    ],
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
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    files: [
      {
        path: "ui/timeline.tsx",
        type: "registry:ui",
      },
    ],
  },
  {
    name: "time-picker",
    type: "registry:ui",
    dependencies: ["radix-ui", "@base-ui/utils@0.5.0"],
    registryDependencies: ["popover"],
    css: {
      "@utility scrollbar-none": {
        "scrollbar-width": "none",
        "&::-webkit-scrollbar": {
          display: "none",
        },
      },
    },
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
  },
  {
    name: "tour",
    type: "registry:ui",
    dependencies: [
      "@floating-ui/react-dom",
      "radix-ui",
      "@base-ui/utils@0.5.0",
    ],
    registryDependencies: ["button"],
    files: [
      {
        path: "ui/tour.tsx",
        type: "registry:ui",
      },
    ],
  },
];
