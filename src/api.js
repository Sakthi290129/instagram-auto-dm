async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getConfigStatus: () => request('/api/config/status'),
  getAccount: () => request('/api/account'),
  connectDemo: () => request('/api/auth/demo', { method: 'POST' }),
  connectWithToken: (body) => request('/api/auth/token', { method: 'POST', body: JSON.stringify(body) }),
  getInstagramAuthUrl: () => request('/api/auth/instagram/url'),
  refreshToken: () => request('/api/auth/refresh', { method: 'POST' }),
  disconnectAccount: () => request('/api/auth/disconnect', { method: 'POST' }),
  getMedia: (sync = false) => request(`/api/media${sync ? '?sync=1' : ''}`),
  getAutomations: () => request('/api/automations'),
  createAutomation: (body) => request('/api/automations', { method: 'POST', body: JSON.stringify(body) }),
  updateAutomation: (id, body) => request(`/api/automations/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  toggleAutomation: (id, active) =>
    request(`/api/automations/${id}`, { method: 'PATCH', body: JSON.stringify({ active }) }),
  deleteAutomation: (id) => request(`/api/automations/${id}`, { method: 'DELETE' }),
  getLogs: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    if (params.q) qs.set('q', params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/logs${suffix}`);
  },
  clearLogs: () => request('/api/logs', { method: 'DELETE' }),
  getAnalytics: () => request('/api/analytics'),
  simulateEvent: (body) => request('/api/simulator/trigger', { method: 'POST', body: JSON.stringify(body) }),
  simulatePostback: (body) => request('/api/simulator/postback', { method: 'POST', body: JSON.stringify(body) }),
};
