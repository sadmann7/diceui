import type { Registry } from "shadcn/schema";

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { registries, type RegistryBase } from "@/registry/registry";

type RegistryItem = Registry["items"][number];

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const LOCAL_IMPORT = /(?:\bfrom|\bimport)\s*\(?\s*["']@\/([^"']+)["']/g;
const ICONS = "registry/icons/icon-placeholder";
const INIT_FILES = new Set(["lib/utils.ts"]);
const TABLECN_ITEM = /^(?:use-)?data-(?:table|grid)/;
const TABLECN_IMPORT =
  /^(?:lib\/data-(?:table|grid)-|hooks\/use-data-(?:table|grid)|components\/data-(?:table|grid)\/)/;
const EXTENSIONS = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];
// TODO: https://linear.app/gamepad/issue/BASE-TBD Examples name dice items
// without `@diceui/` and skip the components they import, so only their own
// files and `@diceui/` dependencies are checked until they're fixed.
const PARTLY_CHECKED_TYPES = new Set(["registry:example"]);

const bases = Object.keys(registries) as RegistryBase[];

describe.each(bases)("%s registry", (base) => {
  const items = registries[base].items;

  it.each(items.map((item) => [item.name, item] as const))(
    "%s ships or depends on every file it imports",
    (_, item) => {
      const problems = findUnresolvedImports(base, item).filter(
        (problem) =>
          !PARTLY_CHECKED_TYPES.has(item.type) ||
          problem.startsWith("@diceui/") ||
          problem.endsWith("doesn't exist"),
      );
      expect(problems).toEqual([]);
    },
  );
});

describe("findUnresolvedImports", () => {
  const items = registries.radix.items;
  const getItem = (name: string) => {
    const item = items.find((entry) => entry.name === name);
    if (!item) throw new Error(`Expected a radix ${name} item`);
    return item;
  };

  it("flags a file the item imports but doesn't ship", () => {
    const item = getItem("angle-slider");
    const trimmed = {
      ...item,
      files: item.files?.filter(
        (file) => !file.path.endsWith("visually-hidden-input.tsx"),
      ),
    };
    expect(findUnresolvedImports("radix", trimmed)).toEqual([
      "components/visually-hidden-input.tsx is imported but not shipped",
    ]);
  });

  it("flags an @diceui dependency the registry doesn't serve", () => {
    const item = getItem("rating");
    const withMissing = {
      ...item,
      registryDependencies: [
        ...(item.registryDependencies ?? []),
        "@diceui/use-missing",
      ],
    };
    expect(findUnresolvedImports("radix", withMissing)).toEqual([
      "@diceui/use-missing is not a radix registry item",
    ]);
  });
});

function findUnresolvedImports(base: RegistryBase, item: RegistryItem) {
  const items = new Map(
    registries[base].items.map((entry) => [entry.name, entry]),
  );
  const shadcnNames = getShadcnNames(base, items);
  const problems = new Set<string>();
  const provided = new Set(INIT_FILES);
  let hasTablecn = false;

  for (const file of item.files ?? []) provided.add(file.path);

  const queue = [...(item.registryDependencies ?? [])];
  const seen = new Set<string>();
  while (queue.length > 0) {
    const dependency = queue.shift() ?? "";
    if (seen.has(dependency)) continue;
    seen.add(dependency);

    if (dependency.startsWith("@diceui/")) {
      const name = dependency.slice("@diceui/".length);
      if (TABLECN_ITEM.test(name)) {
        hasTablecn = true;
        continue;
      }
      const target = items.get(name);
      if (!target) {
        problems.add(`${dependency} is not a ${base} registry item`);
        continue;
      }
      for (const file of target.files ?? []) provided.add(file.path);
      queue.push(...(target.registryDependencies ?? []));
    } else if (shadcnNames.has(dependency)) {
      provided.add(`ui/${dependency}.tsx`);
      provided.add(`hooks/${dependency}.ts`);
    } else if (items.has(dependency)) {
      problems.add(
        `${dependency} resolves against shadcn's registry; use @diceui/${dependency}`,
      );
    } else if (!/^(?:@|https?:)/.test(dependency)) {
      problems.add(`${dependency} is not a shadcn or ${base} registry item`);
    }
  }

  for (const file of item.files ?? []) {
    const source = path.join(ROOT, "registry", "bases", base, file.path);
    if (!existsSync(source)) {
      problems.add(`${file.path} is listed but doesn't exist`);
      continue;
    }
    for (const [, specifier = ""] of readFileSync(source, "utf8").matchAll(
      LOCAL_IMPORT,
    )) {
      if (specifier === ICONS) continue;
      const local = getLocalPath(base, specifier);
      if (local === null) {
        if (hasTablecn && TABLECN_IMPORT.test(specifier)) continue;
        problems.add(`@/${specifier} is outside the ${base} registry`);
        continue;
      }
      if (hasTablecn && TABLECN_IMPORT.test(local)) continue;
      if (!provided.has(local)) {
        problems.add(`${local} is imported but not shipped`);
      }
    }
  }
  return [...problems].sort();
}

function getLocalPath(base: RegistryBase, specifier: string) {
  const prefix = `registry/bases/${base}/`;
  if (!specifier.startsWith(prefix)) return null;
  const relative = specifier.slice(prefix.length).replace(/^ui-rtl\//, "ui/");
  const extension = EXTENSIONS.find((candidate) =>
    existsSync(path.join(ROOT, prefix, relative + candidate)),
  );
  return relative + (extension ?? "");
}

function getShadcnNames(base: RegistryBase, items: Map<string, RegistryItem>) {
  const names = new Set<string>();
  for (const dir of ["ui", "hooks"]) {
    const files = readdirNames(path.join(ROOT, "registry", "bases", base, dir));
    for (const name of files)
      if (!items.has(name) && !TABLECN_ITEM.test(name)) names.add(name);
  }
  return names;
}

function readdirNames(dir: string) {
  return readdirSync(dir)
    .filter((file) => /^[a-z0-9-]+\.tsx?$/.test(file))
    .map((file) => file.replace(/\.tsx?$/, ""));
}
