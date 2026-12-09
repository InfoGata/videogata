import React from "react";
import { PageInfo } from "../plugintypes";

const usePagination = (currentPage?: PageInfo) => {
  const [page, setPage] = React.useState<PageInfo>();
  // The requests that loaded the pages before this one, so going back asks for
  // exactly what loaded the previous page. A plugin that pages by continuation
  // tokens can only hand out the way forward: it has no `prevPage` to give.
  const [history, setHistory] = React.useState<(PageInfo | undefined)[]>([]);
  const resetPage = () => {
    setPage(undefined);
    setHistory([]);
  };

  if (!currentPage) {
    return {
      page: undefined,
      hasPreviousPage: false,
      hasNextPage: false,
      onPreviousPage: () => {},
      onNextPage: () => {},
      resetPage,
    };
  }

  const hasPreviousPage = currentPage.offset !== 0;
  const nextOffset = currentPage.offset + currentPage.resultsPerPage;
  // If no totalResults just check if nextPage exists
  const hasNextPage = currentPage.totalResults
    ? nextOffset < currentPage.totalResults
    : !!currentPage.nextPage;

  const onPreviousPage = () => {
    if (history.length > 0) {
      setPage(history[history.length - 1]);
      setHistory(history.slice(0, -1));
      return;
    }
    const prevOffset = currentPage.offset - currentPage.resultsPerPage;
    const newPage: PageInfo = {
      offset: prevOffset,
      totalResults: currentPage.totalResults,
      resultsPerPage: currentPage.resultsPerPage,
      prevPage: currentPage.prevPage,
    };
    setPage(newPage);
  };

  const onNextPage = () => {
    const newPage: PageInfo = {
      offset: nextOffset,
      totalResults: currentPage.totalResults,
      resultsPerPage: currentPage.resultsPerPage,
      nextPage: currentPage.nextPage,
    };
    setHistory([...history, page]);
    setPage(newPage);
  };

  return {
    page,
    hasPreviousPage,
    hasNextPage,
    onPreviousPage,
    onNextPage,
    resetPage,
  };
};

export default usePagination;
