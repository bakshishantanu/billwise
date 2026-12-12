import { Group, Pagination, Text } from '@mantine/core';
import { formatCount } from '../format.js';

/**
 * Pages of a long list; nothing when everything fits on one.
 * @param {{ page: number, pageSize: number, total: number, onChange: (page: number) => void }} props
 */
export function TablePager({ page, pageSize, total, onChange }) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) {
    return null;
  }
  return (
    <Group justify="space-between" mt="md">
      <Text size="sm" c="dimmed">
        {formatCount((page - 1) * pageSize + 1)}–{formatCount(Math.min(page * pageSize, total))} of {formatCount(total)}
      </Text>
      <Pagination
        value={page}
        total={pages}
        onChange={onChange}
        size="sm"
        getControlProps={(control) => ({ 'aria-label': control === 'next' ? 'Next page' : 'Previous page' })}
        getItemProps={(item) => ({ 'aria-label': `Page ${item}` })}
      />
    </Group>
  );
}
