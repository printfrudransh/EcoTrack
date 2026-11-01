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
  getTransportAnalytics,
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

// 2. Overview Analytics
router.get('/analytics/waste', getWasteAnalytics);
router.get('/analytics/transport', getTransportAnalytics);
router.get('/analytics/carbon', getCarbonAnalytics);
router.get('/analytics/water-energy', getWaterEnergyAnalytics);
router.get('/analytics/categories', getCategoryAnalytics);
router.get('/analytics/participation', getParticipationAnalytics);
router.get('/analytics/campaigns', getCampaignAnalytics);
router.get('/analytics/reports', getReportAnalytics);

// User Management Endpoints
import {
  getUserStats,
  getAdminUsers,
  getUserProfile,
  getUserActivities,
  getUserCampaigns,
  getUserPointsLedger,
  getUserReports,
  getUserAccountHistory,
  updateUserStatus,
  updateUserDetails,
  getUserActivityAnalytics,
} from '../controllers/adminUserController.js';

// Points Management Endpoints
import {
  getPointsOverview,
  getActivityPointRules,
  getActivityPointRuleById,
  getActivityPointRuleHistory,
  updateActivityPointRule,
  getPointsTransactions,
  createManualAdjustment,
  getAdminLeaderboard,
  getLeaderboardStudents,
  getLeaderboardDepartments,
  getLeaderboardCampaigns,
  getCampaignRewardRules,
  saveCampaignRewardRule,
  previewActivityPoints,
  validatePointsFormula,
} from '../controllers/adminPointsController.js';

import {
  getReportLocationSummary,
  getReportCategorySummary,
} from '../controllers/reportController.js';

// 3. Management Endpoints
router.get('/audit-logs', getAuditLogs);
router.get('/campaigns/stats', getCampaignStatsAndPerformance);
router.get('/campaigns', getAdminCampaigns);
router.post('/campaigns', createAdminCampaign);
router.get('/campaigns/:id/participants', getCampaignParticipants);
router.get('/campaigns/:id/activities', getCampaignActivities);
router.patch('/campaigns/:id', updateAdminCampaign);

// Legacy compatibility
router.get('/points/users', getPointsRoster);
router.post('/points/adjust', adjustUserPoints);

// Comprehensive User Management Endpoints
router.get('/users/stats', getUserStats);
router.get('/users', getAdminUsers);
router.get('/users/:id', getUserProfile);
router.get('/users/:id/activities', getUserActivities);
router.get('/users/:id/activity-analytics', getUserActivityAnalytics);
router.get('/users/:id/campaigns', getUserCampaigns);
router.get('/users/:id/points', getUserPointsLedger);
router.get('/users/:id/reports', getUserReports);
router.get('/users/:id/history', getUserAccountHistory);
router.patch('/users/:id/status', updateUserStatus);
router.patch('/users/:id', updateUserDetails);

// Comprehensive Points Management Endpoints
router.get('/points/overview', getPointsOverview);
router.get('/points/rules', getActivityPointRules);
router.get('/points/rules/:id', getActivityPointRuleById);
router.get('/points/rules/:id/history', getActivityPointRuleHistory);
router.patch('/points/rules/:id', updateActivityPointRule);
router.get('/points/transactions', getPointsTransactions);
router.post('/points/adjustments', createManualAdjustment);
router.get('/points/leaderboard', getAdminLeaderboard);
router.get('/points/leaderboard/students', getLeaderboardStudents);
router.get('/points/leaderboard/departments', getLeaderboardDepartments);
router.get('/points/leaderboard/campaigns', getLeaderboardCampaigns);
router.get('/points/campaign-rewards', getCampaignRewardRules);
router.post('/points/campaign-rewards', saveCampaignRewardRule);
router.get('/points/preview-calculation', previewActivityPoints);
router.post('/points/preview-calculation', previewActivityPoints);
router.post('/points/validate-formula', validatePointsFormula);

// Reports summary endpoints
router.get('/reports/location-summary', getReportLocationSummary);
router.get('/reports/category-summary', getReportCategorySummary);

export default router;
