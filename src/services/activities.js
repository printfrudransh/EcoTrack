/**
 * EcoTrack Activities Service
 * Communicates with backend MySQL Activities API endpoints
 */

const API_BASE = '/api/activities';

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
      return data.activities || [];
    }
    return [];
  } catch (err) {
    console.error('[Activities Service] fetchMyActivitiesApi error:', err);
    return [];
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
 * Fetch all campus activities for Institutional Administrator review
 */
export async function fetchAdminActivitiesApi(statusFilter = 'All') {
  try {
    const params = new URLSearchParams();
    if (statusFilter && statusFilter !== 'All') {
      params.append('status', statusFilter);
    }

    const url = params.toString() ? `${API_BASE}/admin/all?${params.toString()}` : `${API_BASE}/admin/all`;
    const res = await fetch(url, {
      method: 'GET',
      credentials: 'include',
    });

    if (res.ok) {
      const data = await res.json();
      return data.activities || [];
    }
    return [];
  } catch (err) {
    console.error('[Activities Service] fetchAdminActivitiesApi error:', err);
    return [];
  }
}

/**
 * Update verification status of an activity (Administrator only)
 */
export async function updateActivityStatusApi(activityId, { status, adminNote, rejectionReason }) {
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
