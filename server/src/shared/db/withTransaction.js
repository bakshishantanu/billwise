/**
 * Runs `work` inside one MongoDB transaction: every write made with the given
 * session commits together, or none do if `work` throws (ADR-0004).
 *
 * The driver retries `work` on transient transaction errors, so `work` must be
 * safe to run more than once: write through the session only, with no side
 * effects outside the database. Read through it too, unless a write made first
 * already keeps others out, as the invoice counter does (design §7.4).
 *
 * @template T
 * @param {import('mongoose').Connection} connection
 * @param {(session: import('mongoose').ClientSession) => Promise<T>} work
 * @returns {Promise<T>}
 */
export async function withTransaction(connection, work) {
  const session = await connection.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}
