import { Anchor } from '@mantine/core';
import { Outcome } from '../../shared/components/Outcome.jsx';
import { OnwardLink } from '../../shared/components/PageLink.jsx';

/**
 * What was just recorded or revoked, with a way to its order.
 * @param {{ approval: import('./useChangeApprovals.js').Approval }} props
 */
export function ApprovalOutcome({ approval: { soNumber, soLine, substitutePart, active } }) {
  const line = `${soNumber}, line ${soLine}`;
  return (
    <Outcome text={active ? `${substitutePart} is approved for ${line}.` : `The approval of ${substitutePart} for ${line} is revoked.`}>
      <Anchor component={OnwardLink} to={`/orders/${soNumber}`} size="sm" underline="always">
        Open {soNumber}
      </Anchor>
    </Outcome>
  );
}
