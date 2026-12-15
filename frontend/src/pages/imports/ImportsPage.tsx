import { useEffect, useState } from 'react';
import { applyImportRecord, getImportBatch, listImportBatches, updateImportRecord } from '../../services/importService';
import type { BatchDetail, ImportBatch, ImportCandidate } from '../../types/imports';
import { listCatalogueResource } from '../../services/managementService';
import ImportBatchList from '../../components/imports/ImportBatchList';
import ImportCandidateCard from '../../components/imports/ImportCandidateCard';
import ImportMappingPanel from '../../components/imports/ImportMappingPanel';
import PageSizeSelect from '../../components/ui/PageSizeSelect';
import PaginationControls from '../../components/ui/PaginationControls';
import LoadingState from '../../components/ui/LoadingState';

type Batch = ImportBatch;
type Candidate = ImportCandidate;
export default function ImportsPage({ onManage }: { onManage: () => void }) {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [batchPage, setBatchPage] = useState(1);
  const [batchPageSize, setBatchPageSize] = useState(25);
  const [batchTotal, setBatchTotal] = useState(0);
  const [detailPage, setDetailPage] = useState(1);
  const [detailPageSize, setDetailPageSize] = useState(25);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<BatchDetail | null>(null);
  const [administrations, setAdministrations] = useState<{ id: number; code: string; name: string }[]>([]);
  const [territories, setTerritories] = useState<{ id: number; canonical_name: string }[]>([]);
  const [administrationId, setAdministrationId] = useState('');
  const [territoryIds, setTerritoryIds] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [batchesLoading, setBatchesLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busyRecord, setBusyRecord] = useState<number | null>(null);

  async function loadBatches(signal?: AbortSignal) {
    const parameters = new URLSearchParams({ page: String(batchPage), per_page: String(batchPageSize) });
    setBatchesLoading(true);
    try {
      const [batchResult, adminResult, territoryResult] = await Promise.all([
        listImportBatches(parameters, signal),
        listCatalogueResource<{ id: number; code: string; name: string }>('administrations', new URLSearchParams({ per_page: '250' }), signal),
        listCatalogueResource<{ id: number; canonical_name: string }>('territories', new URLSearchParams({ per_page: '250' }), signal),
      ]);
      if (signal?.aborted) return;
      setBatches(batchResult.data);
      setBatchTotal(batchResult.meta.total);
      setAdministrations(adminResult.data);
      setTerritories(territoryResult.data);
      if (batchResult.data.length) setSelectedId((current) => current ?? batchResult.data[0].id);
    } finally {
      if (!signal?.aborted) setBatchesLoading(false);
    }
  }

  async function loadDetail(id: number, signal?: AbortSignal) {
    const parameters = new URLSearchParams({ records_page: String(detailPage), records_per_page: String(detailPageSize) });
    setDetailLoading(true);
    try {
      const result = await getImportBatch(id, parameters, signal);
      if (!signal?.aborted) setDetail(result.data);
    } finally {
      if (!signal?.aborted) setDetailLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    loadBatches(controller.signal).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Erro ao carregar importações.');
    });
    return () => controller.abort();
  }, [batchPage, batchPageSize]);

  useEffect(() => {
    const controller = new AbortController();
    if (selectedId === null) {
      setDetail(null);
      setDetailLoading(false);
      return () => controller.abort();
    }
    setError('');
    loadDetail(selectedId, controller.signal).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Erro ao carregar o lote.');
    });
    return () => controller.abort();
  }, [selectedId, detailPage, detailPageSize]);

  async function applyRecord(record: Candidate) {
    if (!administrationId) {
      setError('Seleccione primeiro a administração postal desta emissão.');
      return;
    }
    setBusyRecord(record.id);
    setError('');
    setNotice('');
    try {
      await applyImportRecord(record.id, {
        postal_administration_id: administrationId,
        territory_ids: territoryIds,
      });
      await Promise.all([loadDetail(selectedId!), loadBatches()]);
      setNotice(`“${record.payload.title}” foi criada como emissão em rascunho, com a fonte associada.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível aplicar este registo.');
    } finally {
      setBusyRecord(null);
    }
  }

  async function rejectRecord(record: Candidate) {
    setBusyRecord(record.id);
    setError('');
    setNotice('');
    try {
      await updateImportRecord(record.id, {
        validation_status: 'rejected',
        validation_messages: 'Rejeitado durante a revisão manual.',
      });
      await Promise.all([loadDetail(selectedId!), loadBatches()]);
      setNotice('Registo rejeitado e preservado no histórico do lote.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível rejeitar este registo.');
    } finally {
      setBusyRecord(null);
    }
  }

  return (
    <div className="manager-page">
      <div className="manager-header">
        <div><button className="back-link" type="button" onClick={onManage}>← Gestão do catálogo</button><p className="eyebrow">IMPORTAÇÃO · REVISÃO</p><h1>Fila de importações</h1><p className="manager-intro">Cada captura mantém fonte, valores originais e estado de validação.</p></div>
      </div>
      {error && <div className="notice error-notice" role="alert">{error}</div>}
      {notice && <div className="notice success-notice" role="status">{notice}</div>}

      <div className="import-layout">
        {batchesLoading
          ? <section className="records-panel batch-panel"><LoadingState label="A carregar lotes…" /></section>
          : <ImportBatchList batches={batches} selectedId={selectedId} total={batchTotal} page={batchPage} pageSize={batchPageSize} onSelect={(id) => { setSelectedId(id); setDetailPage(1); }} onPageChange={setBatchPage} onPageSizeChange={(size) => { setBatchPageSize(size); setBatchPage(1); }} />}

        <section className="records-panel import-detail-panel">
          {detailLoading ? <LoadingState label="A carregar registos do lote…" /> : !detail ? <div className="manager-empty"><h3>Seleccione um lote</h3></div> : <>
            <div className="records-toolbar"><div><p className="eyebrow">LOTE #{detail.batch.id} · {detail.batch.batch_status.toLocaleUpperCase('pt-PT')}</p><h2>{detail.batch.source_title}</h2><a className="source-link" href={detail.batch.source_url} target="_blank" rel="noreferrer">Abrir página de origem ↗</a></div><div className="batch-detail-controls"><span className="status-pill">{detail.records_meta.total.toLocaleString('pt-PT')} registos</span><PageSizeSelect value={detailPageSize} onChange={(size) => { setDetailPageSize(size); setDetailPage(1); }} /></div></div>
            <div className="import-source-note"><strong>Direitos e uso</strong><span>{detail.batch.licence_name ?? 'Licença não declarada'}{detail.batch.usage_notes ? ` · ${detail.batch.usage_notes}` : ''}</span></div>
            <ImportMappingPanel administrations={administrations} territories={territories} administrationId={administrationId} territoryIds={territoryIds} onAdministrationChange={setAdministrationId} onTerritoryChange={setTerritoryIds} onManage={onManage} />
            <div className="candidate-list">{detail.records.map((record) => <ImportCandidateCard key={record.id} record={record} busy={busyRecord === record.id} onApply={applyRecord} onReject={rejectRecord} onManage={onManage} />)}</div>
            {detail.records_meta.total > detailPageSize && <PaginationControls page={detailPage} pageSize={detailPageSize} total={detail.records_meta.total} onPageChange={setDetailPage} onPageSizeChange={setDetailPageSize} showPageSize={false} className="list-pagination" />}
          </>}
        </section>
      </div>
    </div>
  );
}
