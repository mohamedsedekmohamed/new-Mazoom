"use client";

import { useCallback, useState } from "react";

export function usePagination(initialPage = 1) {
  const [page, setPage] = useState(initialPage);
  const [search, setSearch] = useState("");

  const handleSearchChange = useCallback((nextSearch: string) => {
    setSearch(nextSearch);
    setPage(1);
  }, []);

  const resetPagination = useCallback(() => {
    setPage(initialPage);
    setSearch("");
  }, [initialPage]);

  return {
    page,
    setPage,
    search,
    setSearch: handleSearchChange,
    resetPagination,
  };
}
