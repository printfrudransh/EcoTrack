import express from 'express';
import session from 'express-session';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/authRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import campaignRoutes from './routes/campaignRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import communityRoutes from './routes/communityRoutes.js';
import {
  getStudentDashboardSummary,
  getStudentImpactSummaryHandler,
  getStudentImpactHistoryHandler,
  getOfficialFactorsHandler,
  getStudentImpactDistributionHandler,
} from './controllers/activityController.js';
import { getLeaderboard } from './controllers/authController.js';
import { requireAuth } from './middleware/authMiddleware.js';
import { uploadBaseDir } from './middleware/uploadMiddleware.js';
import { initializeDatabase, pool } from './config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = parseInt(process.env.PORT || '5000', 10);
const HOST = process.env.HOST || '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';

// Trust Render / reverse-proxy headers so secure session cookies work over HTTPS
app.set('trust proxy', 1);

// Enforce strong session secret in production
if (!process.env.SESSION_SECRET) {
  if (isProd) {
    console.error('[Fatal Security Error] SESSION_SECRET must be set in production environment.');
    process.exit(1);
  } else {
    console.warn('[Security Warning] SESSION_SECRET is not set. Using development fallback secret.');
  }
}

// Normalize configured frontend origin(s) for strict CORS matching
function normalizeOrigin(origin) {
  return origin ? origin.trim().replace(/\/+$/, '') : '';
}

const allowedOrigins = new Set(
  [...(process.env.FRONTEND_URL || '').split(','), process.env.RENDER_EXTERNAL_URL || '']
    .map(normalizeOrigin)
    .filter(Boolean)
);

if (!isProd) {
  allowedOrigins.add('http://localhost:5173');
  allowedOrigins.add('http://127.0.0.1:5173');
}

// CORS Middleware: permits same-origin unified requests plus configured FRONTEND_URL / RENDER_EXTERNAL_URL
app.use(cors((req, callback) => {
  const origin = req.header('Origin');
  if (!origin) {
    return callback(null, { origin: false });
  }
  const normalized = normalizeOrigin(origin);
  const host = req.get('host');
  const serverOrigin = host ? `${req.protocol}://${host}` : '';
  if ((serverOrigin && normalized === normalizeOrigin(serverOrigin)) || allowedOrigins.has(normalized)) {
    return callback(null, { origin: true, credentials: true });
  }
  const corsErr = new Error('Not allowed by CORS');
  corsErr.statusCode = 403;
  return callback(corsErr);
}));

app.use(express.json());

// Session-based authentication with HttpOnly cookies
app.use(session({
  name: 'ecotrack_session',
  secret: process.env.SESSION_SECRET || 'ecotrack_dev_fallback_secret_change_in_prod',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd && process.env.CROSS_ORIGIN_COOKIES === 'true' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  },
}));

// Request Logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[API] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Static uploads directory (evidence images)
app.use('/uploads', express.static(uploadBaseDir));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/community', communityRoutes);

// Student dashboard summary endpoint
app.get('/api/dashboard/summary', requireAuth, getStudentDashboardSummary);

// Student environmental impact endpoints
app.get('/api/impact/summary', requireAuth, getStudentImpactSummaryHandler);
app.get('/api/impact/history', requireAuth, getStudentImpactHistoryHandler);
app.get('/api/impact/factors', getOfficialFactorsHandler);
app.get('/api/impact/distribution', requireAuth, getStudentImpactDistributionHandler);

// Campus Green Leaderboard endpoint
app.get('/api/leaderboard', getLeaderboard);

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1 as db_check');
    return res.status(200).json({
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString(),
      service: 'EcoTrack Backend API',
    });
  } catch (err) {
    console.error('[Health Check Error] Database connectivity check failed:', err.message);
    return res.status(503).json({
      status: 'degraded',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
      error: isProd ? 'Database connectivity check failed.' : err.message,
    });
  }
});

// Ensure unknown /api/* and missing /uploads/* paths return JSON 404 instead of index.html
app.use('/api', (req, res) => {
  return res.status(404).json({
    success: false,
    error: `API route not found: ${req.method} ${req.originalUrl}`,
  });
});

app.use('/uploads', (req, res) => {
  return res.status(404).json({
    success: false,
    error: 'Uploaded file not found.',
  });
});

// Serve the production-built React + Vite frontend from root dist/
const frontendDistDir = path.resolve(__dirname, '../../dist');
const frontendIndexHtml = path.join(frontendDistDir, 'index.html');

if (fs.existsSync(frontendIndexHtml)) {
  app.use(express.static(frontendDistDir));
  app.get('*', (req, res) => {
    return res.sendFile(frontendIndexHtml);
  });
} else {
  app.get('/', (req, res) => {
    return res.status(200).json({
      status: 'ok',
      service: 'EcoTrack Backend API',
      message: 'Frontend build (dist/index.html) not found. Run "npm run build" from repository root.',
    });
  });
}

// Global error-handling middleware (prevents leaking stack traces or internal errors)
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  const status = err.statusCode || err.status || 500;
  if (status >= 500) {
    console.error('[Unhandled Server Error]', err);
  }
  return res.status(status).json({
    success: false,
    error: status >= 500 && isProd
      ? 'An internal server error occurred.'
      : (err.message || 'Request failed.'),
  });
});

// Start Server & Initialize Database
async function startServer() {
  try {
    await initializeDatabase();
    const server = app.listen(PORT, HOST, () => {
      console.log(`=================================================`);
      console.log(`🌱 EcoTrack Backend API is running`);
      console.log(`🚀 Host: ${HOST} | Port: ${PORT}`);
      console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🛡️  Auth Endpoints: /api/auth`);
      console.log(`=================================================`);
    });

    const shutdown = async (signal) => {
      console.log(`[Server] Received ${signal}. Closing HTTP server and MySQL pool...`);
      server.close(async () => {
        try {
          await pool.end();
        } catch (poolErr) {
          console.error('[Shutdown Error] Failed to close MySQL pool cleanly:', poolErr.message);
        }
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('Fatal: Could not initialize backend database:', err.message);
    process.exit(1);
  }
}

startServer();
