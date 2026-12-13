import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { expireSession } from '../../shared/session.js';
import { dashboardReplies, orderItem, orderList } from '../../test/orders.js';
import { errorAnswer, renderApp, USERS } from '../../test/renderApp.jsx';

const signedIn = (user) => ({ body: { token: 'token-1', user } });

const fillAndSubmit = async (email = 'neha@meridianlab.example') => {
  await userEvent.type(await screen.findByLabelText(/^email/i), email);
  await userEvent.type(screen.getByLabelText(/^password/i, { selector: 'input' }), 'Billwise@2026');
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
};

describe('signing in', () => {
  it('goes back to the page where the server ended the session', async () => {
    const { router } = renderApp('/?status=ON_HOLD', {
      as: 'billing',
      replies: { 'POST /api/auth/login': signedIn(USERS.billing), ...dashboardReplies },
    });
    await screen.findByRole('heading', { name: 'Dashboard' });
    act(() => expireSession('token-1'));
    await fillAndSubmit();

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
    expect(router.state.location.search).toBe('?status=ON_HOLD');
  });

  it('starts on the first page after someone signed out, whatever was open', async () => {
    const { router } = renderApp('/?status=ON_HOLD', {
      as: 'billing',
      replies: { 'POST /api/auth/login': signedIn(USERS.billing), ...dashboardReplies },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    await fillAndSubmit();

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(router.state.location.search).toBe('');
  });

  it('starts a sales rep on their own orders', async () => {
    const { router } = renderApp('/', {
      replies: {
        'POST /api/auth/login': signedIn(USERS.sales_rep),
        'GET /api/orders': { body: orderList([orderItem()]) },
      },
    });
    await fillAndSubmit('rohan@meridianlab.example');

    expect(await screen.findByRole('heading', { name: 'My orders' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/my-orders');
  });

  it('shows the message the server gives for a wrong password', async () => {
    renderApp('/login', {
      replies: { 'POST /api/auth/login': errorAnswer(401, 'INVALID_CREDENTIALS', 'The email or password is wrong.') },
    });
    await fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent('The email or password is wrong.');
  });

  it('fills the form from the demo accounts', async () => {
    renderApp('/login');

    await userEvent.click(await screen.findByRole('button', { name: /demo accounts/i }));
    await userEvent.click(await screen.findByRole('button', { name: /rohan/i }));

    expect(screen.getByLabelText(/^email/i)).toHaveValue('rohan@meridianlab.example');
    expect(screen.getByLabelText(/^password/i, { selector: 'input' })).toHaveValue('Billwise@2026');
  });
});

describe('a session', () => {
  it('is kept over a reload', async () => {
    renderApp('/', { as: 'billing', replies: dashboardReplies });

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByText('Neha Kulkarni')).toBeInTheDocument();
  });

  it('that the server ended goes back to sign-in, and says so', async () => {
    const { router } = renderApp('/', {
      as: 'billing',
      replies: { ...dashboardReplies, 'GET /api/dashboard': errorAnswer(401, 'UNAUTHENTICATED', 'Please sign in.') },
    });

    expect(await screen.findByText('Your session has ended. Sign in again to go on.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(sessionStorage).toHaveLength(0);
  });

  it('ends without a message when the user signs out', async () => {
    const { router } = renderApp('/', { as: 'billing', replies: dashboardReplies });
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(screen.queryByText(/session has ended/i)).not.toBeInTheDocument();
    expect(sessionStorage).toHaveLength(0);
  });
});

describe('a page of another role', () => {
  it('says who may open it instead of showing it', async () => {
    renderApp('/my-orders', { as: 'billing' });

    expect(await screen.findByRole('heading', { name: 'You can’t open this page' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Dashboard' })).toBeInTheDocument();
  });

  it('is not in the menu', async () => {
    renderApp('/', { as: 'purchasing', replies: dashboardReplies });

    const menu = await screen.findByRole('navigation', { name: 'Main menu' });
    expect(menu).toHaveTextContent('Dashboard');
    expect(menu).not.toHaveTextContent('My orders');
  });
});

describe('an address that does not exist', () => {
  it('says so', async () => {
    renderApp('/nowhere', { as: 'billing' });

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
