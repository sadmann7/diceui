import type { SortedResult } from "fumadocs-core/search";

import type { RegistryBase } from "@/registry/registry";

import { DEFAULT_BASE } from "@/lib/constants";
import { BASE_NAMES } from "@/registry/bases";

const DOC_PAGE_PATTERN = /^\/docs\/(components|utilities)\/([\w-]+)\/([\w-]+)/;

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[-_\s]+/g, " ");
}

export function getSearchBase(pathname: string): RegistryBase {
  const segment = pathname.split("/")[3];
  return BASE_NAMES.find((name) => name === segment) ?? DEFAULT_BASE;
}

export function getSearchTags(
  pageUrl: string,
  pageBase: RegistryBase | undefined,
  allPageUrls: ReadonlySet<string>,
): RegistryBase[] {
  const match = DOC_PAGE_PATTERN.exec(pageUrl);
  const urlBase = BASE_NAMES.find((name) => name === match?.[2]);
  const resolvedBase = pageBase ?? urlBase;
  if (!resolvedBase) return [...BASE_NAMES];
  if (resolvedBase !== DEFAULT_BASE) return [resolvedBase];
  if (!match) return [resolvedBase];

  const [, section, , slug] = match;
  const fallbackBases = BASE_NAMES.filter(
    (name) =>
      name !== resolvedBase &&
      !allPageUrls.has(`/docs/${section}/${name}/${slug}`),
  );

  return [resolvedBase, ...fallbackBases];
}

function getGroupRank(
  pageItem: SortedResult,
  normalizedQuery: string,
  activeBase: RegistryBase,
): number {
  const url = pageItem.url;
  if (url.startsWith("/docs/changelog/")) return 5;

  const match = DOC_PAGE_PATTERN.exec(url);
  const pageBase = match?.[2];
  const slug = match?.[3] ?? "";
  const isActiveBaseDoc = pageBase === activeBase;

  const normalizedTitle = normalizeText(pageItem.content);
  const normalizedSlug = normalizeText(slug);

  const isExact =
    normalizedTitle === normalizedQuery ||
    (normalizedSlug !== "" && normalizedSlug === normalizedQuery);
  if (isExact) return isActiveBaseDoc ? 0 : 1;

  const isPrefix =
    normalizedTitle.startsWith(normalizedQuery) ||
    (normalizedSlug !== "" && normalizedSlug.startsWith(normalizedQuery));
  if (isPrefix) return isActiveBaseDoc ? 2 : 3;

  const isSubstring =
    normalizedTitle.includes(normalizedQuery) ||
    (normalizedSlug !== "" && normalizedSlug.includes(normalizedQuery));
  if (isSubstring && isActiveBaseDoc) return 4;

  return 5;
}

export function rankSearchResults(
  items: SortedResult[],
  query: string,
  activeBase: RegistryBase,
  limit = 60,
): SortedResult[] {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery || items.length <= 1) return items.slice(0, limit);

  const groups: SortedResult[][] = [];
  for (const item of items) {
    if (item.type === "page" || groups.length === 0) {
      groups.push([item]);
    } else {
      groups[groups.length - 1]?.push(item);
    }
  }

  return groups
    .map((group, index) => ({
      group,
      index,
      rank: getGroupRank(group[0]!, normalizedQuery, activeBase),
    }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .flatMap((entry) => entry.group)
    .slice(0, limit);
}
