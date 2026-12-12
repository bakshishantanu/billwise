import { describe, expect, it } from 'vitest';
import { problemWithFiles } from './problemWithFiles.js';

const file = (name, size = 100) => ({ name, size });

describe('files to upload', () => {
  it('accepts up to ten .csv files of 2 MB', () => {
    const files = Array.from({ length: 10 }, (_, number) => file(`vega_${number}.CSV`, 2 * 1024 * 1024));
    expect(problemWithFiles(files)).toBeNull();
  });

  it('refuses another kind of file, by name', () => {
    expect(problemWithFiles([file('vega.csv'), file('notes.txt')])).toBe('notes.txt is not a .csv file.');
  });

  it('refuses a file that is too large, by name', () => {
    expect(problemWithFiles([file('vega.csv', 2 * 1024 * 1024 + 1)])).toBe('vega.csv is larger than 2 MB.');
  });

  it('refuses more than ten files', () => {
    expect(problemWithFiles(Array.from({ length: 11 }, () => file('vega.csv')))).toBe('Upload at most 10 files at a time.');
  });
});
