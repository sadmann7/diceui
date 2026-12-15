// @vitest-environment node

import { describe, expect, it } from "vitest";

import { registries, type RegistryBase } from "@/registry/registry";

const bases = Object.keys(registries) as RegistryBase[];

type Keyframes = Record<string, { transform: string }>;

function getMarqueeKeyframes(base: RegistryBase) {
  const marquee = registries[base].items.find(
    (item) => item.name === "marquee",
  );
  const css = (marquee?.css ?? {}) as Record<string, unknown>;

  return Object.fromEntries(
    Object.entries(css).filter(([key]) =>
      key.startsWith("@keyframes marquee-"),
    ),
  ) as Record<string, Keyframes>;
}

describe("marquee keyframes", () => {
  it.each(bases)("move every direction in the %s base", (base) => {
    const keyframes = getMarqueeKeyframes(base);

    expect(Object.keys(keyframes)).toHaveLength(6);

    for (const [name, frames] of Object.entries(keyframes)) {
      expect(frames["0%"]?.transform, name).not.toBe(frames["100%"]?.transform);
    }
  });

  it.each(bases.filter((base) => base !== "radix"))(
    "match the radix base in the %s base",
    (base) => {
      expect(getMarqueeKeyframes(base)).toEqual(getMarqueeKeyframes("radix"));
    },
  );
});
