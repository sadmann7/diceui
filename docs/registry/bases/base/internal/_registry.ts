import type { Registry } from "shadcn/schema";

export const internal: Registry["items"] = [
  {
    name: "form",
    type: "registry:internal",
    dependencies: ["@base-ui/react", "react-hook-form"],
    registryDependencies: ["label"],
    files: [{ path: "ui/form.tsx", type: "registry:ui" }],
  },
];
