export type EntityKind = 'territories' | 'administrations' | 'issues' | 'stamps';
export type TerritoryLink = { territory_id: number | string; territory_name?: string; start_year: number | string | null; end_year: number | string | null; relationship_notes: string | null };
export type EntityRecord = Record<string, unknown> & { id: number };
export type FormValue = string | string[] | TerritoryLink[];
export type FormValues = Record<string, FormValue>;
export type ManagementSection = { key: EntityKind; label: string; singular: string };
