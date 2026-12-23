const api = async (path, options = {}) => {
  const token = localStorage.getItem('syncspace-token');
  const response = await fetch('/api' + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(data.message || 'Request failed');
  return data;
};

export default api;
