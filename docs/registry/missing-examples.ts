import type { Registry } from "shadcn/schema";

import { readdirSync } from "node:fs";
import path from "node:path";

import { registries, type RegistryBase } from "./registry";

type RegistryItem = Registry["items"][number];

interface ExampleBase {
  items: RegistryItem[];
  exampleFiles: string[];
}

const DICEUI_DEPENDENCY = "@diceui/";

function getExampleNames(items: RegistryItem[]) {
  return new Set(
    items
      .filter((item) => item.type === "registry:example")
      .map((item) => item.name),
  );
}

export function findMissingExamples(bases: Record<string, ExampleBase>) {
  const errors: string[] = [];
  const entries = Object.entries(bases);

  for (const [base, { items, exampleFiles }] of entries) {
    const names = getExampleNames(items);
    const itemNames = new Set(items.map((item) => item.name));

    for (const file of exampleFiles) {
      const name = file.replace(/\.tsx?$/, "");
      if (!names.has(name)) {
        errors.push(`${base}: examples/${file} has no registry entry`);
      }
    }

    const missing = new Set<string>();
    for (const [otherBase, other] of entries) {
      if (otherBase === base) continue;

      for (const item of other.items) {
        if (
          item.type !== "registry:example" ||
          names.has(item.name) ||
          missing.has(item.name)
        ) {
          continue;
        }

        // A base without the component, like UI SDK before a port, can't have its demos.
        const hasComponents = (item.registryDependencies ?? [])
          .filter((dependency) => dependency.startsWith(DICEUI_DEPENDENCY))
          .every((dependency) =>
            itemNames.has(dependency.slice(DICEUI_DEPENDENCY.length)),
          );
        if (!hasComponents) continue;

        missing.add(item.name);
        errors.push(
          `${base}: missing example ${item.name}, which ${otherBase} registers`,
        );
      }
    }
  }

  return errors;
}

export function findMissingRegistryExamples(root = process.cwd()) {
  const bases = Object.fromEntries(
    (Object.keys(registries) as RegistryBase[]).map((base) => [
      base,
      {
        items: registries[base].items,
        exampleFiles: readdirSync(
          path.join(root, "registry", "bases", base, "examples"),
        ).filter((file) => /^[^_].*\.tsx?$/.test(file)),
      },
    ]),
  );

  return findMissingExamples(bases);
}
