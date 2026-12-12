/**
 * The ports of the auth use cases: plain objects passed in by `app.js`.
 */

/** @typedef {import('../domain/permissions.js').Role} Role */

/** @typedef {{ id: string, name: string, email: string, role: Role }} User never carries the password hash */

/** @typedef {{ id: string, role: Role }} Identity who is calling, as a token says */

/**
 * @typedef {object} Users
 * @property {(email: string) => Promise<{ user: User, passwordHash: string } | null>} findCredentials
 *   by lowercase email; only the login use case may ask for this
 * @property {(id: string) => Promise<User | null>} findById
 * @property {(ids: string[]) => Promise<User[]>} findByIds
 */

/**
 * A null hash (no such user) never matches but takes as long as a real one, so
 * the time taken doesn't reveal which emails exist.
 * @typedef {(password: string, passwordHash: string | null) => Promise<boolean>} PasswordMatches
 */

/**
 * @typedef {object} Tokens
 * @property {(identity: Identity) => string} issue
 * @property {(token: string) => Identity | null} read null when the token is malformed, expired or not signed by us
 */

export {};
