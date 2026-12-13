import multer from 'multer';
import { AppError } from '../../../shared/errors.js';

const MAX_FILES = 10;
const MAX_MEGABYTES = 2;

/** @param {string} message */
const invalidUpload = (message) => new AppError('VALIDATION_FAILED', message, { status: 422 });

const NO_FILES = 'Choose at least one .csv file, sent in the field "files".';

/** @type {Record<string, string>} multer's error codes, in the user's words */
const UPLOAD_PROBLEMS = {
  LIMIT_FILE_COUNT: `Upload at most ${MAX_FILES} files at a time.`,
  LIMIT_FILE_SIZE: `Each file may be at most ${MAX_MEGABYTES} MB.`,
  LIMIT_UNEXPECTED_FILE: NO_FILES,
  LIMIT_FIELD_COUNT: 'Send only files, without any other form fields.',
};

const parseUpload = multer({
  storage: multer.memoryStorage(),
  // Without `fields`, multer keeps any number of text fields in memory, up to 1 MB each.
  limits: { files: MAX_FILES, fileSize: MAX_MEGABYTES * 1024 * 1024, fields: 0 },
  fileFilter(_req, file, accept) {
    if (/\.csv$/i.test(file.originalname)) {
      accept(null, true);
    } else {
      accept(invalidUpload(`${file.originalname} is not a .csv file.`));
    }
  },
}).array('files');

/**
 * Reads the CSV files of a multipart request into `req.valid.files`, at least
 * one. Files stay in memory, so whatever goes wrong here is the request's
 * fault: a 422.
 * @type {import('express').RequestHandler}
 */
export function receiveCsvFiles(req, res, next) {
  parseUpload(req, res, (/** @type {any} */ error) => {
    if (error instanceof AppError) {
      next(error);
    } else if (error) {
      next(invalidUpload(UPLOAD_PROBLEMS[error.code] ?? 'The upload could not be read. Please try again.'));
    } else if (!req.files?.length) {
      next(invalidUpload(NO_FILES));
    } else {
      const files = req.files.map((/** @type {any} */ file) => ({
        fileName: file.originalname,
        content: file.buffer,
      }));
      req.valid = { files };
      next();
    }
  });
}
