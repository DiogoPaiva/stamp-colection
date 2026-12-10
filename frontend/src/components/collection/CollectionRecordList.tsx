import CollectionEntryCard from './CollectionEntryCard';
import type { CollectionEntry, CollectionFilter, CollectionStamp } from '../../types/collection';

type Props = { entries: CollectionEntry[]; filter: CollectionFilter; total: number; label: (stamp?: CollectionStamp) => string; onFilterChange: (filter: CollectionFilter) => void; onEdit: (entry: CollectionEntry) => void; onRemove: (id: number) => void; onQuickWanted: (stamp: CollectionStamp) => void };
const filterLabels: Record<CollectionFilter, string> = { all: 'Todos', owned: 'Possuídos', wanted: 'À procura', missing: 'Em falta' };

export default function CollectionRecordList({ entries, filter, total, label, onFilterChange, onEdit, onRemove, onQuickWanted }: Props) {
  return <>
    <div className="collection-list-head"><div><h2>Registos</h2><p>{total.toLocaleString('pt-PT')} itens nesta vista</p></div><div className="filter-tabs">{(['all', 'owned', 'wanted', 'missing'] as const).map((item) => <button key={item} className={filter === item ? 'active' : ''} onClick={() => onFilterChange(item)}>{filterLabels[item]}</button>)}</div></div>
    <div className="collection-records">{entries.map((entry) => <CollectionEntryCard key={entry.id} entry={entry} filter={filter} label={label} onEdit={onEdit} onRemove={onRemove} onQuickWanted={onQuickWanted} />)}{entries.length === 0 && <div className="empty-state">Sem registos nesta vista.</div>}</div>
  </>;
}
