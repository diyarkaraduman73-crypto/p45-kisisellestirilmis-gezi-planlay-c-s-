# Kişiselleştirilmiş Gezi Planlayıcı
## Yapay Zekâ Kullanım Günlüğü · Hafta 11

| Alan | Bilgi |
|---|---|
| Öğrenci | Diyar Karaduman |
| Numara | 251161035 |
| Proje (Kod/Ad) | P45 · Kişiselleştirilmiş Gezi Planlayıcı |
| Hafta No | 11 · İleri Modül: Bütçe Optimizasyon Modülü |
| Depo | [p45-kisisellestirilmis-gezi-planlay-c-s-](https://github.com/diyarkaraduman73-crypto/p45-kisisellestirilmis-gezi-planlay-c-s-) |

**İlke:** Öğrenci, yapay zekâdan aldığı her anlamlı yardımı bu günlüğe işler. "Açıklar mı?" sütunu "E" olmayan hiçbir kod parçası teslim edilemez.

**Haftanın kartındaki amaç:** Yapay zekâ veri modeli/doğrulama örnekleri ve refaktör önerileri için kullanıldı. Uygulamanın kendisinde bu hafta yeni bir yapay zekâ çağrısı **yok**: bütçe hesabı ve öneriler tamamen kurallarla (deterministik) üretiliyor.

**KVKK:** Geliştirme aracına gerçek kişisel veri gönderilmemiştir; örneklerde yalnızca seed (sentetik) verisi kullanılmıştır.

> "Açıklar mı? (E/H)" sütunu öğrencinin kendi beyanıdır.

| Tarih | Araç | Amaç/Görev | İstem (özet) | Öğrencinin değişikliği / doğrulaması | Açıklar mı? (E/H) |
|---|---|---|---|---|---|
| 01.12.2026 | Claude (Anthropic) | Maliyet modeli | Hafta 11 kartını gönderdim; katalogda yalnızca fiyat seviyesi (0–3) varken maliyeti nasıl tahmin ederim? | Üç kalem (giriş, toplu taşıma, öğle yemeği), varsayımlar tek nesnede ve sürümlü. Toplu taşıma ücretini (46,20 TL, 20.07.2026 tarifesi) haberden kontrol ettim; giriş ve yemek rakamları tahmin, belgeye "varsayım" diye yazıldı. |  |
| 01.12.2026 | Claude (Anthropic) | Veri modeli | Maliyeti tabloya mı yazayım? | Hayır: yalnızca kullanıcı girdisi (`budget_limit`, `travelers`) saklanıyor; maliyet türetilmiş veri. Gerekçeyi 3. sözlü soruda kendi cümlelerimle yazdım. Migration 008 PostgreSQL 16'da denendi, `CHECK` kısıtları geçersiz değeri reddediyor. |  |
| 01.12.2026 | Claude (Anthropic) | Optimizasyon yöntemi | Bütçe aşınca planı nasıl düzeltirim? | Açgözlü yöntem (değiştir > çıkar, verim = tasarruf / (1 + kayıp)). Kesin çözüm (sırt çantası) yerine neden açgözlü seçildiğini ve sınırını 4. soruda yazdım. |  |
| 01.12.2026 | Claude (Anthropic) | Doğrulama örnekleri | Hangi girdiler 400 olmalı? Uygulamada istemciye nasıl güvenmem? | `budgetInput.js`: `true`, `"abc"`, `12.5`, 0, 21 kişi → 400. Uygulamada öneri imzası + sunucuda yeniden hesap (B6); yanlış imza 409. Testleri çalıştırdım: 61/61. |  |
| 01.12.2026 | Claude (Anthropic) | Refaktör önerisi | Girdi doğrulama servisin içindeydi; birim testi veritabanı paketini istiyordu | Doğrulama `budget/budgetInput.js`'e taşındı (saf fonksiyon); artık veritabanısız test ediliyor. Planlayıcının `schedule` fonksiyonu kopyalanmadan yeniden kullanıldı. |  |
| 01.12.2026 | Claude (Anthropic) | Hata bulma | Birim testinde `score_change` `-0` çıktı | `-0` ile `0` `deepEqual`'da farklı; puan kaybı yoksa açıkça 0 yazılıyor. |  |
| 01.12.2026 | Claude (Anthropic) | Sözlü sınav hazırlığı | Hafta 11'in 5 sorusu | Cevaplar rapora yazıldı; demo akışını tarayıcıda deneyip kendi örneğimle anlatacağım. |  |

Haftanın raporu: [rapor.md](rapor.md)
