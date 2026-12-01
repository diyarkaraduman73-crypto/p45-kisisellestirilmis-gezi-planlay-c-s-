// Bütçe modülünün girdi doğrulaması (Hafta 11). Saf fonksiyonlar: veritabanı gerekmez, birim testi yazılır.
import { ValidationError } from '../../utils/errors.js';
import { toId } from '../../utils/validate.js';

export const MAX_LIMIT = 10_000_000;
export const MAX_TRAVELERS = 20;
export const MAX_KEEP = 50;

// "Koru" listesi: ?keep=3,8 veya gövdede [3, 8]
export function parseKeep(raw) {
  if (raw === undefined || raw === null || raw === '') return [];
  const list = Array.isArray(raw) ? raw : String(raw).split(',');
  if (list.length > MAX_KEEP) throw new ValidationError(`En fazla ${MAX_KEEP} yer korunabilir`);
  const ids = list.map((x) => {
    try { return toId(typeof x === 'number' ? x : String(x)); } catch { throw new ValidationError('keep geçersiz kimlik içeriyor'); }
  });
  return [...new Set(ids)];
}

// B1, B2: gövde → { limit, travelers }
export function parseBudgetInput(body, current = { limit: null, travelers: 1 }) {
  let limit = current.limit;
  if (body.limit !== undefined) {
    if (body.limit === null || body.limit === '') limit = null;
    else {
      limit = typeof body.limit === 'string' ? Number(body.limit.trim()) : body.limit;
      if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
        throw new ValidationError(`Bütçe sınırı 1 ile ${MAX_LIMIT.toLocaleString('tr-TR')} TL arasında tam sayı olmalı`);
      }
    }
  }
  let travelers = current.travelers;
  if (body.travelers !== undefined) {
    travelers = typeof body.travelers === 'string' ? Number(body.travelers.trim()) : body.travelers;
    if (typeof travelers !== 'number' || !Number.isInteger(travelers) || travelers < 1 || travelers > MAX_TRAVELERS) {
      throw new ValidationError(`Kişi sayısı 1 ile ${MAX_TRAVELERS} arasında olmalı`);
    }
  }
  if (body.limit === undefined && body.travelers === undefined) throw new ValidationError('limit veya travelers verilmeli');
  return { limit, travelers };
}

export const stepSignature = (s) => `${s.type}:${s.from.poi_id}:${s.to?.poi_id ?? ''}`;
