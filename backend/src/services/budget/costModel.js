// ÇEKİRDEK MANTIK: Maliyet modeli (Hafta 11 · Bütçe Optimizasyon Modülü)
// Veritabanı ve HTTP'den bağımsız SAF fonksiyonlar → tek başına test edilir.
// Ayrıntılı açıklama: docs/moduller/butce-optimizasyonu.md
//
// Bir rotanın tahmini maliyeti üç kalemden oluşur (hepsi kişi başı × kişi sayısı):
//   giriş     : her durağın giriş ücreti — POI'nin fiyat seviyesinden (0–3) tahmin edilir
//   ulaşım    : toplu taşımayla gidilen her bacak bir biniş (İstanbulkart tam bilet)
//   yemek     : durağı olan her gün bir öğle yemeği — kullanıcının bütçe tercihine göre
//
// Rakamlar TAHMİNDİR ve tek yerde (ASSUMPTIONS) tutulur; arayüzde de "tahmini" diye gösterilir.
// Fiyatlar değişince yalnızca bu nesne ve sürüm etiketi güncellenir.

export const ASSUMPTIONS = Object.freeze({
  version: 'maliyet-v1',
  currency: 'TRY',
  // Fiyat seviyesi → kişi başı tahmini giriş ücreti (TL). 0 = ücretsiz.
  // Seviye 1: küçük müze/çarşı harcaması, 2: büyük müze/kule, 3: en pahalı turistik giriş.
  entryByPriceLevel: Object.freeze({ 0: 0, 1: 200, 2: 900, 3: 1800 }),
  // İstanbulkart elektronik tam bilet, 20.07.2026 tarifesi (İBB Meclisi kararı)
  transitFare: 46.2,
  // Kişi başı öğle yemeği, profildeki bütçe tercihine göre (TL)
  mealByBudget: Object.freeze({ dusuk: 300, orta: 600, yuksek: 1200 }),
});

export const CATEGORIES = ['giris', 'ulasim', 'yemek'];
export const CATEGORY_LABELS = { giris: 'Giriş ücretleri', ulasim: 'Toplu taşıma', yemek: 'Öğle yemeği' };

const round = (n) => Math.round(n * 100) / 100;

// Kişi başı giriş ücreti. Bilinmeyen seviye en pahalı kabul edilir (bütçe hesabında iyimser olmamak için).
export function entryFee(priceLevel, a = ASSUMPTIONS) {
  const fee = a.entryByPriceLevel[priceLevel];
  return fee === undefined ? a.entryByPriceLevel[3] : fee;
}

// Bir durağın kişi başı maliyeti: giriş + (önceki noktadan toplu taşımayla gelindiyse) bir biniş
export function itemCost(item, a = ASSUMPTIONS) {
  return {
    giris: entryFee(item.price_level, a),
    ulasim: item.travel_mode === 'toplu-tasima' ? a.transitFare : 0,
  };
}

// Bir günün maliyeti (toplam = kişi başı × kişi sayısı)
export function dayCost(day, { travelers = 1, budgetLevel = 'orta' } = {}, a = ASSUMPTIONS) {
  const per = { giris: 0, ulasim: 0, yemek: 0 };
  const items = day.items.map((it) => {
    const c = itemCost(it, a);
    per.giris += c.giris;
    per.ulasim += c.ulasim;
    return {
      poi_id: it.poi_id, name: it.name, price_level: it.price_level, travel_mode: it.travel_mode ?? null,
      per_person: round(c.giris + c.ulasim), total: round((c.giris + c.ulasim) * travelers),
    };
  });
  if (day.items.length) per.yemek = a.mealByBudget[budgetLevel] ?? a.mealByBudget.orta;
  const perPerson = round(per.giris + per.ulasim + per.yemek);
  return {
    day_number: day.day_number,
    items,
    per_person: perPerson,
    categories: Object.fromEntries(CATEGORIES.map((k) => [k, round(per[k] * travelers)])),
    total: round(perPerson * travelers),
  };
}

// Bütçe durumu. Sınır yoksa "limitsiz"; toplamın %90'ını geçince "sınırda" (uyarı), aşınca "aşım".
export function budgetStatus(total, limit) {
  if (limit === null || limit === undefined) return { code: 'limitsiz', label: 'Bütçe sınırı konmadı', remaining: null, ratio: null };
  const remaining = round(limit - total);
  const ratio = Math.round((total / limit) * 1000) / 1000;
  if (total > limit) return { code: 'asim', label: `Bütçe ${Math.round(-remaining).toLocaleString('tr-TR')} TL aşılıyor`, remaining, ratio };
  if (total > limit * 0.9) return { code: 'sinirda', label: 'Bütçenin %90\'ından fazlası kullanılıyor', remaining, ratio };
  return { code: 'uygun', label: 'Bütçeye uygun', remaining, ratio };
}

// ANA FONKSİYON: rotanın tamamı
// trip.days: [{ day_number, items: [{ poi_id, name, price_level, travel_mode }] }]
// settings : { travelers, budgetLevel, limit }
export function estimateTripCost(trip, settings = {}, a = ASSUMPTIONS) {
  const { travelers = 1, budgetLevel = 'orta', limit = null } = settings;
  const days = [...trip.days].sort((x, y) => x.day_number - y.day_number).map((d) => dayCost(d, { travelers, budgetLevel }, a));
  const categories = Object.fromEntries(CATEGORIES.map((k) => [k, round(days.reduce((s, d) => s + d.categories[k], 0))]));
  const total = round(days.reduce((s, d) => s + d.total, 0));
  return {
    currency: a.currency,
    assumptions_version: a.version,
    travelers,
    budget_level: budgetLevel,
    limit,
    days,
    categories,
    total,
    per_person: round(total / travelers),
    status: budgetStatus(total, limit),
  };
}
