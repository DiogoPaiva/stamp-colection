import type { ImportAdministration, ImportTerritory } from '../../types/imports';

type Props = { administrations: ImportAdministration[]; territories: ImportTerritory[]; administrationId: string; territoryIds: string[]; onAdministrationChange: (id: string) => void; onTerritoryChange: (ids: string[]) => void; onManage: () => void };

export default function ImportMappingPanel({ administrations, territories, administrationId, territoryIds, onAdministrationChange, onTerritoryChange, onManage }: Props) {
  return <div className="mapping-panel"><div><strong>Mapeamento para rascunhos</strong><span>Aplicar cria uma emissão em rascunho e liga a fonte ao registo.</span></div><div className="mapping-fields">
    <label className="field-label">Administração<select value={administrationId} onChange={(event) => onAdministrationChange(event.target.value)}><option value="">Selecionar</option>{administrations.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.code})</option>)}</select></label>
    <div className="mapping-territories"><span>Territórios</span><div>{territories.map((territory) => <label key={territory.id}><input type="checkbox" checked={territoryIds.includes(String(territory.id))} onChange={(event) => onTerritoryChange(event.target.checked ? [...territoryIds, String(territory.id)] : territoryIds.filter((id) => id !== String(territory.id)))} />{territory.canonical_name}</label>)}</div></div>
  </div>{administrations.length === 0 && <button className="secondary-button" type="button" onClick={onManage}>Criar administração postal</button>}</div>;
}
