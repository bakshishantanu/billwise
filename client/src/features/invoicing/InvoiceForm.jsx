import { Alert, Button, Group, Stack, Text } from '@mantine/core';
import { CircleAlert } from 'lucide-react';
import { useState } from 'react';
import { ChequeAmount } from '../../shared/components/ChequeAmount.jsx';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { Notice } from '../../shared/components/Notice.jsx';
import { changeLine, newDraft, problemWith, totalPaise } from './draft.js';
import { DraftLines } from './DraftLines.jsx';
import { InvoiceCreated } from './InvoiceCreated.jsx';
import { useCreateInvoice } from './useCreateInvoice.js';

/**
 * No answer, or none that says what happened: the invoice may exist. Only the
 * same request with the same key is safe then, so nothing can be changed.
 * @param {import('../../shared/api.js').ApiError | null} error
 */
const mayHaveArrived = (error) => error !== null && (error.status === 0 || error.status >= 500);

/**
 * The draft of an invoice, from the preview to the created invoice.
 * @param {{ preview: import('../../shared/queries.js').InvoicePreview, onClose: () => void }} props
 */
export function InvoiceForm({ preview, onClose }) {
  const [draft, setDraft] = useState(() => newDraft(preview));
  const create = useCreateInvoice();
  const unsure = mayHaveArrived(create.error);
  const problem = problemWith(draft);

  function send() {
    create.mutate(draft, {
      onError: ({ code, details }) => {
        if (code === 'BILLABLE_CHANGED') {
          setDraft(newDraft(details[0]));
        }
      },
    });
  }

  if (create.data) {
    return <InvoiceCreated invoice={create.data} onClose={onClose} />;
  }
  return (
    <Stack>
      <SendProblem error={create.error} unsure={unsure} />
      {draft.lines.length === 0 ? (
        <Nothing title="Nothing is left to invoice on this order." />
      ) : (
        <>
          <InvoiceTo preview={draft.preview} />
          <DraftLines
            draft={draft}
            disabled={create.isPending || unsure}
            onChange={(soLine, change) => setDraft((current) => changeLine(current, soLine, change))}
          />
          <ChequeAmount label="Total of this invoice" paise={totalPaise(draft)} />
          <Group justify="flex-end">
            <Text size="sm" c="var(--bw-warning-text)" role="status">
              {problem}
            </Text>
            <Button onClick={send} loading={create.isPending} disabled={problem !== null}>
              {unsure ? 'Try again' : 'Create invoice'}
            </Button>
          </Group>
        </>
      )}
    </Stack>
  );
}

/** @param {{ error: import('../../shared/api.js').ApiError | null, unsure: boolean }} props */
function SendProblem({ error, unsure }) {
  if (error === null) {
    return null;
  }
  if (error.code === 'BILLABLE_CHANGED') {
    return (
      <Notice kind="warning" title="Figures changed — review again" role="alert">
        {error.message}
      </Notice>
    );
  }
  return (
    <Alert color="red" icon={<CircleAlert aria-hidden />} title={error.message}>
      {unsure && 'The invoice may already exist. Try again to find out: it can’t be created twice.'}
    </Alert>
  );
}

/** @param {{ preview: import('../../shared/queries.js').InvoicePreview }} props */
const InvoiceTo = ({ preview: { customer, customerPo, warnings, allowPartialInvoices } }) => (
  <>
    <Text size="sm">
      To <strong>{customer.name}</strong>
      {customer.billingContact && ` (${customer.billingContact.name}, ${customer.billingContact.email})`}, for their purchase
      order <strong style={{ display: 'inline-block', maxWidth: '100%' }}>{customerPo}</strong>.
    </Text>
    {warnings.map(({ code, explanation }) => (
      <Notice key={code} kind="warning">
        {explanation}
      </Notice>
    ))}
    {!allowPartialInvoices && (
      <Notice>{customer.name} does not accept partial invoices, so every line is invoiced in full.</Notice>
    )}
  </>
);
