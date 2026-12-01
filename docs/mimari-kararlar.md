# Mimari Kararlar (artı / eksi)

Projede verilen önemli kararlar, değerlendirilen alternatifler ve bedelleri. Her biri "neden böyle yaptın?" sorusunun kısa cevabıdır.

| # | Karar | Hafta | Artı | Eksi / bedel | Alternatif |
|---|---|---|---|---|---|
| K1 | **Katmanlı mimari** (routes/controllers → services → repositories) | 3 | Her dosyanın tek işi; SQL tek katmanda; servisler HTTP bilmediği için test edilebilir | Küçük bir uç için 4 dosyaya dokunmak gerekiyor | MVC (sunucu görünümü yok, uygun değil), mikroservis (bu ölçekte gereksiz, ücretsiz barındırmada her servis ayrı uyur) |
| K2 | **Saf çekirdek modüller** (planner, budget/, summary/, ai/) | 7–13 | Veritabanısız birim testi (104 test ~1 sn), %100'e yakın kapsam; aynı fonksiyon önizleme ve kayıtta | Servis ile çekirdek arasında veri dönüştürme kodu | Mantığı servise gömmek: test için veritabanı ya da taklit gerekirdi |
| K3 | **PostgreSQL + elle yazılmış SQL + sıralı migration** | 4 | JOIN, JSON birleştirme, `CHECK` kısıtları, transaction; SQL'i bilerek yazmak | ORM'in sağladığı kolaylıklar yok; şema değişikliği elle | ORM (Prisma/Sequelize): daha az SQL, ama ders hedefi SQL'i anlamak |
| K4 | **JWT + sunucu oturumu** | 5 | Çıkış ve zorla oturum kapatma mümkün (saf JWT'de değil) | Her istekte bir indeksli SELECT | Saf JWT (iptal edilemez), çerez + CSRF (farklı alan adlarında zahmetli) |
| K5 | **Token `sessionStorage` + `Authorization` başlığı** | 5 | CSRF yok; sekme kapanınca silinir | XSS olursa okunabilir (React kaçışlama ile azaltıldı) | HttpOnly çerez |
| K6 | **Hash yönlendirici** (`#/rota/12`) | 5 | Paket gerekmez; statik barındırmada yenilemede 404 olmaz | URL'ler daha az "temiz"; SEO yok (gerekmiyor) | React Router + sunucu yönlendirme kuralı |
| K7 | **Planlayıcı: çapa + açgözlü + 2-opt** | 7 | Hızlı (ms), açıklanabilir, deterministik (önizleme = kayıt, R9) | En iyi rotayı garanti etmez | Tam arama / tamsayılı programlama (yavaş, açıklaması zor), yapay zekâya plan yaptırmak (doğrulanamaz) |
| K8 | **Kaydedilen plan sunucuda yeniden üretilir** (R9, B6) | 7, 11 | İstemci kuralları atlatan plan gönderemez | İstek başına bir kez daha hesaplama | İstemcinin planına güvenmek |
| K9 | **Harici API'ler yalnızca backend üzerinden** (harita, yapay zekâ) | 9–10 | Anahtar tarayıcıda değil; hız sınırı, önbellek, yedek tek yerde | Backend'e ek yük; Render uyuyunca harita da bekler | Tarayıcıdan doğrudan çağırmak (anahtar sızar) |
| K10 | **Her harici servise yedek** (düz çizgi, şablon rehber) | 9–10 | Anahtar/kota yokken uygulama çalışır; kullanıcıya neden söylenir | İki yol kodlamak ve test etmek | Servis yoksa hata vermek |
| K11 | **Yapay zekâ yalnızca anlatır**, planı değiştiremez; çıktı doğrulanır (D1–D8) | 10 | Uydurma yer/saat plana giremez; ölçülebilir kalite | Yapay zekânın "daha yaratıcı" plan fikirleri kullanılamaz | Planı yapay zekâya ürettirmek |
| K12 | **Bütçe: öneri temelli, maliyet saklanmaz** | 11 | Kullanıcı kontrolü elinde; bayat veri yok | Her istekte hesap; açgözlü öneri her zaman en iyi kombinasyon değil | Planı otomatik değiştirmek; maliyeti tabloya yazmak |
| K13 | **Bildirim: takvim dosyası (.ics + VALARM)** | 12 | Sunucuda bildirim servisi, kuyruk, e-posta altyapısı gerekmez; kullanıcının kendi takvimi bildirir | Plan değişirse dosyanın yeniden indirilmesi gerekir | Push/e-posta bildirimi (ücretli servis, arka plan işi) |
| K14 | **Ücretsiz barındırma** (Neon, Render, Vercel) | 3 | Maliyet yok, her push'ta otomatik yayın | Render 15 dk sonra uyur (ilk istek ~1 dk); tek örnek, bellek içi hız sınırı | Ücretli sunucu |
| K15 | **Ortam kontrolü başlangıçta, gizli anahtar taraması** | 14 | Yanlış ayarla yayın yerine hemen ve anlaşılır hata | Kontrol listesini kodla güncel tutmak | Hatayı ilk kullanıcının görmesi |
