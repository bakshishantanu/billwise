import { Button, Group, Select, SimpleGrid, Stack, Text, Textarea, TextInput } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Problem } from '../../shared/components/Problem.jsx';
import { orderQuery } from '../../shared/queries.js';
import { emptyFields, lineChoices, newApproval, orderNumber, refusedFields } from './approvalForm.js';
import { useRecordApproval } from './useChangeApprovals.js';

const PAUSE_MS = 300;

/** @type {import('./approvalForm.js').FieldProblems} */
const NO_PROBLEMS = {};

/** The order whose number is typed, asked for after a short pause in typing. @param {string} typed */
function useTypedOrder(typed) {
  const [soNumber] = useDebouncedValue(orderNumber(typed), PAUSE_MS);
  const { data: order, error } = useQuery({ ...orderQuery(soNumber), enabled: soNumber !== '' });
  return soNumber === orderNumber(typed) ? { order, error } : {};
}

/**
 * Who at the customer agreed to which part, and where that can be looked up.
 * @param {{ link: URLSearchParams, onRecorded: (approval: import('./useChangeApprovals.js').Approval) => void }} props
 *   `link` holds what is known already
 */
export function ApprovalForm({ link, onRecorded }) {
  const [fields, setFields] = useState(() => newApproval(link));
  const [problems, setProblems] = useState(NO_PROBLEMS);
  const form = useRef(/** @type {HTMLFormElement | null} */ (null));
  const record = useRecordApproval();
  const { order, error: orderError } = useTypedOrder(fields.soNumber);

  // What has to be put right comes first.
  useEffect(() => {
    if (Object.keys(problems).length > 0) {
      /** @type {HTMLElement | null} */
      const first = form.current.querySelector('[aria-invalid="true"]');
      first?.focus();
    }
  }, [problems]);

  /** @param {Partial<import('./approvalForm.js').ApprovalFields>} change */
  const fill = (change) => setFields((current) => ({ ...current, ...change }));

  /** @param {import('react').FormEvent} event */
  function send(event) {
    event.preventDefault();
    const empty = emptyFields(fields);
    setProblems(empty);
    if (Object.keys(empty).length === 0) {
      record.mutate(fields, { onSuccess: onRecorded, onError: (error) => setProblems(refusedFields(error)) });
    }
  }

  /** What every text field has. @param {Exclude<keyof import('./approvalForm.js').ApprovalFields, 'soLine'>} name */
  const text = (name) => ({
    value: fields[name],
    error: problems[name],
    onChange: (/** @type {import('react').ChangeEvent<HTMLInputElement | HTMLTextAreaElement>} */ event) =>
      fill({ [name]: event.currentTarget.value }),
  });

  // What no field can show.
  const refusal = Object.keys(problems).length === 0 ? record.error : null;
  return (
    <form ref={form} onSubmit={send} noValidate>
      <Stack>
        <Text size="sm">Once the customer agrees to another part than the one ordered, what shipped of it can be invoiced.</Text>
        {refusal && <Problem title={refusal.message} />}
        <Group align="flex-start">
          <TextInput
            flex="1 1 9rem"
            label="Sales order"
            description={order?.customer.name ?? 'Such as SO-5011'}
            withAsterisk
            maxLength={40}
            data-autofocus={fields.soNumber === '' || undefined}
            {...text('soNumber')}
            error={problems.soNumber ?? orderError?.message}
            onChange={(event) => fill({ soNumber: event.currentTarget.value, soLine: null })}
          />
          <Select
            flex="3 1 16rem"
            label="Line"
            description={order ? 'The part that was ordered' : 'Fill in the order first'}
            withAsterisk
            disabled={order === undefined}
            data={order && lineChoices(order.lines)}
            value={fields.soLine}
            onChange={(soLine) => fill({ soLine })}
            error={problems.soLine}
          />
        </Group>
        <TextInput
          label="Part that came instead"
          description="As on the supplier’s papers"
          withAsterisk
          maxLength={60}
          {...text('substitutePart')}
        />
        <SimpleGrid cols={{ base: 1, xs: 2 }}>
          <TextInput
            label="Approved by"
            description="A name at the customer"
            withAsterisk
            maxLength={200}
            autoComplete="off"
            data-autofocus={fields.soNumber !== '' || undefined}
            {...text('approvedBy')}
          />
          <TextInput type="date" label="Approved on" description="The day they agreed" withAsterisk {...text('approvedOn')} />
        </SimpleGrid>
        <Textarea
          label="Where to find the approval"
          description="Such as “Email of 11 December”"
          autosize
          minRows={2}
          maxLength={1000}
          {...text('sourceNote')}
        />
        <Group justify="flex-end">
          <Button type="submit" loading={record.isPending}>
            Record approval
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
