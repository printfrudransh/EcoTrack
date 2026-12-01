import express from 'express';
import session from 'express-session';
import cors from 'cors';
import dotenv from 'dotenv';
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
import { MySQLSessionStore } from './config/sessionStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 5001;
const isVercel = Boolean(process.env.VERCEL);
const isProd = process.env.NODE_ENV === 'production' || isVercel;

// Trust reverse proxy headers (required for secure cookies behind Vercel)
app.set('trust proxy', 1);

// Validate environment
if (!process.env.SESSION_SECRET && isProd) {
  console.warn('[Security Warning] SESSION_SECRET is not set in environment. Using default fallback.');
}

// Build allowed CORS origins for local dev, vercel dev, and Vercel preview/production deployments
const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);
if (process.env.FRONTEND_URL) {
  process.env.FRONTEND_URL.split(',').map((o) => o.trim()).filter(Boolean).forEach((o) => allowedOrigins.add(o));
}
if (process.env.VERCEL_URL) {
  allowedOrigins.add(`https://${process.env.VERCEL_URL}`);
}
if (process.env.VERCEL_BRANCH_URL) {
  allowedOrigins.add(`https://${process.env.VERCEL_BRANCH_URL}`);
}
if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  allowedOrigins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
}

// CORS Middleware with credentials support for session cookies
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

app.use(express.json());

// Memoized lazy database initialization for serverless/Fluid Compute invocations
// Runs before session middleware so the persistent sessions table is ready on cold start
let dbInitPromise = null;
function ensureDatabaseInitialized() {
  if (!dbInitPromise) {
    dbInitPromise = initializeDatabase().catch((err) => {
      dbInitPromise = null;
      throw err;
    });
  }
  return dbInitPromise;
}

app.use(async (req, res, next) => {
  try {
    await ensureDatabaseInitialized();
    next();
  } catch (err) {
    console.error('[Database Middleware Error]', err.message);
    res.status(500).json({
      success: false,
      error: 'Database initialization failed.',
    });
  }
});

// Session-based authentication with HttpOnly cookies backed by MySQL/TiDB store
app.use(session({
  name: 'ecotrack_session',
  secret: process.env.SESSION_SECRET || 'ecotrack_secure_session_secret_2026_campus_green',
  store: new MySQLSessionStore(),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  },
}));

// Request Logger in dev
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
    const [rows] = await pool.query('SELECT 1 as db_check');
    res.json({
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString(),
      service: 'EcoTrack Authentication API (Phase 1)',
    });
  } catch (err) {
    res.status(500).json({
      status: 'degraded',
      database: 'disconnected',
      error: err.message,
    });
  }
});

// Start Server & Initialize Database when running locally (Vercel imports default export directly)
async function startServer() {
  try {
    await ensureDatabaseInitialized();
    app.listen(PORT, () => {
      console.log(`=================================================`);
      console.log(`🌱 EcoTrack Backend API (Phase 1) is running`);
      console.log(`🚀 Port: ${PORT}`);
      console.log(`📡 URL: http://localhost:${PORT}`);
      console.log(`🛡️  Auth Endpoints: http://localhost:${PORT}/api/auth`);
      console.log(`=================================================`);
    });
  } catch (err) {
    console.error('Fatal: Could not initialize backend database:', err);
    process.exit(1);
  }
}

if (!isVercel) {
  startServer();
}

export default app;
