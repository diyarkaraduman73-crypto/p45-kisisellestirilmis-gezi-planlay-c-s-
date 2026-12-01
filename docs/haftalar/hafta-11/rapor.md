# Hafta 11 · İleri Modül: Bütçe Optimizasyon Modülü

**Amaç:** Bütçeye göre planı ayarlayan modülü geliştirmek.
**Modül:** Bütçe Optimizasyonu — ayrıntılı açıklama, iş kuralları, algoritma ve örnek: [docs/moduller/butce-optimizasyonu.md](../../moduller/butce-optimizasyonu.md) · **Sürüm:** `0.11.0`

## Yapılanlar

- [x] **Maliyet modeli:** giriş (fiyat seviyesinden) + toplu taşıma binişi (İstanbulkart 46,20 TL) + günde bir öğle yemeği (bütçe tercihine göre); kişi başı × kişi sayısı; varsayımlar tek nesnede ve sürümlü (`maliyet-v1`)
- [x] **Bütçe kısıtı:** rota başına toplam sınır ve kişi sayısı (migration 008, `CHECK` kısıtları); durum: limitsiz / uygun / sınırda / aşım
- [x] **Öneri:** aşımda açgözlü optimizasyon: önce aynı türden daha ucuz ve yakın yerle **değiştir**, bulunamazsa **çıkar**; her adımda gün yeniden çizelgelenir (H7 `schedule`); "kalsın" ile durak korunur; "ilk N öneriyi uygula"
- [x] **Güvenli uygulama (B6):** istemci yalnızca öneri imzası gönderir, sunucu yeniden hesaplar; plan bu arada değiştiyse 409
- [x] **Gizlilik (B7):** bütçe yalnızca rota sahibine/yöneticiye; paylaşım yanıtından çıkarıldı
- [x] Arayüz: rota sayfasında "💰 Bütçe" kartı (form, durum çubuğu, kalemler, gün gün, öneriler)

## Teslim edilen çıktılar

| Çıktı | Yer |
|---|---|
| Çalışan Bütçe Optimizasyon Modülü | `backend/src/services/budget/`, `budgetService.js`; uçlar `GET/PUT /api/trips/:id/budget`, `POST /api/trips/:id/budget/apply`; arayüzde `BudgetPanel.jsx` |
| İlgili kod | Migration `008_trip_budget.sql`, `tripRepository` (bütçe alanları, durak fiyat seviyesi/semti), `tripService` (paylaşımda bütçe gizli) |
| Kısa açıklama | [Modül belgesi](../../moduller/butce-optimizasyonu.md) |
| Testler | `backend/tests/birim/butce.test.js` (18 test), entegrasyon testine 9d adımı |

## Test sonuçları

| Test | Sonuç |
|---|---|
| `npm test` — toplam 61 birim testi (18'i bu hafta) | **61/61 geçti** |
| Maliyet: fiyat seviyesi, bilinmeyen seviye en pahalı, toplu taşıma binişi, kişi çarpanı, boş günde yemek yok | ✔ |
| Toplam = günlerin toplamı = kalemlerin toplamı; kişi başı tutarlı | ✔ |
| Durum eşikleri: tam %90 "uygun", %90'ın üstü "sınırda", sınıra eşit "aşım" değil | ✔ |
| Sınır yoksa / bütçe yetiyorsa öneri yok | ✔ |
| Her adım tasarruf sağlıyor, toplam her adımda azalıyor, en fazla 6 adım | ✔ |
| Optimize plan kısıtlara uyuyor: pencere içinde, çakışma yok, POI tekrar yok, gün boşalmıyor | ✔ |
| Aynı türden ucuz ve yakın yer varsa puan kaybı olmadan **değiştirme** seçiliyor | ✔ |
| Farklı tür / daha pahalı / 4 km'den uzak / rotada olan yer aday olmuyor | ✔ |
| "Kalsın" listesindeki durağa dokunulmuyor | ✔ |
| Deterministik: aynı girdi aynı öneriler; ilk k adım tam listenin öneki | ✔ |
| Girdi plan değiştirilmiyor (saf fonksiyon) | ✔ |
| Geçersiz sınır/kişi/koru listesi → 400 | ✔ |
| Migration 008 boş PostgreSQL 16'da 001–008 sırayla uygulanıyor; `budget_limit = 0` ve `travelers = 21` `CHECK` ile reddediliyor | ✔ |
| Servis katmanı gerçek veritabanıyla (seed verisi): sahibi görür, başkası 403, geçersiz sınır 400, yanlış imza 409, uygulama sonrası toplam düşüyor, paylaşım yanıtında bütçe yok | ✔ |
| `npm run test:entegrasyon` (adım 9d, gerçek HTTP) | Kendi bilgisayarımda çalıştırıp sonucu yazacağım: \_\_ |

## Gösterilecek ilerleme: Bütçe Optimizasyon Modülü çalışır hâlde

1. `npm run db:migrate` (008), `npm run dev`; `kullanici01@example.com` ile gir.
2. **Profilim:** Tarih 5, Manzara 4, Sanat 3, bütçe *orta* → **Planla:** 2 gün, 09:00–19:00 → Kaydet.
3. Rota sayfasında **💰 Bütçe**: sınır yokken tahmini toplam ve kalemler (giriş / toplu taşıma / öğle yemeği), "Gün gün".
4. Toplam bütçe **4000**, kişi **2** → Kaydet: kırmızı "aşım", çubuk dolu; öneri listesi (değiştir/çıkar, tasarruf, puan kaybı).
5. Bir önerinin altında **"… kalsın"** → liste o durağa dokunmadan yeniden hesaplanır.
6. **Uygula** → gün planı ve harita güncellenir, toplam düşer; rehber kartı "Rehber oluştur"a döner (plan değişti, Y8).
7. Paylaşım bağlantısını gizli pencerede aç: bütçe kartı yok (B7).

## Haftalık kontrol kriterleri

| Kriter | Durum |
|---|---|
| Bütçe Optimizasyon Modülü çalışıyor | ✔ Maliyet, durum, öneri, uygula; arayüzde kart |
| Doğrulama/iş kuralları uygulanıyor | ✔ B1–B8; servis + DB `CHECK`; 400/403/409 ayrımı |
| Önceki modüllerle tutarlı | ✔ H6 profil puanı ve bütçe tercihi, H7 çizelgeleme ve rota sahipliği, H10 rehberin plan değişince silinmesi |

## Öğrencinin kendi geliştireceği bölümler

> Sözlü sınavda bunları kendi cümlelerinle anlatabilmelisin.

- **Modülün çekirdek mantığını kendin yazmak:** `budgetOptimizer.js`'te verim formülünü değiştir (ör. `tasarruf / (1 + 2 × kayıp)`) veya 4 km değiştirme yarıçapını tempoya bağla. Aynı rotada öncesi/sonrası önerileri karşılaştırıp iki cümleyle yaz.
- **İş kurallarını ve doğrulamayı kendin uygulamak:** Gerçek giriş ücreti sütunu ekle (`009_poi_entry_fee.sql`, `pois.entry_fee`), `costModel.entryFee` önce onu kullansın; POI formuna alan ve bir birim testi ekle. Ayrıntı: modül belgesinin son bölümü.

## Sözlü sınav hazırlığı

**1) Bütçeyi plana nasıl kattın?**
Plan üretimini (H7) değiştirmedim; bütçe **kayıtlı plan üzerinde** çalışan ayrı bir modül. Plan önce ilgi ve zaman kısıtlarına göre üretiliyor, sonra her durak için fiyat seviyesinden giriş ücreti, toplu taşıma bacakları için biniş ücreti, her gün için bütçe tercihine göre bir öğle yemeği hesaplanıyor ve kişi sayısıyla çarpılıyor. Toplam, rotaya kaydedilen sınırla karşılaştırılıyor. Zaten profildeki bütçe tercihi (H6) puanlamada pahalı yerleri −30 puanla cezalandırıyordu; bu hafta buna somut TL hesabı ve sınır eklendi. Ayrı modül olmasının artısı: plan algoritması karmaşıklaşmadı, bütçe istendiğinde açıklanabilir öneri olarak devreye giriyor.

**2) Bütçe aşımını nasıl ele aldın?**
Aşım olunca planı kendiliğinden değiştirmiyorum; **öneri** üretiyorum ve kararı kullanıcıya bırakıyorum. Açgözlü yöntemle her adımda en verimli hamleyi seçiyorum: verim = tasarruf / (1 + ilgi puanı kaybı). Aynı türden daha ucuz ve yakın bir yerle değiştirmek genelde puan kaybettirmediği için önce o geliyor; yoksa en az puan kaybettiren ücretli durak çıkarılıyor. Her değişiklikte gün yeniden çizelgeleniyor, yani yeni plan da pencereye ve km sınırına uyuyor. Sınır 6 adımda bile tutturulamıyorsa bunu açıkça söylüyorum (örnekte 4.000 TL'ye 2 kişiyle inilemiyor). Kullanıcı istemediği öneriyi "kalsın" diyerek eleyebiliyor. Uygularken istemciden plan almıyorum; sunucu aynı girdiyle yeniden hesaplıyor, istemcinin gördüğü öneriler tutmazsa 409 dönüyorum.

**3) Bu modülün verisini nasıl modelledin?**
Veritabanına yalnızca **kullanıcının girdisi** eklendi: `trips.budget_limit` (NULL = sınır yok, 1–10 milyon) ve `trips.travelers` (1–20), ikisi de `CHECK` kısıtlı. Bütçe rotaya ait (1-1) olduğu için ayrı tablo yerine `trips` sütunu yaptım. **Maliyeti saklamadım** çünkü türetilmiş veri: plandan, POI fiyat seviyesinden ve varsayımlardan hesaplanıyor; saklasaydım plan veya fiyat değişince bayat kalırdı (normalizasyon: türetilmiş veriyi tekrar etme). Varsayımlar (bilet ücreti, yemek, seviye→TL) kodda tek nesnede ve sürümlü; yanıtta sürüm dönüyor. Planın durakları artık fiyat seviyesi ve semtle birlikte okunuyor (JOIN ile, POI tablosundan; kopyalanmadan).

**4) Bu modülde hangi iş kuralını neden koydun?**
- **B6 (sunucuda yeniden hesapla):** istemci "şu planı kaydet" diyebilseydi pasif bir POI'yi veya pencere dışı saati kaydedebilirdi; H7'deki R9 ile aynı ilke.
- **B5 (aynı tür, ≤ 4 km, plana sığan):** "ucuz" tek başına yetmez; Tarih ilgisi 5 olan birine müze yerine alışveriş önermek bütçeyi düzeltir ama gezinin anlamını bozar. 4 km, günün bölgesinden kopmamak için (H7'deki çapa mantığı).
- **Günün tek durağı çıkarılmaz:** bütçe için günü boşaltmak gezi değil.
- **Bilinmeyen fiyat seviyesi en pahalı:** bütçe hesabında iyimser hata (az göstermek) kullanıcıyı yolda zor durumda bırakır, kötümser hata bırakmaz.
- **B7 (gizlilik):** bütçe kişisel bilgi; paylaşım sayfasında yok.
- Açgözlü yöntemin bilinen sınırı: en iyi kombinasyonu her zaman bulmaz (iki küçük değişiklik bir büyük çıkarmadan daha az puan kaybettirebilir). Kabul ettim çünkü adımlar açıklanabilir ve tek tek uygulanabilir.

**5) Bu modülü diğer modüllerle nasıl entegre ettin?**
- **İlgi profili (H6):** ilgi puanları "puan kaybı"nı, bütçe tercihi yemek tutarını belirliyor; hesapta **rota sahibinin** profili kullanılıyor (yönetici bakınca kendi profili değil).
- **Rota planlayıcı (H7):** değiştirme/çıkarma sonrası gün, planlayıcının `schedule` fonksiyonuyla yeniden çizelgeleniyor; yol süresi, öğle arası, yürüme/toplu taşıma ayrımı aynı kurallarla. Sahiplik ve paylaşım `tripService` üzerinden.
- **Harita (H9):** plan değişince rota sayfası yeniden yükleniyor, gerçek yol yeni duraklar için isteniyor.
- **Yapay zekâ (H10):** plan değişince eski rehber `tripRepository.update` içinde siliniyor (Y8) çünkü artık olmayan bir durağı anlatıyor olurdu.
- **Katalog (H6):** değiştirme adayları yalnızca aktif POI'lerden; pasifleştirilen bir yer öneri olamaz.

## Teorik kavramlar (kısa)

- **Veri modeli:** Saklanan (kullanıcı girdisi: sınır, kişi) ile türetilen (maliyet) verinin ayrılması; türetilmiş veriyi saklamak tutarsızlık riski doğurur.
- **İş kuralı/doğrulama:** Kurallar servis katmanında (anlaşılır 400 mesajı) **ve** veritabanında (`CHECK`, son savunma hattı) uygulanıyor; durum kodları anlamlı: 400 geçersiz girdi, 403 başkasının rotası, 409 bayat öneri.
- **Modülerlik:** Maliyet modeli, optimizasyon ve girdi doğrulama saf fonksiyonlar (DB/HTTP bilmez, tek başına test edilir); servis yalnızca birleştirir. Planlayıcının `schedule` fonksiyonu kopyalanmadan yeniden kullanıldı.

## Sık yapılan hatalar ve alınan önlem

| Hata | Önlem |
|---|---|
| Doğrulamayı atlamak | `budgetInput.js` (tam sayı, aralık, tür; `true`/`"abc"`/`12.5` reddedilir) + DB `CHECK`; uygulamada istemcinin planına güvenilmez |
| Erişim/sahiplik kontrolünü unutmak | Üç uç da `getTrip` üzerinden (sahibi veya yönetici); paylaşım yanıtından bütçe alanları çıkarıldı; testle doğrulandı |
| İlişkili kayıtları yönetmemek | Uygulama tek transaction'da günleri yeniler; plan değişince rehber silinir; maliyet saklanmadığı için POI fiyatı değişince bayat kalmaz; pasif POI öneri olamaz |
