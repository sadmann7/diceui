import type { NextRequest } from "next/server";

import { getLLMText } from "@/lib/get-llm-text";
import { MARKDOWN_HEADERS, notFoundMarkdownResponse } from "@/lib/llms";
import { getPageMarkdownUrl, source } from "@/lib/source";

export const revalidate = false;

export async function GET(
  _req: NextRequest,
  { params }: RouteContext<"/llms.mdx/docs/[[...slug]]">,
) {
  const { slug } = await params;
  const pageSlug = slug?.slice(0, -1);
  const page = source.getPage(pageSlug);
  if (!page) {
    return notFoundMarkdownResponse(["/docs", ...(pageSlug ?? [])].join("/"));
  }

  return new Response(await getLLMText(page), { headers: MARKDOWN_HEADERS });
}

export function generateStaticParams() {
  return source.getPages().map((page) => ({
    lang: page.locale,
    slug: getPageMarkdownUrl(page).segments,
  }));
}
