import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../shared/api.js';
import { refreshBilling } from '../../shared/queries.js';
import { toRequest } from './approvalForm.js';

/** @typedef {import('../../shared/queries.js').ApprovalListView['items'][number]} Approval */

const CHANGE = ['change-approvals'];

/** True while a change is on its way to the server. */
export const useIsSending = () => useIsMutating({ mutationKey: CHANGE }) > 0;

/**
 * An approval changes what can be billed, so every figure is fetched again;
 * after a failure too, because then something has changed that the page didn't know.
 * @template Input
 * @param {(input: Input) => Promise<Approval>} send
 */
function useChange(send) {
  const queryClient = useQueryClient();
  return useMutation({ mutationKey: CHANGE, mutationFn: send, onSettled: () => void refreshBilling(queryClient) });
}

export const useRecordApproval = () =>
  useChange((/** @type {import('./approvalForm.js').ApprovalFields} */ fields) =>
    apiFetch('/api/substitutions', { method: 'POST', body: toRequest(fields) }),
  );

export const useRevokeApproval = () =>
  useChange((/** @type {Approval} */ { id }) => apiFetch(`/api/substitutions/${id}/revoke`, { method: 'POST' }));
