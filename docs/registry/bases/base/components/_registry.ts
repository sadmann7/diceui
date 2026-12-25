import type { Registry } from "shadcn/schema";

export const components: Registry["items"] = [
  {
    name: "client-only",
    type: "registry:component",
    dependencies: ["@base-ui/utils@0.5.0"],
    files: [
      {
        path: "components/client-only.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "direction-provider",
    type: "registry:component",
    files: [
      {
        path: "components/direction-provider.tsx",
        type: "registry:component",
      },
    ],
    dependencies: ["@base-ui/react"],
  },
  {
    name: "hitbox",
    type: "registry:component",
    files: [
      {
        path: "components/hitbox.tsx",
        type: "registry:component",
      },
    ],
    dependencies: ["@base-ui/react"],
  },
  {
    name: "pending",
    type: "registry:component",
    files: [
      {
        path: "components/pending.tsx",
        type: "registry:component",
      },
    ],
    dependencies: ["@base-ui/react"],
  },
  {
    name: "portal",
    type: "registry:component",
    files: [
      {
        path: "components/portal.tsx",
        type: "registry:component",
      },
    ],
    dependencies: ["@base-ui/react", "@base-ui/utils@0.5.0"],
  },
  {
    name: "presence",
    type: "registry:component",
    files: [
      {
        path: "components/presence.tsx",
        type: "registry:component",
      },
    ],
    dependencies: ["@base-ui/react", "@base-ui/utils@0.5.0"],
  },
  {
    name: "presentation-zoom-select",
    type: "registry:component",
    files: [
      {
        path: "components/presentation-zoom-select.tsx",
        type: "registry:component",
      },
    ],
    registryDependencies: ["select"],
    dependencies: ["@diceui/pptx"],
  },
  {
    name: "skip-nav",
    type: "registry:component",
    dependencies: ["@base-ui/react"],
    files: [
      {
        path: "components/skip-nav.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "visually-hidden",
    type: "registry:component",
    files: [
      {
        path: "components/visually-hidden.tsx",
        type: "registry:component",
      },
    ],
    dependencies: ["@base-ui/react", "@base-ui/utils@0.5.0"],
  },
  {
    name: "visually-hidden-input",
    type: "registry:component",
    dependencies: ["@base-ui/utils@0.5.0"],
    files: [
      {
        path: "components/visually-hidden-input.tsx",
        type: "registry:component",
      },
    ],
  },
];
