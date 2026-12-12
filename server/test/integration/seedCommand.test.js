import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resetAndSeed, seedIfEmpty } from '../../seed/seedDatabase.js';
import { startTestApp } from '../support/testApp.js';

describe('the seed command', () => {
  /** @type {Awaited<ReturnType<typeof startTestApp>>} */
  let api;
  const model = (name) => api.connection.model(name);

  beforeAll(async () => {
    api = await startTestApp('seed-command');
  });
  beforeEach(() => api.clearDatabase());
  afterAll(() => api.connection.close());

  it('loads the demo data into an empty database', async () => {
    const message = await seedIfEmpty(api);

    expect(message).toMatch(/loaded/i);
    expect(await model('User').countDocuments()).toBe(6);
    expect(await model('Counter').countDocuments()).toBe(1);
  });

  it('leaves a loaded database as it is', async () => {
    await seedIfEmpty(api);
    await model('SalesOrder').deleteOne({ soNumber: 'SO-5001' });

    expect(await seedIfEmpty(api)).toMatch(/already loaded/i);
    expect(await model('SalesOrder').countDocuments()).toBe(10);
  });

  it('refuses a half-loaded database and says how to start over', async () => {
    await seedIfEmpty(api);
    await model('Counter').deleteMany({});

    await expect(seedIfEmpty(api)).rejects.toThrow(/only partly loaded.*npm run seed:reset/i);
    expect(await model('SalesOrder').countDocuments()).toBe(11);
  });

  it('resets to the demo data alone', async () => {
    await seedIfEmpty(api);
    await model('SalesOrder').deleteOne({ soNumber: 'SO-5001' });
    await model('Counter').updateOne({}, { seq: 2000 });

    await resetAndSeed(api);

    expect(await model('SalesOrder').countDocuments()).toBe(11);
    expect(await model('Counter').findOne()).toMatchObject({ seq: 1002 });
    expect(await model('User').countDocuments()).toBe(6);
  });
});
