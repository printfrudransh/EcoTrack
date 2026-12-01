/**
 * Frontend Service: Admin Points Management API
 * Communicates with /api/admin/points
 */

import { apiUrl } from '../config/api';

const API_BASE = apiUrl('/api/admin/points');

export async function fetchPointsOverviewApi() {
  const res = await fetch(`${API_BASE}/overview`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function fetchActivityPointRulesApi() {
  const res = await fetch(`${API_BASE}/rules`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function fetchActivityPointRuleByIdApi(ruleId) {
  const res = await fetch(`${API_BASE}/rules/${ruleId}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function updateActivityPointRuleApi(ruleId, payload) {
  const res = await fetch(`${API_BASE}/rules/${ruleId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function fetchPointsTransactionsApi(params = {}) {
  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.transactionType && params.transactionType !== 'All') {
    query.set('transactionType', params.transactionType);
  }
  if (params.department && params.department !== 'All') {
    query.set('department', params.department);
  }
  if (params.signFilter && params.signFilter !== 'all') {
    query.set('signFilter', params.signFilter);
  }
  if (params.dateRange && params.dateRange !== 'All Time') {
    query.set('dateRange', params.dateRange);
  }
  if (params.page) query.set('page', params.page);
  if (params.limit) query.set('limit', params.limit);

  const res = await fetch(`${API_BASE}/transactions?${query.toString()}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function createManualPointsAdjustmentApi(payload) {
  const res = await fetch(`${API_BASE}/adjustments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function fetchAdminPointsLeaderboardApi(params = {}) {
  const query = new URLSearchParams();
  if (params.period) query.set('period', params.period);
  if (params.department && params.department !== 'All') {
    query.set('department', params.department);
  }

  const res = await fetch(`${API_BASE}/leaderboard?${query.toString()}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function fetchCampaignRewardRulesApi() {
  const res = await fetch(`${API_BASE}/campaign-rewards`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function saveCampaignRewardRuleApi(payload) {
  const res = await fetch(`${API_BASE}/campaign-rewards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function previewActivityPointsApi(params = {}) {
  const query = new URLSearchParams();
  if (params.activityId) query.set('activityId', params.activityId);
  if (params.categoryId) query.set('categoryId', params.categoryId);
  if (params.activityName) query.set('activityName', params.activityName);
  if (params.quantity) query.set('quantity', params.quantity);

  const res = await fetch(`${API_BASE}/preview-calculation?${query.toString()}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function fetchActivityPointRuleHistoryApi(ruleId) {
  const res = await fetch(`${API_BASE}/rules/${ruleId}/history`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function validatePointsFormulaApi(payload) {
  const res = await fetch(`${API_BASE}/validate-formula`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function fetchLeaderboardStudentsApi(params = {}) {
  const query = new URLSearchParams();
  if (params.period) query.set('period', params.period);
  if (params.startDate) query.set('startDate', params.startDate);
  if (params.endDate) query.set('endDate', params.endDate);
  if (params.department && params.department !== 'All' && params.department !== 'All Departments') {
    query.set('department', params.department);
  }
  if (params.category && params.category !== 'All' && params.category !== 'All Categories') {
    query.set('category', params.category);
  }
  if (params.limit) query.set('limit', params.limit);

  const res = await fetch(`${API_BASE}/leaderboard/students?${query.toString()}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function fetchLeaderboardDepartmentsApi(params = {}) {
  const query = new URLSearchParams();
  if (params.period) query.set('period', params.period);

  const res = await fetch(`${API_BASE}/leaderboard/departments?${query.toString()}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function fetchLeaderboardCampaignsApi() {
  const res = await fetch(`${API_BASE}/leaderboard/campaigns`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}
