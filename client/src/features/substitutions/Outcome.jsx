import { Anchor } from '@mantine/core';
import { useEffect, useRef } from 'react';
import { Notice } from '../../shared/components/Notice.jsx';
import { PageLink } from '../../shared/components/PageLink.jsx';

/**
 * What was just recorded or revoked. It takes the focus from the window that
 * closed, and a screen reader says it.
 * @param {{ approval: import('./useChangeApprovals.js').Approval }} props
 */
export function Outcome({ approval: { soNumber, soLine, substitutePart, active } }) {
  const outcome = useRef(/** @type {HTMLDivElement | null} */ (null));
  useEffect(() => outcome.current?.focus(), []);
  const line = `${soNumber}, line ${soLine}`;
  const text = active ? `${substitutePart} is approved for ${line}.` : `The approval of ${substitutePart} for ${line} is revoked.`;
  return (
    <div ref={outcome} tabIndex={-1} role="status" aria-label={text}>
      <Notice role="presentation">
        {text}{' '}
        <Anchor component={PageLink} to={`/orders/${soNumber}`} size="sm" underline="always">
          Open {soNumber}
        </Anchor>
      </Notice>
    </div>
  );
}
