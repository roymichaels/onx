export const storeInSession = (key, value) => {
  sessionStorage.setItem(
    key,
    typeof value === 'string' ? value : JSON.stringify(value)
  );
};

export const lookInSessions = (key) => {
  const item = sessionStorage.getItem(key);
  if (!item) return null;
  try {
    return JSON.parse(item);
  } catch {
    return item;
  }
};

export const removeFromSession = (key) => {
  sessionStorage.removeItem(key);
};

export const logOutUser = () => {
  sessionStorage.clear();
};
