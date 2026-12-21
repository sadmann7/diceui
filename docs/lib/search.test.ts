import type { SortedResult } from "fumadocs-core/search";

import { describe, expect, test } from "vitest";

import { getSearchBase, getSearchTags, rankSearchResults } from "./search";

function page(url: string, content: string): SortedResult {
  return { id: url, type: "page", url, content };
}

function heading(url: string, content: string): SortedResult {
  return { id: `${url}-h`, type: "heading", url, content };
}

describe("search helpers", () => {
  test("extracts the active base from docs pathnames", () => {
    expect(getSearchBase("/docs/components/radix/combobox")).toBe("radix");
    expect(getSearchBase("/docs/components/ui-sdk/combobox")).toBe("ui-sdk");
    expect(getSearchBase("/docs/utilities/base/composition")).toBe("base");
    expect(getSearchBase("/docs/introduction")).toBe("base");
    expect(getSearchBase("/")).toBe("base");
  });

  test("tags shared pages with all bases and falls back to default base for missing pages", () => {
    const allUrls = new Set([
      "/docs/components/base/combobox",
      "/docs/components/radix/combobox",
      "/docs/components/ui-sdk/combobox",
      "/docs/utilities/base/composition",
      "/docs/utilities/radix/composition",
      "/docs/changelog/2025-04-file-upload-media-player",
    ]);

    expect(
      getSearchTags(
        "/docs/changelog/2025-04-file-upload-media-player",
        undefined,
        allUrls,
      ),
    ).toEqual(["base", "radix", "ui-sdk"]);

    expect(
      getSearchTags("/docs/components/base/combobox", "base", allUrls),
    ).toEqual(["base"]);

    expect(
      getSearchTags("/docs/components/radix/combobox", "radix", allUrls),
    ).toEqual(["radix"]);

    expect(
      getSearchTags("/docs/utilities/base/composition", "base", allUrls),
    ).toEqual(["base", "ui-sdk"]);

    expect(
      getSearchTags("/docs/utilities/radix/composition", undefined, allUrls),
    ).toEqual(["radix"]);
  });

  test("ranks exact component title matches for the active base above changelogs and sections", () => {
    const results: SortedResult[] = [
      page(
        "/docs/changelog/2025-04-file-upload-media-player",
        "April 2025 - File Upload and Media Player",
      ),
      heading(
        "/docs/changelog/2025-04-file-upload-media-player#file-upload",
        "File Upload",
      ),
      page("/docs/components/radix/file-upload", "File Upload"),
      heading(
        "/docs/components/radix/file-upload#installation",
        "Installation",
      ),
      page("/docs/components/base/file-upload", "File Upload"),
      heading("/docs/components/base/file-upload#installation", "Installation"),
    ];

    const rankedBase = rankSearchResults(results, "file upload", "base");
    expect(rankedBase.map((item) => item.url)).toEqual([
      "/docs/components/base/file-upload",
      "/docs/components/base/file-upload#installation",
      "/docs/components/radix/file-upload",
      "/docs/components/radix/file-upload#installation",
      "/docs/changelog/2025-04-file-upload-media-player",
      "/docs/changelog/2025-04-file-upload-media-player#file-upload",
    ]);

    const rankedRadix = rankSearchResults(results, "file upload", "radix");
    expect(rankedRadix[0]?.url).toBe("/docs/components/radix/file-upload");
  });

  test("ranks prefix component matches above changelog entries", () => {
    const results: SortedResult[] = [
      page(
        "/docs/changelog/2024-12-initial-release",
        "December 2024 - Initial Release",
      ),
      heading("/docs/changelog/2024-12-initial-release#combobox", "Combobox"),
      page("/docs/components/base/combobox", "Combobox"),
      heading("/docs/components/base/combobox#examples", "Examples"),
    ];

    const ranked = rankSearchResults(results, "combo", "base");
    expect(ranked[0]?.url).toBe("/docs/components/base/combobox");
    expect(ranked[1]?.url).toBe("/docs/components/base/combobox#examples");
    expect(ranked[2]?.url).toBe("/docs/changelog/2024-12-initial-release");
  });

  test("keeps changelog order above body-only component matches for changelog queries", () => {
    const results: SortedResult[] = [
      page(
        "/docs/changelog/2024-12-initial-release",
        "December 2024 - Initial Release",
      ),
      page("/docs/components/base/relative-time-card", "Relative Time Card"),
      page(
        "/docs/changelog/2025-04-file-upload-media-player",
        "April 2025 - File Upload and Media Player",
      ),
      page("/docs/components/base/kbd", "Kbd"),
    ];

    const ranked = rankSearchResults(results, "initial release", "base");
    expect(ranked.map((item) => item.url)).toEqual([
      "/docs/changelog/2024-12-initial-release",
      "/docs/components/base/relative-time-card",
      "/docs/changelog/2025-04-file-upload-media-player",
      "/docs/components/base/kbd",
    ]);
  });

  test("trims results to the display limit after promoting title matches", () => {
    const results: SortedResult[] = [
      page("/docs/changelog/2024-12-initial-release", "Initial Release"),
      page("/docs/components/base/kbd", "Kbd"),
      page("/docs/components/base/data-table", "Data Table"),
      heading("/docs/components/base/data-table#usage", "Usage"),
    ];

    const ranked = rankSearchResults(results, "data", "base", 2);
    expect(ranked.map((item) => item.url)).toEqual([
      "/docs/components/base/data-table",
      "/docs/components/base/data-table#usage",
    ]);
  });
});
