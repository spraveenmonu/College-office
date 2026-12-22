import express from 'express';
import { requireAuth } from '../auth.js';
import { config } from '../config.js';
import { askDatabaseAI, transformTextWithAI } from '../aiService.js';
import { getToolCatalogForUser } from '../tools.js';

const router = express.Router();
router.use(requireAuth);

router.get('/status', (req, res) => {
  res.json({
    mode: config.anthropicApiKey ? 'claude' : 'local',
    model: config.anthropicApiKey ? config.claudeModel : 'Safe Local Tool-Calling Engine',
    tools: getToolCatalogForUser(req.user.role),
  });
});

router.post('/ask', async (req, res) => {
  try {
    const prompt = String(req.body?.prompt || '').trim();
    const moduleName = String(req.body?.module || 'docs');
    const result = await askDatabaseAI({ prompt, user: req.user, moduleName });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: `AI service error: ${err.message}` });
  }
});

router.post('/transform', async (req, res) => {
  try {
    const { text, action } = req.body || {};
    if (!['rewrite', 'summarize'].includes(action)) {
      return res.status(400).json({ error: 'Action must be "rewrite" or "summarize".' });
    }
    const result = await transformTextWithAI({ text, action });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: `Transform error: ${err.message}` });
  }
});

export default router;
