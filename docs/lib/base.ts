import type { Node, Root } from "fumadocs-core/page-tree";

import type { RegistryBase } from "@/registry/registry";

import { source } from "@/lib/source";
import { BASE_NAMES } from "@/registry/bases";

const pageUrls = new Set(source.getPages().map((p) => p.url));

const treeCache = new Map<string, Root>();

export function filterTreeForBase(tree: Root, base: RegistryBase): Root {
  const otherBases = BASE_NAMES.filter((name) => name !== base);

  function filterNode(node: Node): Node | null {
    if (node.type === "page") {
      const isOtherBase = otherBases.some(
        (otherBase) =>
          node.url.includes(`/components/${otherBase}/`) ||
          node.url.includes(`/utilities/${otherBase}/`),
      );
      return isOtherBase ? null : node;
    }

    if (node.type === "folder") {
      const children = node.children.map(filterNode).filter(Boolean) as Node[];
      if (children.length === 0 && !node.index) return null;
      return { ...node, children };
    }

    return node;
  }

  return {
    ...tree,
    children: tree.children.map(filterNode).filter(Boolean) as Node[],
  };
}

export function getCachedFilteredTree(tree: Root, base: RegistryBase): Root {
  if (!treeCache.has(base)) {
    treeCache.set(base, filterTreeForBase(tree, base));
  }
  const cached = treeCache.get(base);
  if (!cached) throw new Error(`No cached tree for base: ${base}`);
  return cached;
}

export function getAvailableBases({
  url,
  base,
}: {
  url: string;
  base: RegistryBase | undefined;
}): RegistryBase[] {
  if (!base) return [];

  const match = /^\/docs\/(components|utilities)\/[\w-]+\/([\w-]+)$/.exec(url);
  if (!match) return [];

  const [, section, slug] = match;
  return BASE_NAMES.filter((name) =>
    pageUrls.has(`/docs/${section}/${name}/${slug}`),
  );
}
