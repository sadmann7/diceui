import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";

const STYLES_DIR = resolve(import.meta.dirname, "../styles");
const styleFiles = readdirSync(STYLES_DIR).filter((file) =>
  /^style-.+\.css$/.test(file),
);

test.each(styleFiles)("%s zooms Dice popovers from their trigger", (file) => {
  const css = readFileSync(resolve(STYLES_DIR, file), "utf8");

  for (const name of ["combobox", "mention"]) {
    const rule = css.match(
      new RegExp(`\\.cn-${name}-content \\{[^}]*\\}`),
    )?.[0];
    expect(rule).toContain("origin-(--dice-transform-origin)");
  }
});
