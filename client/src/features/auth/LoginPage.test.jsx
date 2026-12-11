import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AppProviders } from '../../app/AppProviders.jsx';
import { routes } from '../../app/routes.jsx';

/** @param {string} path */
function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

describe('login page', () => {
  it('shows the Billwise heading and an email/password form', async () => {
    renderAt('/login');

    expect(await screen.findByRole('heading', { name: 'Billwise' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^email/i, { selector: 'input' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^password/i, { selector: 'input' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('sends the root path to the login page', async () => {
    const router = renderAt('/');

    expect(await screen.findByRole('heading', { name: 'Billwise' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });
});
