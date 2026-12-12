import { Stack, Text } from '@mantine/core';
import { Chip } from '../../shared/components/Chip.jsx';
import { Fact, Facts } from '../../shared/components/Facts.jsx';
import { OrderNumber } from '../../shared/components/OrderNumber.jsx';
import { findingsOf } from './findings.js';
import classes from './ImportReport.module.css';

/** How many rows of a file ended up where. @param {{ report: import('../../shared/queries.js').ImportView['report'] }} props */
export const ImportCounts = ({ report }) =>
  report && (
    <Facts>
      <Fact label="Rows read">{report.rowsRead}</Fact>
      <Fact label="Counted">{report.counted}</Fact>
      <Fact label="Duplicates ignored">{report.duplicatesIgnored.length}</Fact>
      <Fact label="Unknown purchase orders">{report.unmatched.length}</Fact>
      <Fact label="Errors">{report.errors.length}</Fact>
    </Facts>
  );

/**
 * What stopped a finished import, or what someone may have to look at.
 * @param {{ job: import('../../shared/queries.js').ImportView }} props
 */
export function ImportFindings({ job }) {
  const { error } = job;
  const findings = findingsOf(job);
  return (
    <Stack gap="sm">
      {error && (
        <Text size="sm" fw={500} c="red.8">
          {error}
        </Text>
      )}
      {findings.length > 0 && (
        <ul className={classes.findings}>
          {findings.map((finding) => (
            <FindingRow key={`${finding.label} ${finding.rows} ${finding.text}`} finding={finding} />
          ))}
        </ul>
      )}
      {!error && findings.length === 0 && <Text size="sm">Nothing in this file needs a look.</Text>}
    </Stack>
  );
}

/** @param {{ finding: import('./findings.js').Finding }} props */
const FindingRow = ({ finding: { kind, label, rows, text, order } }) => (
  <li>
    <span className={classes.rows}>{rows.length > 0 && `${rows.length === 1 ? 'Row' : 'Rows'} ${rows.join(', ')}`}</span>
    <span>
      <Chip kind={kind}>{label}</Chip>
    </span>
    <span className={classes.text}>
      {order && (
        <>
          <OrderNumber soNumber={order.soNumber} />, line {order.soLine}:{' '}
        </>
      )}
      {text}
    </span>
  </li>
);
