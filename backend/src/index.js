import 'dotenv/config';
import './config/env.js'; // JWT_SECRET kontrolü sunucu başlarken yapılır
import app from './app.js';
import { hasDb } from './config/db.js';
import { checkEnv } from './config/envCheck.js';

// Hafta 14: ortam değişkenleri başlangıçta kontrol edilir (değerler yazdırılmaz).
// Yayında hatalı ayarla başlamak yerine hemen durulur; Render kaydında nedeni görünür.
const env = checkEnv(process.env);
for (const w of env.warnings) console.warn(`⚠ ${w}`);
if (env.errors.length) {
  for (const e of env.errors) console.error(`✖ ${e}`);
  if (env.production) process.exit(1);
}

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`API http://localhost:${PORT} adresinde çalışıyor (veri: ${hasDb() ? 'PostgreSQL' : 'bellek'})`);
});
