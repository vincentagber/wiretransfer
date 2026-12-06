const APP_URL = process.env.NEXT_PUBLIC_APP_URL || '';

export function getApiBaseUrl(): string {
  return APP_URL.replace(/\/$/, '');
}

export function apiUrl(path: string): string {
  const base = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}
