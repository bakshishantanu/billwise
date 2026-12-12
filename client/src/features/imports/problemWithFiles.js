/** The server's limits, checked here too so that nobody waits for an upload that will be refused. */
const MAX_FILES = 10;
const MAX_MEGABYTES = 2;

/**
 * @param {Array<Pick<File, 'name' | 'size'>>} files
 * @returns {string | null} why these files can't be uploaded together
 */
export function problemWithFiles(files) {
  if (files.length > MAX_FILES) {
    return `Upload at most ${MAX_FILES} files at a time.`;
  }
  const other = files.find(({ name }) => !/\.csv$/i.test(name));
  if (other) {
    return `${other.name} is not a .csv file.`;
  }
  const large = files.find(({ size }) => size > MAX_MEGABYTES * 1024 * 1024);
  return large ? `${large.name} is larger than ${MAX_MEGABYTES} MB.` : null;
}
