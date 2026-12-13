import { Table, VisuallyHidden } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { Info } from 'lucide-react';
import { useId } from 'react';
import { Money } from '../../shared/components/Money.jsx';
import { RowDetails } from '../../shared/components/RowDetails.jsx';
import { RowToggle } from '../../shared/components/RowToggle.jsx';
import { StatusBadge } from '../../shared/components/StatusBadge.jsx';
import { StaysInView } from '../../shared/components/WideTable.jsx';
import { formatCount } from '../../shared/format.js';
import { ApproveLinks } from '../../shared/components/ApproveLinks.jsx';
import { Hold } from './Hold.jsx';
import { LineTrace } from './LineTrace.jsx';
import classes from './OrderLine.module.css';

/**
 * A line of the order: its figures, why anything is held, and on demand where
 * the figures come from.
 * @param {{ soNumber: string, line: import('../../shared/queries.js').OrderView['lines'][number], columns: number }} props
 */
export function OrderLine({ soNumber, line, columns }) {
  const [open, { toggle }] = useDisclosure(false);
  const traceId = useId();
  const hasMore = line.holds.length > 0 || line.flags.length > 0 || line.lineNote !== '';
  return (
    <Table.Tbody className={classes.line}>
      <Table.Tr>
        <Table.Td>
          <RowToggle open={open} controls={traceId} onClick={toggle}>
            <VisuallyHidden>Line </VisuallyHidden>
            <span className={classes.number}>{line.soLine}</span> {line.part}
          </RowToggle>
        </Table.Td>
        <Table.Td>{line.description}</Table.Td>
        <Table.Td ta="right" className={classes.quantity}>
          {formatCount(line.ordered)} {line.unit}
        </Table.Td>
        <Table.Td ta="right">{formatCount(line.shipped)}</Table.Td>
        <Table.Td ta="right">{formatCount(line.invoiced)}</Table.Td>
        <Table.Td ta="right">{formatCount(line.billable)}</Table.Td>
        <Table.Td ta="right">
          <Money paise={line.unitPricePaise} />
        </Table.Td>
        <Table.Td ta="right">
          <Money paise={line.billablePaise} strong />
        </Table.Td>
        <Table.Td className={classes.quantity}>
          <StatusBadge code={line.status} />
        </Table.Td>
      </Table.Tr>
      {hasMore && (
        <Table.Tr>
          <Table.Td colSpan={columns} className={classes.more}>
            <StaysInView>
              {line.holds.map((hold) => (
                <Hold key={`${hold.code} ${hold.unit}`} hold={hold}>
                  <ApproveLinks soNumber={soNumber} soLine={line.soLine} parts={hold.shippedParts} />
                </Hold>
              ))}
              {line.flags.map(({ explanation }) => (
                <p key={explanation} className={classes.flag}>
                  <Info size={15} aria-hidden />
                  {explanation}
                </p>
              ))}
              {line.lineNote && <p className={classes.flag}>Note on the order: {line.lineNote}</p>}
            </StaysInView>
          </Table.Td>
        </Table.Tr>
      )}
      <RowDetails id={traceId} label={`Where line ${line.soLine} comes from`} open={open} columns={columns}>
        <LineTrace line={line} />
      </RowDetails>
    </Table.Tbody>
  );
}
