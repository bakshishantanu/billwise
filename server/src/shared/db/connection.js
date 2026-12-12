import mongoose from 'mongoose';

/**
 * Opens a dedicated Mongoose connection (not the global default), so tests and
 * the app can each hold their own. Models are registered on this connection;
 * their collections and indexes are built by `prepareCollections`, not behind
 * the scenes, so nothing runs before a unique index exists.
 * @param {string} uri
 * @returns {Promise<import('mongoose').Connection>}
 */
export async function connectDb(uri) {
  return mongoose
    .createConnection(uri, { serverSelectionTimeoutMS: 5000, autoIndex: false, autoCreate: false })
    .asPromise();
}

/**
 * Creates the collection and indexes of every model registered so far. Safe to
 * run on every start.
 * @param {import('mongoose').Connection} connection
 */
export async function prepareCollections(connection) {
  for (const model of Object.values(connection.models)) {
    await model.createCollection();
    await model.createIndexes();
  }
}

/**
 * True when the database answers a ping. Never throws.
 * @param {import('mongoose').Connection} connection
 * @returns {Promise<boolean>}
 */
export async function isDbUp(connection) {
  if (connection.readyState !== mongoose.ConnectionStates.connected || !connection.db) {
    return false;
  }
  try {
    await connection.db.admin().ping();
    return true;
  } catch {
    return false;
  }
}
