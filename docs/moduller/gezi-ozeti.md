# Raporlama/Bildirim: Gezi Özeti (Hafta 12)

**Ne yapar?** Kayıtlı bir rotayı tek sayfada özetler: toplam durak, yol (yürüyüş / toplu taşıma ayrımıyla), gezme ve yolculuk süresi, tahmini maliyet; **tüm günler tek haritada**; gün gün tablo; ilgi alanı ve semt dağılımı; öne çıkanlar. Eksik veya şüpheli veriyi **uyarı** olarak gösterir. Planı **dışa aktarır**: Excel (CSV), takvim dosyası (.ics, her durak için **hatırlatma bildirimi** ile), JSON ve tarayıcıdan yazdır/PDF. Paylaşılan rotanın da herkese açık özeti var (maliyetsiz).

```mermaid
flowchart LR
    T[(Kayıtlı rota<br/>days → items)] --> S[tripSummary.summarizeTrip<br/>toplulaştırma + uyarılar]
    I[(İlgi alanı adları)] --> S
    C[costModel H11<br/>yalnızca sahibine] --> S
    S --> J[GET /summary<br/>JSON]
    J --> P[TripSummaryPage<br/>kartlar · harita · tablo · çubuklar]
    S --> E[exporters]
    E --> CSV[CSV<br/>; · BOM · formül koruması]
    E --> ICS[.ics<br/>Europe/Istanbul · VALARM]
    E --> JS[JSON]
    P --> PR[Yazdır / PDF<br/>print CSS]
```

## Kod

| Dosya | Görev |
|---|---|
| `backend/src/services/summary/tripSummary.js` | **Toplulaştırma.** Saf fonksiyon: metrikler, gün tablosu, dağılımlar, öne çıkanlar, veri kalitesi uyarıları |
| `backend/src/services/summary/exporters.js` | **Dışa aktarma.** CSV, iCalendar (RFC 5545), JSON; dosya adı, sorgu doğrulama |
| `backend/src/services/summaryService.js` | İş kuralları Ö1–Ö5: sahiplik, herkese açık görünüm, maliyetin eklenmesi |
| `backend/src/controllers/tripController.js` | Dosya yanıtı: `Content-Type`, `Content-Disposition` (UTF-8 dosya adı), `Cache-Control: no-store` |
| `frontend/src/pages/TripSummaryPage.jsx` | `#/rota/:id/ozet` ve `#/paylasim/:kod/ozet` |
| `frontend/src/services/api.js` → `download()` | Yetkili istekle dosyayı indirir (token başlıkta, URL'de değil) |
| `backend/tests/birim/ozet.test.js` | 17 birim testi |

## İş kuralları

| Kod | Kural |
|---|---|
| Ö1 | Özet ve dışa aktarma yalnızca rota sahibi/yönetici için; başkası 403 |
| Ö2 | Metrikler kayıtlı plandan her istekte hesaplanır (saklanmaz); bütçe önerisi uygulanınca özet de değişir |
| Ö3 | Paylaşılan rotanın özeti/dışa aktarımı herkese açık ama **sahip, başlangıç (otel) konumu, bütçe ve maliyet yok** |
| Ö4 | Eksik/yanlış veri gizlenmez: pasif durak, boş gün, saatsiz durak, yol bilgisi eksik bacak, tarihsiz rota uyarı olarak döner |
| Ö5 | Biçimler: `csv`, `ics`, `json`. Takvim için başlangıç tarihi **ve** tüm durak saatleri gerekli (yoksa 400, yanlış takvim üretilmez); hatırlatma 0/15/30/60 dk. Dışa aktarma kullanıcı/IP başına dakikada 20 |

## Metrikler ve neden seçildi

| Metrik | Nasıl hesaplanır | Neden |
|---|---|---|
| Durak, planlı gün / toplam gün | Durak sayısı; durağı olan gün sayısı | Planın doluluğu; boş gün varsa hemen görünür |
| Toplam yol = yürüyüş + toplu taşıma | Duraklara gelişteki `travel_km`, ulaşım türüne göre ayrı toplanır | "20 km" tek başına yanıltıcı: 2 km yürüyüş + 18 km metro ile 20 km yürüyüş çok farklı gün |
| Gezme süresi + yolda geçen süre | `visit_minutes` ve `travel_minutes` toplamları | Günün ne kadarının gezmeye, ne kadarının yola gittiği |
| Toplu taşıma binişi | Toplu taşımayla gelinen bacak sayısı | Bütçe (H11) ve İstanbulkart bakiyesi için |
| Tahmini maliyet (yalnızca sahibine) | H11 maliyet modeli, kişi sayısı ve bütçe durumu | Özet sayfası tek başına karar verdirebilsin |
| İlgi alanı dağılımı | Durak sayısı ve payı (%) | Plan profildeki ilgi düzeyleriyle uyumlu mu? |
| Semt dağılımı | Durak sayısı | Rota bir bölgeye mi yığılmış, şehre mi yayılmış? |
| Öne çıkanlar | En dolu gün, en uzun ziyaret, en uzun yolculuk | Sözlü/yazılı paylaşımda tek cümlelik özet |

**Toplulaştırma tuzakları ve önlem:**
- **Ortalama, boş günleri saymaz:** "günde ortalama durak" planlı günlere bölünür; 3 günlük rotanın 1 günü boşsa ortalama yapay olarak düşmez, boş gün ayrıca uyarı olarak söylenir.
- **Toplamlar tutarlı:** birim testi, günlerin toplamının genel toplama, yürüyüş + toplu taşımanın toplam yola, ilgi dağılımı sayılarının durak sayısına eşit olduğunu kontrol ediyor.
- **Tarih kayması yok:** gün n'nin tarihi `başlangıç + (n − 1)` UTC ile hesaplanıyor (H8'deki saat dilimi hatası tekrarlanmasın); ay/yıl geçişi ve artık yıl testli.

## Görselleştirme

| Görsel | Veri | Yanıltmamak için |
|---|---|---|
| Sayı kartları | `metrics` | Her kartta ayrıntı satırı (ör. km'nin yürüyüş/toplu taşıma ayrımı) |
| Tüm günler haritası | `map_days` (durak koordinatları) | Gün başına sabit renk + metin lejant; paylaşımda başlangıç noktası yok |
| Gün gün tablo | `days` | Gerçek `<table>`, satır/sütun başlıkları (`scope`), ekran okuyucu için başlık |
| Yatay çubuklar | `by_interest`, `by_district` | Çubuk **sıfırdan** başlar, değer ve yüzde **metin olarak da** yazılı (renk ya da uzunluk tek bilgi kaynağı değil); pasta grafik yok (küçük farkları okumak zor) |

## Dışa aktarma ayrıntıları

**CSV (Excel):** Türkçe Excel ayırıcı olarak `;`, ondalık için `,` bekler; UTF-8 **BOM** olmadan "Ş, ı, ğ" bozuk görünür. **Formül enjeksiyonu:** POI adı `=`, `+`, `-` veya `@` ile başlarsa Excel bunu formül olarak çalıştırabilir (ör. `=HYPERLINK(...)`); bu hücrelerin başına `'` eklenir. Maliyet sütunu yalnızca sahibinin dosyasında.

**Takvim (.ics, bildirim/zamanlama):** Her durak bir etkinlik; saat dilimi `Europe/Istanbul` (Türkiye 2016'dan beri sabit UTC+3, yaz saati yok); konum ve koordinat (`GEO`) var, böylece telefon takvimi haritada açabiliyor. Seçilen sürede **hatırlatma** (`VALARM`): uygulamamız bildirim sunucusu çalıştırmadan, kullanıcının kendi takvimi bildirim gönderiyor. RFC 5545 kuralları: satır sonu CRLF, satırlar **75 bayt**ta katlanıyor (Türkçe harf 2 bayt, ortadan bölünmüyor; testli), `\ ; ,` ve satır sonu kaçışlanıyor.

**Dosya adı:** Başlıktan üretilir, yalnızca `[a-z0-9-]` kalır (`../`, tırnak, `<script>` gibi parçalar temizlenir; testli). `Content-Disposition` başlığında hem ASCII hem UTF-8 biçimi var.

**Neden indirme `fetch` ile?** Basit bir `<a href>` bağlantısı `Authorization` başlığı gönderemez; token'ı URL'ye koymak ise onu sunucu ve vekil kayıtlarına düşürürdü (H9'daki "anahtar URL'de değil" ilkesi). Bu yüzden dosya yetkili `fetch` ile alınıp tarayıcıda Blob olarak kaydediliyor; sunucu `Cache-Control: no-store` gönderiyor.

## API

| Metot | Yol | Erişim | Yanıt |
|---|---|---|---|
| GET | `/api/trips/:id/summary` | 👤 | `{ trip, metrics, by_interest, by_district, days, highlights, cost, warnings, exportable, start, map_days }` |
| GET | `/api/trips/:id/export?format=csv\|ics\|json&reminder=30` | 👤 | Dosya (`Content-Disposition: attachment`) |
| GET | `/api/trips/shared/:code/summary` | 🔓 | Aynı biçim; `cost: null`, `start: null`, rota kimliği yok |
| GET | `/api/trips/shared/:code/export?format=…` | 🔓 | Dosya; maliyet sütunu yok |

## Kontrol kriterleri

| Kriter | Nasıl |
|---|---|
| Hesaplar doğru | Birim testleri toplamların birbirini tuttuğunu kontrol ediyor; entegrasyon testi 9e özetteki durak sayısını kayıtlı planla karşılaştırıyor |
| Görseller okunaklı | Metin değerli çubuklar, lejantlı harita, başlıklı tablo; yazdırma görünümü |
| Bildirim/dışa aktarma çalışıyor | CSV, .ics (hatırlatmalı), JSON indiriliyor; tarih/saat eksikse 400 ve arayüzde neden |

## Öğrencinin kendi geliştireceği bölümler

- **Metrik/hesap mantığını kendin yazmak:** `tripSummary.js`'e "günlük yürüme yükü" metriği ekle (gün başına yürüyüş km'si; 8 km'yi geçen günler için uyarı) ve birim testini yaz.
- **Görselleştirmeyi kendin kurmak:** Özet sayfasına gün başına "gezme / yolculuk / boş zaman" yığılmış çubuğu ekle (`active_minutes`, `visit_minutes`, `travel_minutes`); değerleri metin olarak da yaz.
