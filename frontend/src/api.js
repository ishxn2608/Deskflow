const BASE_URL = process.env.REACT_APP_API_URL || '';

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

export const api = {
  getTickets: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.priority) qs.set('priority', params.priority);
    if (params.breached) qs.set('breached', 'true');
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/tickets${query}`);
  },

  createTicket: (data) =>
    request('/tickets', { method: 'POST', body: JSON.stringify(data) }),

  updateTicket: (id, data) =>
    request(`/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

  deleteTicket: (id) =>
    request(`/tickets/${id}`, { method: 'DELETE' }),

  getStats: () => request('/tickets/stats'),
};
