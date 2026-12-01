# Kişiselleştirilmiş Gezi Planlayıcı
## Yapay Zekâ Kullanım Günlüğü · Hafta 12

| Alan | Bilgi |
|---|---|
| Öğrenci | Diyar Karaduman |
| Numara | 251161035 |
| Proje (Kod/Ad) | P45 · Kişiselleştirilmiş Gezi Planlayıcı |
| Hafta No | 12 · Raporlama/Bildirim: Gezi Özeti |
| Depo | [p45-kisisellestirilmis-gezi-planlay-c-s-](https://github.com/diyarkaraduman73-crypto/p45-kisisellestirilmis-gezi-planlay-c-s-) |

**İlke:** Öğrenci, yapay zekâdan aldığı her anlamlı yardımı bu günlüğe işler. "Açıklar mı?" sütunu "E" olmayan hiçbir kod parçası teslim edilemez.

**Haftanın kartındaki amaç:** Yapay zekâ özet metni ve görselleştirme seçenekleri için kullanıldı. Uygulamadaki özet metinleri (uyarılar, öne çıkanlar) kurallarla üretiliyor; bu hafta uygulamaya yeni bir yapay zekâ çağrısı eklenmedi.

**KVKK:** Geliştirme aracına gerçek kişisel veri gönderilmemiştir; örneklerde seed (sentetik) verisi kullanılmıştır.

> "Açıklar mı? (E/H)" sütunu öğrencinin kendi beyanıdır.

| Tarih | Araç | Amaç/Görev | İstem (özet) | Öğrencinin değişikliği / doğrulaması | Açıklar mı? (E/H) |
|---|---|---|---|---|---|
| 01.12.2026 | Claude (Anthropic) | Metrik seçimi | Hafta 12 kartını gönderdim; gezi özeti hangi metrikleri göstermeli? | Gezginin sorularına göre seçildi (yorucu mu, pahalı mı, ilgime uygun mu, dengeli mi). Yürüyüş/toplu taşıma ayrımının nedenini 3. soruda kendi cümlelerimle yazdım. |  |
| 01.12.2026 | Claude (Anthropic) | Görselleştirme seçenekleri | Dağılım için pasta mı çubuk mu? | Sıfırdan başlayan yatay çubuk + metin değer; pasta grafik kullanılmadı. Ekran görüntüsüyle kontrol edildi. |  |
| 01.12.2026 | Claude (Anthropic) | Bildirim/zamanlama | Sunucuda bildirim servisi kurmadan hatırlatma nasıl verilir? | Takvim dosyası (.ics) + `VALARM`. RFC 5545 kurallarını (CRLF, 75 bayt katlama, kaçış) testlerle doğruladım; Türkçe harfin bölünmediğini test ediyor. |  |
| 01.12.2026 | Claude (Anthropic) | CSV güvenliği | Excel'e açılan dosyada risk var mı? | Formül enjeksiyonu (`=`, `+`, `-`, `@`) koruması ve testleri. Türkçe Excel için `;` ve BOM; Python `csv` ile okuyup kontrol ettim. |  |
| 01.12.2026 | Claude (Anthropic) | Eksik veri | Eksik veri özeti nasıl etkiler? | Beş tür uyarı; eksik veriyle takvim üretilmiyor. 5. soruyu kendi örneklerimle yazdım. |  |
| 01.12.2026 | Claude (Anthropic) | Hata bulma | CSV testinde BOM bulunamadı | `String.trim()` BOM karakterini de siliyormuş; test satır ayırmayı `trim` olmadan yapacak şekilde düzeltildi (kod doğruydu, test yanlıştı). |  |
| 01.12.2026 | Claude (Anthropic) | Sözlü sınav hazırlığı | Hafta 12'nin 5 sorusu | Cevaplar rapora yazıldı; takvim dosyasını kendi telefonuma aktarıp deneyeceğim. |  |

Haftanın raporu: [rapor.md](rapor.md)
