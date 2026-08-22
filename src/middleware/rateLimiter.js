import rateLimit from 'express-rate-limit';

const json = (msg) => ({ error: msg });

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: json('Too many requests, please try again later.'),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: json('Too many login attempts, please try again in 15 minutes.'),
});

export const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => String(req.user?.id ?? req.ip),
  standardHeaders: true,
  legacyHeaders: false,
  message: json('Message limit reached. Please wait an hour before sending another.'),
});
