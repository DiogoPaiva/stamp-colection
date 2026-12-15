import { useEffect, useRef, useState, type FormEvent } from 'react';
import Icon from '../ui/Icon';
import LoadingSpinner from '../ui/LoadingSpinner';
import { addCollectionEntry } from '../../services/collectionService';
import { formatFaceValue } from '../../utils/faceValue';
import { titlePt } from '../../utils/titlePt';
import type { Stamp } from '../../types/catalogue';

type Props = { stamp: Stamp; issueTitle: string; onPreview: (stamp: Stamp) => void; onEdit: (stamp: Stamp) => void; onAdded: (stamp: Stamp, quantity: number, condition: string) => void };

export default function StampListItem({ stamp, issueTitle, onPreview, onEdit, onAdded }: Props) {
  const [formOpen, setFormOpen] = useState(false);
  const [condition, setCondition] = useState('Usado');
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const title = stamp.catalogue_name_pt || titlePt(stamp.catalogue_name || issueTitle);

  useEffect(() => {
    if (!formOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setFormOpen(false); };
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) setFormOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => {
      window.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('mousedown', closeOnOutsideClick);
    };
  }, [formOpen]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await addCollectionEntry({ stamp_id: stamp.id, entry_status: 'owned', quantity, item_condition: condition });
      onAdded(stamp, quantity, condition);
      setMessage({ text: 'Adicionado à coleção.' });
      setFormOpen(false);
      setQuantity(1);
    } catch (cause) {
      setMessage({ text: cause instanceof Error ? cause.message : 'Erro inesperado.', error: true });
    } finally {
      setBusy(false);
    }
  }

  return <article className={`stamp-list-item ${formOpen ? 'is-menu-open' : ''}`}>
    <button className="stamp-image" type="button" onClick={() => onPreview(stamp)} aria-label={`Ver imagem ampliada: ${title}`}>
      {stamp.image_url ? <img src={stamp.image_url} alt={title} loading="lazy" /> : <span><Icon name="stamp" /></span>}
    </button>
    <div className="stamp-list-content">
      <div className="stamp-list-topline">
        <span className={stamp.owned_quantity > 0 ? 'stamp-collection-badge is-owned' : 'stamp-collection-badge is-missing'}>{stamp.owned_quantity > 0 ? <><Icon name="check" />Na coleção · {stamp.owned_quantity}</> : 'Em falta'}</span>
        <span className="stamp-sequence">Selo n.º {stamp.sequence_no}</span>
      </div>
      <div className="stamp-value-reference">
        <strong className="stamp-face-value"><Icon name="value" />{formatFaceValue(stamp.face_text, stamp.currency_text) || 'Valor facial não indicado'}</strong>
        <span className="stamp-catalogue-number"><Icon name="catalogue" />Afinsa: {stamp.afinsa_number || '—'}</span>
      </div>
      <h4 className="stamp-list-title">{title}</h4>
      <div className="stamp-list-metadata">
        {stamp.perforation && <span><Icon name="perforation" />Picotagem {stamp.perforation}</span>}
        {(stamp.width_mm || stamp.height_mm) && <span><Icon name="measure" />{stamp.width_mm ?? '—'} × {stamp.height_mm ?? '—'} mm</span>}
        {stamp.quantity_issued && <span><Icon name="quantity" />Tiragem {stamp.quantity_issued.toLocaleString('pt-PT')}</span>}
        {stamp.owned_quantity > 0 && <span className="owned-detail"><Icon name="check" />{stamp.owned_condition || 'Conservação não indicada'}</span>}
      </div>
      <div className="stamp-list-actions" ref={menuRef}>
        <button className={`stamp-add-button ${stamp.owned_quantity > 0 ? 'already-owned' : ''}`} type="button" onClick={() => { setMessage(null); setFormOpen((open) => !open); }} aria-expanded={formOpen} aria-label={`Adicionar ${title} à coleção`}><Icon name={stamp.owned_quantity > 0 ? 'check' : 'plus'} /><span>{stamp.owned_quantity > 0 ? 'Adicionar exemplar' : 'Adicionar à coleção'}</span></button>
        <button className="stamp-edit-button" type="button" onClick={() => onEdit(stamp)} aria-label={`Editar informação: ${title}`} title="Editar informação do selo"><Icon name="edit" /></button>
        {formOpen && <form className="stamp-quick-add" onSubmit={(event) => void save(event)}>
          <label>Estado<select value={condition} onChange={(event) => setCondition(event.target.value)}><option>Usado</option><option>Com charneira</option><option>Sem charneira</option><option>MNH — novo, sem charneira</option><option>MH — novo, com charneira</option><option>MNG — novo, sem goma</option></select></label>
          <label>Quantidade<input type="number" min="1" max="65535" value={quantity} onChange={(event) => setQuantity(Math.max(1, Number(event.target.value)))} /></label>
          <button type="submit" disabled={busy}>{busy && <LoadingSpinner size="small" />}{busy ? 'A guardar…' : 'Guardar'}</button>
        </form>}
      </div>
      {message && <small className={message.error ? 'quick-add-message is-error' : 'quick-add-message'} role="status">{message.text}</small>}
    </div>
  </article>;
}
