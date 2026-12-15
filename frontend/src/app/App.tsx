import { useEffect, useState } from 'react';
import AppSidebar from '../components/layout/AppSidebar';
import AppTopbar from '../components/layout/AppTopbar';
import CataloguePage from '../pages/catalogue/CataloguePage';
import CollectionPage from '../pages/collection/CollectionPage';
import ManagementPage from '../pages/management/ManagementPage';
import ImportsPage from '../pages/imports/ImportsPage';
import SystemFeedback from '../components/ui/SystemFeedback';
import ApiLoadingIndicator from '../components/ui/ApiLoadingIndicator';
import { getCatalogueStats, getCatalogueTree } from '../services/catalogueService';
import { getCollectionStats } from '../services/collectionService';
import type { AppView, ApiConnectionState } from '../types/app';
import type { CatalogueStats, Country } from '../types/catalogue';
import type { CollectionStats } from '../types/collection';

export default function App() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [stats, setStats] = useState<CatalogueStats | null>(null);
  const [collectionStats, setCollectionStats] = useState<CollectionStats | null>(null);
  const [connection, setConnection] = useState<ApiConnectionState>('loading');
  const [view, setView] = useState<AppView>('catalogue');
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const [mobileTreeOpen, setMobileTreeOpen] = useState(false);

  function refreshCollectionStats(signal?: AbortSignal) {
    getCollectionStats(signal).then(({ data }) => setCollectionStats(data)).catch(() => {
      if (!signal?.aborted) setCollectionStats(null);
    });
  }

  useEffect(() => {
    const controller = new AbortController();
    getCatalogueTree(controller.signal)
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setCountries(data);
        const initial = data.find((country) => country.name === 'Portugal') ?? data[0];
        if (initial) {
          setSelectedKey(initial.key);
          setSelectedYear(initial.years[0]?.year ?? null);
          setExpanded(new Set([initial.key]));
        }
        setConnection('connected');
      })
      .catch(() => {
        if (!controller.signal.aborted) setConnection('offline');
      });
    getCatalogueStats(controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) setStats(data);
    }).catch(() => {
      if (!controller.signal.aborted) setStats(null);
    });
    refreshCollectionStats(controller.signal);
    return () => controller.abort();
  }, []);

  const selectedCountry = countries.find((country) => country.key === selectedKey) ?? null;

  function toggleCountry(country: Country) {
    setSelectedKey(country.key);
    setSelectedYear(null);
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(country.key)) next.delete(country.key);
      else next.add(country.key);
      return next;
    });
  }

  function selectYear(country: Country, year: number | null) {
    setSelectedKey(country.key);
    setSelectedYear(year);
    setExpanded((current) => new Set(current).add(country.key));
    setMobileTreeOpen(false);
  }

  function handleOwnershipChanged(newlyOwned: boolean) {
    refreshCollectionStats();
    if (!newlyOwned) return;
    setStats((current) => current ? { ...current, owned_count: current.owned_count + 1, missing_count: Math.max(0, current.missing_count - 1) } : current);
    if (!selectedCountry || selectedYear === null) return;
    setCountries((current) => current.map((country) => country.key !== selectedCountry.key ? country : {
      ...country,
      owned_count: country.owned_count + 1,
      years: country.years.map((year) => year.year === selectedYear ? { ...year, owned_count: year.owned_count + 1 } : year),
    }));
  }

  const heading = view === 'catalogue'
    ? [selectedCountry?.name, selectedYear].filter(Boolean).join(' \u00b7 ') || 'Selecione um territ\u00f3rio'
    : ({ collection: 'A minha cole\u00e7\u00e3o', management: 'Cat\u00e1logo · Edi\u00e7\u00e3o', imports: 'Importa\u00e7\u00f5es' } as const)[view];

  return <div className="app-shell">
    <SystemFeedback />
    <ApiLoadingIndicator />
    <AppSidebar view={view} mobileOpen={mobileTreeOpen} countries={countries} selectedKey={selectedKey} selectedYear={selectedYear} expanded={expanded} collectionStats={collectionStats} connection={connection} onNavigate={(nextView) => { setView(nextView); setMobileTreeOpen(false); }} onToggleCountry={toggleCountry} onSelectYear={selectYear} />
    <main className="main-content" id="inicio">
      <AppTopbar heading={heading} showAddCollection={view === 'collection'} onAddCollection={() => setCollectionModalOpen(true)} onToggleMobileTree={() => setMobileTreeOpen((open) => !open)} />
      <div className="app-view-transition" key={view}>
        {view === 'catalogue' && <CataloguePage country={selectedCountry} year={selectedYear} stats={stats} connection={connection} onManageCatalog={() => setView('management')} onOwnershipChanged={handleOwnershipChanged} onStampValuesChanged={refreshCollectionStats} />}
        {view === 'collection' && <div className="page-content"><CollectionPage modalOpen={collectionModalOpen} onModalOpenChange={setCollectionModalOpen} onStatsChange={setCollectionStats} /></div>}
        {view === 'management' && <div className="page-content"><ManagementPage onBack={() => setView('catalogue')} onStampValuesChanged={refreshCollectionStats} /></div>}
        {view === 'imports' && <div className="page-content"><ImportsPage onManage={() => setView('management')} /></div>}
      </div>
    </main>
  </div>;
}
