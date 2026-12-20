"use client";

import { useDocsSearch } from "fumadocs-core/search/client";
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  type SharedProps,
} from "fumadocs-ui/components/dialog/search";
import { usePathname } from "next/navigation";
import * as React from "react";

import { getSearchBase, rankSearchResults } from "@/lib/search";

// Fetch beyond the display cap so title matches are not dropped before ranking.
const SEARCH_PARAMS = { limit: 400 };

export function DocSearchDialog(props: SharedProps) {
  const pathname = usePathname();
  const activeBase = getSearchBase(pathname);
  const { search, setSearch, query, data } = useDocsSearch({
    type: "static",
    tag: activeBase,
    search: SEARCH_PARAMS,
  });
  const settledQuery = data?.query ?? "";

  const items = React.useMemo(
    () =>
      query.data !== "empty"
        ? rankSearchResults(query.data, settledQuery, activeBase)
        : null,
    [query.data, settledQuery, activeBase],
  );

  return (
    <SearchDialog
      search={search}
      onSearchChange={setSearch}
      isLoading={query.isLoading}
      {...props}
    >
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList items={items} />
      </SearchDialogContent>
    </SearchDialog>
  );
}
