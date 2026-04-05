const API = '/api';

export async function api(path, options = {}) {
  const res = await fetch(API + path, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...(options.body && typeof options.body === 'object' && !(options.body instanceof FormData) ? { body: JSON.stringify(options.body) } : { body: options.body }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

export const auth = {
  register: (email, password) => api('/auth/register', { method: 'POST', body: { email, password } }),
  login: (email, password) => api('/auth/login', { method: 'POST', body: { email, password } }),
  logout: () => api('/auth/logout', { method: 'POST' }),
  refresh: () => api('/auth/refresh', { method: 'POST' }),
  me: () => api('/auth/me'),
};

export const user = {
  getProfile: () => api('/user/profile'),
  updateProfile: (data) => api('/user/profile', { method: 'PATCH', body: data }),
};

export const memory = {
  list: () => api('/memory'),
  add: (category, key, value) => api('/memory', { method: 'POST', body: { category, key, value } }),
  delete: (id) => api(`/memory/${id}`, { method: 'DELETE' }),
};

export async function streamChat(message, onChunk) {
  const res = await fetch(API + '/chat/stream', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Chat failed');
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() || '';
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const raw = line.slice(6);
        if (raw === '[DONE]') return;
        try {
          const obj = JSON.parse(raw);
          if (obj.text) onChunk(obj.text);
          if (obj.error) onChunk(`[Error: ${obj.error}]`);
        } catch (_) {}
      }
    }
  }
}

export function getChatHistory() {
  return api('/chat/history');
}
