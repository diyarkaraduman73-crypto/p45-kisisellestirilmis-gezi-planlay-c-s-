# Hafta 15 · Final Entegrasyon ve Savunma Hazırlığı

**Amaç:** Tüm sistemi son sürümde bütünleştirmek, uçtan uca doğrulamak ve final savunmasına hazırlanmak.
**Sürüm:** `v1.0.0` (etiketli) · [Final raporu](../../final-rapor.md) · [Mimari kararlar](../../mimari-kararlar.md) · [Sunum](../../sunum.md) · [Demo](../../demo-senaryosu.md)

## Yapılanlar

- [x] **Tüm modüllerin son entegrasyonu:** hafta 11–14 dalları sırayla birleştirildi; sürüm `1.0.0`, `v1.0.0` etiketi
- [x] **Uçtan uca senaryo doğrulama:** depo **sıfırdan klonlanıp** boş veritabanına kuruldu ve tüm testler çalıştırıldı (aşağıda)
- [x] **Son sürüm etiketleme:** anlamsal sürümleme; CHANGELOG'da 0.8.0 → 1.0.0 tüm sürümler
- [x] **Savunma demosu ve sunum hazırlığı:** 10 adımlı final demo (süreli, yedekli), 12 slaytlık sunum taslağı ve prova listesi, mimari kararlar (15 karar, artı/eksi), final raporu
- [x] **Son hafta kuralı:** yeni özellik eklenmedi; yalnızca sürüm, belge ve doğrulama

## Teslim edilen çıktılar

| Çıktı | Yer |
|---|---|
| Final sürüm (etiketli) | `main` + `v1.0.0` etiketi (`git checkout v1.0.0`) |
| Final teknik dokümantasyon | [final-rapor.md](../../final-rapor.md), [mimari-kararlar.md](../../mimari-kararlar.md), [belge dizini](../../README.md) (mimari, veri modeli, API, güvenlik, dağıtım, kullanılabilirlik, test raporu, 6 modül belgesi) |
| Sunum ve demo | [sunum.md](../../sunum.md), [demo-senaryosu.md](../../demo-senaryosu.md) |

## Final doğrulama: temiz kurulum

"Başkası bu projeyi alıp çalıştırabilir mi?" sorusunu README'ye göre sıfırdan denedim:

| Adım | Sonuç |
|---|---|
| `git clone` (hafta-15 dalı) → yeni klasör | ✔ |
| Boş PostgreSQL 16 veritabanı, `.env`: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` | ✔ |
| `npm run check:env` | ✔ "Hata yok" |
| `npm run db:setup` | ✔ 8 migration (001–008) + seed: 1 şehir, 7 ilgi alanı, 9 etiket, 22 POI, 13 kullanıcı, 12 rota |
| Kurulan şema `db/schema.sql` ile karşılaştırıldı | ✔ birebir aynı |
| `npm test` | ✔ **104/104** |
| Sunucu → `/api/health` | ✔ `"version":"1.0.0"`, `"database":"postgres"` |
| `npm run test:entegrasyon` (uçtan uca 14 adım + sınır durumları 7) | ✔ **21/21** |
| `npm run check:secrets` | ✔ 167 dosya, gizli anahtar yok |
| Arayüz derlemesi ve ekran kontrolü (rota, bütçe, özet; masaüstü ve telefon) | ✔ konsolda hata yok |

> Not: Bu doğrulama ortamında paket deposuna erişim olmadığı için `express`/`pg`/`cors`/`dotenv` yerine aynı arayüzü sağlayan küçük bir yerel katman kullanıldı; uygulama kodu, SQL ve PostgreSQL gerçektir. Gerçek paketlerle (`npm install`) kendi bilgisayarımda ve yayında (Render/Vercel): \_\_

## Gösterilecek ilerleme: sistem uçtan uca, çalışır hâlde

[Demo senaryosu](../../demo-senaryosu.md): Keşfet (Türkçe arama) → giriş → profil → plan üret/kaydet → gerçek yol + klavyeyle gün sekmeleri → yapay zekâ rehberi → bütçe aşımı ve öneri uygulama → gezi özeti, takvime aktarma, PDF → gizli pencerede paylaşım → canlı entegrasyon testi. Toplam ~9 dk, her adımın yedeği yazılı.

## Haftalık kontrol kriterleri

| Kriter | Durum |
|---|---|
| Tüm modüller entegre ve çalışıyor | ✔ Uçtan uca test her modülü sırayla geçiyor (profil → rota → harita → rehber → bütçe → özet → paylaşım → silme) |
| Dokümantasyon tam | ✔ Belge dizini; her modülün belgesi; API, dağıtım, test, final raporu |
| Öğrenci sistemin tamamını açıklayabiliyor | Sözlü sınav hazırlığı aşağıda; sunum provası listesi `sunum.md`'de |

## Öğrencinin kendi geliştireceği bölümler

> Sözlü sınavda bunları kendi cümlelerinle anlatabilmelisin.

- **Tüm sistemi uçtan uca kendin anlatmak:** Demo senaryosunu notsuz, saat tutarak iki kez prova et; her adımda "hangi dosya, hangi kural" sorusuna cevap verebildiğini kontrol et.
- **Sunum ve demoyu kendin hazırlamak:** `sunum.md` taslağından kendi slaytlarını hazırla; 11. slayttaki "yeniden yapsam" maddelerini kendi deneyiminle değiştir.

## Sözlü sınav hazırlığı

**1) Sistemin tamamını uçtan uca anlat.**
Kullanıcı kayıt olur (parola scrypt ile özetlenir, JWT + sunucu oturumu). Profilinde ilgi düzeylerini, bütçe tercihini ve temposunu seçer. Planla ekranında gün sayısı, saat penceresi, başlangıç noktası ve "mutlaka/istemiyorum" yerleri verir; backend ilgi alanlarındaki aktif POI'leri profile göre puanlar, planlayıcı her gün için bir bölge (çapa) seçip açgözlü olarak durak ekler, 2-opt ile sırayı kısaltır ve saatleri yol süresi ve öğle arasıyla hesaplar. Kaydet denince plan sunucuda aynı parametrelerle **yeniden** üretilip tek transaction'da yazılır. Rota sayfasında harita yolu backend üzerinden openrouteservice'ten gelir (yoksa düz çizgi). Rehber düğmesi planı Groq modeline anlatma görevi olarak gönderir; çıktı 8 kuralla doğrulanır, geçmezse şablon. Bütçe kartı maliyeti hesaplar, sınır aşılınca değiştir/çıkar önerir; uygulayınca sunucu yeniden hesaplar ve günleri yeniden çizelgeler. Gezi özeti planı toplulaştırır, takvim/Excel/PDF'e aktarır. Paylaşım bağlantısı kişisel bilgileri gizleyerek salt okunur gösterir. Hepsi React (Vercel) → REST API (Render) → PostgreSQL (Neon).

**2) Mimari kararlarını artı/eksileriyle değerlendir.**
Üç örnek ([tamamı](../../mimari-kararlar.md)): (a) **Katmanlı mimari + saf çekirdekler:** artısı test edilebilirlik (104 birim testi 1 saniyede, çekirdekler %100 kapsam) ve her dosyanın tek işi olması; eksisi küçük bir değişiklik için birkaç dosyaya dokunmak. (b) **Planlayıcıda açgözlü + 2-opt:** hızlı, açıklanabilir ve deterministik (önizleme = kayıt); ama en iyi rotayı garanti etmiyor — gezi planı için "iyi ve açıklanabilir" "en iyi ama kara kutu"dan değerli. (c) **Ücretsiz barındırma:** maliyet sıfır ve otomatik yayın; bedeli Render'ın uyuması ve tek örnek olması (bellek içi hız sınırı ölçeklenmez). Yanlış bulduğum bir karar: hash yönlendirici — basit ama URL'ler paylaşımda çirkin; bugün React Router + Vercel yönlendirme kuralı seçerdim.

**3) Yapay zekâyı nerede, neden kullandın?**
**Uygulamada tek bir yerde:** kişisel gezi rehberi (H10). Neden orada: planı anlatmak, mekânları ilgi alanına göre bağlamak ve "bunu da sevebilirsin" demek dil gerektiren bir iş; kurallarla yazmak her mekân için elle metin demek. Neden başka yerde değil: plan, maliyet, yetki ve doğrulama **kesin** olmalı; yapay zekâ her seferinde farklı ve bazen yanlış sonuç verir. Bu yüzden model planı değiştiremiyor, yalnızca verdiğim kimliklerden seçebiliyor, çıktı doğrulanıyor ve kayıt altında. **Geliştirmede** her hafta tasarım seçenekleri, kod/test/belge taslağı için kullandım; her katkı haftalık günlükte istem, benim değişikliğim/doğrulamam ve "açıklayabilir miyim" beyanıyla kayıtlı. Örnek doğrulamalarım: H1 hatasının kök nedenini `node` ve `psql` ile kendim karşılaştırdım; bütçe testlerinde kuralları kasıtlı kapatıp testin kırmızıya döndüğünü gördüm.

**4) Projeyi nasıl ölçeklendirirdin?**
Darboğaza göre sırayla: (1) **Veritabanı:** okumalar indeksli; ilk adım katalog ve paylaşılan rotalar için önbellek (değişince geçersiz kılınan), sonra Neon'un okuma kopyası. (2) **API:** kodu durumsuz; bellek içi hız sınırı ve yol önbelleğini **Redis**'e taşıyıp birden fazla örnek çalıştırırım (bugün tek örnek olduğu için bellekte). (3) **Harici servisler:** kota en dar nokta; yol önbelleği zaten 24 saat, rehber üretimini kuyruğa alıp (ör. BullMQ) kullanıcıya "hazır olunca" bildirmek. (4) **Planlayıcı:** n küçük olduğu için ms düzeyinde; şehir başına binlerce POI olursa adayları önce bölgeye göre filtreleyip (mevcut kutu sorgusu) sonra planlarım. (5) **Veri:** çok şehir için katalog içe aktarma. Ölçmeden ölçeklemem: önce `/api/health`'e süre metrikleri ve yavaş sorgu kaydı eklerim.

**5) Yeniden yapsan neyi farklı yapardın?**
(a) **Testleri ve hata senaryolarını en baştan:** H13'te bulduğum 6 hatanın çoğu ilk haftalarda yazılmış girdi doğrulamasındaydı; sınır durumu testleri H5'te olsaydı hiç oluşmazlardı. (b) **Veri modeline açılış saatlerini ve gerçek ücreti ilk gün koymak:** planlayıcı ve bütçe şimdi tahminle çalışıyor; sonradan eklemek iki modülü de değiştirir. (c) **TypeScript:** servisler arası veri biçimleri (plan, özet, bütçe yanıtı) büyüdükçe tür hataları testle yakalandı; derleme zamanında yakalanabilirdi. (d) **Arayüz testlerini otomatik (Playwright) yapmak** ve erişilebilirliği H14'e bırakmamak. (e) Hash yönlendirici yerine gerçek yönlendirici.

## Teorik kavramlar (kısa)

- **Sistem entegrasyonu:** Ayrı geliştirilen modüllerin birlikte, tutarlı veriyle çalışması; arayüzler (API sözleşmesi), ortak kurallar (sahiplik, gizlilik) ve uçtan uca testle doğrulanır.
- **Sürüm yönetimi:** Anlamsal sürümleme (MAJOR.MINOR.PATCH), değişiklik günlüğü, etiket (`v1.0.0`), haftalık dallar, geri alınabilirlik.
- **Teknik savunma:** Kararların gerekçesini, alternatiflerini ve bedelini; sistemin sınırlarını ve yapay zekâ katkısını kanıtla (test, kayıt, belge) anlatmak.

## Sık yapılan hatalar ve alınan önlem

| Hata | Önlem |
|---|---|
| Son gün büyük değişiklik yapmak | Bu hafta özellik eklenmedi; yalnızca sürüm, belge, doğrulama. Sunum prova listesinde "sunumdan önceki gün yeni özellik yok" maddesi |
| Demoyu prova etmemek | Süreli demo senaryosu, her adıma yedek, temiz kurulum doğrulaması; prova listesi `sunum.md`'de |
| AI katkısını açıklayamamak | Her hafta günlük (istem, değişiklik, doğrulama); uygulama içi `ai_logs`; final raporunda iki rol ve "kesin iş kuralda, dil işi yapay zekâda" ilkesi |
