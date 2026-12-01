# Kişiselleştirilmiş Gezi Planlayıcı
## Yapay Zekâ Kullanım Günlüğü · Hafta 14

| Alan | Bilgi |
|---|---|
| Öğrenci | Diyar Karaduman |
| Numara | 251161035 |
| Proje (Kod/Ad) | P45 · Kişiselleştirilmiş Gezi Planlayıcı |
| Hafta No | 14 · Dokümantasyon, Arayüz İyileştirme ve Dağıtım Hazırlığı |
| Depo | [p45-kisisellestirilmis-gezi-planlay-c-s-](https://github.com/diyarkaraduman73-crypto/p45-kisisellestirilmis-gezi-planlay-c-s-) |

**İlke:** Öğrenci, yapay zekâdan aldığı her anlamlı yardımı bu günlüğe işler. "Açıklar mı?" sütunu "E" olmayan hiçbir kod parçası teslim edilemez.

**Haftanın kartındaki amaç:** Yapay zekâ dokümantasyon taslağı ve README üretmek için kullanıldı; öğrenci içeriği doğrular ve düzenler.

**KVKK / gizlilik:** Geliştirme aracına hiçbir gerçek anahtar veya parola verilmedi; belgelerdeki tüm örnekler yer tutucudur (`kullanici:parola@`, `gsk_...`).

> "Açıklar mı? (E/H)" sütunu öğrencinin kendi beyanıdır.

| Tarih | Araç | Amaç/Görev | İstem (özet) | Öğrencinin değişikliği / doğrulaması | Açıklar mı? (E/H) |
|---|---|---|---|---|---|
| 01.12.2026 | Claude (Anthropic) | README taslağı | Hafta 14 kartını gönderdim; README hangi bölümlerden oluşmalı? | Okuyucunun sorularına göre sıralandı, API tablosu ayrı belgeye taşındı. Hızlı başlangıcı temiz bir klasörde kendim deneyeceğim (öğrenci bölümü). |  |
| 01.12.2026 | Claude (Anthropic) | Teknik dokümantasyon | API belgesi, dağıtım belgesi, belge dizini | Uç listesi koddaki `routes/` dosyalarıyla karşılaştırıldı; hız sınırı değerleri koddan kontrol edildi. |  |
| 01.12.2026 | Claude (Anthropic) | Ortam değişkenleri | Yanlış ayarla yayına çıkmayı nasıl önlerim? | `checkEnv` + `check:env`; değerlerin hiçbir çıktıda görünmediğini testle doğruladım. `NODE_ENV=production` ile kendim denedim. |  |
| 01.12.2026 | Claude (Anthropic) | Gizli anahtar taraması | Depoya anahtar girmesini nasıl yakalarım? | `check:secrets`; ilk çalıştırmada kendi test dosyasındaki örnek adresi yakaladı → yer tutucuya çevrildi (aracın çalıştığının kanıtı). |  |
| 01.12.2026 | Claude (Anthropic) | Erişilebilirlik | Bu arayüzde en önemli eksikler neler? | Odak halkası, sayfa değişiminde odak, sekme klavye deseni, kontrast. Kontrastı WCAG formülüyle ölçtüm; klavye davranışını tarayıcı otomasyonuyla doğruladım. StrictMode'da odağın yanlış yere gittiği bir hata çıktı ve düzeltildi. |  |
| 01.12.2026 | Claude (Anthropic) | Sözlü sınav hazırlığı | Hafta 14'ün 5 sorusu | Cevaplar rapora yazıldı; CORS sorununu Render/Vercel'de kendim yeniden üretip göstereceğim. |  |

Haftanın raporu: [rapor.md](rapor.md)
