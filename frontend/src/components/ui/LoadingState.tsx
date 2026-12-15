import LoadingSpinner from './LoadingSpinner';

export default function LoadingState({ label = 'A carregar dados…' }: { label?: string }) {
  return <div className="loading-state" role="status" aria-live="polite" aria-busy="true">
    <LoadingSpinner />
    <span>{label}</span>
  </div>;
}
