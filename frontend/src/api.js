import { TOKEN_KEY, API_URL } from './utils/constants';

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = API_URL ? `${API_URL}${normalizedPath}` : normalizedPath;

  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}
