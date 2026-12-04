import type { NextRequest } from "next/server";

import { notFoundMarkdownResponse } from "@/lib/llms";

export function GET(request: NextRequest) {
  return notFoundMarkdownResponse(
    request.nextUrl.searchParams.get("path") ?? request.nextUrl.pathname,
  );
}
