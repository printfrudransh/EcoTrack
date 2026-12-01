/**
 * EcoTrack Activities Service
 * Communicates with backend MySQL Activities API endpoints
 */

import { apiUrl } from '../config/api';

const API_BASE = apiUrl('/api/activities');

/**
 * Fetch authenticated student's activities from MySQL
 */
export async function fetchMyActivitiesApi(statusFilter = 'All', sort = 'newest') {
  try {
    const params = new URLSearchParams();
    if (statusFilter && statusFilter !== 'All') {
      params.append('status', statusFilter);
    }
    if (sort) {
      params.append('sort', sort);
    }

    const url = params.toString() ? `${API_BASE}/my?${params.toString()}` : `${API_BASE}/my`;
    const res = await fetch(url, {
      method: 'GET',
      credentials: 'include',
    });

    if (res.ok) {
      const data = await res.json();
      return { success: true, activities: data.activities || [] };
    }
    return { success: false, activities: [] };
  } catch (err) {
    console.error('[Activities Service] fetchMyActivitiesApi error:', err);
    return { success: false, activities: [] };
  }
}

/**
 * Fetch student dashboard aggregation statistics directly from MySQL
 */
export async function fetchStudentDashboardSummaryApi() {
  try {
    const res = await fetch(`${API_BASE}/summary`, {
      method: 'GET',
      credentials: 'include',
    });

    if (res.ok) {
      const data = await res.json();
      return { success: true, summary: data.summary };
    }
    return { success: false, summary: null };
  } catch (err) {
    console.error('[Activities Service] fetchStudentDashboardSummaryApi error:', err);
    return { success: false, summary: null };
  }
}

/**
 * Submit an environmental activity with optional multipart photo evidence
 */
export async function submitActivityApi(activityData, photoFile = null) {
  try {
    const formData = new FormData();
    formData.append('categoryId', activityData.categoryId);
    formData.append('categoryName', activityData.categoryName || '');
    formData.append('activityName', activityData.activityName);
    formData.append('statement', activityData.statement);
    if (activityData.quantity !== undefined && activityData.quantity !== null) {
      formData.append('quantity', String(activityData.quantity));
    }
    if (activityData.unit) {
      formData.append('unit', activityData.unit);
    }
    if (activityData.date) {
      formData.append('date', activityData.date);
    }
    if (activityData.location) {
      formData.append('location', activityData.location);
    }
    if (activityData.campaignId) {
      formData.append('campaignId', activityData.campaignId);
    }
    if (activityData.baselineTransportMode) {
      formData.append('baselineTransportMode', activityData.baselineTransportMode);
    }
    if (activityData.wasteCategory) {
      formData.append('wasteCategory', activityData.wasteCategory);
    }
    if (activityData.wasteActivityType) {
      formData.append('wasteActivityType', activityData.wasteActivityType);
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
    console.error('[Activities Service] submitActivityApi network error:', err);
    return {
      success: false,
      error: 'Cannot connect to server. Please check your network connection.',
    };
  }
}

/**
 * Fetch all campus activities for Institutional Administrator review with rich filters
 */
export async function fetchAdminActivitiesApi(statusFilter = 'All', filters = {}) {
  try {
    const params = new URLSearchParams();
    const st = filters.status || statusFilter;
    if (st && st !== 'All' && st !== 'All Status') {
      params.append('status', st);
    }
    if (filters.category && filters.category !== 'All' && filters.category !== 'All Categories') {
      params.append('category', filters.category);
    }
    if (filters.wasteCategory && filters.wasteCategory !== 'All') {
      params.append('wasteCategory', filters.wasteCategory);
    }
    if (filters.activityType && filters.activityType !== 'All') {
      params.append('activityType', filters.activityType);
    }
    if (filters.department && filters.department !== 'All' && filters.department !== 'All Departments') {
      params.append('department', filters.department);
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
      return { success: true, activities: data.activities || [] };
    }
    return { success: false, activities: [] };
  } catch (err) {
    console.error('[Activities Service] fetchAdminActivitiesApi error:', err);
    return { success: false, activities: [] };
  }
}

/**
 * Fetch Activity Verification top 7 statistics
 */
export async function fetchActivityStatsApi() {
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
    console.error('[Activities Service] fetchActivityStatsApi error:', err);
    return null;
  }
}

/**
 * Fetch list of distinct departments from registered students
 */
export async function fetchActivityDepartmentsApi() {
  try {
    const res = await fetch(`${API_BASE}/admin/departments`, {
      method: 'GET',
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      return data.departments || [];
    }
    return [];
  } catch (err) {
    console.error('[Activities Service] fetchActivityDepartmentsApi error:', err);
    return [];
  }
}

/**
 * Update verification status of an activity (Administrator only)
 */
export async function updateActivityStatusApi(activityId, { status, adminNote, rejectionReason, correctionInstructions, riskLevel }) {
  try {
    const res = await fetch(`${API_BASE}/${activityId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        status,
        adminNote,
        rejectionReason,
        correctionInstructions,
        riskLevel,
      }),
    });

    const data = await res.json();
    return data;
  } catch (err) {
    console.error('[Activities Service] updateActivityStatusApi error:', err);
    return {
      success: false,
      error: 'Failed to update activity status on server.',
    };
  }
}

/**
 * Perform bulk verification action (approve, flag, review, reject)
 */
export async function bulkActivityActionApi(action, activityIds, note = '') {
  try {
    const res = await fetch(`${API_BASE}/admin/bulk`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        action,
        activityIds,
        note,
      }),
    });

    const data = await res.json();
    return data;
  } catch (err) {
    console.error('[Activities Service] bulkActivityActionApi error:', err);
    return {
      success: false,
      error: 'Failed to perform bulk action on server.',
    };
  }
}

/**
 * Fetch status audit history for a specific activity
 */
export async function fetchActivityHistoryApi(activityId) {
  try {
    const res = await fetch(`${API_BASE}/${activityId}/history`, {
      method: 'GET',
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      return data.history || [];
    }
    return [];
  } catch (err) {
    console.error('[Activities Service] fetchActivityHistoryApi error:', err);
    return [];
  }
}

/**
 * Fetch unified student environmental impact metrics from MySQL
 */
export async function fetchStudentImpactSummaryApi() {
  try {
    const res = await fetch(`${API_BASE}/impact/summary`, {
      method: 'GET',
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      return { success: true, impact: data.impact };
    }
    return { success: false, impact: null };
  } catch (err) {
    console.error('[Activities Service] fetchStudentImpactSummaryApi error:', err);
    return { success: false, impact: null };
  }
}

/**
 * Fetch student verified environmental impact records with calculation methodology
 */
export async function fetchStudentImpactHistoryApi() {
  try {
    const res = await fetch(`${API_BASE}/impact/history`, {
      method: 'GET',
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      return { success: true, history: data.history || [] };
    }
    return { success: false, history: [] };
  } catch (err) {
    console.error('[Activities Service] fetchStudentImpactHistoryApi error:', err);
    return { success: false, history: [] };
  }
}

/**
 * Fetch official Government of India calculation and emission factor registry
 */
export async function fetchOfficialFactorsApi() {
  try {
    const res = await fetch(`${API_BASE}/impact/factors`, {
      method: 'GET',
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      return { success: true, factors: data.factors || [] };
    }
    return { success: false, factors: [] };
  } catch (err) {
    console.error('[Activities Service] fetchOfficialFactorsApi error:', err);
    return { success: false, factors: [] };
  }
}

/**
 * Fetch student activity distribution and waste segregation metrics
 */
export async function fetchStudentImpactDistributionApi() {
  try {
    const res = await fetch(`${API_BASE}/impact/distribution`, {
      method: 'GET',
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      return {
        success: true,
        activityDistribution: data.activityDistribution || [],
        totalApprovedActivities: data.totalApprovedActivities || 0,
        wasteSegregation: data.wasteSegregation || [],
        totalApprovedWasteKg: data.totalApprovedWasteKg || 0,
      };
    }
    return { success: false, activityDistribution: [], wasteSegregation: [] };
  } catch (err) {
    console.error('[Activities Service] fetchStudentImpactDistributionApi error:', err);
    return { success: false, activityDistribution: [], wasteSegregation: [] };
  }
}
