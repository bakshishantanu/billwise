import { Button, Checkbox, Group, NumberInput, Stack } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { Outcome } from '../../shared/components/Outcome.jsx';
import { Problem } from '../../shared/components/Problem.jsx';
import { problemWithDays, useSavePolicy } from './useSavePolicy.js';

/** @type {import('./useSavePolicy.js').PolicyEdits} */
const NO_EDITS = {};

/**
 * Whether the customer takes partial invoices, and when payment is due. What
 * nobody touched here follows the stored policy.
 * @param {{ code: string, policy: import('./useSavePolicy.js').BillingPolicy }} props
 */
export function PolicyForm({ code, policy }) {
  const [edits, setEdits] = useState(NO_EDITS);
  const days = useRef(/** @type {HTMLInputElement | null} */ (null));
  const save = useSavePolicy(code, policy);
  const wrongDays = problemWithDays(save.error);
  const filled = { ...policy, ...edits };

  // What has to be put right comes first.
  useEffect(() => {
    if (wrongDays) {
      days.current.focus();
    }
  }, [save.error, wrongDays]);

  /** @param {import('./useSavePolicy.js').PolicyEdits} change */
  const fill = (change) => setEdits((current) => ({ ...current, ...change }));

  /** @param {import('react').FormEvent} event */
  function send(event) {
    event.preventDefault();
    save.mutate(edits);
  }

  return (
    <form onSubmit={send} noValidate>
      <Stack>
        {save.error && !wrongDays && <Problem title={save.error.message} />}
        <Checkbox
          label="Accepts partial invoices"
          description="Without partial invoices, nothing on an order can be invoiced until every active line has shipped."
          checked={filled.allowPartialInvoices}
          onChange={(event) => fill({ allowPartialInvoices: event.currentTarget.checked })}
        />
        {/* Nothing typed is corrected in silence: the server says what it doesn't take. */}
        <NumberInput
          ref={days}
          label="Payment terms (days)"
          description="How long after the invoice payment is due"
          w="16rem"
          min={0}
          max={365}
          clampBehavior="none"
          value={filled.paymentTermsDays}
          onChange={(paymentTermsDays) => fill({ paymentTermsDays })}
          error={wrongDays}
        />
        <Group>
          <Button type="submit" loading={save.isPending}>
            Save
          </Button>
        </Group>
        {/* Only while the form still says what was saved. */}
        {save.isSuccess && save.variables === edits && <Outcome key={save.submittedAt} text="The billing policy is saved." />}
      </Stack>
    </form>
  );
}
