declare global {
  namespace Express {
    interface Request {
      /** Checked input: request parts from `validate()`, uploaded files from an upload middleware. */
      valid: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
        files?: Array<{ fileName: string; content: Buffer }>;
      };
    }
  }
}

export {};
