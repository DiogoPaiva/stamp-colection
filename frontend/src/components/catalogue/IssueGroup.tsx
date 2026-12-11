import StampListItem from './StampListItem';
import type { Stamp } from '../../types/catalogue';

type Props = { year: number; issue: { id: number; title: string; stamps: Stamp[] }; onPreview: (stamp: Stamp) => void; onEdit: (stamp: Stamp) => void; onAdded: (stamp: Stamp, quantity: number, condition: string) => void };

export default function IssueGroup({ year, issue, onPreview, onEdit, onAdded }: Props) {
  return <section className="year-issue">
    <header><div><span className="issue-year-label">{year}</span><h3>{issue.title}</h3></div><span className="issue-total">{issue.stamps.length} {issue.stamps.length === 1 ? 'selo' : 'selos'}</span></header>
    <div className="stamp-list">{issue.stamps.map((stamp) => <StampListItem key={stamp.id} stamp={stamp} issueTitle={issue.title} onPreview={onPreview} onEdit={onEdit} onAdded={onAdded} />)}</div>
  </section>;
}

