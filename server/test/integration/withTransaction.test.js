import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDb } from '../../src/shared/db/connection.js';
import { withTransaction } from '../../src/shared/db/withTransaction.js';
import { memoryDbUri } from '../support/testEnv.js';

describe('withTransaction (memory replica set)', () => {
  /** @type {import('mongoose').Connection} */
  let connection;
  /** @type {import('mongodb').Collection} */
  let things;

  beforeAll(async () => {
    connection = await connectDb(memoryDbUri('transactions'));
    things = connection.collection('things');
    await connection.createCollection('things');
  });

  beforeEach(async () => {
    await things.deleteMany({});
  });

  afterAll(async () => {
    await connection.close();
  });

  it('commits every write and returns the work result when the work succeeds', async () => {
    const result = await withTransaction(connection, async (session) => {
      await things.insertOne({ name: 'first' }, { session });
      await things.insertOne({ name: 'second' }, { session });
      return 'done';
    });

    expect(result).toBe('done');
    expect(await things.countDocuments()).toBe(2);
  });

  it('rolls back every write and rethrows when the work throws', async () => {
    const failure = withTransaction(connection, async (session) => {
      await things.insertOne({ name: 'first' }, { session });
      throw new Error('second step failed');
    });

    await expect(failure).rejects.toThrow('second step failed');
    expect(await things.countDocuments()).toBe(0);
  });
});
