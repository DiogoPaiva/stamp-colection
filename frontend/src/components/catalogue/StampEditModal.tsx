import { useEffect, useState, type FormEvent } from 'react';
import Icon from '../ui/Icon';
import LoadingSpinner from '../ui/LoadingSpinner';
import { saveCatalogueResource } from '../../services/managementService';
import type { EditableStamp } from '../../services/catalogueService';

type Props = { stamp: EditableStamp; onClose: () => void; onSaved: () => void };

export default function StampEditModal({ stamp, onClose, onSaved }: Props) {
  const [form, setForm] = useState<EditableStamp>(stamp);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const field = (key: keyof EditableStamp) => form[key] ?? '';
  const setField = (key: keyof EditableStamp, value: string) => setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [busy, onClose]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await saveCatalogueResource('stamps', stamp.id, 'PUT', form);
      onSaved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível guardar o selo.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <form className="record-form edit-modal stamp-edit-modal" role="dialog" aria-modal="true" aria-labelledby="stamp-edit-title" onMouseDown={(event) => event.stopPropagation()} onSubmit={(event) => void submit(event)}>
      <div className="form-heading"><div><p className="eyebrow">SELO N.º {stamp.sequence_no} · REGISTO #{stamp.id}</p><h2 id="stamp-edit-title">Editar informação do selo</h2></div><button className="icon-button" type="button" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button></div>
      <div className="form-grid two-columns">
        <label className="field-label full-field">Nome original da fonte<input maxLength={200} value={String(field('catalogue_name'))} onChange={(event) => setField('catalogue_name', event.target.value)} /></label>
        <label className="field-label full-field">Título em português<input maxLength={200} value={String(field('catalogue_name_pt'))} onChange={(event) => setField('catalogue_name_pt', event.target.value)} /></label>
        <label className="field-label">Valor facial<input value={String(field('face_text'))} onChange={(event) => setField('face_text', event.target.value)} /></label>
        <label className="field-label">Moeda<input maxLength={100} value={String(field('currency_text'))} onChange={(event) => setField('currency_text', event.target.value)} /></label>
        <label className="field-label">Valor de catálogo (EUR)<input inputMode="decimal" value={String(field('catalogue_value'))} onChange={(event) => setField('catalogue_value', event.target.value)} /></label>
        <label className="field-label">Fonte do catálogo<input maxLength={100} value={String(field('catalogue_value_source'))} onChange={(event) => setField('catalogue_value_source', event.target.value)} placeholder="Afinsa, Scott…" /></label>
        <label className="field-label">Ano da avaliação de catálogo<input type="number" min="1" max="9999" value={String(field('catalogue_value_year'))} onChange={(event) => setField('catalogue_value_year', event.target.value)} /></label>
        <label className="field-label">Valor de colecionador (EUR)<input inputMode="decimal" value={String(field('collector_value'))} onChange={(event) => setField('collector_value', event.target.value)} /></label>
        <label className="field-label">Fonte do valor de colecionador<input maxLength={100} value={String(field('collector_value_source'))} onChange={(event) => setField('collector_value_source', event.target.value)} placeholder="eBay, OLX, avaliação manual…" /></label>
        <label className="field-label">Ano da avaliação de colecionador<input type="number" min="1" max="9999" value={String(field('collector_value_year'))} onChange={(event) => setField('collector_value_year', event.target.value)} /></label>
        <p className="inline-hint full-field">Introduza valores em EUR e registe a fonte e o ano. O valor de colecionador não é calculado automaticamente a partir do valor de catálogo.</p>
        <label className="field-label">N.º Afinsa<input maxLength={100} value={String(field('afinsa_number'))} onChange={(event) => setField('afinsa_number', event.target.value)} /></label>
        <label className="field-label">Denominação numérica<input inputMode="decimal" value={String(field('denomination'))} onChange={(event) => setField('denomination', event.target.value)} /></label>
        <label className="field-label">Sobretaxa<input inputMode="decimal" value={String(field('surcharge'))} onChange={(event) => setField('surcharge', event.target.value)} /></label>
        <label className="field-label">Picotagem<input value={String(field('perforation'))} onChange={(event) => setField('perforation', event.target.value)} /></label>
        <label className="field-label">Tiragem<input inputMode="numeric" value={String(field('quantity_issued'))} onChange={(event) => setField('quantity_issued', event.target.value)} /></label>
        <label className="field-label">Largura (mm)<input inputMode="decimal" value={String(field('width_mm'))} onChange={(event) => setField('width_mm', event.target.value)} /></label>
        <label className="field-label">Altura (mm)<input inputMode="decimal" value={String(field('height_mm'))} onChange={(event) => setField('height_mm', event.target.value)} /></label>
        <label className="field-label">Cores<input value={String(field('colour_description'))} onChange={(event) => setField('colour_description', event.target.value)} /></label>
        <label className="field-label">Processo de impressão<input value={String(field('printing_process'))} onChange={(event) => setField('printing_process', event.target.value)} /></label>
        <label className="field-label">Designer<input value={String(field('designer'))} onChange={(event) => setField('designer', event.target.value)} /></label>
        <label className="field-label">Gravador<input value={String(field('engraver'))} onChange={(event) => setField('engraver', event.target.value)} /></label>
        <label className="field-label">Impressor<input value={String(field('printer'))} onChange={(event) => setField('printer', event.target.value)} /></label>
        <label className="field-label">Estado do registo<select value={String(field('record_status'))} onChange={(event) => setField('record_status', event.target.value)}><option value="draft">Rascunho</option><option value="reviewed">Revisto</option><option value="published">Publicado</option></select></label>
        <label className="field-label full-field">Notas técnicas<textarea rows={3} value={String(field('technical_notes'))} onChange={(event) => setField('technical_notes', event.target.value)} /></label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><button className="secondary-button" type="button" onClick={onClose}>Cancelar</button><button className="primary-button" type="submit" disabled={busy}>{busy && <LoadingSpinner size="small" />}{busy ? 'A guardar…' : 'Guardar alterações'}</button></div>
    </form>
  </div>;
}
