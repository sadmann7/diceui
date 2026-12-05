import type { NextConfig } from "next";

import { createMDX } from "fumadocs-mdx/next";

import { DEFAULT_STYLE_ID } from "./lib/constants";

const withMDX = createMDX();

const TABLECN_ITEMS = [
  "data-table",
  "data-table-select-column",
  "data-table-actions-column",
  "data-table-sort-menu",
  "data-table-filter-menu",
  "data-table-command-filter-menu",
  "data-grid",
  "data-grid-select-column",
  "data-grid-actions-column",
  "data-grid-sort-menu",
  "data-grid-row-height-menu",
  "data-grid-view-menu",
  "data-grid-keyboard-shortcuts",
  "data-grid-filter-menu",
  "data-grid-skeleton",
];
const TABLECN_ITEM = `(?:${TABLECN_ITEMS.join("|")})\\.json`;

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
        source: "/docs/components/:name((?!radix|base)[^/]+)",
        destination: "/docs/components/base/:name",
        permanent: false,
      },
      {
        source: "/docs/utilities/:name((?!radix|base)[^/]+)",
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
