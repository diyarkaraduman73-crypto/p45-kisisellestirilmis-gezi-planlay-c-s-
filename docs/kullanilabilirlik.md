# Arayüz, Kullanılabilirlik ve Erişilebilirlik (Hafta 14)

Hedef: WCAG 2.1 AA'nın bu proje için anlamlı temel ilkeleri — **algılanabilir** (kontrast, metin karşılıkları), **kullanılabilir** (klavye, odak), **anlaşılabilir** (Türkçe ve açık mesajlar), **sağlam** (doğru HTML/ARIA).

## Yapılan iyileştirmeler

| Alan | Önce | Sonra | Dosya |
|---|---|---|---|
| Klavye odağı | Odak halkası yoktu; Tab ile nerede olduğunuz görünmüyordu | Her etkileşimli öğede `:focus-visible` mavi halka (fareyle tıklamada çıkmaz) | `styles.css` |
| İçeriğe geç | Klavye kullanıcısı her sayfada menüyü baştan geçiyordu | İlk Tab'da "İçeriğe geç" bağlantısı | `App.jsx` |
| Sayfa değişimi | Tek sayfalı uygulamada sayfa değişince odak menüde kalıyor, ekran okuyucu bir şey duyurmuyordu | Her sayfanın kendi `<title>`'ı ("Gezi özeti · Gezi Planlayıcı"); odak içeriğin başına taşınıyor | `App.jsx` |
| Gün sekmeleri | `role="tab"` vardı ama klavye deseni yoktu | WAI-ARIA sekme deseni: ←/→/Home/End, yalnızca etkin sekme Tab sırasında, `tabpanel` bağlantısı, durak sayısı sesli okunur | `TripView.jsx` |
| Menü | Etkin sayfa yalnızca renkle belli | `aria-current="page"`, `aria-label="Ana menü"`, dekoratif emoji `aria-hidden` | `NavBar.jsx` |
| Kontrast | Gri metin açık zeminde **4.54:1** (sınırda), turuncu metin açık turuncu rozette **4.47:1** (AA altı) | Gri **5.77:1**, turuncu **6.4:1** | `styles.css` |
| Renk tek bilgi değil | — | Bütçe durumu renk + metin ("Bütçe 8.462 TL aşılıyor"); çubuklarda değer ve yüzde yazılı; haritada lejant | H11, H12 |
| Durum mesajları | Bazı mesajlar sessizdi | Hatalar `role="alert"`, bilgi/sonuç `aria-live="polite"`, yükleniyor `role="status"` | Bütçe, özet |
| Tablolar | — | Özet tablosunda `scope` başlıkları ve ekran okuyucu başlığı (`caption`) | `TripSummaryPage.jsx` |
| Mobil | Menü dar ekranda sıkışıyordu | Menü ikinci satırda yatay kaydırmalı; dokunmatikte düğmeler ≥ 40 px; kartlar 2 sütun; tablo yatay kaydırmalı | `styles.css` |
| Hareket | — | `prefers-reduced-motion`: geçişler kapalı | `styles.css` |
| Yazdırma | — | Gezi özeti yazdırılınca menü ve düğmeler gizli | `styles.css` (H12) |

**Harita hakkında:** Leaflet haritası görsel bir tamamlayıcıdır; aynı bilgi (duraklar, sıra, saat) zaman çizelgesinde ve özet tablosunda **metin** olarak da var. Bu yüzden ekran okuyucu kullanıcısı haritaya ihtiyaç duymadan planın tamamına ulaşır.

## Nasıl kontrol edildi

- Ekran görüntüleriyle masaüstü (1280 px) ve telefon (390 px) görünümleri; tarayıcı konsolunda hata yok.
- Kontrast oranları WCAG formülüyle hesaplandı (göreli parlaklık).
- Klavyeyle: Tab → "İçeriğe geç" → rota sayfasında gün sekmelerine gel → ← / → ile gün değiştir.

## Bilinen eksikler

- Otomatik erişilebilirlik testi (axe vb.) yok; elle kontrol edildi.
- Harita işaretçileri klavyeyle gezilemiyor (Leaflet varsayılanı); metin karşılığı olduğu için bilinçli bırakıldı.
- Karanlık tema yok.
