# Hafta 14 · Dokümantasyon, Arayüz İyileştirme ve Dağıtım Hazırlığı

**Amaç:** Teknik dokümantasyonu tamamlamak, kullanılabilirliği iyileştirmek ve dağıtıma hazırlanmak.
**Sürüm:** `0.14.0`

## Yapılanlar

- [x] **README ve kurulum yönergesi:** README baştan düzenlendi: özellikler tablosu (her biri modül belgesine bağlı), hızlı başlangıç (klonla → `check:env` → `db:setup` → çalıştır), komutlar, belge dizini, klasör yapısı
- [x] **Teknik dokümantasyon:** [API başvuru belgesi](../../api.md) (tüm uçlar, durum kodları, hız sınırları, `curl` örnekleri), [mimari](../../mimari.md)'ye modül haritası ve bütçe uygulama akışı, [belge dizini](../../README.md), [güvenlik notu](../../guvenlik-notu.md)'na H12–H14
- [x] **Arayüz/kullanılabilirlik:** "İçeriğe geç", görünür klavye odağı, sayfa başlıkları ve sayfa değişince odak, gün sekmelerinde ok tuşları (WAI-ARIA), kontrast AA'ya çekildi, mobil menü ve dokunmatik hedefler, hareket azaltma — [kullanilabilirlik.md](../../kullanilabilirlik.md)
- [x] **Ortam değişkenleri ve dağıtım:** `checkEnv` (başlangıçta ve `npm run check:env`), `npm run check:secrets`, `render.yaml`, `.nvmrc`, `vite.config.js`'te `VITE_` gizli anahtar denetimi, [dağıtım belgesi](../../dagitim.md) (tablo, kurulum, kontrol listesi, sorun giderme, geri alma)

## Teslim edilen çıktılar

| Çıktı | Yer |
|---|---|
| Tamamlanmış README | [README.md](../../../README.md) |
| Teknik dokümantasyon | `docs/api.md`, `docs/dagitim.md`, `docs/kullanilabilirlik.md`, `docs/README.md`, güncel `docs/mimari.md`, `docs/guvenlik-notu.md` |
| Güncellenmiş arayüz | `App.jsx` (içeriğe geç, başlık, odak), `TripView.jsx` (sekme deseni), `NavBar.jsx`, `styles.css` |
| Dağıtım hazırlığı | `render.yaml`, `.nvmrc`, `backend/src/config/envCheck.js`, `secretScan.js`, `scripts/check-env.js`, `check-secrets.js`, `frontend/vite.config.js` |
| Testler | `backend/tests/birim/dagitim.test.js` (8 test) |

## Test sonuçları

| Test | Sonuç |
|---|---|
| `npm test` — toplam 104 birim testi (8'i bu hafta) | **104/104 geçti** |
| `checkEnv`: doğru yayın ayarı temiz; eksik `JWT_SECRET`/`CORS_ORIGIN` yayında hata, geliştirmede uyarı; 8 biçim hatası yakalanıyor; çıktıda değer yok | ✔ |
| `scanText`: Groq, OpenAI, parolalı Neon adresi, özel anahtar, GitHub token bulunuyor; belge örnekleri (`kullanici:parola@`, `<şifre>`, `${PASS}`, boş değer) yanlış alarm vermiyor; `.env` riskli, `.env.example` değil | ✔ |
| `npm run check:secrets` depoda | ✔ 157 dosya, bulgu yok. (Tarayıcı ilk çalıştırmada kendi test dosyasındaki örnek adresi yakaladı; örnek yer tutucuyla değiştirildi) |
| Gün sekmeleri klavyeyle (tarayıcı otomasyonu): → 2. gün seçili, End → son gün, sonda → başa sarıyor; ilk Tab "İçeriğe geç"; sayfa başlığı "Gezi özeti · Gezi Planlayıcı" | ✔ |
| Kontrast (WCAG formülü): gri 5.77:1, rozet turuncusu ~6.4:1, bütçe durum metinleri 6.4–7.3:1 | ✔ (AA ≥ 4.5) |
| Masaüstü (1280 px) ve telefon (390 px) ekran görüntüleri; konsolda hata yok | ✔ |
| Entegrasyon testleri (Hafta 13, 21 test) bu haftanın değişiklikleriyle | ✔ değişiklik yalnızca belge, arayüz ve başlangıç kontrolü |

## Gösterilecek ilerleme: dokümantasyondan yola çıkarak kurulum ve kullanım

1. README'yi açıp "Hızlı başlangıç"ı adım adım izle: klonla → `cp .env.example .env` → `npm install` → **`npm run check:env`** (eksikler listelenir, değerler yazılmaz) → `npm run db:setup` → `npm run dev`.
2. `NODE_ENV=production npm run check:env` → yayında neyin zorunlu olduğu ve neden hata verdiği.
3. `npm run check:secrets` → "gizli anahtar bulunmadı". Bir dosyaya sahte `gsk_...` yazıp `git add` → kırmızı; geri al.
4. Arayüzde yalnızca klavye: Tab → "İçeriğe geç" → rota sayfasında gün sekmeleri ←/→.
5. [dagitim.md](../../dagitim.md)'deki kontrol listesiyle Render/Vercel yayını; `/api/health` ve sürüm rozeti.

## Haftalık kontrol kriterleri

| Kriter | Durum |
|---|---|
| README ile proje kurulabiliyor | ✔ Hızlı başlangıç + `check:env` ile eksik ayar hemen görünüyor; dağıtım belgesi adım adım |
| Dokümantasyon güncel | ✔ Tüm uçlar `api.md`'de, ortam değişkeni tablosu koddaki tek kaynakla (`ENV_VARS`) aynı, CHANGELOG'daki eksik başlıklar düzeltildi |
| Gizli anahtar depoda yok | ✔ `check:secrets` temiz; `.gitignore`, `VITE_` denetimi, `render.yaml`'da `sync: false` |

## Öğrencinin kendi geliştireceği bölümler

> Sözlü sınavda bunları kendi cümlelerinle anlatabilmelisin.

- **Mimari ve modül açıklamalarını kendin yazmak:** `docs/mimari.md`'deki modül haritasını kendi cümlelerinle bir paragrafta anlat: hangi modül hangisine bağlı, neden çekirdekler saf fonksiyon.
- **Kurulum adımlarını temiz ortamda doğrulamak:** Projeyi başka bir klasöre (veya bir arkadaşının bilgisayarına) sıfırdan klonla, yalnızca README'yi izleyerek çalıştır; takıldığın her yeri README'ye ekle ve bunu rapora yaz.

## Sözlü sınav hazırlığı

**1) README'de hangi bölümler olmalı?**
Okuyucunun sırasıyla sorduğu sorulara cevap: **Ne bu?** (bir cümle, problem, hedef kullanıcı), **Ne yapıyor?** (özellik tablosu), **Neyle yapılmış?** (teknolojiler), **Nasıl çalıştırırım?** (gereksinimler + kopyala-yapıştır komutlar + demo hesaplar), **Nasıl test ederim?** (komutlar), **Nasıl yayınlarım?** (özet + ayrıntılı belgeye bağlantı), **Nerede ne var?** (klasör yapısı, belge dizini), ve projeye özgü olarak haftalık ilerleme. README kısa tutulup ayrıntı ayrı belgelere taşındı (API tablosu README'de değil `api.md`'de); aksi hâlde README kimsenin okumadığı uzun bir sayfaya dönüşür.

**2) Ortam değişkenlerini neden kullanıyorsun?**
İki neden: (a) **Gizlilik:** veritabanı parolası, JWT anahtarı, Groq ve harita anahtarları koda yazılsa GitHub'a giderdi; depo herkese açık. (b) **Ortama göre farklı ayar:** aynı kod yerelde `localhost` veritabanı ve `CORS_ORIGIN=http://localhost:5173` ile, yayında Neon ve Vercel adresiyle çalışıyor; kod değişmeden. Bu hafta ekledikleri: değişkenleri **tek tabloda** tanımladım (`ENV_VARS`), sunucu başlarken doğrulanıyor (yayında eksik/hatalı ayarla başlamıyor), `npm run check:env` değerleri yazdırmadan durumu gösteriyor. Frontend'de dikkat: `VITE_` değişkenleri tarayıcıya gömülür, yani gizli **değildir**; bu yüzden anahtar oraya konursa derleme duruyor.

**3) Projeyi başka biri nasıl çalıştırır?**
README → Hızlı başlangıç: Node 20+ kur, depoyu klonla, `backend`'de `.env.example`'ı `.env`'e kopyala, Neon'dan aldığı adresi `DATABASE_URL`'e yaz, `npm install`, `npm run check:env` (eksik ne varsa söyler), `npm run db:setup` (tabloları kurar ve sentetik veriyi yükler), `npm run dev`; ikinci terminalde `frontend` için aynısı. Demo hesaplar README'de. Veritabanı olmadan da açılır (katalog örnek veriyle). Testler için `npm test` hiçbir şey istemiyor. Yayın için `dagitim.md`: Neon → Render (`render.yaml` ile) → Vercel ve kontrol listesi.

**4) Hangi kullanılabilirlik iyileştirmelerini yaptın?**
En önemlisi **klavye ile kullanım**: önceden odak halkası hiç yoktu, Tab'a basınca nerede olduğunuz görünmüyordu; şimdi her öğede görünür. Tek sayfalı uygulamada sayfa değişince odak menüde kalıyordu; şimdi sayfa başlığı değişiyor ve odak içeriğe taşınıyor, "İçeriğe geç" ile menü atlanıyor. Gün sekmeleri ok tuşlarıyla geziliyor (WAI-ARIA sekme deseni). **Kontrast**: gri metin 4.54:1 ile sınırdaydı, rozetlerdeki turuncu 4.47:1 ile AA'nın altındaydı; ölçüp düzelttim. **Mobil**: menü kayıyor, düğmeler parmakla basılacak boyutta. Ayrıca renk tek bilgi taşıyıcısı değil (bütçe durumu yazıyla da söyleniyor) ve harita bilgisinin metin karşılığı var.

**5) Dağıtımda karşılaşabileceğin bir sorun nedir?**
Örnek: **CORS hatası.** Vercel'deki site Render'daki API'yi çağırırken tarayıcı isteği engeller, kullanıcı "Sunucuya ulaşılamadı" görür. Neden genelde `CORS_ORIGIN`'in Vercel adresiyle birebir aynı olmaması (sonda `/`, `http` yerine `https`, önizleme adresi). Önlem: uygulama sondaki `/`'ı yok sayıyor, `checkEnv` yol içeren veya geçersiz adresi hata olarak gösteriyor, `dagitim.md`'de sorun giderme tablosu var. Diğerleri: Render'ın 15 dk sonra uyuması (ilk istek ~1 dk; sunumdan önce aç), migration'ı Neon'a uygulamayı unutmak (`relation does not exist`; kontrol listesinde ilk adım), Vercel ile Render'ın farklı sürümde kalması (üst çubuktaki sürüm rozeti turuncu olur).

## Teorik kavramlar (kısa)

- **Teknik dokümantasyon:** Okuyucuya göre katmanlı: README (herkes), kurulum/dağıtım (kuran), mimari/API/veri modeli (geliştirici), test raporu (değerlendiren). Kodla aynı depoda ve aynı commit'te güncellenir.
- **Ortam değişkeni / gizli yönetimi:** Yapılandırma koddan ayrı (12-factor); gizliler depoda ve tarayıcıda değil, barındırma panelinde; başlangıçta doğrulama; sızarsa iptal + yenileme.
- **Dağıtım:** Derleme, ortam ayarı, veritabanı migration'ı, sağlık kontrolü, sürüm etiketi, geri alma planı.
- **Erişilebilirlik:** Herkesin kullanabilmesi: klavye, ekran okuyucu, kontrast, renk körlüğü, dokunmatik, hareket hassasiyeti (WCAG 2.1 AA).

## Sık yapılan hatalar ve alınan önlem

| Hata | Önlem |
|---|---|
| Eksik/eski README | Baştan düzenlendi; sürüm, test sayıları ve komutlar güncel; ayrıntı ayrı belgelerde, README'den bağlantılı |
| Gizli anahtarı depoya koymak | `check:secrets` (testli), `.gitignore`, `VITE_` denetimi, `render.yaml`'da `sync: false`, sızma durumunda ne yapılacağı belgede |
| Dokümantasyonu son güne bırakmak | Her hafta modül belgesi ve rapor yazıldı; bu hafta yalnızca toparlandı ve eksikler (API belgesi, dağıtım, CHANGELOG başlıkları) tamamlandı |
