/** Loads a list page by page and joins the pages for display. */
import { keepPreviousData, useInfiniteQuery, type QueryKey } from '@tanstack/react-query';
import type { Page } from '@zensuite/contracts';

type PagedListOptions<Item> = {
  queryKey: QueryKey;
  loadPage: (cursor: string | undefined, signal: AbortSignal) => Promise<Page<Item>>;
};

export function usePagedList<Item>({ queryKey, loadPage }: PagedListOptions<Item>) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, signal }) => loadPage(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  });

  return {
    items: query.data?.pages.flatMap((page) => page.items),
    error: query.error,
    retry: () => void query.refetch(),
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => void query.fetchNextPage(),
  };
}

export type PagedList<Item> = ReturnType<typeof usePagedList<Item>>;
