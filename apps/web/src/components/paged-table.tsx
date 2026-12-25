/** Table for a paged list, including its loading, empty, error and "show more" states. */
import clsx from 'clsx';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Notice, Skeleton } from '@zensuite/ui';
import { apiErrorCodeOf } from '../api/api-error.ts';
import type { PagedList } from '../api/use-paged-list.ts';
import { PageError } from './page-error.tsx';

const SKELETON_ROWS = 8;

export type TableColumn<Item> = {
  key: string;
  header: string;
  render: (item: Item) => ReactNode;
  className?: string;
  /** Less important columns disappear on phones; the first column then carries the detail. */
  hiddenOnPhone?: boolean;
  /** Keeps the header for screen readers but not on screen, as for action menus. */
  isHeaderHidden?: boolean;
};

type PagedTableProps<Item> = {
  label: string;
  list: PagedList<Item>;
  columns: TableColumn<Item>[];
  empty: ReactNode;
};

function cellClasses<Item>(column: TableColumn<Item>) {
  return clsx('px-3', column.hiddenOnPhone && 'hidden md:table-cell', column.className);
}

export function PagedTable<Item extends { id: string }>({
  label,
  list,
  columns,
  empty,
}: PagedTableProps<Item>) {
  const { t } = useTranslation();
  if (list.error && !list.items) return <PageError error={list.error} reset={list.retry} />;
  if (list.items?.length === 0) return empty;

  return (
    <div className="flex flex-col items-center gap-4">
      <table aria-label={label} aria-busy={!list.items} className="w-full table-fixed text-left">
        <thead>
          <tr className="border-b border-line text-sm text-ink-muted">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={clsx('h-9 font-medium', cellClasses(column))}
              >
                <span className={clsx(column.isHeaderHidden && 'sr-only')}>{column.header}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.items
            ? list.items.map((item) => (
                <tr
                  key={item.id}
                  className="h-row border-b border-line transition-colors hover:bg-surface-hover"
                >
                  {columns.map((column) => (
                    <td key={column.key} className={clsx('py-1.5', cellClasses(column))}>
                      {column.render(item)}
                    </td>
                  ))}
                </tr>
              ))
            : Array.from({ length: SKELETON_ROWS }, (_, row) => (
                <tr key={row} className="h-row border-b border-line">
                  {columns.map((column) => (
                    <td key={column.key} className={clsx('py-1.5', cellClasses(column))}>
                      <Skeleton className="h-3.5 w-3/5" />
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
      {list.error && <Notice tone="danger">{t(`errors.${apiErrorCodeOf(list.error)}`)}</Notice>}
      {list.hasMore && (
        <Button isBusy={list.isLoadingMore} onClick={list.loadMore}>
          {t('common.showMore')}
        </Button>
      )}
    </div>
  );
}
