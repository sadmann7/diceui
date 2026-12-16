import type { Registry } from "shadcn/schema";

export const components: Registry["items"] = [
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
];
