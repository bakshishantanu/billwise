import { Button, Group, Stack, Text, Textarea } from '@mantine/core';
import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { apiFetch } from '../../shared/api.js';
import { Problem } from '../../shared/components/Problem.jsx';
import { refreshBilling } from '../../shared/queries.js';
import { nameOf, queueOf } from './queues.js';

const HANDLE = ['handle-exception'];
const NOTE_LIMIT = 500;

/** True while an item is being marked handled. */
export const useIsHandling = () => useIsMutating({ mutationKey: HANDLE }) > 0;

/** @typedef {import('./queues.js').ExceptionItem} ExceptionItem */

function useHandle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: HANDLE,
    mutationFn: (/** @type {{ item: ExceptionItem, note: string }} */ { item, note }) =>
      apiFetch(`/api/exceptions/${item.kind}/${encodeURIComponent(item.refId)}/handle`, { method: 'POST', body: { note } }),
    // After a refusal too: the queues have changed in a way the page didn't know.
    onSettled: () => void refreshBilling(queryClient),
  });
}

/**
 * Asks what was done about an item, then marks it handled. It then moves to
 * the Handled tab, for good.
 * @param {{ item: ExceptionItem, onHandled: (item: ExceptionItem) => void, onCancel: () => void }} props
 */
export function MarkHandled({ item, onHandled, onCancel }) {
  const [note, setNote] = useState('');
  const [missing, setMissing] = useState(false);
  const handle = useHandle();

  /** @param {import('react').FormEvent} event */
  function send(event) {
    event.preventDefault();
    const trimmed = note.trim();
    setMissing(trimmed === '');
    if (trimmed !== '') {
      handle.mutate({ item, note: trimmed }, { onSuccess: () => onHandled(item) });
    }
  }

  return (
    <form onSubmit={send} noValidate>
      <Stack>
        {handle.error && <Problem title={handle.error.message} />}
        <Text size="sm">
          <strong style={{ whiteSpace: 'nowrap' }}>{nameOf(item)}</strong> ({queueOf(item.kind).label.toLowerCase()}) moves to
          the Handled tab, with your note. It stays there as a record.
        </Text>
        <Textarea
          label="What was done"
          description="Such as “Vega collects them on Monday”"
          withAsterisk
          autosize
          minRows={3}
          maxLength={NOTE_LIMIT}
          data-autofocus
          value={note}
          error={missing ? 'Say what was done.' : undefined}
          onChange={(event) => setNote(event.currentTarget.value)}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={onCancel} disabled={handle.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={handle.isPending}>
            Mark handled
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
