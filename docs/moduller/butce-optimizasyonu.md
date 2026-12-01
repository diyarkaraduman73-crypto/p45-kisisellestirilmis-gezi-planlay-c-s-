# İleri Modül: Bütçe Optimizasyonu (Hafta 11)

**Ne yapar?** Kayıtlı bir rotanın **tahmini maliyetini** (giriş ücretleri, toplu taşıma, öğle yemeği) gün gün ve kalem kalem hesaplar, kullanıcının koyduğu **bütçe sınırıyla** karşılaştırır ve sınır aşılıyorsa planı sınırın altına indirecek **öneriler** üretir: pahalı bir durağı aynı türden daha ucuz ve yakın bir yerle değiştirmek ya da gerekirse çıkarmak. Kullanıcı önerileri inceler, istemediği bir durağı "kalsın" diye korur ve dilediği kadarını tek tıkla uygular.

```mermaid
flowchart LR
    T[(Kayıtlı rota<br/>günler, duraklar)] --> M
    P[Rota sahibinin profili<br/>bütçe tercihi, ilgi puanı] --> M
    A[Varsayımlar<br/>maliyet-v1] --> M
    M[costModel<br/>giriş + ulaşım + yemek] --> S{Sınır aşılıyor mu?}
    S -- hayır --> R[Durum: uygun / sınırda]
    S -- evet --> O[budgetOptimizer<br/>açgözlü: değiştir > çıkar]
    K[(Aktif katalog)] --> O
    O --> N[Sıralı öneriler<br/>tasarruf, puan kaybı, yeni toplam]
    N -->|Uygula: imzalar sunucuda yeniden hesaplanır B6| T
```

## Kod

| Dosya | Görev |
|---|---|
| `backend/src/services/budget/costModel.js` | **Maliyet modeli.** Saf fonksiyonlar; varsayımlar tek nesnede (`ASSUMPTIONS`, sürüm `maliyet-v1`) |
| `backend/src/services/budget/budgetOptimizer.js` | **Optimizasyon.** Aday hamleler, verim sıralaması, yeniden çizelgeleme (H7 `schedule` fonksiyonu) |
| `backend/src/services/budget/budgetInput.js` | Girdi doğrulama (sınır, kişi sayısı, "kalsın" listesi, öneri imzası) |
| `backend/src/services/budgetService.js` | İş kuralları B1–B8, sahiplik, rota sahibinin profili, uygulama |
| `backend/db/migrations/008_trip_budget.sql` | `trips.budget_limit`, `trips.travelers`, CHECK kısıtları, öneri araması için indeks |
| `frontend/src/components/BudgetPanel.jsx` | Rota sayfasında bütçe kartı: form, durum çubuğu, kalemler, öneriler |
| `backend/tests/birim/butce.test.js` | 18 birim testi |

## Maliyet modeli

Tüm tutarlar **kişi başı tahmin × kişi sayısı**'dır.

| Kalem | Kural | Varsayım (`maliyet-v1`) |
|---|---|---|
| Giriş | Her durağın fiyat seviyesinden (katalogda 0–3) | 0 → 0 TL · 1 → 200 TL · 2 → 900 TL · 3 → 1.800 TL. Bilinmeyen seviye **en pahalı** sayılır (bütçede iyimser olmamak için) |
| Toplu taşıma | Önceki noktadan toplu taşımayla gelinen her bacak bir biniş (yürüme bacağı ücretsiz) | 46,20 TL — İstanbulkart elektronik tam bilet, 20.07.2026 tarifesi |
| Öğle yemeği | Durağı olan her gün bir öğün; profildeki bütçe tercihine göre | düşük 300 TL · orta 600 TL · yüksek 1.200 TL |

**Neden fiyat seviyesi, gerçek ücret değil?** Katalogda bugün gerçek bilet fiyatı tutulmuyor; fiyat seviyesi Hafta 4'ten beri var. Rakamlar tek nesnede ve sürümlü olduğu için fiyatlar değişince yalnızca o nesne güncellenir; yanıtta `assumptions_version` döndüğü için hangi rakamla hesaplandığı bellidir. Arayüz tutarları her zaman "tahmini" diye gösterir. Gerçek ücret sütunu eklemek öğrenci geliştirme önerisidir (aşağıda).

**Neden maliyet veritabanında saklanmıyor?** Maliyet; plan, katalogdaki fiyat seviyesi ve varsayımlardan **türetilen** bir değer. Saklansaydı plan, POI fiyatı veya varsayım değişince bayat kalırdı. Her istekte hesaplamak birkaç milisaniye sürüyor (en fazla 7 gün × 7 durak).

## İş kuralları

| Kod | Kural | Nerede |
|---|---|---|
| B1 | Bütçe sınırı **tüm gezi** için toplam TL; 1–10.000.000 arası tam sayı; `null` = sınır yok | `budgetInput.js` + DB `CHECK` |
| B2 | Kişi sayısı 1–20 | `budgetInput.js` + DB `CHECK` |
| B3 | Maliyet = giriş + toplu taşıma + günde bir öğle yemeği (yukarıdaki tablo) | `costModel.js` |
| B4 | Durum: `limitsiz` · `uygun` · `sinirda` (sınırın %90'ı aşıldı) · `asim` | `costModel.budgetStatus` |
| B5 | Öneri **yalnızca aşımda** üretilir. Değiştirme adayı: aynı ilgi alanı, daha düşük giriş ücreti, en fazla 4 km uzak, aktif, rotada olmayan ve gün yeniden çizelgelendiğinde pencereye ve km sınırına sığan yer. Günün tek durağı çıkarılmaz | `budgetOptimizer.js` |
| B6 | Uygulamada plan/fiyat istemciden **alınmaz**: istemci gördüğü önerilerin imzasını (`degistir:4:11`) gönderir, sunucu aynı girdilerle yeniden hesaplar; tutmazsa **409** | `budgetService.applyBudget` |
| B7 | Bütçe yalnızca rota sahibine/yöneticiye açık; paylaşım sayfasında yok. Hesapta **rota sahibinin** profili kullanılır (yönetici bakınca kendi profili değil) | `budgetService`, `tripService.getTripByShareCode` |
| B8 | Maliyet saklanmaz, her istekte hesaplanır. Öneri uygulanınca plan değiştiği için eski yapay zekâ rehberi silinir (Y8) | `tripRepository.update` |

## Algoritma: açgözlü (greedy), adım adım

Her adımda mevcut plan için tüm hamleler denenir:

| Hamle | Ne yapar | Puan kaybı |
|---|---|---|
| **Değiştir** | Ücretli durağı, B5'e uyan daha ucuz bir yerle değiştirir; gün H7'deki `schedule` ile yeniden çizelgelenir (yol süreleri, öğle arası, toplu taşıma binişleri yeniden hesaplanır) | `max(0, eski puan − yeni puan)` — aynı ilgi alanından olduğu için çoğunlukla 0 |
| **Çıkar** | Ücretli durağı çıkarır, günü yeniden çizelgeler | Durağın ilgi puanının tamamı |

```
verim = tasarruf (TL) / (1 + puan kaybı)
```

En verimli hamle uygulanır, toplam yeniden hesaplanır; toplam sınırın altına inene kadar (en fazla **6 adım**) tekrarlanır. Eşitlikte önce değiştirme, sonra küçük kimlik seçilir: **aynı girdi her zaman aynı önerileri verir** (B6'nın çalışması bunun sayesinde).

**Neden açgözlü?** Problem, "ilgi kaybını en aza indirerek maliyeti sınırın altına indir" biçiminde bir sırt çantası (knapsack) problemine benziyor; kesin çözüm her kombinasyonu denemeyi gerektirir ve gün çizelgesi her değişiklikte yeniden hesaplandığı için pahalıdır. Açgözlü yöntem her adımı **açıklanabilir** kılar ("bunu değiştir, 1.800 TL kazanırsın, puanın değişmez") ve kullanıcı önerileri tek tek uygulayabilir. Bedeli: her zaman en iyi kombinasyonu bulmayabilir (bkz. sözlü soru 4).

**"Kalsın" (keep):** Kullanıcı bir öneriyi beğenmezse durağı korumaya alır; optimizasyon o durağa dokunmadan yeniden çalışır ve bir sonraki en verimli hamleyi önerir.

**Adımlar neden birbirine bağlı?** 2. öneri, 1. öneri uygulanmış plana göre hesaplanır (bir durak çıkınca sonraki durağa yürüyerek gidilebilir hâle gelebilir, toplu taşıma binişi düşer). Bu yüzden arayüz "ilk N öneriyi uygula" der; ortadan bir öneri seçmek yerine istenmeyeni "kalsın" diye işaretlemek gerekir.

## Örnek (seed verisi, gerçek çalıştırma)

Profil: Tarih 5, Manzara 4, Sanat 3 · bütçe tercihi orta · 2 gün, 09:00–19:00, normal tempo · **2 kişi, sınır 4.000 TL**

| | Tutar |
|---|---|
| Tahmini toplam | **15.770 TL** (giriş 13.000 · toplu taşıma 370 · öğle yemeği 2.400) → **aşım** |
| 1. öneri | Çıkar "İstanbul Modern" → 1.800 TL tasarruf, puan −60 → 13.970 TL |
| 2. öneri | Çıkar "Galata Kulesi" → 1.892 TL tasarruf (bir toplu taşıma binişi de düştü), puan −80 → 12.077 TL |
| … | 6 adım sonunda 4.692 TL: **sınıra inilemiyor**; arayüz bunu açıkça söyler ve sınırı ya da kişi sayısını gözden geçirmeyi önerir |

Bu örnekte değiştirme önerisi çıkmadı: seed kataloğunda pahalı yerlerin 4 km içinde aynı türden, daha ucuz ve plana sığan bir yer yok (ör. Pera Müzesi zaten planda). Değiştirme davranışı birim testinde kurgusal bir katalogla doğrulanıyor ("değiştirme, çıkarmadan önce gelir").

## API

| Metot | Yol | Gövde / sorgu | Yanıt |
|---|---|---|---|
| GET | `/api/trips/:id/budget` | `?keep=3,8` (isteğe bağlı) | `{ settings, assumptions, cost, optimization }` |
| PUT | `/api/trips/:id/budget` | `{ limit: 5000 \| null, travelers: 2 }` | Aynı biçim, yeni ayarlarla |
| POST | `/api/trips/:id/budget/apply` | `{ steps: ["degistir:4:11", "cikar:8:"], keep: [3] }` | `{ trip, applied, budget }` · plan değiştiyse **409** |

```json
{
  "settings": { "limit": 4000, "travelers": 2, "budget_level": "orta" },
  "cost": {
    "total": 15769.6, "per_person": 7884.8,
    "categories": { "giris": 13000, "ulasim": 369.6, "yemek": 2400 },
    "status": { "code": "asim", "label": "Bütçe 11.770 TL aşılıyor", "remaining": -11769.6 },
    "days": [{ "day_number": 1, "total": 10292.4, "items": [ "…" ] }]
  },
  "optimization": {
    "steps": [{ "step": 1, "type": "cikar", "day_number": 1,
                "from": { "poi_id": 10, "name": "İstanbul Modern", "price_level": 2 }, "to": null,
                "saving": 1800, "score_change": -60, "total_after": 13969.6,
                "text": "\"İstanbul Modern\" çıkarılırsa 1.800 TL tasarruf (2 kişi); ilgi puanı 60 azalıyor (aynı türden, daha ucuz ve yakın, plana sığan bir yer bulunamadı)." }],
    "reachable": false, "total_after": 4692.4
  }
}
```

## Kontrol kriterleri

| Kriter | Nasıl |
|---|---|
| Bütçe Optimizasyon Modülü çalışıyor | Rota sayfası → 💰 Bütçe kartı; uçlar entegrasyon testi 9d'de |
| Doğrulama/iş kuralları uygulanıyor | B1–B8; geçersiz sınır/kişi 400, başkasının rotası 403, bayat öneri 409; DB'de `CHECK` |
| Önceki modüllerle tutarlı | Profil (H6) puanları ve bütçe tercihi, planlayıcının `schedule` fonksiyonu (H7), plan değişince rehberin silinmesi (H10), paylaşım gizliliği (H7 R11) |

## Öğrencinin kendi geliştireceği bölümler

- **Çekirdek mantığı kendin yazmak:** `budgetOptimizer.js`'teki verim formülünü değiştir: örneğin puan kaybını ilgi düzeyine göre ağırlıklandır (`tasarruf / (1 + 2 × kayıp)`) veya 4 km sınırını tempoya bağla (sakin 2 km, yoğun 6 km). Aynı rotada önce ve sonra hangi önerilerin çıktığını rapora yaz.
- **İş kuralını kendin uygulamak:** Kataloğa gerçek giriş ücreti ekle: migration `009_poi_entry_fee.sql` ile `pois.entry_fee NUMERIC(8,2) NULL CHECK (entry_fee >= 0)`, `costModel.entryFee` önce bu alanı, yoksa fiyat seviyesini kullansın; yönetim panelindeki POI formuna alanı ekle ve bir birim testi yaz.
