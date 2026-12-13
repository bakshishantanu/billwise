import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { auditEvent, auditLog, exceptionHandled, policyChanged } from '../../test/audit.js';
import { errorAnswer, renderApp } from '../../test/renderApp.jsx';

const invoiced = auditEvent();
const policy = { ...policyChanged({ paymentTermsDays: 30 }), id: 'a2', actor: { id: 'u9', name: 'Vikram Rao' } };
const handled = { ...exceptionHandled('cancelled-but-shipped', 'SO-5004:2'), id: 'a3' };

/** @param {string} [path] @param {import('../../test/renderApp.jsx').Reply} [reply] */
function open(path = '/audit', reply = { body: auditLog([invoiced, policy, handled]) }) {
  const app = renderApp(path, { as: 'billing', replies: { 'GET /api/audit': reply } });
  return {
    ...app,
    asked: () => app.fetchMock.mock.calls.map(([url]) => url).filter((url) => url.startsWith('/api/audit')),
    address: () => app.router.state.location.pathname + app.router.state.location.search,
  };
}

const filter = () => screen.findByRole('combobox', { name: 'Kind of change' });
// The list opens with a transition, which never ends here, so it still counts as hidden.
const choose = async (name) => {
  await userEvent.click(await filter());
  await userEvent.click(await screen.findByText(name, { selector: '[role=option] *' }));
};

describe('the audit log', () => {
  it('says when, who and what changed, in the order of the server', async () => {
    open();

    const table = await screen.findByRole('table');
    await within(table).findByText('Vikram Rao');
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['When', 'Who', 'What changed']);
    const [, first, second, third] = within(table).getAllByRole('row');
    expect(first).toHaveTextContent(/12 Dec 2026, 2:30 pm\s*Neha Kulkarni\s*Created invoice INV-1003 for SO-5001, ₹11,77,200\.00$/);
    expect(second).toHaveTextContent(/Vikram Rao.*DECCAN: payment terms 45 → 30 days$/);
    expect(third).toHaveTextContent(/SO-5004, line 2 as handled \(Cancelled but shipped\): Vega collects them on Monday\.$/);
  });

  it('leads to the invoice, the order and the customer', async () => {
    open();

    expect(await screen.findByRole('link', { name: 'INV-1003' })).toHaveAttribute('href', '/invoices/INV-1003');
    expect(screen.getByRole('link', { name: 'SO-5001' })).toHaveAttribute('href', '/orders/SO-5001');
    expect(screen.getByRole('link', { name: 'DECCAN' })).toHaveAttribute('href', '/customers/DECCAN');
  });

  it('shows one kind of change, named in the address, from page 1', async () => {
    const { asked, address } = open('/audit?page=2', { body: auditLog([invoiced], { page: 2, total: 21 }) });
    await screen.findByRole('link', { name: 'INV-1003' });
    expect(asked()).toEqual(['/api/audit?page=2']);

    await choose('Invoices created');

    await waitFor(() => expect(asked().at(-1)).toBe('/api/audit?page=1&action=invoice.created'));
    expect(address()).toBe('/audit?action=invoice.created');
    expect(await filter()).toHaveValue('Invoices created');

    await choose('All changes');
    await waitFor(() => expect(address()).toBe('/audit'));
  });

  it('keeps the filter on the next page', async () => {
    const { asked, address } = open('/audit?action=invoice.created', { body: auditLog([invoiced], { total: 21 }) });

    await userEvent.click(await screen.findByRole('button', { name: 'Page 2' }));

    await waitFor(() => expect(asked().at(-1)).toBe('/api/audit?page=2&action=invoice.created'));
    expect(address()).toBe('/audit?action=invoice.created&page=2');
  });

  it('keeps the filter on the way from a page that does not exist to the first one', async () => {
    const { address } = open('/audit?action=invoice.created&page=9', { body: auditLog([], { page: 9, total: 21 }) });

    await userEvent.click(await screen.findByRole('button', { name: 'Show the first page' }));

    expect(address()).toBe('/audit?action=invoice.created');
  });

  it('can filter by every kind of change', async () => {
    open();
    await userEvent.click(await filter());

    const options = await screen.findAllByRole('option', { hidden: true });
    expect(options.map((option) => option.textContent)).toEqual([
      'All changes',
      'Invoices created',
      'Substitutes approved',
      'Approvals revoked',
      'Exceptions handled',
      'Billing policies changed',
      'Files imported',
    ]);
  });

  it('says when nothing has been changed yet', async () => {
    open('/audit', { body: auditLog([]) });

    expect(await screen.findByRole('heading', { name: 'Nothing has been changed yet' })).toBeInTheDocument();
  });

  it('says when the filter finds nothing, and leads back to everything', async () => {
    const { address } = open('/audit?action=import.completed', (_init, url) => ({
      body: auditLog(url.includes('action=') ? [] : [invoiced]),
    }));

    expect(await screen.findByRole('heading', { name: 'No changes of this kind yet' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show all changes' }));
    expect(await screen.findByRole('link', { name: 'INV-1003' })).toBeInTheDocument();
    expect(address()).toBe('/audit');
  });

  it('offers to try again when it could not be loaded', async () => {
    const answers = [errorAnswer(422, 'VALIDATION_FAILED', 'The request is not valid.'), { body: auditLog([invoiced]) }];
    open('/audit', () => answers.shift());

    expect(await screen.findByText('The request is not valid.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: 'INV-1003' })).toBeInTheDocument();
  });

  it('asks again each time the page is opened', async () => {
    const answers = [auditLog([]), auditLog([invoiced])];
    const { router } = open('/audit', () => ({ body: answers.shift() ?? auditLog([invoiced]) }));
    await screen.findByRole('heading', { name: 'Nothing has been changed yet' });

    await router.navigate('/no-such-page');
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Audit log' })).not.toBeInTheDocument());
    await router.navigate('/audit');

    expect(await screen.findByRole('link', { name: 'INV-1003' })).toBeInTheDocument();
  });

  it.each(['purchasing', 'sales_rep'])('is not for %s', async (role) => {
    renderApp('/audit', { as: role });

    expect(await screen.findByRole('heading', { name: 'You can’t open this page' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Audit log' })).not.toBeInTheDocument();
  });
});
