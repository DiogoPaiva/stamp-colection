export type CollectionStamp = { id: number; issue_title?: string; issue_title_pt?: string | null; catalogue_name?: string | null; catalogue_name_pt?: string | null; face_text?: string | null; currency_text?: string | null; image_url?: string | null; issue_year?: number | null; administration_name?: string; territories?: string | null; owned_quantity?: number };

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
  catalogue_name_pt: string | null;
  face_text: string | null;
  currency_text: string | null;
  issue_title: string;
  issue_title_pt: string | null;
  issue_year: number | null;
  image_url: string | null;
  administration_name: string;
  territories: string | null;
};

export type CollectionFilter = 'all' | 'owned' | 'wanted' | 'missing';
export type CollectionFormValues = { stamp_id: string; entry_status: 'owned' | 'wanted'; quantity: string; item_condition: string; acquired_on: string; notes: string };
export type CollectionStats = {
  owned_count: number;
  owned_quantity: number;
  wanted_count: number;
  catalogue_value: string | null;
  catalogue_valued_count: number;
  collector_value: string | null;
  collector_valued_count: number;
};
