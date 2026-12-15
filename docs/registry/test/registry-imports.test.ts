// @vitest-environment node

import type { Registry } from "shadcn/schema";

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript-5";
import { describe, expect, it } from "vitest";

import { TABLECN_ITEMS } from "@/lib/tablecn";
import { registries, type RegistryBase } from "@/registry/registry";

type RegistryItem = Registry["items"][number];

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const LOCAL_IMPORT = /(?:\bfrom|\bimport)\s*\(?\s*["']@\/([^"']+)["']/g;
const ICONS = "registry/icons/icon-placeholder";
const INIT_FILES = new Set(["lib/utils.ts"]);
const tablecnItems = new Set<string>(TABLECN_ITEMS);
const TABLECN_IMPORT =
  /^(?:lib|hooks|components)\/(?:use-)?(data-(?:table|grid))\b/;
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
// Video.js adapters load optional peer packages only for these entry points.
const VIDEOJS_PEERS = new Map([
  ["@videojs/react/extensions/google-cast", "@videojs/google-cast"],
  ["@videojs/react/media/hlsjs-video", "@videojs/hlsjs-video"],
  ["@videojs/react/media/mux-video/spf", "@videojs/mux-video"],
  ["@videojs/react/media/shaka-video", "@videojs/shaka-video"],
  ["@videojs/react/media/vimeo-video", "@videojs/vimeo-video"],
  ["@videojs/react/media/youtube-video", "@videojs/youtube-video"],
]);

const bases = Object.keys(registries) as RegistryBase[];
const PARTIAL_BASES = new Set<RegistryBase>(["ui-sdk"]);
const OTHER_BASE_PACKAGES = [
  "@base-ui/react",
  "@radix-ui",
  "cmdk",
  "radix-ui",
  "react-day-picker",
  "vaul",
];

describe.each(bases)("%s registry", (base) => {
  const items = registries[base].items;

  it.each(items.map((item) => [item.name, item] as const))(
    "%s ships or depends on every file it imports",
    (_, item) => {
      expect(findUnresolvedImports(base, item)).toEqual([]);
    },
  );

  it.each(items.map((item) => [item.name, item] as const))(
    "%s declares every npm dependency its files import and no unused ones",
    (_, item) => {
      expect(findDependencyMismatches(base, item)).toEqual([]);
    },
  );
});

describe("registry base parity", () => {
  const getNames = (base: RegistryBase) =>
    registries[base].items
      .filter((item) => item.type !== "registry:example")
      .map((item) => `${item.type}:${item.name}`)
      .sort();
  const completeBases = bases.filter((base) => !PARTIAL_BASES.has(base));

  it("registers the same non-example items in every complete base", () => {
    const [firstBase, ...restBases] = completeBases;
    if (!firstBase) return;
    const expected = getNames(firstBase);
    for (const base of restBases) {
      expect(getNames(base), base).toEqual(expected);
    }
  });

  it.each([...PARTIAL_BASES])(
    "registers only items the complete bases have in %s",
    (base) => {
      const expected = new Set(getNames("radix"));
      const extra = getNames(base).filter((name) => !expected.has(name));
      expect(extra).toEqual([]);
    },
  );

  it.each([...PARTIAL_BASES])(
    "keeps other bases' primitives out of %s",
    (base) => {
      const root = path.join(ROOT, "registry", "bases", base);
      const found = readdirSync(root, { recursive: true, encoding: "utf8" })
        .filter((file) => /\.tsx?$/.test(file))
        .flatMap((file) => {
          const source = readFileSync(path.join(root, file), "utf8");
          return [...source.matchAll(/from\s+["']([^"']+)["']/g)]
            .map((match) => match[1] ?? "")
            .filter((specifier) =>
              OTHER_BASE_PACKAGES.some(
                (pkg) => specifier === pkg || specifier.startsWith(`${pkg}/`),
              ),
            )
            .map((specifier) => `${file} -> ${specifier}`);
        });
      expect(found).toEqual([]);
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

  it("flags a bare Dice UI dependency in an example", () => {
    const item = getItem("mask-input-demo");
    expect(
      findUnresolvedImports("radix", {
        ...item,
        registryDependencies: ["mask-input"],
      }),
    ).toContain(
      "mask-input resolves against shadcn's registry; use @diceui/mask-input",
    );
  });

  it("requires tablecn add-ons separately from the main component", () => {
    const item = getItem("data-grid-demo");
    expect(
      findUnresolvedImports("radix", {
        ...item,
        registryDependencies: ["@diceui/data-grid"],
      }),
    ).toEqual([
      "components/data-grid/data-grid-keyboard-shortcuts requires @diceui/data-grid-keyboard-shortcuts",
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

  it("requires the optional peer loaded by a Video.js adapter", () => {
    const item = getItem("media-player-drm-demo");
    expect(
      findDependencyMismatches("radix", {
        ...item,
        dependencies: ["@videojs/react"],
      }),
    ).toEqual([
      "@videojs/shaka-video is imported but missing from dependencies",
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

  function addImport(specifier: string, isTypeOnly = false) {
    const pkg = getPackageName(specifier);
    if (!pkg) return;
    if (isTypeOnly) {
      typeOnlyImports.add(pkg);
      return;
    }

    runtimeImports.add(pkg);
    const peer = VIDEOJS_PEERS.get(specifier);
    if (peer) runtimeImports.add(peer);
  }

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
        const bindings = node.importClause?.namedBindings;
        const allTypeOnly =
          Boolean(node.importClause?.isTypeOnly) ||
          (!node.importClause?.name &&
            !!bindings &&
            ts.isNamedImports(bindings) &&
            bindings.elements.length > 0 &&
            bindings.elements.every((el) => el.isTypeOnly));
        addImport(node.moduleSpecifier.text, allTypeOnly);
      } else if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        addImport(node.moduleSpecifier.text, node.isTypeOnly);
      } else if (
        ts.isCallExpression(node) &&
        node.expression.kind === ts.SyntaxKind.ImportKeyword &&
        node.arguments[0] &&
        ts.isStringLiteral(node.arguments[0])
      ) {
        addImport(node.arguments[0].text);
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

  for (const file of item.files ?? []) provided.add(file.path);

  const queue = [...(item.registryDependencies ?? [])];
  const seen = new Set<string>();
  while (queue.length > 0) {
    const dependency = queue.shift() ?? "";
    if (seen.has(dependency)) continue;
    seen.add(dependency);

    if (dependency.startsWith("@diceui/")) {
      const name = dependency.slice("@diceui/".length);
      if (tablecnItems.has(name)) continue;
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
      const relative = local ?? specifier;
      const group = TABLECN_IMPORT.exec(relative)?.[1];
      if (group) {
        const name = path.parse(relative).name;
        const dependency = tablecnItems.has(name) ? name : group;
        if (!seen.has(`@diceui/${dependency}`)) {
          problems.add(`${relative} requires @diceui/${dependency}`);
        }
        continue;
      }
      if (local === null) {
        problems.add(`@/${specifier} is outside the ${base} registry`);
        continue;
      }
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
      if (!items.has(name) && !tablecnItems.has(name)) names.add(name);
  }
  return names;
}

function readdirNames(dir: string) {
  return readdirSync(dir)
    .filter((file) => /^[a-z0-9-]+\.tsx?$/.test(file))
    .map((file) => file.replace(/\.tsx?$/, ""));
}
