import type { FormEventHandler } from 'react';
import Icon from '../ui/Icon';
import LoadingSpinner from '../ui/LoadingSpinner';
import { titlePt } from '../../utils/titlePt';
import type { EntityKind, EntityRecord, FormValue, FormValues, ManagementSection, TerritoryLink } from '../../types/management';

type Props = {
  kind: EntityKind;
  form: FormValues;
  editingId: number | null;
  currentSection: ManagementSection;
  territories: EntityRecord[];
  administrations: EntityRecord[];
  issues: EntityRecord[];
  field: (key: string) => string;
  setValue: (key: string, value: FormValue) => void;
  updateLink: (index: number, key: keyof TerritoryLink, value: string) => void;
  onCancel: () => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  busy: boolean;
};

function text(value: unknown): string { return value === null || value === undefined ? '' : String(value); }

export default function ManagementRecordEditor({ kind, form, editingId, currentSection, territories, administrations, issues, field, setValue, updateLink, onCancel, onSubmit, busy }: Props) {
  return (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
        <form className="record-form edit-modal" role="dialog" aria-modal="true" aria-labelledby="edit-modal-title" onMouseDown={(event) => event.stopPropagation()} onSubmit={onSubmit}>
          <div className="form-heading"><div><p className="eyebrow">{editingId === null ? 'NOVO REGISTO' : `REGISTO #${editingId}`}</p><h2 id="edit-modal-title">{editingId === null ? `Adicionar ${currentSection.singular}` : `Editar ${currentSection.singular}`}</h2></div><button className="icon-button" type="button" onClick={onCancel} aria-label="Fechar formulário"><Icon name="close" /></button></div>

          {kind === 'territories' && <div className="form-grid two-columns">
            <label className="field-label">Código interno<input required maxLength={64} value={field('code')} onChange={(event) => setValue('code', event.target.value)} placeholder="ex.: PT" /></label>
            <label className="field-label">Nome canónico<input required maxLength={200} value={field('canonical_name')} onChange={(event) => setValue('canonical_name', event.target.value)} /></label>
            <label className="field-label full-field">Notas históricas<textarea rows={3} value={field('notes')} onChange={(event) => setValue('notes', event.target.value)} /></label>
          </div>}

          {kind === 'administrations' && <>
            <div className="form-grid two-columns">
              <label className="field-label">Código interno<input required maxLength={64} value={field('code')} onChange={(event) => setValue('code', event.target.value)} /></label>
              <label className="field-label">Nome da administração<input required maxLength={200} value={field('name')} onChange={(event) => setValue('name', event.target.value)} /></label>
              <label className="field-label">Ano inicial<input type="number" min="1" max="9999" value={field('start_year')} onChange={(event) => setValue('start_year', event.target.value)} /></label>
              <label className="field-label">Ano final<input type="number" min="1" max="9999" value={field('end_year')} onChange={(event) => setValue('end_year', event.target.value)} /></label>
              <label className="field-label full-field">Notas<textarea rows={3} value={field('notes')} onChange={(event) => setValue('notes', event.target.value)} /></label>
            </div>
            <div className="relationship-editor"><div className="relationship-title"><div><h3>Territórios administrados</h3><p>Registe cada relação e o respectivo período, quando conhecido.</p></div><button className="secondary-button" type="button" onClick={() => setValue('territory_links', [...(form.territory_links as TerritoryLink[] ?? []), { territory_id: '', start_year: '', end_year: '', relationship_notes: '' }])}>＋ Adicionar território</button></div>
              {(form.territory_links as TerritoryLink[] ?? []).map((link, index) => <div className="relationship-row" key={index}>
                <select required aria-label="Território" value={text(link.territory_id)} onChange={(event) => updateLink(index, 'territory_id', event.target.value)}><option value="">Seleccionar território</option>{territories.map((territory) => <option key={territory.id} value={territory.id}>{text(territory.canonical_name)}</option>)}</select>
                <input aria-label="Ano inicial da relação" type="number" min="1" max="9999" placeholder="Desde" value={text(link.start_year)} onChange={(event) => updateLink(index, 'start_year', event.target.value)} />
                <input aria-label="Ano final da relação" type="number" min="1" max="9999" placeholder="Até" value={text(link.end_year)} onChange={(event) => updateLink(index, 'end_year', event.target.value)} />
                <button className="icon-button remove-link" type="button" onClick={() => setValue('territory_links', (form.territory_links as TerritoryLink[]).filter((_, linkIndex) => linkIndex !== index))} aria-label="Remover relação"><Icon name="delete" /></button>
              </div>)}
              {territories.length === 0 && <p className="inline-hint">Crie primeiro os territórios que pretende associar.</p>}
            </div>
          </>}

          {kind === 'issues' && <>
            <div className="form-grid two-columns">
              <label className="field-label full-field">Administração postal<select required value={field('postal_administration_id')} onChange={(event) => setValue('postal_administration_id', event.target.value)}><option value="">Seleccionar administração</option>{administrations.map((item) => <option key={item.id} value={item.id}>{text(item.name)} ({text(item.code)})</option>)}</select></label>
              <label className="field-label full-field">Designação da emissão<input required maxLength={240} value={field('title')} onChange={(event) => setValue('title', event.target.value)} /></label>
              <label className="field-label full-field">Título em português<input maxLength={240} value={field('title_pt')} onChange={(event) => setValue('title_pt', event.target.value)} /></label>
              <label className="field-label">Ano<input type="number" min="1" max="9999" value={field('issue_year')} onChange={(event) => setValue('issue_year', event.target.value)} /></label>
              <label className="field-label">Data exacta<input type="date" value={field('issue_date')} onChange={(event) => setValue('issue_date', event.target.value)} /></label>
              <label className="field-label">Finalidade<input maxLength={240} value={field('purpose')} onChange={(event) => setValue('purpose', event.target.value)} /></label>
              <label className="field-label">Estado<select value={field('record_status')} onChange={(event) => setValue('record_status', event.target.value)}><option value="draft">Rascunho</option><option value="reviewed">Revisto</option><option value="published">Publicado</option></select></label>
              <label className="field-label full-field">Territórios associados<div className="check-grid">{territories.map((territory) => <label className="check-option" key={territory.id}><input type="checkbox" checked={(form.territory_ids as string[] ?? []).includes(String(territory.id))} onChange={(event) => { const selected = form.territory_ids as string[] ?? []; setValue('territory_ids', event.target.checked ? [...selected, String(territory.id)] : selected.filter((item) => item !== String(territory.id))); }} /><span>{text(territory.canonical_name)}</span></label>)}</div></label>
              <label className="field-label full-field">Notas históricas<textarea rows={3} value={field('historical_notes')} onChange={(event) => setValue('historical_notes', event.target.value)} /></label>
              <label className="field-label full-field">Notas de desenho<textarea rows={3} value={field('design_notes')} onChange={(event) => setValue('design_notes', event.target.value)} /></label>
            </div>
            {administrations.length === 0 && <p className="inline-hint">Crie primeiro uma administração postal.</p>}
          </>}

          {kind === 'stamps' && <>
            <div className="form-grid two-columns">
              <label className="field-label full-field">Emissão<select required value={field('issue_id')} onChange={(event) => setValue('issue_id', event.target.value)}><option value="">Seleccionar emissão</option>{issues.map((item) => <option key={item.id} value={item.id}>{text(item.issue_year) || 'Ano desconhecido'} · {text(item.title_pt) || titlePt(text(item.title))}</option>)}</select></label>
              <label className="field-label">Número de ordem<input required type="number" min="1" max="65535" value={field('sequence_no')} onChange={(event) => setValue('sequence_no', event.target.value)} /></label>
              <label className="field-label">Nome original da fonte<input maxLength={200} value={field('catalogue_name')} onChange={(event) => setValue('catalogue_name', event.target.value)} /></label>
              <label className="field-label">Título em português<input maxLength={200} value={field('catalogue_name_pt')} onChange={(event) => setValue('catalogue_name_pt', event.target.value)} /></label>
              <label className="field-label">Valor facial<input inputMode="decimal" value={field('denomination')} onChange={(event) => setValue('denomination', event.target.value)} /></label>
              <label className="field-label">Código da moeda<input maxLength={3} value={field('currency_code')} onChange={(event) => setValue('currency_code', event.target.value.toUpperCase())} placeholder="EUR, PTE…" /></label>
              <label className="field-label">Moeda original<input maxLength={100} value={field('currency_text')} onChange={(event) => setValue('currency_text', event.target.value)} placeholder="réis, escudos, centavos…" /></label>
              <label className="field-label">Texto facial<input maxLength={100} value={field('face_text')} onChange={(event) => setValue('face_text', event.target.value)} /></label>
              <label className="field-label">Valor de catálogo (EUR)<input inputMode="decimal" value={field('catalogue_value')} onChange={(event) => setValue('catalogue_value', event.target.value)} /></label>
              <label className="field-label">Fonte do catálogo<input maxLength={100} value={field('catalogue_value_source')} onChange={(event) => setValue('catalogue_value_source', event.target.value)} placeholder="Afinsa, Scott…" /></label>
              <label className="field-label">Ano da avaliação de catálogo<input type="number" min="1" max="9999" value={field('catalogue_value_year')} onChange={(event) => setValue('catalogue_value_year', event.target.value)} /></label>
              <label className="field-label">Valor de colecionador (EUR)<input inputMode="decimal" value={field('collector_value')} onChange={(event) => setValue('collector_value', event.target.value)} /></label>
              <label className="field-label">Fonte do valor de colecionador<input maxLength={100} value={field('collector_value_source')} onChange={(event) => setValue('collector_value_source', event.target.value)} placeholder="eBay, OLX, avaliação manual…" /></label>
              <label className="field-label">Ano da avaliação de colecionador<input type="number" min="1" max="9999" value={field('collector_value_year')} onChange={(event) => setValue('collector_value_year', event.target.value)} /></label>
              <p className="inline-hint full-field">Introduza valores em EUR e registe a fonte e o ano. O valor de colecionador não é calculado automaticamente a partir do valor de catálogo.</p>
              <label className="field-label">Sobretaxa<input inputMode="decimal" value={field('surcharge')} onChange={(event) => setValue('surcharge', event.target.value)} /></label>
              <label className="field-label">Cor<input maxLength={200} value={field('colour_description')} onChange={(event) => setValue('colour_description', event.target.value)} /></label>
              <label className="field-label">Processo de impressão<input maxLength={160} value={field('printing_process')} onChange={(event) => setValue('printing_process', event.target.value)} /></label>
              <label className="field-label">Picotagem<input maxLength={100} value={field('perforation')} onChange={(event) => setValue('perforation', event.target.value)} /></label>
              <label className="field-label">Largura (mm)<input inputMode="decimal" value={field('width_mm')} onChange={(event) => setValue('width_mm', event.target.value)} /></label>
              <label className="field-label">Altura (mm)<input inputMode="decimal" value={field('height_mm')} onChange={(event) => setValue('height_mm', event.target.value)} /></label>
              <label className="field-label">Designer<input maxLength={200} value={field('designer')} onChange={(event) => setValue('designer', event.target.value)} /></label>
              <label className="field-label">Gravador<input maxLength={200} value={field('engraver')} onChange={(event) => setValue('engraver', event.target.value)} /></label>
              <label className="field-label">Impressor<input maxLength={200} value={field('printer')} onChange={(event) => setValue('printer', event.target.value)} /></label>
              <label className="field-label">Tiragem<input type="number" min="0" value={field('quantity_issued')} onChange={(event) => setValue('quantity_issued', event.target.value)} /></label>
              <label className="field-label">Estado<select value={field('record_status')} onChange={(event) => setValue('record_status', event.target.value)}><option value="draft">Rascunho</option><option value="reviewed">Revisto</option><option value="published">Publicado</option></select></label>
              <label className="field-label full-field">Notas técnicas<textarea rows={3} value={field('technical_notes')} onChange={(event) => setValue('technical_notes', event.target.value)} /></label>
            </div>
            {issues.length === 0 && <p className="inline-hint">Crie primeiro uma emissão.</p>}
          </>}

          <div className="form-actions"><button className="secondary-button" type="button" onClick={onCancel}>Cancelar</button><button className="primary-button" type="submit" disabled={busy}>{busy && <LoadingSpinner size="small" />}{busy ? 'A guardar…' : 'Guardar registo'}</button></div>
        </form>
        </div>
  );
}
