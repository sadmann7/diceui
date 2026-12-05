import { apiNotFound } from "@/lib/api-error";

function notFound(request: Request) {
  return apiNotFound(new URL(request.url).pathname);
}

export {
  notFound as DELETE,
  notFound as GET,
  notFound as PATCH,
  notFound as POST,
  notFound as PUT,
};
