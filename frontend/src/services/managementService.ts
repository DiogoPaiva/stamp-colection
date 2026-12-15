import type { PageResult } from '../types/api';
import { requestJson } from './httpClient';

export function listCatalogueResource<T>(resource: string, params: URLSearchParams, signal?: AbortSignal): Promise<PageResult<T>> {
  return requestJson(`/api/v1/${resource}?${params}`, { signal });
}

export function saveCatalogueResource(resource: string, id: number | null, method: 'POST' | 'PUT', body: unknown): Promise<unknown> {
  return requestJson(`/api/v1/${resource}${id === null ? '' : `/${id}`}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

export function deleteCatalogueResource(resource: string, id: number): Promise<unknown> {
  return requestJson(`/api/v1/${resource}/${id}`, { method: 'DELETE' });
}
