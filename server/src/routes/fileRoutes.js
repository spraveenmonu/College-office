import express from 'express';
import { db, rows, one } from '../db.js';
import { requireAuth } from '../auth.js';

const router = express.Router();
router.use(requireAuth);

function canViewFile(file, user) {
  if (user.role === 'admin') return true;
  if (file.owner_id === user.id) return true;
  if (file.visibility === 'org') return true;
  if (file.visibility === 'department' && file.department === user.department) return true;
  return false;
}

function canEditFile(file, user) {
  if (user.role === 'admin') return true;
  if (file.owner_id === user.id) return true;
  if (file.module === 'emergency') return user.role === 'manager' || user.role === 'admin';
  if (file.visibility === 'org' && user.role === 'manager') return true;
  return false;
}

function serializeFile(file, includeContent = false) {
  const base = {
    id: file.id,
    title: file.title,
    module: file.module,
    template_type: file.template_type,
    owner_id: file.owner_id,
    owner_name: file.owner_name,
    visibility: file.visibility,
    department: file.department,
    is_pinned: Boolean(file.is_pinned),
    created_at: file.created_at,
    updated_at: file.updated_at,
  };
  if (includeContent) {
    try {
      base.content = JSON.parse(file.content_json);
    } catch {
      base.content = {};
    }
  }
  return base;
}

// List saved files visible to the current user
router.get('/', (req, res) => {
  const moduleFilter = req.query.module ? String(req.query.module) : null;
  const search = req.query.q ? String(req.query.q).trim().toLowerCase() : '';

  const allFiles = moduleFilter
    ? rows(db.prepare('SELECT * FROM files WHERE module = ? ORDER BY is_pinned DESC, updated_at DESC'), moduleFilter)
    : rows(db.prepare('SELECT * FROM files ORDER BY is_pinned DESC, updated_at DESC'));

  const filtered = allFiles
    .filter((f) => canViewFile(f, req.user))
    .filter((f) => (!search ? true : f.title.toLowerCase().includes(search) || f.template_type.toLowerCase().includes(search)))
    .map((f) => ({
      ...serializeFile(f, f.module === 'emergency'),
      canEdit: canEditFile(f, req.user),
    }));

  res.json({ files: filtered });
});

// Get single file with content
router.get('/:id', (req, res) => {
  const file = one(db.prepare('SELECT * FROM files WHERE id = ?'), Number(req.params.id));
  if (!file) return res.status(404).json({ error: 'File not found.' });
  if (!canViewFile(file, req.user)) return res.status(403).json({ error: 'You do not have permission to open this file.' });

  res.json({ file: { ...serializeFile(file, true), canEdit: canEditFile(file, req.user) } });
});

// Create new file
router.post('/', (req, res) => {
  const { title, module, template_type, content, visibility } = req.body || {};
  const validModules = ['docs', 'sheets', 'slides', 'emergency'];
  if (!validModules.includes(module)) {
    return res.status(400).json({ error: 'Invalid module type.' });
  }
  const cleanTitle = String(title || 'Untitled').trim().slice(0, 140);
  const contentJson = JSON.stringify(content || {});
  const vis = ['private', 'department', 'org'].includes(visibility) ? visibility : 'org';

  const result = db.prepare(`
    INSERT INTO files (title, module, template_type, content_json, owner_id, owner_name, visibility, department)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    cleanTitle,
    module,
    String(template_type || 'blank'),
    contentJson,
    req.user.id,
    req.user.name,
    vis,
    req.user.department,
  );

  const fileId = Number(result.lastInsertRowid);
  db.prepare(`
    INSERT INTO file_versions (file_id, version_number, content_json, saved_by, note)
    VALUES (?, 1, ?, ?, ?)
  `).run(fileId, contentJson, req.user.name, 'Created file');

  const created = one(db.prepare('SELECT * FROM files WHERE id = ?'), fileId);
  res.status(201).json({ file: { ...serializeFile(created, true), canEdit: true } });
});

// Save / update file & create snapshot version
router.put('/:id', (req, res) => {
  const fileId = Number(req.params.id);
  const existing = one(db.prepare('SELECT * FROM files WHERE id = ?'), fileId);
  if (!existing) return res.status(404).json({ error: 'File not found.' });
  if (!canEditFile(existing, req.user)) {
    return res.status(403).json({ error: 'You do not have permission to modify this file.' });
  }

  const nextTitle = req.body?.title !== undefined ? String(req.body.title).trim().slice(0, 140) || existing.title : existing.title;
  const nextVisibility = ['private', 'department', 'org'].includes(req.body?.visibility)
    ? req.body.visibility
    : existing.visibility;
  const nextContentJson = req.body?.content !== undefined ? JSON.stringify(req.body.content) : existing.content_json;
  const saveNote = String(req.body?.note || 'Saved changes').slice(0, 120);

  db.prepare(`
    UPDATE files
    SET title = ?, visibility = ?, content_json = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(nextTitle, nextVisibility, nextContentJson, fileId);

  if (req.body?.content !== undefined) {
    const ver = one(db.prepare('SELECT COALESCE(MAX(version_number), 0) AS max_v FROM file_versions WHERE file_id = ?'), fileId);
    const nextVer = Number(ver?.max_v || 0) + 1;
    db.prepare(`
      INSERT INTO file_versions (file_id, version_number, content_json, saved_by, note)
      VALUES (?, ?, ?, ?, ?)
    `).run(fileId, nextVer, nextContentJson, req.user.name, saveNote);
  }

  const updated = one(db.prepare('SELECT * FROM files WHERE id = ?'), fileId);
  res.json({ file: { ...serializeFile(updated, true), canEdit: true } });
});

// Delete file
router.delete('/:id', (req, res) => {
  const fileId = Number(req.params.id);
  const existing = one(db.prepare('SELECT * FROM files WHERE id = ?'), fileId);
  if (!existing) return res.status(404).json({ error: 'File not found.' });
  if (!canEditFile(existing, req.user)) {
    return res.status(403).json({ error: 'You do not have permission to delete this file.' });
  }
  db.prepare('DELETE FROM files WHERE id = ?').run(fileId);
  res.json({ ok: true });
});

// Version history list
router.get('/:id/versions', (req, res) => {
  const fileId = Number(req.params.id);
  const existing = one(db.prepare('SELECT * FROM files WHERE id = ?'), fileId);
  if (!existing) return res.status(404).json({ error: 'File not found.' });
  if (!canViewFile(existing, req.user)) return res.status(403).json({ error: 'Forbidden.' });

  const versions = rows(
    db.prepare('SELECT id, version_number, saved_by, note, created_at FROM file_versions WHERE file_id = ? ORDER BY version_number DESC LIMIT 20'),
    fileId,
  );
  res.json({ versions });
});

// Restore specific version
router.post('/:id/versions/:versionId/restore', (req, res) => {
  const fileId = Number(req.params.id);
  const versionId = Number(req.params.versionId);
  const existing = one(db.prepare('SELECT * FROM files WHERE id = ?'), fileId);
  if (!existing) return res.status(404).json({ error: 'File not found.' });
  if (!canEditFile(existing, req.user)) return res.status(403).json({ error: 'Forbidden.' });

  const version = one(db.prepare('SELECT * FROM file_versions WHERE id = ? AND file_id = ?'), versionId, fileId);
  if (!version) return res.status(404).json({ error: 'Version not found.' });

  db.prepare(`UPDATE files SET content_json = ?, updated_at = datetime('now') WHERE id = ?`).run(version.content_json, fileId);
  const maxVer = one(db.prepare('SELECT COALESCE(MAX(version_number), 0) AS max_v FROM file_versions WHERE file_id = ?'), fileId);
  db.prepare(`
    INSERT INTO file_versions (file_id, version_number, content_json, saved_by, note)
    VALUES (?, ?, ?, ?, ?)
  `).run(fileId, Number(maxVer.max_v) + 1, version.content_json, req.user.name, `Restored v${version.version_number}`);

  const updated = one(db.prepare('SELECT * FROM files WHERE id = ?'), fileId);
  res.json({ file: { ...serializeFile(updated, true), canEdit: true } });
});

export default router;
