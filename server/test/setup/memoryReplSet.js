import { MongoMemoryReplSet } from 'mongodb-memory-server';

/**
 * Starts one single-node in-memory replica set for the whole test run, so
 * transactions work exactly as they do on the Docker `rs0` set (ADR-0004).
 * Test files read the URI with `inject('mongoUri')` and pick their own database.
 * @param {import('vitest/node').TestProject} project
 */
export default async function setup(project) {
  const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  project.provide('mongoUri', replSet.getUri());
  return async () => {
    await replSet.stop();
  };
}
