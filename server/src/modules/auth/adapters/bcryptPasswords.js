import bcrypt from 'bcryptjs';

const COST = 10;

/** A hash of a random text nobody knows, at the same cost as a real one. */
const DUMMY_HASH = '$2b$10$/6fclaa.bi4wpHBJQ6oUG.2s8CktZR3dLfhHKr./Zcr71YJFPQ0sO';

/** @param {string} password */
export const hashPassword = (password) => bcrypt.hash(password, COST);

/** @type {import('../application/ports.js').PasswordMatches} */
export async function passwordMatches(password, passwordHash) {
  const matches = await bcrypt.compare(password, passwordHash ?? DUMMY_HASH);
  return matches && passwordHash !== null;
}
