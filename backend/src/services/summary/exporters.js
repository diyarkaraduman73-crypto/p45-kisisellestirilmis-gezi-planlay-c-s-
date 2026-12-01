// ÇEKİRDEK MANTIK: Gezi özetini dışa aktarma (Hafta 12) — CSV (Excel), iCalendar (.ics), JSON
// Saf fonksiyonlar: girdi rota + özet, çıktı { filename, contentType, body }.
import { ValidationError } from '../../utils/errors.js';

export const FORMATS = ['csv', 'ics', 'json'];
export const REMINDERS = [0, 15, 30, 60]; // takvim hatırlatması: durak başlamadan kaç dk önce (0 = yok)
const TZID = 'Europe/Istanbul';

// Dosya adı: Türkçe karakterler sadeleştirilir, yalnızca [a-z0-9-] kalır
export function slugify(text) {
  const map = { ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
  const s = String(text ?? '').toLocaleLowerCase('tr').replace(/[çğıiöşüâîû]/g, (c) => map[c])
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return s || 'gezi';
}

export function parseExportQuery(query = {}) {
  const format = String(query.format ?? '').toLowerCase();
  if (!FORMATS.includes(format)) throw new ValidationError(`format şunlardan biri olmalı: ${FORMATS.join(', ')}`);
  let reminder = 30;
  if (query.reminder !== undefined && query.reminder !== '') {
    reminder = Number(query.reminder);
    if (!REMINDERS.includes(reminder)) throw new ValidationError(`Hatırlatma şunlardan biri olmalı (dk): ${REMINDERS.join(', ')}`);
  }
  return { format, reminder };
}

// ---------- CSV ----------
// Türkçe Excel ayırıcı olarak ";" ve ondalık için "," bekler; UTF-8 BOM olmadan Türkçe harfler bozuk görünür.
// CSV/formül enjeksiyonu: "=", "+", "-", "@", sekme veya satır başıyla başlayan metin Excel'de formül
// olarak çalışabilir (ör. POI adı "=HYPERLINK(...)"). Böyle hücrelerin başına "'" eklenir.
export function csvCell(value) {
  if (value === null || value === undefined) return '';
  let s = typeof value === 'number' ? String(value).replace('.', ',') : String(value);
  if (typeof value !== 'number' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[";\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(trip, summary, { includeCost = false, entryFee = null } = {}) {
  const header = ['Gün', 'Tarih', 'Sıra', 'Başlangıç', 'Bitiş', 'Yer', 'Semt', 'Tür', 'Ziyaret (dk)', 'Ulaşım', 'Yol (km)', 'Yol (dk)'];
  if (includeCost) header.push('Tahmini giriş (TL/kişi)');
  const rows = [header];
  for (const d of [...trip.days].sort((a, b) => a.day_number - b.day_number)) {
    const date = summary.days.find((x) => x.day_number === d.day_number)?.date ?? '';
    d.items.forEach((it, i) => {
      const row = [
        d.day_number, date, i + 1, it.start_time ?? '', it.end_time ?? '', it.name, it.district ?? '',
        it.interest ?? '', it.visit_minutes ?? '',
        it.travel_mode === 'toplu-tasima' ? 'Toplu taşıma' : it.travel_mode === 'yuruyus' ? 'Yürüyüş' : '',
        it.travel_km === null || it.travel_km === undefined ? '' : Number(it.travel_km),
        it.travel_minutes ?? '',
      ];
      if (includeCost) row.push(entryFee ? entryFee(it.price_level) : '');
      rows.push(row);
    });
  }
  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n') + '\r\n';
}

// ---------- iCalendar (RFC 5545) ----------
// Metin kaçışı: \ ; , ve satır sonu
export const icsText = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// Satır katlama: bir satır en fazla 75 OKTET (karakter değil!). Türkçe harfler UTF-8'de 2 bayt;
// çok baytlı bir harf ortadan bölünmez. Devam satırları bir boşlukla başlar.
export function foldLine(line) {
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch, 'utf8');
    const limit = out.length === 0 ? 75 : 74; // devam satırındaki baştaki boşluk da sayılır
    if (bytes + b > limit) { out.push(cur); cur = ''; bytes = 0; }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.map((l, i) => (i === 0 ? l : ` ${l}`)).join('\r\n');
}

const icsLocal = (date, hhmm) => `${date.replace(/-/g, '')}T${hhmm.replace(':', '')}00`;
const icsUtcNow = (now) => now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function toIcs(trip, summary, { reminder = 30, now = new Date(), uidPrefix = `p45-trip-${trip.id}` } = {}) {
  if (!summary.trip.start_date) throw new ValidationError('Takvim dosyası için rotanın başlangıç tarihi gerekli');
  if (!summary.exportable.ics) throw new ValidationError('Takvim dosyası için tüm durakların saati olmalı (elle eklenen duraklarda saat eksik)');

  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//P45 Gezi Planlayici//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsText(trip.title)}`, `X-WR-TIMEZONE:${TZID}`,
    // Türkiye 2016'dan beri yaz saati uygulamıyor: sabit UTC+3
    'BEGIN:VTIMEZONE', `TZID:${TZID}`, 'BEGIN:STANDARD', 'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0300', 'TZOFFSETTO:+0300', 'TZNAME:+03', 'END:STANDARD', 'END:VTIMEZONE',
  ];
  const stamp = icsUtcNow(now);
  for (const d of [...trip.days].sort((a, b) => a.day_number - b.day_number)) {
    const date = summary.days.find((x) => x.day_number === d.day_number)?.date;
    d.items.forEach((it, i) => {
      const how = it.travel_mode === 'toplu-tasima' ? `Önceki noktadan toplu taşımayla ~${it.travel_minutes} dk`
        : it.travel_mode === 'yuruyus' ? `Önceki noktadan yürüyerek ~${it.travel_minutes} dk` : 'Günün ilk durağı';
      lines.push(
        'BEGIN:VEVENT',
        `UID:${uidPrefix}-g${d.day_number}-${it.poi_id}@gezi-planlayici`,
        `DTSTAMP:${stamp}`,
        `DTSTART;TZID=${TZID}:${icsLocal(date, it.start_time)}`,
        `DTEND;TZID=${TZID}:${icsLocal(date, it.end_time)}`,
        `SUMMARY:${icsText(`${d.day_number}. gün · ${i + 1}. durak: ${it.name}`)}`,
        `LOCATION:${icsText([it.name, it.district, trip.city].filter(Boolean).join(', '))}`,
        `GEO:${Number(it.lat).toFixed(5)};${Number(it.lng).toFixed(5)}`,
        `DESCRIPTION:${icsText(`${trip.title}\n${how}. Ziyaret ~${it.visit_minutes} dk.\nSaatler ve ücretler değişebilir; gitmeden kontrol edin.`)}`,
      );
      if (reminder > 0) {
        lines.push('BEGIN:VALARM', `TRIGGER:-PT${reminder}M`, 'ACTION:DISPLAY',
          `DESCRIPTION:${icsText(`${reminder} dk sonra: ${it.name}`)}`, 'END:VALARM');
      }
      lines.push('END:VEVENT');
    });
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

// ---------- Hepsi ----------
export function buildExport(trip, summary, { format, reminder, includeCost = false, entryFee = null, now, uidPrefix } = {}) {
  const base = `gezi-${slugify(trip.title)}`;
  if (format === 'csv') {
    return { filename: `${base}.csv`, contentType: 'text/csv; charset=utf-8', body: toCsv(trip, summary, { includeCost, entryFee }) };
  }
  if (format === 'ics') {
    return { filename: `${base}.ics`, contentType: 'text/calendar; charset=utf-8', body: toIcs(trip, summary, { reminder, now, uidPrefix }) };
  }
  const days = trip.days.map((d) => ({
    day_number: d.day_number,
    date: summary.days.find((x) => x.day_number === d.day_number)?.date ?? null,
    items: d.items.map((it) => ({
      order: it.visit_order, start_time: it.start_time, end_time: it.end_time, poi_id: it.poi_id, name: it.name,
      district: it.district ?? null, interest: it.interest ?? null, lat: it.lat, lng: it.lng,
      visit_minutes: it.visit_minutes, travel_mode: it.travel_mode ?? null,
      travel_km: it.travel_km === null || it.travel_km === undefined ? null : Number(it.travel_km), travel_minutes: it.travel_minutes ?? null,
    })),
  }));
  return {
    filename: `${base}.json`,
    contentType: 'application/json; charset=utf-8',
    body: JSON.stringify({ format: 'p45-gezi-ozeti', version: 1, summary, days }, null, 2),
  };
}
