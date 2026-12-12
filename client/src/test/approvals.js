/** @returns {import('../shared/queries.js').ApprovalListView['items'][number]} one approval, as the API answers it */
export const approval = (changes = {}) => ({
  id: '65f000000000000000000001',
  soNumber: 'SO-5003',
  soLine: 1,
  orderedPart: 'PH-MTR',
  substitutePart: 'PH-MTR-B',
  approvedBy: 'Prakash Naik',
  approvedOn: '2026-11-24',
  recordedBy: { id: 'u1', name: 'Neha Kulkarni' },
  sourceNote: 'Phone call',
  active: true,
  ...changes,
});

/** One page of them. */
export const approvalList = (items, total = items.length) => ({ items, page: 1, pageSize: 20, total });
