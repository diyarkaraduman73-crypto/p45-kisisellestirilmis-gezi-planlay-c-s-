// Servis katmanı: backend API ile tüm iletişim buradan geçer.
const RAW_API_URL = (import.meta.env?.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');
// Render Blueprint yalnızca alan adını verebilir (ör. gezi-api.onrender.com): https:// eklenir
const API_URL = /^https?:\/\//.test(RAW_API_URL) ? RAW_API_URL : `https://${RAW_API_URL}`;
const TOKEN_KEY = 'gezi.token';

// Token sessionStorage'da: sekme kapanınca silinir (localStorage'a göre daha kısa ömürlü).
// Risk ve alternatifler için: docs/guvenlik-notu.md
export const tokenStore = {
  get: () => { try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t) => { try { sessionStorage.setItem(TOKEN_KEY, t); } catch { /* yok say */ } },
  clear: () => { try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* yok say */ } },
};

function toQuery(f) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) {
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) continue;
    p.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  return p.toString();
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    // Ağ hatası: sunucu uyuyor/kapalı, adres yanlış veya CORS izni yok
    throw new Error(`Sunucuya ulaşılamadı (${API_URL}). Sunucu uykudan uyanıyor olabilir; 1 dakika sonra sayfayı yenileyin.`);
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && token) {
    // Oturum sunucuda bitti/iptal edildi → istemci tarafını da temizle
    tokenStore.clear();
    window.dispatchEvent(new Event('auth:expired'));
  }
  if (!res.ok) {
    const err = new Error(data.error || `İstek başarısız (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// Dosya indirme (Hafta 12): yetkili istek → Blob → geçici bağlantı. Dosya adı sunucunun
// Content-Disposition başlığından okunur (CORS'ta exposedHeaders ile izin verildi).
async function download(path, fallbackName) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try { res = await fetch(`${API_URL}${path}`, { headers }); }
  catch { throw new Error(`Sunucuya ulaşılamadı (${API_URL}).`); }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `İndirme başarısız (${res.status})`);
  }
  const disp = res.headers.get('Content-Disposition') || '';
  const m = disp.match(/filename\*=UTF-8''([^;]+)/) || disp.match(/filename="([^"]+)"/);
  const name = m ? decodeURIComponent(m[1]) : fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return name;
}

export const api = {
  health: () => request('/api/health'),
  interests: () => request('/api/interests'),
  tags: () => request('/api/tags'),
  // filtre: { city, interests[], tags[], q, priceMax, lat, lng, radiusKm, includeInactive }
  pois: (f = {}) => request(`/api/pois?${toQuery(f)}`),
  poisForMe: (f = {}) => request(`/api/pois/for-me?${toQuery(f)}`),

  // ilgi profili (her zaman giriş yapan kullanıcının)
  profile: () => request('/api/profile'),
  saveProfile: (data) => request('/api/profile', { method: 'PUT', body: data }),

  // kimlik doğrulama
  register: (data) => request('/api/auth/register', { method: 'POST', body: data }),
  login: (email, password) => request('/api/auth/login', { method: 'POST', body: { email, password } }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request('/api/auth/me'),
  changePassword: (currentPassword, newPassword) =>
    request('/api/auth/password', { method: 'POST', body: { currentPassword, newPassword } }),

  // gezgin
  myTrips: (userId) => request(`/api/users/${userId}/trips`),
  trip: (id) => request(`/api/trips/${id}`),
  deleteTrip: (id) => request(`/api/trips/${id}`, { method: 'DELETE' }),
  // rota üretimi
  planTrip: (params) => request('/api/trips/plan', { method: 'POST', body: params }),
  generateTrip: (params) => request('/api/trips/generate', { method: 'POST', body: params }),
  shareTrip: (id, isPublic, regenerate = false) =>
    request(`/api/trips/${id}/share`, { method: 'POST', body: { isPublic, regenerate } }),
  sharedTrip: (code) => request(`/api/trips/shared/${encodeURIComponent(code)}`),

  // harita entegrasyonu (Hafta 9): gerçek yürüme yolu — anahtar sunucuda, tarayıcı servisle doğrudan konuşmaz
  routePath: (points, modes) => request('/api/routing/path', { method: 'POST', body: { points, modes } }),
  tripDayPath: (id, day) => request(`/api/trips/${id}/days/${day}/path`),
  // yapay zekâ (Hafta 10): kişisel gezi rehberi + yerel öneriler (anahtar sunucuda)
  generateGuide: (id) => request(`/api/trips/${id}/guide`, { method: 'POST' }),
  aiLogs: () => request('/api/ai-logs?limit=30'),
  // bütçe optimizasyonu (Hafta 11): maliyet + öneriler; sınır/kişi; önerileri uygula (plan sunucuda yeniden hesaplanır)
  tripBudget: (id, keep = []) => request(`/api/trips/${id}/budget${keep.length ? `?keep=${keep.join(',')}` : ''}`),
  setTripBudget: (id, data) => request(`/api/trips/${id}/budget`, { method: 'PUT', body: data }),
  applyTripBudget: (id, steps, keep = []) => request(`/api/trips/${id}/budget/apply`, { method: 'POST', body: { steps, keep } }),
  // gezi özeti (Hafta 12): metrikler + harita verisi; dışa aktarma csv | ics | json
  tripSummary: (id) => request(`/api/trips/${id}/summary`),
  sharedSummary: (code) => request(`/api/trips/shared/${encodeURIComponent(code)}/summary`),
  exportTrip: (id, format, reminder = 30) => download(`/api/trips/${id}/export?format=${format}&reminder=${reminder}`, `gezi.${format}`),
  exportShared: (code, format, reminder = 30) =>
    download(`/api/trips/shared/${encodeURIComponent(code)}/export?format=${format}&reminder=${reminder}`, `gezi.${format}`),
  sharedDayPath: (code, day) => request(`/api/trips/shared/${encodeURIComponent(code)}/days/${day}/path`),

  // yönetici
  users: () => request('/api/users?limit=100'),
  changeRole: (id, role) => request(`/api/users/${id}/role`, { method: 'PATCH', body: { role } }),
  createPoi: (data) => request('/api/pois', { method: 'POST', body: data }),
  updatePoi: (id, data) => request(`/api/pois/${id}`, { method: 'PATCH', body: data }),
  createTag: (name) => request('/api/tags', { method: 'POST', body: { name } }),
  deletePoi: (id) => request(`/api/pois/${id}`, { method: 'DELETE' }),
};
