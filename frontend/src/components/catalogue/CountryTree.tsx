import { useEffect, useMemo, useState } from 'react';
import Icon from '../ui/Icon';
import LoadingSpinner from '../ui/LoadingSpinner';
import { appPath } from '../../utils/appPath';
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

const portugalAndIslands = new Set(['portugal', 'açores', 'madeira', 'angra', 'horta', 'ponta delgada', 'funchal']);
const formerColonies = new Set([
  'áfrica portuguesa (emissões gerais)', 'angola', 'cabinda / congo português', 'cabo verde',
  'companhia de moçambique', 'companhia do niassa', 'guiné', 'guiné-bissau', 'índia portuguesa',
  'inhambane', 'kionga', 'lourenço marques', 'macau', 'moçambique', 'quelimane',
  'são tomé e príncipe', 'tete', 'timor-leste', 'zambézia',
]);
const flagAssets: Record<string, string> = {
  portugal: 'pt', 'açores': 'pt', madeira: 'pt', angra: 'pt', horta: 'pt', 'ponta delgada': 'pt', funchal: 'pt',
  'áfrica portuguesa (emissões gerais)': 'pt', angola: 'ao', 'cabinda / congo português': 'ao',
  'cabo verde': 'cv', guiné: 'gn', 'guiné-bissau': 'gw', moçambique: 'mz',
  'companhia de moçambique': 'mz', 'companhia do niassa': 'mw', inhambane: 'mz',
  quelimane: 'mz', tete: 'mz', zambézia: 'mz', kionga: 'tz', 'lourenço marques': 'mz',
  'índia portuguesa': 'in', macau: 'mo', 'timor-leste': 'tl', 'são tomé e príncipe': 'st',
};
const groups = [
  { key: 'portugal', title: 'Portugal e Ilhas', countries: portugalAndIslands },
  { key: 'colonies', title: 'Ex-Colónias Portuguesas', countries: formerColonies },
  { key: 'world', title: 'Resto do Mundo', countries: null },
] as const;

function getGroupKey(countryKey: string): string {
  if (portugalAndIslands.has(countryKey)) return 'portugal';
  if (formerColonies.has(countryKey)) return 'colonies';
  return 'world';
}

export default function CountryTree({ countries, selectedKey, selectedYear, expanded, connection, onToggleCountry, onSelectYear }: Props) {
  const [query, setQuery] = useState('');
  const [openGroupKey, setOpenGroupKey] = useState<string | null>(null);
  const groupedCountries = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('pt-PT');
    const filtered = term ? countries.filter((country) => country.name.toLocaleLowerCase('pt-PT').includes(term)) : countries;
    return groups.map((group) => ({
      ...group,
      countries: filtered.filter((country) => group.countries
        ? group.countries.has(country.key)
        : !portugalAndIslands.has(country.key) && !formerColonies.has(country.key)),
    }));
  }, [countries, query]);
  const activeCountry = countries.find((country) => country.key === selectedKey) ?? countries.find((country) => expanded.has(country.key));
  const activeGroupKey = activeCountry ? getGroupKey(activeCountry.key) : null;

  useEffect(() => {
    if (activeGroupKey) setOpenGroupKey(activeGroupKey);
  }, [activeGroupKey]);

  function toggleCountry(country: Country) {
    setOpenGroupKey(getGroupKey(country.key));
    onToggleCountry(country);
  }

  function selectYear(country: Country, year: number | null) {
    setOpenGroupKey(getGroupKey(country.key));
    onSelectYear(country, year);
  }

  function renderCountry(country: Country, isGroupOpen: boolean, isVisible = true) {
    const countryExpanded = isGroupOpen && expanded.has(country.key);
    return <div className="tree-country" key={country.key}>
      <button className={`tree-country-row ${selectedKey === country.key && selectedYear === null ? 'selected' : ''}`} onClick={() => toggleCountry(country)} aria-expanded={countryExpanded} tabIndex={isVisible ? 0 : -1}>
        <span className={`tree-chevron ${countryExpanded ? 'expanded' : ''}`}><Icon name="chevron" /></span>{flagAssets[country.key] ? <img className="country-flag" src={appPath(`/flags/${flagAssets[country.key]}.svg`)} alt="" aria-hidden="true" /> : <span className="country-flag-fallback" aria-hidden="true">{country.flag}</span>}<span className="tree-country-name" title={country.name}>{country.name}</span><span className="tree-count"><b>{country.owned_count.toLocaleString('pt-PT')}</b><i>/</i><em>{country.stamp_count.toLocaleString('pt-PT')}</em></span>
      </button>
      <div className={`tree-years-transition ${countryExpanded ? 'is-open' : ''}`} aria-hidden={!countryExpanded}>
        <div className="tree-years">{country.years.map((year) => <button key={year.year ?? 'unknown'} className={`tree-year-row ${selectedKey === country.key && selectedYear === year.year ? 'selected' : ''}`} onClick={() => selectYear(country, year.year)} tabIndex={countryExpanded ? 0 : -1}><span className="tree-year-branch" /><span>{year.year ?? 'Ano desconhecido'}</span><span className="tree-count"><b>{year.owned_count.toLocaleString('pt-PT')}</b><i>/</i><em>{year.stamp_count.toLocaleString('pt-PT')}</em></span></button>)}</div>
      </div>
    </div>;
  }

  return <section className="country-tree" aria-label="Catálogo por país e ano">
    <div className="tree-heading"><div><span className="nav-caption">TERRITÓRIOS</span><span className="tree-country-count">{countries.length}</span></div></div>
    <label className="tree-search"><Icon name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Pesquisar país" aria-label="Pesquisar país" /></label>
    <div className="tree-groups">{groupedCountries.map((group) => {
      const active = group.countries.some((country) => country.key === selectedKey);
      const isOpen = openGroupKey === group.key;
      const previewCountries = group.countries.slice(0, 6);
      const extraCountries = group.countries.slice(6);
      return <section className={`tree-group ${active ? 'is-active' : ''} ${isOpen ? 'is-open' : 'is-closed'}`} key={group.key} aria-label={group.title}>
      <button className="tree-group-heading" type="button" aria-expanded={isOpen} onClick={() => setOpenGroupKey((current) => current === group.key ? null : group.key)}>
        <span className={`tree-group-chevron ${isOpen ? 'expanded' : ''}`}><Icon name="chevron" /></span><span className="tree-group-title">{group.title}</span><span className="tree-group-count">{group.countries.length}</span>
      </button>
      <div className="tree-list">{group.countries.length === 0
        ? <p className="tree-group-empty">{query ? 'Sem resultados' : 'Sem territórios neste grupo'}</p>
        : previewCountries.map((country) => renderCountry(country, isOpen))}
        {extraCountries.length > 0 && <div className={`tree-group-extra ${isOpen ? 'is-open' : ''}`} aria-hidden={!isOpen}><div className="tree-group-extra-inner">{extraCountries.map((country) => renderCountry(country, isOpen, isOpen))}</div></div>}
      </div>
    </section>;
    })}</div>
    <div className="sidebar-bottom"><span className={`connection-dot ${connection}`} />{connection === 'loading' && <LoadingSpinner size="small" />}<div><strong>{connection === 'connected' ? 'Base de dados ligada' : connection === 'loading' ? 'A ligar à base de dados' : 'API indisponível'}</strong><small>AMBIENTE LOCAL</small></div></div>
  </section>;
}
