import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { order, preview } from '../../test/order.js';
import { errorAnswer, renderApp } from '../../test/renderApp.jsx';

const created = { status: 201, body: { ...preview(), invoiceNumber: 'INV-1003', invoiceDate: '2026-12-12' } };

/**
 * Opens the invoice window of SO-5002. Each create takes the next answer.
 * @param {{ shown?: unknown, answers?: Array<unknown | Error> }} options
 */
async function openWindow({ shown = { body: preview() }, answers = [created] } = {}) {
  const queue = [...answers];
  const { fetchMock } = renderApp('/orders/SO-5002', {
    as: 'billing',
    replies: {
      'GET /api/orders/SO-5002': { body: order() },
      'GET /api/orders/SO-5002/invoice-preview': shown,
      'POST /api/invoices': () => {
        const answer = queue.shift();
        if (answer instanceof Error) {
          throw answer;
        }
        return answer;
      },
    },
  });
  await userEvent.click(await screen.findByRole('button', { name: 'Create invoice' }));
  const dialog = await screen.findByRole('dialog', { name: /invoice/i });
  const requests = () =>
    fetchMock.mock.calls.flatMap(([url, { method, headers, body }]) =>
      method === 'POST' && url === '/api/invoices' ? [{ key: headers['Idempotency-Key'], body: JSON.parse(body) }] : [],
    );
  return { dialog, requests, fetchMock, confirm: () => userEvent.click(within(dialog).getByRole('button', { name: /^(Create invoice|Try again)$/ })) };
}

describe('create invoice window', () => {
  it('shows what will be invoiced, with notes, customer PO and contact', async () => {
    const { dialog } = await openWindow();

    expect(await within(dialog).findByText('ordered PH-MTR, shipped approved substitute PH-MTR-B')).toBeInTheDocument();
    expect(dialog).toHaveTextContent('SGH-IT-4471');
    expect(dialog).toHaveTextContent('ap@sahyadrihospital.example');
    expect(dialog).toHaveTextContent('₹2,56,000.00');
  });

  it('sends lowered quantities and leaves out unticked lines', async () => {
    const { dialog, requests, confirm } = await openWindow();
    const qty = await within(dialog).findByRole('textbox', { name: 'Quantity of line 1, MON-24' });
    await userEvent.clear(qty);
    expect(within(dialog).getByRole('button', { name: 'Create invoice' })).toBeDisabled();
    expect(dialog).toHaveTextContent('Line 1 needs a whole quantity from 1 to 12.');
    await userEvent.type(qty, '5');
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Invoice line 2, PH-MTR' }));
    expect(dialog).toHaveTextContent('₹68,750.00');
    await confirm();

    expect(await within(dialog).findByText(/INV-1003/)).toBeInTheDocument();
    expect(requests()).toEqual([
      { key: expect.stringMatching(/^[0-9a-f-]{36}$/), body: { soNumber: 'SO-5002', lines: [{ soLine: 1, qty: 5 }] } },
    ]);
  });

  it('takes the keyboard to the invoice that was created', async () => {
    const { dialog, confirm } = await openWindow();
    await within(dialog).findByRole('textbox', { name: /line 1/ });
    await confirm();

    expect(await within(dialog).findByRole('group', { name: 'Invoice INV-1003 is created' })).toHaveFocus();
  });

  it('cannot be raised above what can be invoiced', async () => {
    const { dialog } = await openWindow();
    const qty = await within(dialog).findByRole('textbox', { name: 'Quantity of line 1, MON-24' });
    await userEvent.type(qty, '9');
    expect(qty).toHaveValue('12');
  });

  it('locks the quantities when the customer wants whole invoices, and says so', async () => {
    const { dialog } = await openWindow({ shown: { body: preview({ allowPartialInvoices: false }) } });

    expect(await within(dialog).findByText(/does not accept partial invoices/i)).toBeInTheDocument();
    expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('tries again with the same key after a lost connection, with nothing changed in between', async () => {
    const { dialog, requests, confirm } = await openWindow({ answers: [new TypeError('offline'), created] });
    await within(dialog).findByRole('textbox', { name: /line 1/ });
    await confirm();
    expect(await within(dialog).findByText(/can’t be created twice/i)).toBeInTheDocument();
    expect(within(dialog).getByRole('textbox', { name: /line 1/ })).toBeDisabled();
    await confirm();

    expect(await within(dialog).findByText(/INV-1003/)).toBeInTheDocument();
    const [first, second] = requests();
    expect(second).toEqual(first);
  });

  it('shows the new figures with a new key when they changed', async () => {
    const [line] = preview().lines;
    const fresh = preview({ lines: [{ ...line, qty: 4, amountPaise: 5_500_000 }], totalPaise: 5_500_000 });
    const { dialog, requests, confirm } = await openWindow({
      answers: [errorAnswer(409, 'BILLABLE_CHANGED', 'What can be invoiced has changed.', [fresh]), created],
    });
    await within(dialog).findByRole('textbox', { name: /line 1/ });
    await confirm();

    expect(await within(dialog).findByText('Figures changed — review again')).toBeInTheDocument();
    expect(dialog).toHaveTextContent('₹55,000.00');
    await confirm();
    await waitFor(() => expect(requests()).toHaveLength(2));
    const [first, second] = requests();
    expect(second.key).not.toBe(first.key);
    expect(second.body.lines).toEqual([{ soLine: 1, qty: 4 }]);
  });

  it('says when nothing is left to invoice', async () => {
    const { dialog, confirm } = await openWindow({
      answers: [errorAnswer(409, 'BILLABLE_CHANGED', 'Changed.', [preview({ lines: [], totalPaise: 0 })])],
    });
    await within(dialog).findByRole('textbox', { name: /line 1/ });
    await confirm();

    expect(await within(dialog).findByText('Nothing is left to invoice on this order.')).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Create invoice' })).not.toBeInTheDocument();
  });

  it('warns when nobody is known to send the invoice to', async () => {
    const warnings = [{ code: 'MISSING_BILLING_CONTACT', explanation: 'No billing contact on file.' }];
    const { dialog } = await openWindow({
      shown: { body: preview({ warnings, customer: { ...preview().customer, billingContact: null } }) },
    });
    expect(await within(dialog).findByText('No billing contact on file.')).toBeInTheDocument();
  });

  it('reads the preview and the order again each time they may have changed', async () => {
    const { dialog, fetchMock, confirm } = await openWindow();
    const count = (path) => fetchMock.mock.calls.filter(([url]) => url === path).length;
    await within(dialog).findByRole('textbox', { name: /line 1/ });
    await confirm();
    await within(dialog).findByText(/INV-1003/);
    await waitFor(() => expect(count('/api/orders/SO-5002')).toBe(2));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await userEvent.click(screen.getByRole('button', { name: 'Create invoice' }));
    await waitFor(() => expect(count('/api/orders/SO-5002/invoice-preview')).toBe(2));
  });
});
