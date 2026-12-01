# Final Sunum Taslağı (10–12 dakika + soru)

Her slaytta en fazla 3–4 madde; ayrıntı konuşmada. Konuşma notları *italik*.

---

### 1 · Başlık
**P45 · Kişiselleştirilmiş Gezi Planlayıcı** — v1.0.0
Diyar Karaduman · 251161035
*Tek cümle: "İlgi alanına, süresine ve bütçesine göre gün gün, saatli gezi planı üreten web uygulaması."*

### 2 · Problem ve kullanıcı
- Gezgin: "3 günüm var, tarihi severim, bütçem kısıtlı — nereye, hangi sırayla, ne zaman?"
- Mevcut çözümler: liste verir, **plan** vermez; zaman, mesafe ve bütçeyi birlikte düşünmez
*Hedef kullanıcı: yerli ve yabancı gezginler.*

### 3 · Çözüm bir bakışta
Profil → **Rota üretimi** → Harita · Rehber · Bütçe · Özet/Takvim → Paylaşım
*Final raporundaki akış diyagramı. Her kutu bir hafta.*

### 4 · Mimari
- React (Vercel) ↔ REST API Node/Express (Render) ↔ PostgreSQL (Neon)
- Katmanlı: routes → services → repositories; **çekirdekler saf fonksiyon**
- Harici servisler yalnızca backend'den, her birinin yedeği var
*Mimari kararlar belgesinden 2 örnek: K7 planlayıcı, K11 yapay zekâ yalnızca anlatır.*

### 5 · Çekirdek: rota üretimi
- Çapa → açgözlü seçim (fayda = ilgi − yol − bölgeden uzaklık − tekrar) → 2-opt → zaman çizelgesi
- Kısıtlar: pencere, tempo (durak/km), zorunlu/hariç, tekrar yok
- Kaydederken **sunucuda yeniden üretim** (R9)
*Demo 4. adım burada.*

### 6 · Yapay zekâ — nerede, neden?
- Model **anlatır**, planı **değiştiremez**; yalnızca verilen kimliklerden seçer
- 8 doğrulama kuralı, kısmi düzeltme, şablon yedek, `ai_logs`
- Kişisel veri modele gitmez
*"Kesin iş kuralda, dil işi yapay zekâda."*

### 7 · İleri modüller
- **Bütçe:** maliyet modeli, sınır, açgözlü "değiştir > çıkar" önerisi, "kalsın", sunucuda yeniden hesap (409)
- **Gezi özeti:** metrikler, tüm günler haritası, CSV · **.ics (hatırlatmalı)** · JSON · PDF
*Demo 7–8. adımlar.*

### 8 · Kalite: test ve hata ayıklama
- 104 birim + 21 entegrasyon (IDOR: 13 uç × 403)
- Bulunan 6 hata — örnek H1: "İstiklal" araması (JS `toLowerCase('İ')` = 2 karakter)
- Kapsam %81, çekirdekler %100 — %100 hedef değil
*Canlı: `npm run test:entegrasyon`.*

### 9 · Güvenlik ve dağıtım
- scrypt + JWT/oturum, rol + sahiplik, parametreli SQL, CSV/joker kaçışı
- Anahtarlar yalnızca Render'da; `check:secrets`, `check:env`, `VITE_` denetimi
- Neon → Render (`render.yaml`) → Vercel; kontrol listesi, geri alma

### 10 · Canlı demo (5 dk)
*Demo senaryosu 1–10. Yedekler hazır.*

### 11 · Değerlendirme
- **İyi giden:** saf çekirdek + testler; her harici servise yedek; haftalık belge
- **Sınırlar:** 22 POI, tahmini ücret, Render uykusu, arayüz testleri elle
- **Yeniden yapsam:** baştan TypeScript; arayüz testlerini erken; açılış saatlerini veri modeline ilk gün koymak

### 12 · Teşekkürler / Sorular
Depo · `v1.0.0` etiketi · `docs/final-rapor.md`

---

## Prova kontrol listesi

- [ ] Sunum 2 kez saatle prova edildi (hedef ≤ 12 dk)
- [ ] Demo baştan sona yayındaki sürümde 1 kez, yerelde 1 kez denendi
- [ ] 5 sözlü soru (hafta 15 raporu) sesli cevaplandı, her biri ≤ 1 dk
- [ ] Yapay zekâ katkısı soruları için: hangi dosyayı neden ve nasıl değiştirdiğimi her haftanın günlüğünden hatırla
- [ ] Sunumdan önceki gün **yeni özellik eklenmedi**; yalnızca `v1.0.0` etiketi
