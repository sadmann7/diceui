import { getLLMsIndex, MARKDOWN_HEADERS } from "@/lib/llms";

export const revalidate = false;

export async function GET() {
  return new Response(await getLLMsIndex(), { headers: MARKDOWN_HEADERS });
}
