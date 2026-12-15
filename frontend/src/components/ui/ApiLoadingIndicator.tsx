import LoadingSpinner from './LoadingSpinner';
import useApiActivity from '../../hooks/useApiActivity';

export default function ApiLoadingIndicator() {
  const isLoading = useApiActivity();

  if (!isLoading) return null;

  return <div className="api-loading-indicator" role="status" aria-live="polite">
    <LoadingSpinner size="small" />
    <span>A carregar dados…</span>
  </div>;
}
