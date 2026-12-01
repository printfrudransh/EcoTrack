import express from 'express';
import {
  submitReport,
  getMyReports,
  getReportById,
  getAdminReports,
  getReportStats,
  getReportLocationSummary,
  getReportCategorySummary,
  updateReportStatus,
  getReportHistory,
} from '../controllers/reportController.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { uploadReportPhoto, handleUpload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// 1. Submit an environmental issue report (student)
router.post(
  '/',
  requireAuth,
  handleUpload(uploadReportPhoto),
  submitReport
);

// 2. Get current authenticated student's reports
router.get(
  '/my',
  requireAuth,
  getMyReports
);

// 3. Administrator route: report statistics (6 KPI cards + category distribution)
router.get(
  '/admin/stats',
  requireAdmin,
  getReportStats
);

// Administrator route: location summary
router.get(
  '/admin/location-summary',
  requireAdmin,
  getReportLocationSummary
);

// Administrator route: category summary
router.get(
  '/admin/category-summary',
  requireAdmin,
  getReportCategorySummary
);

// 4. Administrator route: view all reports across campus
router.get(
  '/admin/all',
  requireAdmin,
  getAdminReports
);

// 5. Administrator route: view status audit history for a report
router.get(
  '/:id/history',
  requireAdmin,
  getReportHistory
);

// 6. Administrator route: update report status
router.patch(
  '/:id/status',
  requireAdmin,
  updateReportStatus
);

// 7. Get authorized report by ID or reference ID
router.get(
  '/:id',
  requireAuth,
  getReportById
);

export default router;
