import * as React from "react";

import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect";

interface ItemStore<T> {
  subscribe: (listener: () => void) => () => void;
  getState: () => T;
}

function createItemSubscription() {
  const listeners = new Set<() => void>();
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    notify() {
      for (const listener of listeners) listener();
    },
  };
}

/** Publishes a list value to items without changing the context they share. */
function useItemStore<T>(value: T): ItemStore<T> {
  const [store] = React.useState(() => {
    const { subscribe, notify } = createItemSubscription();
    let state = value;

    return {
      subscribe,
      getState: () => state,
      sync(next: T) {
        if (Object.is(state, next)) return;
        state = next;
        notify();
      },
    };
  });

  useIsomorphicLayoutEffect(() => store.sync(value), [store, value]);

  return store;
}

/** Re-renders an item only when its selected snapshot changes. */
function useItemSelector<T, R>(store: ItemStore<T>, selector: (state: T) => R) {
  const getSnapshot = () => selector(store.getState());
  return React.useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
}

export { createItemSubscription, useItemSelector, useItemStore };
export type { ItemStore };
