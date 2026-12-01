const RAW_API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

export const API_ORIGIN = RAW_API_URL;

/**
 * Resolve an API path against VITE_API_URL when configured,
 * or keep it relative so the local Vite dev proxy handles it.
 */
export function apiUrl(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return API_ORIGIN ? `${API_ORIGIN}${normalizedPath}` : normalizedPath;
}

/**
 * Resolve backend-hosted upload/media paths (/uploads/...) against VITE_API_URL
 * when the static frontend is deployed separately from the Express backend.
 */
export function resolveMediaUrl(url) {
  if (!url || typeof url !== 'string') return url || null;
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('/')) {
    return API_ORIGIN ? `${API_ORIGIN}${url}` : url;
  }
  return url;
}
