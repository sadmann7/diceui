import type { NextConfig } from "next";

import { createMDX } from "fumadocs-mdx/next";
import fs from "node:fs";
import path from "node:path";

import { DEFAULT_STYLE_ID } from "./lib/constants";
import { TABLECN_ITEMS } from "./lib/tablecn";

const withMDX = createMDX();

const TABLECN_ITEM = `(?:${TABLECN_ITEMS.join("|")})\\.json`;

function getSlugPattern(section: "components" | "utilities") {
  return [
    ...new Set(
      ["base", "radix", "ui-sdk"].flatMap((base) => {
        const dir = path.join(process.cwd(), "content/docs", section, base);
        if (!fs.existsSync(dir)) return [];
        return fs
          .readdirSync(dir)
          .filter((file) => file.endsWith(".mdx"))
          .map((file) => file.slice(0, -".mdx".length));
      }),
    ),
  ].join("|");
}

const COMPONENT_SLUG = getSlugPattern("components");
const UTILITY_SLUG = getSlugPattern("utilities");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: {
    resolveAlias: {
      cn: "./lib/cn.ts",
    },
  },
  images: {
    remotePatterns: [
      {
        hostname: "picsum.photos",
      },
      {
        hostname: "9jxzamsunn.ufs.sh",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "Vary", value: "Accept" }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/docs",
        destination: "/docs/introduction",
        permanent: false,
      },
      {
        source: `/docs/:name(${COMPONENT_SLUG})`,
        destination: "/docs/components/:name",
        permanent: true,
      },
      {
        source: `/docs/:name(${UTILITY_SLUG})`,
        destination: "/docs/utilities/:name",
        permanent: true,
      },
      {
        source: "/docs/components/:name((?!radix|base|ui-sdk)[^/]+)",
        destination: "/docs/components/base/:name",
        permanent: false,
      },
      {
        source: "/docs/utilities/:name((?!radix|base|ui-sdk)[^/]+)",
        destination: "/docs/utilities/base/:name",
        permanent: false,
      },
      {
        source: "/docs/changelog/2026-09-data-table",
        destination: "/docs/changelog/2026-09-data-table-v9",
        permanent: true,
      },
      {
        source: `/r/:component(${TABLECN_ITEM})`,
        destination: "https://tablecn.com/r/:component",
        permanent: true,
      },
      {
        source: `/r/:style(new-york|new-york-v4|default)/:component(${TABLECN_ITEM})`,
        destination: "https://tablecn.com/r/radix-vega/:component",
        permanent: true,
      },
      {
        source: `/r/:style/:component(${TABLECN_ITEM})`,
        destination: "https://tablecn.com/r/:style/:component",
        permanent: true,
      },
      {
        source: "/r/styles",
        destination: "/r/styles/index.json",
        permanent: true,
      },
      {
        source: "/r/index",
        destination: "/r/index.json",
        permanent: true,
      },
      {
        source: "/docs/:path*.mdx",
        destination: "/llms.mdx/docs/:path*/content.md",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/r/:style(new-york|new-york-v4|default)/:name.json",
        destination: "/r/styles/radix-vega/:name.json",
      },
      {
        source: "/r/:style/:name.json",
        destination: "/r/styles/:style/:name.json",
      },
      {
        source: "/r/:name.json",
        destination: `/r/styles/${DEFAULT_STYLE_ID}/:name.json`,
      },
    ];
  },
  // Already doing typechecking as separate tasks in CI.
  typescript: { ignoreBuildErrors: true },
};

export default withMDX(nextConfig);
