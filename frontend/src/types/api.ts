export type PageResult<T> = {
  data: T[];
  meta: { page: number; per_page: number; total: number; [key: string]: unknown };
};
