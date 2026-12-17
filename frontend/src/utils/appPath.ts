export function appPath(path: string): string {
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${basePath}/${path.replace(/^\/+/, '')}`;
}
