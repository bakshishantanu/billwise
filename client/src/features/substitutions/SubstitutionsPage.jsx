import { Button, Group, Stack, Title } from '@mantine/core';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { ActionWindow, isByKeyboard } from '../../shared/components/ActionWindow.jsx';
import { ApprovalForm } from './ApprovalForm.jsx';
import { ApprovalList } from './ApprovalList.jsx';
import { ApprovalOutcome } from './Outcome.jsx';
import { RevokeQuestion } from './RevokeQuestion.jsx';
import { useIsSending } from './useChangeApprovals.js';

/** @typedef {import('./useChangeApprovals.js').Approval} Approval */

/**
 * The form is open while the address names an order, even an empty one. So
 * another page can link to it: `/substitutions?order=SO-5011&line=1&part=UPS-1K5`.
 */
function useFormLink() {
  const [link, setLink] = useSearchParams();
  const stayHere = { replace: true, preventScrollReset: true };
  return {
    link,
    opened: link.has('order'),
    open: () => setLink({ ...Object.fromEntries(link), order: '' }, stayHere),
    close: () => setLink(link.has('page') ? { page: link.get('page') } : {}, stayHere),
  };
}

/** Which other parts customers agreed to; recording such an approval, and taking one back. */
export function SubstitutionsPage() {
  const form = useFormLink();
  // Kept while its window closes, so the words don't vanish before the window does.
  const [revoking, setRevoking] = useState(/** @type {Approval | null} */ (null));
  const [asking, setAsking] = useState(false);
  const [still, setStill] = useState(true);
  const [outcome, setOutcome] = useState(/** @type {Approval | null} */ (null));
  const behaviour = { still, sending: useIsSending(), returnFocus: outcome === null };

  /** @param {import('react').MouseEvent} event */
  function startOver(event) {
    setStill(isByKeyboard(event));
    setOutcome(null);
  }

  return (
    <Stack>
      <Group justify="space-between">
        <Title order={1}>Substitute approvals</Title>
        <Button
          onClick={(event) => {
            startOver(event);
            form.open();
          }}
        >
          Record approval
        </Button>
      </Group>
      {outcome && <ApprovalOutcome approval={outcome} />}
      <ApprovalList
        onRevoke={(approval, event) => {
          startOver(event);
          setRevoking(approval);
          setAsking(true);
        }}
      />
      <ActionWindow {...behaviour} opened={form.opened} onClose={form.close} title="Record an approval" size="36rem">
        <ApprovalForm
          link={form.link}
          onRecorded={(approval) => {
            setOutcome(approval);
            form.close();
          }}
        />
      </ActionWindow>
      <ActionWindow {...behaviour} opened={asking} onClose={() => setAsking(false)} title="Revoke this approval?" size="30rem">
        <RevokeQuestion
          approval={revoking}
          onKeep={() => setAsking(false)}
          onRevoked={(approval) => {
            setOutcome(approval);
            setAsking(false);
          }}
        />
      </ActionWindow>
    </Stack>
  );
}
