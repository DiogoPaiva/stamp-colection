import { requestJson } from './httpClient';
import type { PageResult } from '../types/api';
import type { CollectionApiRow, CollectionStats, CollectionStamp } from '../types/collection';

export function getCollection(params: URLSearchParams): Promise<PageResult<CollectionApiRow>> {
  return requestJson(`/api/v1/collection?${params}`);
}

export function getStampList(params: URLSearchParams): Promise<PageResult<CollectionStamp>> {
  return requestJson(`/api/v1/stamps?${params}`);
}

export function getCollectionStats(): Promise<{ data: CollectionStats }> {
  return requestJson('/api/v1/collection/stats');
}

export function addCollectionEntry(body: unknown): Promise<{ data: { id: number } }> {
  return requestJson('/api/v1/collection', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

export function updateCollectionEntry(id: number, body: unknown): Promise<unknown> {
  return requestJson(`/api/v1/collection/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

export function deleteCollectionEntry(id: number): Promise<unknown> {
  return requestJson(`/api/v1/collection/${id}`, { method: 'DELETE' });
}

