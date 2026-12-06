import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const DOC_NAMES = new Set(["AGENTS.md", "REVIEW.md", "CONTRIBUTING.md"]);
const SKIPPED_DIRS = new Set([".git", ".next", ".turbo", "node_modules"]);
const PNPM_BUILTINS = new Set(["add", "dlx", "exec", "i", "install", "run"]);
const CODE_SPAN = /`([^`\n]+)`/g;
const PNPM_COMMAND =
  /\bpnpm (?:(?:--filter[= ]|-F )"?([^\s"]+)"? )?(?:run )?([\w:-]+)/g;
const FILE_EXTENSION = /\.(?:[cm]?[jt]sx?|json|jsonc|md|mdx|ya?ml|css)$/;
const TURBO_BLOCK =
  /<!-- BEGIN:turborepo-agent-rules -->[\s\S]*?<!-- END:turborepo-agent-rules -->/g;

describe("agent docs", () => {
  it.each(findDocs(ROOT).map((doc) => path.relative(ROOT, doc)))(
    "%s names only paths and scripts that exist",
    (doc) => {
      const text = readFileSync(path.join(ROOT, doc), "utf8").replace(
        TURBO_BLOCK,
        "",
      );
      expect(findStaleReferences(text, path.dirname(doc))).toEqual([]);
    },
  );

  it("flags a missing path and an unknown script", () => {
    const text = [
      "Run `pnpm check:everything` and `pnpm --filter docs build:everything`,",
      "then read `docs/registry/bases/radix/ui/missing.tsx`.",
      "`docs/registry/bases/[base]/ui/` and `Radix/Base UI` are prose.",
    ].join("\n");
    expect(findStaleReferences(text, ".")).toEqual([
      "path docs/registry/bases/radix/ui/missing.tsx",
      "script pnpm check:everything",
      "script pnpm --filter docs build:everything",
    ]);
  });
});

function findDocs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return SKIPPED_DIRS.has(entry.name) ? [] : findDocs(entryPath);
    }
    return DOC_NAMES.has(entry.name) ? [entryPath] : [];
  });
}

function findStaleReferences(text: string, docDir: string) {
  const stale: string[] = [];
  const bases = [...new Set([docDir, "."])];
  for (const [, span = ""] of text.matchAll(CODE_SPAN)) {
    if (!bases.some((base) => isRepoPath(span, base))) continue;
    const exists = bases.some((base) =>
      existsSync(path.join(ROOT, base, span)),
    );
    if (!exists && !bases.some((base) => isIgnored(span, base)))
      stale.push(`path ${span}`);
  }
  for (const [command, filter, script = ""] of text.matchAll(PNPM_COMMAND)) {
    if (PNPM_BUILTINS.has(script) || filter?.includes("*")) continue;
    const packageDir = filter ? findPackageDir(filter) : docDir;
    if (!packageDir || !getScripts(packageDir).has(script)) {
      stale.push(`script ${command}`);
    }
  }
  return stale;
}

function isRepoPath(span: string, base: string) {
  if (/[\s*<>{}[\]$:]|^[@/]|^https?:/.test(span)) return false;
  const [first = ""] = span.split("/");
  return (
    span.includes("/") &&
    (existsSync(path.join(ROOT, base, first)) || FILE_EXTENSION.test(span))
  );
}

function findPackageDir(name: string) {
  const dirs = [
    "docs",
    ...readdirSync(path.join(ROOT, "packages")).map((dir) =>
      path.join("packages", dir),
    ),
  ];
  return dirs.find((dir) => {
    const manifest = path.join(ROOT, dir, "package.json");
    return existsSync(manifest) && readPackage(dir).name === name;
  });
}

function getScripts(dir: string) {
  let current = dir;
  while (!existsSync(path.join(ROOT, current, "package.json"))) {
    current = path.dirname(current);
  }
  return new Set(Object.keys(readPackage(current).scripts ?? {}));
}

function readPackage(dir: string): {
  name?: string;
  scripts?: Record<string, string>;
} {
  return JSON.parse(readFileSync(path.join(ROOT, dir, "package.json"), "utf8"));
}

function isIgnored(file: string, base: string) {
  try {
    execFileSync("git", ["check-ignore", "-q", file], {
      cwd: path.join(ROOT, base),
    });
    return true;
  } catch {
    return false;
  }
}
