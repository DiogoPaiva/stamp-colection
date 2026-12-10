import type { CatalogueStats, Country, Stamp } from '../types/catalogue';
import type { PageResult } from '../types/api';
import { requestJson } from './httpClient';

export type { PageResult } from '../types/api';

export function getCatalogueTree(): Promise<{ data: Country[] }> {
  return requestJson('/api/v1/catalogue/tree');
}

export function getCatalogueStats(): Promise<{ data: CatalogueStats }> {
  return requestJson('/api/v1/catalogue/stats');
}

export function getCatalogueStamps(params: URLSearchParams, signal?: AbortSignal): Promise<PageResult<Stamp>> {
  return requestJson(`/api/v1/catalogue/stamps?${params}`, { signal });
}

export function getStampOptions(params: URLSearchParams): Promise<PageResult<Record<string, unknown>>> {
  return requestJson(`/api/v1/stamps?${params}`);
}

