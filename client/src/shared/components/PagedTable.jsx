import { Table } from '@mantine/core';
import { useSearchParams } from 'react-router';
import { LoadError } from './LoadError.jsx';
import { NoSuchPage } from './NoSuchPage.jsx';
import { SkeletonRows } from './SkeletonRows.jsx';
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
 *   columns: string[],
 *   amounts: string[],
 *   minWidth: number,
 *   empty: import('react').ReactNode,
 *   row: (item: Item) => import('react').ReactNode,
 * }} props `amounts` are the headings of the number columns, which come last; `row` gives an item's keyed table row
 */
export function PagedTable({ label, result: { data, error, refetch }, columns, amounts, minWidth, empty, row }) {
  const [, setParams] = useSearchParams();
  if (error) {
    return <LoadError error={error} onRetry={refetch} />;
  }
  if (data?.total === 0) {
    return empty;
  }
  if (data?.items.length === 0) {
    return <NoSuchPage page={data.page} onFirstPage={() => setParams({})} />;
  }
  return (
    <div>
      <WideTable label={label} minWidth={minWidth}>
        <Table highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              {columns.map((label) => (
                <Table.Th key={label}>{label}</Table.Th>
              ))}
              {amounts.map((label) => (
                <Table.Th key={label} ta="right">
                  {label}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {data ? data.items.map((item) => row(item)) : <SkeletonRows rows={5} columns={columns.length + amounts.length} />}
          </Table.Tbody>
        </Table>
      </WideTable>
      {data && <TablePager {...data} onChange={(page) => setParams({ page: String(page) })} />}
    </div>
  );
}
