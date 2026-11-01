import express from 'express';
import {
  submitActivity,
  getMyActivities,
  getStudentDashboardSummary,
  getActivityById,
  getAdminActivities,
  getActivityStats,
  updateActivityStatus,
  bulkActivityAction,
  getActivityHistory,
  getDepartmentsList,
} from '../controllers/activityController.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { uploadActivityPhoto, handleUpload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// 1. Submit a new environmental activity (student)
router.post(
  '/',
  requireAuth,
  handleUpload(uploadActivityPhoto),
  submitActivity
);

// 2. Get current authenticated student's activity history
router.get(
  '/my',
  requireAuth,
  getMyActivities
);

// 2b. Get student dashboard statistics summary directly from MySQL
router.get(
  '/summary',
  requireAuth,
  getStudentDashboardSummary
);

// 3. Administrator route: activity verification statistics (7 KPI cards)
router.get(
  '/admin/stats',
  requireAdmin,
  getActivityStats
);

// 4. Administrator route: distinct departments for filtering
router.get(
  '/admin/departments',
  requireAdmin,
  getDepartmentsList
);

// 5. Administrator route: view all activities across campus
router.get(
  '/admin/all',
  requireAdmin,
  getAdminActivities
);

// 6. Administrator route: bulk action on submissions
router.post(
  '/admin/bulk',
  requireAdmin,
  bulkActivityAction
);

// 7. Administrator route: view status audit history for an activity
router.get(
  '/:id/history',
  requireAdmin,
  getActivityHistory
);

// 8. Administrator route: update activity verification status
router.patch(
  '/:id/status',
  requireAdmin,
  updateActivityStatus
);

// 9. Get authorized activity by ID
router.get(
  '/:id',
  requireAuth,
  getActivityById
);


export default router;
