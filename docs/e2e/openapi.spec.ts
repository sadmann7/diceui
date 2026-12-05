import { expect, test } from "@playwright/test";

interface Parameter {
  name: string;
  example?: string;
  examples?: Record<string, { value: string }>;
  schema: { enum?: string[] };
}

interface Operation {
  operationId: string;
  parameters?: Parameter[];
  responses: Record<string, unknown>;
}

function fill(route: string, values: Record<string, string>) {
  return route.replace(/\{(\w+)\}/g, (_, name: string) => values[name] ?? "");
}

test("every documented registry endpoint answers as described", async ({
  request,
}) => {
  const response = await request.get("/openapi.json");
  expect(response.ok()).toBe(true);
  const document = (await response.json()) as {
    paths: Record<string, { get: Operation }>;
  };
  expect(Object.keys(document.paths).length).toBeGreaterThan(0);

  for (const [route, { get: operation }] of Object.entries(document.paths)) {
    const parameters = operation.parameters ?? [];
    const name = parameters.find((parameter) => parameter.name === "name");
    const style = parameters.find((parameter) => parameter.name === "style");
    const itemName = Object.values(name?.examples ?? {})[0]?.value ?? "";

    for (const styleId of style?.schema.enum ?? [""]) {
      const url = fill(route, { name: itemName, style: styleId });
      const ok = await request.get(url, { maxRedirects: 0 });
      expect(ok.status(), `${operation.operationId} ${url}`).toBe(200);
      expect(ok.headers()["content-type"]).toContain("application/json");
      await ok.json();
    }

    if (operation.responses["308"]) {
      const url = fill(route, {
        name: "data-table",
        style: style?.example ?? "",
      });
      const moved = await request.get(url, { maxRedirects: 0 });
      expect(moved.status(), `${operation.operationId} ${url}`).toBe(308);
      expect(moved.headers().location).toMatch(/^https:\/\/tablecn\.com\/r\//);
    }

    if (operation.responses["404"]) {
      const url = fill(route, {
        name: "does-not-exist",
        style: name ? (style?.example ?? "") : "does-not-exist",
      });
      const missing = await request.get(url, { maxRedirects: 0 });
      expect(missing.status(), `${operation.operationId} ${url}`).toBe(404);
      expect(await missing.json()).toMatchObject({
        error: "not_found",
        message: expect.any(String),
      });
    }
  }
});

test("agents can find the spec", async ({ request }) => {
  const llms = await (await request.get("/llms.txt")).text();
  expect(llms).toContain("https://diceui.com/openapi.json");

  const catalog = await request.get("/.well-known/api-catalog");
  expect(catalog.headers()["content-type"]).toContain(
    "application/linkset+json",
  );
  expect(JSON.stringify(await catalog.json())).toContain(
    "https://diceui.com/openapi.json",
  );
});
