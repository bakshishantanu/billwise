import { Skeleton, Table, Text, Title } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { LoadError } from '../../shared/components/LoadError.jsx';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { PagedTable, usePageNumber } from '../../shared/components/PagedTable.jsx';
import { RowToggle } from '../../shared/components/RowToggle.jsx';
import { StatusBadge } from '../../shared/components/StatusBadge.jsx';
import { StaysInView } from '../../shared/components/WideTable.jsx';
import { formatDate, formatMoment } from '../../shared/format.js';
import motion from '../../shared/motion.module.css';
import { importQuery, importsQuery, isUnfinished } from '../../shared/queries.js';
import classes from './ImportHistory.module.css';
import { ImportFindings } from './ImportReport.jsx';

const COLUMNS = [
  { label: 'File', width: 11.5 },
  { label: 'File date', width: 5 },
  { label: 'Uploaded', width: 9.5 },
  { label: 'Status', width: 5 },
  { label: 'Rows read', width: 4.5, amount: true },
  { label: 'Counted', width: 3.5, amount: true },
  { label: 'Duplicates', width: 4.5, amount: true },
  { label: 'Errors', width: 2.5, amount: true },
];
const COUNTS = COLUMNS.filter(({ amount }) => amount);

/** Every file so far, newest first; each opens to its report. */
export function ImportHistory() {
  const page = usePageNumber();
  return (
    <section aria-labelledby="import-history">
      <Title order={2} id="import-history" mb="xs">
        All files
      </Title>
      <PagedTable
        label="All files"
        result={useQuery(importsQuery(page))}
        columns={COLUMNS}
        minWidth={820}
        empty={
          <Nothing title="No supplier files yet">
            <Text size="sm">Upload the first one above. What it did to the orders shows up here.</Text>
          </Nothing>
        }
        row={(job) => <ImportRow key={job.fileId} job={job} />}
      />
    </section>
  );
}

/** @param {{ job: import('../../shared/queries.js').ImportJob }} props */
function ImportRow({ job: { fileId, fileName, fileDate, uploadedAt, status, report } }) {
  const [open, { toggle }] = useDisclosure(false);
  const reportId = useId();
  const counts = report
    ? [report.rowsRead, report.counted, report.duplicatesIgnored.length, report.errors.length]
    : COUNTS.map(() => '–');
  return (
    <>
      <Table.Tr data-open={open || undefined} className={classes.job}>
        <Table.Td>
          <RowToggle open={open} controls={reportId} onClick={toggle}>
            {fileName}
          </RowToggle>
        </Table.Td>
        <Table.Td>{fileDate ? formatDate(fileDate) : '–'}</Table.Td>
        <Table.Td>{formatMoment(uploadedAt)}</Table.Td>
        <Table.Td>
          <StatusBadge code={status} />
        </Table.Td>
        {counts.map((count, column) => (
          <Table.Td key={COUNTS[column].label} ta="right" c={count === 0 ? 'dimmed' : undefined}>
            {count}
          </Table.Td>
        ))}
      </Table.Tr>
      {open && (
        <Table.Tr className={classes.report}>
          <Table.Td colSpan={COLUMNS.length}>
            <StaysInView>
              <section id={reportId} aria-label={`Report of ${fileName}`} className={motion.opens}>
                <LoadedReport fileId={fileId} />
              </section>
            </StaysInView>
          </Table.Td>
        </Table.Tr>
      )}
    </>
  );
}

/** @param {{ fileId: string }} props */
function LoadedReport({ fileId }) {
  const { data: job, error, refetch } = useQuery(importQuery(fileId));
  if (error) {
    return <LoadError error={error} onRetry={refetch} />;
  }
  if (!job) {
    return <Skeleton height="2.75rem" />;
  }
  return isUnfinished(job) ? <Text size="sm">The report appears here once the file is read.</Text> : <ImportFindings job={job} />;
}
