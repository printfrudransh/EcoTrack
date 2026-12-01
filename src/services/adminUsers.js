/**
 * Frontend Service: Admin User Management API
 * Communicates with /api/admin/users
 */

import { apiUrl } from '../config/api';

const API_BASE = apiUrl('/api/admin/users');

export async function fetchAdminUserStatsApi() {
  const res = await fetch(`${API_BASE}/stats`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function fetchAdminUsersApi(params = {}) {
  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.department && params.department !== 'All' && params.department !== 'All Departments') {
    query.set('department', params.department);
  }
  if (params.status && params.status !== 'All' && params.status !== 'All Status') {
    query.set('status', params.status);
  }
  if (params.activityFilter && params.activityFilter !== 'all') {
    query.set('activityFilter', params.activityFilter);
  }
  if (params.sort) query.set('sort', params.sort);
  if (params.page) query.set('page', params.page);
  if (params.limit) query.set('limit', params.limit);

  const res = await fetch(`${API_BASE}?${query.toString()}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function fetchUserProfileApi(userId) {
  const res = await fetch(`${API_BASE}/${userId}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function fetchUserActivitiesApi(userId) {
  const res = await fetch(`${API_BASE}/${userId}/activities`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function fetchUserCampaignsApi(userId) {
  const res = await fetch(`${API_BASE}/${userId}/campaigns`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function fetchUserPointsLedgerApi(userId) {
  const res = await fetch(`${API_BASE}/${userId}/points`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function fetchUserReportsApi(userId) {
  const res = await fetch(`${API_BASE}/${userId}/reports`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function fetchUserAccountHistoryApi(userId) {
  const res = await fetch(`${API_BASE}/${userId}/history`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}

export async function updateUserStatusApi(userId, payload) {
  const res = await fetch(`${API_BASE}/${userId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function updateUserDetailsApi(userId, payload) {
  const res = await fetch(`${API_BASE}/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function fetchUserActivityAnalyticsApi(userId) {
  const res = await fetch(`${API_BASE}/${userId}/activity-analytics`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  return res.json();
}
