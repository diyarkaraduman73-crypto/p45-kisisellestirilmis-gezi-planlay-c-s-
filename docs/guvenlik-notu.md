# Güvenlik Notu (Hafta 5)

Bu not, uygulamanın kimlik doğrulama ve yetkilendirme tasarımını, alınan önlemleri ve bilinen sınırları özetler.

## 1. Kimlik doğrulama akışı

```mermaid
sequenceDiagram
    participant T as Tarayıcı
    participant A as API
    participant D as PostgreSQL
    T->>A: POST /api/auth/login {email, parola}
    A->>D: kullanıcıyı ve parola özetini bul
    A->>A: scrypt(parola, tuz) == özet ? (sabit süreli karşılaştırma)
    A->>D: INSERT sessions (jti, son kullanma)
    A-->>T: { token (JWT), user }
    T->>A: GET /api/users/5/trips  + Authorization: Bearer <token>
    A->>A: imza + süre doğrula
    A->>D: oturum (jti) iptal edilmemiş ve süresi dolmamış mı?
    A->>A: rol / sahiplik kontrolü
    A-->>T: 200 veya 401 / 403
    T->>A: POST /api/auth/logout
    A->>D: UPDATE sessions SET revoked_at = NOW()
```

## 2. Alınan önlemler

| Tehdit | Önlem | Nerede |
|---|---|---|
| Veritabanı sızarsa parolaların okunması | Parolalar düz metin değil, **kullanıcı başına rastgele tuzlu scrypt** özeti | `utils/password.js` |
| Rainbow table / aynı parolaların fark edilmesi | Her kullanıcıya ayrı 16 baytlık tuz | `utils/password.js` |
| Kaba kuvvet ile parola deneme | 5 hatalı denemede hesap 15 dk kilitlenir, açık oturumları kapatılır | `authService.login` |
| Kullanıcı (e-posta) keşfi | "E-posta yok" ve "parola yanlış" için **aynı mesaj**; olmayan e-postada da sahte özetle aynı süre harcanır | `authService.login` |
| Zayıf parola | En az 8 karakter, harf + rakam (sunucuda zorunlu, arayüzde ipucu) | `passwordProblem` |
| Token sahteciliği / rol yükseltme | HMAC-SHA256 imza; `alg: none` reddedilir; imza sabit süreli karşılaştırılır | `utils/jwt.js` |
| Çalınan token'ın süresiz kullanımı | Token 120 dk geçerli **ve** her istekte oturum kaydı kontrol edilir; çıkışta iptal edilir | `sessions` tablosu |
| Parola değişince eski cihazlar | Parola değişince diğer tüm oturumlar kapatılır | `authService.changePassword` |
| Rol değişikliğinin gecikmesi | Rol token'dan değil, her istekte veritabanından okunur | `authService.authenticate` |
| Kendi kendine yönetici olma | Kayıtta rol istekten okunmaz (hep `gezgin`); rol yalnızca yönetici ucu ile değişir | `register`, `/users/:id/role` |
| Başkasının verisine erişim (IDOR) | Rota/profil işlemlerinde **sahiplik kontrolü**: sahibi değilse 403 | `tripService.loadOwned`, `assertSelfOrAdmin` |
| Gövdeye başka `userId` yazıp onun adına işlem | Rota her zaman giriş yapan kullanıcı adına oluşturulur | `tripService.createTrip` |
| Yönetici kalmaması | Son yönetici silinemez, yönetici kendi yetkisini düşüremez | `userService` |
| Yalnızca arayüzde yetki kontrolü | Tüm kontroller **sunucuda**; arayüzdeki gizleme sadece kolaylık | `middleware/auth.js` |
| SQL enjeksiyonu | Tüm sorgular parametreli (`$1, $2`) | `repositories/` |
| Gizli anahtarın depoya sızması | `JWT_SECRET` yalnızca ortam değişkeninde; üretimde yoksa sunucu başlamaz | `config/env.js`, `.gitignore` |
| Clickjacking, MIME sniffing, önbellekte token | `X-Frame-Options: DENY`, `nosniff`, `Cache-Control: no-store` | `middleware/security.js` |
| Aşırı büyük istek gövdesi | JSON gövde sınırı 100 KB | `app.js` |

## 3. Rol tabanlı erişim matrisi

| Uç | Ziyaretçi | Gezgin | Yönetici |
|---|---|---|---|
| `GET /api/pois`, `/interests`, `/cities` | ✔ | ✔ | ✔ |
| `GET /api/trips/shared/:code` | ✔ | ✔ | ✔ |
| `POST /api/auth/register`, `/login` | ✔ | ✔ | ✔ |
| `GET /api/auth/me`, `POST /logout`, `/password` | 401 | ✔ | ✔ |
| `POST /api/trips` | 401 | ✔ (kendi adına) | ✔ |
| `GET/PATCH/DELETE /api/trips/:id` | 401 | yalnızca kendi rotası, diğerleri 403 | ✔ tümü |
| `GET/PUT /api/trips/:id/budget`, `POST .../budget/apply` (H11) | 401 | yalnızca kendi rotası, diğerleri 403 | ✔ tümü |
| `GET/PATCH/DELETE /api/users/:id`, `/:id/trips` | 401 | yalnızca kendisi | ✔ tümü |
| `GET/POST /api/users`, `PATCH /api/users/:id/role` | 401 | 403 | ✔ |
| `POST/PATCH/DELETE /api/pois` | 401 | 403 | ✔ |

| Arayüz sayfası | Ziyaretçi | Gezgin | Yönetici |
|---|---|---|---|
| Keşfet `#/` | ✔ | ✔ | ✔ |
| Rotalarım `#/rotalarim` | giriş sayfasına yönlendirilir | ✔ | ✔ |
| Yönetim `#/yonetim` | giriş sayfasına yönlendirilir | 403 sayfası | ✔ |

## 4. Bilinçli tercihler ve bilinen sınırlar

- **scrypt vs bcrypt/argon2:** Üçü de amaca uygun, yavaş "parola özetleme" algoritmalarıdır. scrypt Node.js ile yerleşik geldiği için ek paket gerekmedi. MD5/SHA-256 gibi hızlı özetler parola için uygun **değildir**.
- **Token nerede saklanıyor?** Tarayıcıda `sessionStorage`'da (sekme kapanınca silinir) ve `Authorization` başlığıyla gönderiliyor. Böylece CSRF saldırısı (tarayıcının çerezi otomatik göndermesi) riski yok. Dezavantajı: sayfada bir XSS açığı olursa JavaScript token'ı okuyabilir. React çıktıyı varsayılan olarak kaçışladığı ve `dangerouslySetInnerHTML` kullanılmadığı için risk düşük tutuldu. Daha güçlü alternatif `HttpOnly; Secure; SameSite` çerezdir; ancak frontend (Vercel) ve backend (Render) farklı alan adlarında olduğundan üçüncü taraf çerez kısıtlamaları ve CSRF koruması ek iş gerektirir.
- **JWT + sunucu oturumu birlikte:** Saf JWT "durumsuzdur" ve süresi dolana kadar iptal edilemez. Her isteğe küçük bir oturum sorgusu ekleyerek çıkış ve zorla oturum kapatma desteklendi; bedeli istek başına bir indeksli SELECT.
- **Hesap kilitleme kötüye kullanılabilir:** Saldırgan başkasının e-postasıyla 5 kez yanlış deneyip hesabı 15 dk kilitleyebilir. İleride IP bazlı hız sınırlaması (rate limit) ve CAPTCHA eklenebilir.
- **CORS:** Yayında `CORS_ORIGIN` yalnızca Vercel adresine ayarlanmalı (`*` bırakılmamalı).
- **Henüz yok:** e-posta doğrulama, parola sıfırlama e-postası, iki adımlı doğrulama, denetim günlüğü (audit log).

## 5. OWASP Top 10 ile ilişki

| OWASP (2021) | Bu projede |
|---|---|
| A01 Broken Access Control | Rol + sahiplik kontrolleri sunucuda, 401/403 ayrımı |
| A02 Cryptographic Failures | Tuzlu scrypt, HMAC imzalı token, gizli anahtar ortam değişkeninde |
| A03 Injection | Parametreli SQL |
| A04 Insecure Design | Son yönetici koruması, kayıtta rol atanamaması |
| A05 Security Misconfiguration | Güvenlik başlıkları, `X-Powered-By` kapalı, üretimde zayıf anahtarla başlamama |
| A07 Identification and Authentication Failures | Parola politikası, kilitleme, genel hata mesajı, oturum süresi ve iptali |

## 6. Harici API anahtarları (Hafta 9–10)

| Kural | Nasıl uygulandı |
|---|---|
| Anahtar depoda değil | `ORS_API_KEY` yalnızca `backend/.env` (yerel) ve Render → Environment'ta; `.gitignore` `.env` dosyalarını dışlar, `.env.example`'da boş |
| Anahtar tarayıcıda değil | Tarayıcı harita servisiyle **doğrudan konuşmaz**; `/api/routing/path` ve `/api/trips/:id/days/:n/path` sunucumuz üzerinden gider. `VITE_` ile başlayan değişkenler derlenmiş JS'e gömüldüğü için anahtar asla `VITE_*` olarak tanımlanmaz |
| Anahtar URL'de değil | `Authorization` başlığında gönderilir; URL'de olsaydı vekil/sunucu kayıtlarına düşebilirdi |
| Anahtar hata mesajında/kayıtta değil | `httpClient` hata mesajına yalnızca alan adını yazar; `/api/health` yalnızca "ayarlı mı" bilgisini döner |
| Servisimiz başkalarına bedava vekil olmasın | Uçlar giriş veya paylaşım kodu ister; kullanıcı/IP başına dakikada 60 istek; nokta sayısı ≤ 12 ve şehir hizmet alanı içinde |
| Kotayı korumak | Dışarıya dakikada en fazla 30 istek (plan sınırı 40/dk, 2000/gün), aynı yol 24 saat önbellekte |
| Anahtar sızarsa | HeiGIT panelinden anahtarı iptal edip yenisini Render'a gir; kod değişikliği gerekmez |
| Yapay zekâ anahtarı (H10) | `GROQ_API_KEY` aynı kurallarla: yalnızca sunucuda, `Authorization: Bearer` başlığında; `/api/health` yalnızca model adını gösterir |

### Yapay zekâya giden veri (Hafta 10)

- Gönderilen: şehir, gün sayısı, tempo, bütçe, ilgi düzeyleri, plandaki ve katalogdaki **herkese açık** mekân bilgileri.
- Gönderilmeyen: ad, e-posta, kullanıcı kimliği, başlangıç (otel) konumu, rota başlığı (`yapay-zeka.test.js` ile doğrulanır).
- Model çıktısı **güvenilmeyen girdi** gibi işlenir: HTML/markdown/web adresi temizlenir, kimlikler plan/katalogla karşılaştırılır (D1–D8); arayüz metni React ile düz metin olarak basar (`dangerouslySetInnerHTML` yok).
- Maliyet/kötüye kullanım: kullanıcı başına 10 dakikada 5 üretim, dışarıya dakikada 20 istek.
- `ai_logs` istemin kendisini değil sürümünü ve SHA-256 özetini saklar; kayıtları yalnızca yönetici görür.

### Bütçe verisi (Hafta 11)

- Bütçe sınırı ve kişi sayısı kişisel bilgi sayılır: yalnızca rota sahibi ve yönetici görür; paylaşım sayfasında ve `/api/trips/shared/:code` yanıtında **yer almaz** (entegrasyon testi 9d).
- Öneri uygulanırken istemciden plan, fiyat veya tasarruf tutarı **alınmaz**; istemci yalnızca gördüğü önerilerin imzasını gönderir, sunucu aynı girdilerle yeniden hesaplar ve imzalar tutmazsa 409 döner. Böylece kullanıcı bütçe kurallarını atlatan bir plan (ör. pasif POI, pencere dışı saat) kaydedemez.

### Dışa aktarma (Hafta 12)

- İndirme `fetch` + `Authorization` başlığıyla yapılır; token URL'ye konmaz. Yanıtlar `Cache-Control: no-store`.
- CSV formül enjeksiyonu: `=`, `+`, `-`, `@` ile başlayan hücreler `'` ile etkisizleştirilir. Dosya adı yalnızca `[a-z0-9-]`.
- Paylaşılan rotanın özeti/dosyalarında sahip, otel konumu, bütçe ve maliyet yok. Dışa aktarma dakikada 20.

### Girdi sağlamlığı (Hafta 13)

- Kimlikler katı doğrulanır (yalnızca rakam, INTEGER aralığı); `LIKE` joker karakterleri kaçışlanır; gün planında her seviyede tür kontrolü; metin alanlarında uzunluk sınırı. Ayrıntı: [test-raporu.md](test-raporu.md).
- İki kullanıcıyla IDOR testi: 13 uçta başkasının rotasına 403, girişsiz 401.

## 7. Gizli bilgi yönetimi (Hafta 14)

| Önlem | Nasıl |
|---|---|
| Depoya girmeden yakala | `npm run check:secrets`: izlenen dosyalarda Groq/OpenAI/ORS/GitHub anahtarı, parolalı veritabanı adresi, özel anahtar ve depoya girmiş `.env` arar (birim testli) |
| Tarayıcıya gömme | `vite.config.js`: adında KEY/SECRET/TOKEN/PASSWORD geçen `VITE_` değişkeni varsa derleme durur |
| Yanlış ayarla yayın | Sunucu başlarken `checkEnv`: yayında `JWT_SECRET` (≥ 32) ve `CORS_ORIGIN` zorunlu, biçimler doğrulanır; hata varsa başlamaz. Kontrol değerleri asla yazdırmaz |
| Yapılandırma kod olarak | `render.yaml`: gizli değerler `sync: false` (panelden), `JWT_SECRET` Render tarafından üretilir |
| Sızarsa | Anahtar servis panelinden iptal edilip yenilenir (git geçmişinden silmek yetmez); ayrıntı: [dagitim.md](dagitim.md) |

