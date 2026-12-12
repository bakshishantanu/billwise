/**
 * Following import jobs, and cleaning up after a restart.
 * @param {{ files: import('./ports.js').ShipmentFiles }} ports
 */
export function createImportJobs({ files }) {
  return {
    getImportJob: files.findById,
    listImportJobs: files.list,
    /**
     * Run once on start, before any upload is accepted. Queued files live in
     * memory, so a job cut off by a restart can never finish (design §7.3 step 8).
     * @returns how many jobs were failed
     */
    failStuckImports: () => files.failUnfinished('server restarted, please re-upload'),
  };
}
