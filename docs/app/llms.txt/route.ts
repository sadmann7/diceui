import { getLLMsIndex } from "@/lib/llms";

export const revalidate = false;

export async function GET() {
  return new Response(await getLLMsIndex(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
