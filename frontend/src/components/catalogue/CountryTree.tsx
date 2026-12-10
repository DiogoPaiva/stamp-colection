import { useMemo, useState } from 'react';
import Icon from '../ui/Icon';
import type { ApiConnectionState } from '../../types/app';
import type { Country } from '../../types/catalogue';

type Props = {
  countries: Country[];
  selectedKey: string;
  selectedYear: number | null;
  expanded: Set<string>;
  connection: ApiConnectionState;
  onToggleCountry: (country: Country) => void;
  onSelectYear: (country: Country, year: number | null) => void;
};

export default function CountryTree({ countries, selectedKey, selectedYear, expanded, connection, onToggleCountry, onSelectYear }: Props) {
  const [query, setQuery] = useState('');
  const visibleCountries = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('pt-PT');
    return term ? countries.filter((country) => country.name.toLocaleLowerCase('pt-PT').includes(term)) : countries;
  }, [countries, query]);

  return <section className="country-tree" aria-label="Catálogo por país e ano">
    <div className="tree-heading"><div><span className="nav-caption">TERRITÓRIOS</span><span className="tree-country-count">{countries.length}</span></div></div>
    <label className="tree-search"><Icon name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Pesquisar país" aria-label="Pesquisar país" /></label>
    <div className="tree-list">{visibleCountries.map((country) => <div className="tree-country" key={country.key}>
      <button className={`tree-country-row ${selectedKey === country.key && selectedYear === null ? 'selected' : ''}`} onClick={() => onToggleCountry(country)} aria-expanded={expanded.has(country.key)}>
        <span className={`tree-chevron ${expanded.has(country.key) ? 'expanded' : ''}`}><Icon name="chevron" /></span><span className="country-flag" aria-hidden="true">{country.flag}</span><span className="tree-country-name" title={country.name}>{country.name}</span><span className="tree-count"><b>{country.owned_count.toLocaleString('pt-PT')}</b><i>/</i><em>{country.stamp_count.toLocaleString('pt-PT')}</em></span>
      </button>
      {expanded.has(country.key) && <div className="tree-years">{country.years.map((year) => <button key={year.year ?? 'unknown'} className={`tree-year-row ${selectedKey === country.key && selectedYear === year.year ? 'selected' : ''}`} onClick={() => onSelectYear(country, year.year)}><span className="tree-year-branch" /><span>{year.year ?? 'Ano desconhecido'}</span><span className="tree-count"><b>{year.owned_count.toLocaleString('pt-PT')}</b><i>/</i><em>{year.stamp_count.toLocaleString('pt-PT')}</em></span></button>)}</div>}
    </div>)}</div>
    <div className="sidebar-bottom"><span className={`connection-dot ${connection}`} /><div><strong>{connection === 'connected' ? 'Base de dados ligada' : connection === 'loading' ? 'A ligar à base de dados' : 'API indisponível'}</strong><small>AMBIENTE LOCAL</small></div></div>
  </section>;
}
