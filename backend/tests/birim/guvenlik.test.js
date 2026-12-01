// BİRİM TESTİ (Hafta 13): kimlik doğrulamanın kritik parçaları — token, parola özeti, rol kontrolü
// Veritabanı ve sunucu gerekmez:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signToken, verifyToken } from '../../src/utils/jwt.js';
import { hashPassword, verifyPassword, passwordProblem } from '../../src/utils/password.js';
import { requireRole } from '../../src/middleware/auth.js';
import { createRateLimiter, rateLimit } from '../../src/utils/rateLimit.js';

const SECRET = 'test-anahtari-'.padEnd(40, 'x');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

test('token: geçerli token içeriği döner; süre ve imza alanları eklenir', () => {
  const t = signToken({ sub: '5', role: 'gezgin' }, SECRET, 60);
  const p = verifyToken(t, SECRET);
  assert.equal(p.sub, '5');
  assert.equal(p.exp - p.iat, 60);
});

test('token: içerik değiştirilirse, başka anahtarla imzalanırsa veya biçim bozuksa reddedilir', () => {
  const t = signToken({ sub: '5', role: 'gezgin' }, SECRET, 60);
  const [h, , s] = t.split('.');
  const forged = `${h}.${b64({ sub: '5', role: 'yonetici', exp: 9999999999 })}.${s}`;
  assert.equal(verifyToken(forged, SECRET), null, 'rolü yöneticiye çeviren sahte token');
  assert.equal(verifyToken(t, 'baska-anahtar'.padEnd(40, 'y')), null);
  for (const bad of ['', 'a.b', 'a.b.c.d', null, 42, `${t}x`]) assert.equal(verifyToken(bad, SECRET), null, String(bad));
});

test('token: "alg: none" saldırısı ve süresi dolmuş token reddedilir', () => {
  const none = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: '1', exp: 9999999999 })}.`;
  assert.equal(verifyToken(none, SECRET), null);
  const expired = signToken({ sub: '1' }, SECRET, -1);
  assert.equal(verifyToken(expired, SECRET), null);
});

test('parola: aynı parolanın iki özeti farklı (tuz), doğrulama yalnızca doğru parolayla', () => {
  const a = hashPassword('Deneme1234!');
  const b = hashPassword('Deneme1234!');
  assert.notEqual(a, b);
  assert.match(a, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
  assert.equal(verifyPassword('Deneme1234!', a), true);
  assert.equal(verifyPassword('deneme1234!', a), false);
  assert.equal(verifyPassword('Deneme1234!', 'md5$abc$def'), false, 'tanınmayan biçim');
  assert.equal(verifyPassword('x', 'bozuk'), false);
});

test('parola politikası: 8–128 karakter, en az bir harf ve bir rakam (Türkçe harf de sayılır)', () => {
  assert.equal(passwordProblem('Deneme1234!'), null);
  assert.equal(passwordProblem('çğışöü12'), null);
  for (const bad of ['kisa1', '12345678', 'sadeceharf', 'a1'.repeat(65), undefined]) assert.ok(passwordProblem(bad), String(bad));
});

test('rol kontrolü: girişsiz 401, yetkisiz rol 403, doğru rol geçer', () => {
  const mw = requireRole('yonetici');
  const run = (actor) => { let out; mw({ actor }, {}, (e) => { out = e; }); return out; };
  assert.equal(run(undefined).status, 401);
  assert.equal(run({ id: 2, role: 'gezgin' }).status, 403);
  assert.equal(run({ id: 1, role: 'yonetici' }), undefined);
});

test('hız sınırı: pencere içinde en fazla N istek; kullanıcılar birbirini etkilemez; 429 + Retry-After', () => {
  let now = 0;
  const l = createRateLimiter({ max: 2, windowMs: 1000, now: () => now });
  assert.ok(l.take('u1').ok && l.take('u1').ok);
  const third = l.take('u1');
  assert.equal(third.ok, false);
  assert.equal(third.retryAfter, 1);
  assert.ok(l.take('u2').ok, 'başka kullanıcının kotası ayrı');
  now = 1001;
  assert.ok(l.take('u1').ok, 'pencere kayınca yeniden izin');

  const mw = rateLimit({ max: 1, windowMs: 60_000 });
  const headers = {};
  const res = { setHeader: (k, v) => { headers[k] = v; } };
  let err;
  mw({ actor: { id: 99 } }, res, (e) => { err = e; });
  assert.equal(err, undefined);
  mw({ actor: { id: 99 } }, res, (e) => { err = e; });
  assert.equal(err.status, 429);
  assert.ok(Number(headers['Retry-After']) > 0);
});
