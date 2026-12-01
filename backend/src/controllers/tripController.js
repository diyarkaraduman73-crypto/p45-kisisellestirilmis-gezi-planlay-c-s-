// SUNUM KATMANI (API): rotalar
import * as tripService from '../services/tripService.js';
import * as routePlanService from '../services/routePlanService.js';
import * as aiGuideService from '../services/aiGuideService.js';
import * as budgetService from '../services/budgetService.js';
import * as summaryService from '../services/summaryService.js';

export const get = async (req, res) => res.json(await tripService.getTrip(req.actor, req.params.id));
export const getShared = async (req, res) => res.json(await tripService.getTripByShareCode(req.params.code));
export const create = async (req, res) => res.status(201).json(await tripService.createTrip(req.actor, req.body || {}));
export const update = async (req, res) => res.json(await tripService.updateTrip(req.actor, req.params.id, req.body || {}));
export const remove = async (req, res) => {
  await tripService.deleteTrip(req.actor, req.params.id);
  res.status(204).end();
};
export const share = async (req, res) => res.json(await tripService.shareTrip(req.actor, req.params.id, req.body || {}));
export const plan = async (req, res) => res.json(await routePlanService.previewPlan(req.actor, req.body || {}));
export const generate = async (req, res) => res.status(201).json(await routePlanService.generateAndSave(req.actor, req.body || {}));
export const dayPath = async (req, res) => res.json(await tripService.getDayPath(req.actor, req.params.id, req.params.day));
export const sharedDayPath = async (req, res) => res.json(await tripService.getSharedDayPath(req.params.code, req.params.day));
export const guide = async (req, res) => res.status(201).json(await aiGuideService.createGuide(req.actor, req.params.id));
// Bütçe optimizasyonu (Hafta 11)
export const budget = async (req, res) => res.json(await budgetService.getBudget(req.actor, req.params.id, req.query));
export const setBudget = async (req, res) => res.json(await budgetService.setBudget(req.actor, req.params.id, req.body || {}));
export const applyBudget = async (req, res) => res.json(await budgetService.applyBudget(req.actor, req.params.id, req.body || {}));

// Gezi özeti ve dışa aktarma (Hafta 12)
function sendFile(res, file) {
  res.setHeader('Content-Type', file.contentType);
  // Dosya adı hem düz ASCII (eski tarayıcılar) hem UTF-8 (RFC 5987) olarak
  res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"; filename*=UTF-8''${encodeURIComponent(file.filename)}`);
  res.setHeader('Cache-Control', 'no-store'); // kişisel veri içerebilir: ara belleklerde saklanmasın
  res.send(file.body);
}
export const summary = async (req, res) => res.json(await summaryService.getSummary(req.actor, req.params.id));
export const sharedSummary = async (req, res) => res.json(await summaryService.getSharedSummary(req.params.code));
export const exportTrip = async (req, res) => sendFile(res, await summaryService.exportTrip(req.actor, req.params.id, req.query));
export const exportShared = async (req, res) => sendFile(res, await summaryService.exportShared(req.params.code, req.query));
