// Ortam değişkenlerini kontrol eder:  npm run check:env
// Değerlerin kendisi yazdırılmaz; yalnızca ayarlı olup olmadığı ve sorunlar.
import 'dotenv/config';
import { checkEnv } from '../src/config/envCheck.js';

const r = checkEnv(process.env);
console.log(`Ortam: ${r.production ? 'production (yayın)' : 'geliştirme'}\n`);
for (const v of r.summary) {
  const req = v.required === 'prod' ? 'yayında zorunlu' : 'isteğe bağlı';
  console.log(`${v.set ? '✔' : '·'} ${v.name.padEnd(20)} ${v.set ? (v.secret ? 'ayarlı (gizli)' : 'ayarlı') : 'boş'}`.padEnd(48) + `${req} — ${v.note}`);
}
if (r.warnings.length) console.log(`\nUyarılar:\n${r.warnings.map((w) => `  ⚠ ${w}`).join('\n')}`);
if (r.errors.length) {
  console.log(`\nHatalar:\n${r.errors.map((e) => `  ✖ ${e}`).join('\n')}`);
  process.exitCode = 1;
} else {
  console.log('\nHata yok.');
}
