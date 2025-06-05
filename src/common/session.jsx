import { user } from './gun';

// Unified logout function
const logout = () => {
  // Clear all storage
  sessionStorage.clear();
  localStorage.clear();

  // Clear Gun.js user
  if (user && user.is) {
    user.leave();
  }

  // Force reload
  window.location.href = '/signin';
};

// Export both naming conventions to maintain compatibility
export const logoutUser = () => {
  try {
    user.leave();
    sessionStorage.clear();
    localStorage.clear();
    window.location.href = '/signin';
  } catch (e) {
    console.error('Logout failed', e);
    window.location.href = '/signin';
  }
};

export const storeInSession = (key, value) => {
  const data = typeof value === 'string' ? value : JSON.stringify(value);
  sessionStorage.setItem(key, data);
  localStorage.setItem(key, data);
};

export const lookInSessions = (key) => {
  const localData = localStorage.getItem(key);
  if (!localData) return null;

  try {
    return JSON.parse(localData);
  } catch {
    return localData;
  }
};

export const removeFromSession = (key) => {
  // Clear specific item
  sessionStorage.removeItem(key);
  localStorage.removeItem(key);

  // Also clear any admin-related data
  sessionStorage.removeItem('isAdmin');
  localStorage.removeItem('isAdmin');
  sessionStorage.removeItem('adminUsername');
  localStorage.removeItem('adminUsername');
};

// Add new function to handle session persistence
export const persistSession = (user) => {
  if (!user?.is?.pub) return false;

  const profile = {
    username: user.is.alias,
    access_token: user.is.pub,
    profile_img: user.is.profile_img || '',
    isAdmin: user.is.isAdmin || false,
    lastActive: Date.now(),
  };

  storeInSession('user', profile);
  return true;
};

// Add function to check session validity
export const isSessionValid = () => {
  const session = lookInSessions('user');
  if (!session?.access_token || !session?.username) return false;

  // Check if session is not too old (e.g., 7 days)
  const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds
  if (session.lastActive && Date.now() - session.lastActive > maxAge) {
    removeFromSession('user');
    return false;
  }

  return true;
};
