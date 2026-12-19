import * as React from "react";

import type { CollectionItem } from "./use-collection";

import { useCallbackRef } from "./use-callback-ref";
import { useFilter } from "./use-filter";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect";
import { createItemSubscription } from "./use-item-store";

interface ItemVisibility {
  subscribe: (listener: () => void) => () => void;
  getIsItemVisible: (value: string) => boolean;
}

interface FilterStore {
  search: string;
  itemCount: number;
  items: Map<string, number>;
  groups?: Map<string, Set<string>>;
  onReset?: () => void;
}

interface UseFilterStoreOptions<TElement extends HTMLElement, TData = {}> {
  itemMap: Map<
    React.RefObject<TElement | null>,
    CollectionItem<TElement, TData>
  >;
  groupMap?: Map<string, Set<React.RefObject<TElement | null>>> | null;
  onFilter?: (options: string[], term: string) => string[];
  exactMatch?: boolean;
  manualFiltering?: boolean;
  isInputControlled?: boolean;
  onCallback?: (itemCount: number) => void;
}

function setFilterSearch(filterStore: FilterStore, search: string) {
  if (filterStore.search === search) return;
  filterStore.search = search;
  if (!search) filterStore.onReset?.();
}

function setFilterItemCount(filterStore: FilterStore, itemCount: number) {
  filterStore.itemCount = itemCount;
}

function useFilterStore<
  TElement extends HTMLElement,
  TData extends { value: string },
>({
  itemMap,
  groupMap,
  onFilter,
  exactMatch,
  manualFiltering,
  isInputControlled = false,
  onCallback,
}: UseFilterStoreOptions<TElement, TData>) {
  const [visibility] = React.useState(createItemSubscription);
  const notifyVisibility = useCallbackRef(() => {
    if (!isInputControlled) visibility.notify();
  });
  const [filterStore] = React.useState<FilterStore>(() => ({
    search: "",
    onReset: notifyVisibility,
    itemCount: 0,
    items: new Map<string, number>(),
    groups: groupMap ? new Map<string, Set<string>>() : undefined,
  }));

  const filter = useFilter({ sensitivity: "base", gapMatch: true });
  const currentFilter = React.useMemo(
    () => (exactMatch ? filter.contains : filter.fuzzy),
    [filter.fuzzy, filter.contains, exactMatch],
  );

  const getItemScore = React.useCallback(
    (value: string, searchTerm: string) => {
      if (!searchTerm) return 1;
      if (!value) return 0;

      if (searchTerm === "") return 1;
      if (value === searchTerm) return 2;
      if (value.startsWith(searchTerm)) return 1.5;

      return onFilter
        ? Number(onFilter([value], searchTerm).length > 0)
        : Number(currentFilter(value, searchTerm));
    },
    [currentFilter, onFilter],
  );

  const onItemsFilter = React.useCallback(() => {
    if (!filterStore.search || manualFiltering) {
      setFilterItemCount(filterStore, itemMap.size);
      return;
    }

    filterStore.items.clear();
    if (groupMap && filterStore.groups) {
      filterStore.groups.clear();
    }

    const searchTerm = filterStore.search;
    let itemCount = 0;
    let pendingBatch: [React.RefObject<TElement | null>, TData][] = [];
    const BATCH_SIZE = 250;

    function processBatch() {
      if (!pendingBatch.length) return;

      const scores = new Map<string, number>();

      for (const [_, itemData] of pendingBatch) {
        const score = getItemScore(itemData.value, searchTerm);
        if (score > 0) {
          scores.set(itemData.value, score);
          itemCount++;
        }
      }

      const sortedScores = Array.from(scores.entries()).sort(
        ([, a], [, b]) => b - a,
      );

      for (const [id, score] of sortedScores) {
        filterStore.items.set(id, score);
      }

      pendingBatch = [];
    }

    for (const [id, value] of itemMap) {
      pendingBatch.push([id, value]);

      if (pendingBatch.length >= BATCH_SIZE) {
        processBatch();
      }
    }

    if (pendingBatch.length > 0) {
      processBatch();
    }

    setFilterItemCount(filterStore, itemCount);

    if (groupMap && filterStore.groups && groupMap.size && itemCount > 0) {
      const matchingItems = new Set(filterStore.items.keys());

      for (const [groupId, group] of groupMap) {
        const hasMatchingItem = Array.from(group).some((ref) => {
          const item = itemMap.get(ref);
          const value = item?.value ?? "";
          return matchingItems.has(value);
        });

        if (hasMatchingItem) {
          filterStore.groups.set(groupId, new Set());
        }
      }
    }

    notifyVisibility();
    onCallback?.(itemCount);
  }, [
    manualFiltering,
    filterStore,
    itemMap,
    groupMap,
    getItemScore,
    notifyVisibility,
    onCallback,
  ]);

  const getIsItemVisible = React.useCallback(
    (value: string) => {
      if (manualFiltering) return true;
      if (!filterStore.search) return true;
      return (filterStore.items.get(value) ?? 0) > 0;
    },
    [filterStore, manualFiltering],
  );

  const visibilityStore = React.useMemo(
    () => ({ subscribe: visibility.subscribe, getIsItemVisible }),
    [visibility, getIsItemVisible],
  );

  // A controlled input can reject an edit without committing a new value.
  useIsomorphicLayoutEffect(() => {
    if (isInputControlled) visibility.notify();
  });

  const getIsListEmpty = React.useCallback(
    (manual = false) => {
      return (
        manual ||
        (filterStore.itemCount === 0 && filterStore.search.trim() !== "")
      );
    },
    [filterStore],
  );

  return {
    filterStore,
    onItemsFilter,
    visibilityStore,
    getIsItemVisible,
    getIsListEmpty,
  };
}

/** Subscribes to the visibility of one option in the filtered list. */
function useItemVisibility(store: ItemVisibility, value: string) {
  const isVisible = store.getIsItemVisible(value);
  const [, update] = React.useReducer((revision: number) => revision + 1, 0);

  // A sync subscription would commit before the input edit and leave empty groups for a frame.
  useIsomorphicLayoutEffect(() => {
    return store.subscribe(() => {
      if (isVisible !== store.getIsItemVisible(value)) update();
    });
  }, [store, value, isVisible]);

  return isVisible;
}

export type { FilterStore, ItemVisibility };
export { setFilterSearch, useFilterStore, useItemVisibility };
