// src/common/session.jsx
import { user } from './gun';

// 🔒 Store any data to localStorage session
export const storeInSession = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('Session storage failed:', e);
  }
};

// 🔍 Read data from localStorage session
export const lookInSessions = (key) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch (e) {
    return null;
  }
};

// ❌ Clear specific session key
export const clearSession = (key) => {
  localStorage.removeItem(key);
};

// 🚪 Full logout: clears Gun session + local session
export const logoutUser = () => {
  user.leave();
  clearSession('user');
  window.location.href = '/signin'; // navigate to sign-in page
};
