import type { CollectionStats } from '../../types/collection';

export default function CollectionSummary({ stats, wantedCount }: { stats: CollectionStats; wantedCount: number }) {
  return <div className="collection-summary"><div><strong>{stats.owned_count.toLocaleString('pt-PT')}</strong><span>selos possuídos</span></div><div><strong>{wantedCount.toLocaleString('pt-PT')}</strong><span>à procura</span></div><div><strong>{stats.missing_count.toLocaleString('pt-PT')}</strong><span>em falta no catálogo</span></div></div>;
}
