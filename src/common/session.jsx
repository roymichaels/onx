import { user } from './gun';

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
  sessionStorage.removeItem(key);
  localStorage.removeItem(key);
};

export const persistSession = (userInstance) => {
  if (!userInstance?.is?.pub) return false;

  const profile = {
    username: userInstance.is.alias,
    access_token: userInstance.is.pub,
    profile_img: userInstance.is.profile_img || '',
    isAdmin: userInstance.is.isAdmin || false,
    lastActive: Date.now(),
  };

  storeInSession('user', profile);
  return true;
};

export const isSessionValid = () => {
  const session = lookInSessions('user');
  if (!session?.access_token || !session?.username) return false;

  const maxAge = 7 * 24 * 60 * 60 * 1000;
  if (session.lastActive && Date.now() - session.lastActive > maxAge) {
    removeFromSession('user');
    return false;
  }

  return true;
};
