import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp.jsx';
import { spreadsheetCheck } from '../../test/spreadsheetCheck.js';

const open = (changes = {}) =>
  renderApp('/spreadsheet-check', {
    as: 'billing',
    replies: { 'GET /api/spreadsheet-check': { body: { ...spreadsheetCheck, ...changes } } },
  });

describe('spreadsheet check', () => {
  it('leads with both totals on the same day', async () => {
    open();
    const totals = await screen.findByRole('region', { name: 'Both totals as of 10 Dec 2026' });
    expect(totals).toHaveTextContent(/The old spreadsheet₹5,00,000\.00/);
    expect(totals).toHaveTextContent(/Billwise₹4,31,000\.00/);
  });

  it('splits the gap into its parts, the unexplained one included', async () => {
    open();
    const gap = await screen.findByRole('region', { name: 'Billwise is ₹69,000.00 lower' });
    expect(gap).toHaveTextContent(/Over-billing risk.*−₹1,65,000\.00/);
    expect(gap).toHaveTextContent(/Missed revenue.*\+₹91,000\.00/);
    expect(gap).toHaveTextContent(/Unexplained.*\+₹5,000\.00/);
  });

  it('shows an unexplained remainder of zero too', async () => {
    open({ unexplainedPaise: 0 });
    const gap = await screen.findByRole('region', { name: /Billwise is/ });
    expect(gap).toHaveTextContent(/Unexplained.*₹0\.00/);
  });

  it('gives each order that differs its causes and the note on the sheet', async () => {
    open();
    const order = await screen.findByRole('row', { name: /SO-5002/ });
    expect(order).toHaveTextContent(/₹4,08,000\.00₹2,43,000\.00−₹1,65,000\.00/);
    expect(order).toHaveTextContent('The sheet counted 12 resent units again.');
    expect(order).toHaveTextContent('“All 24 monitors in per Aravali files”');
    const other = screen.getByRole('row', { name: /SO-5003/ });
    expect(other).toHaveTextContent(/Not explained.*₹5,000\.00/);
    expect(other).not.toHaveTextContent('“”');
  });

  it('keeps the orders that agree to one line', async () => {
    open();
    const agree = await screen.findByText(/1 order agrees/);
    expect(within(agree).getByRole('link', { name: 'SO-5006' })).toBeInTheDocument();
    expect(screen.queryByText(/18 of 30/)).not.toBeInTheDocument();
  });

  it('keeps today’s figure apart', async () => {
    open();
    expect(await screen.findByText(/Ready to invoice today/)).toHaveTextContent('₹1,23,000.00');
  });
});
