import type { FormEventHandler } from 'react';
import Icon from '../ui/Icon';
import LoadingSpinner from '../ui/LoadingSpinner';
import type { CollectionFormValues, CollectionStamp } from '../../types/collection';

type Props = {
  open: boolean;
  editing: boolean;
  form: CollectionFormValues;
  options: CollectionStamp[];
  stampSearch: string;
  busy: boolean;
  onChange: (changes: Partial<CollectionFormValues>) => void;
  onSearch: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onCancel: () => void;
  label: (stamp?: CollectionStamp) => string;
};

export default function CollectionEntryForm({ open, editing, form, options, stampSearch, busy, onChange, onSearch, onSubmit, onCancel, label }: Props) {
  if (!open) return null;
  return <>
    <div className="collection-modal-backdrop" onMouseDown={onCancel} />
    <form className="collection-form collection-edit-modal" onSubmit={onSubmit}>
      <div className="section-title"><div><h2>{editing ? 'Editar registo' : 'Adicionar à coleção'}</h2><p>Os dados podem ser ajustados manualmente a qualquer momento.</p></div>{editing && <button className="icon-button modal-close" type="button" onClick={onCancel} aria-label="Fechar edição"><Icon name="close" /></button>}</div>
      <label className="stamp-picker">Pesquisar selo<input value={stampSearch} onChange={(event) => onSearch(event.target.value)} placeholder="Nome, valor facial ou ano" /><select required value={form.stamp_id} onChange={(event) => onChange({ stamp_id: event.target.value })}><option value="">Selecionar selo ({options.length} opções)</option>{options.map((stamp) => <option key={stamp.id} value={stamp.id}>{label(stamp)}</option>)}</select></label>
      <label>Estado<select value={form.entry_status} onChange={(event) => onChange({ entry_status: event.target.value as CollectionFormValues['entry_status'] })}><option value="owned">Possuído</option><option value="wanted">À procura</option></select></label>
      <label>Quantidade<input type="number" min="1" max="65535" required value={form.quantity} onChange={(event) => onChange({ quantity: event.target.value })} /></label>
      <label>Conservação<input list="stamp-condition-options" value={form.item_condition} onChange={(event) => onChange({ item_condition: event.target.value })} placeholder="Ex.: Usado, MH, MNH" /><datalist id="stamp-condition-options"><option value="Usado" /><option value="Com charneira" /><option value="Sem charneira" /><option value="MNH - novo, goma intacta, sem charneira" /><option value="MH - novo, com charneira" /><option value="MNG - novo, sem goma" /><option value="H - novo, com charneira" /><option value="Sem goma" /></datalist></label>
      <label>Data de aquisição<input type="date" value={form.acquired_on} onChange={(event) => onChange({ acquired_on: event.target.value })} /></label>
      <label className="wide-field">Notas<textarea rows={2} value={form.notes} onChange={(event) => onChange({ notes: event.target.value })} /></label>
      <div className="form-actions"><button className="button-primary" disabled={busy || options.length === 0}>{busy && <LoadingSpinner size="small" />}{busy ? 'A guardar…' : editing ? 'Guardar alterações' : 'Adicionar registo'}</button>{editing && <button type="button" className="button-secondary" onClick={onCancel}>Cancelar</button>}</div>
    </form>
  </>;
}
