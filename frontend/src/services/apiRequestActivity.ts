const listeners = new Set<() => void>();
let activeRequests = 0;

function publish() {
  listeners.forEach((listener) => listener());
}

export function trackApiRequest(): () => void {
  activeRequests += 1;
  publish();

  let completed = false;
  return () => {
    if (completed) return;
    completed = true;
    activeRequests = Math.max(0, activeRequests - 1);
    publish();
  };
}

export function subscribeToApiActivity(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getActiveApiRequestCount(): number {
  return activeRequests;
}
