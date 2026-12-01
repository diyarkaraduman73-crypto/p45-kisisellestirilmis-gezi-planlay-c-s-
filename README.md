# 🧭 P45 · Kişiselleştirilmiş Gezi Planlayıcı

**Final sürüm:** `v1.0.0` · [Final raporu](docs/final-rapor.md) · [Değişiklik günlüğü](CHANGELOG.md) · [Demo senaryosu](docs/demo-senaryosu.md) · [Belgeler](docs/README.md)

**Öğrenci:** Diyar Karaduman · **Numara:** 251161035

İlgi alanına, süresine, bütçesine ve konumuna göre **gün gün kişiselleştirilmiş gezi rotası** üreten web uygulaması.

| | |
|---|---|
| **Problem** | Gezginler ilgi alanlarına uygun, zaman ve konuma göre optimize rota oluşturmakta zorlanıyor. |
| **Hedef kullanıcı** | Yerli ve yabancı gezginler |
| **Yapay zekâ** | Planı kişiye göre anlatan rehber ve katalogdan yerel öneriler; çıktı doğrulanır, yoksa şablon — [nasıl çalışır](docs/moduller/yapay-zeka-bileseni.md) |

## Ne yapabilirsiniz?

| Özellik | Açıklama | Belge |
|---|---|---|
| Keşfet | Haritada POI kataloğu; ilgi alanı, etiket, fiyat, yakınlık filtreleri; Türkçe duyarlı arama | [POI ve ilgi profili](docs/moduller/poi-katalogu-ilgi-profili.md) |
| İlgi profili | İlgi düzeyi (1–5), bütçe tercihi, tempo; öneriler gerekçeli puanla | aynı |
| Rota üret | Gün sayısı, saat penceresi, tempo, başlangıç noktası, "mutlaka/istemiyorum" → saatli gün gün plan | [Rota ve gün planı](docs/moduller/rota-gun-plani.md) |
| Harita | Duraklar arası gerçek yürüme yolu (openrouteservice); yoksa düz çizgi + neden | [Harita](docs/moduller/harita-entegrasyonu.md) |
| Kişisel rehber | Yapay zekâ ile her günün anlatımı, ipuçları ve öneriler | [Yapay zekâ](docs/moduller/yapay-zeka-bileseni.md) |
| Bütçe | Tahmini maliyet, bütçe sınırı ve kişi sayısı; aşımda "değiştir/çıkar" önerileri | [Bütçe optimizasyonu](docs/moduller/butce-optimizasyonu.md) |
| Gezi özeti | Metrikler, tüm günler tek haritada, dağılımlar; Excel, takvim (.ics, hatırlatmalı), JSON, PDF | [Gezi özeti](docs/moduller/gezi-ozeti.md) |
| Paylaş | Bağlantıyla salt okunur rota ve özet (ad, otel konumu, bütçe gizli) | [Güvenlik notu](docs/guvenlik-notu.md) |
| Yönetim | Kullanıcı/rol, POI ve etiket yönetimi, yapay zekâ günlüğü | — |

## Teknolojiler

| Katman | Teknoloji | Ücretsiz yayın |
|---|---|---|
| Frontend | React 18 + Vite, Leaflet + OpenStreetMap | Vercel |
| Backend | Node.js 22 + Express (REST API, katmanlı mimari) | Render ([`render.yaml`](render.yaml)) |
| Veritabanı | PostgreSQL (8 migration) | Neon |
| Harita yolu | openrouteservice (HeiGIT) Directions API | Ücretsiz anahtar |
| Yapay zekâ | Groq LLM API (`openai/gpt-oss-20b`) | Ücretsiz anahtar |

## Hızlı başlangıç (yerelde)

**Gereksinim:** Node.js 20+ (önerilen 22, bkz. `.nvmrc`), bir PostgreSQL veritabanı (ücretsiz Neon yeterli). Veritabanı olmadan da açılır: katalog örnek veriyle çalışır, rota kaydedilemez.

```bash
git clone https://github.com/diyarkaraduman73-crypto/p45-kisisellestirilmis-gezi-planlay-c-s-.git
cd p45-kisisellestirilmis-gezi-planlay-c-s-

# 1) Backend
cd backend
cp .env.example .env        # DATABASE_URL ve JWT_SECRET'ı doldurun (ayrıntı: docs/dagitim.md)
npm install
npm run check:env           # ayarlar doğru mu? (değerleri yazdırmaz)
npm run db:setup            # migration'lar + sentetik örnek veri
npm run dev                 # http://localhost:4000/api/health

# 2) Frontend (yeni terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

**Demo hesaplar** (`npm run db:setup` sonrası, hepsi sentetik, parola `Deneme1234!`): yönetici `yonetici@example.com` · gezgin `kullanici01@example.com` … `kullanici12@example.com`

## Komutlar (backend klasöründe)

| Komut | Ne yapar |
|---|---|
| `npm run dev` / `npm start` | Geliştirme (dosya değişince yeniden başlar) / yayın |
| `npm run db:migrate` · `db:seed` · `db:setup` | Migration'ları uygular · sentetik veri (`-- --reset` ile sıfırlar) · ikisi birden |
| `npm test` | 104 birim testi (veritabanı gerekmez, ~1 sn) |
| `npm run test:kapsam` | Birim testleri + kapsam raporu (Node 22+) |
| `npm run test:entegrasyon` | 21 uçtan uca + sınır durumu testi (çalışan API ve veritabanı gerekir; `API_URL=...` ile yayına karşı) |
| `npm run check:env` | Ortam değişkenlerini kontrol eder |
| `npm run check:secrets` | Depoda gizli anahtar arar |

Test sonuçları ve hata listesi: [docs/test-raporu.md](docs/test-raporu.md)

## Yayınlama

Neon (veritabanı) → Render (API, `render.yaml` ile tek tıkla) → Vercel (arayüz). Adım adım kurulum, ortam değişkenleri tablosu, yayın kontrol listesi, sorun giderme ve geri alma: **[docs/dagitim.md](docs/dagitim.md)**

> API anahtarları yalnızca Render'da ve yerel `backend/.env`'de; depoya ve tarayıcıya (`VITE_*`) asla konmaz. `npm run check:secrets` ve `vite.config.js` bunu denetler.

## Klasör yapısı

```
├── render.yaml               Render yapılandırması (backend)
├── frontend/                 React arayüzü (Vercel)
│   ├── vite.config.js        Derleme + VITE_ gizli anahtar denetimi
│   └── src/
│       ├── pages/            Keşfet, Planla, Rota, Gezi özeti, Paylaşım, Giriş, Kayıt, Profilim, Rotalarım, Yönetim
│       ├── components/       Harita, zaman çizelgesi, bütçe kartı, rehber, filtreler
│       ├── auth/ · hooks/    Oturum durumu, yönlendirici
│       └── services/api.js   Backend ile tüm iletişim
├── backend/                  REST API (Render)
│   ├── db/migrations/        Sıralı şema değişiklikleri (001–008)
│   ├── db/schema.sql         Güncel şemanın tam dökümü (otomatik)
│   ├── scripts/              migrate, seed, check-env, check-secrets
│   ├── tests/                birim/ (npm test) · entegrasyon/ (npm run test:entegrasyon)
│   └── src/
│       ├── routes/ · controllers/   SUNUM: URL eşlemeleri, istek/yanıt
│       ├── services/                İŞ: kurallar; planner, budget/, summary/, ai/, trip/ saf çekirdek modüller
│       ├── repositories/            VERİ: parametreli SQL
│       ├── middleware/              Kimlik, rol, güvenlik başlıkları, hata yönetimi
│       ├── config/                  Veritabanı, ortam kontrolü, gizli anahtar taraması
│       └── utils/                   Doğrulama, metin, token, parola, hız sınırı
└── docs/                     Belgeler (dizin: docs/README.md) ve haftalık raporlar
```

## Belgeler

| Belge | İçerik |
|---|---|
| [Mimari](docs/mimari.md) | Katmanlar, modül haritası, istek akışları |
| [Veri modeli](docs/veri-modeli.md) | ER diyagramı, tablolar, normalizasyon |
| [API](docs/api.md) | Tüm uçlar, erişim, durum kodları, örnekler |
| [Güvenlik notu](docs/guvenlik-notu.md) | Kimlik doğrulama, yetki matrisi, anahtar yönetimi |
| [Dağıtım](docs/dagitim.md) | Ortam değişkenleri, kurulum, kontrol listesi, sorun giderme |
| [Kullanılabilirlik](docs/kullanilabilirlik.md) | Erişilebilirlik iyileştirmeleri |
| [Test raporu](docs/test-raporu.md) | Test piramidi, kapsam, hata listesi |
| [Mimari kararlar](docs/mimari-kararlar.md) | 15 karar, artı/eksi ve alternatifler |
| [Final raporu](docs/final-rapor.md) | Sistem özeti, ölçüler, final doğrulama, sınırlar, gelecek çalışmalar |
| [Demo senaryosu](docs/demo-senaryosu.md) · [Sunum taslağı](docs/sunum.md) | Final demosu ve sunum |

## Haftalık ilerleme

| Hafta | Konu | Rapor |
|---|---|---|
| 3 | Kurulum, mimari ve veri modeli | [rapor](docs/haftalar/hafta-3/rapor.md) · [yapay zekâ günlüğü](docs/haftalar/hafta-3/yapay-zeka-gunlugu.md) |
| 4 | Veritabanı tasarımı ve veri erişim katmanı | [rapor](docs/haftalar/hafta-4/rapor.md) · [yapay zekâ günlüğü](docs/haftalar/hafta-4/yapay-zeka-gunlugu.md) |
| 5 | Kullanıcı yönetimi ve kimlik doğrulama | [rapor](docs/haftalar/hafta-5/rapor.md) · [yapay zekâ günlüğü](docs/haftalar/hafta-5/yapay-zeka-gunlugu.md) |
| 6 | Çekirdek Modül A: POI Kataloğu ve İlgi Profili | [rapor](docs/haftalar/hafta-6/rapor.md) · [yapay zekâ günlüğü](docs/haftalar/hafta-6/yapay-zeka-gunlugu.md) · [modül açıklaması](docs/moduller/poi-katalogu-ilgi-profili.md) |
| 7 | Çekirdek Modül B: Rota ve Gün Planı Üretimi | [rapor](docs/haftalar/hafta-7/rapor.md) · [yapay zekâ günlüğü](docs/haftalar/hafta-7/yapay-zeka-gunlugu.md) · [modül açıklaması](docs/moduller/rota-gun-plani.md) |
| 8 | **VİZE** · Ara sürüm `v0.8.0`, entegrasyon, sözlü hazırlık | [rapor](docs/haftalar/hafta-8/rapor.md) · [yapay zekâ günlüğü](docs/haftalar/hafta-8/yapay-zeka-gunlugu.md) · [demo senaryosu](docs/demo-senaryosu.md) |
| 9 | Harici API entegrasyonu: Harita | [rapor](docs/haftalar/hafta-9/rapor.md) · [yapay zekâ günlüğü](docs/haftalar/hafta-9/yapay-zeka-gunlugu.md) · [modül açıklaması](docs/moduller/harita-entegrasyonu.md) |
| 10 | Yapay zekâ bileşeni: kişisel plan ve öneri | [rapor](docs/haftalar/hafta-10/rapor.md) · [yapay zekâ günlüğü](docs/haftalar/hafta-10/yapay-zeka-gunlugu.md) · [modül açıklaması](docs/moduller/yapay-zeka-bileseni.md) |
| 11 | İleri modül: Bütçe optimizasyonu | [rapor](docs/haftalar/hafta-11/rapor.md) · [yapay zekâ günlüğü](docs/haftalar/hafta-11/yapay-zeka-gunlugu.md) · [modül açıklaması](docs/moduller/butce-optimizasyonu.md) |
| 12 | Raporlama/bildirim: Gezi özeti | [rapor](docs/haftalar/hafta-12/rapor.md) · [yapay zekâ günlüğü](docs/haftalar/hafta-12/yapay-zeka-gunlugu.md) · [modül açıklaması](docs/moduller/gezi-ozeti.md) |
| 13 | Test ve hata ayıklama | [rapor](docs/haftalar/hafta-13/rapor.md) · [yapay zekâ günlüğü](docs/haftalar/hafta-13/yapay-zeka-gunlugu.md) · [test raporu ve hata listesi](docs/test-raporu.md) |
| 14 | Dokümantasyon, arayüz iyileştirme, dağıtım hazırlığı | [rapor](docs/haftalar/hafta-14/rapor.md) · [yapay zekâ günlüğü](docs/haftalar/hafta-14/yapay-zeka-gunlugu.md) · [dağıtım](docs/dagitim.md) · [kullanılabilirlik](docs/kullanilabilirlik.md) |
| 15 | **Final** · Entegrasyon ve savunma hazırlığı, `v1.0.0` | [rapor](docs/haftalar/hafta-15/rapor.md) · [yapay zekâ günlüğü](docs/haftalar/hafta-15/yapay-zeka-gunlugu.md) · [final raporu](docs/final-rapor.md) · [sunum](docs/sunum.md) |

Her haftanın raporu ve yapay zekâ kullanım günlüğü `docs/haftalar/hafta-N/` klasöründedir. Güncel kod `main` dalındadır; her haftanın teslim edilen son hali ayrıca `hafta-N` dalında saklanır. Ara sürüm `v0.8.0`, final sürüm `v1.0.0` etiketiyle işaretlidir (`git checkout v1.0.0`).
