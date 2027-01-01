import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

const DOCS_ROOT = path.resolve(import.meta.dirname, "../..");

const pages = globSync("content/docs/{components,utilities}/*/*.mdx", {
  cwd: DOCS_ROOT,
});

function getSource(base: string, specifier: string) {
  const packageName = /^@diceui\/([\w-]+)$/.exec(specifier)?.[1];
  const files = globSync(
    packageName
      ? `../packages/${packageName}/src/{index,${packageName}}.{ts,tsx}`
      : `registry/bases/${base}/${specifier.replace(/^@\/(components\/(?=ui\/))?/, "")}.{ts,tsx}`,
    { cwd: DOCS_ROOT },
  );

  return files
    .map((file) => readFileSync(path.join(DOCS_ROOT, file), "utf8"))
    .join("\n");
}

describe.each(pages)("%s", (page) => {
  const content = readFileSync(path.join(DOCS_ROOT, page), "utf8");
  const base = path.basename(path.dirname(page));

  test("imports parts that exist", () => {
    const imports = content.matchAll(
      /^import (?:type )?\{([^}]*)\} from "(@\/components\/[^"]+|@diceui\/(?!pptx)[^"]+)";?$/gm,
    );
    const missing = Array.from(imports).flatMap(
      ([, names = "", specifier = ""]) => {
        const source = getSource(base, specifier);

        return names
          .split(",")
          .map((name) => name.trim().replace(/^type | as .*$/g, ""))
          .filter((name) => !new RegExp(`\\b${name}\\b`).test(source))
          .map((name) => `${name} from ${specifier}`);
      },
    );

    expect(missing).toEqual([]);
  });

  test("installs packages that exist", () => {
    const blocks = content.matchAll(
      /^```package-install\n(?!npx)([^]*?)^```/gm,
    );
    const missing = Array.from(blocks)
      .flatMap(([, names = ""]) => names.split(/\s+/))
      .filter((name) => /^@diceui\/(?!pptx)/.test(name))
      .filter((name) => !getSource(base, name));

    expect(missing).toEqual([]);
  });
});
