// ENTEGRASYON TESTİ (Hafta 13): sınır durumları, yetki (IDOR) ve hata senaryoları — gerçek HTTP + SQL
//
//   1. terminal:  npm run db:setup && npm run dev
//   2. terminal:  npm run test:entegrasyon
//
// İki sentetik kullanıcı açar (A ve B). B, A'nın rotasına hiçbir yoldan erişememeli.
// Hafta 13'te bulunan hataların (H1–H6) gerçek API üzerinde bir daha çıkmadığını da kontrol eder.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

const API = (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '');

async function call(method, path, { body, token, raw } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { method, headers, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: res.headers };
}

let skip = false;
const A = {};
const B = {};

async function register(who, tag) {
  const email = `sinir-${tag}-${Date.now()}@example.com`;
  const r = await call('POST', '/api/auth/register', { body: { fullName: `Sınır Testi ${tag}`, email, password: 'Deneme1234!' } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  who.token = r.data.token;
  who.id = r.data.user.id;
}

before(async () => {
  try {
    const { data } = await call('GET', '/api/health');
    if (data?.database !== 'postgres') { skip = 'API veritabanısız (bellek) modda; DATABASE_URL tanımlayın'; return; }
  } catch {
    skip = `API'ye ulaşılamadı (${API}); önce "npm run dev" çalıştırın`;
    return;
  }
  await register(A, 'a');
  await register(B, 'b');
  await call('PUT', '/api/profile', { token: A.token, body: { interests: [{ slug: 'tarih', weight: 5 }, { slug: 'manzara', weight: 4 }], budget: 'orta' } });
  const g = await call('POST', '/api/trips/generate', { token: A.token, body: { title: 'A rotası', days: 1, startDate: '2026-12-12' } });
  assert.equal(g.status, 201, JSON.stringify(g.data));
  A.tripId = g.data.trip.id;
});

after(async () => {
  if (skip) return;
  if (A.tripId) await call('DELETE', `/api/trips/${A.tripId}`, { token: A.token });
  if (A.manualId) await call('DELETE', `/api/trips/${A.manualId}`, { token: A.token });
  await call('POST', '/api/auth/logout', { token: A.token });
  await call('POST', '/api/auth/logout', { token: B.token });
});

test('IDOR: B, A\'nın rotasına hiçbir uçtan erişemez (403), girişsiz 401', async (t) => {
  if (skip) return t.skip(skip);
  const id = A.tripId;
  const cases = [
    ['GET', `/api/trips/${id}`], ['PATCH', `/api/trips/${id}`, { title: 'ele geçirildi' }], ['DELETE', `/api/trips/${id}`],
    ['POST', `/api/trips/${id}/share`, { isPublic: true }], ['GET', `/api/trips/${id}/days/1/path`],
    ['POST', `/api/trips/${id}/guide`], ['GET', `/api/trips/${id}/budget`], ['PUT', `/api/trips/${id}/budget`, { limit: 1 }],
    ['POST', `/api/trips/${id}/budget/apply`, { steps: ['cikar:1:'] }], ['GET', `/api/trips/${id}/summary`],
    ['GET', `/api/trips/${id}/export?format=csv`], ['GET', `/api/users/${A.id}`], ['GET', `/api/users/${A.id}/trips`],
  ];
  for (const [m, p, body] of cases) {
    assert.equal((await call(m, p, { token: B.token, body })).status, 403, `${m} ${p} (B)`);
    assert.equal((await call(m, p, { body })).status, 401, `${m} ${p} (girişsiz)`);
  }
  const still = await call('GET', `/api/trips/${id}`, { token: A.token });
  assert.equal(still.data.title, 'A rotası', 'B\'nin denemeleri hiçbir şeyi değiştirmedi');
  assert.equal(still.data.is_public, false);
});

test('Bozuk istekler 400/413 döner, sunucu hatası (500) değil — H6', async (t) => {
  if (skip) return t.skip(skip);
  const bad = await call('POST', '/api/trips/plan', { token: A.token, raw: '{"days": 1,', body: undefined });
  // raw gövde Content-Type olmadan gider; JSON başlığıyla tekrar dene
  const res = await fetch(`${API}/api/trips/plan`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${A.token}` }, body: '{"days": 1,' });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'Geçersiz JSON');
  assert.ok(bad.status < 500);

  const big = await fetch(`${API}/api/trips/plan`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${A.token}` },
    body: JSON.stringify({ title: 'x'.repeat(120 * 1024) }),
  });
  assert.equal(big.status, 413);
  assert.match((await big.json()).error, /çok büyük/, 'H6: Türkçe mesaj');

  assert.equal((await call('GET', '/api/olmayan-uc')).status, 404);
});

test('Kimlik biçimi: abc, 0x10, 1e2, 1.0 ve 2³¹ üstü 400 — H5', async (t) => {
  if (skip) return t.skip(skip);
  for (const raw of ['abc', '0x10', '1e2', '1.0', '99999999999', '0', '-3']) {
    const r = await call('GET', `/api/trips/${raw}`, { token: A.token });
    assert.equal(r.status, 400, `${raw} → ${r.status}`);
  }
  const r = await call('POST', '/api/trips/plan', { token: A.token, body: { days: 1, mustInclude: ['0x1'] } });
  assert.equal(r.status, 400);
});

test('Elle rota: bozuk gün yapısı ve uzun not 400 — H3, H4', async (t) => {
  if (skip) return t.skip(skip);
  const base = { city: 'İstanbul', title: 'Elle', dayCount: 2 };
  for (const days of [[null], [{ dayNumber: 1, items: 'abc' }], [{ dayNumber: 1, items: [null] }],
    [{ dayNumber: 1, items: [{ poiId: 1, note: 'n'.repeat(301) }] }], [{ dayNumber: 3, items: [] }],
    [{ dayNumber: 1, items: [{ poiId: 1 }] }, { dayNumber: 2, items: [{ poiId: 1 }] }]]) {
    const r = await call('POST', '/api/trips', { token: A.token, body: { ...base, days } });
    assert.equal(r.status, 400, `${JSON.stringify(days).slice(0, 60)} → ${r.status} ${JSON.stringify(r.data)}`);
  }
  const ok = await call('POST', '/api/trips', { token: A.token, body: { ...base, days: [{ dayNumber: 1, items: [{ poiId: 1, note: 'n'.repeat(300) }, { poiId: 2 }] }] } });
  assert.equal(ok.status, 201, JSON.stringify(ok.data));
  A.manualId = ok.data.id;
});

test('Katalog araması: Türkçe büyük harf bulunur, joker karakter kaçışlanır, uzun metin 400 — H1, H2', async (t) => {
  if (skip) return t.skip(skip);
  for (const q of ['İstiklal', 'istiklal', 'ISTIKLAL', 'İSTİKLAL']) {
    const r = await call('GET', `/api/pois?q=${encodeURIComponent(q)}`);
    assert.equal(r.status, 200);
    assert.ok(r.data.some((p) => p.name === 'İstiklal Caddesi'), `${q} ile bulunmalı`);
  }
  assert.equal((await call('GET', `/api/pois?q=${encodeURIComponent('%')}`)).data.length, 0, '"%" tüm kataloğu döndürmemeli');
  assert.equal((await call('GET', `/api/pois?q=${encodeURIComponent('_a')}`)).data.length, 0);
  assert.equal((await call('GET', `/api/pois?q=${'a'.repeat(81)}`)).status, 400);
});

test('Gezi özeti ve dışa aktarma: eksik veriyle takvim 400, CSV yine iner; kapalı paylaşım 404', async (t) => {
  if (skip) return t.skip(skip);
  const s = await call('GET', `/api/trips/${A.manualId}/summary`, { token: A.token });
  assert.equal(s.status, 200);
  assert.equal(s.data.exportable.ics, false);
  assert.ok(s.data.warnings.length >= 2, 'tarih ve saat eksikliği uyarılmalı');
  assert.equal((await call('GET', `/api/trips/${A.manualId}/export?format=ics`, { token: A.token })).status, 400);
  assert.equal((await call('GET', `/api/trips/${A.manualId}/export?format=csv`, { token: A.token })).status, 200);
  assert.equal((await call('GET', `/api/trips/${A.tripId}/export?format=ics&reminder=45`, { token: A.token })).status, 400);

  const detail = await call('GET', `/api/trips/${A.tripId}`, { token: A.token });
  assert.equal((await call('GET', `/api/trips/shared/${detail.data.share_code}/summary`)).status, 404, 'paylaşım kapalıyken özet de kapalı');
  assert.equal((await call('GET', `/api/trips/shared/${detail.data.share_code}/export?format=csv`)).status, 404);
});

test('Bütçe sınır durumları: metin sayı kabul, mantıksal değer 400; sınırsız uygulama 400', async (t) => {
  if (skip) return t.skip(skip);
  const noLimit = await call('POST', `/api/trips/${A.manualId}/budget/apply`, { token: A.token, body: { steps: ['cikar:1:'] } });
  assert.equal(noLimit.status, 400, 'sınır yokken uygulanacak öneri yok');
  assert.equal((await call('PUT', `/api/trips/${A.manualId}/budget`, { token: A.token, body: { limit: true } })).status, 400);
  assert.equal((await call('PUT', `/api/trips/${A.manualId}/budget`, { token: A.token, body: { limit: '1500', travelers: '2' } })).status, 200);
  assert.equal((await call('GET', `/api/trips/${A.manualId}/budget?keep=1,x`, { token: A.token })).status, 400);
  assert.equal((await call('POST', `/api/trips/${A.manualId}/budget/apply`, { token: A.token, body: { steps: [] } })).status, 400);
});
