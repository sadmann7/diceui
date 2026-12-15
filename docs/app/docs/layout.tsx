import type * as React from "react";

import { DocsLayout } from "@/components/docs-layout";
import { docsOptions } from "@/config/layout";
import { getCachedFilteredTree } from "@/lib/base";
import { BASE_NAMES } from "@/registry/bases";
import { SkipNav } from "@/registry/bases/radix/components/skip-nav";

export default function Layout({ children }: LayoutProps<"/docs">) {
  const trees = Object.fromEntries(
    BASE_NAMES.map((base) => [
      base,
      getCachedFilteredTree(docsOptions.tree, base),
    ]),
  ) as React.ComponentProps<typeof DocsLayout>["trees"];

  return (
    <>
      <SkipNav href="#nd-page" />
      <DocsLayout {...docsOptions} trees={trees}>
        {children}
      </DocsLayout>
    </>
  );
}
