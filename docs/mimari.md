# Mimari Şema

Proje **katmanlı mimari** (sunum / iş / veri) ile kurulmuştur. Frontend ve backend ayrı klasörlerde, ayrı servislerde çalışır ve yalnızca REST API (JSON) üzerinden konuşur.

## Genel görünüm

```mermaid
flowchart LR
    U([Kullanıcı<br/>tarayıcı])

    subgraph FE["frontend/ — React + Vite (Vercel)"]
        direction TB
        P[pages/<br/>Sayfalar]
        C[components/<br/>Form, Harita]
        S[services/api.js<br/>API istemcisi]
        P --> C
        P --> S
    end

    subgraph BE["backend/ — Node.js + Express (Render)"]
        direction TB
        R[routes/ + controllers/<br/>SUNUM katmanı]
        SV[services/<br/>İŞ katmanı]
        RP[repositories/<br/>VERİ katmanı]
        R --> SV --> RP
    end

    DB[(PostgreSQL<br/>Neon)]
    OSM[[OpenStreetMap<br/>harita karoları]]
    LLM[[Groq LLM API<br/>kişisel gezi rehberi - H10]]
    ORS[[openrouteservice<br/>yürüme yolu - H9]]

    U --> FE
    S -- "HTTPS / JSON" --> R
    RP -- SQL --> DB
    C -. harita .-> OSM
    SV -- "HTTPS, anahtar sunucuda" --> LLM
    SV -- "HTTPS, anahtar sunucuda" --> ORS
```

## Katmanların sorumlulukları

| Katman | Klasör | Ne yapar | Ne yapmaz |
|---|---|---|---|
| **Sunum (API)** | `backend/src/routes`, `backend/src/controllers` | URL'i karşılar, istek parametrelerini okur, JSON yanıt ve HTTP durum kodu döner | İş kuralı içermez, SQL yazmaz |
| **Yetkilendirme** | `backend/src/middleware/auth.js` | Token'ı doğrular (401), rolü kontrol eder (403); istek controller'a ulaşmadan çalışır | Sahiplik kuralı servis katmanındadır |
| **İş (servis)** | `backend/src/services` | Doğrulama, iş kuralları, rota üretimi (H7), harita servisi (H9) ve yapay zekâ çağrısı + çıktı doğrulama (H10) | HTTP'yi (`req/res`) ve SQL'i bilmez |
| **Veri (repository)** | `backend/src/repositories`, `backend/src/config/db.js` | Parametreli SQL ile CRUD, transaction (`withTransaction`); DB yoksa okumalar seed verisinden | İş kuralı içermez |
| **Sunum (arayüz)** | `frontend/src/pages`, `frontend/src/components` | Ekranlar ve tekrar kullanılabilir bileşenler | Doğrudan `fetch` yapmaz |
| **İstemci servis** | `frontend/src/services` | Backend ile tüm iletişim | Arayüz çizmez |

Bir isteğin akışı (örnek: `GET /api/pois?interests=tarih`):

```mermaid
sequenceDiagram
    participant F as Frontend (HomePage)
    participant Rt as routes/pois.js
    participant Ct as poiController
    participant Sv as poiService
    participant Rp as poiRepository
    participant D as PostgreSQL
    F->>Rt: GET /api/pois?interests=tarih
    Rt->>Ct: listPois(req, res)
    Ct->>Sv: listPois({ interests: "tarih" })
    Sv->>Sv: ilgi alanı geçerli mi? (iş kuralı)
    Sv->>Rp: findMany({ interests: ["tarih"] })
    Rp->>D: SELECT ... JOIN interests ...
    D-->>Rp: satırlar
    Rp-->>Sv: POI listesi
    Sv-->>Ct: POI listesi
    Ct-->>F: 200 OK + JSON
```

## Modül haritası (v0.14)

Her modülün **çekirdek mantığı veritabanı ve HTTP bilmeyen saf fonksiyonlarda**; servis dosyası yalnızca doğrulama, sahiplik ve veri erişimini birleştirir. Bu sayede çekirdekler birim testli (%100'e yakın), servisler entegrasyon testli.

```mermaid
flowchart TB
    subgraph SV["services/ — İŞ katmanı"]
        AUTH[authService · userService<br/>H5]
        POI[poiService · profileService<br/>H6: katalog, ilgi profili, puan]
        RP[routePlanService<br/>H7: parametreler R1–R9]
        TS[tripService<br/>sahiplik, paylaşım, gün planı]
        RT[routingService<br/>H9: harita yolu]
        AI[aiGuideService<br/>H10: rehber Y1–Y8]
        BS[budgetService<br/>H11: B1–B8]
        SS[summaryService<br/>H12: Ö1–Ö5]
    end
    subgraph CORE["saf çekirdekler (birim testli)"]
        PL[planner.js<br/>çapa · açgözlü · 2-opt · çizelge]
        AIC[ai/<br/>istem · doğrulayıcı · yedek]
        BC[budget/<br/>maliyet · optimizasyon · girdi]
        SC[summary/<br/>toplulaştırma · CSV/ics/JSON]
        TI[trip/dayPlanInput<br/>H13]
    end
    RP --> PL
    TS --> TI
    AI --> AIC
    BS --> BC
    BS -->|schedule| PL
    SS --> SC
    SS -->|maliyet| BC
    BS --> TS
    SS --> TS
    AI --> TS
    RP --> POI
    BS --> POI
    AI --> POI
```

Örnek akış — bütçe önerisini uygulama (H11, B6):

```mermaid
sequenceDiagram
    participant F as BudgetPanel
    participant C as tripController
    participant B as budgetService
    participant O as budgetOptimizer (saf)
    participant R as tripRepository
    F->>C: POST /trips/12/budget/apply { steps: ["cikar:10:"] }
    C->>B: applyBudget(actor, 12, body)
    B->>R: findById(12) + sahiplik (403?)
    B->>O: optimizeBudget(plan, katalog, ctx) — aynı girdi, yeniden
    O-->>B: adımlar + yeni plan
    B->>B: imzalar istemcininkiyle aynı mı? değilse 409
    B->>R: update(12, days) — tek transaction, eski rehber silinir
    B-->>F: { trip, applied, budget }
```

## Neden katmanlı mimari?

- **Sorumlulukların ayrılması:** Her dosyanın tek bir işi var; hata ararken nereye bakılacağı bellidir.
- **Değiştirilebilirlik:** Veritabanı değişirse yalnızca `repositories/` değişir. Nitekim şu anda DB bağlı değilken repository'ler seed verisinden okuyor ve üst katmanlar bunu fark etmiyor.
- **Test edilebilirlik:** Servisler HTTP'den bağımsız olduğu için tek başına test edilebilir; `app.js` sunucuyu başlatmadan dışa aktarılır.
- **Ölçeklenen proje için uygun:** Rota üretimi ve yapay zekâ gibi karmaşık mantık sonraki haftalarda `services/` altına eklenecek, controller'lar ince kalacak.

**Değerlendirilen alternatifler:** *MVC* (sunucu tarafında görünüm üretir; biz arayüzü ayrı React uygulamasında yaptığımız için uygun değil), *tek dosyada her şey* (küçük projede hızlı ama büyüdükçe yönetilemez — sık yapılan hata), *mikroservis* (bu ölçek için gereksiz karmaşık ve ücretsiz barındırmada birden fazla servis uyku/soğuk başlatma sorunu yaratır).

## Barındırma (tamamen ücretsiz)

| Parça | Servis | Not |
|---|---|---|
| Frontend | Vercel | `frontend/` kök klasör, her push'ta otomatik yayın |
| Backend | Render (Free web service) | `backend/` kök klasör; 15 dk boşta kalınca uyur, ilk istek ~1 dk sürebilir |
| Veritabanı | Neon (Free) | Kalıcı ücretsiz PostgreSQL |
| Harita | OpenStreetMap + Leaflet | Anahtar gerekmez |
| Yapay zekâ | Groq (Free) | Kişisel gezi rehberi (H10); anahtar yoksa şablon |
| Yol | openrouteservice (HeiGIT) | Yürüme yolu (H9); anahtar yoksa düz çizgi |

Kurulum, ortam değişkenleri ve yayın kontrol listesi: [dagitim.md](dagitim.md)
