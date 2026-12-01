# Hafta 12 · Raporlama/Bildirim: Gezi Özeti

**Amaç:** Gezi planı özetini ve haritayı sunan modülü geliştirmek.
**Modül:** Gezi Özeti — ayrıntılı açıklama, metrikler, dışa aktarma kuralları: [docs/moduller/gezi-ozeti.md](../../moduller/gezi-ozeti.md) · **Sürüm:** `0.12.0`

## Yapılanlar

- [x] **Plan özeti:** durak, planlı gün, yol (yürüyüş / toplu taşıma), gezme ve yolculuk süresi, toplu taşıma binişi, tahmini maliyet (H11); gün gün tablo; ilgi alanı ve semt dağılımı; öne çıkanlar
- [x] **Harita görünümü:** tüm günler tek haritada, gün renkli lejant
- [x] **Dışa aktarma:** Excel (CSV), takvim (.ics) + her durak için hatırlatma bildirimi, JSON, yazdır/PDF
- [x] **Veri kalitesi:** pasif durak, boş gün, saatsiz durak, eksik yol bilgisi, tarihsiz rota → uyarı
- [x] **Paylaşım:** paylaşılan rotanın herkese açık özeti ve takvim dosyası (maliyet/bütçe/başlangıç noktası yok)
- [x] Güvenlik: CSV formül enjeksiyonu koruması, güvenli dosya adı, token URL'de değil, `Cache-Control: no-store`, dakikada 20 indirme

## Teslim edilen çıktılar

| Çıktı | Yer |
|---|---|
| Çalışan rapor/pano | `#/rota/:id/ozet`, `#/paylasim/:kod/ozet` (`TripSummaryPage.jsx`); `GET /api/trips/:id/summary`, `/api/trips/shared/:code/summary` |
| Bildirimler | `.ics` takvim dosyasında `VALARM` (0/15/30/60 dk önce) |
| Dışa aktarma | `GET /api/trips/:id/export?format=csv|ics|json`, paylaşım için `/api/trips/shared/:code/export` |
| Kod | `backend/src/services/summary/` (`tripSummary.js`, `exporters.js`), `summaryService.js` |
| Testler | `backend/tests/birim/ozet.test.js` (17 test), entegrasyon testine 9e adımı |

## Test sonuçları

| Test | Sonuç |
|---|---|
| `npm test` — toplam 78 birim testi (17'si bu hafta) | **78/78 geçti** |
| Toplamlar tutarlı: günler = genel toplam; yürüyüş + toplu taşıma = toplam yol; ilgi dağılımı = durak sayısı | ✔ |
| Tarihler: ay/yıl geçişi, artık yıl, haftanın günü; saat dilimi kayması yok | ✔ |
| Maliyet H11 ile aynı; paylaşımda yok | ✔ |
| Pasif durak, boş gün, saatsiz durak, tarihsiz rota uyarı veriyor; boş rota çökmüyor | ✔ |
| CSV: BOM, `;`, ondalık virgül; `=HYPERLINK`, `+90…`, `@SUM`, `-2+3` etkisizleştiriliyor; maliyet sütunu yalnızca sahibine | ✔ |
| Takvim: her durak bir etkinlik, CRLF, `Europe/Istanbul`, her etkinlikte hatırlatma; 0 dk'da alarm yok; UID'ler benzersiz | ✔ |
| Takvim satır katlama: hiçbir satır 75 bayttan uzun değil, Türkçe harf bölünmüyor, açınca metin aynı | ✔ |
| Takvim: tarih yoksa veya saatsiz durak varsa 400 | ✔ |
| Biçim/hatırlatma doğrulaması, dosya adı temizliği (`../../etc/passwd` → `etc-passwd`) | ✔ |
| Servis katmanı gerçek veritabanıyla (seed): sahibi maliyetli özet, başkası 403, `pdf` 400, paylaşım JSON'unda `budget_limit`/`user_id`/`start_lat` yok, elle oluşturulan saatsiz rotada üç uyarı ve takvim 400 | ✔ |
| Arayüz ekran görüntüsüyle kontrol edildi (kartlar, lejant, tablo, çubuklar, dışa aktar kutusu); konsolda hata yok | ✔ |
| CSV dosyası Python `csv` modülüyle `;` ayırıcıyla okunuyor, Türkçe başlıklar doğru | ✔ |
| `npm run test:entegrasyon` (adım 9e, gerçek HTTP) | Kendi bilgisayarımda çalıştırıp sonucu yazacağım: \_\_ |

## Gösterilecek ilerleme: Gezi Özeti örnek veriyle

1. `kullanici01@example.com` ile gir → **Rotalarım** → bir rota → sağ üstte **📋 Gezi özeti**.
2. Kartlar: durak, planlı gün, toplam yol (altında yürüyüş/toplu taşıma), gezme süresi, biniş, tahmini maliyet.
3. Harita: tüm günler renkli; lejant. **Gün gün** tablo: tarih + haftanın günü, duraklar, saat aralığı, km, süre, maliyet.
4. **Dışa aktar → Excel (CSV)** → dosyayı Excel'de aç (Türkçe harfler doğru, sütunlar ayrık).
5. **Takvime ekle (.ics)**, hatırlatma "15 dk önce" → Google Takvim/telefona içe aktar: her durak etkinlik, bildirim ayarlı.
6. **Yazdır / PDF** → menüler ve düğmeler gizli, tek sayfa rapor.
7. **Eksik veri durumu:** başlangıç tarihi olmayan bir rota → sarı uyarı kutusu ve "Takvime ekle" pasif, nedeni altında yazıyor.
8. Paylaşım bağlantısı → **Gezi özeti ve takvim**: maliyet kartı yok.

## Haftalık kontrol kriterleri

| Kriter | Durum |
|---|---|
| Hesaplar doğru | ✔ Tutarlılık testleri + entegrasyon testinde kayıtlı planla karşılaştırma |
| Görseller okunaklı | ✔ Metin değerli çubuklar, lejant, başlıklı tablo, yazdırma görünümü |
| (Varsa) bildirim/dışa aktarma çalışıyor | ✔ CSV, takvim (hatırlatmalı), JSON, PDF |

## Öğrencinin kendi geliştireceği bölümler

> Sözlü sınavda bunları kendi cümlelerinle anlatabilmelisin.

- **Metrik/hesap mantığını kendin yazmak:** "günlük yürüme yükü" metriği ve 8 km üstü uyarısı (`tripSummary.js` + birim testi).
- **Görselleştirme/bildirimi kurmak:** gün başına gezme/yolculuk/boş zaman yığılmış çubuğu; ya da takvimde günün ilk durağı için ayrıca "akşam önceden" (ör. 12 saat) hatırlatma seçeneği.

## Sözlü sınav hazırlığı

**1) Özeti nasıl sundun?**
Üç katmanda: önce **sayı kartları** (kaç durak, kaç km, ne kadar süre, ne kadar para) bir bakışta; sonra **tüm günler tek haritada** ve **gün gün tablo** (tarih, haftanın günü, duraklar sırasıyla, saat aralığı, yol, maliyet); en altta dağılımlar ve öne çıkanlar. Eksik veri varsa en üstte sarı uyarı kutusu. Hesap sunucuda saf bir fonksiyonda (`summarizeTrip`), arayüz yalnızca gösteriyor; böylece aynı özet hem sayfada hem JSON dışa aktarımında aynı.

**2) Planı nasıl paylaştırdın?**
Dört yol: (a) H7'deki **paylaşım bağlantısı**, artık "Gezi özeti ve takvim" sayfasıyla; (b) **takvim dosyası (.ics)**: her durak bir etkinlik, konum ve koordinatlı, seçilen sürede hatırlatmalı; Google Takvim, Outlook, telefon takvimi açıyor; (c) **CSV**: Excel'de düzenlemek veya grupla paylaşmak için; (d) **yazdır/PDF**. Paylaşımda gizlilik kuralı aynı: sahip, otel konumu, bütçe ve maliyet herkese açık özette ve dosyalarda yok (testle kontrol). İndirme token'ı URL'ye koymadan, başlıkta gönderen `fetch` ile yapılıyor.

**3) Hangi metrikleri neden seçtin?**
Gezginin karar verdiği sorulara göre: "Yorucu mu?" → toplam yol **yürüyüş ve toplu taşıma ayrı** (20 km yürüyüş ile 2 km yürüyüş + 18 km metro aynı değil), gezme ve yolda geçen süre. "Pahalı mı?" → tahmini maliyet ve biniş sayısı. "İlgime uygun mu?" → ilgi alanı dağılımı (profildeki düzeylerle karşılaştırılabilir). "Dengeli mi?" → planlı gün/toplam gün, günde ortalama durak, semt dağılımı. Ortalama boş günlere bölünmüyor, boş gün ayrıca uyarılıyor; yoksa ortalama yanıltıcı olurdu.

**4) Görseli hangi veriden ürettin?**
Hepsi **kayıtlı plandan** (`day_plan_items`): harita durakların koordinatlarından (`map_days`), tablo `summary.days`'den, çubuklar `by_interest`/`by_district` sayımlarından, maliyet H11'in maliyet modelinden. Hiçbiri saklanmıyor, her istekte hesaplanıyor; bu yüzden bütçe önerisi uygulanınca özet de anında değişiyor. Yanıltmamak için çubuklar sıfırdan başlıyor ve değer + yüzde metin olarak da yazılı; renk tek bilgi taşıyıcısı değil, haritada lejant var; pasta grafik kullanmadım çünkü %27 ile %27'yi ayırt etmek dilimlerden zor.

**5) Yanlış/eksik veri sonucu nasıl etkiler?**
Doğrudan etkiler; bu yüzden **gizlemiyorum, söylüyorum**. Örnekler: başlangıç tarihi yoksa günlerin tarihi ve takvim üretilemez → uyarı + takvim düğmesi pasif, nedeni yazılı; elle eklenmiş saatsiz durak varsa takvim yanlış saatte etkinlik üretirdi → üretmiyorum (400), günlük süre eksik kalır → uyarı; yol bilgisi eksik bacak toplam km'yi olduğundan az gösterir → uyarı; katalogdan kaldırılmış (pasif) yer hâlâ plandaysa kullanıcı kapalı bir yere gidebilir → adıyla uyarı; fiyat seviyesi bilinmeyen yer maliyette en pahalı sayılıyor (iyimser hata yerine kötümser). Kural: eksik veriyle **yanlış bir rapor** üretmek yerine **eksik ama dürüst** bir rapor.

## Teorik kavramlar (kısa)

- **Toplulaştırma:** Ayrıntılı kayıtları (durak) anlamlı özetlere (gün, rota, ilgi alanı) indirgemek: toplam, sayım, ortalama, pay. Dikkat: neye bölündüğü (boş günler), birimlerin karışmaması (km/dk), toplamların tutarlılığı.
- **Görselleştirme:** Veriyi doğru algılatacak biçim seçmek: karşılaştırma için sıfırdan başlayan çubuk, konum için harita, kesin değer için tablo; renk + metin birlikte.
- **Raporlama:** Aynı özeti farklı kanallara taşımak (sayfa, CSV, takvim, PDF) ve rapora kendi sınırlarını (uyarılar, "tahmini") yazmak.

## Sık yapılan hatalar ve alınan önlem

| Hata | Önlem |
|---|---|
| Yanıltıcı görsel | Sıfırdan başlayan çubuk, değer metni, lejant; pasta/3B yok; maliyet "tahmini" etiketli |
| Yanlış toplulaştırma | Tutarlılık testleri (günler = toplam, yürüyüş + toplu taşıma = yol, dağılım = durak); ortalama planlı günlere; tarih UTC ile |
| Eksik veriyi göz ardı etmek | Beş tür veri kalitesi uyarısı; eksik veriyle takvim üretilmiyor (400 + arayüzde neden) |
