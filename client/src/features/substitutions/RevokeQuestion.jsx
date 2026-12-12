import { Button, Group, Stack, Text } from '@mantine/core';
import { Problem } from '../../shared/components/Problem.jsx';
import { useRevokeApproval } from './useChangeApprovals.js';

/**
 * Asks before an approval is taken back, and says what that does.
 * @param {{
 *   approval: import('./useChangeApprovals.js').Approval,
 *   onRevoked: (approval: import('./useChangeApprovals.js').Approval) => void,
 *   onKeep: () => void,
 * }} props
 */
export function RevokeQuestion({ approval, onRevoked, onKeep }) {
  const revoke = useRevokeApproval();
  return (
    <Stack>
      {revoke.error && <Problem title={revoke.error.message} />}
      <Text size="sm">
        {approval.approvedBy} agreed to <strong>{approval.substitutePart}</strong> for{' '}
        <strong style={{ whiteSpace: 'nowrap' }}>
          {approval.soNumber}, line {approval.soLine}
        </strong>
        . Without that, what shipped of it is held and can’t be invoiced. The approval stays in the list as revoked.
      </Text>
      <Group justify="flex-end">
        <Button variant="default" onClick={onKeep} disabled={revoke.isPending}>
          Keep it
        </Button>
        <Button onClick={() => revoke.mutate(approval, { onSuccess: onRevoked })} loading={revoke.isPending}>
          Revoke approval
        </Button>
      </Group>
    </Stack>
  );
}
