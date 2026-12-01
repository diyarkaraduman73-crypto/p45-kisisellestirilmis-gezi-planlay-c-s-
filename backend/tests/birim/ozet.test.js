// BİRİM TESTİ: Gezi Özeti (Hafta 12) — toplulaştırma, veri kalitesi uyarıları, CSV / takvim (ics) / JSON
// Veritabanı ve sunucu gerekmez:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summarizeTrip, addDays, weekdayOf } from '../../src/services/summary/tripSummary.js';
import { toCsv, csvCell, toIcs, foldLine, icsText, slugify, parseExportQuery, buildExport } from '../../src/services/summary/exporters.js';
import { estimateTripCost, entryFee } from '../../src/services/budget/costModel.js';
import { generatePlan } from '../../src/services/planner.js';
import { POIS, INTERESTS } from '../../src/data/seed.js';

const NAMES = Object.fromEntries(INTERESTS.map((i) => [i.slug, i.name]));
const byId = new Map(POIS.map((p) => [p.id, p]));

// Planlayıcının ürettiği planı tripRepository.findById biçimine çevirir (kayıtlı rota gibi)
function savedTrip({ days = 2, startDate = '2026-12-05' } = {}) {
  const cands = POIS.filter((p) => ['tarih', 'manzara', 'sanat'].includes(p.interest)).map((p) => ({ ...p, score: 80 }));
  const plan = generatePlan(cands, { days, pace: 'normal', dayStart: '09:00', dayEnd: '19:00', start: null, mustInclude: [] });
  return {
    id: 7, title: 'Hafta sonu İstanbul', city: 'İstanbul', day_count: days, start_date: startDate,
    pace: 'normal', day_start: '09:00', day_end: '19:00', generated: true,
    days: plan.days.map((d) => ({
      day_number: d.day_number, summary: d.summary,
      items: d.items.map((it) => ({ ...it, district: byId.get(it.poi_id).district, price_level: byId.get(it.poi_id).price_level, is_active: true })),
    })),
  };
}

// ---------- Toplulaştırma ----------
test('metrikler plandan doğru toplanır: durak, yürüme + toplu taşıma = toplam yol, ziyaret süresi', () => {
  const trip = savedTrip();
  const s = summarizeTrip(trip, { interestNames: NAMES });
  const items = trip.days.flatMap((d) => d.items);
  assert.equal(s.metrics.stops, items.length);
  assert.equal(s.metrics.visit_minutes, items.reduce((a, x) => a + x.visit_minutes, 0));
  assert.ok(Math.abs(s.metrics.walk_km + s.metrics.transit_km - s.metrics.km) < 0.02);
  assert.equal(s.metrics.transit_rides, items.filter((x) => x.travel_mode === 'toplu-tasima').length);
  assert.equal(s.metrics.travel_minutes, items.reduce((a, x) => a + x.travel_minutes, 0));
  assert.equal(s.days.reduce((a, d) => a + d.stops, 0), s.metrics.stops, 'günlerin toplamı genel toplama eşit');
});

test('ilgi alanı dağılımı: sayılar toplamı durak sayısı, yüzdeler adlarla; en sık tür başta', () => {
  const s = summarizeTrip(savedTrip(), { interestNames: NAMES });
  assert.equal(s.by_interest.reduce((a, x) => a + x.count, 0), s.metrics.stops);
  assert.ok(s.by_interest.every((x) => x.name === NAMES[x.slug]));
  for (let i = 1; i < s.by_interest.length; i++) assert.ok(s.by_interest[i - 1].count >= s.by_interest[i].count);
  assert.equal(s.highlights.top_interest.name, s.by_interest[0].name);
});

test('tarihler: gün n = başlangıç + (n−1); ay/yıl geçişi ve haftanın günü doğru (saat dilimi kayması yok)', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29', 'artık yıl');
  assert.equal(weekdayOf('2026-12-05'), 'Cumartesi');
  const s = summarizeTrip(savedTrip({ days: 3, startDate: '2026-12-30' }));
  assert.deepEqual(s.days.map((d) => d.date), ['2026-12-30', '2026-12-31', '2027-01-01']);
  assert.equal(s.trip.end_date, '2027-01-01');
});

test('maliyet verilirse günlere ve özete eklenir (H11 ile tutarlı); verilmezse null', () => {
  const trip = savedTrip();
  const cost = estimateTripCost(trip, { travelers: 2, budgetLevel: 'orta', limit: 5000 });
  const s = summarizeTrip(trip, { cost });
  assert.equal(s.cost.total, cost.total);
  assert.equal(s.days.reduce((a, d) => a + d.cost, 0).toFixed(2), cost.total.toFixed(2));
  assert.equal(summarizeTrip(trip).cost, null);
});

test('veri kalitesi: pasif durak, boş gün, saatsiz durak, tarihsiz rota uyarı olarak görünür (Ö4)', () => {
  const trip = savedTrip({ days: 2, startDate: null });
  trip.day_count = 3;                                // 3. gün planlanmamış
  trip.days[0].items[0].is_active = false;           // katalogdan kaldırılmış yer
  delete trip.days[1].items[0].start_time;           // elle eklenmiş, saatsiz durak
  const s = summarizeTrip(trip);
  const text = s.warnings.join(' | ');
  assert.match(text, /pasif/);
  assert.match(text, /1 günün planı boş/);
  assert.match(text, /saati yok/);
  assert.match(text, /Başlangıç tarihi/);
  assert.equal(s.metrics.empty_days, 1);
  assert.equal(s.exportable.ics, false);
  assert.equal(s.days[2].stops, 0);
});

test('boş rota çökmez: tüm metrikler 0, öne çıkanlar boş', () => {
  const s = summarizeTrip({ id: 1, title: 'Boş', city: 'İstanbul', day_count: 2, start_date: null, days: [] });
  assert.equal(s.metrics.stops, 0);
  assert.equal(s.metrics.avg_stops_per_day, 0);
  assert.equal(s.highlights.busiest_day, null);
  assert.equal(s.highlights.longest_leg, null);
  assert.equal(s.by_interest.length, 0);
});

// ---------- CSV ----------
test('CSV: UTF-8 BOM, ";" ayırıcı, ondalık virgül, her durak bir satır', () => {
  const trip = savedTrip();
  const csv = toCsv(trip, summarizeTrip(trip));
  assert.ok(csv.startsWith('﻿'), 'Excel Türkçe harfleri doğru göstersin');
  const lines = csv.replace(/\r\n$/, '').split('\r\n'); // trim() BOM'u da siler
  assert.equal(lines.length, 1 + trip.days.flatMap((d) => d.items).length);
  assert.match(lines[0], /^﻿Gün;Tarih;Sıra;/);
  assert.equal(csvCell(1.25), '1,25');
});

test('CSV enjeksiyonu: formülle başlayan hücre etkisizleştirilir; ";" ve tırnak kaçışlanır', () => {
  assert.equal(csvCell('=HYPERLINK("http://x")'), `"'=HYPERLINK(""http://x"")"`);
  assert.equal(csvCell('+90 555'), "'+90 555");
  assert.equal(csvCell('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(csvCell('-2+3'), "'-2+3");
  assert.equal(csvCell('Galata; Kule'), '"Galata; Kule"');
  assert.equal(csvCell(-5), '-5', 'gerçek sayı dokunulmadan kalır');
  assert.equal(csvCell(null), '');
});

test('CSV maliyet sütunu yalnızca istenirse (sahibi) eklenir', () => {
  const trip = savedTrip();
  const s = summarizeTrip(trip);
  assert.ok(!toCsv(trip, s).includes('Tahmini giriş'));
  const withCost = toCsv(trip, s, { includeCost: true, entryFee });
  assert.ok(withCost.includes('Tahmini giriş'));
});

// ---------- Takvim (ics) ----------
test('takvim: her durak bir etkinlik, Europe/Istanbul saatiyle; satır sonları CRLF', () => {
  const trip = savedTrip();
  const ics = toIcs(trip, summarizeTrip(trip), { reminder: 30, now: new Date('2026-12-01T10:00:00Z') });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!/[^\r]\n/.test(ics), 'tüm satır sonları CRLF olmalı');
  const events = ics.match(/BEGIN:VEVENT/g).length;
  assert.equal(events, trip.days.flatMap((d) => d.items).length);
  const first = trip.days[0].items[0];
  assert.ok(ics.includes(`DTSTART;TZID=Europe/Istanbul:20261205T${first.start_time.replace(':', '')}00`));
  assert.ok(ics.includes('DTSTAMP:20261201T100000Z'));
  assert.equal(ics.match(/BEGIN:VALARM/g).length, events, 'her duraktan önce hatırlatma');
  assert.ok(ics.includes('TRIGGER:-PT30M'));
});

test('takvim: hatırlatma 0 ise alarm yok; UID\'ler benzersiz', () => {
  const trip = savedTrip();
  const ics = toIcs(trip, summarizeTrip(trip), { reminder: 0 });
  assert.ok(!ics.includes('VALARM'));
  const uids = ics.match(/^UID:.*$/gm);
  assert.equal(new Set(uids).size, uids.length);
});

test('takvim satır katlama: hiçbir satır 75 bayttan uzun değil, Türkçe harf bölünmüyor, açınca aynı metin', () => {
  const long = `DESCRIPTION:${'Çırağan Sarayı ve Ortaköy sahilinde öğleden sonra yürüyüş; '.repeat(4)}`;
  const folded = foldLine(long);
  for (const line of folded.split('\r\n')) assert.ok(Buffer.byteLength(line, 'utf8') <= 75, line);
  assert.equal(folded.replace(/\r\n /g, ''), long, 'katlama geri açılınca metin değişmemeli');
  assert.ok(!folded.includes('�'));
});

test('takvim metin kaçışı: \\ ; , ve satır sonu', () => {
  assert.equal(icsText('a;b,c\\d\ne'), 'a\\;b\\,c\\\\d\\ne');
});

test('takvim: tarih yoksa veya saatsiz durak varsa 400 (eksik veriyle yanlış takvim üretilmez)', () => {
  const noDate = savedTrip({ startDate: null });
  assert.throws(() => toIcs(noDate, summarizeTrip(noDate)), (e) => e.status === 400);
  const noTime = savedTrip();
  noTime.days[0].items[1].start_time = null;
  assert.throws(() => toIcs(noTime, summarizeTrip(noTime)), (e) => e.status === 400 && /saati/.test(e.message));
});

// ---------- Ortak ----------
test('dışa aktarma sorgusu: yalnızca csv/ics/json; hatırlatma 0/15/30/60', () => {
  assert.deepEqual(parseExportQuery({ format: 'ICS', reminder: '15' }), { format: 'ics', reminder: 15 });
  assert.deepEqual(parseExportQuery({ format: 'csv' }), { format: 'csv', reminder: 30 });
  for (const bad of [{}, { format: 'pdf' }, { format: 'ics', reminder: '45' }, { format: 'ics', reminder: 'x' }]) {
    assert.throws(() => parseExportQuery(bad), (e) => e.status === 400, JSON.stringify(bad));
  }
});

test('dosya adı: Türkçe karakter sadeleşir, tehlikeli karakter kalmaz', () => {
  assert.equal(slugify('Şehir Turu: Çarşı & Boğaz İçi'), 'sehir-turu-carsi-bogaz-ici');
  assert.equal(slugify('../../etc/passwd'), 'etc-passwd');
  assert.equal(slugify('"><script>'), 'script');
  assert.equal(slugify('!!!'), 'gezi');
  const trip = savedTrip();
  assert.equal(buildExport(trip, summarizeTrip(trip), { format: 'json' }).filename, 'gezi-hafta-sonu-istanbul.json');
});

test('JSON dışa aktarma geçerli JSON ve özetle tutarlı', () => {
  const trip = savedTrip();
  const s = summarizeTrip(trip);
  const out = JSON.parse(buildExport(trip, s, { format: 'json' }).body);
  assert.equal(out.format, 'p45-gezi-ozeti');
  assert.equal(out.days.flatMap((d) => d.items).length, s.metrics.stops);
});
