import { registry as baseRegistry } from "./bases/base/registry";
import { registry as radixRegistry } from "./bases/radix/registry";
import { registry as uiSdkRegistry } from "./bases/ui-sdk/registry";

export const registries = {
  radix: radixRegistry,
  base: baseRegistry,
  "ui-sdk": uiSdkRegistry,
} as const;

export type RegistryBase = keyof typeof registries;

export function getRegistry(base: RegistryBase) {
  return registries[base];
}
