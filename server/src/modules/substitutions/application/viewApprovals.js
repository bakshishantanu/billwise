/**
 * What the substitutions API answers for one approval.
 * @typedef {Omit<import('./ports.js').StoredApproval, 'recordedBy'> & { recordedBy: { id: string, name: string } }} ApprovalView
 */

/**
 * Puts the names of the people who recorded them on approvals.
 * @param {{ findUserNames: (ids: string[]) => Promise<Map<string, string>> }} deps
 */
export function createViewApprovals({ findUserNames }) {
  /**
   * @param {import('./ports.js').StoredApproval[]} approvals
   * @returns {Promise<ApprovalView[]>}
   */
  return async (approvals) => {
    const names = await findUserNames([...new Set(approvals.map(({ recordedBy }) => recordedBy))]);
    return approvals.map(({ recordedBy, ...approval }) => ({
      ...approval,
      recordedBy: { id: recordedBy, name: names.get(recordedBy) ?? recordedBy },
    }));
  };
}
