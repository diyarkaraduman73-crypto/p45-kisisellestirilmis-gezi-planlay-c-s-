import { ValidationError } from './errors.js';

export const BUDGETS = ['dusuk', 'orta', 'yuksek'];
export const PACES = ['sakin', 'normal', 'yogun'];
export const ROLES = ['gezgin', 'yonetici'];

// PostgreSQL INTEGER (SERIAL) üst sınırı
export const MAX_INT = 2147483647;

// Hafta 13 düzeltmesi (H5): Number() "0x10" → 16, "1e2" → 100, "1.0" → 1 kabul ediyordu ve
// 2³¹'den büyük kimlikler veritabanına kadar gidiyordu. Artık yalnızca tam sayı veya rakamlardan oluşan metin.
export function toId(value, label = 'Kimlik') {
  const ok = (typeof value === 'number' && Number.isInteger(value))
    || (typeof value === 'string' && /^\d{1,10}$/.test(value.trim()));
  const id = ok ? Number(value) : NaN;
  if (!Number.isInteger(id) || id < 1 || id > MAX_INT) throw new ValidationError(`Geçersiz ${label}`);
  return id;
}

export function optionalString(value, label, max) {
  if (value === undefined || value === null) return undefined;
  const s = String(value).trim();
  if (!s) throw new ValidationError(`${label} boş olamaz`);
  if (s.length > max) throw new ValidationError(`${label} en fazla ${max} karakter olabilir`);
  return s;
}

export function requiredString(value, label, max) {
  const s = optionalString(value, label, max);
  if (s === undefined) throw new ValidationError(`${label} zorunludur`);
  return s;
}

export function optionalDate(value, label = 'Tarih') {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ValidationError(`${label} YYYY-AA-GG biçiminde olmalı`);
  }
  // Hafta 8 düzeltmesi: Date.parse('2026-02-30') geçerli sayıp 2 Mart'a çeviriyordu;
  // değer veritabanına ulaşınca PostgreSQL reddediyor ve kullanıcı "Sunucu hatası" (500) görüyordu.
  // Tarihi gerçekten var mı diye geri dönüştürerek kontrol ediyoruz.
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) {
    throw new ValidationError(`${label} geçerli bir takvim tarihi değil`);
  }
  return value;
}

export function pagination(query) {
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);
  const offset = Math.max(Number(query.offset) || 0, 0);
  return { limit, offset };
}
