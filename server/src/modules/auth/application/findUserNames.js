/**
 * Lets other modules name a set of users; the result is keyed by user id.
 * @param {{ users: Pick<import('./ports.js').Users, 'findByIds'> }} ports
 */
export function createFindUserNames({ users }) {
  return async (/** @type {string[]} */ ids) => {
    const found = await users.findByIds(ids);
    return new Map(found.map(({ id, name }) => [id, name]));
  };
}
