export type PaginationQueryDto = {
  page?: number;
  limit?: number;
};

export type PaginatedDto<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
};
