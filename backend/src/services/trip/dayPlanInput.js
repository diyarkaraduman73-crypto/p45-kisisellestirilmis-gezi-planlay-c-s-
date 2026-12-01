// Elle gönderilen gün planının yapısal doğrulaması (Hafta 13'te tripService'ten ayrıldı → saf, birim testli)
// days: [{ dayNumber, summary?, items: [{ poiId, startTime?, note? }] }]
import { ValidationError } from '../../utils/errors.js';
import { toId } from '../../utils/validate.js';

export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const MAX_NOTE = 300;
export const MAX_SUMMARY = 300;
export const MAX_ITEMS_PER_DAY = 15;

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Hafta 13 düzeltmesi (H4): not ve gün özeti uzunluğu sınırsızdı (50.000 karakterlik not kaydedildi)
function optionalText(value, label, max) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') throw new ValidationError(`${label} metin olmalı`);
  const s = value.trim();
  if (s.length > max) throw new ValidationError(`${label} en fazla ${max} karakter olabilir`);
  return s || undefined;
}

// Dönüş: { days: [...], poiIds: Set } — POI'lerin aktifliği servis katmanında (veritabanıyla) kontrol edilir
export function parseDayPlan(days, dayCount) {
  if (!Array.isArray(days)) throw new ValidationError('days bir dizi olmalı');
  const seen = new Set();
  const poiIds = new Set();

  const parsed = days.map((d) => {
    // Hafta 13 düzeltmesi (H3): [null] veya items: "abc" önceden TypeError → 500 veriyordu
    if (!isObject(d)) throw new ValidationError('Her gün bir nesne olmalı: { dayNumber, items }');
    const dayNumber = Number(d.dayNumber);
    if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > dayCount) {
      throw new ValidationError(`Gün numarası 1 ile ${dayCount} arasında olmalı`);
    }
    if (seen.has(dayNumber)) throw new ValidationError(`${dayNumber}. gün birden fazla kez verilmiş`);
    seen.add(dayNumber);
    if (d.items !== undefined && d.items !== null && !Array.isArray(d.items)) throw new ValidationError('items bir dizi olmalı');
    const rawItems = d.items ?? [];
    if (rawItems.length > MAX_ITEMS_PER_DAY) throw new ValidationError(`Bir günde en fazla ${MAX_ITEMS_PER_DAY} durak olabilir`);

    const items = rawItems.map((it) => {
      if (!isObject(it)) throw new ValidationError('Her durak bir nesne olmalı: { poiId }');
      const poiId = toId(it.poiId, 'POI kimliği');
      if (it.startTime !== undefined && it.startTime !== null && it.startTime !== '' && !TIME_RE.test(String(it.startTime))) {
        throw new ValidationError('Saat SS:DD biçiminde olmalı');
      }
      if (poiIds.has(poiId)) throw new ValidationError(`POI #${poiId} rotada birden fazla kez var`); // Rota modülü R4
      poiIds.add(poiId);
      return { poiId, startTime: it.startTime || undefined, note: optionalText(it.note, 'Not', MAX_NOTE) };
    });
    return { dayNumber, summary: optionalText(d.summary, 'Gün özeti', MAX_SUMMARY), items };
  });
  return { days: parsed, poiIds };
}
