import express from 'express';
import { db, one } from '../db.js';
import { requireAuth, signToken, verifyPassword } from '../auth.js';

const router = express.Router();

router.post('/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = one(
    db.prepare('SELECT id, name, email, password_hash, role, department, title FROM users WHERE LOWER(email) = ?'),
    email,
  );
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    title: user.title,
  };

  const token = signToken(safeUser);
  db.prepare(`
    INSERT INTO audit_logs (user_id, user_email, user_role, action, status, row_count)
    VALUES (?, ?, ?, 'login', 'allowed', 1)
  `).run(safeUser.id, safeUser.email, safeUser.role);

  res.json({ token, user: safeUser });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
