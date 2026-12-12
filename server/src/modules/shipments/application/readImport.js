/**
 * Reads one import for the person following it: the job, and what the rules
 * engine says now about the lines it shipped against.
 * @param {{
 *   files: Pick<import('./ports.js').ShipmentFiles, 'findById'>,
 *   findLineWarnings: import('./ports.js').FindLineWarnings
 * }} ports
 */
export function createReadImport({ files, findLineWarnings }) {
  /**
   * @param {import('./ports.js').Viewer} viewer
   * @param {string} fileId
   * @returns {Promise<import('./ports.js').ImportJob & { lineWarnings: import('./ports.js').LineWarning[] } | null>}
   */
  return async (viewer, fileId) => {
    const job = await files.findById(fileId);
    if (!job) {
      return null;
    }
    // Only a completed import has stored lines, and the screen polls this until then.
    const lineWarnings = job.status === 'completed' ? await findLineWarnings(viewer, fileId) : [];
    return { ...job, lineWarnings };
  };
}
