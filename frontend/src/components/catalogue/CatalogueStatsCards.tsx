import Icon from '../ui/Icon';
import type { CatalogueStats } from '../../types/catalogue';

export default function CatalogueStatsCards({ stats }: { stats: CatalogueStats | null }) {
  return <section className="stats-grid browser-stats" aria-label="Resumo da coleção">
    <article className="stat-card"><div className="stat-top"><span>Emissões</span><span className="stat-icon"><Icon name="dashboard" /></span></div><strong>{stats?.issue_count.toLocaleString('pt-PT') ?? '—'}</strong><small>no catálogo</small></article>
    <article className="stat-card"><div className="stat-top"><span>Selos catalogados</span><span className="stat-icon"><Icon name="stampSmall" /></span></div><strong>{stats?.stamp_count.toLocaleString('pt-PT') ?? '—'}</strong><small>Portugal e territórios históricos</small></article>
    <article className="stat-card"><div className="stat-top"><span>Na coleção</span><span className="stat-icon owned-icon">✓</span></div><strong>{stats?.owned_count.toLocaleString('pt-PT') ?? '—'}</strong><small>selos registados como possuídos</small></article>
    <article className="stat-card"><div className="stat-top"><span>Em falta</span><span className="stat-icon missing-icon">!</span></div><strong>{stats?.missing_count.toLocaleString('pt-PT') ?? '—'}</strong><small>sem exemplar registado</small></article>
  </section>;
}
