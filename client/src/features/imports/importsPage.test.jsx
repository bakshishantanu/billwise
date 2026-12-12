import { setTimeout as sleep } from 'node:timers/promises';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { importJob, importList } from '../../test/imports.js';
import { errorAnswer, renderApp } from '../../test/renderApp.jsx';

const csv = (name = 'vega_2026-12-11.csv') => new File(['shipment_id'], name, { type: 'text/csv' });
const historyReply = { 'GET /api/imports': { body: importList([]) } };
const open = (replies, as = 'purchasing') => renderApp('/imports', { as, replies: { ...historyReply, ...replies } });
const upload = async (...files) => userEvent.upload(await screen.findByLabelText(/choose files/i), files);
const queued = (fileName = 'vega_2026-12-11.csv') => ({ status: 202, body: [{ fileId: 'f1', fileName, status: 'queued' }] });

describe('imports page', () => {
  it('follows an upload until its report is there, then stops asking', async () => {
    const jobs = [
      importJob({ status: 'queued', report: null }),
      importJob({ status: 'processing', report: null }),
      importJob({ report: { rowsRead: 4, counted: 3 } }),
    ];
    let asked = 0;
    const { fetchMock } = open({
      'POST /api/imports': queued(),
      'GET /api/imports/f1': () => ({ body: jobs[Math.min(asked++, 2)] }),
    });
    await upload(csv());

    const card = await screen.findByRole('listitem', { name: 'vega_2026-12-11.csv' });
    expect(await within(card).findByText('Waiting')).toBeInTheDocument();
    expect(await within(card).findByText('Imported', {}, { timeout: 4000 })).toBeInTheDocument();
    expect(card).toHaveTextContent(/Rows read\s*4/);
    expect(card).toHaveTextContent(/Counted\s*3/);
    const [, init] = fetchMock.mock.calls.find(([, { method }]) => method === 'POST');
    expect(init.body.getAll('files').map(({ name }) => name)).toEqual(['vega_2026-12-11.csv']);
    await sleep(1200);
    expect(asked).toBe(3);
  });

  it('takes dropped files', async () => {
    const { fetchMock } = open({
      'POST /api/imports': queued(),
      'GET /api/imports/f1': { body: importJob() },
    });
    fireEvent.drop(await screen.findByTestId('drop-zone'), { dataTransfer: { files: [csv()] } });
    expect(await screen.findByRole('listitem', { name: 'vega_2026-12-11.csv' })).toBeInTheDocument();
    expect(fetchMock.mock.calls.filter(([, { method }]) => method === 'POST')).toHaveLength(1);
  });

  it('says that a file uploaded before changed nothing', async () => {
    const { fetchMock } = open({
      'POST /api/imports': { status: 202, body: [{ fileId: 'f1', fileName: 'vega_2026-12-02.csv', status: 'already_imported' }] },
    });
    await upload(csv('vega_2026-12-02.csv'));
    const card = await screen.findByRole('listitem', { name: 'vega_2026-12-02.csv' });
    expect(card).toHaveTextContent('already imported, so nothing changed');
    expect(fetchMock.mock.calls.some(([url]) => url.includes('/f1'))).toBe(false);
  });

  it('answers for both copies of a file that is in the upload twice', async () => {
    open({
      'POST /api/imports': { status: 202, body: ['a', 'b'].map((fileName) => ({ ...queued(`${fileName}.csv`).body[0], status: 'already_imported' })) },
    });
    await upload(csv('a.csv'), csv('b.csv'));
    const cards = within(await screen.findByRole('list', { name: 'Files just uploaded' })).getAllByRole('listitem');
    expect(cards.map((card) => card.getAttribute('aria-labelledby')).filter(Boolean)).toHaveLength(2);
  });

  it('shows which row a rejected file fails on', async () => {
    open({
      'POST /api/imports': queued(),
      'GET /api/imports/f1': {
        body: importJob({
          status: 'failed',
          error: 'Nothing was imported: the file has 1 error.',
          report: { rowsRead: 3, counted: 0, errors: [{ rowNumber: 3, field: 'qty', message: '"two" is not a number.' }] },
        }),
      },
    });
    await upload(csv());
    const card = await screen.findByRole('listitem', { name: 'vega_2026-12-11.csv' });
    expect(await within(card).findByText('Nothing was imported: the file has 1 error.')).toBeInTheDocument();
    expect(card).toHaveTextContent(/Row 3.*Error in qty.*"two" is not a number\./);
  });

  it('refuses a wrong file before sending it', async () => {
    const { fetchMock } = open();
    fireEvent.drop(await screen.findByTestId('drop-zone'), { dataTransfer: { files: [csv('notes.txt')] } });
    expect(await screen.findByRole('alert')).toHaveTextContent('notes.txt is not a .csv file.');
    expect(fetchMock.mock.calls.some(([, { method }]) => method === 'POST')).toBe(false);
  });

  it('shows why the server refused an upload', async () => {
    open({ 'POST /api/imports': errorAnswer(422, 'VALIDATION_FAILED', 'Each file may be at most 2 MB.') });
    await upload(csv());
    expect(await screen.findByRole('alert')).toHaveTextContent('Each file may be at most 2 MB.');
  });

  it('opens the report of an earlier import, with links to the orders it touches', async () => {
    const job = importJob({
      fileName: 'aravali_2026-12-04.csv',
      report: { rowsRead: 4, counted: 3, duplicatesIgnored: [{ rowNumber: 3, duplicateOf: 'x' }] },
      lineWarnings: [{ code: 'OVER_SHIPPED', soNumber: 'SO-5002', soLine: 2, rowNumbers: [2], explanation: '12 shipped against 10.' }],
    });
    open({ 'GET /api/imports': { body: importList([job]) }, 'GET /api/imports/f1': { body: job } });

    const toggle = await screen.findByRole('button', { name: 'aravali_2026-12-04.csv' });
    expect(screen.getByRole('row', { name: /aravali/ })).toHaveTextContent('11 Dec 2026, 6:10 pm');
    await userEvent.click(toggle);
    const report = await screen.findByRole('region', { name: 'Report of aravali_2026-12-04.csv' });
    await waitFor(() => expect(report).toHaveTextContent(/Row 3.*Duplicate, ignored/));
    expect(within(report).getByRole('link', { name: 'SO-5002' })).toHaveAttribute('href', '/orders/SO-5002');
    expect(report).toHaveTextContent('12 shipped against 10.');
  });

  it('is empty until a file comes in', async () => {
    open();
    expect(await screen.findByRole('heading', { name: 'No supplier files yet' })).toBeInTheDocument();
  });

  it('is not for sales reps', async () => {
    open({}, 'sales_rep');
    await waitFor(() => expect(screen.queryByTestId('drop-zone')).not.toBeInTheDocument());
    expect(screen.queryByRole('link', { name: 'Imports' })).not.toBeInTheDocument();
  });
});
