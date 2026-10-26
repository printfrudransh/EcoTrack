/**
 * EcoTrack Theme Management Service
 *
 * Handles Light/Dark mode state, persistence in localStorage,
 * and DOM class synchronization.
 * Default is 'light' for first-time visitors as specified in requirements.
 */

const THEME_STORAGE_KEY = 'ecotrack_theme_mode';

export function getStoredTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
    // Default is light for first-time users
    return 'light';
  } catch (e) {
    return 'light';
  }
}

export function setStoredTheme(theme) {
  try {
    const validTheme = theme === 'dark' ? 'dark' : 'light';
    localStorage.setItem(THEME_STORAGE_KEY, validTheme);
    applyThemeToDOM(validTheme);
    return validTheme;
  } catch (e) {
    return theme;
  }
}

export function applyThemeToDOM(theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light');
  } else {
    root.classList.remove('dark');
    root.classList.add('light');
  }
}
