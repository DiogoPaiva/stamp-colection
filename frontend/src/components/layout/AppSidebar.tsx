import Icon from '../ui/Icon';
import CountryTree from '../catalogue/CountryTree';
import CollectionSummary from '../collection/CollectionSummary';
import type { AppView, ApiConnectionState } from '../../types/app';
import type { Country } from '../../types/catalogue';
import type { CollectionStats } from '../../types/collection';

type Props = {
  view: AppView;
  mobileOpen: boolean;
  countries: Country[];
  selectedKey: string;
  selectedYear: number | null;
  expanded: Set<string>;
  collectionStats: CollectionStats | null;
  connection: ApiConnectionState;
  onNavigate: (view: AppView) => void;
  onToggleCountry: (country: Country) => void;
  onSelectYear: (country: Country, year: number | null) => void;
};

export default function AppSidebar(props: Props) {
  return <aside className={`sidebar ${props.mobileOpen ? 'mobile-open' : ''}`}>
    <a className="brand" href="#inicio" aria-label="Arquivo filatélico, início"><span className="brand-mark"><Icon name="stamp" /></span><span className="brand-copy"><strong>arquivo</strong><small>COLEÇÃO FILATÉLICA</small></span></a>
    <nav className="main-nav" aria-label="Navegação principal">
      <button className={props.view === 'catalogue' || props.view === 'management' ? 'nav-link active' : 'nav-link'} onClick={() => props.onNavigate('catalogue')}><Icon name="dashboard" /><span>Catálogo</span></button>
      <button className={props.view === 'collection' ? 'nav-link active' : 'nav-link'} onClick={() => props.onNavigate('collection')}><Icon name="stampSmall" /><span>A minha coleção</span><span className="nav-count">{props.collectionStats?.owned_count ?? '—'}</span></button>
      <button className={props.view === 'imports' ? 'nav-link active' : 'nav-link'} onClick={() => props.onNavigate('imports')}><Icon name="import" /><span>Importações</span></button>
    </nav>
    <CollectionSummary stats={props.collectionStats} />
    <CountryTree countries={props.countries} selectedKey={props.selectedKey} selectedYear={props.selectedYear} expanded={props.expanded} connection={props.connection} onToggleCountry={props.onToggleCountry} onSelectYear={props.onSelectYear} />
  </aside>;
}
