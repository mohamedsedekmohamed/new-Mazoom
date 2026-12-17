"use client";

import { useCallback, useMemo, useState } from "react";

type RowKey = string | number;

/**
 * Selection for a paginated <DataTable> that survives page, search and filter changes.
 * DataTable keeps ids from other pages, but bulk actions need the rows themselves (e.g. users_count),
 * so each row is remembered at the moment it is selected. Rows on the current page always use their latest data.
 */
export function useCrossPageSelection<T extends { id: RowKey }>(pageRows: T[]) {
  const [picked, setPicked] = useState<ReadonlyMap<string, T>>(() => new Map());

  /** Pass to DataTable's onSelectionChange */
  const onSelectionChange = useCallback(
    (ids: RowKey[]) => {
      setPicked((prev) => {
        const wanted = new Set(ids.map(String));
        const next = new Map<string, T>();
        prev.forEach((row, key) => {
          if (wanted.has(key)) next.set(key, row);
        });
        pageRows.forEach((row) => {
          const key = String(row.id);
          if (wanted.has(key)) next.set(key, row);
        });
        return next;
      });
    },
    [pageRows]
  );

  const clearSelection = useCallback(() => setPicked(new Map()), []);

  const selectedRows = useMemo(() => {
    const fresh = new Map(pageRows.map((row) => [String(row.id), row] as const));
    return Array.from(picked, ([key, row]) => fresh.get(key) ?? row);
  }, [picked, pageRows]);

  const selectedIds = useMemo(() => selectedRows.map((row) => row.id), [selectedRows]);

  return { selectedIds, selectedRows, onSelectionChange, clearSelection };
}
