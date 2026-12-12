import { Checkbox, NumberInput, Table, Text } from '@mantine/core';
import { Money } from '../../shared/components/Money.jsx';
import { WideTable } from '../../shared/components/WideTable.jsx';
import { formatCount } from '../../shared/format.js';
import { linePaise } from './draft.js';

/** @typedef {import('./draft.js').DraftLine} DraftLine */

/**
 * The lines of the draft. Quantities can be lowered and lines left out, unless
 * the customer wants whole invoices.
 * @param {{
 *   draft: import('./draft.js').Draft,
 *   disabled: boolean,
 *   onChange: (soLine: number, change: Partial<Pick<DraftLine, 'included' | 'qty'>>) => void,
 * }} props
 */
export function DraftLines({ draft, disabled, onChange }) {
  const editable = draft.preview.allowPartialInvoices;
  return (
    <WideTable label="Lines to invoice" minWidth={600}>
      <Table>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Line</Table.Th>
            <Table.Th ta="right">Quantity</Table.Th>
            <Table.Th ta="right">Unit price</Table.Th>
            <Table.Th ta="right">Amount</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {draft.lines.map((line) => (
            <Table.Tr key={line.soLine}>
              <Table.Td>
                {editable ? (
                  <Checkbox
                    checked={line.included}
                    disabled={disabled}
                    onChange={(event) => onChange(line.soLine, { included: event.currentTarget.checked })}
                    aria-label={`Invoice line ${line.soLine}, ${line.part}`}
                    label={<LineName line={line} />}
                  />
                ) : (
                  <LineName line={line} />
                )}
              </Table.Td>
              <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
                {editable ? (
                  <Quantity line={line} disabled={disabled} onChange={(qty) => onChange(line.soLine, { qty })} />
                ) : (
                  `${formatCount(line.qty)} ${line.unit}`
                )}
              </Table.Td>
              <Table.Td ta="right">
                <Money paise={line.unitPricePaise} />
              </Table.Td>
              <Table.Td ta="right">
                <Money paise={line.included ? linePaise(line) : 0} strong />
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </WideTable>
  );
}

/** @param {{ line: DraftLine }} props */
const LineName = ({ line }) => (
  <>
    <strong>{line.part}</strong> {line.description}
    {line.note && (
      <Text size="xs" c="dimmed">
        {line.note}
      </Text>
    )}
  </>
);

/** @param {{ line: DraftLine, disabled: boolean, onChange: (qty: number | string) => void }} props */
const Quantity = ({ line, disabled, onChange }) => (
  <>
    <NumberInput
      aria-label={`Quantity of line ${line.soLine}, ${line.part}`}
      value={line.qty}
      onChange={onChange}
      min={1}
      max={line.maxQty}
      clampBehavior="strict"
      allowDecimal={false}
      allowNegative={false}
      thousandSeparator=","
      thousandsGroupStyle="lakh"
      disabled={disabled || !line.included}
      size="xs"
      w="5.5rem"
      ml="auto"
    />
    <Text size="xs" c="dimmed">
      of {formatCount(line.maxQty)} {line.unit}
    </Text>
  </>
);
