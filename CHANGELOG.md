# Değişiklik Günlüğü

Bu projede [anlamsal sürümleme](https://semver.org/lang/tr/) (MAJOR.MINOR.PATCH) kullanılır:

- **MAJOR** — geriye uyumsuz API değişikliği. Proje henüz `0.x` olduğu için API'nin kararlı olduğu sözü verilmez.
- **MINOR** — geriye uyumlu yeni özellik (ör. yeni modül, yeni uç).
- **PATCH** — yalnızca hata düzeltmesi.

Her sürüm Git'te `vX.Y.Z` etiketiyle işaretlenir. Çalışan sürüm `GET /api/health` yanıtındaki `version` alanında ve arayüzün üst çubuğunda görünür.

## [1.0.0] — 2026-12-01 · Final sürüm (Hafta 15)

İlk kararlı sürüm. Bu sürümden itibaren API'de geriye uyumsuz değişiklik MAJOR sürüm artışı gerektirir.

### Eklendi
- [Final raporu](docs/final-rapor.md), [mimari kararlar](docs/mimari-kararlar.md) (artı/eksi), [sunum taslağı](docs/sunum.md), final [demo senaryosu](docs/demo-senaryosu.md).

### Doğrulandı
- Temiz kurulum: depo sıfırdan klonlandı, boş PostgreSQL 16'ya 8 migration + seed, 104 birim + 21 entegrasyon testi geçti.

### Değişti
- Yeni özellik eklenmedi (son hafta büyük değişiklik yapılmaz); yalnızca sürüm ve belgeler.

## [0.14.0] — 2026-12-01 · Dokümantasyon, arayüz ve dağıtım hazırlığı (Hafta 14)

### Eklendi
- Belgeler: [API başvuru belgesi](docs/api.md), [dağıtım ve ortam değişkenleri](docs/dagitim.md), [kullanılabilirlik](docs/kullanilabilirlik.md), [belge dizini](docs/README.md); README baştan düzenlendi.
- `npm run check:env` (ortam değişkenleri, değer yazdırmadan) ve `npm run check:secrets` (depoda gizli anahtar taraması); sunucu başlarken ortam kontrolü, yayında hatalı ayarla başlamaz.
- `render.yaml` (Render Blueprint), `.nvmrc` (Node 22); `vite.config.js` adında KEY/SECRET/TOKEN geçen `VITE_` değişkeniyle derlemeyi durdurur.
- Erişilebilirlik: "İçeriğe geç" bağlantısı, görünür klavye odağı, sayfa başlıkları ve sayfa değişiminde odak, gün sekmelerinde ok tuşları (WAI-ARIA), `aria-current`, hareket azaltma.

### Değişti
- Kontrast: gri metin 4.54:1 → 5.77:1, rozetlerdeki turuncu metin 4.47:1 → ~6.4:1.
- Mobil: menü ikinci satırda kaydırmalı, dokunmatik düğmeler ≥ 40 px, özet kartları 2 sütun.
- Node.js en az 20 (`engines`).

### Düzeltildi
- Değişiklik günlüğünde 0.9.0 ve 0.8.0 başlıkları eksikti.

## [0.13.0] — 2026-12-01 · Test ve hata ayıklama (Hafta 13)

### Eklendi
- Birim testleri: kimlik doğrulama (sahte imza, `alg: none`, süre), parola özeti/politikası, rol kontrolü, hız sınırı, hata yakalayıcı; H1–H6 regresyon testleri (toplam 96).
- Entegrasyon: `sinir-durumlari.test.js` — iki kullanıcıyla IDOR (13 uç), bozuk istekler, sınır değerler (toplam 21).
- `npm run test:kapsam` (Node 22+), [test raporu](docs/test-raporu.md).

### Düzeltildi
- **H1** "İstiklal" gibi Türkçe büyük harfle başlayan katalog araması veritabanı modunda sonuç vermiyordu (bellek modunda "Istiklal"). İki tarafta aynı Türkçe duyarlı anahtar kullanılıyor.
- **H2** Aramada `%` ve `_` joker karakter olarak çalışıyordu (`?q=%` tüm katalog). Kaçışlanıyor; arama ≤ 80 karakter.
- **H3** Elle rotada `days: [null]` veya `items: "abc"` 500 veriyordu; artık 400. Gün başına ≤ 15 durak.
- **H4** Durak notu ve gün özeti sınırsızdı; ≤ 300 karakter.
- **H5** Kimlik olarak `0x10`, `1e2`, `1.0` kabul ediliyordu; 2³¹ üstü değerler veritabanına gidiyordu. Yalnızca rakam, 1 – 2.147.483.647.
- **H6** 100 KB üstü gövdede İngilizce hata mesajı; artık Türkçe 413.

### Değişti
- Gün planı doğrulaması `services/trip/dayPlanInput.js`'e taşındı (saf, birim testli).

## [0.12.0] — 2026-12-01 · Gezi özeti (Hafta 12)

### Eklendi
- Gezi özeti sayfası (`#/rota/:id/ozet`, `#/paylasim/:kod/ozet`): sayı kartları, tüm günler tek haritada, gün gün tablo, ilgi alanı ve semt dağılımı, öne çıkanlar, yazdır/PDF.
- Veri kalitesi uyarıları: pasif durak, boş gün, saatsiz durak, eksik yol bilgisi, tarihsiz rota.
- Dışa aktarma: CSV (Türkçe Excel uyumlu, formül enjeksiyonu korumalı), takvim `.ics` (Europe/Istanbul, durak başına 0/15/30/60 dk hatırlatma), JSON.
- Uçlar: `GET /api/trips/:id/summary`, `GET /api/trips/:id/export`, `GET /api/trips/shared/:code/summary`, `GET /api/trips/shared/:code/export` (paylaşımda maliyet/bütçe yok); dakikada 20 indirme.

### Değişti
- CORS yanıtında `Content-Disposition` ve `Retry-After` başlıkları tarayıcı koduna açıldı.

## [0.11.0] — 2026-12-01 · Bütçe optimizasyonu (Hafta 11)

### Eklendi
- Maliyet modeli: giriş (fiyat seviyesinden), toplu taşıma binişi, günde bir öğle yemeği; kişi sayısıyla çarpılır; varsayımlar sürümlü (`maliyet-v1`).
- Rota başına bütçe sınırı ve kişi sayısı (migration 008, `CHECK` kısıtları); durum: limitsiz / uygun / sınırda / aşım.
- Aşımda açgözlü optimizasyon: aynı türden daha ucuz ve yakın yerle değiştir, gerekirse çıkar; gün yeniden çizelgelenir; "kalsın" listesi.
- Uçlar: `GET/PUT /api/trips/:id/budget`, `POST /api/trips/:id/budget/apply` (istemci öneri imzası gönderir, sunucu yeniden hesaplar; değiştiyse 409).
- Arayüz: rota sayfasında "💰 Bütçe" kartı.

### Değişti
- Rota yanıtında duraklar fiyat seviyesi ve semtle geliyor.
- Paylaşılan rota yanıtından bütçe sınırı ve kişi sayısı çıkarıldı.

## [0.10.0] — 2026-11-26 · Yapay zekâ bileşeni (Hafta 10)

### Eklendi
- Kişisel gezi rehberi: Groq LLM (`openai/gpt-oss-20b`, `GROQ_API_KEY`) planın her gününü ilgi alanlarına göre anlatır, durak ipuçları yazar, katalogdan en fazla 3 yerel öneri seçer. `POST /api/trips/:id/guide`.
- Çıktı doğrulama (D1–D8) ve yapay zekâsız şablon yedek; arayüzde kaynak rozeti.
- Migration 007: `trips.ai_guide`, `ai_logs` (yapay zekâ kullanım günlüğü); Yönetim panelinde görünüm, `GET /api/ai-logs`.
- `/api/health` → `services.yapayZeka`.

### Değişti
- Rota planı (gün listesi) güncellenince eski rehber silinir.

## [0.9.0] — 2026-11-26 · Harita entegrasyonu (Hafta 9)

### Eklendi
- Duraklar arasında gerçek yürüme yolu: openrouteservice (HeiGIT) Directions API, `ORS_API_KEY` ile.
- Uçlar: `GET /api/trips/:id/days/:day/path`, `GET /api/trips/shared/:code/days/:day/path`, `POST /api/routing/path`.
- Harici istekler için ortak istemci: zaman aşımı, yeniden deneme, 429/`Retry-After`, hata sınıflandırma.
- Hız sınırı (dışarıya 30/dk, uçlarımızda kullanıcı/IP başına 60/dk) ve 24 saatlik yol önbelleği.
- `/api/health` → `services.harita`.

### Değişti
- Haritada yürüyüş bacakları düz, toplu taşıma bacakları kesikli çizgi; servis yoksa düz çizgi + neden notu.

## [0.8.0] — 2026-11-26 · Ara sürüm (vize)

İlk etiketli sürüm. Kullanıcı yönetimi + veritabanı + iki çekirdek modül uçtan uca birlikte çalışıyor.

### Eklendi
- `GET /api/health` yanıtına `version` alanı.
- Arayüzde sürüm rozeti: arayüz ve API sürümü farklıysa uyarır (ör. Vercel güncellendi ama Render eski sürümde).
- Testler: `npm test` (birim: planlayıcı + doğrulama), `npm run test:entegrasyon` (çalışan API'ye karşı uçtan uca senaryo).
- [Demo senaryosu](docs/demo-senaryosu.md).

### Düzeltildi
- **Tarih bir gün önce görünüyordu.** PostgreSQL `DATE` değerleri yerel saatle `Date` nesnesine çevrilip JSON'da UTC'ye kayıyordu; UTC+3'te 26 Kasım, 25 Kasım görünüyordu. Artık `YYYY-AA-GG` metni olarak döndürülüyor.
- **Takvimde olmayan tarih 500 veriyordu.** `2026-02-30` doğrulamadan geçip veritabanında reddediliyordu. Artık 400 ve anlaşılır mesaj.
- PostgreSQL biçim/aralık hataları (`22007`, `22008`, `22P02`, `22003`) 500 yerine 400 döndürüyor.

### Önceki haftalar (etiketlenmemiş)
| Hafta | Kapsam |
|---|---|
| 7 | Rota ve Gün Planı Üretimi, kaydet/paylaş (migration 006) |
| 6 | POI kataloğu ve ilgi profili (migration 005) |
| 5 | Kayıt/giriş, roller, oturumlar (migration 004) |
| 4 | Veritabanı şeması, migration ve seed betikleri (001–003) |
| 3 | Proje iskeleti, mimari, veri modeli |
