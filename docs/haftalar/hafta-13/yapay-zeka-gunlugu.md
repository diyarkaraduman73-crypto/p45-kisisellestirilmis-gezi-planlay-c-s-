# Kişiselleştirilmiş Gezi Planlayıcı
## Yapay Zekâ Kullanım Günlüğü · Hafta 13

| Alan | Bilgi |
|---|---|
| Öğrenci | Diyar Karaduman |
| Numara | 251161035 |
| Proje (Kod/Ad) | P45 · Kişiselleştirilmiş Gezi Planlayıcı |
| Hafta No | 13 · Test ve Hata Ayıklama |
| Depo | [p45-kisisellestirilmis-gezi-planlay-c-s-](https://github.com/diyarkaraduman73-crypto/p45-kisisellestirilmis-gezi-planlay-c-s-) |

**İlke:** Öğrenci, yapay zekâdan aldığı her anlamlı yardımı bu günlüğe işler. "Açıklar mı?" sütunu "E" olmayan hiçbir kod parçası teslim edilemez.

**Haftanın kartındaki amaç:** Yapay zekâ test senaryoları üretmek ve sınır durumlarını önermek için kullanıldı; öğrenci testleri doğrular. Uygulamanın kendisine bu hafta yeni yapay zekâ çağrısı eklenmedi.

**KVKK:** Testler yalnızca sentetik kullanıcılarla (`sinir-a-<zaman>@example.com`) çalışır; geliştirme aracına gerçek kişisel veri gönderilmemiştir.

> "Açıklar mı? (E/H)" sütunu öğrencinin kendi beyanıdır.

| Tarih | Araç | Amaç/Görev | İstem (özet) | Öğrencinin değişikliği / doğrulaması | Açıklar mı? (E/H) |
|---|---|---|---|---|---|
| 01.12.2026 | Claude (Anthropic) | Test senaryosu üretme | Hafta 13 kartını gönderdim; bu projede hangi akışlar kritik, hangi sınır durumları denenmeli? | Riske göre sıralandı: yetki (IDOR), para/zaman hesabı, kullanıcı girdisi, ana akış. 2. soruyu kendi gerekçemle yazdım. |  |
| 01.12.2026 | Claude (Anthropic) | Sınır durumu önerme | Kimlik, metin ve gün planı için tuhaf girdiler | `0x10`, `1e2`, `null`, `items: "abc"`, 50.000 karakter, `%`, "İstiklal" denendi; 6 gerçek hata (H1–H6) çıktı. Her birini gerçek veritabanında yeniden ürettim. |  |
| 01.12.2026 | Claude (Anthropic) | Hata ayıklama (H1) | "İstiklal" araması neden boş? | Kök neden: JS `toLowerCase('İ')` iki karakter. `node -e` ve `psql` ile kendim karşılaştırdım; adımları 4. soruda yazdım. |  |
| 01.12.2026 | Claude (Anthropic) | Düzeltmeler | H1–H6 için en küçük güvenli düzeltme | Her düzeltmeden önce kırmızı test; düzeltmeyi geri alıp `sinir-durumlari` testinin 6/7 kırmızıya döndüğünü gördüm. |  |
| 01.12.2026 | Claude (Anthropic) | Kimlik doğrulama testleri | Token ve parola için saldırı senaryoları | Sahte imzalı (rolü yöneticiye çeviren) token, `alg: none`, süresi dolmuş token testleri; neden reddedildiklerini `jwt.js`'ten okuyup açıklayabiliyorum. |  |
| 01.12.2026 | Claude (Anthropic) | Kapsam | %100 kapsam hedeflemeli miyim? | Hayır; gerekçe 5. soruda. `npm run test:kapsam` çıktısını rapora işledim (%81 satır, çekirdek %100). |  |
| 01.12.2026 | Claude (Anthropic) | Sözlü sınav hazırlığı | Hafta 13'ün 5 sorusu | Cevaplar rapora yazıldı; "kırmızı → yeşil" gösterimini kendim deneyeceğim. |  |

Haftanın raporu: [rapor.md](rapor.md) · Test raporu: [../../test-raporu.md](../../test-raporu.md)
