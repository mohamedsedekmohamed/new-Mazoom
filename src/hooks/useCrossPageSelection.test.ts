import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useCrossPageSelection } from "@/hooks/useCrossPageSelection";

type Row = { id: number; name: string; users_count: number };
const page1: Row[] = [
  { id: 1, name: "a", users_count: 1 },
  { id: 2, name: "b", users_count: 3 },
];
const page2: Row[] = [
  { id: 3, name: "c", users_count: 2 },
  { id: 4, name: "d", users_count: 1 },
];

describe("useCrossPageSelection", () => {
  it("keeps rows selected on other pages (the bug: only the current page was sent)", () => {
    const { result, rerender } = renderHook(({ rows }) => useCrossPageSelection(rows), { initialProps: { rows: page1 } });
    act(() => result.current.onSelectionChange([1, 2]));
    rerender({ rows: page2 });
    // DataTable keeps ids from other pages and adds the ones ticked here
    act(() => result.current.onSelectionChange([1, 2, 3]));
    expect(result.current.selectedIds).toEqual([1, 2, 3]);
    expect(result.current.selectedRows.map((r) => r.users_count)).toEqual([1, 3, 2]);
  });

  it("removes deselected rows and clears", () => {
    const { result } = renderHook(() => useCrossPageSelection(page1));
    act(() => result.current.onSelectionChange([1, 2]));
    act(() => result.current.onSelectionChange([2]));
    expect(result.current.selectedIds).toEqual([2]);
    act(() => result.current.clearSelection());
    expect(result.current.selectedRows).toEqual([]);
  });

  it("uses the latest data for rows on the current page", () => {
    const { result, rerender } = renderHook(({ rows }) => useCrossPageSelection(rows), { initialProps: { rows: page1 } });
    act(() => result.current.onSelectionChange([2]));
    rerender({ rows: [page1[0]!, { ...page1[1]!, users_count: 9 }] });
    expect(result.current.selectedRows[0]?.users_count).toBe(9);
  });

  it("matches ids whether they come back as numbers or strings", () => {
    const { result } = renderHook(() => useCrossPageSelection(page1));
    act(() => result.current.onSelectionChange(["1"]));
    expect(result.current.selectedIds).toEqual([1]);
  });
});
