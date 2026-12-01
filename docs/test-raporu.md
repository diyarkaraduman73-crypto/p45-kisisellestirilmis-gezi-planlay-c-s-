# Test Raporu ve Hata Listesi (Hafta 13)

**Sürüm:** `0.13.0` · **Tarih:** 01.12.2026

## 1. Test piramidi

```
                ┌──────────────────────────┐
                │  Elle / arayüz kontrolü  │  demo senaryosu, ekran görüntüsü
                ├──────────────────────────┤
                │ Entegrasyon (uçtan uca)  │  21 test · gerçek HTTP + PostgreSQL
                ├──────────────────────────┤
                │       Birim testleri     │  96 test · veritabanı/sunucu yok, ~1 sn
                └──────────────────────────┘
```

Çekirdek mantık (planlayıcı, bütçe, özet, yapay zekâ doğrulayıcısı, girdi doğrulama) veritabanı ve HTTP bilmeyen **saf fonksiyonlarda**; bu yüzden en çok test en alt katmanda ve hızlı. Veritabanı, yetki ve modüllerin birlikte çalışması üst katmanda gerçek API'ye karşı test ediliyor; hiçbir katman taklit edilmiyor.

## 2. Testler

| Dosya | Tür | Test | Ne ölçüyor |
|---|---|---|---|
| `birim/planner.test.js` | Birim | 9 | Rota üretimi: kısıtlar (pencere, durak/km sınırı, tekrar yok), 2-opt, zorunlu yerler |
| `birim/validate.test.js` | Birim | 4 | Tarih (H8 düzeltmesi), kimlik, metin |
| `birim/harita.test.js` | Birim | 16 | Harici API istemcisi: zaman aşımı, yeniden deneme, 429, önbellek, GeoJSON ayrıştırma |
| `birim/yapay-zeka.test.js` | Birim | 14 | İstem (kişisel veri yok), çıktı doğrulama D1–D8, şablon yedek |
| `birim/butce.test.js` | Birim | 18 | Maliyet modeli, durum eşikleri, optimizasyon (azalan toplam, kısıtlar, "kalsın", deterministik), girdi doğrulama |
| `birim/ozet.test.js` | Birim | 17 | Toplulaştırma tutarlılığı, tarihler, veri kalitesi uyarıları, CSV/ics/JSON |
| `birim/guvenlik.test.js` | Birim | 7 | **H13:** token (sahte imza, `alg: none`, süre), parola özeti ve politikası, rol kontrolü, hız sınırı |
| `birim/hata-duzeltmeleri.test.js` | Birim | 11 | **H13:** H1–H6 regresyon testleri, hata yakalayıcı (500 ayrıntısı sızmıyor) |
| `entegrasyon/uctan-uca.test.js` | Entegrasyon | 14 | Kayıt → profil → plan → kaydet → paylaş → harita → rehber → bütçe → özet/dışa aktarma → sil |
| `entegrasyon/sinir-durumlari.test.js` | Entegrasyon | 7 | **H13:** iki kullanıcıyla IDOR (13 uç × 403/401), bozuk JSON, 413, kimlik biçimi, bozuk gün planı, Türkçe arama, eksik veriyle dışa aktarma, bütçe sınır durumları |

### Çalıştırma

```bash
cd backend
npm test                      # birim testleri (veritabanı gerekmez)
npm run test:kapsam           # birim testleri + kapsam raporu (Node 22+)
npm run dev                   # (ayrı terminal) entegrasyon için API
npm run test:entegrasyon      # iki entegrasyon dosyası
```

## 3. Sonuçlar

| Paket | Sonuç | Ortam |
|---|---|---|
| Birim | **96/96 geçti** (~1 sn) | Node.js 22 |
| Entegrasyon | **21/21 geçti** (~6 sn) | Yerel doğrulama ortamı: uygulama kodu + PostgreSQL 16 (migration 001–008 + seed). Bu ortamda paket deposuna erişim olmadığı için `express`/`pg` yerine aynı arayüzü sağlayan küçük bir yerel katman kullanıldı; uygulama kodunda değişiklik yok. Gerçek paketlerle kendi bilgisayarımda: \_\_ |

**Testin gerçekten ölçtüğünün kontrolü:** `sinir-durumlari.test.js` düzeltmeler geri alınmış kodla çalıştırıldı: 7 testten 6'sı **kırmızı** (IDOR testi zaten yeşildi: sahiplik kontrolü baştan doğruydu). Düzeltmelerle 7/7 yeşil. Bütçe ve yapay zekâ doğrulayıcısında da bir kural kasıtlı kapatılınca ilgili test kırmızıya dönüyor.

### Kapsam (coverage) — birim testleri

`npm run test:kapsam` çıktısından (satır / dal):

| Modül | Satır | Dal | Not |
|---|---|---|---|
| `planner.js` (H7) | %100 | %88 | |
| `budget/` (H11): `costModel`, `budgetOptimizer`, `budgetInput` | %100 | %83–100 | |
| `summary/` (H12): `tripSummary`, `exporters` | %100 / %97 | %85 / %78 | Kapsanmayan: JSON dışa aktarımda boş alan dalları |
| `ai/` (H10): istem, doğrulayıcı, motor, yedek | %97–100 | %67–100 | |
| `trip/dayPlanInput.js`, `utils/text.js`, `password.js`, `rateLimit.js` | %100 | %80–98 | |
| `jwt.js`, `httpClient.js`, `validate.js` | %92–95 | %85–90 | |
| Repository'ler, `authService`, `userService` | %27–49 | — | Veritabanı gerektirir; **entegrasyon testleriyle** kapsanıyor (birim kapsamına girmez) |
| **Tümü** | **%81** | **%85** | |

**Neden %100 hedeflemedim?** Kapsam "hangi satır hiç çalışmadı"yı gösterir, "doğru çalıştı mı"yı göstermez. %100 için repository'leri taklit (mock) etmek gerekirdi; bu, SQL'in gerçekten doğru olduğunu değil taklidin doğru olduğunu test ederdi. Bunun yerine: iş kuralları ve algoritmalar %100'e yakın birim testli, SQL ve yetki gerçek veritabanıyla entegrasyon testli. Önemli olan, kritik akışların (yetki, para hesabı, takvim/tarih, kullanıcı girdisi) testli olması.

## 4. Hata listesi

Her hata önce onu yeniden üreten bir testle yakalandı (kırmızı), sonra düzeltildi (yeşil); test kalıcı olarak pakette kalıyor (**regresyon testi**).

| No | Hata | Nasıl bulundu | Etki | Kök neden | Düzeltme | Test |
|---|---|---|---|---|---|---|
| **H1** | Katalogda **"İstiklal"** araması veritabanında sonuç vermiyor; bellek modunda **"Istiklal"** bulunmuyor | Uç durum: Türkçe büyük harflerle arama | Türk kullanıcı aramayı büyük harfle başlatınca hiçbir şey bulamıyor | JS `toLowerCase()` "İ"yi **"i" + birleşen nokta (U+0307)** yapıyor (2 karakter), PostgreSQL `lower()` düz "i"; iki taraf farklı anahtar üretiyor | `utils/text.js`: `foldTr` (JS) ve `translate(lower(..), 'ı'+U+0307, 'i')` (SQL) aynı anahtara indirger | `hata-duzeltmeleri` H1 ×2, `sinir-durumlari` 5 |
| **H2** | `?q=%` **tüm kataloğu**, `?q=_a` alakasız yerleri döndürüyor | Uç durum: özel karakterli arama | Arama anlamsız sonuç; büyük katalogda gereksiz yük | Kullanıcı girdisi `LIKE` kalıbına kaçışsız konuyordu (SQL enjeksiyonu değil, parametreli; ama **joker** enjeksiyonu) | `likeEscape` + `ESCAPE '\'`; arama metni ≤ 80 karakter | `hata-duzeltmeleri` H2 ×2, `sinir-durumlari` 5 |
| **H3** | Elle rota oluştururken `days: [null]` veya `items: "abc"` → **500 Sunucu hatası** | Bozuk girdi testi (fuzz benzeri) | Kullanıcıya anlamsız hata, sunucu kaydında yığın izi | Doğrulama, alanların nesne/dizi olduğunu varsayıyordu (`d.dayNumber` → TypeError) | Yapısal doğrulama `trip/dayPlanInput.js`'e ayrıldı (saf, testli); her seviyede tür kontrolü; gün başına ≤ 15 durak | `hata-duzeltmeleri` H3, `sinir-durumlari` 4 |
| **H4** | Durak notu ve gün özeti **sınırsız**: 50.000 karakterlik not kaydedildi | Sınır değer testi | Veritabanı şişirme, arayüzde taşan metin | `note`/`summary` alanları doğrulanmıyordu (`TEXT` sütun) | Not ve özet ≤ 300 karakter, metin olmalı | `hata-duzeltmeleri` H4, `sinir-durumlari` 4 |
| **H5** | Kimlik olarak `0x10` (→ 16), `1e2` (→ 100), `1.0` kabul ediliyor; `99999999999` veritabanına kadar gidiyor | Sınır değer testi | Beklenmeyen kayda erişim denemesi; DB hatasına güvenen son savunma | `Number()` onaltılık/üstel gösterimi sayıya çeviriyor; üst sınır yoktu | `toId`: yalnızca tam sayı veya rakam metni, 1 – 2.147.483.647; aynı kural zorunlu/hariç ve "kalsın" listelerinde | `hata-duzeltmeleri` H5 ×2, `sinir-durumlari` 3 |
| **H6** | 100 KB'tan büyük gövde **İngilizce** "request entity too large" | Sınır değer testi | Tutarsız, kullanıcının anlamadığı mesaj | Express'in hata türü (`entity.too.large`) hata yakalayıcıda ele alınmıyordu | 413 + "İstek gövdesi çok büyük (en fazla 100 KB)" | `hata-duzeltmeleri` H6, `sinir-durumlari` 2 |

### Önceki haftalarda bulunup düzeltilenler (kayıt)

| Hafta | Hata | Düzeltme |
|---|---|---|
| 8 | DATE değeri UTC+3'te bir gün önce görünüyordu | `DATE` metin olarak döndürülüyor (`db.js`) |
| 8 | `2026-02-30` doğrulamadan geçip 500 veriyordu | Takvim kontrolü (`optionalDate`) |
| 11 | Bütçe önerisinde puan kaybı `-0` | Kayıp yoksa açıkça 0 |
| 12 | (Test hatası) `trim()` BOM'u da siliyor | Testte `trim` kaldırıldı; kod doğruydu |

## 5. Bilinen sınırlar (düzeltilmedi, bilinçli)

- **Hız sınırı bellek içi:** sunucu yeniden başlayınca sıfırlanır, birden fazla örnekte paylaşılmaz (Render ücretsiz planda tek örnek).
- **Maliyet tahmini:** giriş ücretleri fiyat seviyesinden; gerçek ücret sütunu öğrenci geliştirme önerisi (H11).
- **Arayüz testleri otomatik değil:** arayüz demo senaryosu ve ekran görüntüleriyle elle kontrol ediliyor.
