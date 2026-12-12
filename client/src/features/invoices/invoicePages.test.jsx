import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { invoice } from '../../test/invoices.js';
import { errorAnswer, renderApp } from '../../test/renderApp.jsx';

const listReply = (items, total = items.length) => ({ 'GET /api/invoices': { body: { items, page: 1, pageSize: 20, total } } });

describe('invoice pages', () => {
  it('lists the invoices, each a link to its page and its order', async () => {
    renderApp('/invoices', { as: 'billing', replies: listReply([invoice]) });

    const link = await screen.findByRole('link', { name: 'INV-1001' });
    expect(link).toHaveAttribute('href', '/invoices/INV-1001');
    expect(screen.getByRole('link', { name: 'SO-5010' })).toHaveAttribute('href', '/orders/SO-5010');
    expect(screen.getByRole('row', { name: /INV-1001/ })).toHaveTextContent(/3 Dec 2026.*Konkan.*KAU\/LAB\/26-0907.*₹49,800\.00/);
  });

  it('says when there is no invoice yet', async () => {
    renderApp('/invoices', { as: 'billing', replies: listReply([]) });
    expect(await screen.findByRole('heading', { name: 'No invoices yet' })).toBeInTheDocument();
  });

  it('reads like an invoice', async () => {
    renderApp('/invoices/INV-1001', { as: 'billing', replies: { 'GET /api/invoices/INV-1001': { body: invoice } } });

    expect(await screen.findByRole('heading', { level: 1, name: 'Invoice INV-1001' })).toBeInTheDocument();
    const page = screen.getByRole('article');
    for (const text of ['3 Dec 2026', 'Konkan Agricultural University', 'KAU/LAB/26-0907', 'Rupees forty-nine thousand eight hundred only']) {
      expect(page).toHaveTextContent(text);
    }
    expect(screen.getByRole('row', { name: /CEN-MINI/ })).toHaveTextContent(
      /Mini centrifuge, 6-place.*shipped approved substitute.*2 EA.*₹24,900\.00.*₹49,800\.00/,
    );
    expect(screen.getByRole('link', { name: 'SO-5010' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Invoices' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
  });

  it("says in the server's words that there is no such invoice", async () => {
    renderApp('/invoices/INV-9999', {
      as: 'billing',
      replies: { 'GET /api/invoices/INV-9999': errorAnswer(404, 'NOT_FOUND', 'No invoice with this number.') },
    });
    expect(await screen.findByRole('heading', { name: 'No invoice with this number.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See all invoices' })).toHaveAttribute('href', '/invoices');
  });
});
