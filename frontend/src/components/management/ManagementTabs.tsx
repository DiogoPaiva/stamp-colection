import type { EntityKind, EntityRecord, ManagementSection } from '../../types/management';

export const managementSections: ManagementSection[] = [
  { key: 'territories', label: 'Territórios', singular: 'território' },
  { key: 'administrations', label: 'Administrações', singular: 'administração' },
  { key: 'issues', label: 'Emissões', singular: 'emissão' },
  { key: 'stamps', label: 'Selos', singular: 'selo' },
];

export default function ManagementTabs({ selected, records, onSelect }: { selected: EntityKind; records: Record<EntityKind, EntityRecord[]>; onSelect: (kind: EntityKind) => void }) {
  return <div className="manager-tabs" role="tablist" aria-label="Tipo de registo">
    {managementSections.map((section) => <button key={section.key} type="button" role="tab" aria-selected={selected === section.key} className={selected === section.key ? 'manager-tab selected' : 'manager-tab'} onClick={() => onSelect(section.key)}>{section.label}<span>{records[section.key].length}</span></button>)}
  </div>;
}
