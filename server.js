import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { globalLimiter } from './src/middleware/rateLimiter.js';
import authRoutes from './src/routes/auth.js';
import contactRoutes from './src/routes/contact.js';

if (!process.env.JWT_SECRET) {
  console.error('ERROR: JWT_SECRET must be set in .env');
  process.exit(1);
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT ?? 3000;

app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
}));

app.use(express.json({ limit: '10kb' }));
app.use(globalLimiter);
app.use(express.static(join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api/contact', contactRoutes);

app.use('/api/*', (req, res) => res.status(404).json({ error: 'Not found' }));

app.get('*', (req, res) => res.sendFile(join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => console.log(`Portfolio running at http://localhost:${PORT}`));
