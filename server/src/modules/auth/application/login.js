import { AppError } from '../../../shared/errors.js';

/**
 * Signs a user in with their email and password.
 * @param {{
 *   users: import('./ports.js').Users,
 *   passwordMatches: import('./ports.js').PasswordMatches,
 *   tokens: import('./ports.js').Tokens
 * }} ports
 */
export function createLogin({ users, passwordMatches, tokens }) {
  return async (/** @type {{ email: string, password: string }} */ { email, password }) => {
    const found = await users.findCredentials(email);
    const matches = await passwordMatches(password, found?.passwordHash ?? null);
    if (!found || !matches) {
      // The same answer either way: it must not reveal which emails exist.
      throw new AppError('INVALID_CREDENTIALS', 'The email or password is wrong.', { status: 401 });
    }
    return { token: tokens.issue(found.user), user: found.user };
  };
}
