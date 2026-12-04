// BİRİM TESTİ (Hafta 14): dağıtım hazırlığı — ortam değişkeni kontrolü ve gizli anahtar taraması
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkEnv, ENV_VARS } from '../../src/config/envCheck.js';
import { scanText, riskyFileName } from '../../src/config/secretScan.js';

const GOOD_PROD = {
  NODE_ENV: 'production', DATABASE_URL: 'postgresql://kullanici:parola@ep-x.neon.tech/db?sslmode=require',
  JWT_SECRET: 'a'.repeat(48), CORS_ORIGIN: 'https://gezi.vercel.app', ORS_API_KEY: 'k', GROQ_API_KEY: 'k',
};

test('ortam: doğru yayın ayarı hata ve uyarı vermez', () => {
  const r = checkEnv(GOOD_PROD);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.equal(r.production, true);
});

test('ortam: yayında JWT_SECRET/CORS_ORIGIN yoksa hata; geliştirmede yalnızca uyarı', () => {
  const { JWT_SECRET, CORS_ORIGIN, ...rest } = GOOD_PROD;
  const r = checkEnv(rest);
  assert.ok(r.errors.some((e) => e.startsWith('JWT_SECRET')));
  assert.ok(r.errors.some((e) => e.startsWith('CORS_ORIGIN')));
  const dev = checkEnv({});
  assert.deepEqual(dev.errors, []);
  assert.ok(dev.warnings.some((w) => w.includes('JWT_SECRET')));
});

test('ortam: biçim hataları yakalanır', () => {
  const r = checkEnv({
    DATABASE_URL: 'mysql://x', JWT_SECRET: 'kisa', CORS_ORIGIN: 'adres yok,https://a.app/yol',
    PORT: 'abc', SESSION_TTL_MINUTES: '0', AI_TIMEOUT_MS: '999999', ORS_API_URL: 'http://duz-http.example', VITE_GROQ_API_KEY: 'x',
  });
  const text = r.errors.join(' | ');
  for (const part of ['DATABASE_URL', 'CORS_ORIGIN geçersiz', 'yol içermemeli', 'PORT', 'SESSION_TTL_MINUTES', 'AI_TIMEOUT_MS', 'ORS_API_URL', 'VITE_GROQ_API_KEY']) {
    assert.ok(text.includes(part), part);
  }
  assert.ok(r.warnings.some((w) => w.includes('32')), 'geliştirmede kısa anahtar uyarı');
});

test('ortam: özet değerleri değil yalnızca "ayarlı mı" bilgisini taşır', () => {
  const r = checkEnv(GOOD_PROD);
  const json = JSON.stringify(r);
  assert.ok(!json.includes(GOOD_PROD.JWT_SECRET) && !json.includes('neon.tech'));
  assert.equal(r.summary.length, ENV_VARS.length);
  assert.ok(r.summary.find((v) => v.name === 'DATABASE_URL').set);
});

test('ortam: CORS_ORIGIN yalnız alan adıysa https:// ile kabul edilir (Render)', () => {
  assert.deepEqual(checkEnv({ ...GOOD_PROD, CORS_ORIGIN: 'gezi-planlayici.onrender.com' }).errors, []);
});

test('ortam: yayında CORS "*" uyarılır', () => {
  assert.ok(checkEnv({ ...GOOD_PROD, CORS_ORIGIN: '*' }).warnings.some((w) => w.includes('CORS_ORIGIN')));
});

test('gizli anahtar taraması: gerçek görünümlü anahtarlar bulunur', () => {
  const sample = [
    'GROQ_API_KEY=gsk_' + 'A1b2C3d4'.repeat(4),
    'const k = "sk-proj-' + 'x'.repeat(30) + '"',
    'DATABASE_URL=postgresql://neondb_owner:' + 'Gercek9Parola@ep-cool-1.eu-central-1.aws.neon.tech/neondb', // depo taraması kendi testini yakalamasın diye parçalı
    '-----BEGIN ' + 'PRIVATE KEY-----',
    'token: ghp_' + 'a'.repeat(36),
  ].join('\n');
  const rules = scanText(sample, 'x.js').map((f) => f.rule);
  assert.deepEqual(rules, ['groq-anahtari', 'openai-anahtari', 'veritabani-parolasi', 'ozel-anahtar', 'github-token']);
});

test('gizli anahtar taraması: belge örnekleri ve boş değerler yanlış alarm vermez', () => {
  const docs = [
    'GROQ_API_KEY=', 'postgresql://kullanici:parola@ep-xxx.neon.tech/db', 'postgres://user:<şifre>@host/db',
    'postgresql://${USER}:${PASS}@host/db', 'gsk_test', 'JWT_SECRET=',
  ].join('\n');
  assert.deepEqual(scanText(docs, 'README.md'), []);
});

test('gizli anahtar taraması: depoda gerçek .env dosyası riskli, .env.example değil', () => {
  assert.equal(riskyFileName('backend/.env'), true);
  assert.equal(riskyFileName('frontend/.env.production'), true);
  assert.equal(riskyFileName('backend/.env.example'), false);
  assert.equal(riskyFileName('src/env.js'), false);
});
