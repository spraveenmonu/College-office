import express from 'express';
import { db, rows } from '../db.js';
import { requireAuth } from '../auth.js';

const router = express.Router();
router.use(requireAuth);

// Always accessible to every logged-in role (Staff, Manager, Admin)
router.get('/contacts', (req, res) => {
  const category = req.query.category ? String(req.query.category).trim() : '';
  const data = category
    ? rows(
        db.prepare('SELECT * FROM emergency_contacts WHERE LOWER(category) = LOWER(?) ORDER BY priority ASC, name ASC'),
        category,
      )
    : rows(db.prepare('SELECT * FROM emergency_contacts ORDER BY priority ASC, category ASC, name ASC'));
  res.json({ contacts: data });
});

router.get('/incidents', (_req, res) => {
  const data = rows(db.prepare('SELECT * FROM incidents ORDER BY reported_date DESC LIMIT 20'));
  res.json({ incidents: data });
});

router.get('/bundle', (_req, res) => {
  const contacts = rows(db.prepare('SELECT * FROM emergency_contacts ORDER BY priority ASC, category ASC'));
  const incidents = rows(db.prepare('SELECT * FROM incidents ORDER BY reported_date DESC LIMIT 10'));
  const playbooks = rows(
    db.prepare("SELECT id, title, template_type, content_json, updated_at FROM files WHERE module = 'emergency' ORDER BY id ASC"),
  ).map((p) => {
    let content = {};
    try {
      content = JSON.parse(p.content_json);
    } catch {
      content = {};
    }
    return {
      id: p.id,
      title: p.title,
      template_type: p.template_type,
      updated_at: p.updated_at,
      content,
    };
  });

  res.json({
    syncedAt: new Date().toISOString(),
    contacts,
    incidents,
    playbooks,
  });
});

export default router;
