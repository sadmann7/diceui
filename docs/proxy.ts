import { isMarkdownPreferred, rewritePath } from "fumadocs-core/negotiation";
import { type NextRequest, NextResponse } from "next/server";

import { DOCS_CONTENT_ROUTE, DOCS_ROUTE } from "@/lib/constants";

const docsPathRewriter = rewritePath(
  `${DOCS_ROUTE}{/*path}`,
  `${DOCS_CONTENT_ROUTE}{/*path}/content.md`,
);
const suffixPathRewriter = rewritePath(
  `${DOCS_ROUTE}{/*path}.md`,
  `${DOCS_CONTENT_ROUTE}{/*path}/content.md`,
);

const HOME_CONTENT_ROUTE = "/llms.mdx/home";
const NOT_FOUND_CONTENT_ROUTE = "/llms.mdx/not-found";

const PASSTHROUGH_SEGMENTS = new Set([
  "_next",
  "_vercel",
  "api",
  "demos",
  "llms.mdx",
  "og",
  "opengraph-image",
  "pg",
  "r",
]);

function withVary(response: NextResponse) {
  response.headers.append("Vary", "Accept");
  return response;
}

function rewrite(request: NextRequest, pathname: string) {
  return withVary(NextResponse.rewrite(new URL(pathname, request.nextUrl)));
}

function isUnknownPagePath(pathname: string) {
  const segment = pathname.split("/")[1] ?? "";
  return !PASSTHROUGH_SEGMENTS.has(segment) && !segment.includes(".");
}

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const suffixPath = suffixPathRewriter.rewrite(pathname);
  if (suffixPath) return rewrite(request, suffixPath);

  if (isMarkdownPreferred(request)) {
    if (pathname === "/") return rewrite(request, HOME_CONTENT_ROUTE);

    const docsPath = docsPathRewriter.rewrite(pathname);
    if (docsPath) return rewrite(request, docsPath);

    if (isUnknownPagePath(pathname)) {
      const url = new URL(NOT_FOUND_CONTENT_ROUTE, request.nextUrl);
      url.searchParams.set("path", pathname);
      return withVary(NextResponse.rewrite(url));
    }
  }

  return withVary(NextResponse.next());
}
