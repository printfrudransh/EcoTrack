/**
 * EcoTrack Environmental Campaigns Service
 * Communicates with backend MySQL Campaigns API endpoints
 */

import { apiUrl } from '../config/api';

const API_BASE = apiUrl('/api/campaigns');

/**
 * Fetch all campus campaigns with live database participant counts
 */
export async function fetchPublicCampaignsApi() {
  try {
    const res = await fetch(API_BASE, {
      method: 'GET',
      credentials: 'include',
    });

    if (res.ok) {
      const data = await res.json();
      return { success: true, campaigns: data.campaigns || [] };
    }
    return { success: false, campaigns: [] };
  } catch (err) {
    console.error('[Campaigns Service] fetchPublicCampaignsApi error:', err);
    return { success: false, campaigns: [] };
  }
}

/**
 * Fetch current authenticated student's registered campaigns from MySQL
 */
export async function fetchMyCampaignsApi() {
  try {
    const res = await fetch(`${API_BASE}/my`, {
      method: 'GET',
      credentials: 'include',
    });

    if (res.ok) {
      const data = await res.json();
      return { success: true, campaigns: data.campaigns || [] };
    }
    return { success: false, campaigns: [] };
  } catch (err) {
    console.error('[Campaigns Service] fetchMyCampaignsApi error:', err);
    return { success: false, campaigns: [] };
  }
}

/**
 * Fetch a single campaign by ID with live participant counts and registration eligibility
 */
export async function fetchCampaignByIdApi(campaignId) {
  try {
    const res = await fetch(`${API_BASE}/${campaignId}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (res.ok) {
      const data = await res.json();
      return { success: true, campaign: data.campaign };
    }
    const errData = await res.json().catch(() => ({}));
    return { success: false, error: errData.error || 'Could not fetch campaign.' };
  } catch (err) {
    console.error('[Campaigns Service] fetchCampaignByIdApi error:', err);
    return { success: false, error: err.message || 'Network error' };
  }
}

/**
 * Register current authenticated student for a campaign in MySQL
 */
export async function joinCampaignApi(campaignId) {
  try {
    const res = await fetch(`${API_BASE}/${campaignId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });

    const data = await res.json();
    return data;
  } catch (err) {
    console.error('[Campaigns Service] joinCampaignApi error:', err);
    return { success: false, error: err.message || 'Network error' };
  }
}

/**
 * Cancel campaign registration in MySQL
 */
export async function cancelCampaignApi(campaignId) {
  try {
    const res = await fetch(`${API_BASE}/${campaignId}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });

    const data = await res.json();
    return data;
  } catch (err) {
    console.error('[Campaigns Service] cancelCampaignApi error:', err);
    return { success: false, error: err.message || 'Network error' };
  }
}
