// İŞ KATMANI: Gezi Özeti — raporlama, harita görünümü, dışa aktarma (Hafta 12)
//
// İş kuralları (docs/moduller/gezi-ozeti.md):
//  Ö1  Özet yalnızca rota sahibi/yönetici için (sahiplik tripService.getTrip ile); paylaşım açıksa
//      bağlantıyı bilen herkes için herkese açık özet (Ö3)
//  Ö2  Metrikler kayıtlı plandan her istekte hesaplanır (saklanmaz); maliyet bütçe modülünden (H11) alınır
//  Ö3  Herkese açık özet ve dışa aktarım: sahip, başlangıç (otel) konumu ve maliyet/bütçe YOK
//  Ö4  Eksik/yanlış veri gizlenmez: pasif durak, boş gün, saatsiz durak, tarihsiz rota uyarı olarak döner
//  Ö5  Dışa aktarım biçimleri: csv | ics | json. Takvim (ics) için başlangıç tarihi ve tüm saatler gerekli;
//      hatırlatma 0/15/30/60 dk. CSV formül enjeksiyonuna karşı korunur.
import * as tripRepository from '../repositories/tripRepository.js';
import * as interestRepository from '../repositories/interestRepository.js';
import { getTrip } from './tripService.js';
import { getProfile } from './profileService.js';
import { NotFoundError } from '../utils/errors.js';
import { summarizeTrip } from './summary/tripSummary.js';
import { buildExport, parseExportQuery } from './summary/exporters.js';
import { estimateTripCost, entryFee } from './budget/costModel.js';

async function interestNames() {
  return Object.fromEntries((await interestRepository.findAll()).map((i) => [i.slug, i.name]));
}

async function ownerCost(trip) {
  const profile = await getProfile({ id: trip.user_id }); // rota sahibinin bütçe tercihi (H11 B7)
  return estimateTripCost(trip, {
    travelers: trip.travelers ?? 1, budgetLevel: profile.budget ?? 'orta', limit: trip.budget_limit ?? null,
  });
}

async function loadShared(code) {
  const trip = await tripRepository.findPublicByShareCode(String(code));
  if (!trip) throw new NotFoundError('Rota bulunamadı veya paylaşıma kapalı');
  // Ö3: herkese açık görünümde gizli alanlar çıkarılır (tripService.getTripByShareCode ile aynı ilke)
  const { user_id, start_lat, start_lng, share_code, budget_limit, travelers, ...pub } = trip;
  return pub;
}

// GET /api/trips/:id/summary
export async function getSummary(actor, rawId) {
  const trip = await getTrip(actor, rawId);                             // Ö1
  const summary = summarizeTrip(trip, { interestNames: await interestNames(), cost: await ownerCost(trip) });
  return { ...summary, start: trip.start_lat != null ? { lat: trip.start_lat, lng: trip.start_lng } : null, map_days: mapDays(trip) };
}

// GET /api/trips/shared/:code/summary
export async function getSharedSummary(code) {
  const trip = await loadShared(code);
  const summary = summarizeTrip(trip, { interestNames: await interestNames() }); // maliyet yok (Ö3)
  delete summary.trip.id;
  return { ...summary, start: null, map_days: mapDays(trip) };
}

// Haritada tüm günler için gereken en az bilgi
function mapDays(trip) {
  return trip.days.map((d) => ({
    day_number: d.day_number,
    items: d.items.map((it) => ({ poi_id: it.poi_id, name: it.name, lat: it.lat, lng: it.lng, start_time: it.start_time, end_time: it.end_time })),
  }));
}

// GET /api/trips/:id/export?format=csv|ics|json&reminder=30
export async function exportTrip(actor, rawId, query = {}) {
  const opts = parseExportQuery(query);                                  // önce girdi doğrulanır
  const trip = await getTrip(actor, rawId);                              // Ö1
  const summary = summarizeTrip(trip, { interestNames: await interestNames(), cost: await ownerCost(trip) });
  return buildExport(trip, summary, { ...opts, includeCost: true, entryFee });
}

// GET /api/trips/shared/:code/export?format=...
export async function exportShared(code, query = {}) {
  const opts = parseExportQuery(query);
  const trip = await loadShared(code);
  const summary = summarizeTrip(trip, { interestNames: await interestNames() });
  delete summary.trip.id;
  return buildExport(trip, summary, { ...opts, includeCost: false, uidPrefix: `p45-paylasim-${trip.id}` });
}
