import { DEFAULT_PAGE, DEFAULT_PAGE_LIMIT } from "@/app/config/constants";

export function withPagination(
  path: string,
  page = DEFAULT_PAGE,
  limit = DEFAULT_PAGE_LIMIT,
): string {
  const search = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return `${path}?${search.toString()}`;
}
