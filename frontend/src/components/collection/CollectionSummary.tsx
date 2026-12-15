import Icon from '../ui/Icon';
import type { CollectionStats } from '../../types/collection';

export default function CollectionSummary({ stats }: { stats: CollectionStats | null }) {
  const value = (count: number | undefined) => count?.toLocaleString('pt-PT') ?? '—';
  const money = (amount: string | null | undefined) => amount === null || amount === undefined
    ? '—'
    : Number(amount).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' });
  const coverage = (count: number | undefined) => `${value(count)}/${value(stats?.owned_count)} selos`;
  return <section className="sidebar-collection-summary" aria-label="A coleção em números">
    <p className="sidebar-collection-heading">A COLEÇÃO EM NÚMEROS</p>
    <div className="sidebar-collection-metrics">
      <div className="is-owned"><Icon name="stampSmall" /><strong>{value(stats?.owned_count)}</strong><span>selos</span></div>
      <div className="is-quantity"><Icon name="quantity" /><strong>{value(stats?.owned_quantity)}</strong><span>exemplares</span></div>
      <div className="is-wanted"><Icon name="search" /><strong>{value(stats?.wanted_count)}</strong><span>à procura</span></div>
    </div>
    <div className="sidebar-collection-values">
      <div><span>Valor colecionador</span><strong>{money(stats?.collector_value)}</strong><small>{coverage(stats?.collector_valued_count)}</small></div>
      <div><span>Valor catálogo</span><strong>{money(stats?.catalogue_value)}</strong><small>{coverage(stats?.catalogue_valued_count)}</small></div>
    </div>
  </section>;
}
