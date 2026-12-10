import PageSizeSelect from '../ui/PageSizeSelect';
import PaginationControls from '../ui/PaginationControls';
import type { ImportBatch } from '../../types/imports';

type Props = { batches: ImportBatch[]; selectedId: number | null; total: number; page: number; pageSize: number; onSelect: (id: number) => void; onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void };

export default function ImportBatchList({ batches, selectedId, total, page, pageSize, onSelect, onPageChange, onPageSizeChange }: Props) {
  return <section className="records-panel batch-panel">
    <div className="records-toolbar"><div><p className="eyebrow">LOTES</p><h2>Capturas locais<span>{total}</span></h2></div><PageSizeSelect value={pageSize} onChange={onPageSizeChange} /></div>
    {batches.length === 0 ? <div className="manager-empty"><div className="empty-art"><span>↥</span></div><h3>Ainda não existem lotes</h3><p>Execute um adaptador configurado para criar o primeiro lote.</p></div> : <div className="batch-list">{batches.map((batch) => <button key={batch.id} type="button" className={selectedId === batch.id ? 'batch-item selected' : 'batch-item'} onClick={() => onSelect(batch.id)}><span className="batch-item-title">{batch.source_title}</span><span className="batch-item-meta">Lote #{batch.id} · {new Date(batch.started_at).toLocaleDateString('pt-PT')}</span><span className="batch-item-count">{batch.pending_count} por rever <span>·</span> {batch.record_count} registos</span></button>)}</div>}
    {total > pageSize && <PaginationControls page={page} pageSize={pageSize} total={total} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} showPageSize={false} className="list-pagination" />}
  </section>;
}
