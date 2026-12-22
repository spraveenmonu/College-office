import express from 'express';
import { requireAuth } from '../auth.js';
import { executeSafeTool, getOrgOverviewCounts, getToolCatalogForUser } from '../tools.js';

const router = express.Router();
router.use(requireAuth);

router.get('/overview', (req, res) => {
  res.json({
    role: req.user.role,
    counts: getOrgOverviewCounts(req.user),
    tools: getToolCatalogForUser(req.user.role),
  });
});

// Direct read-only query endpoint routed through the exact same safe tool gateway
router.post('/query', (req, res) => {
  const { tool, params } = req.body || {};
  const result = executeSafeTool(String(tool || ''), params || {}, req.user);
  if (result.denied) return res.status(403).json(result);
  if (!result.ok) return res.status(400).json(result);
  res.json(result);
});

export default router;
