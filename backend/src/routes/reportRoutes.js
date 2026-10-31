import express from 'express';
import {
  submitReport,
  getMyReports,
  getReportById,
  getAdminReports,
  updateReportStatus,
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

// 3. Administrator route: view all reports across campus
router.get(
  '/admin/all',
  requireAdmin,
  getAdminReports
);

// 4. Administrator route: update report status
router.patch(
  '/:id/status',
  requireAdmin,
  updateReportStatus
);

// 5. Get authorized report by ID or reference ID
router.get(
  '/:id',
  requireAuth,
  getReportById
);

export default router;
