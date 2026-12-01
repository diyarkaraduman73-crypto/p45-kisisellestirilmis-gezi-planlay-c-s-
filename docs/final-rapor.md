# Final Raporu · P45 Kişiselleştirilmiş Gezi Planlayıcı · `v1.0.0`

**Öğrenci:** Diyar Karaduman (251161035) · **Ders:** Bilgisayar Uygulamaları I — Proje Tabanlı · **Tarih:** Aralık 2026

## 1. Özet

İlgi alanına, süresine, bütçesine ve konumuna göre gün gün gezi planı üreten web uygulaması. Kullanıcı ilgi profilini (Tarih 5/5, Manzara 4/5 …) girer; sistem İstanbul kataloğundan saatli, sıralı, yol süreli bir plan üretir, gerçek yürüme yolunu haritada gösterir, yapay zekâyla kişisel bir rehber yazar, bütçeyi hesaplayıp aşımda öneri verir, planı özetleyip takvime/Excel'e aktarır ve bağlantıyla paylaştırır.

## 2. Sistem bir bakışta

```mermaid
flowchart LR
    K([Gezgin]) --> P[İlgi profili<br/>H6]
    P --> R[Rota üretimi<br/>H7 planner]
    C[(POI kataloğu<br/>H6)] --> R
    R --> D[(Kayıtlı rota<br/>PostgreSQL)]
    D --> H[Harita yolu<br/>H9 openrouteservice]
    D --> AI[Kişisel rehber<br/>H10 Groq + doğrulama]
    D --> B[Bütçe<br/>H11 maliyet + öneri]
    B -->|uygula| D
    D --> S[Gezi özeti<br/>H12 rapor, .ics, CSV]
    D --> L[Paylaşım bağlantısı<br/>H7]
```

| Ölçü | Değer |
|---|---|
| Backend kodu | ~4.100 satır (Node.js/Express, katmanlı) |
| Frontend kodu | ~2.500 satır (React + Leaflet) |
| Test kodu | ~1.600 satır · **104 birim + 21 entegrasyon testi** |
| API uçları | 40+ ([api.md](api.md)) |
| Veritabanı | 13 tablo, 8 migration, `CHECK`/`UNIQUE`/FK kısıtları ([veri-modeli.md](veri-modeli.md)) |
| Harici servis | 3 (OpenStreetMap karoları, openrouteservice, Groq) — ikisinin yapay zekâsız/servissiz yedeği var |
| Belgeler | Mimari, veri modeli, API, güvenlik, dağıtım, kullanılabilirlik, test raporu, 6 modül belgesi, 13 haftalık rapor |

## 3. Modüller ve iş kuralları

| Hafta | Modül | Kurallar | Belge |
|---|---|---|---|
| 5 | Kimlik doğrulama, roller, oturum | Parola politikası, kilitleme, 401/403 | [güvenlik](guvenlik-notu.md) |
| 6 | POI kataloğu + ilgi profili | K1–K8, P1–P5 | [modül](moduller/poi-katalogu-ilgi-profili.md) |
| 7 | Rota ve gün planı | R1–R11 | [modül](moduller/rota-gun-plani.md) |
| 9 | Harita API | hız sınırı, önbellek, yedek | [modül](moduller/harita-entegrasyonu.md) |
| 10 | Yapay zekâ rehberi | Y1–Y8, D1–D8 | [modül](moduller/yapay-zeka-bileseni.md) |
| 11 | Bütçe optimizasyonu | B1–B8 | [modül](moduller/butce-optimizasyonu.md) |
| 12 | Gezi özeti, dışa aktarma, takvim bildirimi | Ö1–Ö5 | [modül](moduller/gezi-ozeti.md) |
| 13 | Test ve hata ayıklama | H1–H6 düzeltildi | [test raporu](test-raporu.md) |
| 14 | Dokümantasyon, erişilebilirlik, dağıtım | ortam kontrolü, gizli tarama | [dağıtım](dagitim.md) |

## 4. Final doğrulama (v1.0.0)

| Kontrol | Sonuç |
|---|---|
| Birim testleri | **104/104** |
| Entegrasyon (uçtan uca 14 adım + sınır durumları 7) | **21/21** |
| **Temiz kurulum:** depo sıfırdan klonlandı → boş PostgreSQL 16 → `npm run db:setup` (8 migration + seed) → sunucu → tüm testler; kurulan şema `schema.sql` ile aynı | ✔ (ayrıntı ve ortam notu: [hafta 15 raporu](haftalar/hafta-15/rapor.md)) |
| `npm run check:secrets` | Gizli anahtar yok |
| Gerçek paketlerle (npm install) kendi bilgisayarımda ve yayında (Render/Vercel) | \_\_ |

## 5. Yapay zekâ kullanımı

İki ayrı rol, ikisi de belgelendi:

1. **Uygulamanın içinde (H10):** Groq LLM planın her gününü anlatıyor ve katalogdan öneri seçiyor. Planın saatleri/sırası algoritmadan; model yalnızca verilen kimliklerden seçebiliyor, çıktı 8 kuralla doğrulanıyor, geçmezse şablon. Her çağrı `ai_logs` tablosunda. Kişisel veri modele gitmiyor.
2. **Geliştirme yardımcısı olarak (H3–H15):** tasarım seçenekleri, kod taslağı, test senaryosu, belge taslağı. Her hafta `docs/haftalar/hafta-N/yapay-zeka-gunlugu.md`'de istem, öğrencinin değişikliği/doğrulaması ve "açıklayabilir miyim?" beyanı.

Kural: **kesin olması gereken iş** (plan, maliyet, yetki, doğrulama) deterministik kodda; **dil gerektiren iş** (anlatım) yapay zekâda ve her zaman doğrulanarak.

## 6. Bilinen sınırlar

- Katalog yalnızca İstanbul ve 22 POI (seed); gerçek açılış saatleri ve giriş ücretleri yok (maliyet fiyat seviyesinden tahmin).
- Render ücretsiz planda uyku (ilk istek ~1 dk), tek örnek, bellek içi hız sınırı.
- Arayüz testleri otomatik değil; erişilebilirlik elle kontrol edildi.
- Toplu taşıma süresi kuş uçuşu tahmin; gerçek hat/aktarma yok.

## 7. Gelecek çalışmalar

1. Açılış saatleri ve gerçek giriş ücretleri (planlayıcıda zaman penceresi kısıtı, maliyette gerçek tutar).
2. Toplu taşıma için gerçek güzergâh (GTFS) ve hava durumuna göre kapalı/açık mekân tercihi.
3. Çok şehir; katalog için içe aktarma (OpenStreetMap Overpass).
4. Arayüz için uçtan uca tarayıcı testleri (Playwright) ve otomatik erişilebilirlik denetimi (axe).
5. Ölçek: hız sınırı ve önbellek için Redis, okuma yoğun uçlar için önbellek, birden fazla API örneği.

İlgili: [Mimari kararlar](mimari-kararlar.md) · [Sunum taslağı](sunum.md) · [Demo senaryosu](demo-senaryosu.md)
