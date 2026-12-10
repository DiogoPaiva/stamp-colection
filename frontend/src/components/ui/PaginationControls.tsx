import PageSizeSelect from './PageSizeSelect';

type Props = { page: number; pageSize: number; total: number; onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void; className?: string; showPageSize?: boolean };

export default function PaginationControls({ page, pageSize, total, onPageChange, onPageSizeChange, className = '', showPageSize = true }: Props) {
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  return <div className={`pagination-bar ${className}`}>
    <span>{first.toLocaleString('pt-PT')}-{last.toLocaleString('pt-PT')} de {total.toLocaleString('pt-PT')}</span>
    {showPageSize && <PageSizeSelect value={pageSize} onChange={onPageSizeChange} />}
    {total > pageSize && <div><button disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Anterior</button><button disabled={page * pageSize >= total} onClick={() => onPageChange(page + 1)}>Seguinte</button></div>}
  </div>;
}
