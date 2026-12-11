declare global {
  namespace Express {
    interface Request {
      /** Values parsed by the `validate()` middleware, by request part. */
      valid: { body?: unknown; query?: unknown; params?: unknown };
    }
  }
}

export {};
