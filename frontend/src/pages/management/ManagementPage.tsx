import { type FormEvent, useEffect, useState } from 'react';
import { titlePt } from '../../utils/titlePt';
import Icon from '../../components/ui/Icon';
import LoadingState from '../../components/ui/LoadingState';
import { deleteCatalogueResource, listCatalogueResource, saveCatalogueResource } from '../../services/managementService';
import ManagementRecordEditor from '../../components/management/ManagementRecordEditor';
import ManagementRecordList from '../../components/management/ManagementRecordList';
import ManagementTabs, { managementSections } from '../../components/management/ManagementTabs';
import type { EntityKind, EntityRecord, FormValue, FormValues, ManagementSection, TerritoryLink } from '../../types/management';


const emptyCollections = (): Record<EntityKind, EntityRecord[]> => ({
  territories: [], administrations: [], issues: [], stamps: [],
});

function blankForm(kind: EntityKind): FormValues {
  if (kind === 'territories') return { code: '', canonical_name: '', notes: '' };
  if (kind === 'administrations') return { code: '', name: '', start_year: '', end_year: '', notes: '', territory_links: [] };
  if (kind === 'issues') return {
    postal_administration_id: '', title: '', issue_year: '', issue_date: '', purpose: '',
    title_pt: '',
    historical_notes: '', design_notes: '', record_status: 'draft', territory_ids: [],
  };
  return {
    issue_id: '', sequence_no: '', catalogue_name: '', catalogue_name_pt: '', denomination: '', currency_code: '', currency_text: '', face_text: '',
    catalogue_value: '', catalogue_value_source: '', catalogue_value_year: '', collector_value: '', collector_value_source: '', collector_value_year: '',
    surcharge: '', colour_description: '', printing_process: '', perforation: '', width_mm: '', height_mm: '',
    designer: '', engraver: '', printer: '', quantity_issued: '', technical_notes: '', record_status: 'draft',
  };
}

function text(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}

export default function ManagementPage({ onBack, onStampValuesChanged }: { onBack: () => void; onStampValuesChanged: () => void }) {
  const [kind, setKind] = useState<EntityKind>('territories');
  const [collections, setCollections] = useState<Record<EntityKind, EntityRecord[]>>(emptyCollections);
  const [form, setForm] = useState<FormValues>(blankForm('territories'));
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [listPage, setListPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function reload(signal?: AbortSignal) {
    const makeParams = (resource: EntityKind) => {
      const params = new URLSearchParams({ page: String(resource === kind ? listPage : 1), per_page: String(resource === kind ? pageSize : 250) });
      if (resource === kind && search.trim()) params.set('q', search.trim());
      return params;
    };
    const [territories, administrations, issues, stamps] = await Promise.all([
      listCatalogueResource<EntityRecord>('territories', makeParams('territories'), signal),
      listCatalogueResource<EntityRecord>('administrations', makeParams('administrations'), signal),
      listCatalogueResource<EntityRecord>('issues', makeParams('issues'), signal),
      listCatalogueResource<EntityRecord>('stamps', makeParams('stamps'), signal),
    ]);
    if (signal?.aborted) return;
    const totals = { territories: territories.meta.total, administrations: administrations.meta.total, issues: issues.meta.total, stamps: stamps.meta.total };
    setTotalCount(totals[kind]);
    setCollections({ territories: territories.data, administrations: administrations.data, issues: issues.data, stamps: stamps.data });
  }

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError('');
    reload(controller.signal)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Erro ao carregar registos.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [kind, listPage, pageSize, search]);

  useEffect(() => { setListPage(1); }, [kind, search]);

  useEffect(() => {
    if (!formOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') cancelForm(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [formOpen]);

  const pageRows = collections[kind];

  const setValue = (key: string, value: FormValue) => setForm((current) => ({ ...current, [key]: value }));
  const field = (key: string) => text(form[key]);

  function chooseKind(nextKind: EntityKind) {
    setKind(nextKind);
    setSearch('');
    setError('');
    setNotice('');
    setFormOpen(false);
    setEditingId(null);
  }

  function startCreate() {
    setForm(blankForm(kind));
    setEditingId(null);
    setFormOpen(true);
    setError('');
    setNotice('');
  }

  function startEdit(row: EntityRecord) {
    if (kind === 'stamps' && !collections.issues.some((issue) => issue.id === Number(row.issue_id))) {
      setCollections((current) => ({ ...current, issues: [...current.issues, { id: Number(row.issue_id), title: row.issue_title, issue_year: row.issue_year }] }));
    }
    const values: FormValues = {};
    for (const [key, value] of Object.entries(row)) {
      if (key === 'id' || key.endsWith('_name') || key === 'stamp_count' || key === 'territories' || key === 'issue_title') continue;
      if (key === 'territory_links' && Array.isArray(value)) {
        values[key] = value.map((link: TerritoryLink) => ({
          territory_id: link.territory_id,
          start_year: link.start_year,
          end_year: link.end_year,
          relationship_notes: link.relationship_notes,
        }));
      } else if (key === 'territory_ids' && Array.isArray(value)) {
        values[key] = value.map(String);
      } else {
        const rawText = value === null ? '' : String(value);
        values[key] = rawText;
      }
    }
    setForm({ ...blankForm(kind), ...values });
    setEditingId(row.id);
    setFormOpen(true);
    setError('');
    setNotice('');
  }

  function cancelForm() {
    setFormOpen(false);
    setEditingId(null);
    setError('');
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await saveCatalogueResource(kind, editingId, editingId === null ? 'POST' : 'PUT', form);
      setIsLoading(true);
      await reload();
      if (kind === 'stamps') onStampValuesChanged();
      setFormOpen(false);
      setEditingId(null);
      setNotice('Registo guardado.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível guardar o registo.');
    } finally {
      setIsLoading(false);
      setBusy(false);
    }
  }

  async function remove(row: EntityRecord) {
    const label = row.canonical_name ?? row.name ?? row.title ?? row.catalogue_name ?? 'este registo';
    if (!window.confirm(`Eliminar “${String(label)}”?`)) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await deleteCatalogueResource(kind, row.id);
      setIsLoading(true);
      await reload();
      if (kind === 'stamps') onStampValuesChanged();
      setNotice('Registo eliminado.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível eliminar o registo.');
    } finally {
      setIsLoading(false);
      setBusy(false);
    }
  }

  function updateLink(index: number, key: keyof TerritoryLink, value: string) {
    const links = [...(form.territory_links as TerritoryLink[] ?? [])];
    links[index] = { ...links[index], [key]: value };
    setValue('territory_links', links);
  }

  const currentSection = managementSections.find((section) => section.key === kind)!;
  const territories = collections.territories;
  const administrations = collections.administrations;
  const issues = collections.issues;

  return (
    <div className="manager-page">
      <div className="manager-header">
        <div>
          <button className="back-link" type="button" onClick={onBack}>← Voltar ao catálogo</button>
          <p className="eyebrow">CATÁLOGO · EDIÇÃO MANUAL</p>
          <h1>Editar catálogo</h1>
          <p className="manager-intro">Edite os registos e as relações históricas do catálogo.</p>
        </div>
        <button className="primary-button" type="button" onClick={startCreate}><Icon name="plus" /> Novo {currentSection.singular}</button>
      </div>

      <ManagementTabs selected={kind} records={collections} onSelect={chooseKind} />

      {error && <div className="notice error-notice" role="alert">{error}</div>}
      {notice && <div className="notice success-notice" role="status">{notice}</div>}

      {formOpen && <ManagementRecordEditor kind={kind} form={form} editingId={editingId} currentSection={currentSection} territories={territories} administrations={administrations} issues={issues} field={field} setValue={setValue} updateLink={updateLink} onCancel={cancelForm} onSubmit={save} busy={busy} />}

      {isLoading ? <LoadingState label="A carregar registos do catálogo…" /> : <ManagementRecordList kind={kind} section={currentSection} rows={pageRows} total={totalCount} search={search} page={listPage} pageSize={pageSize} onSearch={setSearch} onPageChange={setListPage} onPageSizeChange={(size) => { setPageSize(size); setListPage(1); }} onEdit={startEdit} onDelete={remove} onCreate={startCreate} busy={busy} />}
      <p className="manager-footnote">Campos sem fonte conhecida podem ficar vazios. As relações históricas são registadas explicitamente.</p>
    </div>
  );
}
