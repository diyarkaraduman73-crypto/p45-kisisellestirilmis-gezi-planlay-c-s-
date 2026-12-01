# Hafta 13 · Test ve Hata Ayıklama

**Amaç:** Temel birim ve entegrasyon testleri yazmak, hataları ayıklamak ve kararlılığı artırmak.
**Ayrıntılı rapor:** [docs/test-raporu.md](../../test-raporu.md) (test piramidi, kapsam, hata listesi) · **Sürüm:** `0.13.0`

## Yapılanlar

- [x] **Kritik iş kuralları için birim testleri:** kimlik doğrulama (sahte imzalı token, `alg: none`, süresi dolmuş token, parola özeti/politikası, rol kontrolü, hız sınırı) ve hata yakalayıcı; önceki haftaların planlayıcı, bütçe, özet, yapay zekâ testleriyle toplam **96**
- [x] **Entegrasyon/uçtan uca:** yeni `sinir-durumlari.test.js`: iki kullanıcıyla **IDOR** (13 uç × B'den 403, girişsizken 401), bozuk istekler, sınır değerler; mevcut uçtan uca senaryo ile toplam **21**
- [x] **Sınır ve hata senaryoları:** bozuk JSON, 100 KB üstü gövde, tuhaf kimlikler (`0x10`, `1e2`, `1.0`, 2³¹), `null` gün, uzun not, Türkçe büyük harf, joker karakter, eksik veriyle takvim
- [x] **Hata ayıklama ve düzeltme:** 6 hata (H1–H6) bulundu, her biri önce testle yakalandı, sonra düzeltildi; kök neden analizi rapora yazıldı
- [x] **Kapsam:** `npm run test:kapsam` (Node 22+): birim testleri satırların %81'ini, çekirdek modüllerin %100'ünü kapsıyor

## Teslim edilen çıktılar

| Çıktı | Yer |
|---|---|
| Test dosyaları | `backend/tests/birim/guvenlik.test.js` (7), `hata-duzeltmeleri.test.js` (11), `backend/tests/entegrasyon/sinir-durumlari.test.js` (7) |
| Test sonuç raporu | [docs/test-raporu.md](../../test-raporu.md) |
| Düzeltilen hata listesi | Test raporu, bölüm 4 (H1–H6) · [CHANGELOG](../../../CHANGELOG.md) "Düzeltildi" |
| Düzeltmeler | `utils/text.js` (yeni), `utils/validate.js` (`toId`), `services/trip/dayPlanInput.js` (yeni), `poiRepository.js`, `poiService.js`, `errorHandler.js`, `routePlanService.js`, `budgetInput.js` |

## Test sonuçları

| Paket | Sonuç |
|---|---|
| `npm test` (birim) | **96/96 geçti**, ~1 sn |
| `npm run test:entegrasyon` (iki dosya) | **21/21 geçti** — yerel doğrulama ortamında: uygulama kodu + gerçek PostgreSQL 16 (migration 001–008, seed). Bu ortamda paket deposuna erişim olmadığı için `express`/`pg` yerine aynı arayüzü sağlayan küçük bir yerel katman kullanıldı. Gerçek paketlerle kendi bilgisayarımda: \_\_ |
| Düzeltmeler geri alınmış kodla `sinir-durumlari.test.js` | 6/7 **kırmızı** (beklenen; IDOR testi zaten yeşil) → düzeltmelerle 7/7 yeşil |
| `npm run test:kapsam` | Satır %81, dal %85; planlayıcı, bütçe, özet, gün planı doğrulaması %100 satır |

## Düzeltilen hatalar (özet)

| No | Hata | Kök neden | Düzeltme |
|---|---|---|---|
| H1 | "İstiklal" araması veritabanında boş; bellekte "Istiklal" boş | JS `toLowerCase('İ')` = "i" + U+0307; PostgreSQL `lower` = "i" | `foldTr` + SQL `translate(lower(..))` aynı anahtar |
| H2 | `?q=%` tüm kataloğu döndürüyor | `LIKE` joker karakterleri kaçışlanmıyordu | `likeEscape` + `ESCAPE '\'`; ≤ 80 karakter |
| H3 | `days: [null]`, `items: "abc"` → 500 | Doğrulama türü varsayıyordu (TypeError) | `dayPlanInput.js`, her seviyede tür kontrolü |
| H4 | 50.000 karakterlik not kaydedildi | `note`/`summary` doğrulanmıyordu | ≤ 300 karakter |
| H5 | `0x10`, `1e2`, `1.0` kimlik olarak kabul; 2³¹ üstü DB'ye gidiyor | `Number()` gevşek dönüşüm | `toId`: yalnızca rakam, 1 – 2.147.483.647 |
| H6 | 413 İngilizce mesaj | Express hata türü ele alınmıyordu | Türkçe 413 |

## Gösterilecek ilerleme: testlerin çalıştığı ve geçtiği

1. `cd backend && npm test` → `# pass 96`, `# fail 0`.
2. `npm run test:kapsam` → kapsam tablosu; çekirdek modüller %100.
3. Ayrı terminalde `npm run dev`, sonra `npm run test:entegrasyon` → `# pass 21`.
4. **Kırmızı → yeşil gösterimi:** `src/utils/text.js`'te `foldTr`'yi `return String(text).toLowerCase();` yap → `npm test` → H1 testleri kırmızı; geri al → yeşil.
5. Tarayıcıda Keşfet'te arama kutusuna **İstiklal** yaz → sonuç geliyor (önceden boştu); **%** yaz → boş.

## Haftalık kontrol kriterleri

| Kriter | Durum |
|---|---|
| Kritik akışlar test ediliyor | ✔ Kimlik/yetki (token, parola, rol, IDOR), rota üretimi, bütçe (para), takvim/tarih, kullanıcı girdisi |
| Testler geçiyor | ✔ 96/96 birim, 21/21 entegrasyon |
| Bilinen hatalar kayıtlı | ✔ Test raporu bölüm 4 (H1–H6 + önceki haftalar), bilinen sınırlar bölüm 5, CHANGELOG |

## Öğrencinin kendi geliştireceği bölümler

> Sözlü sınavda bunları kendi cümlelerinle anlatabilmelisin.

- **Birkaç anlamlı testi kendin yazmak:** Öneriler: (a) `planner.test.js`'e "başlangıç noktası verilince ilk durağın yol süresi 0 değildir" testi; (b) `butce.test.js`'e "kişi sayısı 2 katına çıkınca toplam tam 2 katına çıkar" testi; (c) `sinir-durumlari.test.js`'e "B, A'nın paylaşım bağlantısını kapatamaz" testi.
- **Bir hatayı adım adım ayıklayıp raporlamak:** H1'i kendin yeniden üret: düzeltmeyi geri al, `node -e "console.log('İstiklal'.toLowerCase().length)"` çalıştır (8 değil 9), veritabanında `SELECT lower('İstiklal')` ile karşılaştır, testi kırmızı gör, düzeltmeyi uygula, yeşil gör. Adımları kendi cümlelerinle test raporuna ekle.

## Sözlü sınav hazırlığı

**1) Birim ve entegrasyon testi farkı nedir?**
**Birim testi** tek bir parçayı (fonksiyonu) diğerlerinden yalıtarak test eder: örneğin `optimizeBudget` bir plan ve katalog alıp öneri döndürüyor; veritabanı yok, sunucu yok, 1 saniyede 96 test. Hata çıkınca hangi fonksiyonun bozuk olduğu hemen belli. **Entegrasyon testi** parçaların birlikte çalışmasını test eder: gerçek HTTP isteği → yetki ara katmanı → servis → SQL → PostgreSQL → yanıt. SQL hatası, yetki unutulması, iki modülün birbirine yanlış veri vermesi gibi hatalar ancak burada çıkar (ör. B kullanıcısının A'nın rotasına erişememesi). Daha yavaş ve çalışan bir veritabanı istiyor. İkisi birbirinin yerine geçmiyor; bu yüzden piramit: çok birim, daha az entegrasyon.

**2) Hangi senaryoları test ettin, neden?**
Riske göre: (a) **Yetki** — en pahalı hata başkasının verisine erişmek; 13 ucun hepsinde B'den 403, girişsiz 401; sahte imzalı token, `alg: none`, süresi dolmuş token. (b) **Para ve zaman hesabı** — bütçe toplamları, tarih/ay/yıl geçişi, takvim saat dilimi; yanlışsa kullanıcı yanlış karar verir. (c) **Kullanıcı girdisi** — bozuk JSON, büyük gövde, tuhaf kimlikler, `null`, uzun metin, Türkçe harf, özel karakter; 500 yerine anlaşılır 400 dönmeli. (d) **Ana akış** — kayıttan silmeye uçtan uca bir kez. Yalnızca mutlu yolu test etseydim H1–H6'nın hiçbirini bulamazdım; hepsi "beklenmeyen" girdiyle çıktı.

**3) Bir sınır durumu (edge case) örnekle.**
H1: Türkçede "I" ve "İ" iki ayrı harf. JavaScript'te `'İ'.toLowerCase()` tek harf değil, "i" + birleşen nokta (U+0307) olmak üzere **iki karakter** döndürüyor; PostgreSQL ise düz "i" veriyor. Sonuç: kullanıcı aramaya "İstiklal" yazınca veritabanı modunda **hiçbir şey** bulunmuyordu; bellek modunda ise tersine "Istiklal" bulunmuyordu. Normal testlerde hep küçük harf yazdığım için görünmüyordu. Diğer örnekler: tam %90'da bütçe durumu "uygun", %90'ın üstünde "sınırda" (eşik değerin iki yanı test ediliyor); takvimde 31 Aralık + 1 gün = 1 Ocak, 28 Şubat 2028 + 1 = 29 Şubat (artık yıl); 75 baytı geçen takvim satırında Türkçe harfin ortadan bölünmemesi.

**4) Bulduğun bir hatayı nasıl ayıkladın?**
H1 üzerinden: (1) **Belirti:** "İstiklal" araması boş. (2) **Yeniden üretme:** iki modda dört yazımla denedim; tablo çıkardım: veritabanında "İ" ile, bellekte "I" ile boş. Yani hata yazıma bağlı. (3) **Daraltma:** arama kodunda iki taraf var, JS'te `search.toLowerCase()` ve SQL'de `lower(p.name)`. İkisini ayrı ayrı yazdırdım: `'İstiklal'.toLowerCase()` uzunluğu 9 (beklenen 8), PostgreSQL `lower('İstiklal Caddesi')` = "istiklal caddesi". (4) **Kök neden:** iki taraf aynı metni farklı küçültüyor. (5) **Önce test:** `foldTr`'nin dört yazımı da "istiklal" yapması gerektiğini söyleyen test yazdım, kırmızı. (6) **Düzeltme:** iki tarafı aynı "anahtara" indiren tek fonksiyon (JS'te Türkçe küçültme + ı→i, SQL'de `translate(lower())`). (7) **Doğrulama:** birim testi yeşil, entegrasyon testi gerçek API'de dört yazımı deniyor. (8) **Kayıt:** test raporunda belirti, kök neden, düzeltme ve test adı.

**5) Neden %100 kapsam hedeflenmez?**
Kapsam, testlerin **hangi satırları çalıştırdığını** ölçer, **doğru sonucu kontrol edip etmediğini** ölçmez: hiçbir `assert` içermeyen bir test de kapsamı artırır. %100'ün son %20'si genelde değeri düşük kod (basit getter'lar, imkânsız hata dalları) ve onları kapsamak için taklit (mock) gerekir; repository'leri taklit etseydim SQL'in doğru olduğunu değil taklidin doğru olduğunu test etmiş olurdum. Benim yaklaşımım: kritik ve karmaşık mantık (planlayıcı, bütçe, özet, doğrulama) %100'e yakın birim testli; veritabanı ve yetki gerçek PostgreSQL'e karşı entegrasyon testli; toplam birim kapsamı %81. Kapsam raporunu "test edilmemiş kritik bir yer kaldı mı?" diye bakmak için kullanıyorum, hedef sayı olarak değil.

## Teorik kavramlar (kısa)

- **Birim/entegrasyon testi:** Yalıtılmış parça vs. birlikte çalışan parçalar (yukarıda 1. soru).
- **Edge case (sınır durumu):** Girdi aralığının uçları ve beklenmeyen biçimler: boş, `null`, çok büyük, eşik değerin iki yanı, özel karakter, dile özgü harf.
- **Regresyon:** Düzeltilmiş bir hatanın sonradan geri gelmesi. Önlem: her hata için kalıcı bir test (`hata-duzeltmeleri.test.js`).
- **Test kapsamı (coverage):** Testlerin çalıştırdığı satır/dal/fonksiyon oranı; bir **göstergedir**, kalite garantisi değildir.

## Sık yapılan hatalar ve alınan önlem

| Hata | Önlem |
|---|---|
| Yalnızca mutlu yolu test etmek | Ayrı sınır durumu dosyası; her uç için 403/401; bozuk/aşırı/tuhaf girdiler; eşik değerlerin iki yanı |
| Testleri sona bırakmak | Her hafta modülle birlikte test yazıldı (H7'den beri); bu hafta hatalar **önce testle** yakalanıp sonra düzeltildi |
| Hataları belgelememek | Test raporunda hata tablosu (belirti, nasıl bulundu, etki, kök neden, düzeltme, test), CHANGELOG "Düzeltildi", koddaki düzeltme yorumları (`Hafta 13 düzeltmesi (H1)`) |
