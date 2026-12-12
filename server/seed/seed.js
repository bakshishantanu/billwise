// Loads the demo data into the database in MONGO_URI.
//   node seed/seed.js --if-empty   only into an empty database (Docker start)
//   node seed/seed.js --reset      deletes all Billwise data first
import { wireUseCases } from '../src/app.js';
import { loadConfig } from '../src/shared/config.js';
import { connectDb, prepareCollections } from '../src/shared/db/connection.js';
import { createLogger } from '../src/shared/logger.js';
import { resetAndSeed, seedIfEmpty } from './seedDatabase.js';

/** @type {Record<string, typeof seedIfEmpty>} */
const COMMANDS = { '--if-empty': seedIfEmpty, '--reset': resetAndSeed };

const command = COMMANDS[process.argv[2]];
if (command) {
  await run(command);
} else {
  process.stderr.write('Usage: node seed/seed.js --if-empty | --reset\n');
  process.exitCode = 1;
}

/** @param {typeof seedIfEmpty} seed */
async function run(seed) {
  const { mongoUri, jwtSecret, logLevel } = loadConfig(process.env);
  const connection = await connectDb(mongoUri);
  try {
    process.stdout.write(`Database: ${connection.name}\n`);
    const useCases = wireUseCases({ connection, logger: createLogger(logLevel), jwtSecret });
    await prepareCollections(connection);
    process.stdout.write(`${await seed({ connection, useCases })}\n`);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  } finally {
    await connection.close();
  }
}
