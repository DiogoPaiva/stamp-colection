export type YearGroup = { year: number | null; stamp_count: number; owned_count: number; issue_count: number };

export type Country = {
  key: string;
  name: string;
  flag: string;
  territory_ids: number[];
  stamp_count: number;
  owned_count: number;
  years: YearGroup[];
};

export type Stamp = {
  id: number;
  issue_id: number;
  issue_title: string;
  issue_title_pt: string | null;
  issue_year: number;
  sequence_no: number;
  catalogue_name: string | null;
  catalogue_name_pt: string | null;
  face_text: string | null;
  currency_text: string | null;
  catalogue_value?: string | number | null;
  catalogue_value_source?: string | null;
  catalogue_value_year?: number | null;
  collector_value?: string | number | null;
  collector_value_source?: string | null;
  collector_value_year?: number | null;
  afinsa_number: string | null;
  perforation: string | null;
  width_mm: number | null;
  height_mm: number | null;
  quantity_issued: number | null;
  owned_quantity: number;
  owned_condition: string | null;
  image_url: string | null;
};

export type CatalogueStats = { issue_count: number; stamp_count: number; owned_count: number; missing_count: number };
