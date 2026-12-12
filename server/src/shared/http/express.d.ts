declare global {
  namespace Express {
    interface Request {
      /** Who is calling; set by `requireSignIn` and `requirePermission`. */
      user: { id: string; role: string };
      /** Checked input: request parts from `validate()`, uploaded files from an upload middleware. */
      valid: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
        headers?: unknown;
        files?: Array<{ fileName: string; content: Buffer }>;
      };
    }
  }
}

export {};
