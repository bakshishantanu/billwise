import { Table } from '@mantine/core';
import { useSearchParams } from 'react-router';
import { useAddressSearch } from '../useAddressSearch.js';
import { Changing } from './Changing.jsx';
import { LoadError } from './LoadError.jsx';
import { NoSuchPage } from './NoSuchPage.jsx';
import { shareOf, SkeletonRows } from './SkeletonRows.jsx';
import { TablePager } from './TablePager.jsx';
import { WideTable } from './WideTable.jsx';

/** The page of a list that the address asks for. */
export const usePageNumber = () => useSearchParams()[0].get('page') ?? '1';

/**
 * A list from the API, one page at a time, in each of its states: loading,
 * failed, empty or there.
 * @template Item
 * @param {{
 *   label: string,
 *   result: import('@tanstack/react-query').UseQueryResult<{ items: Item[], page: number, pageSize: number, total: number }>,
 *   columns: import('./SkeletonRows.jsx').TableColumn[],
 *   minWidth: number,
 *   empty: import('react').ReactNode,
 *   row: (item: Item) => import('react').ReactNode,
 * }} props `row` gives an item's keyed table row
 */
export const PagedTable = ({ result: { data, error, refetch }, ...list }) =>
  error ? (
    <LoadError error={error} onRetry={refetch} />
  ) : (
    <Changing value={data}>{(shown) => <TablePage data={shown} {...list} />}</Changing>
  );

/** @param {any} props as of `PagedTable`, with the `data` to show: none while it loads */
function TablePage({ data, label, columns, minWidth, empty, row }) {
  const [, setParams] = useAddressSearch();
  /** Whatever else the address asks for, such as a filter, stays. @param {number} wanted */
  const goToPage = (wanted) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (wanted === 1) {
        next.delete('page');
      } else {
        next.set('page', String(wanted));
      }
      return next;
    });
  if (data?.total === 0) {
    return empty;
  }
  if (data?.items.length === 0) {
    return <NoSuchPage page={data.page} onFirstPage={() => goToPage(1)} />;
  }
  return (
    <>
      <WideTable label={label} minWidth={minWidth}>
        <Table highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              {columns.map(({ label, width, amount }) => (
                <Table.Th key={label} w={shareOf(width, columns)} ta={amount ? 'right' : undefined}>
                  {label}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {data ? data.items.map((item) => row(item)) : <SkeletonRows rows={5} columns={columns} />}
          </Table.Tbody>
        </Table>
      </WideTable>
      {data && <TablePager {...data} onChange={goToPage} />}
    </>
  );
}
