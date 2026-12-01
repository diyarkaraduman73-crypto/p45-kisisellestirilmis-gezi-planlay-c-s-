# API Başvuru Belgesi

Backend bir REST API'dir: JSON alır, JSON döner (dışa aktarma uçları dosya döner). Temel adres yerelde `http://localhost:4000`, yayında Render adresi.

## Genel kurallar

| Konu | Kural |
|---|---|
| Kimlik | Korumalı uçlara `Authorization: Bearer <token>` başlığı. Token `POST /api/auth/login` veya `/register` yanıtında gelir; süresi `SESSION_TTL_MINUTES` (varsayılan 120 dk). Token asla URL'de gönderilmez. |
| Gövde | `Content-Type: application/json`, en fazla 100 KB |
| Kimlikler | Pozitif tam sayı (1 – 2.147.483.647); `0x10`, `1e2`, `1.0` reddedilir |
| Tarih / saat | Tarih `YYYY-AA-GG` (takvimde olmalı), saat `SS:DD` (24 saat), saat dilimi Europe/Istanbul |
| Hata biçimi | `{ "error": "Türkçe açıklama" }`; 5xx'te iç ayrıntı gösterilmez |
| Hız sınırı | Aşılınca `429` + `Retry-After` (saniye). Harita yolu 60/dk, rehber 10 dk'da 5, dışa aktarma 20/dk |

### Durum kodları

| Kod | Anlamı | Örnek |
|---|---|---|
| 200 / 201 / 204 | Başarılı / oluşturuldu / içerik yok (silme, çıkış) | |
| 400 | Geçersiz girdi | gün sayısı 8, `format=pdf`, bozuk JSON |
| 401 | Giriş yok veya token geçersiz/süresi dolmuş | |
| 403 | Giriş var ama yetki yok | başkasının rotası, gezginin yönetim ucu |
| 404 | Kayıt yok veya paylaşım kapalı | |
| 409 | Çakışma | e-posta kayıtlı, bütçe önerisi bayat |
| 413 | Gövde 100 KB'tan büyük | |
| 429 | Hız sınırı | |
| 503 | Veritabanı bağlantısı yok (bellek modunda yazma) | |

## Uçlar

🔓 herkese açık · 🔑 giriş gerekli · 👤 kendisi veya yönetici · 🛡️ yalnızca yönetici

| Metot | Yol | Erişim | Açıklama |
|---|---|---|---|
| GET | `/api/health`, `/api/interests`, `/api/cities` | 🔓 | Durum (sürüm, veritabanı) ve referans listeleri |
| POST | `/api/auth/register`, `/api/auth/login` | 🔓 | Kayıt / giriş → `{ token, user }` |
| POST | `/api/auth/logout` | 🔑 | Oturumu sonlandırır |
| GET | `/api/auth/me` | 🔑 | Giriş yapan kullanıcı |
| POST | `/api/auth/password` | 🔑 | Parola değiştirir, diğer oturumları kapatır |
| GET | `/api/pois`, `/api/pois/:id` | 🔓 | POI kataloğu: `city`, `interests`, `tags`, `q`, `priceMax`, `lat`+`lng`+`radiusKm` |
| GET | `/api/pois/for-me` | 🔑 | İlgi profiline göre puanlı ve gerekçeli liste |
| POST / PATCH / DELETE | `/api/pois`, `/api/pois/:id` | 🛡️ | POI yönetimi (kullanılan POI silinmez, pasifleştirilir) |
| GET | `/api/tags` | 🔓 | Etiketler |
| POST / DELETE | `/api/tags`, `/api/tags/:slug` | 🛡️ | Etiket yönetimi |
| GET / PUT | `/api/profile` | 🔑 | Kendi ilgi profilim (ilgi düzeyi 1–5, bütçe, tempo) |
| GET / POST | `/api/users` | 🛡️ | Kullanıcı listesi / kullanıcı ekleme |
| GET / PATCH / DELETE | `/api/users/:id` | 👤 | Profil (tercih ve ilgileriyle) |
| PATCH | `/api/users/:id/role` | 🛡️ | Rol değiştirme |
| GET | `/api/users/:id/trips` | 👤 | Kullanıcının rotaları |
| POST | `/api/trips/plan` | 🔑 | Gün gün rota **önizlemesi** (ilgi profili + süre/mesafe kısıtları) |
| POST | `/api/trips/generate` | 🔑 | Rota üret ve kaydet |
| POST | `/api/trips` | 🔑 | Elle rota (giriş yapan adına) |
| GET / PATCH / DELETE | `/api/trips/:id` | 👤 | Rota (sahibi veya yönetici) |
| POST | `/api/trips/:id/share` | 👤 | Paylaşımı aç/kapat, bağlantıyı yenile |
| GET | `/api/trips/:id/days/:day/path` | 👤 | Günün gerçek yürüme yolu (harita servisi; yoksa düz çizgi + uyarı) |
| GET | `/api/trips/shared/:code/days/:day/path` | 🔓 | Paylaşılan rotanın günlük yolu (başlangıç noktası hariç) |
| POST | `/api/trips/:id/guide` | 👤 | Yapay zekâ ile kişisel gezi rehberi + yerel öneriler (doğrulanmış; yoksa şablon). 10 dk'da 5 |
| GET | `/api/ai-logs` | 🛡️ | Yapay zekâ kullanım günlüğü |
| POST | `/api/routing/path` | 🔑 | Önizleme için yol: `{ points: [{lat,lng}], modes }` (≤ 12 nokta, şehir içinde) |
| GET | `/api/trips/shared/:code` | 🔓 | Paylaşılan rota (yalnızca paylaşım açıksa; bütçe ve başlangıç noktası hariç) |
| GET / PUT | `/api/trips/:id/budget` | 👤 | Tahmini maliyet, bütçe durumu ve öneriler / sınır ve kişi sayısı (`?keep=3,8` ile durak korunur) |
| POST | `/api/trips/:id/budget/apply` | 👤 | Önerileri uygular: `{ steps: ["degistir:4:11"] }`; plan sunucuda yeniden hesaplanır, değiştiyse 409 |
| GET | `/api/trips/:id/summary` | 👤 | Gezi özeti: metrikler, gün tablosu, dağılımlar, uyarılar, harita verisi, maliyet |
| GET | `/api/trips/:id/export?format=csv\|ics\|json&reminder=30` | 👤 | Dışa aktarma (Excel, hatırlatmalı takvim, JSON) |
| GET | `/api/trips/shared/:code/summary`, `/api/trips/shared/:code/export` | 🔓 | Paylaşılan rotanın özeti ve dosyaları (maliyet/bütçe yok) |

Korumalı uçlara `Authorization: Bearer <token>` başlığıyla istek atılır. Ayrıntılar: [Güvenlik notu](docs/guvenlik-notu.md)

## Örnekler

```bash
API=http://localhost:4000
TOKEN=$(curl -s -X POST $API/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"kullanici01@example.com","password":"Deneme1234!"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')

# 2 günlük rota üret ve kaydet
curl -s -X POST $API/api/trips/generate -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Hafta sonu","days":2,"startDate":"2026-12-12","pace":"normal"}'

# Bütçe sınırı koy (2 kişi, 6000 TL) → maliyet ve öneriler
curl -s -X PUT $API/api/trips/12/budget -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"limit":6000,"travelers":2}'

# Takvim dosyası (30 dk önce hatırlatmalı)
curl -s -OJ "$API/api/trips/12/export?format=ics&reminder=30" -H "Authorization: Bearer $TOKEN"
```

Modüllere göre ayrıntılı istek/yanıt örnekleri: [rota](moduller/rota-gun-plani.md) · [harita](moduller/harita-entegrasyonu.md) · [yapay zekâ](moduller/yapay-zeka-bileseni.md) · [bütçe](moduller/butce-optimizasyonu.md) · [gezi özeti](moduller/gezi-ozeti.md)
