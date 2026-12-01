/**
 * EcoTrack Environmental Reports Service
 * Communicates with backend MySQL Reports API endpoints
 */

import { apiUrl } from '../config/api';

const API_BASE = apiUrl('/api/reports');

/**
 * Fetch authenticated student's issue reports from MySQL
 */
export async function fetchMyReportsApi(statusFilter = 'All') {
  try {
    const params = new URLSearchParams();
    if (statusFilter && statusFilter !== 'All') {
      params.append('status', statusFilter);
    }

    const url = params.toString() ? `${API_BASE}/my?${params.toString()}` : `${API_BASE}/my`;
    const res = await fetch(url, {
      method: 'GET',
      credentials: 'include',
    });

    if (res.ok) {
      const data = await res.json();
      return { success: true, reports: data.reports || [] };
    }
    return { success: false, reports: [] };
  } catch (err) {
    console.error('[Reports Service] fetchMyReportsApi error:', err);
    return { success: false, reports: [] };
  }
}

/**
 * Submit an environmental issue report with optional photograph evidence
 */
export async function submitReportApi(reportData, photoFile = null) {
  try {
    const formData = new FormData();
    formData.append('title', reportData.title);
    formData.append('category', reportData.category);
    formData.append('description', reportData.description);
    formData.append('location', reportData.location);
    if (reportData.dateObserved) {
      formData.append('dateObserved', reportData.dateObserved);
    }
    if (photoFile) {
      formData.append('photo', photoFile);
    }

    const res = await fetch(API_BASE, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    const data = await res.json();
    return data;
  } catch (err) {
    console.error('[Reports Service] submitReportApi error:', err);
    return {
      success: false,
      error: 'Cannot connect to server. Please check your network connection.',
    };
  }
}

/**
 * Fetch all campus environmental reports for Administrator oversight with rich filters
 */
export async function fetchAdminReportsApi(statusFilter = 'All', filters = {}) {
  try {
    const params = new URLSearchParams();
    const st = filters.status || statusFilter;
    if (st && st !== 'All' && st !== 'All Status') {
      params.append('status', st);
    }
    if (filters.category && filters.category !== 'All' && filters.category !== 'All Categories') {
      params.append('category', filters.category);
    }
    if (filters.search) {
      params.append('search', filters.search);
    }
    if (filters.dateRange && filters.dateRange !== 'All Time') {
      params.append('dateRange', filters.dateRange);
    }

    const url = params.toString() ? `${API_BASE}/admin/all?${params.toString()}` : `${API_BASE}/admin/all`;
    const res = await fetch(url, {
      method: 'GET',
      credentials: 'include',
    });

    if (res.ok) {
      const data = await res.json();
      return { success: true, reports: data.reports || [] };
    }
    return { success: false, reports: [] };
  } catch (err) {
    console.error('[Reports Service] fetchAdminReportsApi error:', err);
    return { success: false, reports: [] };
  }
}

/**
 * Fetch Report Management statistics (6 KPI cards, category breakdown, campus map locations)
 */
export async function fetchReportStatsApi() {
  try {
    const res = await fetch(`${API_BASE}/admin/stats`, {
      method: 'GET',
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      return data.stats || null;
    }
    return null;
  } catch (err) {
    console.error('[Reports Service] fetchReportStatsApi error:', err);
    return null;
  }
}

/**
 * Update environmental report status (Administrator only)
 */
export async function updateReportStatusApi(reportId, { status, adminNote, resolutionNote, rejectionReason, priority, assignedTo }) {
  try {
    const res = await fetch(`${API_BASE}/${reportId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        status,
        adminNote,
        resolutionNote,
        rejectionReason,
        priority,
        assignedTo,
      }),
    });

    const data = await res.json();
    return data;
  } catch (err) {
    console.error('[Reports Service] updateReportStatusApi error:', err);
    return {
      success: false,
      error: 'Failed to update report status on server.',
    };
  }
}

/**
 * Fetch status audit history for a specific report
 */
export async function fetchReportHistoryApi(reportId) {
  try {
    const res = await fetch(`${API_BASE}/${reportId}/history`, {
      method: 'GET',
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      return data.history || [];
    }
    return [];
  } catch (err) {
    console.error('[Reports Service] fetchReportHistoryApi error:', err);
    return [];
  }
}

/**
 * Fetch campus reports grouped by actual reported location text
 */
export async function fetchReportLocationSummaryApi() {
  try {
    const res = await fetch(`${API_BASE}/admin/location-summary`, {
      method: 'GET',
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      return data.locations || [];
    }
    return [];
  } catch (err) {
    console.error('[Reports Service] fetchReportLocationSummaryApi error:', err);
    return [];
  }
}

/**
 * Fetch campus reports breakdown by category
 */
export async function fetchReportCategorySummaryApi() {
  try {
    const res = await fetch(`${API_BASE}/admin/category-summary`, {
      method: 'GET',
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      return data;
    }
    return { total: 0, breakdown: [] };
  } catch (err) {
    console.error('[Reports Service] fetchReportCategorySummaryApi error:', err);
    return { total: 0, breakdown: [] };
  }
}
