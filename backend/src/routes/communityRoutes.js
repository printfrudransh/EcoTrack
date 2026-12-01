import express from 'express';
import {
  listCommunityStudents,
  getStudentContributionProfile,
  compareStudentContributions,
} from '../controllers/communityImpactController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

// All Community Impact routes strictly enforce session authentication
router.get('/students', requireAuth, listCommunityStudents);
router.get('/students/:studentId', requireAuth, getStudentContributionProfile);
router.get('/compare/:studentId', requireAuth, compareStudentContributions);

export default router;
