import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import usePagination from "@/hooks/usePagination";
import { PageInfo } from "@/plugintypes";

describe("usePagination", () => {
  // A plugin paging by continuation tokens: each page only names the next.
  const pageAt = (offset: number): PageInfo => ({
    offset,
    resultsPerPage: 30,
    nextPage: `token-${offset + 30}`,
  });

  it("goes back to the request that loaded the previous page", () => {
    const { result, rerender } = renderHook(
      ({ current }) => usePagination(current),
      { initialProps: { current: pageAt(0) } }
    );

    act(() => result.current.onNextPage());
    const second = result.current.page;
    expect(second).toMatchObject({ offset: 30, nextPage: "token-30" });

    rerender({ current: pageAt(30) });
    act(() => result.current.onNextPage());
    expect(result.current.page).toMatchObject({
      offset: 60,
      nextPage: "token-60",
    });

    rerender({ current: pageAt(60) });
    act(() => result.current.onPreviousPage());
    expect(result.current.page).toBe(second);

    rerender({ current: pageAt(30) });
    act(() => result.current.onPreviousPage());
    expect(result.current.page).toBeUndefined();
  });

  it("forgets the way back on reset", () => {
    const { result, rerender } = renderHook(
      ({ current }) => usePagination(current),
      { initialProps: { current: pageAt(0) } }
    );

    act(() => result.current.onNextPage());
    act(() => result.current.resetPage());
    expect(result.current.page).toBeUndefined();

    // Without a recorded way back, it falls back to stepping the offset.
    rerender({ current: { ...pageAt(30), prevPage: "prev-token" } });
    act(() => result.current.onPreviousPage());
    expect(result.current.page).toMatchObject({
      offset: 0,
      prevPage: "prev-token",
    });
  });
});
