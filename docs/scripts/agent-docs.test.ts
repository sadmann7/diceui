import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const DOC_NAMES = new Set(["AGENTS.md", "REVIEW.md", "CONTRIBUTING.md"]);
const EXTRA_DOCS = ["docs/scripts/README.md"];
const SKIPPED_DIRS = new Set([".git", ".next", ".turbo", "node_modules"]);
const PNPM_BUILTINS = new Set(["add", "dlx", "exec", "i", "install", "run"]);
const CODE_SPAN = /`([^`\n]+)`/g;
const PNPM_COMMAND =
  /\bpnpm (?:(?:--filter[= ]|-F )"?([^\s"]+)"? )?(?:run )?([\w:-]+)/g;
const PNPM_VERSION = /(?:\[pnpm\]\([^)]+\)|pnpm)\s+(\d+)(?:\.\d+)*/gi;
const LEGACY_RADIX_PACKAGE = /@radix-ui\/react-[\w*-]+/g;
const FILE_EXTENSION = /\.(?:[cm]?[jt]sx?|json|jsonc|md|mdx|ya?ml|css)$/;
const TURBO_BLOCK =
  /<!-- BEGIN:turborepo-agent-rules -->[\s\S]*?<!-- END:turborepo-agent-rules -->/g;
const BARE_SOURCE_FILE = /^[a-z0-9][a-z0-9._-]*\.(?:[cm]?[jt]sx?|mdx)$/;

const EXPECTED_PNPM_MAJOR = getPnpmMajor();
const REPO_FILENAMES = collectFilenames(ROOT);

describe("agent docs", () => {
  it.each(getAllDocs())(
    "%s names only paths, scripts, and tooling versions that exist",
    (doc) => {
      const text = readFileSync(path.join(ROOT, doc), "utf8").replace(
        TURBO_BLOCK,
        "",
      );
      expect(findStaleReferences(text, path.dirname(doc))).toEqual([]);
    },
  );

  it("flags stale paths, scripts, bare filenames, pnpm versions, legacy Radix packages, and unclosed backticks", () => {
    const text = [
      "Requires [pnpm](https://pnpm.io) 11 and `@radix-ui/react-*`.",
      "Run `pnpm check:everything` and `pnpm --filter docs build:everything`,",
      "then read `docs/registry/bases/radix/ui/missing.tsx` and `registry-hooks.ts`.",
      "`docs/registry/bases/[base]/ui/` and `Radix/Base UI` are prose.",
      "Never edit `[component-name].json files by hand.",
    ].join("\n");
    expect(findStaleReferences(text, ".")).toEqual([
      "path docs/registry/bases/radix/ui/missing.tsx",
      "file registry-hooks.ts",
      "script pnpm check:everything",
      "script pnpm --filter docs build:everything",
      `pnpm major 11 (package.json pins pnpm ${EXPECTED_PNPM_MAJOR})`,
      "legacy Radix package @radix-ui/react-* (use radix-ui)",
      "unclosed backtick on line 5",
    ]);
  });
});

function getAllDocs(): string[] {
  const discovered = findDocs(ROOT).map((doc) => path.relative(ROOT, doc));
  return [...new Set([...discovered, ...EXTRA_DOCS])].sort();
}

function findDocs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return SKIPPED_DIRS.has(entry.name) ? [] : findDocs(entryPath);
    }
    return DOC_NAMES.has(entry.name) ? [entryPath] : [];
  });
}

function collectFilenames(dir: string, acc = new Set<string>()): Set<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRS.has(entry.name)) {
        collectFilenames(path.join(dir, entry.name), acc);
      }
    } else {
      acc.add(entry.name);
    }
  }
  return acc;
}

function getPnpmMajor(): string {
  const manifest = readPackage(".");
  const match = /^pnpm@(\d+)/.exec(manifest.packageManager ?? "");
  if (!match?.[1]) {
    throw new Error("Root package.json is missing a pnpm packageManager field");
  }
  return match[1];
}

function findStaleReferences(text: string, docDir: string) {
  const stale: string[] = [];
  const bases = [...new Set([docDir, "."])];
  const prose = stripFencedCodeBlocks(text);

  for (const [, span = ""] of prose.matchAll(CODE_SPAN)) {
    if (bases.some((base) => isRepoPath(span, base))) {
      const exists = bases.some((base) =>
        existsSync(path.join(ROOT, base, span)),
      );
      if (!exists && !bases.some((base) => isIgnored(span, base))) {
        stale.push(`path ${span}`);
      }
    } else if (
      BARE_SOURCE_FILE.test(span) &&
      !span.startsWith("your-") &&
      !REPO_FILENAMES.has(span)
    ) {
      stale.push(`file ${span}`);
    }
  }

  for (const [command, filter, script = ""] of text.matchAll(PNPM_COMMAND)) {
    if (PNPM_BUILTINS.has(script) || filter?.includes("*")) continue;
    const packageDir = filter ? findPackageDir(filter) : docDir;
    if (!packageDir || !getScripts(packageDir).has(script)) {
      stale.push(`script ${command}`);
    }
  }

  for (const [, major] of prose.matchAll(PNPM_VERSION)) {
    if (major && major !== EXPECTED_PNPM_MAJOR) {
      stale.push(
        `pnpm major ${major} (package.json pins pnpm ${EXPECTED_PNPM_MAJOR})`,
      );
    }
  }

  for (const [match] of prose.matchAll(LEGACY_RADIX_PACKAGE)) {
    stale.push(`legacy Radix package ${match} (use radix-ui)`);
  }

  for (const lineNumber of findUnclosedBacktickLines(text)) {
    stale.push(`unclosed backtick on line ${lineNumber}`);
  }

  return stale;
}

function stripFencedCodeBlocks(text: string): string {
  let inFence = false;
  return text
    .split("\n")
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return "";
      }
      return inFence ? "" : line;
    })
    .join("\n");
}

function findUnclosedBacktickLines(text: string): number[] {
  const lines: number[] = [];
  let inFence = false;
  for (const [index, line] of text.split("\n").entries()) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const ticks = line.match(/`/g)?.length ?? 0;
    if (ticks % 2 === 1) {
      lines.push(index + 1);
    }
  }
  return lines;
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
  packageManager?: string;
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
