import { useEffect, useMemo, useState } from 'react';
import { formatFaceValue } from '../../utils/faceValue';
import { titlePt } from '../../utils/titlePt';
import CollectionRecordList from '../../components/collection/CollectionRecordList';
import CollectionEntryForm from '../../components/collection/CollectionEntryForm';
import PaginationControls from '../../components/ui/PaginationControls';
import LoadingState from '../../components/ui/LoadingState';
import { addCollectionEntry, deleteCollectionEntry, getCollection, getCollectionStats, getStampList, updateCollectionEntry } from '../../services/collectionService';
import type { CollectionEntry, CollectionFilter, CollectionFormValues, CollectionStamp, CollectionStats } from '../../types/collection';

const emptyForm: CollectionFormValues = { stamp_id: '', entry_status: 'owned', quantity: '1', item_condition: '', acquired_on: '', notes: '' };

export default function CollectionPage({ modalOpen, onModalOpenChange, onStatsChange }: { modalOpen: boolean; onModalOpenChange: (open: boolean) => void; onStatsChange: (stats: CollectionStats) => void }) {
  const [entries, setEntries] = useState<CollectionEntry[]>([]);
  const [stamps, setStamps] = useState<CollectionStamp[]>([]);
  const [filter, setFilter] = useState<CollectionFilter>('all');
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [total, setTotal] = useState(0);
  const [stampSearch, setStampSearch] = useState('');

  async function load(signal?: AbortSignal) {
    const listParams = new URLSearchParams({ page: String(page), per_page: String(pageSize) });
    if (filter === 'owned' || filter === 'wanted') listParams.set('status', filter);
    const stampParams = new URLSearchParams({ page: String(page), per_page: String(pageSize) });
    if (filter === 'missing') stampParams.set('collection_filter', 'missing');
    if (stampSearch.trim()) stampParams.set('q', stampSearch.trim());
    const optionParams = new URLSearchParams({ page: '1', per_page: '50' });
    if (stampSearch.trim()) optionParams.set('q', stampSearch.trim());
    const [collectionPayload, stampPayload, optionPayload, statsPayload] = await Promise.all([
      getCollection(listParams, signal),
      filter === 'missing' ? getStampList(stampParams, signal) : Promise.resolve(null),
      getStampList(optionParams, signal),
      getCollectionStats(signal),
    ]);
    if (signal?.aborted) return;
    setStamps(optionPayload.data);
    onStatsChange(statsPayload.data);
    if (filter === 'missing' && stampPayload) {
      setTotal(stampPayload.meta.total);
      setEntries((stampPayload.data).map((stamp) => ({ id: -stamp.id, stamp_id: stamp.id, entry_status: 'wanted', quantity: 0, item_condition: null, acquired_on: null, notes: null, stamp })));
    } else {
      setTotal(collectionPayload.meta.total);
      setEntries(collectionPayload.data.map((entry) => ({ ...entry, stamp: { id: entry.stamp_id, catalogue_name: entry.catalogue_name as string | null, catalogue_name_pt: entry.catalogue_name_pt as string | null, face_text: entry.face_text as string | null, currency_text: entry.currency_text as string | null, image_url: entry.image_url as string | null, issue_title: entry.issue_title as string, issue_title_pt: entry.issue_title_pt as string | null, issue_year: entry.issue_year as number | null, administration_name: entry.administration_name as string, territories: entry.territories as string | null } })));
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError('');
    load(controller.signal)
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Erro inesperado.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [filter, page, pageSize, stampSearch]);
  useEffect(() => { setPage(1); }, [filter, pageSize, stampSearch]);
  useEffect(() => {
    if (!modalOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') reset(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [modalOpen, editing]);

  const options = useMemo((): CollectionStamp[] => {
    if (!form.stamp_id || stamps.some((stamp) => stamp.id === Number(form.stamp_id))) return stamps;
    const selected = entries.find((entry) => entry.stamp_id === Number(form.stamp_id))?.stamp;
    return selected ? [selected, ...stamps] : stamps;
  }, [stamps, entries, form.stamp_id]);

  function startEdit(entry: CollectionEntry) {
    setEditing(entry.id);
    setForm({ stamp_id: String(entry.stamp_id), entry_status: entry.entry_status, quantity: String(entry.quantity), item_condition: entry.item_condition || '', acquired_on: entry.acquired_on || '', notes: entry.notes || '' });
    onModalOpenChange(true);
  }
  function reset() { setEditing(null); setForm(emptyForm); onModalOpenChange(false); }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const body = { ...form, stamp_id: Number(form.stamp_id), quantity: Number(form.quantity) };
      if (editing) await updateCollectionEntry(editing, body);
      else await addCollectionEntry(body);
      reset();
      setIsLoading(true);
      await load().finally(() => setIsLoading(false));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Erro inesperado.'); } finally { setBusy(false); }
  }
  async function remove(id: number) {
    if (!window.confirm('Remover este registo da cole\u00e7\u00e3o?')) return;
    setIsLoading(true);
    try { await deleteCollectionEntry(id); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Erro inesperado.'); }
    finally { setIsLoading(false); }
  }
  function quickWanted(stamp: CollectionStamp) { setForm({ ...emptyForm, stamp_id: String(stamp.id), entry_status: 'wanted' }); setEditing(null); onModalOpenChange(true); }
  const label = (stamp?: CollectionStamp) => [stamp?.catalogue_name_pt || titlePt(stamp?.catalogue_name || stamp?.issue_title_pt || stamp?.issue_title || ''), formatFaceValue(stamp?.face_text, stamp?.currency_text), stamp?.issue_year, stamp?.territories || stamp?.administration_name].filter(Boolean).join(' · ') || `Selo #${stamp?.id ?? ''}`;
  
  return <section className="collection-page">
    <header className="page-heading"><div><p className="eyebrow">Gestão pessoal</p><h1>A minha coleção</h1><p>Regista exemplares, procurados e selos ainda em falta.</p></div></header>
    <CollectionEntryForm open={modalOpen} editing={editing !== null} form={form} options={options} stampSearch={stampSearch} busy={busy} onChange={(changes) => setForm((current) => ({ ...current, ...changes }))} onSearch={setStampSearch} onSubmit={save} onCancel={reset} label={label} />
    {error && <p className="error-message" role="alert">{error}</p>}
    {isLoading ? <LoadingState label="A carregar a coleção…" /> : <CollectionRecordList entries={entries} filter={filter} total={total} label={label} onFilterChange={setFilter} onEdit={startEdit} onRemove={remove} onQuickWanted={quickWanted} />}
    <PaginationControls page={page} pageSize={pageSize} total={total} onPageChange={setPage} onPageSizeChange={setPageSize} className="collection-pagination" />
  </section>;
}
