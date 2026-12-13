import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { heldOrder, order, orderLine } from '../../test/order.js';
import { errorAnswer, renderApp } from '../../test/renderApp.jsx';

const open = (answer, as = 'billing') =>
  renderApp('/orders/SO-5002', { as, replies: { 'GET /api/orders/SO-5002': { body: answer } } });

describe('order page', () => {
  it('shows who the order is for and what can be invoiced', async () => {
    open(order());

    expect(await screen.findByRole('heading', { level: 1, name: 'SO-5002' })).toBeInTheDocument();
    const facts = screen.getByRole('region', { name: 'About this order' });
    expect(screen.getByRole('banner')).toHaveTextContent('Sahyadri General Hospital');
    for (const text of ['SGH-IT-4471', 'Kavya Iyer', 'Anil Kale', 'Accepted', '30 days']) {
      expect(facts).toHaveTextContent(text);
    }
    expect(screen.getByText('Rupees one lakh sixty-five thousand only')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create invoice' })).toBeEnabled();
  });

  it('opens a line to its purchase order and shipments, with an ignored resend in plain sight', async () => {
    open(order());
    const line = await screen.findByRole('button', { name: /MON-24/ });
    expect(line).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(line);

    const trace = screen.getByRole('region', { name: 'Where line 1 comes from' });
    expect(line).toHaveAttribute('aria-expanded', 'true');
    expect(trace).toHaveTextContent('PO-7003, line 10');
    expect(trace).toHaveTextContent('Aravali Distribution');
    const resend = within(trace).getByRole('row', { name: /ARV-30491/ });
    expect(resend).toHaveTextContent('aravali_2026-12-04.csv, row 3');
    expect(resend).toHaveTextContent('Duplicate, ignored');
    expect(resend).toHaveTextContent('Repeats row 4 of aravali_2026-12-01.csv');
    expect(within(trace).getByRole('row', { name: /ARV-30415 BlueDart/ })).toHaveTextContent('Counted');
    expect(trace).toHaveTextContent('Not invoiced yet');
  });

  it('says why goods are held, what they are worth and who acts next', async () => {
    open(heldOrder());

    expect(await screen.findByText('No substitution approval is on record.')).toBeInTheDocument();
    const hold = screen.getByRole('group', { name: 'Held: wrong part shipped' });
    expect(hold).toHaveTextContent('12 EA');
    expect(hold).toHaveTextContent('₹1,65,000.00');
    expect(hold).toHaveTextContent('Next to act: Purchasing');
  });

  it('leads from a wrong part to the form that approves it', async () => {
    open(heldOrder(), 'purchasing');
    expect(await screen.findByRole('link', { name: 'Record approval of MON-24X' })).toHaveAttribute(
      'href',
      '/substitutions?order=SO-5002&line=1&part=MON-24X',
    );
  });

  it('keeps that link from a sales rep, who may not approve', async () => {
    open(heldOrder(), 'sales_rep');
    await screen.findByRole('group', { name: 'Held: wrong part shipped' });
    expect(screen.queryByRole('link', { name: /Record approval/ })).not.toBeInTheDocument();
  });

  it('does not invent a value for goods whose unit is unknown', async () => {
    const [line] = heldOrder().lines;
    open({ ...heldOrder(), lines: [{ ...line, holds: [{ ...line.holds[0], code: 'UNKNOWN_UOM', amountPaise: null }] }] });

    expect(await screen.findByRole('group', { name: 'Held: unit not recognised' })).toHaveTextContent('value not known');
  });

  it('keeps the invoice button in reach when nothing can be invoiced, and says why', async () => {
    const { fetchMock } = open(heldOrder());
    const button = await screen.findByRole('button', { name: 'Create invoice' });

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAccessibleDescription('What has shipped is held back: wrong part shipped.');
    await userEvent.tab();
    button.focus();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('What has shipped is held back');
    await userEvent.click(button);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => url.includes('invoice-preview'))).toBe(false);
  });

  it('has no invoice button for a sales rep', async () => {
    open(order(), 'sales_rep');
    expect(await screen.findByRole('heading', { name: 'SO-5002' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create invoice' })).not.toBeInTheDocument();
  });

  it('shows the warnings and the invoices of the order', async () => {
    const base = orderLine();
    open(
      order({
        warnings: [{ code: 'MISSING_BILLING_CONTACT', explanation: 'Find out who should receive the invoice.' }],
        customer: { ...order().customer, billingContact: null },
        lines: [
          {
            ...base,
            trace: {
              ...base.trace,
              invoiceLines: [{ invoiceNumber: 'INV-1001', invoiceDate: '2026-12-02', qty: 4, amountPaise: 5_500_000, note: '' }],
            },
          },
        ],
      }),
    );
    expect(await screen.findByText('Find out who should receive the invoice.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /MON-24/ }));
    expect(screen.getByRole('row', { name: /INV-1001/ })).toHaveTextContent(/2 Dec 2026.*₹55,000\.00/);
  });

  it('leads to the customer, for those who may open that page', async () => {
    open(order(), 'billing');
    expect(await screen.findByRole('link', { name: 'Sahyadri General Hospital' })).toHaveAttribute('href', '/customers/SAHYADRI');
  });

  it.each(['purchasing', 'sales_rep'])('only names the customer to %s', async (role) => {
    open(order(), role);
    expect(await screen.findByText('Sahyadri General Hospital')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Sahyadri General Hospital' })).not.toBeInTheDocument();
  });

  it("says in the server's words that there is no such order", async () => {
    renderApp('/orders/SO-9999', {
      as: 'sales_rep',
      replies: { 'GET /api/orders/SO-9999': errorAnswer(404, 'NOT_FOUND', 'No sales order with this number.') },
    });
    expect(await screen.findByRole('heading', { name: 'No sales order with this number.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See all orders' })).toHaveAttribute('href', '/');
  });
});
