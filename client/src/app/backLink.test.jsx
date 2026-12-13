import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { approval, approvalList } from '../test/approvals.js';
import { auditEvent, auditLog } from '../test/audit.js';
import { customer, customerList } from '../test/customers.js';
import { seedExceptions } from '../test/exceptions.js';
import { invoice } from '../test/invoices.js';
import { heldOrder, order } from '../test/order.js';
import { dashboard, orderItem, orderList } from '../test/orders.js';
import { errorAnswer, renderApp } from '../test/renderApp.jsx';
import { spreadsheetCheck } from '../test/spreadsheetCheck.js';

const sahyadri = customer({ code: 'SAHYADRI', name: 'Sahyadri General Hospital' });

/** A small company: SO-5002 is in every list, and its goods are held for a wrong part. */
const replies = {
  'GET /api/audit': { body: auditLog([auditEvent({ entityId: 'INV-1001', after: { soNumber: 'SO-5010', totalPaise: 100 } })]) },
  'GET /api/dashboard': { body: dashboard },
  'GET /api/orders': { body: orderList([orderItem({ soNumber: 'SO-5002' })]) },
  'GET /api/orders/SO-5002': { body: heldOrder() },
  'GET /api/orders/SO-5010': { body: order({ soNumber: 'SO-5010' }) },
  'GET /api/orders/SO-5011': { body: order({ soNumber: 'SO-5011' }) },
  'GET /api/invoices': { body: orderList([invoice]) },
  'GET /api/invoices/INV-1001': { body: invoice },
  'GET /api/customers': { body: customerList([sahyadri]) },
  'GET /api/customers/SAHYADRI': { body: sahyadri },
  'GET /api/exceptions': { body: seedExceptions() },
  'GET /api/spreadsheet-check': { body: spreadsheetCheck },
  'GET /api/substitutions': { body: approvalList([approval({ soNumber: 'SO-5002' })]) },
};

const open = (path, { as = 'billing', ...changes } = {}) => renderApp(path, { as, replies: { ...replies, ...changes } });

const follow = async (name) => userEvent.click(await screen.findByRole('link', { name }));
const back = (name) => screen.findByRole('link', { name: `Back to ${name}` });
const noWayBack = () => expect(screen.queryByRole('link', { name: /^Back to/ })).not.toBeInTheDocument();
const address = ({ router }) => router.state.location.pathname + router.state.location.search;

describe('the way back', () => {
  it.each([
    ['/', 'SO-5002', 'dashboard'],
    ['/my-orders', 'SO-5002', 'my orders', 'sales_rep'],
    ['/substitutions', 'SO-5002', 'substitute approvals', 'purchasing'],
    ['/exceptions?tab=duplicate', 'SO-5002', 'exceptions', 'purchasing'],
    ['/exceptions?tab=unapproved-substitution', 'Record approval of VG-UPS-1K5', 'exceptions', 'purchasing'],
    ['/orders/SO-5002', 'Record approval of MON-24X', 'SO-5002', 'purchasing'],
    ['/orders/SO-5002', 'Sahyadri General Hospital', 'SO-5002'],
    ['/customers', 'Sahyadri General Hospital', 'customers'],
    ['/invoices', 'SO-5010', 'invoices'],
    ['/invoices', 'INV-1001', 'invoices'],
    ['/invoices/INV-1001', 'SO-5010', 'INV-1001'],
    ['/audit?action=invoice.created', 'INV-1001', 'audit log'],
    ['/audit', 'SO-5010', 'audit log'],
    ['/spreadsheet-check', 'dashboard', 'spreadsheet check'],
  ])('from %s by "%s" leads back there', async (path, link, name, as = 'billing') => {
    const app = open(path, { as });
    await follow(link);
    await userEvent.click(within(await screen.findByRole('main')).getByRole('link', { name: `Back to ${name}` }));

    expect(address(app)).toBe(path);
  });

  it('keeps the filters of the list', async () => {
    const app = open('/?status=ON_HOLD&sort=-billable');
    await follow('SO-5002');
    await userEvent.click(await back('dashboard'));

    expect(address(app)).toBe('/?status=ON_HOLD&sort=-billable');
    noWayBack();
  });

  it('goes back step by step over several pages', async () => {
    const app = open('/exceptions?tab=duplicate');
    await follow('SO-5002');
    await follow('Sahyadri General Hospital');
    await userEvent.click(await back('SO-5002'));
    await userEvent.click(await back('exceptions'));

    expect(address(app)).toBe('/exceptions?tab=duplicate');
    noWayBack();
  });

  it('is still there after the form for an approval is closed', async () => {
    open('/orders/SO-5002', { as: 'purchasing' });
    await follow('Record approval of MON-24X');
    const dialog = await screen.findByRole('dialog', { name: 'Record an approval' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(dialog).not.toBeInTheDocument());

    await userEvent.click(await back('SO-5002'));
    expect(await screen.findByRole('heading', { level: 1, name: 'SO-5002' })).toBeInTheDocument();
  });

  it('is there while the page loads', async () => {
    open('/customers', { 'GET /api/customers/SAHYADRI': () => new Promise(() => {}) });
    await follow('Sahyadri General Hospital');

    expect(await screen.findByText('Loading the customer')).toBeInTheDocument();
    expect(await back('customers')).toBeInTheDocument();
  });

  it.each([
    ['/orders/SO-5002', 'dashboard', '/'],
    ['/orders/SO-5002', 'my orders', '/my-orders', 'sales_rep'],
    ['/invoices/INV-1001', 'invoices', '/invoices'],
    ['/customers/SAHYADRI', 'customers', '/customers'],
  ])('from %s, opened by its address, leads to %s', async (path, name, list, as = 'billing') => {
    open(path, { as });
    expect(await back(name)).toHaveAttribute('href', list);
  });

  it('leads out of an address that names nothing', async () => {
    open('/invoices/INV-9999', { 'GET /api/invoices/INV-9999': errorAnswer(404, 'NOT_FOUND', 'No invoice with this number.') });
    expect(await screen.findByRole('heading', { name: 'No invoice with this number.' })).toBeInTheDocument();
    expect(await back('invoices')).toHaveAttribute('href', '/invoices');
  });

  it('is not on a page that was opened from the menu', async () => {
    open('/orders/SO-5002');
    await follow('Invoices');
    expect(await screen.findByRole('heading', { level: 1, name: 'Invoices' })).toBeInTheDocument();
    noWayBack();
  });
});
