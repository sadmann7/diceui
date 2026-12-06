// @vitest-environment node

import type { Registry } from "shadcn/schema";

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript-5";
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
const IMPLICIT_PACKAGES = new Set([
  "class-variance-authority",
  "clsx",
  "cn",
  "lucide-react",
  "next",
  "react",
  "react-dom",
  "tailwind-merge",
]);
const FORBIDDEN_DEPENDENCIES = new Set([
  "class-variance-authority",
  "lucide-react",
  "react-dom",
]);
// TODO: https://linear.app/gamepad/issue/BASE-504 Examples name dice items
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

  const nonExampleItems = items.filter(
    (item) =>
      !PARTLY_CHECKED_TYPES.has(item.type) && !TABLECN_ITEM.test(item.name),
  );

  it.each(nonExampleItems.map((item) => [item.name, item] as const))(
    "%s declares every npm dependency its files import and no unused ones",
    (_, item) => {
      expect(findDependencyMismatches(base, item)).toEqual([]);
    },
  );
});

describe("registry base parity", () => {
  it("registers the same non-example items in every base", () => {
    const getNames = (base: RegistryBase) =>
      registries[base].items
        .filter((item) => !PARTLY_CHECKED_TYPES.has(item.type))
        .map((item) => `${item.type}:${item.name}`)
        .sort();

    const [firstBase, ...restBases] = bases;
    if (!firstBase) return;
    const expected = getNames(firstBase);
    for (const base of restBases) {
      expect(getNames(base), base).toEqual(expected);
    }
  });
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

describe("findDependencyMismatches", () => {
  const items = registries.radix.items;
  const getItem = (name: string) => {
    const item = items.find((entry) => entry.name === name);
    if (!item) throw new Error(`Expected a radix ${name} item`);
    return item;
  };

  it("flags a runtime npm import missing from dependencies", () => {
    const item = getItem("rating");
    const withoutUtils = {
      ...item,
      dependencies: item.dependencies?.filter(
        (dep) => !dep.startsWith("@base-ui/utils"),
      ),
    };
    expect(findDependencyMismatches("radix", withoutUtils)).toEqual([
      "@base-ui/utils is imported but missing from dependencies",
    ]);
  });

  it("flags an unused npm package left in dependencies", () => {
    const item = getItem("rating");
    const withUnused = {
      ...item,
      dependencies: [...(item.dependencies ?? []), "@dnd-kit/modifiers"],
    };
    expect(findDependencyMismatches("radix", withUnused)).toEqual([
      "@dnd-kit/modifiers is in dependencies but never imported",
    ]);
  });

  it("flags project-setup packages declared in dependencies", () => {
    const item = getItem("rating");
    const withSetupDep = {
      ...item,
      dependencies: [...(item.dependencies ?? []), "lucide-react"],
    };
    expect(findDependencyMismatches("radix", withSetupDep)).toEqual([
      "lucide-react is part of project setup and should not be in dependencies",
    ]);
  });
});

function findDependencyMismatches(base: RegistryBase, item: RegistryItem) {
  const declared = new Set(
    (item.dependencies ?? []).map((dep) => stripVersion(dep)),
  );
  const runtimeImports = new Set<string>();
  const typeOnlyImports = new Set<string>();

  for (const file of item.files ?? []) {
    const sourcePath = path.join(ROOT, "registry", "bases", base, file.path);
    if (!existsSync(sourcePath)) continue;
    const source = readFileSync(sourcePath, "utf8");
    const sourceFile = ts.createSourceFile(
      sourcePath,
      source,
      ts.ScriptTarget.Latest,
      true,
      sourcePath.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );

    const visit = (node: ts.Node) => {
      if (
        ts.isImportDeclaration(node) &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        const pkg = getPackageName(node.moduleSpecifier.text);
        if (pkg) {
          const bindings = node.importClause?.namedBindings;
          const allTypeOnly =
            Boolean(node.importClause?.isTypeOnly) ||
            (!node.importClause?.name &&
              Boolean(bindings) &&
              ts.isNamedImports(bindings!) &&
              bindings!.elements.length > 0 &&
              bindings!.elements.every((el) => el.isTypeOnly));
          if (allTypeOnly) typeOnlyImports.add(pkg);
          else runtimeImports.add(pkg);
        }
      } else if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        const pkg = getPackageName(node.moduleSpecifier.text);
        if (pkg) {
          if (node.isTypeOnly) typeOnlyImports.add(pkg);
          else runtimeImports.add(pkg);
        }
      } else if (
        ts.isCallExpression(node) &&
        node.expression.kind === ts.SyntaxKind.ImportKeyword &&
        node.arguments[0] &&
        ts.isStringLiteral(node.arguments[0])
      ) {
        const pkg = getPackageName(node.arguments[0].text);
        if (pkg) runtimeImports.add(pkg);
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }

  const problems = new Set<string>();
  for (const pkg of runtimeImports) {
    if (IMPLICIT_PACKAGES.has(pkg)) continue;
    if (!declared.has(pkg)) {
      problems.add(`${pkg} is imported but missing from dependencies`);
    }
  }
  for (const pkg of declared) {
    if (FORBIDDEN_DEPENDENCIES.has(pkg)) {
      problems.add(
        `${pkg} is part of project setup and should not be in dependencies`,
      );
      continue;
    }
    if (!runtimeImports.has(pkg) && !typeOnlyImports.has(pkg)) {
      problems.add(`${pkg} is in dependencies but never imported`);
    }
  }
  return [...problems].sort();
}

function getPackageName(specifier: string) {
  if (
    specifier.startsWith(".") ||
    specifier.startsWith("@/") ||
    specifier.startsWith("node:")
  ) {
    return null;
  }
  if (specifier.startsWith("@")) {
    const parts = specifier.split("/");
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : specifier;
  }
  return specifier.split("/")[0] ?? null;
}

function stripVersion(dependency: string) {
  const searchFrom = dependency.startsWith("@") ? 1 : 0;
  const atIndex = dependency.indexOf("@", searchFrom);
  return atIndex === -1 ? dependency : dependency.slice(0, atIndex);
}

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
