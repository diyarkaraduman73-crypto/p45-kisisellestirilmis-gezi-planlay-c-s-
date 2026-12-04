// Express uygulaması (test edilebilmesi için sunucu başlatmadan ayrı tutulur).
import express from 'express';
import cors from 'cors';
import apiRouter from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { securityHeaders } from './middleware/security.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Render bir proxy arkasında çalışır
// CORS: izin verilen site adresleri. Sondaki "/" ve boşluklar yok sayılır (sık yapılan ayar hatası).
const origins = (process.env.CORS_ORIGIN || '*')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean)
  // Render Blueprint'teki fromService yalnızca alan adını verir (ör. gezi.onrender.com): https:// eklenir
  .map((s) => (s === '*' || /^https?:\/\//.test(s) ? s : `https://${s}`));

// exposedHeaders: tarayıcıdaki kod indirilen dosyanın adını (H12) ve 429 bekleme süresini okuyabilsin
app.use(cors({ origin: origins.includes('*') ? true : origins, exposedHeaders: ['Content-Disposition', 'Retry-After'] }));
app.use(securityHeaders);
app.use(express.json({ limit: '100kb' })); // aşırı büyük gövdeler reddedilir

app.get('/', (_req, res) => res.json({ name: 'P45 Gezi Planlayıcı API', health: '/api/health' }));
app.use('/api', apiRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
