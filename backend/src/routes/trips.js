import { Router } from 'express';
import * as c from '../controllers/tripController.js';
import { asyncHandler as h } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../utils/rateLimit.js';

// Harita yolu uçları harici servise gidebildiği için kullanıcı/IP başına sınırlı (Hafta 9)
const pathLimit = rateLimit({ max: 60, windowMs: 60_000 });
// Yapay zekâ rehberi: kullanıcı başına 10 dakikada 5 üretim (Hafta 10, Y6)
const guideLimit = rateLimit({ max: 5, windowMs: 10 * 60_000, message: 'Kısa sürede çok fazla rehber ürettiniz; 10 dakika içinde tekrar deneyin.' });

// Dışa aktarma dosya üretir: kullanıcı/IP başına dakikada 20 (Hafta 12)
const exportLimit = rateLimit({ max: 20, windowMs: 60_000, message: 'Kısa sürede çok fazla dosya indirdiniz; bir dakika sonra tekrar deneyin.' });

const router = Router();

router.get('/shared/:code', h(c.getShared));          // herkese açık, yalnızca paylaşım açıksa
router.get('/shared/:code/days/:day/path', pathLimit, h(c.sharedDayPath)); // herkese açık, başlangıç noktası hariç
router.get('/shared/:code/summary', h(c.sharedSummary));                    // herkese açık özet (maliyet/bütçe yok)
router.get('/shared/:code/export', exportLimit, h(c.exportShared));         // herkese açık dışa aktarma
router.post('/plan', requireAuth, h(c.plan));         // önizleme: profil + kısıtlar → gün gün plan (kaydetmez)
router.post('/generate', requireAuth, h(c.generate)); // üret + kaydet (plan sunucuda yeniden üretilir)
router.post('/', requireAuth, h(c.create));           // elle rota; giriş yapan adına
router.get('/:id', requireAuth, h(c.get));            // sahibi veya yönetici
router.patch('/:id', requireAuth, h(c.update));       // sahibi veya yönetici
router.delete('/:id', requireAuth, h(c.remove));      // sahibi veya yönetici
router.get('/:id/days/:day/path', requireAuth, pathLimit, h(c.dayPath)); // gerçek yürüme yolu (harita servisi)
router.post('/:id/guide', requireAuth, guideLimit, h(c.guide)); // yapay zekâ ile kişisel gezi rehberi + öneriler
router.post('/:id/share', requireAuth, h(c.share));   // sahibi: paylaşımı aç/kapat, bağlantıyı yenile
// Bütçe optimizasyonu (Hafta 11): maliyet + durum + öneriler; sınır/kişi sayısı; önerileri uygula
router.get('/:id/budget', requireAuth, h(c.budget));
router.put('/:id/budget', requireAuth, h(c.setBudget));
router.post('/:id/budget/apply', requireAuth, h(c.applyBudget));
// Gezi özeti (Hafta 12): metrikler, dağılımlar, harita verisi; dışa aktarma csv | ics | json
router.get('/:id/summary', requireAuth, h(c.summary));
router.get('/:id/export', requireAuth, exportLimit, h(c.exportTrip));

export default router;
