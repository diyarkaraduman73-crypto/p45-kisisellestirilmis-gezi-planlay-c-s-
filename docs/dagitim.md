# Dağıtım ve Ortam Değişkenleri

Uygulama üç ücretsiz servise dağıtılır: **Neon** (PostgreSQL), **Render** (backend API), **Vercel** (frontend). Gizli anahtarlar yalnızca Render panelinde ve yerel `backend/.env` dosyasında durur; depoya ve tarayıcıya gitmez.

```mermaid
flowchart LR
    U([Tarayıcı]) -->|HTTPS| V[Vercel<br/>frontend/dist]
    U -->|HTTPS + Bearer token| R[Render<br/>backend · Node 22]
    R -->|SSL| N[(Neon<br/>PostgreSQL)]
    R -->|ORS_API_KEY| O[[openrouteservice]]
    R -->|GROQ_API_KEY| G[[Groq LLM]]
```

## 1. Ortam değişkenleri

### Backend (`backend/.env` yerelde · Render → Environment yayında)

| Değişken | Zorunlu | Gizli | Açıklama |
|---|---|---|---|
| `NODE_ENV` | yayında `production` | | Yayında zayıf ayarla başlamayı engeller |
| `PORT` | | | Render kendisi verir; yerelde 4000 |
| `DATABASE_URL` | yayında | ✔ | Neon bağlantı adresi (`postgresql://…?sslmode=require`). Boşsa API bellek modunda çalışır, rota kaydedilemez |
| `JWT_SECRET` | yayında | ✔ | En az 32 karakter rastgele. Üret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `SESSION_TTL_MINUTES` | | | 5–1440, varsayılan 120 |
| `CORS_ORIGIN` | yayında | | Vercel adresi, sonda `/` olmadan; birden fazlaysa virgülle |
| `ORS_API_KEY` | | ✔ | Harita yürüme yolu (H9). Boşsa düz çizgi |
| `ORS_API_URL` | | | Varsayılan `https://api.heigit.org/openrouteservice` |
| `GROQ_API_KEY` | | ✔ | Yapay zekâ rehberi (H10). Boşsa şablon rehber |
| `GROQ_MODEL`, `GROQ_API_URL` | | | Varsayılan `openai/gpt-oss-20b`, `https://api.groq.com/openai/v1` |
| `AI_TIMEOUT_MS` | | | 1000–120000, varsayılan 20000 |

Bu tablo koddaki tek kaynakla aynıdır: `backend/src/config/envCheck.js` → `ENV_VARS`.

### Frontend (`frontend/.env` yerelde · Vercel → Environment Variables yayında)

| Değişken | Açıklama |
|---|---|
| `VITE_API_URL` | Render adresi, ör. `https://gezi-planlayici-api.onrender.com` |

> ⚠ `VITE_` ile başlayan her değişken derlenmiş JavaScript'e **gömülür** ve herkes okuyabilir. Adında KEY/SECRET/TOKEN/PASSWORD geçen bir `VITE_` değişkeni varsa `vite.config.js` derlemeyi durdurur.

### Kontrol komutları (backend klasöründe)

| Komut | Ne yapar |
|---|---|
| `npm run check:env` | Değişkenlerin ayarlı/geçerli olduğunu kontrol eder; **değerleri yazdırmaz**. Yayın ayarını denemek için `NODE_ENV=production npm run check:env` |
| `npm run check:secrets` | Git'in izlediği tüm dosyalarda gizli anahtar (Groq, OpenAI, ORS, GitHub token, parolalı veritabanı adresi, özel anahtar) ve depoya girmiş `.env` dosyası arar |

Sunucu başlarken aynı kontrol otomatik çalışır: geliştirmede uyarı verir, **yayında hata varsa sunucu başlamaz** ve Render kaydında nedeni görünür (ör. `✖ CORS_ORIGIN yayında zorunlu`).

## 2. İlk kurulum (bir kez)

1. **Neon:** neon.tech → New Project → bölge Frankfurt → *Connection string* kopyala.
   Yerelde `backend/.env` → `DATABASE_URL=...`, sonra `cd backend && npm install && npm run db:setup` (migration'lar 001–008 + sentetik veri).
2. **Render (API + site birlikte):** New → **Blueprint** → bu depo. `render.yaml` iki servis kurar: `gezi-planlayici-api` (Node) ve `gezi-planlayici` (statik site). API her açılışta `npm run start:render` ile önce yeni migration'ları, tablo boşsa örnek veriyi yükler; bu yüzden Neon'a elle komut çalıştırmak gerekmez. Formda: `DATABASE_URL` = Neon adresi, `CORS_ORIGIN` = sitenin adresi, `VITE_API_URL` = API'nin adresi. (Vercel'i tercih edersen 3. adım.)
   Ayrıntı: Kökteki [`render.yaml`](../render.yaml) servisi tanımlar (Node 22, `backend` klasörü, sağlık kontrolü `/api/health`, `JWT_SECRET` otomatik üretilir). Panelde `DATABASE_URL`, `CORS_ORIGIN` (henüz bilinmiyorsa sonra), isteğe bağlı `ORS_API_KEY` ve `GROQ_API_KEY` girilir.
   Blueprint kullanmadan: New → Web Service → *Root Directory* `backend`, *Build* `npm install`, *Start* `npm start`, *Health Check Path* `/api/health`, plan Free.
3. **Vercel:** New Project → bu depo → *Root Directory* `frontend` (Vite otomatik) → `VITE_API_URL` = Render adresi → Deploy.
4. Vercel adresini Render'da `CORS_ORIGIN`'e yaz → Render yeniden başlar.

## 3. Her yayında kontrol listesi

- [ ] `npm test` yeşil (backend)
- [ ] `npm run check:secrets` → gizli anahtar yok
- [ ] Yeni migration varsa **önce** Neon'a uygula: `npm run db:migrate` (yerelden, `DATABASE_URL` Neon'u gösterirken). Migration'lar sıralı ve tekrar çalıştırmaya dayanıklı; uygulananlar `schema_migrations` tablosunda
- [ ] `backend/package.json` ve `frontend/package.json` sürümü artırıldı, `CHANGELOG.md` güncel
- [ ] `main`'e birleştir → Render ve Vercel otomatik yayınlar
- [ ] `https://<render>/api/health` → `"status":"ok"`, beklenen `version`, `"database":"postgres"`
- [ ] Sitede üst çubuktaki sürüm rozeti turuncu değil (arayüz ve API aynı sürümde)
- [ ] İsteğe bağlı: `API_URL=https://<render> npm run test:entegrasyon`
- [ ] Sürümü etiketle: `git tag -a vX.Y.Z -m "..." && git push origin vX.Y.Z`

## 4. Sık karşılaşılan sorunlar

| Belirti | Neden | Çözüm |
|---|---|---|
| Sitede "Sunucuya ulaşılamadı" | Render uykuda (15 dk boşta kalınca) | ~1 dk bekleyip yenile; sunumdan önce siteyi bir kez aç |
| Tarayıcı konsolunda CORS hatası | `CORS_ORIGIN` Vercel adresiyle aynı değil | Adresi `https://` ile, sonda `/` olmadan yaz; önizleme adresleri için virgülle ekle |
| Sürüm rozeti turuncu "≠ API" | Vercel yeni, Render eski sürümde (ya da tersi) | Render → Manual Deploy; derleme kaydını kontrol et |
| Render kaydında `✖ JWT_SECRET ...` ve servis başlamıyor | Yayında zorunlu değişken eksik/kısa | Render → Environment; `npm run check:env` ile yerelde aynı ayarı dene |
| `relation "..." does not exist` | Migration uygulanmamış | `npm run db:migrate` (Neon'u gösteren `DATABASE_URL` ile) |
| Harita düz çizgi, rehber "şablon" | `ORS_API_KEY` / `GROQ_API_KEY` yok veya kota dolu | `/api/health` → `services` alanı; anahtarı Render'a ekle |
| Bir anahtar yanlışlıkla depoya gitti | — | Hemen servis panelinden **iptal edip yenisini üret** (git geçmişinde kalır); dosyadan sil; `npm run check:secrets` |

## 5. Geri alma (rollback)

- **Kod:** Render → Deploys → önceki başarılı yayın → *Rollback*; Vercel → Deployments → önceki → *Promote to Production*. Ya da `git checkout vX.Y.Z` ile etiketli sürüm.
- **Veritabanı:** migration'lar yalnızca ekleme yapar (sütun/tablo/kısıt); eski kod yeni şemayla çalışır, bu yüzden kod geri alınınca şemayı geri almak gerekmez. Neon'un *Restore* özelliği veri kaybında son çaredir.
