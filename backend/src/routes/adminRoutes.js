import express from 'express';
import { requireAdmin } from '../middleware/authMiddleware.js';
import {
  getAdminOverview,
  getEnvironmentalImpact,
  getRecentAdminActions,
  getCampaignSummary,
} from '../controllers/adminOverviewController.js';
import {
  getWasteAnalytics,
  getCarbonAnalytics,
  getWaterEnergyAnalytics,
  getCategoryAnalytics,
  getParticipationAnalytics,
  getCampaignAnalytics,
  getReportAnalytics,
} from '../controllers/adminAnalyticsController.js';
import {
  getAuditLogs,
  getAdminCampaigns,
  createAdminCampaign,
  updateAdminCampaign,
  getCampaignStatsAndPerformance,
  getCampaignParticipants,
  getCampaignActivities,
  getPointsRoster,
  adjustUserPoints,
} from '../controllers/adminManagementController.js';

const router = express.Router();

// Apply requireAdmin middleware to ALL admin routes
router.use(requireAdmin);

// 1. Overview Endpoints
router.get('/overview', getAdminOverview);
router.get('/overview/environmental-impact', getEnvironmentalImpact);
router.get('/overview/recent-actions', getRecentAdminActions);
router.get('/overview/campaign-summary', getCampaignSummary);

// 2. Overview Analytics (7 dedicated pages)
router.get('/analytics/waste', getWasteAnalytics);
router.get('/analytics/carbon', getCarbonAnalytics);
router.get('/analytics/water-energy', getWaterEnergyAnalytics);
router.get('/analytics/categories', getCategoryAnalytics);
router.get('/analytics/participation', getParticipationAnalytics);
router.get('/analytics/campaigns', getCampaignAnalytics);
router.get('/analytics/reports', getReportAnalytics);

// 3. Management Endpoints
router.get('/audit-logs', getAuditLogs);
router.get('/campaigns/stats', getCampaignStatsAndPerformance);
router.get('/campaigns', getAdminCampaigns);
router.post('/campaigns', createAdminCampaign);
router.get('/campaigns/:id/participants', getCampaignParticipants);
router.get('/campaigns/:id/activities', getCampaignActivities);
router.patch('/campaigns/:id', updateAdminCampaign);
router.get('/points/users', getPointsRoster);
router.post('/points/adjust', adjustUserPoints);

export default router;
