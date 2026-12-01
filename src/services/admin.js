/**
 * EcoTrack Admin & Analytics Service
 * Connects to /api/admin endpoints backed by MySQL
 */

import { apiUrl } from '../config/api';

const API_BASE = apiUrl('/api/admin');

// Helper for GET requests with credentials
async function getJson(endpoint, params = {}) {
  try {
    const urlParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        urlParams.append(key, val);
      }
    });

    const queryString = urlParams.toString();
    const url = queryString ? `${API_BASE}${endpoint}?${queryString}` : `${API_BASE}${endpoint}`;

    const res = await fetch(url, {
      method: 'GET',
      credentials: 'include',
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Request failed with status ${res.status}`);
    }

    return await res.json();
  } catch (err) {
    console.error(`[Admin Service] Error in ${endpoint}:`, err);
    throw err;
  }
}

// Helper for POST / PATCH requests
async function sendJson(endpoint, method, body = {}) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed with status ${res.status}`);
    }
    return data;
  } catch (err) {
    console.error(`[Admin Service] Error in ${method} ${endpoint}:`, err);
    throw err;
  }
}

// 1. Overview Endpoints
export function fetchAdminOverviewApi(params = {}) {
  return getJson('/overview', params);
}

export function fetchEnvironmentalImpactApi(params = {}) {
  return getJson('/overview/environmental-impact', params);
}

export function fetchRecentAdminActionsApi(limit = 5) {
  return getJson('/overview/recent-actions', { limit });
}

export function fetchCampaignSummaryApi() {
  return getJson('/overview/campaign-summary');
}

// 2. Overview Analytics Endpoints (7 dedicated pages)
export function fetchWasteAnalyticsApi(params = {}) {
  return getJson('/analytics/waste', params);
}

export function fetchTransportAnalyticsApi(params = {}) {
  return getJson('/analytics/transport', params);
}

export function fetchCarbonAnalyticsApi(params = {}) {
  return getJson('/analytics/transport', params);
}

export function fetchWaterEnergyAnalyticsApi(params = {}) {
  return getJson('/analytics/water-energy', params);
}

export function fetchCategoryAnalyticsApi(params = {}) {
  return getJson('/analytics/categories', params);
}

export function fetchParticipationAnalyticsApi(params = {}) {
  return getJson('/analytics/participation', params);
}

export function fetchCampaignAnalyticsApi(params = {}) {
  return getJson('/analytics/campaigns', params);
}

export function fetchReportAnalyticsApi(params = {}) {
  return getJson('/analytics/reports', params);
}

// 3. Management Endpoints
export function fetchAuditLogsApi(params = {}) {
  return getJson('/audit-logs', params);
}

export function fetchAdminCampaignsApi() {
  return getJson('/campaigns');
}

export function fetchCampaignStatsAndPerformanceApi(params = {}) {
  return getJson('/campaigns/stats', params);
}

export function fetchCampaignParticipantsApi(campaignId) {
  return getJson(`/campaigns/${campaignId}/participants`);
}

export function fetchCampaignActivitiesApi(campaignId) {
  return getJson(`/campaigns/${campaignId}/activities`);
}

export function createAdminCampaignApi(data) {
  return sendJson('/campaigns', 'POST', data);
}

export function updateAdminCampaignApi(id, data) {
  return sendJson(`/campaigns/${id}`, 'PATCH', data);
}

export function fetchPointsRosterApi() {
  return getJson('/points/users');
}

export function adjustUserPointsApi(data) {
  return sendJson('/points/adjust', 'POST', data);
}
