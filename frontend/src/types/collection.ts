export type CollectionStamp = { id: number; issue_title?: string; catalogue_name?: string | null; face_text?: string | null; currency_text?: string | null; issue_year?: number | null; administration_name?: string; territories?: string | null; owned_quantity?: number };

export type CollectionEntry = {
  id: number;
  stamp_id: number;
  entry_status: 'owned' | 'wanted';
  quantity: number;
  item_condition: string | null;
  acquired_on: string | null;
  notes: string | null;
  stamp?: CollectionStamp;
};

export type CollectionApiRow = CollectionEntry & {
  catalogue_name: string | null;
  face_text: string | null;
  currency_text: string | null;
  issue_title: string;
  issue_year: number | null;
  administration_name: string;
  territories: string | null;
};

export type CollectionFilter = 'all' | 'owned' | 'wanted' | 'missing';
export type CollectionFormValues = { stamp_id: string; entry_status: 'owned' | 'wanted'; quantity: string; item_condition: string; acquired_on: string; notes: string };
export type CollectionStats = { owned_count: number; missing_count: number };
