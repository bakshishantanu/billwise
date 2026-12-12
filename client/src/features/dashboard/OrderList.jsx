import { Button, Group, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { Changing } from '../../shared/components/Changing.jsx';
import { LoadError } from '../../shared/components/LoadError.jsx';
import { NoSuchPage } from '../../shared/components/NoSuchPage.jsx';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { TablePager } from '../../shared/components/TablePager.jsx';
import { ordersQuery } from '../../shared/queries.js';
import { OrderFilters } from './OrderFilters.jsx';
import { changeSearch, hasFilters, nextSort, readSearch } from './orderSearch.js';
import { OrderTable } from './OrderTable.jsx';

/** @typedef {(changes: Record<string, string | null>, options?: import('react-router').NavigateOptions) => void} ChangeSearch */

/** The sales orders, searched, filtered, sorted and paged by what the address says. */
export function OrderList() {
  const [params, setParams] = useSearchParams();
  const result = useQuery(ordersQuery(readSearch(params)));

  /** @type {ChangeSearch} */
  const change = (changes, options) =>
    setParams((current) => changeSearch(current, changes), { preventScrollReset: true, ...options });

  return (
    <section aria-label="Sales orders">
      <OrderFilters params={params} onChange={change} total={result.data?.total} />
      {result.error ? (
        <LoadError error={result.error} onRetry={result.refetch} />
      ) : (
        <Changing value={result.data}>
          {(data) => <FoundOrders data={data} params={params} onChange={change} onShowAll={() => setParams({}, { preventScrollReset: true })} />}
        </Changing>
      )}
    </section>
  );
}

/**
 * @param {{
 *   data: import('../../shared/queries.js').OrderListView | undefined,
 *   params: URLSearchParams,
 *   onChange: ChangeSearch,
 *   onShowAll: () => void,
 * }} props no `data` while it loads
 */
function FoundOrders({ data, params, onChange, onShowAll }) {
  if (data?.total === 0) {
    return <NoOrders filtered={hasFilters(params)} onShowAll={onShowAll} />;
  }
  if (data?.items.length === 0) {
    return <NoSuchPage page={data.page} onFirstPage={() => onChange({ page: null })} />;
  }
  const sort = params.get('sort');
  return (
    <>
      <OrderTable orders={data?.items} sort={sort} onSort={(field) => onChange({ sort: nextSort(sort, field) })} />
      {data && <TablePager {...data} onChange={(page) => onChange({ page: String(page) })} />}
    </>
  );
}

/** @param {{ filtered: boolean, onShowAll: () => void }} props */
const NoOrders = ({ filtered, onShowAll }) =>
  filtered ? (
    <Nothing title="No sales order matches">
      <Text size="sm">Try another word, or fewer filters.</Text>
      <Group justify="center">
        <Button variant="default" onClick={onShowAll}>
          Show all orders
        </Button>
      </Group>
    </Nothing>
  ) : (
    <Nothing title="No sales orders yet">
      <Text size="sm">Sales orders appear here once they are loaded into Billwise.</Text>
    </Nothing>
  );
