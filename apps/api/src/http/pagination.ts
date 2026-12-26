import { z } from "zod";
import { DEFAULT_PAGE, DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from "../constants/index.js";

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(DEFAULT_PAGE).default(DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export type PageSlice = {
  skip: number;
  take: number;
};

export type Page<T> = {
  items: T[];
  total: number;
};

export type Paginated<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
};

export function toPageSlice(query: PaginationQuery): PageSlice {
  return {
    skip: (query.page - DEFAULT_PAGE) * query.limit,
    take: query.limit,
  };
}

export function toPaginated<T>(
  page: Page<T>,
  query: PaginationQuery,
): Paginated<T> {
  return {
    items: page.items,
    page: query.page,
    limit: query.limit,
    total: page.total,
  };
}

export function readPaginationQuery(validatedQuery: unknown): PaginationQuery {
  return paginationQuerySchema.parse(validatedQuery ?? {});
}
