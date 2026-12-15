import Icon from '../ui/Icon';

type Props = { heading: string; showAddCollection?: boolean; onAddCollection?: () => void; onToggleMobileTree: () => void };

export default function AppTopbar({ heading, showAddCollection = false, onAddCollection, onToggleMobileTree }: Props) {
  return <header className="topbar"><div className="breadcrumb"><button className="mobile-tree-toggle" onClick={onToggleMobileTree} aria-label="Abrir árvore de territórios"><Icon name="dashboard" /></button><span>Catálogo</span><Icon name="chevron" /><strong>{heading}</strong></div><div className="topbar-actions">{showAddCollection && <button className="topbar-add-button" type="button" onClick={onAddCollection} aria-label="Adicionar à coleção" title="Adicionar à coleção"><Icon name="plus" /></button>}<span className="local-badge"><span /> LOCAL</span><span className="avatar" aria-label="Utilizador">F</span></div></header>;
}
