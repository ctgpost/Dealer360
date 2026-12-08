"use client";

import { useEffect, useState } from "react";

/**
 * Supabase সংযুক্ত না হওয়া পর্যন্ত খসড়া (draft) ডেটা শুধু এই ব্রাউজারের
 * localStorage-এ থাকে। এটি database-এ সংরক্ষিত বা পোস্ট করা হিসাব নয়।
 */
export function useDraftList<T extends { id: string }>(key: string) {
  const [items, setItems] = useState<T[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) setItems(JSON.parse(raw) as T[]);
    } catch {
      setItems([]);
    }
    setLoaded(true);
  }, [key]);

  function persist(next: T[]) {
    setItems(next);
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // localStorage পূর্ণ/বন্ধ থাকলে শুধু পেজের state-এ থাকবে
    }
  }

  return {
    items,
    loaded,
    add(item: T) {
      persist([item, ...items]);
    },
    remove(id: string) {
      persist(items.filter((i) => i.id !== id));
    },
  };
}

export function newDraftId(): string {
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
