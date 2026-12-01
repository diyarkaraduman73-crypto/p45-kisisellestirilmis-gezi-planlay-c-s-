import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Hafta 14: derleme sırasında dağıtım kontrolü.
// VITE_ ile başlayan her değişken derlenmiş JavaScript'e gömülür ve herkes okuyabilir;
// bu yüzden adında KEY/SECRET/TOKEN/PASSWORD geçen bir VITE_ değişkeni varsa derleme durur.
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const leaked = Object.keys(env).filter((k) => /KEY|SECRET|TOKEN|PASSWORD/i.test(k));
  if (leaked.length) {
    throw new Error(`Gizli bilgi tarayıcıya gömülecekti: ${leaked.join(', ')}. API anahtarları yalnızca backend'de (Render) tutulur.`);
  }
  if (command === 'build' && mode === 'production' && (!env.VITE_API_URL || /localhost|127\.0\.0\.1/.test(env.VITE_API_URL))) {
    console.warn('\n⚠ VITE_API_URL ayarlı değil veya localhost: yayındaki site API\'ye ulaşamaz. Vercel → Environment Variables → VITE_API_URL = Render adresi.\n');
  }
  return {
    plugins: [react()],
    server: { port: 5173 },
  };
});
