import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/error.js';
import authRoutes from './routes/auth.routes.js';
import interviewRoutes from './routes/interview.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import resumeRoutes from './routes/resume.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set('trust proxy', 1); // Render sits behind a proxy; needed so rate limiting sees the real client IP
app.use(helmet({ contentSecurityPolicy: false })); // CSP off so the Razorpay checkout script can load; tighten it for a stricter setup
app.use(cors({ origin: env.clientUrl }));
app.use(express.json({ limit: '1mb' }));
if (!env.isProd) app.use(morgan('dev'));

app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api', notFound);

// In production the same Express app also serves the built React files,
// so the whole product is ONE deployment on Render with no CORS problems.
if (env.isProd) {
  const dist = path.join(__dirname, '../../client/dist');
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html'))); // React Router handles the URL
}

app.use(notFound);
app.use(errorHandler);

export default app;
