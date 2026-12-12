import { Button, Group, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { LoadError } from '../../shared/components/LoadError.jsx';
import { NoSuchPage } from '../../shared/components/NoSuchPage.jsx';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { TablePager } from '../../shared/components/TablePager.jsx';
import { ordersQuery } from '../../shared/queries.js';
import { OrderFilters } from './OrderFilters.jsx';
import { changeSearch, hasFilters, nextSort, readSearch } from './orderSearch.js';
import { OrderTable } from './OrderTable.jsx';

/** The sales orders, searched, filtered, sorted and paged by what the address says. */
export function OrderList() {
  const [params, setParams] = useSearchParams();
  const { data, error, refetch } = useQuery(ordersQuery(readSearch(params)));

  /**
   * @param {Record<string, string | null>} changes
   * @param {import('react-router').NavigateOptions} [options]
   */
  const change = (changes, options) => setParams((current) => changeSearch(current, changes), options);
  const sort = params.get('sort');

  return (
    <section aria-label="Sales orders">
      <OrderFilters params={params} onChange={change} total={data?.total} />
      {error ? (
        <LoadError error={error} onRetry={refetch} />
      ) : data?.total === 0 ? (
        <NoOrders filtered={hasFilters(params)} onShowAll={() => setParams({})} />
      ) : data?.items.length === 0 ? (
        <NoSuchPage page={data.page} onFirstPage={() => change({ page: null })} />
      ) : (
        <>
          <OrderTable orders={data?.items} sort={sort} onSort={(field) => change({ sort: nextSort(sort, field) })} />
          {data && <TablePager {...data} onChange={(page) => change({ page: String(page) })} />}
        </>
      )}
    </section>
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
