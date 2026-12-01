// ÇEKİRDEK MANTIK: Bütçe optimizasyonu (Hafta 11)
// Veritabanı ve HTTP'den bağımsız SAF fonksiyonlar → tek başına test edilir.
// Ayrıntılı açıklama: docs/moduller/butce-optimizasyonu.md
//
// Problem: Rota bütçe sınırını aşıyor. Kullanıcının ilgisine en az zarar vererek maliyeti sınırın altına indir.
//
// Yöntem: Açgözlü (greedy), adım adım.
//   Her adımda mevcut plan için iki tür hamle denenir:
//     DEĞİŞTİR  ücretli bir durak yerine AYNI İLGİ ALANINDAN, daha ucuz, en fazla 4 km uzaktaki,
//               rotada olmayan aktif bir yer (gün yeniden çizelgelenir, pencereye ve km sınırına sığmalı)
//     ÇIKAR     ücretli bir durağı çıkar (günün son durağı çıkarılmaz; gün boş kalmaz)
//   Her hamlenin "verimi" = tasarruf (TL) / (1 + ilgi puanı kaybı). Puan kaybı 0 olan değişiklikler
//   en verimlidir; çıkarma, puanın tamamını kaybettirdiği için ancak değişiklik bulunamazsa seçilir.
//   En verimli hamle uygulanır, plan güncellenir ve toplam sınırın altına inene kadar (en fazla 6 adım)
//   tekrarlanır. Adımlar birbirine bağlıdır: 2. adım, 1. adım uygulanmış plana göre hesaplanmıştır.
//
// Kullanıcı bir durağı "koru" diyerek (keep) hamlelerin dışında tutabilir.
import { schedule, PACE, toMin, toHHMM } from '../planner.js';
import { distanceKm } from '../../utils/geo.js';
import { ASSUMPTIONS, dayCost, entryFee, estimateTripCost } from './costModel.js';

export const MAX_STEPS = 6;
export const MAX_SWAP_KM = 4;

const round = (n) => Math.round(n * 100) / 100;
const toStop = (it) => ({ ...it, id: it.poi_id });

// Bir günü verilen durak sırasıyla yeniden çizelgeler. Pencereye/km sınırına sığmazsa null.
export function rescheduleDay(dayNumber, stops, ctx) {
  const pace = PACE[ctx.pace] ?? PACE.normal;
  const sch = schedule(ctx.start ?? null, stops.map(toStop), {
    dayStart: toMin(ctx.dayStart), dayEnd: toMin(ctx.dayEnd), bufferMin: pace.bufferMin,
  });
  if (!sch || sch.km > (ctx.maxDailyKm ?? pace.maxDailyKm)) return null;
  const items = sch.items.map(({ poi: { id: _id, ...poi }, ...x }, i) => ({
    ...poi,
    visit_order: i + 1,
    start_time: toHHMM(x.start),
    end_time: toHHMM(x.end),
    travel_minutes: x.travel.minutes,
    travel_km: x.travel.km,
    travel_mode: x.travel.mode,
  }));
  const summary = items.length
    ? `${items.length} durak · ${items[0].start_time}–${items[items.length - 1].end_time} · ${sch.km.toFixed(1)} km yol`
      + (sch.lunch ? ` · öğle arası ${toHHMM(sch.lunch.start)}` : '') + ' · bütçeye göre düzenlendi'
    : 'Bu gün için durak yok';
  return { day_number: dayNumber, items, summary, changed: true };
}

// Mevcut plandan üretilebilecek tüm hamleler (henüz uygulanmamış)
export function candidateMoves(plan, catalog, ctx) {
  const keep = new Set(ctx.keep ?? []);
  const inPlan = new Set(plan.days.flatMap((d) => d.items.map((it) => it.poi_id)));
  const costOpts = { travelers: ctx.travelers, budgetLevel: ctx.budgetLevel };
  const moves = [];

  for (const day of plan.days) {
    const before = dayCost(day, costOpts, ctx.assumptions).total;
    day.items.forEach((item, idx) => {
      if (keep.has(item.poi_id) || entryFee(item.price_level, ctx.assumptions) === 0) return;

      // DEĞİŞTİR: aynı ilgi alanı, daha ucuz, yakın, rotada değil
      for (const c of catalog) {
        if (inPlan.has(c.id) || c.interest !== item.interest) continue;
        if (entryFee(c.price_level, ctx.assumptions) >= entryFee(item.price_level, ctx.assumptions)) continue;
        const km = distanceKm(item.lat, item.lng, c.lat, c.lng);
        if (km > MAX_SWAP_KM) continue;
        const stops = day.items.map((x, j) => (j === idx ? { ...c, poi_id: c.id } : x));
        const next = rescheduleDay(day.day_number, stops, ctx);
        if (!next) continue;
        const saving = round(before - dayCost(next, costOpts, ctx.assumptions).total);
        if (saving <= 0) continue;
        const loss = Math.max(0, (item.score ?? 0) - (c.score ?? 0));
        moves.push({ type: 'degistir', day, item, to: c, next, saving, loss, km: Math.round(km * 10) / 10 });
      }

      // ÇIKAR: günün tek durağı çıkarılmaz
      if (day.items.length > 1) {
        const next = rescheduleDay(day.day_number, day.items.filter((_, j) => j !== idx), ctx);
        if (next) {
          const saving = round(before - dayCost(next, costOpts, ctx.assumptions).total);
          if (saving > 0) moves.push({ type: 'cikar', day, item, to: null, next, saving, loss: item.score ?? 0 });
        }
      }
    });
  }

  // Çıkarma önerisinde "alternatif bulunamadı" demek ancak o durak için hiç değiştirme yoksa doğru
  const swappable = new Set(moves.filter((m) => m.type === 'degistir').map((m) => m.item.poi_id));
  for (const m of moves) if (m.type === 'cikar') m.noAlternative = !swappable.has(m.item.poi_id);

  // Verim sırası; eşitlikte değiştirme önce, sonra kimlik (aynı girdi → aynı öneri listesi)
  const eff = (m) => m.saving / (1 + m.loss);
  return moves.sort((a, b) => eff(b) - eff(a)
    || (a.type === 'degistir' ? -1 : 1) - (b.type === 'degistir' ? -1 : 1)
    || a.item.poi_id - b.item.poi_id || (a.to?.id ?? 0) - (b.to?.id ?? 0));
}

function describe(m, travelers) {
  const per = travelers > 1 ? ` (${travelers} kişi)` : '';
  if (m.type === 'degistir') {
    const same = m.loss === 0 ? 'ilgi puanın değişmiyor' : `ilgi puanı ${m.loss} azalıyor`;
    return `"${m.item.name}" yerine aynı türden, ${m.km} km uzaktaki "${m.to.name}": `
      + `${Math.round(m.saving).toLocaleString('tr-TR')} TL tasarruf${per}, ${same}.`;
  }
  return `"${m.item.name}" çıkarılırsa ${Math.round(m.saving).toLocaleString('tr-TR')} TL tasarruf${per}; `
    + `ilgi puanı ${m.loss} azalıyor`
    + (m.noAlternative ? ' (aynı türden, daha ucuz ve yakın, plana sığan bir yer bulunamadı).' : '.');
}

// ANA FONKSİYON
// plan    : { days: [{ day_number, summary, items: [{ poi_id, name, lat, lng, visit_minutes, price_level, interest, score, travel_mode }] }] }
// catalog : aktif, puanlanmış POI'ler [{ id, name, lat, lng, visit_minutes, price_level, interest, score, district }]
// ctx     : { limit, travelers, budgetLevel, start, dayStart, dayEnd, pace, maxDailyKm?, keep?: [poi_id] }
export function optimizeBudget(plan, catalog, ctx) {
  const c = { assumptions: ASSUMPTIONS, ...ctx };
  const settings = { travelers: c.travelers, budgetLevel: c.budgetLevel, limit: c.limit };
  const before = estimateTripCost(plan, settings, c.assumptions);
  const steps = [];
  let current = { ...plan, days: plan.days.map((d) => ({ ...d, items: [...d.items] })) };
  let cost = before;

  if (c.limit !== null && c.limit !== undefined) {
    while (cost.total > c.limit && steps.length < (c.maxSteps ?? MAX_STEPS)) {
      const [best] = candidateMoves(current, catalog, c);
      if (!best) break;
      current = { ...current, days: current.days.map((d) => (d.day_number === best.day.day_number ? best.next : d)) };
      cost = estimateTripCost(current, settings, c.assumptions);
      steps.push({
        step: steps.length + 1,
        type: best.type,
        day_number: best.day.day_number,
        from: { poi_id: best.item.poi_id, name: best.item.name, price_level: best.item.price_level },
        to: best.to ? { poi_id: best.to.id, name: best.to.name, price_level: best.to.price_level, district: best.to.district ?? null } : null,
        saving: best.saving,
        score_change: best.loss ? -best.loss : 0,
        total_after: cost.total,
        text: describe(best, c.travelers),
      });
    }
  }

  return {
    before,
    after: cost,
    steps,
    reachable: c.limit === null || c.limit === undefined ? true : cost.total <= c.limit,
    plan: current,
  };
}

// İlk `count` adımı uygulanmış plan: optimizasyonu aynı girdilerle yeniden çalıştırır (deterministik),
// böylece istemciden plan veya fiyat alınmaz (B6).
export function applySteps(plan, catalog, ctx, count) {
  const n = Math.max(0, Math.min(count, MAX_STEPS));
  const result = optimizeBudget(plan, catalog, { ...ctx, maxSteps: n });
  return { ...result, applied: result.steps.length };
}
