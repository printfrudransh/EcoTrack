/**
 * EcoTrack Frontend Demo Authentication Service
 * 
 * NOTE FOR COLLEGE PRESENTATION / CODE REVIEW:
 * This is a frontend-only demonstration authentication service using local browser storage
 * and simulated credentials for project presentations.
 * In production, this should be replaced with a secure backend API, session cookies/JWT,
 * and hashed passwords (e.g., bcrypt).
 */

export const DEMO_ADMIN = {
  email: 'admin@ecotrack.demo',
  password: '6769',
  name: 'Demo Admin Presenter',
  role: 'Faculty / Student Evaluator',
  campus: 'BMSCE Green Campus Initiative',
};

const AUTH_STORAGE_KEY = 'ecotrack_demo_auth_session';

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

export function loginDemo(email, password) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPass = (password || '').trim();

  if (cleanEmail === DEMO_ADMIN.email.toLowerCase() && cleanPass === DEMO_ADMIN.password) {
    const sessionData = {
      isAuthenticated: true,
      user: {
        name: DEMO_ADMIN.name,
        email: DEMO_ADMIN.email,
        role: DEMO_ADMIN.role,
        campus: DEMO_ADMIN.campus,
        loginTime: new Date().toISOString(),
      },
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionData));
    return { success: true, user: sessionData.user };
  }

  return {
    success: false,
    error: 'Invalid demo credentials. Please enter email: admin@ecotrack.demo and password: 6769',
  };
}

export function logoutDemo() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  return { success: true };
}
