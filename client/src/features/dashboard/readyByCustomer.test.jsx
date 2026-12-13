import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { dashboard, dashboardReplies, orderList } from '../../test/orders.js';
import { errorAnswer, renderApp } from '../../test/renderApp.jsx';

const BHIMA = { code: 'BHIMA', name: 'Bhima Water Testing Authority' };
const PUNE = { code: 'PUNEML', name: 'Pune Municipal Labs' };
const billableByCustomer = [
  { customer: BHIMA, amountPaise: 20_000_000, orders: 2 },
  { customer: PUNE, amountPaise: 5_000_000, orders: 1 },
];
const replies = { ...dashboardReplies, 'GET /api/dashboard': { body: { ...dashboard, billableByCustomer } } };

const NAME = 'Ready to invoice, by customer';
const button = () => screen.findByRole('button', { name: NAME });
const panel = () => screen.queryByRole('dialog', { name: NAME });

/** For the panel to close, if it were to. */
const longEnough = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 600);
  });

/** The dashboard at an address, with the panel about customers open. @param {string} path @param {typeof dashboardReplies} [answers] */
async function open(path, answers = replies) {
  const app = renderApp(path, { as: 'billing', replies: answers });
  await userEvent.click(await button());
  const section = await screen.findByRole('dialog', { name: NAME });
  return { ...app, section, search: () => app.router.state.location.search };
}

/** @param {HTMLElement} section @param {RegExp} name */
const customer = (section, name) => within(section).findByRole('button', { name });
const ordersAsked = (fetchMock) => fetchMock.mock.calls.map(([url]) => url).filter((url) => url.startsWith('/api/orders'));

describe('the button of the panel', () => {
  it('opens it under the pointer, and closes it once the pointer is gone', async () => {
    const mouse = userEvent.setup();
    renderApp('/', { as: 'billing', replies });
    const target = await button();
    expect(panel()).not.toBeInTheDocument();

    await mouse.hover(target);
    const opened = await screen.findByRole('dialog', { name: NAME });
    await mouse.hover(await customer(opened, /Bhima/));
    await longEnough();
    expect(panel()).toBeInTheDocument();

    await mouse.hover(screen.getByRole('searchbox'));
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
  });

  it('keeps it open after a click, until the next one', async () => {
    const mouse = userEvent.setup();
    renderApp('/', { as: 'billing', replies });
    await mouse.click(await button());
    expect(await screen.findByRole('dialog', { name: NAME })).toBeInTheDocument();
    await mouse.hover(screen.getByRole('searchbox'));
    await longEnough();
    expect(panel()).toBeInTheDocument();

    await mouse.click(await button());
    await longEnough();
    expect(panel()).not.toBeInTheDocument();
  });

  it('comes after the filters, and closes when the keyboard goes on to the orders', async () => {
    renderApp('/', { as: 'billing', replies });
    await userEvent.click(await button());
    (await customer(await screen.findByRole('dialog', { name: NAME }), /Pune/)).focus();
    expect(screen.getByRole('combobox', { name: 'Supplier' }).compareDocumentPosition(await button())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    await userEvent.tab();

    expect(screen.getByRole('button', { name: 'Order' })).toHaveFocus();
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
  });

  it('leads into it by keyboard, and takes the focus back on Escape', async () => {
    renderApp('/', { as: 'billing', replies });
    const target = await button();
    target.focus();
    await userEvent.keyboard('{Enter}');
    await customer(await screen.findByRole('dialog', { name: NAME }), /Bhima/);
    await userEvent.tab();
    expect(screen.getByRole('radio', { name: 'Chart' })).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(target).toHaveFocus();
  });
});

describe('ready to invoice, by customer', () => {
  it('writes out each customer, in the order of the API, beside a bar as long as their share of the largest', async () => {
    const { section } = await open('/');

    await customer(section, /Bhima/);
    const rows = within(section).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      'Bhima Water Testing Authority 2 orders ₹2,00,000.00',
      'Pune Municipal Labs 1 order ₹50,000.00',
    ]);
    expect(rows.map((row) => row.querySelector('[data-bar]').style.getPropertyValue('--share'))).toEqual(['100%', '25%']);
  });

  it('filters the orders by the customer that is clicked, and clears the filter on a second click', async () => {
    const { section, search, fetchMock } = await open('/?view=chart&sort=-held&page=2');
    const bhima = await customer(section, /Bhima/);
    expect(bhima).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(bhima);
    expect(search()).toBe('?view=chart&sort=-held&customer=BHIMA');
    expect(bhima).toHaveAttribute('aria-pressed', 'true');
    expect(await customer(section, /Pune/)).toHaveAttribute('aria-pressed', 'false');
    await waitFor(() => expect(ordersAsked(fetchMock)).toContain('/api/orders?sort=-held&customer=BHIMA'));

    await userEvent.click(bhima);
    expect(search()).toBe('?view=chart&sort=-held');
    expect(bhima).toHaveAttribute('aria-pressed', 'false');
  });

  it('marks the customer the address asks for, and takes another one by keyboard', async () => {
    const { section, search } = await open('/?customer=PUNEML');
    expect(await customer(section, /Pune/)).toHaveAttribute('aria-pressed', 'true');

    (await customer(section, /Bhima/)).focus();
    await userEvent.keyboard('{Enter}');
    expect(search()).toBe('?customer=BHIMA');
    await userEvent.keyboard(' ');
    expect(search()).toBe('');
  });

  it('turns into a table with the same figures, without asking for the orders again', async () => {
    const { section, search, fetchMock } = await open('/?customer=PUNEML&page=2');
    await customer(section, /Bhima/);
    const asked = ordersAsked(fetchMock);
    await userEvent.click(within(section).getByRole('radio', { name: 'Table' }));

    expect(ordersAsked(fetchMock)).toEqual(asked);
    expect(search()).toBe('?customer=PUNEML&page=2&view=table');
    const rows = within(section).getAllByRole('row');
    expect(rows.map((row) => [...row.cells].map((cell) => cell.textContent))).toEqual([
      ['Customer', 'Orders', 'Ready to invoice'],
      ['Bhima Water Testing Authority', '2', '₹2,00,000.00'],
      ['Pune Municipal Labs', '1', '₹50,000.00'],
    ]);
    expect(await customer(section, /Pune/)).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(await customer(section, /Bhima/));
    expect(search()).toBe('?customer=BHIMA&view=table');
    await waitFor(() => expect(ordersAsked(fetchMock)).toContain('/api/orders?customer=BHIMA'));
    await userEvent.click(within(section).getByRole('radio', { name: 'Chart' }));
    expect(search()).toBe('?customer=BHIMA');
  });

  it('keeps the table when all orders are shown again', async () => {
    const { search } = await open('/?view=table&status=CANCELLED', { ...replies, 'GET /api/orders': { body: orderList([]) } });
    await userEvent.click(await screen.findByRole('button', { name: 'Show all orders' }));

    expect(search()).toBe('?view=table');
  });

  it.each(['/', '/?view=table'])('says at %s when nothing is ready', async (path) => {
    const nothing = { ...dashboard, billablePaise: 0, readyOrders: 0, billableByCustomer: [] };
    const { section } = await open(path, { ...replies, 'GET /api/dashboard': { body: nothing } });

    expect(await within(section).findByText('Nothing is ready to invoice')).toBeInTheDocument();
    expect(within(section).queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows the error and tries again when asked', async () => {
    let broken = true;
    const { section } = await open('/', {
      ...replies,
      'GET /api/dashboard': () => (broken ? errorAnswer(422, 'BROKEN', 'The figures are out.') : { body: { ...dashboard, billableByCustomer } }),
    });
    expect(await within(section).findByText('The figures are out.')).toBeInTheDocument();
    broken = false;
    await userEvent.click(within(section).getByRole('button', { name: 'Try again' }));

    expect(await customer(section, /Bhima/)).toBeInTheDocument();
  });
});
