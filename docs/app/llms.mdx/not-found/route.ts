import { notFoundMarkdownResponse } from "@/lib/llms";

export function GET() {
  return notFoundMarkdownResponse();
}
