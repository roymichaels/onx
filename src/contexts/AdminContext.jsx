import { createContext, useContext, useState, useEffect } from 'react';
import { user } from '../common/gun';

export const AdminContext = createContext();

const AdminProvider = ({ children }) => {
  const [isAdmin, setIsAdmin] = useState(
    sessionStorage.getItem('isAdmin') === 'true'
  );
  const [isStorePostlistUser, setIsStorePostlistUser] = useState(
    sessionStorage.getItem('isStoreUser') === 'true'
  );
  const [adminChecked, setAdminChecked] = useState(false);
  const [adminUsername, setAdminUsername] = useState('');

  const ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || 'admin')
    .split(',')
    .map((username) => username.trim());

  const STORE_POSTLIST_USERNAME = (
    import.meta.env.VITE_STORE_POSTLIST_USERNAME || 'storeuser'
  )
    .split(',')
    .map((username) => username.trim());

  const isStrictMatch = (input, target) =>
    input?.toLowerCase() === target?.toLowerCase();

  const checkIsAdminUser = (alias) =>
    ADMIN_USERNAMES.some((admin) => isStrictMatch(alias, admin));

  const checkIsStorePostlistUser = (alias) =>
    STORE_POSTLIST_USERNAME.some((store) => isStrictMatch(alias, store));

  useEffect(() => {
    let isMounted = true;

    const checkAdminStatus = () => {
      user.get('alias').once((alias) => {
        if (!isMounted) return;

        if (alias) {
          const isAdminUser = checkIsAdminUser(alias);
          const isStoreUser = checkIsStorePostlistUser(alias);

          setIsAdmin(isAdminUser);
          setIsStorePostlistUser(isStoreUser);
          setAdminUsername(alias);

          sessionStorage.setItem('isAdmin', isAdminUser);
          sessionStorage.setItem('isStoreUser', isStoreUser);
        } else {
          setIsAdmin(false);
          setIsStorePostlistUser(false);
          setAdminUsername('');
          sessionStorage.removeItem('isAdmin');
          sessionStorage.removeItem('isStoreUser');
        }

        setAdminChecked(true);
      });
    };

    checkAdminStatus();

    return () => {
      isMounted = false;
    };
  }, []);

  const logoutAdmin = () => {
    setIsAdmin(false);
    setIsStorePostlistUser(false);
    setAdminUsername('');

    sessionStorage.clear();
    localStorage.clear();

    if (user && user.is) {
      user.leave();
    }

    window.location.href = '/signin';
  };

  return (
    <AdminContext.Provider
      value={{
        isAdmin,
        isStorePostlistUser,
        adminChecked,
        adminUsername,
        logoutAdmin,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
};

export default AdminProvider;

export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
};
