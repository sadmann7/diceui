// @vitest-environment node

import fs from "node:fs";
import path from "node:path";
import { type AtRule, parse } from "postcss";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";

import { registries, type RegistryBase } from "@/registry/registry";

const bases = Object.keys(registries) as RegistryBase[];

function getManualInstallCss(base: RegistryBase) {
  const mdx = fs
    .readFileSync(
      path.join(
        import.meta.dirname,
        `../../content/docs/components/${base}/marquee.mdx`,
      ),
      "utf8",
    )
    .replaceAll("\r\n", "\n");
  const css = mdx.match(/```css\n([\s\S]*?)\n```/)?.[1];
  if (!css) throw new Error(`No CSS snippet in the ${base} marquee docs`);
  return css;
}

function getMarqueeItem(base: RegistryBase) {
  const item = registries[base].items.find(({ name }) => name === "marquee");
  if (!item) throw new Error(`No marquee item in the ${base} registry`);
  return item;
}

describe("marquee manual install", () => {
  it.each(bases)(
    "generates the animation utilities in the %s base",
    async (base) => {
      const theme = getMarqueeItem(base).cssVars?.theme ?? {};
      const utilities = Object.keys(theme).map((name) =>
        name.replace(/^--/, ""),
      );

      const compiler = await compile(
        `${getManualInstallCss(base)}\n@tailwind utilities;`,
      );
      const output = parse(compiler.build(utilities));

      expect(utilities).toHaveLength(6);
      for (const utility of utilities) {
        let animation: string | undefined;
        output.walkRules(`.${utility}`, (rule) => {
          rule.walkDecls("animation", (decl) => {
            animation = decl.value;
          });
        });
        expect(animation, utility).toBe(theme[`--${utility}`]);
      }
    },
  );

  it.each(bases)(
    "declares the registry keyframes at the top level in the %s base",
    (base) => {
      const keyframes = Object.fromEntries(
        Object.entries(getMarqueeItem(base).css ?? {}).filter(([key]) =>
          key.startsWith("@keyframes "),
        ),
      );
      const topLevel = Object.fromEntries(
        parse(getManualInstallCss(base))
          .nodes.filter(
            (node): node is AtRule =>
              node.type === "atrule" && node.name === "keyframes",
          )
          .map((node) => {
            const frames: Record<string, Record<string, string>> = {};
            node.walkRules((rule) => {
              rule.walkDecls((decl) => {
                frames[rule.selector] = {
                  ...frames[rule.selector],
                  [decl.prop]: decl.value,
                };
              });
            });
            return [`@keyframes ${node.params}`, frames];
          }),
      );

      expect(Object.keys(keyframes)).toHaveLength(6);
      expect(topLevel).toEqual(keyframes);
    },
  );
});
