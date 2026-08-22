import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDb } from '../config/database.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS ?? '12', 10);

router.post('/register', authLimiter, async (req, res) => {
  try {
    const name = String(req.body.name ?? '').trim().slice(0, 100);
    const email = String(req.body.email ?? '').trim().slice(0, 254).toLowerCase();
    const password = String(req.body.password ?? '');

    if (!name) return res.status(400).json({ error: 'Name is required.' });
    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Valid email is required.' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    if (password.length > 128) return res.status(400).json({ error: 'Password is too long.' });

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return res.status(409).json({ error: 'An account with that email already exists.' });

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
    const result = db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)').run(email, password_hash, name);

    const user = { id: result.lastInsertRowid, email, name };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRY ?? '7d' });

    return res.status(201).json({ token, user });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

router.post('/login', authLimiter, async (req, res) => {
  try {
    const email = String(req.body.email ?? '').trim().toLowerCase();
    const password = String(req.body.password ?? '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const db = getDb();
    const row = db.prepare('SELECT id, email, name, password_hash FROM users WHERE email = ?').get(email);

    const INVALID = { error: 'Invalid email or password.' };
    if (!row) return res.status(401).json(INVALID);

    const match = await bcrypt.compare(password, row.password_hash);
    if (!match) return res.status(401).json(INVALID);

    const user = { id: row.id, email: row.email, name: row.name };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRY ?? '7d' });

    return res.status(200).json({ token, user });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

export default router;
