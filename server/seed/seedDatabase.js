import { userModel } from '../src/modules/auth/adapters/userModel.js';
import { counterModel } from '../src/modules/billing/adapters/counterModel.js';
import { loadSeed } from './loadSeed.js';

/** @typedef {Parameters<typeof loadSeed>[0]} SeedDeps */

/**
 * Loads the demo data into an empty database. Never deletes anything.
 * @param {SeedDeps} deps
 * @returns {Promise<string>} what happened, for the person who ran it
 */
export async function seedIfEmpty(deps) {
  // loadSeed writes the invoice counter last, so it only exists once everything does.
  if (await counterModel(deps.connection).exists({})) {
    return 'The demo data is already loaded. Nothing was changed.';
  }
  if (await userModel(deps.connection).exists({})) {
    throw new Error(
      'The demo data is only partly loaded. Run `npm run seed:reset` to delete it and load it again. Nothing was changed.',
    );
  }
  await loadSeed(deps);
  return 'Demo data loaded.';
}

/**
 * Deletes all Billwise data, then loads the demo data.
 * @param {SeedDeps} deps
 * @returns {Promise<string>} what happened, for the person who ran it
 */
export async function resetAndSeed(deps) {
  const { connection } = deps;
  const counters = counterModel(connection);
  const users = userModel(connection);
  const others = Object.values(connection.models).filter((model) => model !== counters && model !== users);
  // Counter first, users last: a reset cut off halfway then counts as partly loaded, never as loaded or empty.
  for (const model of [counters, ...others, users]) {
    await model.deleteMany({});
  }
  await loadSeed(deps);
  return 'All data deleted and the demo data loaded again.';
}
