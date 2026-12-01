export function notFound(_req, res) {
  res.status(404).json({ error: 'Bulunamadı' });
}

// PostgreSQL kısıt ihlallerini anlaşılır HTTP yanıtlarına çevirir.
const PG_ERRORS = {
  23505: [409, 'Bu kayıt zaten var (benzersizlik kısıtı)'],
  23503: [409, 'İlişkili kayıt bulunamadı veya kayıt başka bir yerde kullanılıyor (yabancı anahtar kısıtı)'],
  23514: [400, 'Değer izin verilen aralıkta değil (CHECK kısıtı)'],
  23502: [400, 'Zorunlu alan boş bırakılamaz (NOT NULL kısıtı)'],
  // Hafta 8: geçersiz değer biçimleri artık 500 değil 400 (doğrulamadan kaçan bir değer olursa diye son savunma hattı)
  '22007': [400, 'Geçersiz tarih/saat biçimi'],
  '22008': [400, 'Tarih/saat değeri aralık dışında'],
  '22P02': [400, 'Geçersiz değer biçimi'],
  '22003': [400, 'Sayı izin verilen aralığın dışında'],
};

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Geçersiz JSON' });
  // Hafta 13 düzeltmesi (H6): 100 KB'tan büyük gövde İngilizce "request entity too large" mesajıyla dönüyordu
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'İstek gövdesi çok büyük (en fazla 100 KB)' });
  if (PG_ERRORS[err.code]) {
    const [status, message] = PG_ERRORS[err.code];
    return res.status(status).json({ error: message });
  }
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 && status !== 503 ? 'Sunucu hatası' : err.message });
}
