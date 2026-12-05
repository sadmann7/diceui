import { Validator } from "@seriousme/openapi-schema-validator";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { getOpenApiDocument, LEGACY_STYLE_IDS } from "@/lib/openapi";

const DOCS_ROOT = path.resolve(import.meta.dirname, "..");
const INTERNAL_API_ROUTES = ["search", "uploadthing"];

const document = getOpenApiDocument();
const operations = Object.entries(document.paths).flatMap(([route, item]) =>
  Object.entries(item).map(([method, operation]) => ({
    route,
    method,
    operation: operation as {
      operationId: string;
      description: string;
      parameters?: { name: string; description: string; schema: unknown }[];
      responses: Record<string, { content?: unknown }>;
    },
  })),
);

describe("openapi.json", () => {
  it("is a valid OpenAPI 3.1 document", async () => {
    const result = await new Validator().validate(document);
    expect(result).toEqual({ valid: true });
  });

  it("gives every operation a unique id, a description and typed responses", () => {
    const ids = operations.map(({ operation }) => operation.operationId);
    expect(new Set(ids).size).toBe(ids.length);

    for (const { route, operation } of operations) {
      expect(operation.description, route).toBeTruthy();
      expect(operation.responses["200"]?.content, route).toBeDefined();
      for (const parameter of operation.parameters ?? []) {
        expect(parameter.description, route).toBeTruthy();
        expect(parameter.schema, route).toBeDefined();
      }
      if (route.includes("{")) {
        expect(operation.responses["404"]?.content, route).toEqual({
          "application/json": {
            schema: { $ref: "#/components/schemas/Error" },
          },
        });
      }
    }
  });

  it("resolves every schema reference", () => {
    const refs = JSON.stringify(document).match(/"\$ref":"[^"]+"/g) ?? [];
    for (const ref of new Set(refs)) {
      const name = ref.slice(
        '"$ref":"#/components/schemas/'.length,
        -1,
      ) as keyof typeof document.components.schemas;
      expect(document.components.schemas[name], ref).toBeDefined();
    }
  });

  it("documents the legacy styles next.config.ts rewrites", () => {
    const config = readFileSync(path.join(DOCS_ROOT, "next.config.ts"), "utf8");
    expect(config).toContain(`/r/:style(${LEGACY_STYLE_IDS.join("|")})/`);
  });

  it("covers every public API route", () => {
    const routes = readdirSync(path.join(DOCS_ROOT, "app/api")).filter(
      (entry) => !entry.startsWith("["),
    );
    const documented = Object.keys(document.paths)
      .filter((route) => route.startsWith("/api/"))
      .map((route) => route.split("/")[2]);

    expect(routes.filter((route) => !documented.includes(route))).toEqual(
      INTERNAL_API_ROUTES,
    );
  });
});
