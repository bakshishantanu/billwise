import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { customer, customerList } from '../../test/customers.js';
import { order } from '../../test/order.js';
import { errorAnswer, renderApp } from '../../test/renderApp.jsx';

const library = customer({
  code: 'CCLIB',
  name: 'City Central Library',
  billingContact: null,
  billingNotes: '',
  policy: { allowPartialInvoices: true, paymentTermsDays: 1 },
});

const PATCH = 'PATCH /api/customers/DECCAN/policy';

/** @param {string} path @param {Record<string, import('../../test/renderApp.jsx').Reply>} [replies] */
function open(path, replies = {}) {
  const app = renderApp(path, {
    as: 'billing',
    replies: {
      'GET /api/customers': { body: customerList([library, customer()]) },
      'GET /api/customers/DECCAN': { body: customer() },
      'GET /api/customers/CCLIB': { body: library },
      ...replies,
    },
  });
  const calls = (method, url) => app.fetchMock.mock.calls.filter(([to, init]) => init.method === method && to === url);
  return {
    ...app,
    calls,
    sent: () => calls('PATCH', '/api/customers/DECCAN/policy').map(([, { body }]) => JSON.parse(body)),
  };
}

const partial = () => screen.findByRole('checkbox', { name: 'Accepts partial invoices' });
const days = () => screen.getByRole('textbox', { name: 'Payment terms (days)' });
const save = () => screen.getByRole('button', { name: 'Save' });

describe('the list of customers', () => {
  it('shows how each one wants to be billed, and leads to it', async () => {
    open('/customers');

    const row = await screen.findByRole('row', { name: /Deccan/ });
    expect(row).toHaveTextContent(/Deccan Institute of Science.*Meera Joshi.*accounts@deccanscience\.example.*Not accepted.*45 days/);
    expect(within(row).getByRole('link', { name: 'Deccan Institute of Science' })).toHaveAttribute('href', '/customers/DECCAN');
    expect(screen.getByRole('row', { name: /City Central/ })).toHaveTextContent(/None on file.*Accepted.*1 day$/);
    expect(screen.getByRole('link', { name: 'Customers' })).toHaveAttribute('href', '/customers');
  });

  it('says when there are none', async () => {
    open('/customers', { 'GET /api/customers': { body: customerList([]) } });
    expect(await screen.findByRole('heading', { name: 'No customers yet' })).toBeInTheDocument();
  });

  it('offers to try again when it could not be loaded', async () => {
    const answers = [errorAnswer(422, 'VALIDATION_FAILED', 'The page is too high.'), { body: customerList([customer()]) }];
    open('/customers', { 'GET /api/customers': () => answers.shift() });
    expect(await screen.findByText('The page is too high.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('row', { name: /Deccan/ })).toBeInTheDocument();
  });

  it.each(['purchasing', 'sales_rep'])('is not for %s', async (role) => {
    renderApp('/customers', { as: role });
    expect(await screen.findByRole('heading', { name: 'You can’t open this page' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Customers' })).not.toBeInTheDocument();
  });
});

describe('one customer', () => {
  it('shows the contact, the notes and the billing policy', async () => {
    open('/customers/DECCAN');

    expect(await screen.findByRole('heading', { level: 1, name: 'Deccan Institute of Science' })).toBeInTheDocument();
    expect(screen.getByText('Meera Joshi')).toBeInTheDocument();
    expect(screen.getByText('accounts@deccanscience.example')).toBeInTheDocument();
    expect(screen.getByText(/One invoice per order\.\s+AP rejects partial invoices\./)).toBeInTheDocument();
    expect(await partial()).not.toBeChecked();
    expect(await partial()).toHaveAccessibleDescription(
      'Without partial invoices, nothing on an order can be invoiced until every active line has shipped.',
    );
    expect(days()).toHaveValue('45');
  });

  it('leads back to the list', async () => {
    open('/customers');
    await userEvent.click(await screen.findByRole('link', { name: 'Deccan Institute of Science' }));
    await userEvent.click(await screen.findByRole('link', { name: 'Back to customers' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Customers' })).toBeInTheDocument();
  });

  it('leads back to the order it was opened from', async () => {
    open('/orders/SO-5002', {
      'GET /api/orders/SO-5002': { body: order() },
      'GET /api/customers/SAHYADRI': { body: customer({ code: 'SAHYADRI', name: 'Sahyadri General Hospital' }) },
    });
    await userEvent.click(await screen.findByRole('link', { name: 'Sahyadri General Hospital' }));
    const back = await screen.findByRole('link', { name: 'Back to SO-5002' });
    expect(screen.queryByRole('link', { name: 'Back to customers' })).not.toBeInTheDocument();
    await userEvent.click(back);

    expect(await screen.findByRole('heading', { level: 1, name: 'SO-5002' })).toBeInTheDocument();
  });

  it('says so when there is no contact and there are no notes', async () => {
    open('/customers/CCLIB');

    expect(await screen.findByText('None on file')).toBeInTheDocument();
    expect(screen.getByText('No notes.')).toBeInTheDocument();
    expect(await partial()).toBeChecked();
  });

  it("says in the server's words that there is no such customer", async () => {
    open('/customers/NOBODY', { 'GET /api/customers/NOBODY': errorAnswer(404, 'NOT_FOUND', 'No customer with this code.') });

    expect(await screen.findByRole('heading', { name: 'No customer with this code.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See all customers' })).toHaveAttribute('href', '/customers');
  });

  it('saves both answers, says so, and fetches the figures again', async () => {
    const policy = { allowPartialInvoices: true, paymentTermsDays: 60 };
    let stored = customer();
    const { sent, calls } = open('/customers/DECCAN', {
      'GET /api/customers/DECCAN': () => ({ body: stored }),
      [PATCH]: () => {
        stored = customer({ policy });
        return { body: stored };
      },
    });
    await userEvent.click(await partial());
    await userEvent.clear(days());
    await userEvent.type(days(), '60');
    await userEvent.click(save());

    const done = await screen.findByRole('status', { name: 'The billing policy is saved.' });
    expect(done).toHaveFocus();
    expect(sent()).toEqual([policy]);
    await waitFor(() => expect(calls('GET', '/api/customers/DECCAN')).toHaveLength(2));
    expect(await partial()).toBeChecked();
    expect(days()).toHaveValue('60');
  });

  it('no longer says it is saved once something is changed again', async () => {
    open('/customers/DECCAN', { [PATCH]: { body: customer() } });
    await partial();
    await userEvent.click(save());
    await screen.findByRole('status', { name: /is saved/ });
    await userEvent.click(await partial());

    expect(screen.queryByRole('status', { name: /is saved/ })).not.toBeInTheDocument();
  });

  it('sends one request while it waits for the answer', async () => {
    const { promise, resolve } = Promise.withResolvers();
    const { sent } = open('/customers/DECCAN', { [PATCH]: () => promise });
    await partial();
    await userEvent.click(save());
    await waitFor(() => expect(sent()).toHaveLength(1));
    await userEvent.click(save());
    await userEvent.type(days(), '{Enter}');

    expect(sent()).toHaveLength(1);
    resolve({ body: customer() });
    await screen.findByRole('status', { name: /is saved/ });
  });

  it.each(['366', '12.5', '-1', ''])("puts the server's words under the days for %j, and keeps what was typed", async (typed) => {
    const words = 'Give a whole number of days from 0 to 365.';
    const { sent } = open('/customers/DECCAN', {
      [PATCH]: errorAnswer(422, 'VALIDATION_FAILED', 'The request is not valid.', [{ path: 'body.paymentTermsDays', message: words }]),
    });
    await userEvent.click(await partial());
    await userEvent.clear(days());
    if (typed) {
      await userEvent.type(days(), typed);
    }
    await userEvent.click(save());

    expect(await screen.findByText(words)).toBeInTheDocument();
    expect(days()).toBeInvalid();
    await waitFor(() => expect(days()).toHaveFocus());
    expect(days()).toHaveValue(typed);
    expect(await partial()).toBeChecked();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(sent()).toEqual([{ allowPartialInvoices: true, paymentTermsDays: typed === '' ? '' : Number(typed) }]);
  });

  it('shows any other refusal above the form, and keeps what was typed', async () => {
    open('/customers/DECCAN', { [PATCH]: errorAnswer(500, 'INTERNAL', 'Something went wrong.') });
    await userEvent.click(await partial());
    await userEvent.click(save());

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.');
    expect(await partial()).toBeChecked();
  });

  it('keeps what was typed for one customer away from another', async () => {
    const { router } = open('/customers/CCLIB');
    await partial();
    await router.navigate('/customers/DECCAN');
    await waitFor(() => expect(days()).toHaveValue('45'));
    await userEvent.type(days(), '0');
    await router.navigate('/customers/CCLIB');

    await waitFor(() => expect(days()).toHaveValue('1'));
  });
});
