// @vitest-environment node

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createStyleMap, transformStyle } from "shadcn/utils";
import { describe, expect, test } from "vitest";

import { registries, type RegistryBase } from "@/registry/registry";
import { STYLES } from "@/registry/styles";
import {
  createStyleGenerator,
  getOverridesPath,
  getRoleHints,
  getRules,
} from "@/scripts/sync-styles.mts";

const read = (file: string) =>
  readFileSync(path.join(import.meta.dirname, file), "utf8");

const sourceCss = read("style-new-york.css");
const sourceRules = getRules(sourceCss);
const roleHints = getRoleHints(sourceCss);
const generate = createStyleGenerator(JSON.parse(read("shadcn/roles.json")));

const BASES_ROOT = path.resolve(import.meta.dirname, "..", "bases");
const SHADCN_STYLES_DIR = path.join(import.meta.dirname, "shadcn");
const MARKER_PATTERN = /\b(cn-[a-z0-9-]+)\b/g;
const NON_STYLE_MARKERS = new Set([
  "cn-font-heading",
  "cn-logical-sides",
  "cn-menu-target",
  "cn-menu-translucent",
  "cn-rtl-flip",
]);
const TABLECN_ITEM = /^(?:use-)?data-(?:table|grid)/;

const shadcnStyleMap = Object.assign(
  {},
  ...readdirSync(SHADCN_STYLES_DIR)
    .filter((file) => file.endsWith(".css"))
    .map((file) =>
      createStyleMap(readFileSync(path.join(SHADCN_STYLES_DIR, file), "utf8")),
    ),
);
const fullStyleMap: Record<string, string> = {
  ...shadcnStyleMap,
  ...createStyleMap(sourceCss),
};

const ownedRegistryFiles = getOwnedRegistryFiles();

describe.each(STYLES.map((style) => style.name))("style-%s.css", (style) => {
  const rules = getRules(read(`style-${style}.css`));
  const overridesPath = getOverridesPath(style);
  const overrides = getRules(
    existsSync(overridesPath) ? readFileSync(overridesPath, "utf8") : "",
  );

  test("has a rule for every marker in style-new-york.css", () => {
    expect([...rules.keys()]).toEqual([...sourceRules.keys()]);
  });

  test("only overrides markers in style-new-york.css", () => {
    for (const marker of overrides.keys()) {
      expect(sourceRules.has(marker), marker).toBe(true);
    }
  });

  test("is up to date with `pnpm styles:sync`", () => {
    for (const [marker, classes] of sourceRules) {
      expect(rules.get(marker), marker).toBe(
        overrides.get(marker) ??
          generate(classes, style, marker, roleHints.get(marker)),
      );
    }
  });
});

describe("style markers", () => {
  test("every cn-* marker used in owned registry files is defined", () => {
    const missing: string[] = [];
    for (const { label, source } of ownedRegistryFiles) {
      for (const marker of extractStyleMarkers(source)) {
        if (!(marker in fullStyleMap)) {
          missing.push(`${label}: ${marker}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  test("every cn-* marker in style-new-york.css is used by a registry file", () => {
    const used = new Set<string>();
    for (const { source } of ownedRegistryFiles) {
      for (const marker of extractStyleMarkers(source)) used.add(marker);
    }
    const unused = [...sourceRules.keys()].filter(
      (marker) => !used.has(marker),
    );
    expect(unused).toEqual([]);
  });

  test("transformStyle resolves every cn-* marker in owned registry files", async () => {
    const uncompiled: string[] = [];
    for (const { label, source } of ownedRegistryFiles) {
      const leftover = await findUncompiledMarkers(source, fullStyleMap);
      for (const marker of leftover) uncompiled.push(`${label}: ${marker}`);
    }
    expect(uncompiled).toEqual([]);
  }, 30_000);

  test("flags a marker placed where transformStyle cannot compile it", async () => {
    const broken = `
      function Overlay({ className }: { className?: string }) {
        const cls = cn("cn-query-builder-value", className);
        return <div className={cls} />;
      }
    `;
    expect(await findUncompiledMarkers(broken, fullStyleMap)).toEqual([
      "cn-query-builder-value",
    ]);
  });
});

function getOwnedRegistryFiles() {
  const files: { label: string; source: string }[] = [];
  const seen = new Set<string>();
  for (const base of Object.keys(registries) as RegistryBase[]) {
    for (const item of registries[base].items) {
      if (item.type === "registry:example" || TABLECN_ITEM.test(item.name)) {
        continue;
      }
      for (const file of item.files ?? []) {
        const label = `${base}/${file.path}`;
        if (seen.has(label)) continue;
        seen.add(label);
        const fullPath = path.join(BASES_ROOT, base, file.path);
        if (!existsSync(fullPath)) continue;
        files.push({ label, source: readFileSync(fullPath, "utf8") });
      }
    }
  }
  return files;
}

function extractStyleMarkers(source: string) {
  const markers = new Set<string>();
  for (const [, marker = ""] of source.matchAll(MARKER_PATTERN)) {
    if (!NON_STYLE_MARKERS.has(marker)) markers.add(marker);
  }
  return [...markers].sort();
}

async function findUncompiledMarkers(
  source: string,
  styleMap: Record<string, string>,
) {
  if (extractStyleMarkers(source).length === 0) return [];
  const compiled = await transformStyle(source, { styleMap });
  return extractStyleMarkers(compiled);
}
