import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../shared/api.js';
import { refreshBilling } from '../../shared/queries.js';

/** @typedef {import('../../shared/queries.js').Customer['policy']} BillingPolicy */

/**
 * What is filled in differently from the stored policy. The days are text
 * while they are no number; the server says what is wrong with them.
 * @typedef {{ allowPartialInvoices?: boolean, paymentTermsDays?: number | string }} PolicyEdits
 */

/**
 * Saves a customer's billing policy with these edits. It decides what can be
 * billed, so every figure is fetched again; after a failure too, because the
 * change may have arrived.
 * @param {string} code
 * @param {BillingPolicy} policy as stored
 */
export function useSavePolicy(code, policy) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (/** @type {PolicyEdits} */ edits) =>
      apiFetch(`/api/customers/${encodeURIComponent(code)}/policy`, { method: 'PATCH', body: { ...policy, ...edits } }),
    onSettled: () => void refreshBilling(queryClient),
  });
}

/**
 * The server's words about the days; undefined when it failed for another reason.
 * @param {import('../../shared/api.js').ApiError | null} error
 * @returns {string | undefined}
 */
export const problemWithDays = (error) => error?.details.find(({ path }) => path === 'body.paymentTermsDays')?.message;
