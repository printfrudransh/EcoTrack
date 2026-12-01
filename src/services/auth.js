/**
 * EcoTrack Real Authentication Service (Phase 1)
 *
 * Connects frontend Login and Registration pages to the Node.js / Express / MySQL backend
 * using secure session cookies and REST APIs.
 */

import { apiUrl } from '../config/api';

const API_BASE = apiUrl('/api/auth');
const AUTH_STORAGE_KEY = 'ecotrack_auth_session_v2';



/**
 * Get current stored session from localStorage (for initial synchronous render)
 */
export function getAuthState() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return { isAuthenticated: false, user: null };
    const parsed = JSON.parse(raw);
    return parsed.isAuthenticated ? parsed : { isAuthenticated: false, user: null };
  } catch (e) {
    return { isAuthenticated: false, user: null };
  }
}

/**
 * Register a new user in MySQL
 */
export async function registerUser(userData) {
  try {
    const payload = {
      fullName: userData.fullName || userData.name,
      email: userData.email,
      password: userData.password,
      confirmPassword: userData.confirmPassword,
      college: userData.college || userData.institution,
      department: userData.department,
    };

    const res = await fetch(`${API_BASE}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    return data;
  } catch (err) {
    console.error('[Auth Service] Registration network error:', err);
    return {
      success: false,
      error: 'Cannot connect to authentication server. Please ensure the backend is running.',
    };
  }
}

/**
 * Log in user against MySQL database
 */
export async function loginUser(email, password) {
  try {
    const res = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (data.success && data.user) {
      const sessionData = {
        isAuthenticated: true,
        user: {
          id: data.user.userId || data.user.id,
          userId: data.user.userId,
          name: data.user.fullName || data.user.name,
          fullName: data.user.fullName,
          email: data.user.email,
          college: data.user.college,
          campus: data.user.college || data.user.campus,
          department: data.user.department,
          role: data.user.role,
        },
      };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionData));
      return { success: true, user: sessionData.user };
    }

    return {
      success: false,
      error: data.error || 'Invalid email or password.',
    };
  } catch (err) {
    console.error('[Auth Service] Login network error:', err);
    return {
      success: false,
      error: 'Cannot connect to authentication server. Please check your network connection.',
    };
  }
}

/**
 * Fetch current authenticated session from server
 */
export async function fetchCurrentUser() {
  try {
    const res = await fetch(`${API_BASE}/me`, {
      method: 'GET',
      credentials: 'include',
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && data.user) {
        const sessionData = {
          isAuthenticated: true,
          user: {
            id: data.user.userId || data.user.id,
            userId: data.user.userId,
            name: data.user.fullName || data.user.name,
            fullName: data.user.fullName,
            email: data.user.email,
            college: data.user.college,
            campus: data.user.college || data.user.campus,
            department: data.user.department,
            role: data.user.role,
          },
        };
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionData));
        return sessionData;
      }
    }

    // Unauthenticated
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return { isAuthenticated: false, user: null };
  } catch (err) {
    return getAuthState();
  }
}

/**
 * Log out user: Invalidate session on server and clear local session
 */
export async function logoutUser() {
  try {
    await fetch(`${API_BASE}/logout`, {
      method: 'POST',
      credentials: 'include',
    });
  } catch (err) {
    // Ignore network error during logout
  }

  localStorage.removeItem(AUTH_STORAGE_KEY);
  return { success: true };
}

/**
 * Fetch registered users and official leaderboard rankings from backend with filter support
 */
export async function fetchLeaderboardUsers(params = {}) {
  try {
    const query = new URLSearchParams();
    if (params.period) query.set('period', params.period);
    if (params.department && params.department !== 'All' && params.department !== 'All Departments') {
      query.set('department', params.department);
    }
    const qs = query.toString() ? `?${query.toString()}` : '';

    const res = await fetch(`${API_BASE}/leaderboard${qs}`, {
      method: 'GET',
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      const usersList = data.users || [];
      usersList.success = true;
      usersList.rankings = data.rankings || [];
      usersList.users = data.users || [];
      usersList.departments = data.departments || [];
      usersList.currentUser = data.currentUser || null;
      usersList.totalRankedStudents = data.totalRankedStudents || 0;
      usersList.period = data.period || 'all';
      usersList.department = data.department || 'All';
      return usersList;
    }
    const emptyList = [];
    emptyList.success = false;
    emptyList.rankings = [];
    emptyList.users = [];
    emptyList.departments = [];
    emptyList.currentUser = null;
    return emptyList;
  } catch (err) {
    console.error('[Auth Service] fetchLeaderboardUsers error:', err);
    const emptyList = [];
    emptyList.success = false;
    emptyList.rankings = [];
    emptyList.users = [];
    emptyList.departments = [];
    emptyList.currentUser = null;
    return emptyList;
  }
}

export const fetchLeaderboardApi = fetchLeaderboardUsers;

// Backward compatibility aliases
export const loginDemo = loginUser;
export const logoutDemo = logoutUser;
