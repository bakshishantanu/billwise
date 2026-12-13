import { Anchor, Text, Title } from '@mantine/core';
import { RuledList, RuledRow } from '../../shared/components/AmountBand.jsx';
import { Money } from '../../shared/components/Money.jsx';
import { OnwardLink } from '../../shared/components/PageLink.jsx';
import { formatDifference, formatMoney } from '../../shared/format.js';
import { CAUSE_LABELS } from '../../shared/labels.js';
import classes from './SpreadsheetCheck.module.css';

/** @param {number} netPaise Billwise minus the sheet */
const netInWords = (netPaise) =>
  netPaise === 0
    ? 'Both totals are the same'
    : `Billwise is ${formatMoney(Math.abs(netPaise))} ${netPaise > 0 ? 'higher' : 'lower'}`;

/**
 * From the sheet's total to Billwise's, step by step. What nobody can explain
 * has its line even when it is nothing: that is the point of the page.
 * @param {{ check: import('../../shared/queries.js').SpreadsheetCheckView }} props
 */
export const Gap = ({ check }) => (
  <section aria-labelledby="gap" className={classes.halves}>
    <div>
      <Title order={2} id="gap">
        {netInWords(check.netPaise)}
      </Title>
      {check.overBillingPaise > 0 && check.missedRevenuePaise > 0 && (
        <Text size="md" mt="xs" maw="50ch">
          The sheet is wrong in both directions. Its mistakes partly cancel out, so the totals look closer than they are.
        </Text>
      )}
      <Text size="sm" mt="md" c="dimmed">
        Ready to invoice today: <strong>{formatMoney(check.liveBillablePaise)}</strong>, as on the{' '}
        <Anchor component={OnwardLink} to="/" inherit underline="always">
          dashboard
        </Anchor>
      </Text>
    </div>
    <RuledList>
      <RuledRow label="The old spreadsheet">
        <Money paise={check.sheetPaise} />
      </RuledRow>
      <RuledRow label={CAUSE_LABELS.OVER_BILLING} note="on the sheet, but can’t be billed">
        {formatDifference(-check.overBillingPaise)}
      </RuledRow>
      <RuledRow label={CAUSE_LABELS.MISSED_REVENUE} note="can be billed, but not on the sheet">
        {formatDifference(check.missedRevenuePaise)}
      </RuledRow>
      <RuledRow label="Unexplained">{formatDifference(check.unexplainedPaise)}</RuledRow>
      <RuledRow label="Billwise" kind="sum">
        <Money paise={check.billwisePaise} strong />
      </RuledRow>
    </RuledList>
  </section>
);
