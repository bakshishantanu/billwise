import { Badge, Stack, Tabs, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ActionWindow, isByKeyboard } from '../../shared/components/ActionWindow.jsx';
import { LoadError } from '../../shared/components/LoadError.jsx';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { Notice } from '../../shared/components/Notice.jsx';
import { exceptionsQuery } from '../../shared/queries.js';
import { HandledTable } from './HandledTable.jsx';
import { MarkHandled, useIsHandling } from './MarkHandled.jsx';
import { QueueTable } from './QueueTable.jsx';
import { nameOf, QUEUES, tabOf } from './queues.js';

/** @typedef {import('./queues.js').ExceptionItem} ExceptionItem */

/** The open tab, kept in the address so that it can be linked to. */
function useTab() {
  const [search, setSearch] = useSearchParams();
  return {
    tab: tabOf(search.get('tab')),
    /** @param {string | null} tab */
    setTab: (tab) => setSearch(tab ? { tab } : {}, { replace: true, preventScrollReset: true }),
  };
}

/** @param {{ count?: number }} props nothing while the counts load */
const Count = ({ count }) =>
  count === undefined ? null : (
    <Badge variant={count === 0 ? 'default' : 'filled'} size="sm" circle={count < 10}>
      {count}
    </Badge>
  );

/**
 * What purchasing has to sort out with suppliers, one tab per queue, and what
 * was already handled. The server works the queues out afresh on every read.
 */
export function ExceptionsPage() {
  const { data, error, refetch } = useQuery(exceptionsQuery());
  const { tab, setTab } = useTab();
  // Kept while its window closes, so the words don't vanish before the window does.
  const [handling, setHandling] = useState(/** @type {ExceptionItem | null} */ (null));
  const [asking, setAsking] = useState(false);
  const [still, setStill] = useState(true);
  const [handled, setHandled] = useState(/** @type {ExceptionItem | null} */ (null));
  const sending = useIsHandling();

  if (error) {
    return (
      <Stack>
        <Title order={1}>Exceptions</Title>
        <LoadError error={error} onRetry={refetch} />
      </Stack>
    );
  }

  /** @param {ExceptionItem} item @param {import('react').MouseEvent} event */
  function ask(item, event) {
    setStill(isByKeyboard(event));
    setHandled(null);
    setHandling(item);
    setAsking(true);
  }

  return (
    <Stack>
      <Title order={1}>Exceptions</Title>
      {handled && <Outcome item={handled} />}
      <Tabs value={tab} onChange={setTab} keepMounted={false}>
        <Tabs.List>
          {QUEUES.map(({ kind, label }) => (
            <Tabs.Tab key={kind} value={kind} rightSection={<Count count={data?.queues[kind].length} />}>
              {label}
            </Tabs.Tab>
          ))}
          <Tabs.Tab value="handled" rightSection={<Count count={data?.handled.length} />}>
            Handled
          </Tabs.Tab>
        </Tabs.List>
        {QUEUES.map(({ kind, label, empty, hint }) => (
          <Tabs.Panel key={kind} value={kind} pt="md">
            <Stack gap="sm">
              <Text size="sm" c="dimmed">
                {hint}
              </Text>
              {data?.queues[kind].length === 0 ? (
                <Nothing title={empty} />
              ) : (
                <QueueTable kind={kind} label={label} items={data?.queues[kind]} onHandle={ask} />
              )}
            </Stack>
          </Tabs.Panel>
        ))}
        <Tabs.Panel value="handled" pt="md">
          {data?.handled.length === 0 ? (
            <Nothing title="Nothing handled yet">
              <Text size="sm">Items marked handled are listed here, with their notes, and stay here.</Text>
            </Nothing>
          ) : (
            data && <HandledTable handled={data.handled} />
          )}
        </Tabs.Panel>
      </Tabs>
      <ActionWindow
        still={still}
        sending={sending}
        returnFocus={handled === null}
        opened={asking}
        onClose={() => setAsking(false)}
        title="Mark as handled"
        size="32rem"
      >
        {handling && (
          <MarkHandled
            key={`${handling.kind}|${handling.refId}`}
            item={handling}
            onCancel={() => setAsking(false)}
            onHandled={(item) => {
              setHandled(item);
              setAsking(false);
            }}
          />
        )}
      </ActionWindow>
    </Stack>
  );
}

/**
 * What was just marked handled. It takes the focus from the window that
 * closed, and a screen reader says it.
 * @param {{ item: ExceptionItem }} props
 */
function Outcome({ item }) {
  const outcome = useRef(/** @type {HTMLDivElement | null} */ (null));
  useEffect(() => outcome.current?.focus(), []);
  const text = `${nameOf(item)} is marked handled.`;
  return (
    <div ref={outcome} tabIndex={-1} role="status" aria-label={text}>
      <Notice role="presentation">{text} It is on the Handled tab.</Notice>
    </div>
  );
}
