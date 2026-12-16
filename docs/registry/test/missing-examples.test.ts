// @vitest-environment node

import type { Registry } from "shadcn/schema";

import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  findMissingExamples,
  findMissingRegistryExamples,
} from "@/registry/missing-examples";

type RegistryItem = Registry["items"][number];

const ROOT = path.resolve(import.meta.dirname, "..", "..");

function ui(name: string): RegistryItem {
  return { name, type: "registry:ui" };
}

function example(name: string, ...components: string[]): RegistryItem {
  return {
    name,
    type: "registry:example",
    registryDependencies: ["button", ...components.map((c) => `@diceui/${c}`)],
  };
}

describe("findMissingExamples", () => {
  it("passes when every base registers the same demos", () => {
    const base = {
      items: [ui("tour"), example("tour-demo", "tour")],
      exampleFiles: ["tour-demo.tsx"],
    };
    expect(findMissingExamples({ radix: base, base })).toEqual([]);
  });

  it("flags a demo file without a registry entry", () => {
    expect(
      findMissingExamples({
        radix: { items: [ui("tour")], exampleFiles: ["tour-demo.tsx"] },
      }),
    ).toEqual(["radix: examples/tour-demo.tsx has no registry entry"]);
  });

  it("flags a demo another base registers", () => {
    expect(
      findMissingExamples({
        radix: {
          items: [ui("tour"), example("tour-demo", "tour")],
          exampleFiles: ["tour-demo.tsx"],
        },
        base: { items: [ui("tour")], exampleFiles: [] },
        "ui-sdk": {
          items: [ui("tour"), example("tour-demo", "tour")],
          exampleFiles: ["tour-demo.tsx"],
        },
      }),
    ).toEqual(["base: missing example tour-demo, which radix registers"]);
  });

  it("skips a demo whose component the base doesn't have", () => {
    expect(
      findMissingExamples({
        radix: {
          items: [ui("hitbox"), example("hitbox-demo", "hitbox")],
          exampleFiles: ["hitbox-demo.tsx"],
        },
        "ui-sdk": { items: [], exampleFiles: [] },
      }),
    ).toEqual([]);
  });
});

describe("registry examples", () => {
  it("registers every demo in every base that has its component", () => {
    expect(findMissingRegistryExamples(ROOT)).toEqual([]);
  });
});
