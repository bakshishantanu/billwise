import { Group, ScrollArea, SegmentedControl, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { LoadError } from '../../shared/components/LoadError.jsx';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { dashboardQuery } from '../../shared/queries.js';
import { useAddressSearch } from '../../shared/useAddressSearch.js';
import { CustomerBars } from './CustomerBars.jsx';
import { CustomerTable } from './CustomerTable.jsx';
import { changeSearch, changeView, readView } from './orderSearch.js';

/**
 * What a view of the customers gets. The customer is the one the orders below
 * are filtered by; choosing it again shows every customer's orders.
 * @typedef {object} CustomerViewProps
 * @property {import('../../shared/queries.js').DashboardView['billableByCustomer'] | undefined} customers none while they load
 * @property {string | null} chosen a customer's code
 * @property {(code: string) => void} onChoose
 */

const VIEWS = { chart: CustomerBars, table: CustomerTable };
const VIEW_CHOICES = [
  { value: 'chart', label: 'Chart' },
  { value: 'table', label: 'Table' },
];

/** Whom to invoice first: the customers with money ready to invoice, as bars or as a table. */
export function ReadyByCustomer() {
  const { data, error, refetch } = useQuery(dashboardQuery());
  const [params, setParams] = useAddressSearch();
  const view = readView(params);
  const chosen = params.get('customer');
  const View = VIEWS[view];

  /** @param {string} code */
  const choose = (code) => setParams((current) => changeSearch(current, { customer: code === chosen ? null : code }));

  return (
    <>
      <Group justify="space-between" mb="xs">
        <Title order={2}>Ready to invoice, by customer</Title>
        <SegmentedControl
          aria-label="Show as"
          size="xs"
          transitionDuration={0}
          data={VIEW_CHOICES}
          value={view}
          onChange={(wanted) => setParams((current) => changeView(current, wanted), { replace: true })}
        />
      </Group>
      {error ? (
        <LoadError error={error} onRetry={refetch} />
      ) : data?.billableByCustomer.length === 0 ? (
        <Nothing title="Nothing is ready to invoice" order={3}>
          <Text size="sm">Customers appear here once their goods have shipped and nothing holds them back.</Text>
        </Nothing>
      ) : (
        // About ten customers; the others are further down.
        <ScrollArea.Autosize mah="min(22rem, 45dvh)" scrollbars="y" type="never" scrollFade="y">
          <View customers={data?.billableByCustomer} chosen={chosen} onChoose={choose} />
        </ScrollArea.Autosize>
      )}
    </>
  );
}
