// @vitest-environment node
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { prepareDestination } from "next/dist/shared/lib/router/utils/prepare-destination";
import { describe, expect, it } from "vitest";

import nextConfig from "../../next.config";

const redirects = (await nextConfig.redirects?.()) ?? [];

function resolveRedirect(pathname: string) {
  for (const redirect of redirects) {
    const params = getPathMatch(redirect.source, {
      strict: true,
      removeUnnamedParams: true,
    })(pathname);
    if (!params) continue;
    const { parsedDestination } = prepareDestination({
      appendParamsToQuery: false,
      destination: redirect.destination,
      params,
      query: {},
    });
    const { protocol, hostname, pathname: destinationPath } = parsedDestination;
    return `${protocol}//${hostname}${destinationPath}`;
  }
  return null;
}

describe("tablecn registry redirects", () => {
  it.each([
    ["/r/data-table.json", "https://tablecn.com/r/data-table.json"],
    [
      "/r/base-nova/data-table-url-state.json",
      "https://tablecn.com/r/base-nova/data-table-url-state.json",
    ],
    [
      "/r/data-grid-skeleton.json",
      "https://tablecn.com/r/data-grid-skeleton.json",
    ],
    [
      "/r/base-nova/data-table-command-filter-menu.json",
      "https://tablecn.com/r/base-nova/data-table-command-filter-menu.json",
    ],
    [
      "/r/radix-lyra/data-grid.json",
      "https://tablecn.com/r/radix-lyra/data-grid.json",
    ],
    [
      "/r/new-york-v4/data-table-sort-menu.json",
      "https://tablecn.com/r/radix-vega/data-table-sort-menu.json",
    ],
  ])("sends %s to %s", (pathname, destination) => {
    expect(resolveRedirect(pathname)).toBe(destination);
  });

  it.each([
    "/r/data-table-demo.json",
    "/r/base-nova/data-table-url-state-demo.json",
    "/r/data-grid-demo.json",
    "/r/base-nova/data-table-demo.json",
    "/r/radix-vega/data-grid-demo.json",
    "/r/new-york-v4/data-table-demo.json",
    "/r/default/data-grid-demo.json",
  ])("serves %s from diceui", (pathname) => {
    expect(resolveRedirect(pathname)).toBeNull();
  });
});
