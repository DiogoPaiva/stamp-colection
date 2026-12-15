import { requestJson } from './httpClient';
import type { PageResult } from '../types/api';
import type { BatchDetail, ImportBatch } from '../types/imports';

export function listImportBatches(params: URLSearchParams, signal?: AbortSignal): Promise<PageResult<ImportBatch>> {
  return requestJson(`/api/v1/import-batches?${params}`, { signal });
}

export function getImportBatch(id: number, params: URLSearchParams, signal?: AbortSignal): Promise<{ data: BatchDetail }> {
  return requestJson(`/api/v1/import-batches/${id}?${params}`, { signal });
}

export function applyImportRecord(id: number, body: unknown): Promise<unknown> {
  return requestJson(`/api/v1/import-records/${id}/apply`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

export function updateImportRecord(id: number, body: unknown): Promise<unknown> {
  return requestJson(`/api/v1/import-records/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
