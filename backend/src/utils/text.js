// Metin yardımcıları (Hafta 13)

// Türkçe duyarlı karşılaştırma anahtarı: büyük/küçük harf ve I/ı/İ/i farkı yok sayılır.
// Hafta 13 düzeltmesi (H1): "İstiklal" araması veritabanında sonuç vermiyordu. JavaScript'in
// toLowerCase()'i "İ"yi "i" + birleşen nokta (U+0307) yapıyor, PostgreSQL lower() ise düz "i".
// Bellek modunda da "Istiklal" (noktasız I) bulunamıyordu. İki taraf da aynı anahtara indirgenir:
// JS: foldTr(metin) · SQL: translate(lower(sütun), 'ı' || U+0307, 'i')
export function foldTr(text) {
  return String(text ?? '').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/\u0307/g, '');
}
export const SQL_FOLD_TR = (column) => `translate(lower(${column}), E'ı\\u0307', 'i')`;

// Hafta 13 düzeltmesi (H2): LIKE joker karakterleri (% ve _) kullanıcı girdisinde kaçışlanmıyordu;
// "q=%" tüm kataloğu, "q=_a" "ikinci harfi a olan her şeyi" döndürüyordu. ESCAPE '\' ile birlikte kullanılır (SQL'de tek ters bölü).
export function likeEscape(text) {
  return String(text).replace(/[\\%_]/g, '\\$&');
}
