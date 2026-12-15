import {
  registryIndexSchema,
  registryItemSchema,
  registrySchema,
} from "shadcn/schema";
import { z } from "zod";

import { DEFAULT_BASE, DEFAULT_STYLE_ID } from "@/lib/constants";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import { BASES } from "@/registry/bases";
import { registries } from "@/registry/registry";
import { STYLES } from "@/registry/styles";

export const STYLE_IDS = BASES.flatMap((base) =>
  STYLES.map((style) => `${base.name}-${style.name}`),
);

export const LEGACY_STYLE_IDS = ["new-york", "new-york-v4", "default"];

const ITEM_NAME_PATTERN = "^(?!(?:index|registry)$)[a-z0-9]+(?:-[a-z0-9]+)*$";

type JsonSchema = Record<string, unknown>;

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

function toComponentSchemas(schemas: Record<string, z.ZodType>) {
  const registry = z.registry<{ id: string }>();
  for (const [id, schema] of Object.entries(schemas)) {
    registry.add(schema, { id });
  }

  const { __shared, ...named } = z.toJSONSchema(registry, {
    target: "draft-2020-12",
    io: "input",
    unrepresentable: "any",
    uri: (id) => `#/components/schemas/${id}`,
  }).schemas;
  const shared = (__shared?.$defs ?? {}) as Record<string, JsonSchema>;

  const components: Record<string, JsonSchema> = {};
  for (const [id, { $schema: _schema, $id: _id, ...schema }] of Object.entries(
    named,
  )) {
    components[id] = schema;
  }
  for (const [id, schema] of Object.entries(shared)) {
    components[`RegistryShared_${id}`] = schema;
  }

  return JSON.parse(
    JSON.stringify(components).replaceAll(
      "#/components/schemas/__shared#/$defs/",
      "#/components/schemas/RegistryShared_",
    ),
  ) as Record<string, JsonSchema>;
}

const jsonContent = (schema: JsonSchema) => ({
  "application/json": { schema },
});

const notFoundResponse = {
  description:
    "Nothing exists at this path. The body says where to find what does.",
  content: jsonContent(ref("Error")),
};

const movedToTablecnResponse = {
  description:
    "The data table and data grid items live in the tablecn registry. `Location` points to the same item on tablecn.com.",
  headers: {
    Location: {
      description: "The item's URL on tablecn.com.",
      schema: { type: "string", format: "uri" },
    },
  },
};

function itemNameParameter() {
  const examples = registries[DEFAULT_BASE].items
    .filter(
      (item) =>
        item.type === "registry:ui" &&
        Object.values(registries).every((registry) =>
          registry.items.some(({ name }) => name === item.name),
        ),
    )
    .slice(0, 3)
    .map((item) => item.name);

  return {
    name: "name",
    in: "path",
    required: true,
    description: `Registry item name, such as \`${examples[0]}\`. \`listRegistryItems\` lists the components.`,
    schema: { type: "string", pattern: ITEM_NAME_PATTERN },
    examples: Object.fromEntries(
      examples.map((example) => [example, { value: example }]),
    ),
  };
}

function styleParameter(styles: string[], description: string) {
  return {
    name: "style",
    in: "path",
    required: true,
    description,
    schema: { type: "string", enum: styles },
    example: DEFAULT_STYLE_ID,
  };
}

export function getOpenApiDocument() {
  const name = itemNameParameter();
  const style = styleParameter(
    STYLE_IDS,
    "Style ID, `{base}-{style}`. `listStyles` lists every style.",
  );
  const aliasStyle = styleParameter(
    [...STYLE_IDS, ...LEGACY_STYLE_IDS],
    `Style ID as the shadcn CLI sends it. \`${LEGACY_STYLE_IDS.join("`, `")}\` serve \`radix-vega\`.`,
  );

  return {
    openapi: "3.1.0",
    info: {
      title: `${SITE_NAME} registry`,
      version: "1.0.0",
      summary: "Read-only shadcn/ui registry of Dice UI components.",
      description: `${SITE_DESCRIPTION} Every endpoint is a static JSON file in the shadcn registry format, read by \`npx shadcn@latest add @diceui/<name>\`. No authentication.`,
    },
    servers: [{ url: SITE_URL }],
    externalDocs: {
      description: "Docs for every component, also as Markdown",
      url: `${SITE_URL}/llms.txt`,
    },
    tags: [{ name: "registry", description: "shadcn/ui registry JSON" }],
    paths: {
      "/r/index.json": {
        get: {
          operationId: "listRegistryItems",
          tags: ["registry"],
          summary: "List components",
          description: `Lists every UI component in the default style (\`${DEFAULT_STYLE_ID}\`) with its files and dependencies, without file contents.`,
          responses: {
            "200": {
              description: "Every UI component.",
              content: jsonContent(ref("RegistryIndex")),
            },
          },
        },
      },
      "/r/registry.json": {
        get: {
          operationId: "getRegistry",
          tags: ["registry"],
          summary: "Get the registry",
          description: `Returns the whole registry for the default style (\`${DEFAULT_STYLE_ID}\`): components, examples, hooks and utilities, without file contents.`,
          responses: {
            "200": {
              description: "The registry.",
              content: jsonContent(ref("Registry")),
            },
          },
        },
      },
      "/r/{name}.json": {
        get: {
          operationId: "getRegistryItem",
          tags: ["registry"],
          summary: "Get an item",
          description: `Returns one registry item in the default style (\`${DEFAULT_STYLE_ID}\`), with the source of every file inlined.`,
          parameters: [name],
          responses: {
            "200": {
              description: "The registry item.",
              content: jsonContent(ref("RegistryItem")),
            },
            "308": movedToTablecnResponse,
            "404": notFoundResponse,
          },
        },
      },
      "/r/styles/index.json": {
        get: {
          operationId: "listStyles",
          tags: ["registry"],
          summary: "List styles",
          description:
            "Lists every style. A style pairs a primitive base (Base UI, Radix UI or UI SDK) with a visual style.",
          responses: {
            "200": {
              description: "Every style.",
              content: jsonContent({
                type: "array",
                items: ref("Style"),
              }),
            },
          },
        },
      },
      "/r/styles/{style}/index.json": {
        get: {
          operationId: "listStyleRegistryItems",
          tags: ["registry"],
          summary: "List components in a style",
          description:
            "Lists every UI component in one style with its files and dependencies, without file contents.",
          parameters: [style],
          responses: {
            "200": {
              description: "Every UI component in the style.",
              content: jsonContent(ref("RegistryIndex")),
            },
            "404": notFoundResponse,
          },
        },
      },
      "/r/styles/{style}/registry.json": {
        get: {
          operationId: "getStyleRegistry",
          tags: ["registry"],
          summary: "Get the registry for a style",
          description:
            "Returns the whole registry for one style: components, examples, hooks and utilities, without file contents.",
          parameters: [style],
          responses: {
            "200": {
              description: "The registry.",
              content: jsonContent(ref("Registry")),
            },
            "404": notFoundResponse,
          },
        },
      },
      "/r/styles/{style}/{name}.json": {
        get: {
          operationId: "getStyleRegistryItem",
          tags: ["registry"],
          summary: "Get an item in a style",
          description:
            "Returns one registry item in one style, with the source of every file inlined.",
          parameters: [style, name],
          responses: {
            "200": {
              description: "The registry item.",
              content: jsonContent(ref("RegistryItem")),
            },
            "404": notFoundResponse,
          },
        },
      },
      "/r/{style}/{name}.json": {
        get: {
          operationId: "getRegistryItemForCli",
          tags: ["registry"],
          summary: "Get an item for the shadcn CLI",
          description:
            "The URL the shadcn CLI requests for `@diceui/<name>`, filling `{style}` from `components.json`. Returns the same item as `getStyleRegistryItem`.",
          parameters: [aliasStyle, name],
          responses: {
            "200": {
              description: "The registry item.",
              content: jsonContent(ref("RegistryItem")),
            },
            "308": movedToTablecnResponse,
            "404": notFoundResponse,
          },
        },
      },
    },
    components: {
      schemas: {
        Error: {
          type: "object",
          description:
            "Error body. `message` says what went wrong and where to look instead.",
          properties: {
            error: {
              type: "string",
              description: "Machine-readable error code.",
              enum: ["not_found"],
            },
            message: {
              type: "string",
              description: "What went wrong and how to fix the request.",
            },
          },
          required: ["error", "message"],
        },
        Style: {
          type: "object",
          properties: {
            name: { type: "string", enum: STYLE_IDS },
            label: { type: "string" },
            base: { type: "string", enum: BASES.map((base) => base.name) },
          },
          required: ["name", "label", "base"],
        },
        ...toComponentSchemas({
          RegistryItem: registryItemSchema,
          RegistryIndex: registryIndexSchema,
          Registry: registrySchema,
        }),
      },
    },
  };
}
