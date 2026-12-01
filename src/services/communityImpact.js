/**
 * EcoTrack Community Impact & Student Comparison Service
 * Communicates with authenticated backend Community Impact MySQL endpoints
 */

import { apiUrl } from '../config/api';

const API_BASE = apiUrl('/api/community');

/**
 * Fetch list of other students' public sustainability summaries
 */
export async function fetchCommunityStudentsApi({ search = '', department = 'All', sort = 'most_points' } = {}) {
  try {
    const params = new URLSearchParams();
    if (search && search.trim()) params.set('search', search.trim());
    if (department && department !== 'All' && department !== 'All Departments') {
      params.set('department', department);
    }
    if (sort) params.set('sort', sort);

    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE}/students${qs}`, {
      method: 'GET',
      credentials: 'include',
    });

    const data = await res.json();
    if (res.ok && data.success) {
      return data;
    }
    return {
      success: false,
      error: data.error || 'Could not load community student contributions.',
      students: [],
      departments: [],
    };
  } catch (err) {
    console.error('[Community Impact Service] fetchCommunityStudentsApi error:', err);
    return {
      success: false,
      error: 'Unable to reach server. Please try again.',
      students: [],
      departments: [],
    };
  }
}

/**
 * Fetch a student's verified public contribution profile (approved activities only)
 */
export async function fetchStudentContributionProfileApi(studentId) {
  try {
    const res = await fetch(`${API_BASE}/students/${encodeURIComponent(studentId)}`, {
      method: 'GET',
      credentials: 'include',
    });

    const data = await res.json();
    if (res.ok && data.success) {
      return data;
    }
    return {
      success: false,
      error: data.error || 'Could not load student contribution profile.',
      profile: null,
    };
  } catch (err) {
    console.error('[Community Impact Service] fetchStudentContributionProfileApi error:', err);
    return {
      success: false,
      error: 'Unable to reach server. Please try again.',
      profile: null,
    };
  }
}

/**
 * Compare logged-in student's approved contributions with another student
 */
export async function compareStudentContributionsApi(studentId, options = {}) {
  try {
    const params = new URLSearchParams();
    if (options.granularity) params.set('granularity', options.granularity);
    if (options.period) params.set('period', options.period);
    if (options.startDate) params.set('startDate', options.startDate);
    if (options.endDate) params.set('endDate', options.endDate);

    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE}/compare/${encodeURIComponent(studentId)}${qs}`, {
      method: 'GET',
      credentials: 'include',
    });

    const data = await res.json();
    if (res.ok && data.success) {
      return data;
    }
    return {
      success: false,
      error: data.error || 'Could not load student comparison data.',
    };
  } catch (err) {
    console.error('[Community Impact Service] compareStudentContributionsApi error:', err);
    return {
      success: false,
      error: 'Unable to reach server. Please try again.',
    };
  }
}
