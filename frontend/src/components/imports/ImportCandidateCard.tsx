import type { ImportCandidate } from '../../types/imports';
import { appPath } from '../../utils/appPath';
import LoadingSpinner from '../ui/LoadingSpinner';

type Props = { record: ImportCandidate; busy: boolean; onApply: (record: ImportCandidate) => void; onReject: (record: ImportCandidate) => void; onManage: () => void };

export default function ImportCandidateCard({ record, busy, onApply, onReject, onManage }: Props) {
  const fields = record.payload.fields ?? {};
  const images = record.payload.images ?? [];
  const stateLabel = record.validation_status === 'applied' ? 'Aplicado' : record.validation_status === 'rejected' ? 'Rejeitado' : 'Pendente';
  return <article className="candidate-card">
    <div className="candidate-top"><span className="candidate-id">#{record.id}</span><span className={`status-pill status-${record.validation_status === 'applied' ? 'published' : record.validation_status === 'rejected' ? 'draft' : 'reviewed'}`}>{stateLabel}</span></div>
    <h3>{record.payload.title || 'Registo sem designação'}</h3>
    <p className="candidate-facts">{fields.issue_year || 'Ano desconhecido'}{fields.issue_date_text ? ` · ${fields.issue_date_text}` : ''}</p>
    {record.payload.listing_excerpt && <details className="source-excerpt"><summary>Texto capturado da listagem</summary><p>{record.payload.listing_excerpt}</p></details>}
    <div className="candidate-source"><span>{images.length} imagens referenciadas · {images.filter((image) => image.local_path).length} copiadas localmente</span>{record.payload.source?.url && <a href={record.payload.source.url} target="_blank" rel="noreferrer">Fonte ↗</a>}</div>
    {images.some((image) => image.local_path) && <div className="candidate-images">{images.map((image, index) => image.local_path ? <img key={`${image.url}-${index}`} src={appPath(`/api/v1/import-records/${record.id}/images/${index}`)} alt={image.alt || `Imagem de origem ${index + 1}`} loading="lazy" /> : null)}</div>}
    {record.validation_status === 'pending' && <div className="candidate-actions"><button className="secondary-button" type="button" disabled={busy} onClick={() => onReject(record)}>Rejeitar</button><button className="primary-button" type="button" disabled={busy} onClick={() => onApply(record)}>{busy && <LoadingSpinner size="small" />}{busy ? 'A processar…' : 'Criar emissão em rascunho'}</button></div>}
    {record.target_issue_id && <a className="applied-link" href="#catalogo" onClick={onManage}>Emissão criada #{record.target_issue_id} · abrir gestão</a>}
  </article>;
}
