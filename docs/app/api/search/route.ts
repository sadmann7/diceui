import { createFromSource } from "fumadocs-core/search/server";

import { getSearchTags } from "@/lib/search";
import { source } from "@/lib/source";

export const revalidate = false;

const allPageUrls = new Set(source.getPages().map((page) => page.url));

export const { staticGET: GET } = createFromSource(source, {
  language: "english",
  async buildIndex(page) {
    return {
      id: page.url,
      title: page.data.title,
      description: page.data.description,
      url: page.url,
      structuredData: await page.data.structuredData(),
      tag: getSearchTags(page.url, page.data.base, allPageUrls),
    };
  },
});
