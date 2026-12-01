// Depoda gizli anahtar var mı?  npm run check:secrets
// Git'in izlediği (commit'lenecek) dosyaları tarar; bulduğu yerin yalnızca dosya/satırını yazar, değeri yazmaz.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { scanText, riskyFileName } from '../src/config/secretScan.js';

const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
const problems = [];
for (const f of files) {
  if (riskyFileName(f)) problems.push({ file: f, line: 0, label: 'Gerçek .env dosyası depoda (.gitignore\'a ekleyip git rm --cached ile çıkarın)' });
  if (/\.(png|jpe?g|gif|ico|pdf|woff2?|zip)$/i.test(f)) continue;
  let text;
  try { text = readFileSync(`${root}/${f}`, 'utf8'); } catch { continue; }
  problems.push(...scanText(text, f));
}
if (problems.length) {
  console.log('✖ Olası gizli bilgi bulundu:');
  for (const p of problems) console.log(`  ${p.file}${p.line ? `:${p.line}` : ''}  ${p.label}`);
  console.log('\nAnahtar gerçekse: depodan kaldırın VE servis panelinden anahtarı iptal edip yenisini üretin (geçmişte kalır).');
  process.exitCode = 1;
} else {
  console.log(`✔ ${files.length} izlenen dosyada gizli anahtar bulunmadı.`);
}
