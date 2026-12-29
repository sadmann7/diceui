import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const basesDir = join(import.meta.dirname, "../bases");

test("declares process in every file that ships with it, for apps without Node types", () => {
  const undeclared = readdirSync(basesDir, {
    recursive: true,
    encoding: "utf8",
  })
    .filter((path) => /\.tsx?$/.test(path) && !/(^|\/)test\//.test(path))
    .filter((path) => {
      const source = readFileSync(join(basesDir, path), "utf8");
      return (
        source.includes("process.env") &&
        !source.includes("declare const process")
      );
    });

  expect(undeclared).toEqual([]);
});
