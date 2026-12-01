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
import { initializeDatabase, pool } from './config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 5001;
const isProd = process.env.NODE_ENV === 'production';

// Validate environment
if (!process.env.SESSION_SECRET && isProd) {
  console.warn('[Security Warning] SESSION_SECRET is not set in environment. Using default fallback.');
}

// CORS Middleware with credentials support for session cookies
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    process.env.FRONTEND_URL || 'http://localhost:5173',
  ],
  credentials: true,
}));

app.use(express.json());

// Session-based authentication with HttpOnly cookies
app.use(session({
  name: 'ecotrack_session',
  secret: process.env.SESSION_SECRET || 'ecotrack_secure_session_secret_2026_campus_green',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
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
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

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

// Start Server & Initialize Database
async function startServer() {
  try {
    await initializeDatabase();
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

startServer();
