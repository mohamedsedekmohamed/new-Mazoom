"use client";

import { useCallback, useSyncExternalStore } from "react";

const LOCAL_EVENT = "mazoom:persistent-state";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LOCAL_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LOCAL_EVENT, callback);
  };
}

/**
 * String state mirrored to localStorage (e.g. legacy AllEvent.jsx kept the active tab in
 * `localStorage["eventKuwaitActiveTab"]`). SSR renders `initial`; the client then reads storage.
 */
export function usePersistentState<T extends string>(
  key: string,
  initial: T,
  isValid: (value: string) => value is T = (v): v is T => Boolean(v)
) {
  const stored = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null
  );

  const value: T = stored && isValid(stored) ? stored : initial;

  const setValue = useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, next);
      } catch {
        /* storage unavailable */
      }
      window.dispatchEvent(new Event(LOCAL_EVENT));
    },
    [key]
  );

  return [value, setValue] as const;
}
