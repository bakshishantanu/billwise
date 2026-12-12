import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { approval, approvalList } from '../../test/approvals.js';
import { order, orderLine } from '../../test/order.js';
import { errorAnswer, renderApp } from '../../test/renderApp.jsx';

const ups = order({
  soNumber: 'SO-5011',
  customer: { ...order().customer, name: 'Western Ghats Research' },
  lines: [orderLine({ soLine: 1, part: 'UPS-1K', description: 'UPS, 1 kVA' })],
});
const upsApproval = approval({ id: '65f000000000000000000002', soNumber: 'SO-5011', orderedPart: 'UPS-1K', substitutePart: 'UPS-1K5' });

const LINK = '/substitutions?order=SO-5011&line=1&part=VG-UPS-1K5';

/** @param {string} path @param {Record<string, import('../../test/renderApp.jsx').Reply>} [replies] */
function open(path, replies = {}) {
  const app = renderApp(path, {
    as: 'purchasing',
    replies: {
      'GET /api/substitutions': { body: approvalList([approval()]) },
      'GET /api/orders/SO-5011': { body: ups },
      ...replies,
    },
  });
  const sent = (url) =>
    app.fetchMock.mock.calls.filter(([to, { method }]) => method === 'POST' && to === url).map(([, { body }]) => body && JSON.parse(body));
  return { ...app, sent };
}

const recordWindow = () => screen.findByRole('dialog', { name: 'Record an approval' });

async function fillIn(dialog) {
  await userEvent.type(within(dialog).getByLabelText(/Approved by/), 'Meera Joshi');
  await userEvent.type(within(dialog).getByLabelText(/Approved on/), '2026-12-11');
}

describe('substitute approvals', () => {
  it('lists who agreed to which part, and who wrote it down', async () => {
    open('/substitutions', {
      'GET /api/substitutions': { body: approvalList([approval(), approval({ id: '2', soNumber: 'SO-5009', active: false })]) },
    });

    const row = await screen.findByRole('row', { name: /SO-5003/ });
    expect(row).toHaveTextContent(/line 1.*PH-MTR.*PH-MTR-B.*Prakash Naik.*Phone call.*24 Nov 2026.*Neha Kulkarni.*Approved/);
    expect(within(row).getByRole('link', { name: 'SO-5003' })).toHaveAttribute('href', '/orders/SO-5003');
    const revoked = screen.getByRole('row', { name: /SO-5009/ });
    expect(revoked).toHaveTextContent('Revoked');
    expect(within(revoked).queryByRole('button')).not.toBeInTheDocument();
  });

  it('says when nothing is approved yet', async () => {
    open('/substitutions', { 'GET /api/substitutions': { body: approvalList([]) } });
    expect(await screen.findByRole('heading', { name: 'No approvals yet' })).toBeInTheDocument();
  });

  it('opens the form by a link, with the order, line and part filled in', async () => {
    open(LINK);
    const dialog = await recordWindow();

    expect(within(dialog).getByLabelText(/Sales order/)).toHaveValue('SO-5011');
    expect(await within(dialog).findByText('Western Ghats Research')).toBeInTheDocument();
    await waitFor(() => expect(within(dialog).getByRole('combobox', { name: /Line/ })).toHaveValue('1, UPS-1K, UPS, 1 kVA'));
    expect(within(dialog).getByLabelText(/Part that came/)).toHaveValue('VG-UPS-1K5');
  });

  it('records an approval and says so', async () => {
    const { sent, router } = open(LINK, { 'POST /api/substitutions': { status: 201, body: upsApproval } });
    const dialog = await recordWindow();
    await within(dialog).findByText('Western Ghats Research');
    await fillIn(dialog);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Record approval' }));

    const done = await screen.findByRole('status', { name: /is approved/ });
    expect(done).toHaveTextContent('UPS-1K5 is approved for SO-5011, line 1.');
    expect(within(done).getByRole('link', { name: 'Open SO-5011' })).toHaveAttribute('href', '/orders/SO-5011');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(done).toHaveFocus();
    expect(router.state.location.search).toBe('');
    expect(sent('/api/substitutions')).toEqual([
      {
        soNumber: 'SO-5011',
        soLine: 1,
        substitutePart: 'VG-UPS-1K5',
        approvedBy: 'Meera Joshi',
        approvedOn: '2026-12-11',
        sourceNote: '',
      },
    ]);
  });

  it('sends nothing while a field is empty, and goes to the first one', async () => {
    const { sent } = open('/substitutions');
    await userEvent.click(await screen.findByRole('button', { name: 'Record approval' }));
    const dialog = await recordWindow();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Record approval' }));

    const order = within(dialog).getByLabelText(/Sales order/);
    expect(order).toBeInvalid();
    expect(order).toHaveFocus();
    expect(dialog).toHaveTextContent('Who at the customer agreed?');
    expect(sent('/api/substitutions')).toEqual([]);
  });

  it('says under the field that there is no such order', async () => {
    open('/substitutions?order=SO-9999', {
      'GET /api/orders/SO-9999': errorAnswer(404, 'NOT_FOUND', 'No sales order with this number.'),
    });
    const dialog = await recordWindow();
    expect(await within(dialog).findByText('No sales order with this number.')).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Sales order/)).toBeInvalid();
  });

  it("shows the server's reason where it belongs, and keeps what was typed", async () => {
    const answers = [
      errorAnswer(422, 'VALIDATION_FAILED', 'Invalid.', [{ path: 'body.approvedOn', message: 'The approval date is in the future.' }]),
      errorAnswer(409, 'ALREADY_APPROVED', 'UPS-1K5 is already approved for SO-5011 line 1.'),
    ];
    open(LINK, { 'POST /api/substitutions': () => answers.shift() });
    const dialog = await recordWindow();
    await within(dialog).findByText('Western Ghats Research');
    await fillIn(dialog);
    const send = within(dialog).getByRole('button', { name: 'Record approval' });
    await userEvent.click(send);

    expect(await within(dialog).findByText('The approval date is in the future.')).toBeInTheDocument();
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
    await waitFor(() => expect(within(dialog).getByLabelText(/Approved on/)).toHaveFocus());
    await userEvent.click(send);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('UPS-1K5 is already approved for SO-5011 line 1.');
    expect(within(dialog).getByLabelText(/Approved by/)).toHaveValue('Meera Joshi');
  });

  it('asks before it revokes, then says what is revoked', async () => {
    let active = true;
    const { sent } = open('/substitutions', {
      'GET /api/substitutions': () => ({ body: approvalList([approval({ active })]) }),
      'POST /api/substitutions/65f000000000000000000001/revoke': () => {
        active = false;
        return { body: approval({ active }) };
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Revoke PH-MTR-B on SO-5003, line 1' }));
    const dialog = await screen.findByRole('dialog', { name: 'Revoke this approval?' });
    expect(dialog).toHaveTextContent('PH-MTR-B for SO-5003, line 1');
    expect(sent('/api/substitutions/65f000000000000000000001/revoke')).toHaveLength(0);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Revoke approval' }));

    const done = await screen.findByRole('status', { name: /is revoked/ });
    expect(done).toHaveTextContent('The approval of PH-MTR-B for SO-5003, line 1 is revoked.');
    expect(await screen.findByRole('row', { name: /Revoked/ })).toBeInTheDocument();
  });

  it('says why an approval can no longer be revoked', async () => {
    open('/substitutions', {
      'POST /api/substitutions/65f000000000000000000001/revoke': errorAnswer(
        409,
        'SUBSTITUTE_INVOICED',
        "PH-MTR-B on SO-5003 line 1 is already invoiced, so its approval can't be revoked.",
      ),
    });
    await userEvent.click(await screen.findByRole('button', { name: /^Revoke PH-MTR-B/ }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Revoke approval' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('is already invoiced');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Keep it' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('is not for sales reps', async () => {
    renderApp('/substitutions', { as: 'sales_rep' });
    expect(await screen.findByRole('heading', { name: 'You can’t open this page' })).toBeInTheDocument();
  });
});
