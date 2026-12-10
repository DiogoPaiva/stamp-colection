import Icon from '../ui/Icon';
import type { CollectionEntry, CollectionFilter, CollectionStamp } from '../../types/collection';

type Props = { entry: CollectionEntry; filter: CollectionFilter; label: (stamp?: CollectionStamp) => string; onEdit: (entry: CollectionEntry) => void; onRemove: (id: number) => void; onQuickWanted: (stamp: CollectionStamp) => void };

export default function CollectionEntryCard({ entry, filter, label, onEdit, onRemove, onQuickWanted }: Props) {
  return <article className="collection-record" key={entry.id}>
    <div className="record-mark">{entry.entry_status === 'owned' ? '✓' : '○'}</div>
    <div className="record-main"><strong>{label(entry.stamp)}</strong><span>{entry.entry_status === 'owned' ? `Possuído · ${entry.quantity} exemplar(es)` : filter === 'missing' ? 'Ainda não registado na coleção' : 'À procura'}{entry.item_condition ? ` · ${entry.item_condition}` : ''}{entry.acquired_on ? ` · adquirido em ${entry.acquired_on}` : ''}</span>{entry.notes && <small>{entry.notes}</small>}</div>
    <div className="record-actions">{entry.id < 0 ? <button title="Adicionar à procura" aria-label="Adicionar à procura" onClick={() => entry.stamp && onQuickWanted(entry.stamp)}>＋</button> : <><button title="Editar" aria-label="Editar" onClick={() => onEdit(entry)}><Icon name="edit" /></button><button className="danger-action" title="Remover" aria-label="Remover" onClick={() => onRemove(entry.id)}><Icon name="delete" /></button></>}</div>
  </article>;
}
