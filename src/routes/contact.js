import { Router } from 'express';
import { getDb } from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';
import { contactLimiter } from '../middleware/rateLimiter.js';
import { sendContactEmail } from '../services/email.js';

const router = Router();

router.post('/', requireAuth, contactLimiter, async (req, res) => {
  try {
    const subject = String(req.body.subject ?? '').trim().slice(0, 200);
    const message = String(req.body.message ?? '').trim().slice(0, 5000);

    if (!subject) return res.status(400).json({ error: 'Subject is required.' });
    if (!message) return res.status(400).json({ error: 'Message is required.' });

    const db = getDb();
    const ip = req.ip ?? req.socket?.remoteAddress;

    db.prepare(
      'INSERT INTO messages (user_id, subject, body, ip_address) VALUES (?, ?, ?, ?)'
    ).run(req.user.id, subject, message, ip);

    try {
      await sendContactEmail({
        fromName: req.user.name,
        fromEmail: req.user.email,
        subject,
        message,
      });
    } catch (emailErr) {
      console.error('Email send failed (message saved):', emailErr.message);
      return res.status(200).json({ success: true, warning: 'Message saved but email delivery failed.' });
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Contact error:', err);
    return res.status(500).json({ error: 'Failed to send message. Please try again.' });
  }
});

export default router;
