// BİRİM TESTİ (Hafta 13): bulunan hataların regresyon testleri — H1–H6
// Her test önce hatayı yeniden üreten girdiyle yazıldı (kırmızı), sonra kod düzeltildi (yeşil).
// Hata listesi ve kök neden analizi: docs/test-raporu.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foldTr, likeEscape, SQL_FOLD_TR } from '../../src/utils/text.js';
import { toId, MAX_INT } from '../../src/utils/validate.js';
import { parseDayPlan, MAX_NOTE } from '../../src/services/trip/dayPlanInput.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { parseKeep } from '../../src/services/budget/budgetInput.js';
import * as poiRepository from '../../src/repositories/poiRepository.js';

// Express yanıt nesnesinin küçük bir taklidi
function fakeRes() {
  const res = { statusCode: 200, body: undefined };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  return res;
}
const quiet = (fn) => { const e = console.error; console.error = () => {}; try { return fn(); } finally { console.error = e; } };

// ---------- H1: Türkçe büyük harfle arama ----------
test('H1: foldTr — İ/I/ı/i farkı ve büyük/küçük harf yok sayılır, birleşen nokta kalmaz', () => {
  for (const s of ['İstiklal', 'ISTIKLAL', 'İSTİKLAL', 'istiklal', 'Istiklal']) assert.equal(foldTr(s), 'istiklal', s);
  assert.equal(foldTr('Işık'), 'işik');
  assert.ok(!foldTr('İ').includes('̇'), 'JavaScript toLowerCase() "İ"yi "i̇" (2 karakter) yapıyordu');
  assert.equal('İ'.toLowerCase().length, 2, 'hatanın kök nedeni: dile duyarsız küçültme');
  assert.match(SQL_FOLD_TR('p.name'), /^translate\(lower\(p\.name\), E'ı\\u0307', 'i'\)$/);
});

test('H1: katalog araması (veritabanısız mod) Türkçe büyük harfle de bulur', async () => {
  if (process.env.DATABASE_URL) return; // bu test bellek (seed) modunu ölçer
  for (const q of ['İstiklal', 'ISTIKLAL', 'Istiklal', 'istik']) {
    const r = await poiRepository.findMany({ search: q });
    assert.deepEqual(r.map((p) => p.name), ['İstiklal Caddesi'], q);
  }
  assert.deepEqual((await poiRepository.findMany({ search: 'çaml' })).map((p) => p.name), ['Çamlıca Tepesi']);
});

// ---------- H2: LIKE joker karakterleri ----------
test('H2: likeEscape — %, _ ve \\ kaçışlanır', () => {
  assert.equal(likeEscape('%'), '\\%');
  assert.equal(likeEscape('_a'), '\\_a');
  assert.equal(likeEscape('50%_x\\y'), '50\\%\\_x\\\\y');
  assert.equal(likeEscape('Galata'), 'Galata');
});

test('H2: "%" ve "_a" araması (bellek modu) hiçbir şey döndürmez', async () => {
  if (process.env.DATABASE_URL) return;
  assert.equal((await poiRepository.findMany({ search: '%' })).length, 0);
  assert.equal((await poiRepository.findMany({ search: '_a' })).length, 0);
});

// ---------- H3, H4: gün planı yapısı ----------
test('H3: bozuk gün yapısı 500 yerine 400 (TypeError değil ValidationError)', () => {
  for (const days of [[null], [42], ['gün'], [{ dayNumber: 1, items: 'abc' }], [{ dayNumber: 1, items: { poiId: 1 } }],
    [{ dayNumber: 1, items: [null] }], [{ dayNumber: 1, items: [7] }], 'x', null]) {
    assert.throws(() => parseDayPlan(days, 2), (e) => e.status === 400 && !(e instanceof TypeError), JSON.stringify(days));
  }
});

test('H4: not ve gün özeti uzunluk sınırı; metin olmayan not 400', () => {
  const ok = parseDayPlan([{ dayNumber: 1, summary: '  Sahil günü ', items: [{ poiId: 1, note: 'n'.repeat(MAX_NOTE) }] }], 1);
  assert.equal(ok.days[0].items[0].note.length, MAX_NOTE);
  assert.equal(ok.days[0].summary, 'Sahil günü');
  assert.throws(() => parseDayPlan([{ dayNumber: 1, items: [{ poiId: 1, note: 'n'.repeat(MAX_NOTE + 1) }] }], 1), (e) => e.status === 400);
  assert.throws(() => parseDayPlan([{ dayNumber: 1, summary: 's'.repeat(301), items: [] }], 1), (e) => e.status === 400);
  assert.throws(() => parseDayPlan([{ dayNumber: 1, items: [{ poiId: 1, note: { html: '<b>' } }] }], 1), (e) => e.status === 400);
});

test('gün planı iş kuralları korunur: gün aralığı, tekrar eden gün, R4 (POI tekrarı), saat biçimi, gün başına 15 durak', () => {
  assert.throws(() => parseDayPlan([{ dayNumber: 3, items: [] }], 2), /1 ile 2/);
  assert.throws(() => parseDayPlan([{ dayNumber: 1 }, { dayNumber: 1 }], 2), /birden fazla/);
  assert.throws(() => parseDayPlan([{ dayNumber: 1, items: [{ poiId: 5 }] }, { dayNumber: 2, items: [{ poiId: 5 }] }], 2), /POI #5/);
  assert.throws(() => parseDayPlan([{ dayNumber: 1, items: [{ poiId: 5, startTime: '9:00' }] }], 1), /SS:DD/);
  const many = Array.from({ length: 16 }, (_, i) => ({ poiId: i + 1 }));
  assert.throws(() => parseDayPlan([{ dayNumber: 1, items: many }], 1), /15 durak/);
  const r = parseDayPlan([{ dayNumber: 1, items: [{ poiId: '5', startTime: '09:30' }, { poiId: 6 }] }], 1);
  assert.deepEqual([...r.poiIds], [5, 6]);
  assert.equal(r.days[0].items[0].startTime, '09:30');
});

// ---------- H5: kimlik biçimi ----------
test('H5: toId yalnızca tam sayı veya rakam metni kabul eder; 2³¹ üstü 400', () => {
  assert.equal(toId(12), 12);
  assert.equal(toId('12'), 12);
  assert.equal(toId(' 7 '), 7);
  assert.equal(toId(String(MAX_INT)), MAX_INT);
  for (const bad of ['0x10', '1e2', '1.0', '1,5', '+3', '12abc', '', ' ', '99999999999', MAX_INT + 1, 1.5, 0, -1, null, undefined, true, [], {}]) {
    assert.throws(() => toId(bad), (e) => e.status === 400, JSON.stringify(bad));
  }
});

test('H5: aynı katı kural "kalsın" listesinde de geçerli', () => {
  assert.deepEqual(parseKeep(['3', 4]), [3, 4]);
  assert.throws(() => parseKeep('0x3'), (e) => e.status === 400);
  assert.throws(() => parseKeep('1e1'), (e) => e.status === 400);
});

// ---------- H6 ve hata yakalayıcı ----------
test('H6: 100 KB üstü gövde Türkçe 413; bozuk JSON 400', () => {
  const r1 = fakeRes();
  errorHandler(Object.assign(new Error('request entity too large'), { type: 'entity.too.large', status: 413 }), {}, r1);
  assert.equal(r1.statusCode, 413);
  assert.match(r1.body.error, /çok büyük/);
  const r2 = fakeRes();
  errorHandler(Object.assign(new Error('x'), { type: 'entity.parse.failed', status: 400 }), {}, r2);
  assert.deepEqual([r2.statusCode, r2.body.error], [400, 'Geçersiz JSON']);
});

test('hata yakalayıcı: PostgreSQL kısıt hataları anlaşılır kodlara, 500 ayrıntısı dışarı sızmaz', () => {
  const map = { 23505: 409, 23503: 409, 23514: 400, 23502: 400, '22P02': 400, '22003': 400, '22007': 400 };
  for (const [code, status] of Object.entries(map)) {
    const r = fakeRes();
    errorHandler(Object.assign(new Error('pg iç mesajı'), { code }), {}, r);
    assert.equal(r.statusCode, status, code);
    assert.ok(!r.body.error.includes('pg iç mesajı'));
  }
  const r = fakeRes();
  quiet(() => errorHandler(new Error('SELECT * FROM users şifre=...'), {}, r));
  assert.deepEqual([r.statusCode, r.body.error], [500, 'Sunucu hatası'], 'iç hata mesajı kullanıcıya gösterilmez');
  const r503 = fakeRes();
  errorHandler(Object.assign(new Error('Bu işlem için veritabanı bağlantısı gerekli'), { status: 503 }), {}, r503);
  assert.equal(r503.statusCode, 503);
  assert.match(r503.body.error, /veritabanı/);
});
