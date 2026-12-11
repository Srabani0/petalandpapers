"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

// Which cart lines the customer has *unticked*. Storing the unticked ones
// (not the ticked ones) means anything newly added to the cart starts ticked,
// like on every big shopping site. Kept in localStorage so the choice
// survives a refresh, a trip to checkout and back, or a new tab.
const KEY = "pp:cart:unselected";
const EVENT = "pp:cart-selection";

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, onChange);
  };
}

function read() {
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

function write(ids: string[]) {
  try {
    if (ids.length === 0) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Private mode / storage full: selection just won't persist.
  }
  window.dispatchEvent(new Event(EVENT));
}

function parse(raw: string): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Tick state for the cart lines in `itemIds`. Ids of lines that have since
 * left the cart are pruned whenever the selection changes.
 */
export function useCartSelection(itemIds: string[]) {
  const raw = useSyncExternalStore(subscribe, read, () => "");
  const unselected = useMemo(() => new Set(parse(raw)), [raw]);

  const isSelected = useCallback((id: string) => !unselected.has(id), [unselected]);
  const selectedIds = useMemo(() => itemIds.filter((id) => !unselected.has(id)), [itemIds, unselected]);

  const save = useCallback(
    (next: Set<string>) => write(itemIds.filter((id) => next.has(id))),
    [itemIds],
  );

  const toggle = useCallback(
    (id: string) => {
      const next = new Set(unselected);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      save(next);
    },
    [unselected, save],
  );

  const setAll = useCallback(
    (selected: boolean) => save(selected ? new Set() : new Set(itemIds)),
    [itemIds, save],
  );

  return { isSelected, selectedIds, toggle, setAll };
}
