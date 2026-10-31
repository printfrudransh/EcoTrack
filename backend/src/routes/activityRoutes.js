import express from 'express';
import {
  submitActivity,
  getMyActivities,
  getActivityById,
  getAdminActivities,
  updateActivityStatus,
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

// 3. Administrator route: view all activities across campus
router.get(
  '/admin/all',
  requireAdmin,
  getAdminActivities
);

// 4. Administrator route: update activity verification status
router.patch(
  '/:id/status',
  requireAdmin,
  updateActivityStatus
);

// 5. Get authorized activity by ID
router.get(
  '/:id',
  requireAuth,
  getActivityById
);

export default router;
