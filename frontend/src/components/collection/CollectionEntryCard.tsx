import { useEffect, useState } from 'react';
import Icon from '../ui/Icon';
import type { CollectionEntry, CollectionFilter, CollectionStamp } from '../../types/collection';

type Props = { entry: CollectionEntry; filter: CollectionFilter; label: (stamp?: CollectionStamp) => string; onEdit: (entry: CollectionEntry) => void; onRemove: (id: number) => void; onQuickWanted: (stamp: CollectionStamp) => void };

export default function CollectionEntryCard({ entry, filter, label, onEdit, onRemove, onQuickWanted }: Props) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const imageUrl = entry.stamp?.image_url;
  const stampLabel = label(entry.stamp);

  useEffect(() => {
    if (!lightboxOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [lightboxOpen]);

  return <article className="collection-record" key={entry.id}>
    {imageUrl ? <button className="collection-thumbnail has-image" type="button" onClick={() => setLightboxOpen(true)} aria-label={`Ampliar imagem: ${stampLabel}`}><img src={imageUrl} alt={stampLabel} loading="lazy" /></button> : <div className="collection-thumbnail"><div className="record-mark">{entry.entry_status === 'owned' ? '✓' : '○'}</div></div>}
    <div className="record-main"><strong>{stampLabel}</strong><span>{entry.entry_status === 'owned' ? `Possuído · ${entry.quantity} exemplar(es)` : filter === 'missing' ? 'Ainda não registado na coleção' : 'À procura'}{entry.item_condition ? ` · ${entry.item_condition}` : ''}{entry.acquired_on ? ` · adquirido em ${entry.acquired_on}` : ''}</span>{entry.notes && <small>{entry.notes}</small>}</div>
    <div className="record-actions">{entry.id < 0 ? <button title="Adicionar à procura" aria-label="Adicionar à procura" onClick={() => entry.stamp && onQuickWanted(entry.stamp)}>＋</button> : <><button title="Editar" aria-label="Editar" onClick={() => onEdit(entry)}><Icon name="edit" /></button><button className="danger-action" title="Remover" aria-label="Remover" onClick={() => onRemove(entry.id)}><Icon name="delete" /></button></>}</div>
    {lightboxOpen && imageUrl && <div className="collection-image-lightbox" role="dialog" aria-modal="true" aria-label={`Imagem ampliada: ${stampLabel}`} onMouseDown={(event) => { if (event.target === event.currentTarget) setLightboxOpen(false); }}><div className="collection-image-lightbox-panel"><button type="button" className="icon-button" onClick={() => setLightboxOpen(false)} aria-label="Fechar imagem ampliada"><Icon name="close" /></button><img src={imageUrl} alt={stampLabel} /><strong>{stampLabel}</strong></div></div>}
  </article>;
}
