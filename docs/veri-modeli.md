# Veri Modeli ve ER Diyagramı

Şema migration'larla kurulur: [`backend/db/migrations/`](../backend/db/migrations/) · Güncel tam döküm: [`backend/db/schema.sql`](../backend/db/schema.sql)

## ER diyagramı

```mermaid
erDiagram
    USERS ||--o| USER_PREFERENCES : "sahiptir (1-1)"
    USERS ||--o{ SESSIONS : "oturum açar (1-N)"
    USERS ||--o{ USER_INTERESTS : "seçer"
    INTERESTS ||--o{ USER_INTERESTS : "seçilir"
    INTERESTS ||--o{ POIS : "sınıflandırır (1-N)"
    CITIES ||--o{ POIS : "barındırır (1-N)"
    CITIES ||--o{ TRIPS : "hedefidir"
    USERS ||--o{ TRIPS : "oluşturur (1-N)"
    TRIPS ||--|{ DAY_PLANS : "günlere bölünür (1-N)"
    DAY_PLANS ||--o{ DAY_PLAN_ITEMS : "durak içerir"
    POIS ||--o{ DAY_PLAN_ITEMS : "durak olur"
    USERS |o--o{ AI_LOGS : "yapay zekâ kullanır"
    TRIPS |o--o{ AI_LOGS : "rehberi üretilir"
    POIS ||--o{ POI_TAGS : "etiketlenir"
    TAGS ||--o{ POI_TAGS : "N-N"

    USERS {
        int id PK
        varchar full_name
        varchar email UK
        varchar password_hash
        varchar role "gezgin|yonetici"
        smallint failed_login_count
        timestamptz locked_until
        timestamptz last_login_at
        timestamptz created_at
    }
    SESSIONS {
        uuid id PK "JWT jti"
        int user_id FK
        timestamptz created_at
        timestamptz expires_at
        timestamptz revoked_at
        varchar user_agent
    }
    USER_PREFERENCES {
        int user_id PK,FK
        varchar budget "dusuk|orta|yuksek"
        varchar pace "sakin|normal|yogun"
        varchar language
    }
    INTERESTS {
        int id PK
        varchar slug UK
        varchar name
    }
    USER_INTERESTS {
        int user_id PK,FK
        int interest_id PK,FK
        smallint weight "1-5 ilgi düzeyi"
    }
    TAGS {
        int id PK
        varchar slug UK
        varchar name
    }
    POI_TAGS {
        int poi_id PK,FK
        int tag_id PK,FK
    }
    CITIES {
        int id PK
        varchar name
        varchar country
        float center_lat
        float center_lng
        smallint radius_km
    }
    POIS {
        int id PK
        int city_id FK
        int interest_id FK
        varchar name
        text description
        float lat
        float lng
        smallint visit_minutes
        smallint price_level "0-3"
        varchar district
        varchar address
        bool is_active
        int created_by FK
    }
    TRIPS {
        int id PK
        int user_id FK
        int city_id FK
        varchar title
        date start_date
        smallint day_count "1-14"
        varchar share_code UK
        bool is_public
        bool generated
        varchar pace
        time day_start
        time day_end
        float start_lat
        float start_lng
        jsonb ai_guide
        int budget_limit "NULL veya 1-10M TL"
        smallint travelers "1-20"
        timestamptz created_at
        timestamptz updated_at
    }
    AI_LOGS {
        int id PK
        int user_id FK
        int trip_id FK
        varchar feature
        varchar model
        varchar prompt_version
        varchar status
        int latency_ms
        jsonb issues
        timestamptz created_at
    }
    DAY_PLANS {
        int id PK
        int trip_id FK
        smallint day_number
        text summary
    }
    DAY_PLAN_ITEMS {
        int id PK
        int day_plan_id FK
        int poi_id FK
        smallint visit_order
        time start_time
        time end_time
        smallint travel_minutes
        numeric travel_km
        varchar travel_mode
        text note
    }
```

## Varlıklar

| Varlık | Tablo | Açıklama |
|---|---|---|
| **Kullanıcı** | `users`, `user_preferences`, `sessions` | Gezgin/yönetici, tercihler ve açık oturumlar (Hafta 5) |
| **İlgi** | `interests`, `user_interests` | İlgi alanı kataloğu ve kullanıcının seçtikleri |
| **POI** | `pois`, `cities`, `tags`, `poi_tags` | Gezilecek noktalar, şehir (merkez + yarıçap), etiketler (Hafta 6) |
| **Rota** | `trips` | Kullanıcının bir şehir için oluşturduğu gezi; üretim parametreleri ve paylaşım ayarı (Hafta 7) |
| **Gün planı** | `day_plans`, `day_plan_items` | Rotanın her günü; sıralı, saatli duraklar ve önceki noktadan yol süresi/mesafesi (Hafta 7) |
| **Yapay zekâ** | `trips.ai_guide`, `ai_logs` | Rotanın son kişisel rehberi (JSONB) ve her yapay zekâ çağrısının günlüğü: model, istem sürümü, doğrulama durumu, süre (Hafta 10). `ai_guide` JSONB çünkü biçimi istem sürümüyle değişebilir ve hep bütün olarak okunur/yazılır; sorgulanan alanlar (`ai_logs.status`, `created_at`) ise ayrı sütun |
| **Bütçe** | `trips.budget_limit`, `trips.travelers` | Rotanın toplam bütçe sınırı ve kişi sayısı (Hafta 11). **Maliyetin kendisi saklanmaz**: fiyat seviyesi, plan ve varsayımlardan her istekte hesaplanır; saklansaydı plan veya katalog değişince bayat kalırdı (türetilmiş veri tekrarı) |

## İlişki türleri

| Tür | Örnek | Nasıl kuruldu |
|---|---|---|
| **1-1** | Kullanıcı ↔ Tercihler | `user_preferences.user_id` hem PK hem FK; bir kullanıcının en fazla bir tercih satırı olabilir |
| **1-N** | Kullanıcı → Rotalar, Rota → Gün planları, Şehir → POI'ler | "Çok" tarafına FK eklendi (`trips.user_id`, `day_plans.trip_id`, `pois.city_id`) |
| **N-N** | Kullanıcı ↔ İlgi, Gün planı ↔ POI | Ara tablo: `user_interests` (bileşik PK), `day_plan_items` (+ sıra, saat, not) |

## Birincil ve yabancı anahtarlar

- Her bağımsız varlık (`users`, `interests`, `cities`, `pois`, `trips`, `day_plans`, `day_plan_items`) **yapay birincil anahtar** (`SERIAL id`) taşır: ad veya e-posta değişebilir, sayı değişmez; birleştirmeler (JOIN) hızlı olur.
- `user_interests` ayrı bir `id` taşımaz; **bileşik PK** `(user_id, interest_id)` aynı ilginin iki kez eklenmesini engeller.
- `user_preferences` birincil anahtarı olarak `user_id`'yi kullanır; 1-1 ilişkiyi veritabanı seviyesinde garanti eder.
- **Doğal benzersiz anahtarlar** `UNIQUE` ile korunur: `users.email`, `interests.slug`, `trips.share_code`, `(trip_id, day_number)`, `(day_plan_id, visit_order)`.
- `ON DELETE CASCADE`: kullanıcı silinince rotaları, rota silinince gün planları da silinir. POI silinmesi ise plan öğeleri varken engellenir (veri kaybını önlemek için).

## Normalizasyon

- **1NF:** Her hücrede tek (atomik) değer var. İlgi alanları ilk taslakta `profiles.interests TEXT[]` dizisiydi; bu 1NF'yi bozduğu için `user_interests` ara tablosuna taşındı. Bir günün durakları da tek metin alanında değil, `day_plan_items` satırlarında.
- **2NF:** Bileşik anahtarlı tablolarda anahtarın yalnızca bir parçasına bağlı sütun yok. `user_interests` sadece anahtardan oluşur; durak sırası (`visit_order`) gibi bilgiler ancak hem gün planına hem POI'ye bağlı olduğundan `day_plan_items`'ta durur.
- **3NF:** Anahtar olmayan sütunlar arasında geçişli bağımlılık yok. Şehir bilgisi (ad, ülke) POI ve rotalarda tekrar edilmek yerine `cities` tablosuna ayrıldı; ilgi alanı adı POI'de değil `interests`'te tutuluyor. POI'nin şehri değişirse tek bir FK güncellenir.

> Bilinçli istisna: `trips.day_count` gün planı satırlarından türetilebilir, ancak rota oluşturulurken gün planları henüz üretilmemiş olabilir; kullanıcının istediği süreyi saklamak için tutulur.
