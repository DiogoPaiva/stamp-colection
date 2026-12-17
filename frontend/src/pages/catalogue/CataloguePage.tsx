import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../../components/ui/Icon';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import LoadingState from '../../components/ui/LoadingState';
import PaginationControls from '../../components/ui/PaginationControls';
import CatalogueStatsCards from '../../components/catalogue/CatalogueStatsCards';
import IssueGroup from '../../components/catalogue/IssueGroup';
import StampLightbox from '../../components/catalogue/StampLightbox';
import StampEditModal from '../../components/catalogue/StampEditModal';
import { getCatalogueStamp, getCatalogueStamps, type EditableStamp } from '../../services/catalogueService';
import { titlePt } from '../../utils/titlePt';
import { appPath } from '../../utils/appPath';
import type { ApiConnectionState } from '../../types/app';
import type { CatalogueStats, Country, Stamp } from '../../types/catalogue';

type Props = { country: Country | null; year: number | null; stats: CatalogueStats | null; connection: ApiConnectionState; onManageCatalog: () => void; onOwnershipChanged: (newlyOwned: boolean) => void; onStampValuesChanged: () => void };

export default function CataloguePage({ country, year, stats, connection, onManageCatalog, onOwnershipChanged, onStampValuesChanged }: Props) {
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [previewStamp, setPreviewStamp] = useState<Stamp | null>(null);
  const [editingStamp, setEditingStamp] = useState<EditableStamp | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const editController = useRef<AbortController | null>(null);

  useEffect(() => { setPage(1); }, [country?.key, year]);

  useEffect(() => {
    if (!country || year === null) { setStamps([]); setTotal(0); setIsLoading(false); return; }
    const controller = new AbortController();
    const params = new URLSearchParams({ territory_ids: country.territory_ids.join(','), year: String(year), page: String(page), per_page: String(pageSize) });
    if (search.trim()) params.set('q', search.trim());
    setError('');
    setIsLoading(true);
    getCatalogueStamps(params, controller.signal)
      .then((payload) => {
        if (controller.signal.aborted) return;
        const rows = Array.isArray(payload?.data) ? payload.data : [];
        const total = payload?.meta && typeof payload.meta.total === 'number' ? payload.meta.total : rows.length;
        setStamps(rows);
        setTotal(total);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setStamps([]);
        setTotal(0);
        setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os selos.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [country, year, page, pageSize, search, refreshVersion]);

  useEffect(() => () => editController.current?.abort(), []);

  useEffect(() => {
    if (!previewStamp) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setPreviewStamp(null); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [previewStamp]);

  const issues = useMemo(() => {
    const groups = new Map<number, { id: number; title: string; stamps: Stamp[] }>();
    (Array.isArray(stamps) ? stamps : []).forEach((stamp) => {
      if (!groups.has(stamp.issue_id)) groups.set(stamp.issue_id, { id: stamp.issue_id, title: stamp.issue_title_pt || titlePt(stamp.issue_title), stamps: [] });
      groups.get(stamp.issue_id)!.stamps.push(stamp);
    });
    return Array.from(groups.values());
  }, [stamps]);

  function handleAdded(stamp: Stamp, quantity: number, condition: string) {
    const newlyOwned = stamp.owned_quantity === 0;
    setStamps((current) => current.map((item) => item.id === stamp.id ? {
      ...item,
      owned_quantity: item.owned_quantity + quantity,
      owned_condition: item.owned_condition ? `${item.owned_condition}, ${condition}` : condition,
    } : item));
    onOwnershipChanged(newlyOwned);
  }

  async function handleEdit(stamp: Stamp) {
    editController.current?.abort();
    const controller = new AbortController();
    editController.current = controller;
    setEditLoading(true);
    setError('');
    try {
      const payload = await getCatalogueStamp(stamp.id, controller.signal);
      if (!controller.signal.aborted) setEditingStamp(payload.data);
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Não foi possível abrir o selo para edição.');
    } finally {
      if (!controller.signal.aborted) {
        setEditLoading(false);
        editController.current = null;
      }
    }
  }

  return <div className="page-content browser-page">
    <section className="welcome-row browser-welcome"><div><p className="eyebrow">CATÁLOGO FILATÉLICO</p><h1>{country?.flag} {country?.name ?? 'Portugal e antigos territórios'}</h1><p className="welcome-copy">Emissões organizadas por anuidades filatélicas.</p></div><div className="browser-welcome-actions"><div className="browser-total"><strong>{stats?.stamp_count.toLocaleString('pt-PT') ?? '—'}</strong><span>selos catalogados</span></div><button className="secondary-button catalogue-manage-button" type="button" onClick={onManageCatalog}><Icon name="edit" />Gerir catálogo</button></div></section>
    <CatalogueStatsCards stats={stats} />
    <section className="catalogue-section">
      <div className="section-heading browse-heading"><div><p className="eyebrow">ANUIDADES FILATÉLICAS</p><h2>{year ?? 'Selecione um ano'}</h2><p>{country ? `${country.flag} ${country.name} · ${year ? `${total.toLocaleString('pt-PT')} selos` : 'Escolha um ano na árvore'}` : 'Selecione um país e uma anuidade na árvore lateral.'}</p></div>
        <label className="search-box browse-search"><Icon name="search" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Pesquisar selos nesta anuidade" aria-label="Pesquisar selos" /></label>
      </div>
      {connection === 'offline' || error ? <div className="empty-state"><div className="empty-art error-art"><Icon name="empty" /></div><h3>Não foi possível carregar o catálogo</h3><p>{error || 'Confirme que a API PHP e o serviço MariaDB estão ativos.'}</p><code>GET {appPath('/api/v1/health')}</code></div>
        : connection === 'loading' && !country ? <LoadingState label="A carregar o catálogo…" />
          : year === null ? <div className="empty-state"><div className="empty-art"><Icon name="empty" /></div><h3>Escolha uma anuidade</h3><p>Expanda um território na árvore à esquerda e selecione o ano das emissões.</p></div>
            : isLoading ? <LoadingState label="A carregar selos…" />
          : stamps.length === 0 ? <div className="empty-state"><div className="empty-art"><Icon name="empty" /></div><h3>{search ? 'Não foram encontrados selos' : 'Esta anuidade não tem selos catalogados'}</h3><p>{search ? 'Altere os termos da pesquisa.' : 'Os registos da anuidade podem ser revistos na gestão do catálogo.'}</p></div>
            : <div className="year-issue-list">{issues.map((issue) => <IssueGroup key={issue.id} year={year} issue={issue} onPreview={setPreviewStamp} onEdit={(stamp) => void handleEdit(stamp)} onAdded={handleAdded} />)}</div>}
      {year !== null && <PaginationControls page={page} pageSize={pageSize} total={total} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />}
    </section>
    <footer className="page-footer"><span>Arquivo Filatélico</span><span>Dados com proveniência · catálogo em revisão</span><span>Ambiente local</span></footer>
    <StampLightbox stamp={previewStamp} onClose={() => setPreviewStamp(null)} />
    {editLoading && <div className="modal-backdrop" role="presentation"><div className="record-form edit-modal loading-modal" role="status" aria-busy="true"><LoadingSpinner /><span>A carregar os dados do selo…</span></div></div>}
    {editingStamp && <StampEditModal stamp={editingStamp} onClose={() => setEditingStamp(null)} onSaved={() => { setEditingStamp(null); setRefreshVersion((version) => version + 1); onStampValuesChanged(); }} />}
  </div>;
}
