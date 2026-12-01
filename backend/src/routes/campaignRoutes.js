import express from 'express';
import {
  getPublicCampaigns,
  getCampaignById,
  getMyCampaigns,
  joinCampaign,
  cancelCampaignParticipation,
} from '../controllers/campaignController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

// 1. Get all public campaigns with live counts
router.get('/', getPublicCampaigns);

// 2. Get current student's joined campaigns
router.get('/my', requireAuth, getMyCampaigns);

// 3. Get single campaign details with live registration status
router.get('/:id', getCampaignById);

// 4. Register student for a campaign
router.post('/:id/join', requireAuth, joinCampaign);

// 5. Cancel registration
router.post('/:id/cancel', requireAuth, cancelCampaignParticipation);

export default router;
