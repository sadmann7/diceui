import { SITE_URL } from "@/lib/site";

export const revalidate = false;

export function GET() {
  return Response.json(
    {
      linkset: [
        {
          anchor: SITE_URL,
          "service-desc": [
            {
              href: `${SITE_URL}/openapi.json`,
              type: "application/vnd.oai.openapi+json;version=3.1",
            },
          ],
          "service-doc": [
            { href: `${SITE_URL}/docs/introduction`, type: "text/html" },
          ],
        },
      ],
    },
    {
      headers: {
        "Content-Type":
          'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
      },
    },
  );
}
