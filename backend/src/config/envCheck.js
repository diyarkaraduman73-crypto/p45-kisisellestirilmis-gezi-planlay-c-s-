// Ortam değişkenlerinin kontrolü (Hafta 14 · dağıtım hazırlığı)
// Saf fonksiyon: değerlerin KENDİSİNİ asla döndürmez/yazdırmaz, yalnızca "ayarlı mı, geçerli mi" bilgisini.
// Kullanım: sunucu başlarken (src/index.js) ve elle:  npm run check:env

// Tüm değişkenler tek tabloda: ad, zorunluluk, açıklama, doğrulama. Belgedeki tablo (docs/dagitim.md) bununla aynı.
export const ENV_VARS = [
  { name: 'NODE_ENV', required: false, secret: false, note: 'Yayında "production"' },
  { name: 'PORT', required: false, secret: false, note: 'Render kendisi verir; yerelde 4000' },
  { name: 'DATABASE_URL', required: 'prod', secret: true, note: 'Neon PostgreSQL bağlantı adresi' },
  { name: 'JWT_SECRET', required: 'prod', secret: true, note: 'En az 32 karakter, rastgele' },
  { name: 'SESSION_TTL_MINUTES', required: false, secret: false, note: 'Oturum süresi (5–1440 dk, varsayılan 120)' },
  { name: 'CORS_ORIGIN', required: 'prod', secret: false, note: 'Vercel adresi; birden fazlaysa virgülle' },
  { name: 'ORS_API_KEY', required: false, secret: true, note: 'Harita (H9); boşsa düz çizgi' },
  { name: 'ORS_API_URL', required: false, secret: false, note: 'Varsayılan https://api.heigit.org/openrouteservice' },
  { name: 'GROQ_API_KEY', required: false, secret: true, note: 'Yapay zekâ (H10); boşsa şablon rehber' },
  { name: 'GROQ_MODEL', required: false, secret: false, note: 'Varsayılan openai/gpt-oss-20b' },
  { name: 'GROQ_API_URL', required: false, secret: false, note: 'Varsayılan https://api.groq.com/openai/v1' },
  { name: 'AI_TIMEOUT_MS', required: false, secret: false, note: 'Yapay zekâ zaman aşımı (1000–120000, varsayılan 20000)' },
];

const isSet = (v) => v !== undefined && String(v).trim() !== '';
const intIn = (v, min, max) => /^\d+$/.test(String(v).trim()) && Number(v) >= min && Number(v) <= max;
function isUrl(v, { https = false } = {}) {
  try {
    const u = new URL(String(v).trim());
    return https ? u.protocol === 'https:' : ['http:', 'https:'].includes(u.protocol);
  } catch { return false; }
}

export function checkEnv(env = process.env) {
  const prod = env.NODE_ENV === 'production';
  const errors = [];
  const warnings = [];

  for (const v of ENV_VARS) {
    if (v.required === 'prod' && prod && !isSet(env[v.name])) {
      (v.name === 'DATABASE_URL' ? warnings : errors).push(
        v.name === 'DATABASE_URL'
          ? 'DATABASE_URL yok: API bellek modunda çalışır, rota kaydedilemez'
          : `${v.name} yayında zorunlu (${v.note})`);
    }
  }

  if (isSet(env.JWT_SECRET) && env.JWT_SECRET.length < 32) {
    (prod ? errors : warnings).push('JWT_SECRET en az 32 karakter olmalı');
  }
  if (!isSet(env.JWT_SECRET) && !prod) warnings.push('JWT_SECRET yok: geçici anahtar kullanılır, sunucu yeniden başlayınca oturumlar düşer');
  if (isSet(env.DATABASE_URL) && !/^postgres(ql)?:\/\//.test(env.DATABASE_URL.trim())) {
    errors.push('DATABASE_URL "postgres://" veya "postgresql://" ile başlamalı');
  }
  if (isSet(env.CORS_ORIGIN)) {
    const origins = env.CORS_ORIGIN.split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean)
      .map((s) => (s === '*' || /^https?:\/\//.test(s) || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(s) ? s : `https://${s}`)); // yalnız alan adı → https
    if (origins.includes('*')) {
      if (prod) warnings.push('CORS_ORIGIN "*": her site API\'yi çağırabilir; yayında Vercel adresinizi yazın');
    } else {
      for (const o of origins) {
        if (!isUrl(o)) errors.push(`CORS_ORIGIN geçersiz adres içeriyor: "${o}" (ör. https://site.vercel.app)`);
        else if (new URL(o).pathname !== '/') errors.push(`CORS_ORIGIN yalnızca köken olmalı, yol içermemeli: "${o}"`);
      }
    }
  }
  if (isSet(env.PORT) && !intIn(env.PORT, 1, 65535)) errors.push('PORT 1–65535 arası tam sayı olmalı');
  if (isSet(env.SESSION_TTL_MINUTES) && !intIn(env.SESSION_TTL_MINUTES, 5, 1440)) errors.push('SESSION_TTL_MINUTES 5–1440 arası tam sayı olmalı');
  if (isSet(env.AI_TIMEOUT_MS) && !intIn(env.AI_TIMEOUT_MS, 1000, 120000)) errors.push('AI_TIMEOUT_MS 1000–120000 arası tam sayı olmalı');
  for (const name of ['ORS_API_URL', 'GROQ_API_URL']) {
    if (isSet(env[name]) && !isUrl(env[name], { https: true })) errors.push(`${name} https:// ile başlayan geçerli bir adres olmalı`);
  }
  // Tarayıcıya gömülen VITE_ değişkenlerine gizli anahtar konmamalı (yanlışlıkla backend ortamına da kopyalanmış olabilir)
  for (const name of Object.keys(env)) {
    if (/^VITE_/.test(name) && /KEY|SECRET|TOKEN|PASSWORD/i.test(name)) {
      errors.push(`${name}: VITE_ ile başlayan değişkenler tarayıcıya gömülür; gizli anahtar buraya konmaz`);
    }
  }
  if (prod && !isSet(env.ORS_API_KEY)) warnings.push('ORS_API_KEY yok: harita düz çizgiyle çalışır');
  if (prod && !isSet(env.GROQ_API_KEY)) warnings.push('GROQ_API_KEY yok: gezi rehberi şablonla hazırlanır');

  const summary = ENV_VARS.map((v) => ({ name: v.name, set: isSet(env[v.name]), secret: v.secret, required: v.required, note: v.note }));
  return { production: prod, errors, warnings, summary };
}
