import { loadSeed } from '../../seed/loadSeed.js';
import { startTestApp } from './testApp.js';

/**
 * The real app on a database of its own, filled with the seed data.
 * @param {string} dbName
 * @param {Parameters<typeof startTestApp>[1]} [options]
 */
export async function startSeededApp(dbName, options) {
  const api = await startTestApp(dbName, options);
  await loadSeed(api);
  const users = await api.connection.model('User').find().lean();

  /** @param {string} firstName e.g. "rohan" */
  const user = (firstName) => {
    const { _id, role } = users.find(({ email }) => email.startsWith(`${firstName}@`));
    return { id: _id.toString(), role };
  };

  return {
    ...api,
    user,
    /**
     * Requests from a seeded user, e.g. `api.signedIn('rohan').get('/api/orders')`.
     * @param {string} firstName
     */
    signedIn: (firstName) => api.as(user(firstName).role, user(firstName).id),
  };
}
