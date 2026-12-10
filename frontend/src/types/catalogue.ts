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
  issue_year: number;
  sequence_no: number;
  catalogue_name: string | null;
  face_text: string | null;
  currency_text: string | null;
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
