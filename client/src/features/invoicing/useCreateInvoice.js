import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../shared/api.js';
import { refreshBilling } from '../../shared/queries.js';
import { chosenLines } from './draft.js';

const CREATE = ['create-invoice'];

/** True while an invoice is on its way to the server. */
export const useIsCreating = () => useIsMutating({ mutationKey: CREATE }) > 0;

/**
 * Creates the invoice of a draft. The draft's key makes a repeat harmless: the
 * server answers with the invoice it already created.
 */
export function useCreateInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: CREATE,
    mutationFn: /** @param {import('./draft.js').Draft} draft @returns {Promise<import('../../shared/queries.js').InvoiceView>} */ (
      draft,
    ) =>
      apiFetch('/api/invoices', {
        method: 'POST',
        headers: { 'Idempotency-Key': draft.key },
        body: { soNumber: draft.preview.soNumber, lines: chosenLines(draft) },
      }),
    // After a failure too: the figures changed, or the invoice exists and only the answer got lost.
    onSettled: () => void refreshBilling(queryClient),
  });
}
