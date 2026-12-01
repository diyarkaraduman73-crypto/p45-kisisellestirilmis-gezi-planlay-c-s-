// ÇEKİRDEK MANTIK: Gezi Özeti (Hafta 12 · Raporlama)
// Veritabanı ve HTTP'den bağımsız SAF fonksiyonlar → tek başına test edilir.
// Ayrıntılı açıklama: docs/moduller/gezi-ozeti.md
//
// Kayıtlı rota → toplulaştırılmış metrikler (gün, durak, yürüme/toplu taşıma, ziyaret süresi),
// ilgi alanı ve semt dağılımı, gün gün tablo, öne çıkanlar ve VERİ KALİTESİ UYARILARI.
// Eksik/yanlış veri sessizce yok sayılmaz: hesaba nasıl girdiği "uyarilar" listesinde söylenir.

export const WEEKDAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;
export const toMin = (hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + m; };

// 'YYYY-AA-GG' + n gün (saat dilimi kaymasın diye UTC ile)
export function addDays(isoDate, n) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const weekdayOf = (isoDate) => WEEKDAYS[new Date(`${isoDate}T00:00:00Z`).getUTCDay()];

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

// Ana fonksiyon
// trip      : tripRepository.findById biçimi (days[].items[] ile)
// options   : { interestNames: { slug: ad }, cost?: estimateTripCost çıktısı (yalnızca sahibine) }
export function summarizeTrip(trip, { interestNames = {}, cost = null } = {}) {
  const startDate = trip.start_date ? String(trip.start_date).slice(0, 10) : null;
  const warnings = [];
  const daysByNumber = new Map(trip.days.map((d) => [d.day_number, d]));

  const allItems = [];
  let missingTravel = 0;
  let missingTimes = 0;

  const days = [];
  for (let n = 1; n <= trip.day_count; n++) {
    const d = daysByNumber.get(n) ?? { day_number: n, items: [] };
    const items = d.items ?? [];
    let walkKm = 0, transitKm = 0, walkMin = 0, transitMin = 0, rides = 0, visit = 0;
    for (const it of items) {
      const km = num(it.travel_km);
      const min = num(it.travel_minutes);
      if (it.travel_mode && (km === null || min === null)) missingTravel++;
      if (it.travel_mode === 'toplu-tasima') { transitKm += km ?? 0; transitMin += min ?? 0; rides++; }
      else if (it.travel_mode === 'yuruyus') { walkKm += km ?? 0; walkMin += min ?? 0; }
      visit += num(it.visit_minutes) ?? 0;
      if (!it.start_time || !it.end_time) missingTimes++;
      allItems.push({ ...it, day_number: n });
    }
    const timed = items.filter((it) => it.start_time && it.end_time);
    const first = timed[0]?.start_time ?? null;
    const last = timed[timed.length - 1]?.end_time ?? null;
    const date = startDate ? addDays(startDate, n - 1) : null;
    days.push({
      day_number: n,
      date,
      weekday: date ? weekdayOf(date) : null,
      stops: items.length,
      first_start: first,
      last_end: last,
      active_minutes: first && last ? toMin(last) - toMin(first) : null,
      km: round2(walkKm + transitKm),
      walk_km: round2(walkKm),
      transit_km: round2(transitKm),
      transit_rides: rides,
      visit_minutes: visit,
      travel_minutes: walkMin + transitMin,
      names: items.map((it) => it.name),
      interests: [...new Set(items.map((it) => it.interest).filter(Boolean))],
      cost: cost?.days.find((c) => c.day_number === n)?.total ?? null,
    });
  }

  // ---------- Toplamlar ----------
  const sum = (k) => days.reduce((a, d) => a + (d[k] ?? 0), 0);
  const plannedDays = days.filter((d) => d.stops > 0).length;
  const metrics = {
    days: trip.day_count,
    planned_days: plannedDays,
    empty_days: trip.day_count - plannedDays,
    stops: allItems.length,
    km: round2(sum('km')),
    walk_km: round2(sum('walk_km')),
    transit_km: round2(sum('transit_km')),
    transit_rides: sum('transit_rides'),
    visit_minutes: sum('visit_minutes'),
    travel_minutes: sum('travel_minutes'),
    avg_stops_per_day: plannedDays ? round1(allItems.length / plannedDays) : 0,
  };

  // ---------- Dağılımlar ----------
  const byInterestMap = new Map();
  for (const it of allItems) {
    const key = it.interest ?? 'bilinmiyor';
    const e = byInterestMap.get(key) ?? { slug: key, name: interestNames[key] ?? key, count: 0, visit_minutes: 0 };
    e.count++;
    e.visit_minutes += num(it.visit_minutes) ?? 0;
    byInterestMap.set(key, e);
  }
  const by_interest = [...byInterestMap.values()]
    .map((e) => ({ ...e, share: allItems.length ? Math.round((e.count / allItems.length) * 100) : 0 }))
    .sort((a, b) => b.count - a.count || b.visit_minutes - a.visit_minutes || a.name.localeCompare(b.name, 'tr'));

  const byDistrictMap = new Map();
  for (const it of allItems) {
    const key = it.district || 'Semt bilinmiyor';
    byDistrictMap.set(key, (byDistrictMap.get(key) ?? 0) + 1);
  }
  const by_district = [...byDistrictMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'tr'));

  // ---------- Öne çıkanlar ----------
  const busiest = days.reduce((best, d) => (d.stops > (best?.stops ?? 0) ? d : best), null);
  const longestVisit = allItems.reduce((best, it) => ((num(it.visit_minutes) ?? 0) > (num(best?.visit_minutes) ?? 0) ? it : best), null);
  let longestLeg = null;
  for (const d of trip.days) {
    (d.items ?? []).forEach((it, i) => {
      const km = num(it.travel_km) ?? 0;
      if (i > 0 && km > (longestLeg?.km ?? 0)) {
        longestLeg = { day_number: d.day_number, from: d.items[i - 1].name, to: it.name, km, mode: it.travel_mode };
      }
    });
  }
  const highlights = {
    busiest_day: busiest ? { day_number: busiest.day_number, stops: busiest.stops } : null,
    longest_visit: longestVisit ? { name: longestVisit.name, minutes: num(longestVisit.visit_minutes) } : null,
    longest_leg: longestLeg,
    top_interest: by_interest[0] ? { name: by_interest[0].name, count: by_interest[0].count } : null,
  };

  // ---------- Veri kalitesi: eksik/yanlış veri görünür olsun ----------
  const inactive = allItems.filter((it) => it.is_active === false);
  if (inactive.length) {
    warnings.push(`${inactive.length} durak artık katalogda pasif (${inactive.map((i) => i.name).join(', ')}); ziyaret etmeden önce kontrol edin.`);
  }
  if (metrics.empty_days) warnings.push(`${metrics.empty_days} günün planı boş; özet yalnızca dolu günleri kapsıyor.`);
  if (missingTimes) warnings.push(`${missingTimes} durağın saati yok; günlük süreler ve takvim dışa aktarımı eksik kalır.`);
  if (missingTravel) warnings.push(`${missingTravel} yolculuğun süresi/mesafesi kayıtlı değil; toplam yol olduğundan az görünebilir.`);
  if (!startDate) warnings.push('Başlangıç tarihi girilmemiş; günlerin tarihi ve takvim dosyası üretilemez.');

  const endDate = startDate ? addDays(startDate, trip.day_count - 1) : null;
  return {
    trip: {
      id: trip.id,
      title: trip.title,
      city: trip.city,
      day_count: trip.day_count,
      start_date: startDate,
      end_date: endDate,
      pace: trip.pace ?? null,
      day_start: trip.day_start ?? null,
      day_end: trip.day_end ?? null,
      generated: !!trip.generated,
    },
    metrics,
    by_interest,
    by_district,
    days,
    highlights,
    cost: cost
      ? { total: cost.total, per_person: cost.per_person, travelers: cost.travelers, categories: cost.categories,
          status: cost.status, limit: cost.limit, assumptions_version: cost.assumptions_version }
      : null,
    warnings,
    // Takvim dosyası ancak tarih ve saatler tamsa üretilebilir
    exportable: { csv: true, json: true, ics: Boolean(startDate) && missingTimes === 0 && metrics.stops > 0 },
  };
}
