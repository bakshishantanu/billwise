import { Group, Select, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { SearchField } from '../../shared/components/SearchField.jsx';
import { countOf } from '../../shared/format.js';
import { ORDER_STATUS_LABELS } from '../../shared/labels.js';
import { allOrdersQuery } from '../../shared/queries.js';
import classes from './OrderFilters.module.css';
import { filterChoices } from './orderSearch.js';
import { ReadyByCustomerButton } from './ReadyByCustomerButton.jsx';

const STATUSES = Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => ({ value, label }));
const NO_CHOICES = filterChoices([]);

/**
 * @param {{
 *   params: URLSearchParams,
 *   onChange: (changes: Record<string, string | null>, options?: import('react-router').NavigateOptions) => void,
 *   total: number | undefined,
 * }} props `total` orders that match
 */
export function OrderFilters({ params, onChange, total }) {
  const { data: choices = NO_CHOICES } = useQuery({ ...allOrdersQuery(), select: ({ items }) => filterChoices(items) });

  const filters = [
    { key: 'status', label: 'Status', all: 'All statuses', data: STATUSES },
    { key: 'customer', label: 'Customer', all: 'All customers', data: choices.customers },
    { key: 'rep', label: 'Rep', all: 'All reps', data: choices.reps },
    { key: 'supplier', label: 'Supplier', all: 'All suppliers', data: choices.suppliers },
  ];
  return (
    <Group className={classes.filters} gap="xs" mb="sm" role="search" aria-label="Find sales orders">
      <SearchField
        label="Search order, customer, PO or part"
        hint="Order, customer, PO or part"
        value={params.get('q') ?? ''}
        onChange={(q) => onChange({ q }, { replace: true })}
      />
      {filters.map(({ key, label, all, data }) => (
        <Select
          key={key}
          className={classes.filter}
          classNames={{ input: classes.input }}
          aria-label={label}
          placeholder={all}
          data={data}
          value={params.get(key)}
          onChange={(value) => onChange({ [key]: value })}
          clearable
          comboboxProps={{ width: 'max-content', position: 'bottom-start' }}
        />
      ))}
      {/* Keeps to the right edge, so that a filter that grows doesn't push the button away from the pointer. */}
      <Group gap="xs" wrap="nowrap" ml="auto" flex="none">
        <ReadyByCustomerButton />
        <Text size="sm" c="dimmed" miw="7em" ta="right" role="status">
          {total !== undefined && countOf(total, 'sales order')}
        </Text>
      </Group>
    </Group>
  );
}
