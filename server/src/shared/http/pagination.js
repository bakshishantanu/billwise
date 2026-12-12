import { z } from 'zod';

/** Query of every paged list; the response is `{ items, page, pageSize, total }` (design §7.8). */
export const PageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
