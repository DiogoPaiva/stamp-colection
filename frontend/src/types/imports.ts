export type ImportBatch = { id: number; started_at: string; batch_status: string; source_title: string; source_url: string; record_count: number; pending_count: number; applied_count: number; rejected_count: number };

export type ImportCandidate = {
  id: number;
  external_identifier: string | null;
  validation_status: string;
  target_issue_id: number | null;
  payload: { title: string; fields?: Record<string, string | null>; listing_excerpt?: string | null; images?: { url: string; local_path: string | null; alt: string | null }[]; source?: { url: string; accessed_at: string; licence_name: string | null } };
};

export type BatchDetail = { batch: ImportBatch & { licence_name: string | null; usage_notes: string | null }; records: ImportCandidate[]; records_meta: { page: number; per_page: number; total: number } };
export type ImportAdministration = { id: number; code: string; name: string };
export type ImportTerritory = { id: number; canonical_name: string };
