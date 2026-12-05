export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginationResult {
  page: number;
  limit: number;
  offset: number;
}

export function parsePagination(params: PaginationParams, defaultLimit = 20, maxLimit = 100): PaginationResult {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number(params.limit) || defaultLimit));
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

