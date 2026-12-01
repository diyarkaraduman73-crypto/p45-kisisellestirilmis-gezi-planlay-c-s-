// BİRİM TESTİ: Bütçe Optimizasyon Modülü (Hafta 11) — maliyet modeli, optimizasyon, girdi doğrulama
// Veritabanı ve sunucu gerekmez:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ASSUMPTIONS, entryFee, itemCost, dayCost, budgetStatus, estimateTripCost } from '../../src/services/budget/costModel.js';
import { optimizeBudget, applySteps, candidateMoves, rescheduleDay, MAX_STEPS } from '../../src/services/budget/budgetOptimizer.js';
import { parseBudgetInput, parseKeep, stepSignature } from '../../src/services/budget/budgetInput.js';
import { generatePlan, toMin } from '../../src/services/planner.js';
import { POIS } from '../../src/data/seed.js';

const A = ASSUMPTIONS;
const WEIGHTS = { tarih: 5, manzara: 4, sanat: 3, doga: 2 };
const catalog = POIS.filter((p) => WEIGHTS[p.interest]).map((p) => ({ ...p, score: WEIGHTS[p.interest] * 20 }));
const byId = new Map(catalog.map((p) => [p.id, p]));

// Planlayıcının ürettiği gerçekçi bir plan (fiyat seviyesi eklenmiş)
function samplePlan(days = 2) {
  const plan = generatePlan(catalog, { days, pace: 'normal', dayStart: '09:00', dayEnd: '19:00', start: null, mustInclude: [] });
  for (const d of plan.days) for (const it of d.items) Object.assign(it, { price_level: byId.get(it.poi_id).price_level });
  return plan;
}
const ctx = (extra = {}) => ({ limit: null, travelers: 1, budgetLevel: 'orta', start: null, dayStart: '09:00', dayEnd: '19:00', pace: 'normal', ...extra });

// ---------- Maliyet modeli ----------
test('giriş ücreti fiyat seviyesinden; bilinmeyen seviye en pahalı sayılır (iyimser olmamak için)', () => {
  assert.equal(entryFee(0), 0);
  assert.equal(entryFee(2), A.entryByPriceLevel[2]);
  assert.equal(entryFee(undefined), A.entryByPriceLevel[3]);
  assert.equal(entryFee(9), A.entryByPriceLevel[3]);
});

test('durak maliyeti: toplu taşımayla gelinirse bir biniş eklenir, yürüyüşte eklenmez', () => {
  assert.deepEqual(itemCost({ price_level: 1, travel_mode: 'toplu-tasima' }), { giris: A.entryByPriceLevel[1], ulasim: A.transitFare });
  assert.deepEqual(itemCost({ price_level: 1, travel_mode: 'yuruyus' }), { giris: A.entryByPriceLevel[1], ulasim: 0 });
  assert.deepEqual(itemCost({ price_level: 0, travel_mode: null }), { giris: 0, ulasim: 0 });
});

test('gün maliyeti: kişi sayısıyla çarpılır; durağı olan güne bir öğle yemeği, boş güne yemek yok', () => {
  const day = { day_number: 1, items: [
    { poi_id: 1, name: 'A', price_level: 2, travel_mode: null },
    { poi_id: 2, name: 'B', price_level: 0, travel_mode: 'toplu-tasima' },
  ] };
  const one = dayCost(day, { travelers: 1, budgetLevel: 'dusuk' });
  const expected = A.entryByPriceLevel[2] + A.transitFare + A.mealByBudget.dusuk;
  assert.equal(one.per_person, expected);
  assert.equal(one.total, expected);
  const three = dayCost(day, { travelers: 3, budgetLevel: 'dusuk' });
  assert.equal(three.total, Math.round(expected * 3 * 100) / 100);
  assert.equal(three.categories.yemek, A.mealByBudget.dusuk * 3);
  assert.equal(dayCost({ day_number: 2, items: [] }).total, 0, 'boş gün 0 TL');
});

test('yemek bütçe tercihine göre değişir; bilinmeyen tercih "orta" sayılır', () => {
  const day = { day_number: 1, items: [{ poi_id: 1, name: 'A', price_level: 0 }] };
  assert.equal(dayCost(day, { budgetLevel: 'yuksek' }).categories.yemek, A.mealByBudget.yuksek);
  assert.equal(dayCost(day, { budgetLevel: 'bilinmiyor' }).categories.yemek, A.mealByBudget.orta);
});

test('rota toplamı = günlerin toplamı = kategorilerin toplamı; kişi başı = toplam / kişi', () => {
  const c = estimateTripCost(samplePlan(3), { travelers: 2, budgetLevel: 'orta' });
  const byDays = c.days.reduce((a, d) => a + d.total, 0);
  const byCat = Object.values(c.categories).reduce((a, x) => a + x, 0);
  assert.ok(Math.abs(c.total - byDays) < 0.01);
  assert.ok(Math.abs(c.total - byCat) < 0.01);
  assert.ok(Math.abs(c.per_person * 2 - c.total) < 0.02);
  assert.equal(c.assumptions_version, A.version);
});

test('bütçe durumu: limitsiz / uygun / sınırda (%90 üstü) / aşım; sınıra tam eşit aşım değildir', () => {
  assert.equal(budgetStatus(5000, null).code, 'limitsiz');
  assert.equal(budgetStatus(800, 1000).code, 'uygun');
  assert.equal(budgetStatus(900, 1000).code, 'uygun', 'tam %90 henüz sınırda değil');
  assert.equal(budgetStatus(901, 1000).code, 'sinirda');
  assert.equal(budgetStatus(1000, 1000).code, 'sinirda');
  const over = budgetStatus(1250, 1000);
  assert.equal(over.code, 'asim');
  assert.equal(over.remaining, -250);
});

// ---------- Optimizasyon ----------
test('sınır yoksa veya bütçe yetiyorsa öneri üretilmez (B5)', () => {
  const plan = samplePlan();
  assert.equal(optimizeBudget(plan, catalog, ctx()).steps.length, 0);
  const total = estimateTripCost(plan, { travelers: 1 }).total;
  const r = optimizeBudget(plan, catalog, ctx({ limit: Math.ceil(total) }));
  assert.equal(r.steps.length, 0);
  assert.equal(r.reachable, true);
});

test('aşımda: her adım tasarruf sağlar, toplam her adımda azalır, en fazla 6 adım', () => {
  const plan = samplePlan();
  const before = estimateTripCost(plan, { travelers: 2 }).total;
  const r = optimizeBudget(plan, catalog, ctx({ travelers: 2, limit: Math.round(before * 0.5) }));
  assert.ok(r.steps.length >= 1 && r.steps.length <= MAX_STEPS);
  let prev = before;
  for (const s of r.steps) {
    assert.ok(s.saving > 0, 'tasarrufsuz adım olmamalı');
    assert.ok(s.total_after < prev, 'toplam azalmalı');
    assert.ok(s.text.includes(s.from.name), 'öneri metni durağı adıyla anmalı');
    prev = s.total_after;
  }
  assert.equal(r.after.total, prev);
  assert.equal(r.reachable, r.after.total <= Math.round(before * 0.5));
});

test('optimize edilmiş plan kısıtlara uyar: pencere içinde, tekrar yok, hiçbir gün boşalmaz', () => {
  const plan = samplePlan(3);
  const r = optimizeBudget(plan, catalog, ctx({ limit: 1000 }));
  const seen = new Set();
  for (const d of r.plan.days) {
    assert.ok(d.items.length >= 1, `${d.day_number}. gün boşaldı`);
    let prevEnd = toMin('09:00');
    for (const it of d.items) {
      assert.ok(!seen.has(it.poi_id), 'POI tekrar ediyor');
      seen.add(it.poi_id);
      assert.ok(toMin(it.start_time) >= prevEnd, 'zaman çakışması');
      assert.ok(toMin(it.end_time) <= toMin('19:00'), 'pencere dışına taşıyor');
      prevEnd = toMin(it.end_time);
    }
  }
});

test('değiştirme, çıkarmadan önce gelir: aynı türden ucuz ve yakın yer varsa puan kaybı olmadan değiştirir', () => {
  // Kurgusal mini katalog: pahalı müze ve 1 km ötede ücretsiz aynı türden yer
  const pahali = { id: 101, name: 'Pahalı Müze', interest: 'tarih', price_level: 3, lat: 41.0086, lng: 28.9802, visit_minutes: 60, score: 100 };
  const ucuz = { id: 102, name: 'Ücretsiz Müze', interest: 'tarih', price_level: 0, lat: 41.0150, lng: 28.9802, visit_minutes: 60, score: 100 };
  const baska = { id: 103, name: 'Park', interest: 'doga', price_level: 0, lat: 41.0100, lng: 28.9850, visit_minutes: 60, score: 40 };
  const plan = { days: [{ day_number: 1, items: [
    { ...pahali, poi_id: 101, travel_mode: null }, { ...baska, poi_id: 103, travel_mode: 'yuruyus' },
  ] }] };
  const r = optimizeBudget(plan, [pahali, ucuz, baska], ctx({ limit: 1000 }));
  assert.equal(r.steps[0].type, 'degistir');
  assert.equal(r.steps[0].to.poi_id, 102);
  assert.equal(r.steps[0].score_change, 0);
  assert.equal(r.reachable, true);
  assert.deepEqual(r.plan.days[0].items.map((i) => i.poi_id), [102, 103]);
});

test('değiştirme adayı: farklı tür, daha pahalı, 4 km\'den uzak veya rotada olan yer seçilmez', () => {
  const item = { poi_id: 1, id: 1, name: 'X', interest: 'tarih', price_level: 2, lat: 41.0, lng: 28.97, visit_minutes: 45, score: 100 };
  const other = { poi_id: 2, id: 2, name: 'Y', interest: 'sanat', price_level: 0, lat: 41.001, lng: 28.97, visit_minutes: 45, score: 60 };
  const cat = [
    { id: 10, name: 'Tür farklı', interest: 'sanat', price_level: 0, lat: 41.002, lng: 28.97, visit_minutes: 45, score: 60 },
    { id: 11, name: 'Daha pahalı', interest: 'tarih', price_level: 3, lat: 41.002, lng: 28.97, visit_minutes: 45, score: 100 },
    { id: 12, name: 'Çok uzak', interest: 'tarih', price_level: 0, lat: 41.1, lng: 28.97, visit_minutes: 45, score: 100 },
    { id: 2, name: 'Y', interest: 'sanat', price_level: 0, lat: 41.001, lng: 28.97, visit_minutes: 45, score: 60 },
  ];
  const plan = { days: [{ day_number: 1, items: [item, other] }] };
  const moves = candidateMoves(plan, cat, { ...ctx(), travelers: 1 });
  assert.ok(moves.every((m) => m.type === 'cikar'), JSON.stringify(moves.map((m) => [m.type, m.to?.id])));
  assert.ok(moves.find((m) => m.item.poi_id === 1).noAlternative);
});

test('"koru" listesindeki duraklara dokunulmaz', () => {
  const plan = samplePlan();
  const full = optimizeBudget(plan, catalog, ctx({ limit: 1500 }));
  const kept = full.steps[0].from.poi_id;
  const r = optimizeBudget(plan, catalog, ctx({ limit: 1500, keep: [kept] }));
  assert.ok(r.steps.every((s) => s.from.poi_id !== kept));
  assert.ok(r.plan.days.some((d) => d.items.some((it) => it.poi_id === kept)));
});

test('deterministik: aynı girdi aynı adımları verir; ilk k adım tam listenin önekidir (B6)', () => {
  const plan = samplePlan();
  const c = ctx({ limit: 1500, travelers: 2 });
  const a = optimizeBudget(plan, catalog, c).steps.map(stepSignature);
  const b = optimizeBudget(plan, catalog, c).steps.map(stepSignature);
  assert.deepEqual(a, b);
  const two = applySteps(plan, catalog, c, 2);
  assert.equal(two.applied, Math.min(2, a.length));
  assert.deepEqual(two.steps.map(stepSignature), a.slice(0, 2));
});

test('girdi plana dokunulmaz (saf fonksiyon)', () => {
  const plan = samplePlan();
  const copy = JSON.parse(JSON.stringify(plan));
  optimizeBudget(plan, catalog, ctx({ limit: 500 }));
  assert.deepEqual(plan, copy);
});

test('yeniden çizelgeleme: pencereye sığmayan dizi reddedilir', () => {
  const long = [1, 2, 3].map((i) => ({ poi_id: i, name: `U${i}`, lat: 41 + i * 0.001, lng: 28.97, visit_minutes: 200, price_level: 0 }));
  assert.equal(rescheduleDay(1, long, ctx()), null, '3 × 200 dk, 10 saatlik pencereye sığmaz');
  const ok = rescheduleDay(1, long.slice(0, 2), ctx());
  assert.equal(ok.items.length, 2);
  assert.equal(ok.items[0].start_time, '09:00');
  assert.equal(ok.items[0].id, undefined, 'iç kimlik alanı dışarı sızmamalı');
});

// ---------- Girdi doğrulama ----------
test('bütçe girdisi: geçerli değerler kabul edilir, null sınırı kaldırır (B1, B2)', () => {
  assert.deepEqual(parseBudgetInput({ limit: 5000, travelers: 2 }), { limit: 5000, travelers: 2 });
  assert.deepEqual(parseBudgetInput({ limit: '7500' }, { limit: null, travelers: 3 }), { limit: 7500, travelers: 3 });
  assert.deepEqual(parseBudgetInput({ limit: null }, { limit: 100, travelers: 1 }), { limit: null, travelers: 1 });
});

test('bütçe girdisi: geçersiz değerler 400 (500 değil)', () => {
  for (const bad of [{ limit: 0 }, { limit: -1 }, { limit: 12.5 }, { limit: 'abc' }, { limit: true }, { limit: 10_000_001 },
    { travelers: 0 }, { travelers: 21 }, { travelers: 1.5 }, {}]) {
    assert.throws(() => parseBudgetInput(bad), (e) => e.status === 400, JSON.stringify(bad));
  }
});

test('koru listesi: virgüllü metin veya dizi; geçersiz kimlik 400', () => {
  assert.deepEqual(parseKeep('3, 8,3'), [3, 8]);
  assert.deepEqual(parseKeep([5]), [5]);
  assert.deepEqual(parseKeep(undefined), []);
  assert.throws(() => parseKeep('3,x'), (e) => e.status === 400);
  assert.throws(() => parseKeep(Array.from({ length: 51 }, (_, i) => i + 1)), (e) => e.status === 400);
});
