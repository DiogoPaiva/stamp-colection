import type { CatalogueStats, Country, Stamp } from '../types/catalogue';
import type { PageResult } from '../types/api';
import { requestJson } from './httpClient';

export type EditableStamp = Stamp & {
  denomination: string | number | null;
  currency_code: string | null;
  catalogue_value: string | number | null;
  catalogue_value_source: string | null;
  catalogue_value_year: number | null;
  collector_value: string | number | null;
  collector_value_source: string | null;
  collector_value_year: number | null;
  surcharge: string | number | null;
  colour_description: string | null;
  printing_process: string | null;
  designer: string | null;
  engraver: string | null;
  printer: string | null;
  technical_notes: string | null;
  record_status: 'draft' | 'reviewed' | 'published';
};

export type { PageResult } from '../types/api';

export function getCatalogueTree(signal?: AbortSignal): Promise<{ data: Country[] }> {
  return requestJson('/api/v1/catalogue/tree', { signal });
}

export function getCatalogueStats(signal?: AbortSignal): Promise<{ data: CatalogueStats }> {
  return requestJson('/api/v1/catalogue/stats', { signal });
}

export function getCatalogueStamps(params: URLSearchParams, signal?: AbortSignal): Promise<PageResult<Stamp>> {
  return requestJson(`/api/v1/catalogue/stamps?${params}`, { signal });
}

export function getCatalogueStamp(id: number, signal?: AbortSignal): Promise<{ data: EditableStamp }> {
  return requestJson(`/api/v1/stamps/${id}`, { signal });
}

export function getStampOptions(params: URLSearchParams, signal?: AbortSignal): Promise<PageResult<Record<string, unknown>>> {
  return requestJson(`/api/v1/stamps?${params}`, { signal });
}

