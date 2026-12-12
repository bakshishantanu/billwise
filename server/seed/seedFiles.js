/** Reads the files under `data/`: the seed data set and the demo uploads. */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';

export const DATA_DIR = path.resolve(import.meta.dirname, '../../data');
export const SEED_DIR = path.join(DATA_DIR, 'seed');
const SHIPMENT_FILE = /^[a-z]+_(\d{4}-\d{2}-\d{2})\.csv$/;

/**
 * @param {string} file full path
 * @returns {Array<Record<string, string>>}
 */
export function readCsv(file) {
  return parse(readFileSync(file, 'utf8'), { columns: true, skip_empty_lines: true, trim: true });
}

/** @param {string} name a CSV file in `data/seed` */
export const readSeedCsv = (name) => readCsv(path.join(SEED_DIR, name));

/**
 * @param {string} name a JSON file in `data/seed`
 * @returns {any}
 */
export const readSeedJson = (name) => JSON.parse(readFileSync(path.join(SEED_DIR, name), 'utf8'));

/**
 * The date in a shipment file's name, or "" when it isn't a shipment file.
 * @param {string} file
 */
export const shipmentFileDate = (file) => SHIPMENT_FILE.exec(path.basename(file))?.[1] ?? '';

/** Full paths of the seed shipment files, in file-date order. */
export const seedShipmentFiles = () =>
  readdirSync(SEED_DIR)
    .filter((name) => shipmentFileDate(name) !== '')
    .toSorted((a, b) => shipmentFileDate(a).localeCompare(shipmentFileDate(b)) || a.localeCompare(b))
    .map((name) => path.join(SEED_DIR, name));
