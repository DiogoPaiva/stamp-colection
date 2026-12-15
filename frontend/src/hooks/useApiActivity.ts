import { useSyncExternalStore } from 'react';
import { getActiveApiRequestCount, subscribeToApiActivity } from '../services/apiRequestActivity';

export default function useApiActivity(): boolean {
  return useSyncExternalStore(
    subscribeToApiActivity,
    () => getActiveApiRequestCount() > 0,
    () => false,
  );
}
