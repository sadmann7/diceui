import { SITE_URL } from "@/lib/site";

export interface ApiError {
  error: string;
  message: string;
}

export function apiErrorResponse(status: number, body: ApiError) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}

export function registryNotFound(pathname: string) {
  return apiErrorResponse(404, {
    error: "not_found",
    message: `No registry item at ${pathname}. List every item at ${SITE_URL}/r/index.json and every style at ${SITE_URL}/r/styles/index.json.`,
  });
}

export function apiNotFound(pathname: string) {
  return apiErrorResponse(404, {
    error: "not_found",
    message: `No API route at ${pathname}. See ${SITE_URL}/llms.txt for what this site serves.`,
  });
}
