const API_BASE = import.meta.env.VITE_SERVER_URL || '';

export function apiUrl(path: string) {
  return `${API_BASE}${path}`;
}