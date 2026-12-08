"use client";

import { useCallback, useEffect, useState } from "react";
import {
  emptyState,
  migrateLegacy,
  parseState,
  STATE_KEY,
  LEGACY_KEYS,
  type CollectionName,
  type Dealer360State,
  type DraftRecord,
} from "./store";

/**
 * একীভূত খসড়া store hook। Supabase সংযোগের সময় এই hook-এর ভেতরটা
 * বদলে database query বসানো যাবে; পেজগুলোর interface একই থাকবে।
 */
export function useDealerStore() {
  const [state, setState] = useState<Dealer360State>(emptyState);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const existing = parseState(window.localStorage.getItem(STATE_KEY));
      if (existing) {
        setState(existing);
      } else {
        const legacy: Record<string, unknown> = {};
        for (const key of [...Object.keys(LEGACY_KEYS), "dealer360.posDrafts"]) {
          try {
            const raw = window.localStorage.getItem(key);
            if (raw) legacy[key] = JSON.parse(raw);
          } catch {
            // ভাঙা legacy ডেটা উপেক্ষা করা হবে
          }
        }
        const migrated = migrateLegacy(legacy);
        setState(migrated);
        window.localStorage.setItem(STATE_KEY, JSON.stringify(migrated));
      }
    } catch {
      setState(emptyState());
    }
    setLoaded(true);
  }, []);

  const update = useCallback(
    (mutate: (draft: Dealer360State) => Dealer360State) => {
      setState((prev) => {
        const next = mutate(prev);
        try {
          window.localStorage.setItem(STATE_KEY, JSON.stringify(next));
        } catch {
          // localStorage পূর্ণ/বন্ধ থাকলে শুধু পেজের state-এ থাকবে
        }
        return next;
      });
    },
    [],
  );

  const add = useCallback(
    (collection: CollectionName, item: DraftRecord) => {
      update((prev) => ({
        ...prev,
        [collection]: [item, ...(prev[collection] as DraftRecord[])],
      }));
    },
    [update],
  );

  const remove = useCallback(
    (collection: CollectionName, id: string) => {
      update((prev) => ({
        ...prev,
        [collection]: (prev[collection] as DraftRecord[]).filter(
          (i) => i.id !== id,
        ),
      }));
    },
    [update],
  );

  const patch = useCallback(
    (collection: CollectionName, id: string, fields: Partial<DraftRecord>) => {
      update((prev) => ({
        ...prev,
        [collection]: (prev[collection] as DraftRecord[]).map((i) =>
          i.id === id ? { ...i, ...fields } : i,
        ),
      }));
    },
    [update],
  );

  return { state, loaded, update, add, remove, patch };
}
