# Final Demo Senaryosu (v1.0.0)

**Süre:** 8–10 dakika · **Amaç:** sistemin tamamını uçtan uca, çalışır hâlde göstermek. (Ara sürüm v0.8.0 demosu: `git show v0.8.0:docs/demo-senaryosu.md`)

## Hazırlık (sunumdan önce — prova edilmiş liste)

```bash
cd backend
npm run check:env                       # ayarlar tamam mı? (değer yazdırmaz)
npm run db:migrate && npm run db:seed -- --reset
npm test                                # 104/104
npm run dev                             # /api/health → "version": "1.0.0", "database": "postgres"
# ikinci terminal
cd frontend && npm run dev              # http://localhost:5173
# üçüncü terminal (canlı test göstermek için hazır bekler)
cd backend && npm run test:entegrasyon  # 21/21
```

- Yayındaki sürümle sunulacaksa Render'ı **2 dakika önce** bir kez aç (uyku). Üst çubuktaki rozet `v1.0.0` ve turuncu değil.
- `GROQ_API_KEY` ve `ORS_API_KEY` dolu mu? `/api/health` → `services`. Değilse demo yine çalışır (şablon rehber, düz çizgi) ve bu da gösterilebilir.
- Tarayıcıda iki pencere: normal (giriş yapılmış) ve gizli (paylaşım için).

## Akış

| # | Süre | Ekranda | Gösterilen | Söylenecek tek cümle |
|---|---|---|---|---|
| 1 | 0:30 | Üst çubukta **v1.0.0** rozetinin üstüne gel | Arayüz ↔ API ↔ veritabanı | "Üç ayrı serviste çalışan sistem aynı sürümde ve bağlı." |
| 2 | 0:45 | **Keşfet**: haritada POI'ler; aramaya **İstiklal** yaz | Katalog (H6), H13 düzeltmesi | "Türkçe büyük İ ile arama Hafta 13'e kadar boş dönüyordu; testle bulup düzelttim." |
| 3 | 0:45 | `kullanici01@example.com` ile **Giriş** → **Profilim**: Tarih 5, Manzara 4, Sanat 3, bütçe orta | Kimlik (H5), ilgi profili (H6) | "İlgi düzeyleri öneri puanında çarpan." |
| 4 | 1:00 | **Planla**: 2 gün, 09:00–19:00, normal, başlangıç tarihi, "mutlaka" Emirgan → **Plan üret** → **Kaydet** | Rota üretimi (H7) | "Her gün farklı bölge; saatler, yol, öğle arası hesaplı; kaydederken plan sunucuda yeniden üretiliyor." |
| 5 | 0:45 | Rota sayfası: gün sekmeleri (klavyeyle → ), haritada gerçek yürüme yolu | Harita API (H9), erişilebilirlik (H14) | "Anahtar sunucuda; servis yoksa düz çizgi ve nedeni." |
| 6 | 1:00 | **✨ Rehber oluştur** | Yapay zekâ (H10) | "Model planı değiştiremez, yalnızca anlatır; 8 kuralla doğrulanıyor, geçmezse şablon." |
| 7 | 1:30 | **💰 Bütçe**: 4000 TL, 2 kişi → kırmızı aşım → öneriler → bir öneride **"… kalsın"** → **Uygula** | Bütçe optimizasyonu (H11) | "Önce aynı türden ucuz yerle değiştirmeyi, yoksa en az ilgi kaybettireni çıkarmayı öneriyor; uygularken sunucu yeniden hesaplıyor." |
| 8 | 1:30 | **📋 Gezi özeti**: kartlar, tüm günler haritası, tablo; **Takvime ekle (.ics)** → telefona/Google Takvim'e aktar; **Yazdır/PDF** | Raporlama + bildirim (H12) | "Takvimde her durak etkinlik ve 30 dk önce bildirim." |
| 9 | 0:45 | Paylaşımı aç → bağlantıyı **gizli pencerede** aç → özetine geç | Paylaşım + gizlilik (H7, H11, H12) | "Girişsiz görülebiliyor ama ad, otel konumu ve bütçe yok." |
| 10 | 0:45 | Üçüncü terminalde `npm run test:entegrasyon` | Test (H13) | "Bu akışın tamamı ve iki kullanıcıyla yetki denemeleri 21 testte otomatik doğrulanıyor." |

## Hızlı yedek

| Sorun | Yedek |
|---|---|
| Plan üretimi/kayıt takıldı | Hazır paylaşılmış seed rotası: `#/paylasim/demo011`; hazır kullanıcı `kullanici01@example.com` / `Deneme1234!` |
| Render uyandı ama yavaş | Yerel sürümle devam (`localhost`) |
| Yapay zekâ kotası doldu | Rozet "Kurallarla hazırlandı (şablon)" → bunu 5. jüri sorusunun canlı cevabı olarak göster |
| Takvim aktarımı telefonda yapılamıyor | İndirilen `.ics` dosyasını metin düzenleyicide aç: `BEGIN:VEVENT`, `TRIGGER:-PT30M` |
| İnternet yok | Yerel sürüm + veritabanı; harita karoları gelmez ama zaman çizelgesi ve özet tablosu metin olarak her şeyi gösterir |

## Sık sorulabilecek ek sorular için açık tutulacak dosyalar

`backend/src/services/planner.js` · `services/budget/budgetOptimizer.js` · `services/ai/guideValidator.js` · `docs/mimari-kararlar.md` · `docs/test-raporu.md`
