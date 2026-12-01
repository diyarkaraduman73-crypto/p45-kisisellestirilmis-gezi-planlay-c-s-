// İŞ KATMANI: Bütçe Optimizasyon Modülü (Hafta 11)
//
// İş kuralları (docs/moduller/butce-optimizasyonu.md):
//  B1  Bütçe sınırı TÜM gezi için toplam TL'dir: 1 – 10.000.000 arası tam sayı; null = sınır yok
//  B2  Kişi sayısı 1–20; maliyet kişi başı tahminin kişi sayısıyla çarpımıdır
//  B3  Maliyet = giriş (fiyat seviyesinden tahmin) + toplu taşıma binişi + günde bir öğle yemeği
//      (profildeki bütçe tercihine göre). Varsayımlar tek yerde ve sürümlü (costModel.ASSUMPTIONS)
//  B4  Durum: limitsiz | uygun | sınırda (%90 üstü) | aşım
//  B5  Öneri yalnızca bütçe aşılınca üretilir. Değiştirme: aynı ilgi alanı, daha ucuz, ≤ 4 km, aktif,
//      rotada olmayan ve günün penceresine/km sınırına sığan yer. Günün son durağı çıkarılmaz.
//  B6  Öneri uygulanırken plan ve fiyat istemciden ALINMAZ; sunucu aynı girdilerle yeniden hesaplar.
//      İstemcinin gördüğü adımlar sunucununkiyle aynı değilse (plan bu arada değişti) 409 döner.
//  B7  Bütçe yalnızca rota sahibine (veya yöneticiye) açıktır; paylaşım sayfasında görünmez.
//      Hesapta ROTA SAHİBİNİN profili (bütçe tercihi, ilgi puanları) kullanılır.
//  B8  Maliyet saklanmaz, her istekte güncel plan ve katalogdan hesaplanır (bayat veri olmaz).
//      Öneri uygulanınca plan değiştiği için eski yapay zekâ rehberi silinir (Y8).
import * as tripRepository from '../repositories/tripRepository.js';
import * as poiRepository from '../repositories/poiRepository.js';
import { getTrip } from './tripService.js';
import { getProfile, scoreForProfile } from './profileService.js';
import { ASSUMPTIONS, CATEGORY_LABELS } from './budget/costModel.js';
import { optimizeBudget, MAX_STEPS } from './budget/budgetOptimizer.js';
import { PACE } from './planner.js';
import { ValidationError, ConflictError } from '../utils/errors.js';
import { parseKeep, parseBudgetInput, stepSignature } from './budget/budgetInput.js';

// Rota + rota sahibinin profili + aktif katalog → optimizasyon girdileri
async function loadInputs(actor, rawId, keep) {
  const trip = await getTrip(actor, rawId);                         // B7: sahiplik kontrolü
  const profile = await getProfile({ id: trip.user_id });           // B7: rota sahibinin profili
  const catalog = scoreForProfile(profile, await poiRepository.findMany({ city: trip.city })); // yalnızca aktif

  const plan = {
    days: trip.days.map((d) => ({
      day_number: d.day_number,
      summary: d.summary,
      items: scoreForProfile(profile, d.items.map((it) => ({ ...it, travel_km: Number(it.travel_km ?? 0) }))),
    })),
  };
  const pace = trip.pace ?? profile.pace ?? 'normal';
  // Rota üretilirken elle daha yüksek km sınırı verilmiş olabilir (saklanmıyor): mevcut en uzun gün de kabul edilir
  const longestDay = Math.max(0, ...plan.days.map((d) => d.items.reduce((a, it) => a + it.travel_km, 0)));
  const ctx = {
    limit: trip.budget_limit ?? null,
    travelers: trip.travelers ?? 1,
    budgetLevel: profile.budget ?? 'orta',
    start: trip.start_lat != null ? { lat: trip.start_lat, lng: trip.start_lng } : null,
    // Elle oluşturulan rotada gün penceresi yok: geniş bir pencere varsayılır
    dayStart: trip.day_start ?? '08:00',
    dayEnd: trip.day_end ?? '22:00',
    pace,
    maxDailyKm: Math.max(PACE[pace]?.maxDailyKm ?? 20, Math.ceil(longestDay)),
    keep,
  };
  return { trip, plan, catalog, ctx };
}

function toResponse(trip, ctx, result) {
  return {
    trip_id: trip.id,
    settings: { limit: ctx.limit, travelers: ctx.travelers, budget_level: ctx.budgetLevel },
    assumptions: { ...ASSUMPTIONS, category_labels: CATEGORY_LABELS },
    cost: result.before,
    optimization: {
      steps: result.steps,
      reachable: result.reachable,
      total_after: result.after.total,
      status_after: result.after.status,
      keep: ctx.keep,
    },
  };
}

// GET /api/trips/:id/budget
export async function getBudget(actor, rawId, query = {}) {
  const keep = parseKeep(query.keep);
  const { trip, plan, catalog, ctx } = await loadInputs(actor, rawId, keep);
  return toResponse(trip, ctx, optimizeBudget(plan, catalog, ctx));
}

// PUT /api/trips/:id/budget  { limit, travelers }
export async function setBudget(actor, rawId, body = {}) {
  const trip = await getTrip(actor, rawId);                         // B7
  const input = parseBudgetInput(body, { limit: trip.budget_limit ?? null, travelers: trip.travelers ?? 1 });
  await tripRepository.setBudget(trip.id, input);
  return getBudget(actor, trip.id, { keep: body.keep });
}

// POST /api/trips/:id/budget/apply  { steps: ["degistir:4:11", "cikar:8:"], keep: [3] }
// İstemci yalnızca "hangi adımları gördüğünü" söyler; plan sunucuda yeniden hesaplanır (B6).
export async function applyBudget(actor, rawId, body = {}) {
  if (!Array.isArray(body.steps) || body.steps.length < 1 || body.steps.length > MAX_STEPS) {
    throw new ValidationError(`steps 1 ile ${MAX_STEPS} arasında öneri imzası içeren bir dizi olmalı`);
  }
  if (body.steps.some((s) => typeof s !== 'string' || s.length > 40)) throw new ValidationError('steps geçersiz');
  const keep = parseKeep(body.keep);
  const { trip, plan, catalog, ctx } = await loadInputs(actor, rawId, keep);
  if (ctx.limit === null) throw new ValidationError('Önce bir bütçe sınırı belirleyin');

  const result = optimizeBudget(plan, catalog, { ...ctx, maxSteps: body.steps.length });
  const server = result.steps.map(stepSignature);
  if (server.length !== body.steps.length || server.some((s, i) => s !== body.steps[i])) {
    throw new ConflictError('Rota veya katalog bu arada değişti; öneriler güncellendi, lütfen tekrar bakın');
  }

  const changed = new Set(result.steps.map((s) => s.day_number));
  const days = result.plan.days.map((d) => ({
    dayNumber: d.day_number,
    summary: changed.has(d.day_number) ? d.summary : (trip.days.find((x) => x.day_number === d.day_number)?.summary ?? null),
    items: d.items.map((it) => ({
      poiId: it.poi_id, startTime: it.start_time ?? null, endTime: it.end_time ?? null,
      travelMinutes: it.travel_minutes ?? null, travelKm: it.travel_km ?? null, travelMode: it.travel_mode ?? null,
      note: it.note ?? null,
    })),
  }));
  const updated = await tripRepository.update(trip.id, { days }); // tek transaction; eski rehberi siler (B8)
  return { trip: updated, applied: result.steps, budget: await getBudget(actor, trip.id, { keep }) };
}
