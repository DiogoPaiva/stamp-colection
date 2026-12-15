import Icon from '../ui/Icon';
import PaginationControls from '../ui/PaginationControls';
import PageSizeSelect from '../ui/PageSizeSelect';
import { formatFaceValue } from '../../utils/faceValue';
import { titlePt } from '../../utils/titlePt';
import type { EntityKind, EntityRecord, ManagementSection } from '../../types/management';

type Props = {
  kind: EntityKind;
  section: ManagementSection;
  rows: EntityRecord[];
  total: number;
  search: string;
  page: number;
  pageSize: number;
  onSearch: (value: string) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onEdit: (row: EntityRecord) => void;
  onDelete: (row: EntityRecord) => void;
  onCreate: () => void;
  busy: boolean;
};

function text(value: unknown): string { return value === null || value === undefined ? '' : String(value); }

function recordTitle(row: EntityRecord): string {
  if (typeof row.catalogue_name_pt === 'string' && row.catalogue_name_pt.trim()) return row.catalogue_name_pt;
  if (typeof row.title_pt === 'string' && row.title_pt.trim()) return row.title_pt;
  return text(row.canonical_name ?? row.name ?? row.title ?? row.catalogue_name ?? `Selo ${row.sequence_no}`);
}

function recordSubtitle(kind: EntityKind, row: EntityRecord): string {
  if (kind === 'territories') return text(row.code);
  if (kind === 'administrations') return `${text(row.code)} · ${(row.territory_links as { territory_name?: string }[] ?? []).map((link) => link.territory_name).filter(Boolean).join(', ') || 'Sem território associado'}`;
  if (kind === 'issues') return `${text(row.issue_year) || 'Ano desconhecido'} · ${text(row.administration_name)} · ${text(row.stamp_count)} selos`;
  return `${text(row.issue_year) || 'Ano desconhecido'} · ${text(row.issue_title_pt) || titlePt(text(row.issue_title))} · ${formatFaceValue(text(row.denomination), text(row.currency_code))}`;
}

export default function ManagementRecordList({ kind, section, rows, total, search, page, pageSize, onSearch, onPageChange, onPageSizeChange, onEdit, onDelete, onCreate, busy }: Props) {
  return <section className="records-panel">
    <div className="records-toolbar"><div><p className="eyebrow">REGISTOS</p><h2>{section.label}<span>{total.toLocaleString('pt-PT')}</span></h2></div><label className="manager-search"><span><Icon name="search" /></span><input value={search} onChange={(event) => onSearch(event.target.value)} placeholder={`Pesquisar ${section.label.toLocaleLowerCase('pt-PT')}`} /></label><PageSizeSelect value={pageSize} onChange={onPageSizeChange} /></div>
    {rows.length === 0 ? <div className="manager-empty"><div className="empty-art"><span>＋</span></div><h3>{search ? 'Sem resultados para esta pesquisa' : `Ainda não existem ${section.label.toLocaleLowerCase('pt-PT')}`}</h3><p>Os registos só aparecem depois de serem introduzidos ou importados e validados.</p><button className="secondary-button" type="button" onClick={onCreate}>Criar primeiro registo</button></div> : <div className="record-list">{rows.map((row) => {
      const title = recordTitle(row);
      const imageUrl = typeof row.image_url === 'string' ? row.image_url : '';
      return <article className="record-row" key={row.id}>{kind === 'stamps' ? <button className="record-thumbnail" type="button" onClick={() => onEdit(row)} aria-label={`Editar ${title}`} title={title}>{imageUrl ? <img src={imageUrl} alt={title} loading="lazy" /> : <Icon name="stamp" />}</button> : <div className="record-avatar">{title.slice(0, 1).toLocaleUpperCase('pt-PT')}</div>}<div className="record-row-copy"><strong>{kind === 'issues' || kind === 'stamps' ? title : titlePt(title)}</strong><span>{recordSubtitle(kind, row)}</span></div><span className={`status-pill status-${text(row.record_status || 'draft')}`}>{text(row.record_status || 'activo')}</span><button className="icon-action" type="button" onClick={() => onEdit(row)} aria-label="Editar registo" title="Editar"><Icon name="edit" /></button><button className="icon-action danger-action" type="button" disabled={busy} onClick={() => onDelete(row)} aria-label="Eliminar registo" title="Eliminar"><Icon name="delete" /></button></article>;
    })}</div>}
    {total > pageSize && <PaginationControls page={page} pageSize={pageSize} total={total} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} showPageSize={false} className="manager-pagination" />}
  </section>;
}
