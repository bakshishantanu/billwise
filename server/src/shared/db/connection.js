import mongoose from 'mongoose';

/**
 * Opens a dedicated Mongoose connection (not the global default), so tests and
 * the app can each hold their own. Models are registered on this connection.
 * @param {string} uri
 * @returns {Promise<import('mongoose').Connection>}
 */
export async function connectDb(uri) {
  return mongoose.createConnection(uri, { serverSelectionTimeoutMS: 5000 }).asPromise();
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
