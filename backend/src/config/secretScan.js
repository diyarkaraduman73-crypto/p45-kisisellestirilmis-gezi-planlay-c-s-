// Depoya yanlışlıkla eklenmiş gizli anahtar taraması (Hafta 14). Saf fonksiyon → birim testli.
// Kullanım: npm run check:secrets  (git'in izlediği tüm dosyalar taranır)

export const RULES = [
  { id: 'groq-anahtari', re: /\bgsk_[A-Za-z0-9]{20,}/g, label: 'Groq API anahtarı' },
  { id: 'openai-anahtari', re: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}/g, label: 'OpenAI benzeri API anahtarı' },
  { id: 'ors-anahtari', re: /\b(?:eyJvcmciOi[A-Za-z0-9+/=_-]{20,}|5b3ce3597851110001cf6248[0-9a-f]{16,})/g, label: 'openrouteservice anahtarı' },
  { id: 'ozel-anahtar', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g, label: 'Özel anahtar (private key)' },
  { id: 'github-token', re: /\bgh[pousr]_[A-Za-z0-9]{30,}/g, label: 'GitHub token' },
  { id: 'veritabani-parolasi', re: /postgres(?:ql)?:\/\/[^\s:/'"`@]+:([^\s@'"`]+)@[^\s'"`]+/g, label: 'Parolalı veritabanı adresi' },
];

// Belgelerdeki örnek/yer tutucu parolalar gerçek sızıntı değildir
const PLACEHOLDER = /^(?:parola|sifre|şifre|password|pass|passwd|secret|xxx+|\*+|<[^>]*>|\$\{[^}]*\}|\.\.\.|kullanici|user)$/i;

export function scanText(text, file = '') {
  const findings = [];
  const lines = String(text).split('\n');
  lines.forEach((line, i) => {
    for (const rule of RULES) {
      rule.re.lastIndex = 0;
      let m;
      while ((m = rule.re.exec(line))) {
        if (rule.id === 'veritabani-parolasi' && PLACEHOLDER.test(m[1])) continue;
        findings.push({ file, line: i + 1, rule: rule.id, label: rule.label });
      }
    }
  });
  return findings;
}

// İzlenen dosya adlarının kendisi de risk olabilir: gerçek .env dosyası depoda olmamalı
export function riskyFileName(file) {
  const base = file.split('/').pop();
  return /^\.env(\..+)?$/.test(base) && base !== '.env.example';
}
