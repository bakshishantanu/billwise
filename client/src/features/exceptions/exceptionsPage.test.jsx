import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  cancelledButShipped,
  duplicate,
  exceptionList,
  overShipment,
  seedExceptions,
  unmatchedShipment,
} from '../../test/exceptions.js';
import { errorAnswer, renderApp } from '../../test/renderApp.jsx';

const HANDLE = 'POST /api/exceptions/cancelled-but-shipped/SO-5004%3A2/handle';

/** @param {Record<string, import('../../test/renderApp.jsx').Reply>} [replies] @param {string} [path] */
function open(replies = {}, path = '/exceptions') {
  const app = renderApp(path, { as: 'purchasing', replies: { 'GET /api/exceptions': { body: seedExceptions() }, ...replies } });
  const sent = (url) =>
    app.fetchMock.mock.calls.filter(([to, { method }]) => method === 'POST' && to === url).map(([, { body }]) => JSON.parse(body));
  return { ...app, sent };
}

const tab = (name) => screen.findByRole('tab', { name });

describe('the exceptions page', () => {
  it('has one tab per queue, each with its count, and the Handled tab', async () => {
    open();

    expect(await tab(/^Cancelled but shipped\s*1$/)).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /^Unapproved substitutes\s*1$/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^Unmatched shipments\s*0$/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^Over-shipments\s*0$/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^Duplicates\s*1$/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^Outstanding PO lines\s*2$/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^Handled\s*0$/ })).toBeInTheDocument();
  });

  it('shows the cancelled line that was shipped, and who must take it back', async () => {
    open();

    const row = await screen.findByRole('row', { name: /SO-5004/ });
    expect(row).toHaveTextContent(/line 2.*LBL-PRN.*Label printer.*2 EA.*Vega Scientific.*PO-7005/);
    expect(within(row).getByRole('link', { name: 'SO-5004' })).toHaveAttribute('href', '/orders/SO-5004');
  });

  it('links an unapproved substitute to the approval form, filled in', async () => {
    open();

    await userEvent.click(await tab(/Unapproved substitutes/));

    const row = await screen.findByRole('row', { name: /SO-5011/ });
    expect(row).toHaveTextContent(/UPS-1K.*VG-UPS-1K5.*4 EA/);
    expect(within(row).getByRole('link', { name: /Record approval/ })).toHaveAttribute(
      'href',
      '/substitutions?order=SO-5011&line=1&part=VG-UPS-1K5',
    );
  });

  it('opens a tab by the address, and groups the outstanding PO lines by supplier', async () => {
    open({}, '/exceptions?tab=outstanding-po-line');

    expect(await tab(/Outstanding PO lines/)).toHaveAttribute('aria-selected', 'true');
    await screen.findByRole('row', { name: /PO-7002/ });
    const panel = screen.getByRole('tabpanel');
    const rows = within(panel).getAllByRole('row').slice(1);
    expect(rows.map((row) => row.textContent)).toEqual([
      'Aravali Distribution',
      expect.stringContaining('PO-7003'),
      'Vega Scientific',
      expect.stringContaining('PO-7002'),
    ]);
    expect(within(panel).getByRole('row', { name: /PO-7002/ })).toHaveTextContent(/line 1.*SO-5001.*DCK-USBC.*6 EA.*0 EA.*6 EA/);
  });

  it('shows rows that match no PO line, over-shipments and duplicates', async () => {
    open({
      'GET /api/exceptions': {
        body: exceptionList({ queues: { 'unmatched-shipment': [unmatchedShipment()], 'over-shipment': [overShipment()], duplicate: [duplicate()] } }),
      },
    });

    await userEvent.click(await tab(/Unmatched shipments/));
    expect(await screen.findByRole('row', { name: /aravali_2026-12-11\.csv/ })).toHaveTextContent(/row 2.*Aravali Distribution.*PO-7999.*line 1.*LBL-PRN.*1 EA/);

    await userEvent.click(screen.getByRole('tab', { name: /Over-shipments/ }));
    expect(await screen.findByRole('row', { name: /SO-5002/ })).toHaveTextContent(/line 2.*UPS-1K.*10 EA.*12 EA.*2 EA/);

    await userEvent.click(screen.getByRole('tab', { name: /Duplicates/ }));
    expect(await screen.findByRole('row', { name: /aravali_2026-12-04\.csv/ })).toHaveTextContent(
      /row 3.*aravali_2026-12-01\.csv.*row 2.*SO-5002.*MON-24.*12 EA.*AD4410287/,
    );
  });

  it('says when a queue is empty', async () => {
    open();

    await userEvent.click(await tab(/Over-shipments/));

    expect(await screen.findByRole('heading', { name: 'No over-shipments' })).toBeInTheDocument();
  });

  it('says what went wrong when the list cannot be loaded, and tries again', async () => {
    // The app asks once more by itself after a server error.
    const failed = errorAnswer(500, 'INTERNAL', 'Something went wrong on our side.');
    const answers = [failed, failed, { body: seedExceptions() }];
    open({ 'GET /api/exceptions': () => answers.shift() });

    expect(await screen.findByText('Something went wrong on our side.', {}, { timeout: 3000 })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await tab(/^Cancelled but shipped\s*1$/)).toBeInTheDocument();
  });

  it('marks an item handled with a note, and then lists it as handled', async () => {
    const handled = {
      kind: 'cancelled-but-shipped',
      refId: 'SO-5004:2',
      note: 'Vega collects them on Monday.',
      handledBy: { id: 'u2', name: 'Farhan Shaikh' },
      handledAt: '2026-12-12T09:00:00.000Z',
      item: cancelledButShipped(),
    };
    const lists = [seedExceptions(), exceptionList({ handled: [handled] })];
    const { sent } = open({
      'GET /api/exceptions': () => ({ body: lists.length > 1 ? lists.shift() : lists[0] }),
      [HANDLE]: { status: 201, body: handled },
    });

    const row = await screen.findByRole('row', { name: /SO-5004/ });
    await userEvent.click(within(row).getByRole('button', { name: /Mark handled/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Mark as handled' });
    expect(dialog).toHaveTextContent('SO-5004, line 2');
    await userEvent.type(within(dialog).getByLabelText(/What was done/), 'Vega collects them on Monday.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark handled' }));

    expect(await screen.findByRole('status')).toHaveTextContent('SO-5004, line 2 is marked handled.');
    expect(sent('/api/exceptions/cancelled-but-shipped/SO-5004%3A2/handle')).toEqual([{ note: 'Vega collects them on Monday.' }]);
    await userEvent.click(await tab(/^Handled\s*1$/));
    expect(await screen.findByRole('row', { name: /Vega collects them/ })).toHaveTextContent(
      /Cancelled but shipped.*SO-5004, line 2.*Vega collects them on Monday\..*Farhan Shaikh.*12 Dec 2026, 2:30 pm/,
    );
  });

  it('needs a note before it sends anything', async () => {
    const { sent } = open();

    const row = await screen.findByRole('row', { name: /SO-5004/ });
    await userEvent.click(within(row).getByRole('button', { name: /Mark handled/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Mark as handled' });
    await userEvent.type(within(dialog).getByLabelText(/What was done/), '   ');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark handled' }));

    expect(await within(dialog).findByText('Say what was done.')).toBeInTheDocument();
    expect(sent('/api/exceptions/cancelled-but-shipped/SO-5004%3A2/handle')).toEqual([]);
  });

  it('says why the server refused', async () => {
    open({ [HANDLE]: errorAnswer(409, 'ALREADY_HANDLED', 'SO-5004:2 is already handled.') });

    const row = await screen.findByRole('row', { name: /SO-5004/ });
    await userEvent.click(within(row).getByRole('button', { name: /Mark handled/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Mark as handled' });
    await userEvent.type(within(dialog).getByLabelText(/What was done/), 'Done.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark handled' }));

    expect(await within(dialog).findByText('SO-5004:2 is already handled.')).toBeInTheDocument();
  });

  it('keeps a handled item whose problem has gone', async () => {
    const gone = { kind: 'duplicate', refId: 'x', note: 'Checked.', handledBy: { id: 'u2', name: 'Farhan Shaikh' }, handledAt: '2026-12-12T09:00:00.000Z', item: null };
    open({ 'GET /api/exceptions': { body: exceptionList({ handled: [gone] }) } });

    await userEvent.click(await tab(/^Handled\s*1$/));

    expect(await screen.findByRole('row', { name: /Checked/ })).toHaveTextContent(/Duplicates.*No longer in a queue.*Checked\./);
  });

  it('is not open to a sales rep', async () => {
    const { fetchMock } = renderApp('/exceptions', { as: 'sales_rep' });

    expect(await screen.findByRole('heading', { name: 'You can’t open this page' })).toBeInTheDocument();
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain('/api/exceptions');
  });
});
